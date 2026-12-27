# Chaessi Preset v4.0.4 PUBLIC · MCP v1.1.0

[한국어](README.ko.md) · [English](README.en.md) · [日本語](README.ja.md)

### From an AI that writes prompts to an AI that uses image creation tools.

<img width="100%" alt="Three AIs create a background and a character and combine them into a finished illustration" src=".github/assets/chaessi-preset-hero.webp">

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

[Download · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [Release notes](docs/RELEASE-v4.0.4.en.md)

Extract the full **Windows x64** ZIP to a permanent folder and run `Chaessi-Preset-v4.0.4-x64.exe`. Ordinary use requires no AI client, MCP or Node.js. Online generation requires your own NovelAI account and access. If updating, save your edits, quit from the tray and back up the entire data folder first.

[Connect AI](docs/MCP.en.md) · [Developer reference](docs/MCP-Developer.en.md) · [tools.json](mcp/tools.json) · [Update and recovery](docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)

## What’s new

- **Models** — V5 Full offers High and Medium, and V5 Curated offers High for Text to Image and Image to Image (I2I). To inpaint a Curated result, set it as the source, select Full yourself and paint the Inpaint mask. The model never switches automatically. You can read, edit and save V4.5 records. Choose V5 for new images.
- **Character editing** — Load restores the saved name and both positive and negative prompts. Append keeps the name and inserts text at each field’s last valid caret, starting a new line if there is a selection or no valid caret. Repeated appends and Undo preserve positions, enabled states, model, size and seed.
- **Images and History** — Choose which PNG metadata fields to apply. The input dialog closes after a successful external image or JSON import. Save one, selected or all History images with original bytes and metadata. A number resolves filename collisions.
- **Startup** — Under App info → Startup and background, choose whether to keep running in the tray on close and whether to start in the background at Windows sign-in. Both default to off. Launch again to reopen the existing window. Choose **Quit** in the tray to exit fully.
- **Chaessi Preset MCP v1.1.0** — Use 78 tools for search, editing, generation and review. Each actor gets a separate editor. Saved assets and the queue are shared. Once the current image finishes, user requests go first, then AI actors take turns one image at a time. App and MCP versions are independent.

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

[Connect AI](docs/MCP.en.md) · [Developer reference](docs/MCP-Developer.en.md) · [tools.json](mcp/tools.json) · [Update and recovery](docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)

## Reference images

Windows x64 Portable with V5 Precise Reference and an independent Reference library. Use Character, Style, Character & Style and Outfit together in V5 Full / Curated · High · Text to Image. Adjust Prefer same outfit, Strength, order and enabled state. Each applied reference adds 5 Anlas per output image; review the ready count and total estimated cost before generation.

Save, load, rename, Save as and delete individual references or complete sets. The library is independent of Base/Character presets; temporary references are archived only when explicitly saved. Korean, English and Japanese guidance is bundled in the offline Help Center.

V5 Precise+Inpaint, V5 Vibe and new V4.5 Vibe controls/requests are unavailable. Unsupported model/mode combinations hold references, and legacy V4.5 records remain readable. Existing Base/Character, settings, History and saved-token paths are preserved. User data stays separate from the executable folder.

[Chaessi Metadata Reader v1.1.1](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/releases/tag/v1.1.1)

## Wide and tall image sizes

Choose **Image size** at the bottom of the workbench, then **Normal** or **Large**. Check the width × height on the button and choose **Apply size**. The new Wide landscape and Tall portrait buttons are workbench shortcuts for V5 custom dimensions.

| Size | Standard landscape | Wide landscape | Standard portrait | Tall portrait | Square |
| --- | --- | --- | --- | --- | --- |
| Normal | 1216 × 832 | 1344 × 768 | 832 × 1216 | 768 × 1344 | 1024 × 1024 |
| Large | 1536 × 1024 | 1664 × 960 | 1024 × 1536 | 960 × 1664 | 1472 × 1472 |

Try Wide landscape for a group or a broad background. Tall portrait gives you more vertical space for a full-length figure. Framing depends on the prompt and the generated result. The starting size is 832 × 1216. Small, Wallpaper, Custom and width/height swap are still available. Your saved sizes, prompts and camera settings stay as you set them. Large uses more pixels and can change the cost. Check the estimate before generating. [Image size guide](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en&chapter=settings)

<a id="reader-setup"></a>

## Metadata Reader setup and connection

Use official Reader 1.1.1 and Preset 4.0.4 Portable with its signature files. Keep all extracted files together.

### First-time setup

1. Install `Chaessi-Metadata-Reader-Setup-x64.exe` and open Reader from the Windows Start menu.
2. Extract `Chaessi-Metadata-Reader-Chrome-Extension.zip` into a folder you plan to keep. In Chrome, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select the folder containing `manifest.json`.
3. In Reader, choose **Chrome connection setup → Copy connection key**. In the extension for the same Chrome profile, paste the key into **리더의 연결 키** (Reader connection key), choose **최초 연결 저장** (save pairing) and allow **NovelAI Inspect 접근 허용** (Inspect access).

[Reader installation and first-time pairing](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/blob/main/README.en.md#ai-setup)

### Send text to the fields you choose

1. Select an image in NovelAI Inspect in Chrome and choose **Import from NovelAI Inspect** in Reader. Edit the text, highlight the words to send and choose **Add selection**.
2. Open Preset Portable first. It uses one window. Launching it again restores that window. From the list of queued text in Reader, choose **Connect to Preset**. Under **Running Presets**, check the version, executable path and PID, then choose **Connect to this Preset**. For a compatible folder build, you can approve launching its registered EXE.
3. For each row, choose a Base or Character field, Positive or Undesired, and **Append** or **Replace**. Medium accepts Positive fields only. Mix existing fields with new Character numbers, skip numbers or assign a higher one first. For multiple rows going to one field, set their order with **Move up/Move down**.
4. Choose **Send to Preset** once and check the preview in the Preset window you chose. If Reader covers it, switch to that window using the Windows taskbar. With two existing Characters, sending only to Character 5 shows empty, disabled (Off) slots 3 and 4. Review the current and final text and the slots to be created, then choose **Apply to draft** or **Cancel**. Sending an empty string in Replace mode requires separate confirmation.
5. **Undo Reader transfer** reverses the edits and any new slots together. To keep the draft, choose **Save** at the top of the workbench. Transfer needs no NovelAI token or paid generation.

[Reader connection, retry and Undo guide](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en&chapter=reader-transfer)

## v3.8.4 — Inpaint zoom and outpaint canvas controls

Use the wheel or +/− to zoom the Inpaint view. Wheel zoom follows the cursor. Toggle Pan view or drag with the middle button. Use Fit view or 100% to reset the view. Brush and eraser strokes stay aligned to source pixels at every zoom level, with Undo/Redo available.

Choose **Outpaint with custom canvas** in workbench Inpaint or Image tools → Outpainting. Select 1:1, 9:16 or 16:9, or enter Width and Height and apply the output size. Drag the source to position it and use a corner handle to resize it. Check the empty area to be filled, then review the image and mask before generating.

Base and each numbered Character prompt field now remember their own preset display limit, Show all mode, scroll position, and sorting. Applying a preset or reopening the picker restores that field's last position. **Load more** adds 50 presets at a time, and **Show all** displays every matching item. Changing search, categories, or sorting scrolls only the current field's list to the top. Restarting the app resets each field to 50 items and the top of the list.

[Release Notes](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/main/.github/releases/v3.8.4.en.md)

## 2026-10-28 — Wildcard selection update

Choose Random or Sequential in the existing Wildcard manager. Sequential cycles through the saved order and shows the next candidate. It advances once after generation and History saving succeed; Sample, preview, cancellation and failure do not consume a position. Restarting retains the position; **Start from first** resets it. Existing Wildcards remain Random. [Wildcard guide](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en&chapter=wildcards)

## Continue a piece of work

Build a preset → edit prompts → generate with V5 → inspect → adjust camera and text → use image tools → keep in History → reuse.

**Image provenance:** The workflow below is a historical v3.8.1 example, not an image-quality result from the v3.8.2 camera.

![Real workflows from user-provided artwork](assets/manuals/examples/workflow.webp)

① User source ② actual generation with changed camera text ③ source scaled and rotated with newly generated empty space ④ actual background removal. These are branches from the same source, not one linear processing chain. The camera does not automatically send the selected picture as I2I input.

## Features

| Task | Available controls |
|---|---|
| Reusable materials | Full, Base, Character, negative and settings presets; character/outfit categories and subcategories; search, sorting and Wildcards |
| Editing and recovery | Save / Save As, unsaved indicators, previous work and saved revisions, expanded prompt editor |
| V5 Full generation | High / Medium, one image per request, seed, Character Prompt/Position, text to image, I2I and round-brush Inpaint |
| Camera | Absolute front 0° before the first generation; sphere, direction, elevation, shot size, height, pan, tilt and roll; per-axis weights/manual text; ON/OFF, Base conflict review and separate saved work |
| Expand composition | Move, scale and rotate; extend the frame; automatic gaps and round-brush masks; add characters; review source/masks; compare preserved/full results; restore editing JSON and History |
| Image tools | Upscale, Enhance / Max✨ Enhance, Remove Background, Line Art, Sketch, Colorize, Emotion, Declutter, Outpainting and Focused Inpaint |
| Local editing | Canvas pen, eraser, fill, crop, resize and Undo/Redo; Pixel Snap grid cleanup. Both run locally for 0 Anlas |
| Reuse | History PNGs, settings and operation records; PNG/WebP metadata import; compare, save and hand results to I2I/Inpaint |
| Help | Korean, English and Japanese, with search, contents, contextual links and image zoom; available offline in the app |

![Actual workbench](web/help/assets/manuals/en/docs-workbench.png)

v3.8.2 workbench displaying user-provided help artwork. The text and settings illustrate controls; they are not this artwork’s original generation settings or a result of the new camera.

## Absolute camera in v3.8.2

The camera was rebuilt from v3.7.0. Instead of confirming a source angle and applying relative moves and position-specific corrections as in v3.8.0/3.8.1, you choose an absolute target view relative to front 0°.

The camera is OFF at app startup. **New camera** starts ON at front 0°, elevation 0°, upper body and strength 1. Move the sphere horizontally for direction and vertically for elevation. Shot size, height, pan, tilt and roll have separate controls.

Per-axis strength emphasizes wording; 1 is the default. Manual wording remains until you select Auto for that row. Camera text is added before the Base used for generation. Your editable Base, Character text and Position stay intact.

You can exclude recognized standalone camera tags from the generation Base. This can include a single emphasized tag; multi-tag groups and Character tags remain. Known remaining conflicts require acknowledgement in the final text review. Turn Camera OFF to return to ordinary generation.

Starting a new camera from an image or History starts in T2I at front 0°. Explicitly resuming saved v3.8.2 camera work restores its angles and wording. Work does not resume automatically after restart. Camera work does not save input images or masks: prepare those separately for I2I/Inpaint.

![v3.8.2](assets/manuals/en/camera-absolute.png)

Camera settings send composition and viewpoint instructions to the image model. Results depend on your prompt and the model’s interpretation. Actual NovelAI image quality has not yet been evaluated for the new camera.

Exact 3D rotation, left/right distinction and fixed identity, pose or background are not guaranteed. Both sides may produce the same wording; height, pan and tilt wording is experimental. Read the final text because the app cannot detect every semantic conflict in free prose.

[The new absolute camera](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/main/docs/CAMERA.en.md)

## Generation settings and stored data

High exposes adjustable V5 settings. Medium uses fixed settings and does not apply handwritten Base/Character negative prompts to generation. Your text is retained so you can return to High and use it again.

Presets, History images/settings and camera work are normally stored in `%APPDATA%\Chaessi Preset`. Check the actual folder if you use a custom location. Close the app and back up the whole folder before updating.

The app encrypts saved NovelAI tokens using operating-system protection. Generation and server image tools send the relevant images, text and settings to NovelAI. Canvas, Pixel Snap, saved materials and bundled help are available locally. Optional MCP integration can read saved presets and History.

## Start, update and back up

1. Download the `Chaessi-Preset-v4.0.4-Windows-x64.zip` and its checksum from [Official releases](https://github.com/DooMokDdongGae/Chaessi-Preset/releases).
2. Extract the ZIP, keep all files together and run the EXE and choose a language. Portable users do not need Node.js. Online work requires your own NovelAI account, token and generation entitlement. In settings, open the NovelAI connection, enter and save your own token, then check the connection status. Treat the token like a password and never share it.
3. Load or write a preset, review High/Medium, size and cost, and generate one image. Continue from the latest result or History with Camera or Image tools. Open App info → Help Center for the controls.
4. Before updating, save edits, close the app and back up the complete actual data directory separately. Keep the data and replace the EXE and its companion files together. To roll back, use the earlier EXE together with a backup appropriate for that version.

Existing presets, categories, Wildcards and History are not batch-converted. V4.5 records remain readable, editable and saveable, but **new V4.5 generation is unsupported: explicitly switch to V5**. Older releases may not understand newer camera/composition records. Automatic updates and automatic recovery of unsaved edits after exit are not provided.

[Update details](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/main/docs/UPDATING.en.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [License](LICENSE)

## Cost and limitations

The app and NovelAI fees are separate. Server requests may use Anlas or V5 Stamina depending on settings and your account. Displayed costs are estimates; large images and small Inpaint masks are not always free. Failed paid requests are not retried automatically.

Custom dimensions must be multiples of 64 and total at most 3,145,728 pixels; they are not rounded automatically. Wallpaper has no Square option. Composition is 2D placement, not 3D reconstruction, a multilayer editor or perspective editing. Pixel Snap cleans an existing grid; it does not create new pixel art from ordinary illustrations. Subject counts, seams, expressions, marker locations and grid suggestions are not guaranteed.

This version supports V5 Precise Reference in V5 Full and Curated High Text to Image. Vibe Transfer, ControlNet, video and multi-image batches are unsupported. Distribution targets Windows x64; macOS/Linux builds, Windows Authenticode signing and automatic updates are not provided. If the unsigned EXE triggers a warning, verify the official source and checksum rather than disabling security protections wholesale.

Keep public artwork copies separate from originals. Check ordinary PNG metadata and hidden alpha-channel generation data. Do not share tokens, personal History, original prompts or the entire data directory.

## Previous version

[Official v3.9.1 download](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v3.9.1) · [Updating](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v3.9.1/docs/UPDATING.md) · [Release notes](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v3.9.1/.github/releases/v3.9.1.en.md) · [45-chapter online guide](https://doomokddonggae.github.io/Chaessi-Preset/v3.9.1/?lang=en&chapter=v5-reference)

**v3.9.1** — This update improves generated-PNG metadata preservation and unsaved-edit confirmation when closing, and removes unnecessary development files from the package. Four downloaded PNGs were recognized by the official Inspect UI. Types without original Precise/Character PNG samples, some save-time busy timing and limited external-image paths remain known limitations. Existing History is not batch repaired and missing generation data is never inferred.
