import { readFileSync, unlinkSync } from "node:fs";
import { dispatchRender, closeRenderer } from "./render.mjs";
import { app } from "electron";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  deleteProviderToken,
  getProviderTokenStatus,
  loadProviderToken,
  saveProviderToken,
} from "./token-storage.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const serverPath = path.join(projectRoot, "server.mjs");
let serverPort = 0;
let endpointInstance;

let serverProcess = null;
let stopping = false;

export function getServerHealthUrl() {
  return getServerBaseUrl() + "/api/health";
}

export function getServerBaseUrl() {
  return `http://127.0.0.1:${serverPort}`;
}

export async function startServerProcess({ isolated = false, desktop, onLost } = {}) {
  if (serverProcess && !serverProcess.killed) return serverProcess;

  stopping = false;
  const command = getServerCommand();
  serverPort = 0;
  const preferredPort = process.env.PORT || (isolated ? "0" : "4174");
  const inherited = { ...process.env };
  if (isolated) {
    for (const key of ["NAI_ACCESS_TOKEN", "NOVELAI_TOKEN", "OPENAI_API_KEY", "GEMINI_API_KEY"]) delete inherited[key];
  }
  const savedTokenEnv = isolated ? {} : await loadSavedTokenEnv();
  serverProcess = spawn(command.executable, [serverPath], {
    cwd: projectRoot,
    env: {
      ...inherited,
      PORT: preferredPort,
      CHAESSI_ELECTRON_SERVER: "1",
      CHAESSI_USER_DATA_DIR: app.getPath("userData"),
      ...command.env,
      ...savedTokenEnv,
    },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
    windowsHide: true,
  });

  serverProcess.stdout?.on("data", (chunk) => {
    const text = sanitizeLogChunk(chunk);
    if (text) process.stdout.write(`[server] ${text}`);
  });

  serverProcess.stderr?.on("data", (chunk) => {
    const text = sanitizeLogChunk(chunk);
    if (text) process.stderr.write(`[server] ${text}`);
  });

  serverProcess.once("error", () => {
    serverProcess = null;
  });
  serverProcess.on("exit", (code, signal) => {
    if (!stopping && serverPort) onLost?.();
    if (!stopping && code !== 0) {
      console.error(`[Chaessi Preset] Local server exited unexpectedly: code=${code ?? "none"} signal=${signal ?? "none"}`);
    }
    serverProcess = null;
  });

  const child = serverProcess;
  child.on("message", (message) => {
    if (child !== serverProcess || !child.connected || stopping) return;
    if (message?.channel === "desktop-request") {
      desktop?.request(child, message);
      return;
    }
    if (message?.channel === "ai-approval" && message.name === "desktop_edit") {
      void desktop?.review(child, message);
      return;
    }
    if (message?.channel === "ai-approval") {
      const sender = serverProcess;
      void import("../src/services/ai-approval-dialog.js")
        .then(({showApproval}) => showApproval(sender,message))
        .catch(() => {}); // absent decision expires closed in the server
      return;
    }
    if (message?.channel === "app-render") {
      dispatchRender(serverProcess, getServerBaseUrl(), message);
      return;
    }
    if (message?.channel === "server-ready" && !serverPort &&
        Number.isInteger(message.port) && message.port > 0 && message.port <= 65535) {
      serverPort = message.port;
      endpointInstance = message.instance;
      return;
    }
    handleTokenStorageMessage(message).catch((error) => {
      sendTokenStorageReply(message?.requestId, {
        ok: false,
        error: {
          type: error?.type || "token_storage_failed",
          message: error?.publicMessage || error?.message || "Token storage request failed.",
        },
      });
    });
  });

  return serverProcess;
}

async function loadSavedTokenEnv() {
  try {
    const novelaiToken = await loadProviderToken("novelai");
    if (!novelaiToken) return {};
    return {
      NAI_ACCESS_TOKEN: novelaiToken,
    };
  } catch (error) {
    const message = error?.publicMessage || error?.message || "Secure token storage unavailable.";
    console.warn(`[Chaessi Preset] ${message} Falling back to environment token.`);
    return {};
  }
}

function getServerCommand() {
  if (app.isPackaged) {
    return {
      executable: process.execPath,
      env: {
        ELECTRON_RUN_AS_NODE: "1",
      },
    };
  }

  return {
    executable: process.env.npm_node_execpath || process.env.NODE || "node",
    env: {},
  };
}

async function handleTokenStorageMessage(message) {
  if (!message || message.channel !== "token-storage" || !message.requestId) return;
  const { action, provider, token } = message;
  if (action === "status") {
    sendTokenStorageReply(message.requestId, {
      ok: true,
      status: await getProviderTokenStatus(provider),
    });
    return;
  }
  if (action === "save") {
    await saveProviderToken(provider, token);
    sendTokenStorageReply(message.requestId, { ok: true });
    return;
  }
  if (action === "delete") {
    await deleteProviderToken(provider);
    sendTokenStorageReply(message.requestId, { ok: true });
    return;
  }
  sendTokenStorageReply(message.requestId, {
    ok: false,
    error: {
      type: "unsupported_token_storage_action",
      message: "Unsupported token storage action.",
    },
  });
}

function sendTokenStorageReply(requestId, payload) {
  if (!serverProcess || !requestId) return;
  serverProcess.send?.({
    channel: "token-storage",
    requestId,
    ...payload,
  });
}

export async function waitForServerHealth({ timeoutMs = 10_000, intervalMs = 250 } = {}) {
  const startedAt = Date.now();
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    if (!serverProcess || serverProcess.exitCode !== null) {
      const error = new Error("Local server process exited before becoming ready.");
      error.publicMessage = "Local server process exited before becoming ready.";
      error.cause = lastError;
      throw error;
    }

    try {
      if (!serverPort) { await delay(intervalMs); continue; }
      const response = await fetch(getServerHealthUrl(), { signal: AbortSignal.timeout(1000) });
      if (response.ok) {
        const body = await response.json().catch(() => null);
        if (body?.ok) return body;
      }
    } catch (error) {
      lastError = error;
    }
    await delay(intervalMs);
  }

  const error = new Error(`Local server did not become ready at ${getServerHealthUrl()}`);
  error.publicMessage = "Local server did not become ready.";
  error.cause = lastError;
  throw error;
}

export function stopServerProcess() {
  if (!serverProcess || serverProcess.killed) return;
  stopping = true;
  closeRenderer();
  try {
    const descriptor = path.join(app.getPath("userData"), "automation-public-endpoint.json");
    const current = JSON.parse(readFileSync(descriptor, "utf8"));
    if (endpointInstance && current.instance === endpointInstance && current.port === serverPort) unlinkSync(descriptor);
  } catch { /* A missing endpoint is already offline. */ }
  serverProcess.kill();
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeLogChunk(chunk) {
  return String(chunk)
    .replace(/Authorization:\s*Bearer\s+[^\s]+/gi, "Authorization: Bearer [redacted]")
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/g, "Bearer [redacted]")
    .replace(/(NAI_ACCESS_TOKEN|OPENAI_API_KEY|GEMINI_API_KEY)\s*=\s*[^\s]+/g, "$1=[redacted]");
}
