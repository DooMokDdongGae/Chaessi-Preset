# Chaessi Preset MCP v1.1.0 · Connection and workflows

[한국어](MCP.ko.md) · [English](MCP.en.md) · [日本語](MCP.ja.md)

[Download · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [README](../README.en.md) · [Developer reference](MCP-Developer.en.md)

MCP is a standard for AI clients to discover and call app tools. Connecting is optional. **Keep the v3.9.1 read-only entry separate.** The new server can save, delete and initiate paid work. Back up existing settings and review the new entry’s permissions and approval prompts.

## 1. Prepare a local connection

1. Extract the entire ZIP and open the app first under the same Windows account. Keep `mcp` beside the EXE. The app can stay in the tray. MCP uses the running app’s generation engine.
2. Install Windows x64 Node.js 24 LTS from [Node.js](https://nodejs.org/en/download). The ZIP includes the SDK. Reopen PowerShell and check the version and both paths below. Substitute the folder where you extracted the ZIP.

```powershell
node.exe --version
(Get-Command node.exe).Source
Resolve-Path -LiteralPath 'C:\Apps\Chaessi Preset\mcp\server.mjs'
```

## 2. Choose one client

With STDIO the client launches Node.js and exchanges messages over standard input and output. Supply a command and arguments. Avoid temporary unpack folders and the Electron executable.

- In [ChatGPT Desktop local Work](https://learn.chatgpt.com/docs/extend/mcp) or [Codex](https://developers.openai.com/codex/mcp/), use **Settings → MCP servers → Add server → STDIO** and a new name. Copy the `command` and three separate `args` values below. A path with spaces is one argument. Clients on the same host can share settings, so avoid adding the entry again through the CLI.
- In [Claude Desktop](https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers), open `%APPDATA%\Claude\claude_desktop_config.json` via **Settings → Developer → Edit Config**. Merge just the `preset-local` entry into the existing `mcpServers`. Quit completely and reopen.
- For command-line setup run only the matching line for [Codex CLI](https://developers.openai.com/codex/mcp/), [Claude Code](https://code.claude.com/docs/en/mcp) or [Antigravity CLI](https://antigravity.google/docs/mcp/). Check `/mcp` in Claude Code or Antigravity.

```json
{
  "mcpServers": {
    "preset-local": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Apps\\Chaessi Preset\\mcp\\server.mjs",
        "--actor",
        "assistant-a"
      ]
    }
  }
}
```

```powershell
codex mcp add preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-a
claude mcp add --transport stdio preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-b
agy mcp add preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-c
```

## 3. Test without spending and disconnect

Start a new local conversation. Ask “Call `status` twice and only list `kind=preset` with `limit=1` using `library_list`. Hide private content. Make no changes and generate nothing.” An empty list is fine. Check `connected=true`, your actor, app 4.0.4 and MCP 1.1.0. The same connection returns the same `instance`. Reconnecting may change it.

- Missing tools? Check duplicate entries, permissions, both paths, spaces and Node.js version. Restart the client. If tools appear but `connection_failed` occurs, open the app under the same account and check status first.
- Account lookup goes online. Cost estimates are provisional. After interrupted paid work, check `job_status` under the same actor, History and balance. Never resend automatically. Even after `job_cancel`, work already sent may incur charges.
- Disable or remove only this server in the client and restart it. For remote access revoke the connection, stop the relay, tunnel and public route, revoke credentials and verify that external access is blocked.

## AI compatibility

| AI | Environment | MCP connection |
| --- | --- | --- |
| ChatGPT | Desktop, local Work | ✅ Connection tested |
| Codex | Desktop and CLI | ✅ Connection tested |
| Claude | Desktop | 🟢 Direct by specification |
| Claude | Claude Code | 🟢 Direct by specification |
| Gemini | Antigravity CLI | 🟢 Direct by specification |
| Gemini | Web and mobile | 🟡 Remote MCP URL required |
| ChatGPT | Web and dot | 🟡 Remote connection required |
| Muse | Cloud | 🟡 Dedicated relay |

✅ Connection tested in an earlier private development environment. This does not certify each client against the PUBLIC build or cover all generation, editing or paid operations. 🟢 Local connection supported by the published protocol, untested here. 🟡 Direct calls from the cloud require remote setup. The Muse relay is separate. Availability varies by OS, account, plan, region, version and platform policy.

**PUBLIC checks** — In isolation, the official SDK verified discovery of 78 tools, status, preset listing and reconnection. Keep the v3.9.1 read-only entry separate and review the new server’s permissions.

**Do I need a relay?** Desktop clients that run local MCP can connect directly through Node.js. Cloud AI may require a remote route or a relay. Give your AI the official guide and specification below and ask it to tailor the setup to your PC. No relay or tunnel is bundled. Registration is manual.

Check client permissions first. AI may read and transmit presets, History, images and prompts or change and delete saved records. Generation and editing may spend Anlas. Start with “Check only the status and preset list. Don’t change anything or generate images.”

## Actor names and shared data

Pass `--actor` at startup. Give each role a distinct name such as `assistant-a`, `director` or `背景班`. Names are case-sensitive and contain 1–48 Unicode code points after NFC normalization. Begin with a letter (L) or decimal digit (Nd). Combining marks (M), `-` and `_` are also allowed after the first character. Spaces, dots, path separators and default-ignorable characters are excluded. Reserved names, checked case-insensitively after NFKC, are `user`, `constructor`, `prototype`, `CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9` and `LPT1`–`LPT9`.

The same name shares the draft, undo history, jobs and request IDs for the current app session. The latest edit takes effect. Different names isolate prompts, characters, positions, models, settings, active references, images, masks and Undo. Saved presets, categories, libraries, History and results are shared. Actor names confer no authentication. On conflicting saves, reload and review the latest record.

The queue runs one image at a time, A → B → C → A, or continuously for a single waiting actor. User requests go first after the current image. Disconnecting a client leaves others and accepted jobs running. A full app exit clears temporary edits and job receipts.

## Describe the result you want

AI can discover and combine tools. Results depend on client permissions, policy and image support. Review costs before authorizing work.

1. Match a saved style and character. Suggest three moods by changing only the outfit.
2. Find yesterday’s scene and change just the background, keeping its model and seed.
3. Inpaint only the marked area. Preserve the framing and mood as closely as possible.
4. Clean up duplicate or conflicting prompts while keeping the style.
5. Find and apply matching character and style references from the library.
6. Generate several images and pick the most natural framing and lighting.
7. Only do work that costs no extra Anlas. Stop if uncertain.
8. Check prompts and settings in History and save selected originals.
9. Find tools that could improve this illustration and recommend a workflow.
10. Show how to extend the canvas while preserving the composition and retouch only the areas that need it.

**For a sequence**, ask A to plan lighting and framing and generate a background in History. Point B to that shared result for clothing, expression and pose. Ask A to review light direction, shadows, perspective and continuity. Choose the result and make final edits yourself. You direct each step. There is no automatic messaging or handoff between AIs.

## Choosing a remote route

- Local AI client → STDIO → Chaessi Preset MCP → running app
- Cloud AI → authenticated network route → relay → STDIO → Chaessi Preset MCP → running app

A route reaches the PC. A relay bridges the service protocol to local STDIO. Some services do both. These options are based on provider documentation. No subscription to a tunnel service is required for local use.

- For full MCP on [ChatGPT web](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) check Business or Enterprise/Edu eligibility and admin policies. Under Plugins → Add custom MCP server use a supported HTTPS endpoint or Tunnel. [dot](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) can also delegate separate local Work tasks. Direct cloud calls still need a remote route.
- [OpenAI Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) requires a supported product, linked organization/workspace permissions, authentication and outbound HTTPS on 443. If `tunnel-client` can launch Node.js over STDIO in this Windows environment, it can handle both roles. It supports private connections only. Default limits include 10 MiB per complete request or response and 120 seconds including queue time.
- [Gemini web and mobile](https://support.google.com/gemini/answer/17209137?hl=en) currently require a personal Google Account in the US, age 18+, English and History on. Add a standard MCP URL in Connected Apps on the web, then use it on mobile too.
- [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) stays within a private network. Installing it alone gives cloud AI no access. [Funnel](https://tailscale.com/docs/features/tailscale-funnel) exposes a public internet route. This beta is available on all plans and needs MagicDNS, HTTPS certificates and policy permission. It limits bandwidth and uses TLS on ports 443, 8443 or 10000. Put an authenticated MCP gateway behind it. Check access controls and STDIO bridging for other tunnels too.
- Muse requires a separate purpose-built relay. Check OS, app and Node.js paths, protocol, endpoint, authentication, network, image/text limits and timeouts. Free allowances, bandwidth, AI and relay fees vary by provider.

**Protect your data.** Block unauthenticated access. Expose only essential tools. Keep the PC and app off the public internet. Protect addresses and credentials and keep NovelAI tokens in the app. Even locally connected AI may process images and prompts in the cloud. Arbitrary OS command access is unnecessary. The app does not operate or guarantee the safety of external servers.

## Copy this setup request to your AI

> Connect the official Chaessi Preset MCP on my PC to the AI I use. Read the linked guide and tool specification and check my computer and the service’s supported connections. Prefer local access. If remote access is necessary, configure a secure route and relay suited to my setup. Preserve existing features and data and use the official tool list and call formats unchanged. Protect credentials and private material. Tell me before any signup or expense. Verify only status and the preset list after setup. Do not generate paid images or modify existing data.

[Connect AI](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.en.md) · [Developer reference](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.en.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [Update and recovery](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)
