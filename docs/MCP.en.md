# Connect AI · Chaessi Preset

[한국어](MCP.ko.md) · [English](MCP.en.md) · [日本語](MCP.ja.md)

Choose one target in **Connect AI**. You can edit without AI. Check the path and permissions of any existing connection first.

The Windows x64 release comes only as a portable folder. Extract the entire ZIP once, then run `Chaessi Preset.exe` directly in `Chaessi-Preset-5.0.1`. Launching the app does not extract it again. Keep the executable together with `resources`, `mcp` and all other files. Keep the same actor, permissions, fixed `mcp/server.mjs` path and Windows account. Never register a temporary path.

### ChatGPT desktop

1. Use an existing registration first. The fix improves detection of Microsoft Store installations of ChatGPT desktop during initial setup. For a new registration, review access, choose **Allow reading only** for lookup and select **Agree and connect**. Register once if ChatGPT and Codex share settings. Keep any same-name entry for a different app intact.
2. If prompted, fully quit and reopen ChatGPT desktop after setup. Select **Copy first request**, paste it in local Work and send it yourself. If copying fails, select this sentence.

> Connect to Chaessi Preset and check its current status. For now, list the tools once and call status twice. Do not generate or change anything. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.

3. Registration alone shows **Registered · Awaiting response**. A valid response changes this to **Connected** immediately, with no confirmation click. A web session cannot verify a local registration.

### Muse and other AI

In **Connect AI**, choose the AI you use. Paste the copied request into that AI’s chat and send it.

> Please review the Chaessi Preset MCP server and connect it for my setup. Keep my existing settings and permissions. Explain why and get my approval before installing anything, signing up, enabling external or public access, adding permissions or incurring connection service costs. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.

- **Muse** → **Ask Muse**. If you don’t have a relay yet, ask Muse to create one first and use it to connect. If you already have a relay, ask Muse to reuse it.
- **Another AI** → **Copy connection request**. Ask your AI to check which methods it supports, connect directly if possible and use a relay only if needed.

After registration, Muse waits for a response and shows **Connected** automatically when a valid response arrives. To verify the connection, check only the status and tool list. There’s no need to generate images or change saved data.

### Safeguards

You can ask the AI to check display language, tray behavior and sign-in startup in the desktop app. Request one change at a time and approve it in the app. All actors share these settings.

The app assigns an actor ID. The same ID shares an editor. Distinct IDs have independent drafts. Display names do not authenticate anyone. Saved presets, libraries, History and the queue are shared. User requests take priority after the current image, then AI actors take turns one image at a time.

Allowed prompts and images may reach external services. Connecting alone does not request any image work. Shared saves, edits, deletions and settings changes still need app approval. AI clients retain their own permission checks. Even after disconnecting, submitted work may incur charges. Revoke external access to any relay too. For uncertain delivery, check History and job status before taking further action, even after restart.

When you ask an AI to generate or edit images, your request authorizes the Anlas needed for that work. There is no extra cost prompt, even for the first image, whether the cost is zero or higher. Estimates, actual usage and your balance remain available. Paid operations spend real Anlas. Specify free-only work if needed. The AI must respect your spending and quantity limits and do only what you request.

[Connect AI](MCP.en.md) · [Developer guide](MCP-Developer.en.md) · [Update and recovery](UPDATING.en.md)

## Describe the result you want

AI can discover and combine tools. Results depend on client permissions, policy and image support. State your spending limit when requesting image work.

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
- If you don’t have a Muse relay, ask Muse to create one. Reuse an existing relay when available. Check the OS, app and Node.js paths, protocol, endpoint, authentication, network, image/text limits and timeouts. Free allowances, bandwidth, AI and relay fees vary by provider.

**Protect your data.** Block unauthenticated access. Expose only essential tools. Keep the PC and app off the public internet. Protect addresses and credentials and keep NovelAI tokens in the app. Even locally connected AI may process images and prompts in the cloud. Arbitrary OS command access is unnecessary. The app does not operate or guarantee the safety of external servers.

[README](../README.en.md)
