# Chaessi Preset v4.0.4 PUBLIC · MCP v1.1.0 PUBLIC

[한국어](RELEASE-v4.0.4.ko.md) · [English](RELEASE-v4.0.4.en.md) · [日本語](RELEASE-v4.0.4.ja.md)

### From an AI that writes prompts to an AI that uses image creation tools.

<img width="100%" alt="Three AIs create a background and a character and combine them into a finished illustration" src="https://raw.githubusercontent.com/DooMokDdongGae/Chaessi-Preset/v4.0.4/.github/assets/chaessi-preset-hero.webp">

**This image was also created with Chaessi Preset.**

The AI on the left creates the background, while the AI on the right designs the character. The AI in the center brings both elements together into a finished illustration.

The hero image itself was created through human–AI collaboration.
AI planned the scene, composed the prompts, and directly operated Chaessi Preset through MCP to generate the image.
The user then refined the prompts and completed the illustration through inpainting.

Connect AI to Chaessi Preset and use natural language
to search saved presets, generate images, configure
reference images, make targeted edits, compare results,
and review your work.

You don't need to memorize every feature or menu.
Describe the scene you envision and bring it to life
together with AI.

## What’s new

[Download · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4)

Extract the full **Windows x64** ZIP to a permanent folder and run `Chaessi-Preset-v4.0.4-x64.exe`. Ordinary use requires no AI client, MCP or Node.js. Online generation requires your own NovelAI account and access. If updating, save your edits, quit from the tray and back up the entire data folder first.

- **Models** — V5 Full offers High and Medium, and V5 Curated offers High for Text to Image and Image to Image (I2I). To inpaint a Curated result, set it as the source, select Full yourself and paint the Inpaint mask. The model never switches automatically. You can read, edit and save V4.5 records. Choose V5 for new images.
- **Character editing** — Load restores the saved name and both positive and negative prompts. Append keeps the name and inserts text at each field’s last valid caret, starting a new line if there is a selection or no valid caret. Repeated appends and Undo preserve positions, enabled states, model, size and seed.
- **Images and History** — Choose which PNG metadata fields to apply. The input dialog closes after a successful external image or JSON import. Save one, selected or all History images with original bytes and metadata. A number resolves filename collisions.
- **Startup** — Under App info → Startup and background, choose whether to keep running in the tray on close and whether to start in the background at Windows sign-in. Both default to off. Launch again to reopen the existing window. Choose **Quit** in the tray to exit fully.
- **Chaessi Preset MCP v1.1.0** — Use 78 tools for search, editing, generation and review. Each actor gets a separate editor. Saved assets and the queue are shared. Once the current image finishes, user requests go first, then AI actors take turns one image at a time. App and MCP versions are independent.

### AI compatibility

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

[README](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/README.en.md) · [Connect AI](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.en.md) · [Developer reference](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.en.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [Update and recovery](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)
