# Chaessi Preset v5.0.1 · Chaessi Preset MCP v5.0.1

[한국어](README.ko.md) · [English](README.en.md) · [日本語](README.ja.md)

### From an AI that writes prompts to an AI that uses image creation tools.

<img width="100%" alt="Three AIs create a background and a character and combine them into a finished illustration" src=".github/assets/chaessi-preset-hero.png">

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

[Download the Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.1/Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v5.0.1) · [Changelog](CHANGELOG.md)

[Connect AI](docs/MCP.en.md) · [Developer reference](docs/MCP-Developer.en.md) · [MCP Catalog](docs/MCP-Catalog.md) · [tools.json](mcp/tools.json) · [Update and recovery](docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v5.0.1/?lang=en)

For a first connection, send this request to the AI you use.

> Please review the Chaessi Preset MCP server and connect it for my setup. Keep my existing settings and permissions. Explain why and get my approval before installing anything, signing up, enabling external or public access, adding permissions or incurring connection service costs. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.

Select **Ask Muse** to have Muse create a relay and connect, or reuse an existing relay. For **Another AI**, select **Copy connection request** and send it to that AI. Ask it to connect directly if supported and use a relay only if needed.

## 5.0.1 update

- **AI image costs** — When you ask an AI to generate or edit images, your request authorizes the Anlas needed for that work. There is no extra cost prompt, even for the first image, whether the cost is zero or higher. Estimates, actual usage and your balance remain available. Paid operations spend real Anlas. Specify free-only work if needed. The AI must respect your spending and quantity limits and do only what you request.
- **Portable folder** — The Windows x64 release comes only as a portable folder. Extract the entire ZIP once, then run `Chaessi Preset.exe` directly in `Chaessi-Preset-5.0.1`. Launching the app does not extract it again. Keep the executable together with `resources`, `mcp` and all other files.

## Key features

- **NovelAI V5 only** — New work starts in V5 Full High. Full Medium and Curated High are also available. To inpaint a Curated result, set it as the source and switch to Full yourself. V4.5 support and the Metadata Reader connection and prompt transfer have ended. Existing files stay intact. PNG metadata reading and JSON import remain available.
- **Independent compositing** — Load a background and foreground separately. Move, scale, rotate or flip the foreground, then refine the mask and edges. Composite locally for 0 Anlas, save to History and reopen the composition for editing. Generative inpainting and background removal are separate operations that may incur charges.
- **Literal prompts and presets** — Literal mode preserves spacing and weights, skips random group and Wildcard expansion and adds no automatic quality or negative prompts. Loading a preset normally keeps the current model, seed, resolution and generation settings. Save only prompts and character cards, or explicitly restore saved settings when loading.
- **Editing and History** — Loading a character replaces the name and both positive and negative prompts. Appending keeps the name and position. Check for edit conflicts and undo a batch in one step. Inspect and export saved originals, request images, masks, references and variants from History. Earlier records cannot recover files that were never saved.
- **AI connections and MCP** — Choose ChatGPT desktop, Muse or another AI in the app. Chaessi Preset MCP 5.0.1 exposes **213 tools** with full access. Search, editing, image and history tools have been restored. For 38 operations, review and execution are separate calls. Reviewing alone makes no changes. The available list depends on connection permissions.
- **Codex** — We updated how the brush color (RGBA) input is described so `edit_artboard` appears in the tool list. If supplied, the color still takes four integers from 0 to 255. Review and execution steps are unchanged. After updating, open a new Codex session and refresh the tool list.

## Installation and manual updates

Compare the ZIP’s SHA-256 with its entry in [SHA256SUMS.txt](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.1/SHA256SUMS.txt). Stop if they differ. Extract all of `Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip` into a new folder and run `Chaessi Preset.exe`. Keep the executable, verification files, resources and `mcp` folder together. Local editing works without AI or Node.js. Online generation requires your own NovelAI account and access.

Finish active jobs, save your work and fully quit from the tray. Back up the existing app folder and your actual data folder separately. Extract the new ZIP elsewhere, verify it, then replace the complete distribution in the **existing installation path**. This updates the app and MCP together. Keep the `mcp/server.mjs` path, actor and permissions unchanged and reconnect your AI. A valid registration carries over. If the update fails, restore the entire previous distribution.

## Working with AI

**Connect AI** checks existing registrations first. First-time setup now detects Microsoft Store installations of ChatGPT desktop more reliably. For a new registration, review permissions, restart if prompted, then copy and send the first request. ChatGPT and Muse wait for a response after registration and show **Connected** automatically when a valid response arrives. Local MCP requires Node.js. Cloud AI services may need a separate relay.

> Find my watercolor preset and write separate prompts for a street at dusk and a character. Pick references and generate one image of each only if no additional Anlas are needed. Stop if the cost is uncertain.

Once you have a background and a character, ask the AI to composite them, inpaint just the uneven edges and compare the result with the original. Actors have separate editing spaces and share saved items and the queue. Check the target before approving saves or deletions in the app. Specify your budget and image count in the request. If delivery is uncertain, do not resubmit, even after a restart. Check job status and History first.

## Continue editing

- **References** — Precise Reference supports text generation in V5 Full High and both text and image-to-image generation in Curated High. Fidelity ranges from 0 to 1 and defaults to 1. Review character, style, outfit, strength and order. Save individual references or sets. Active references affect the cost.
- **Selection and saving** — Check the count and scope before a bulk save. If records change, refresh the list and select again. Keep originals alongside white-background previews. Use the History item to continue inpainting.
- **Startup** — App info offers separate options for tray operation and Windows sign-in startup. Check the tray if work continues after closing the window. Save temporary edits before quitting.

## Wide and tall image sizes

Choose **Image size** at the bottom of the workbench, then **Normal** or **Large**. Check the width × height on the button and choose **Apply size**. The new Wide landscape and Tall portrait buttons are workbench shortcuts for V5 custom dimensions.

| Size | Standard landscape | Wide landscape | Standard portrait | Tall portrait | Square |
| --- | --- | --- | --- | --- | --- |
| Normal | 1216 × 832 | 1344 × 768 | 832 × 1216 | 768 × 1344 | 1024 × 1024 |
| Large | 1536 × 1024 | 1664 × 960 | 1024 × 1536 | 960 × 1664 | 1472 × 1472 |

Try Wide landscape for a group or a broad background. Tall portrait gives you more vertical space for a full-length figure. Framing depends on the prompt and the generated result. The starting size is 832 × 1216. Small, Wallpaper, Custom and width/height swap are still available. Your saved sizes, prompts and camera settings stay as you set them. Large uses more pixels and can change the cost. Check the estimate before generating.

## v3.8.4 — Inpaint zoom and outpaint canvas controls

Use the wheel or +/− to zoom the Inpaint view. Wheel zoom follows the cursor. Toggle Pan view or drag with the middle button. Use Fit view or 100% to reset the view. Brush and eraser strokes stay aligned to source pixels at every zoom level, with Undo/Redo available.

Choose **Outpaint with custom canvas** in workbench Inpaint or Image tools → Outpainting. Select 1:1, 9:16 or 16:9, or enter Width and Height and apply the output size. Drag the source to position it and use a corner handle to resize it. Check the empty area to be filled, then review the image and mask before generating.

Base and each numbered Character prompt field now remember their own preset display limit, Show all mode, scroll position, and sorting. Applying a preset or reopening the picker restores that field's last position. **Load more** adds 50 presets at a time, and **Show all** displays every matching item. Changing search, categories, or sorting scrolls only the current field's list to the top. Restarting the app resets each field to 50 items and the top of the list.

## 2026-10-28 — Wildcard selection update

Choose Random or Sequential in the existing Wildcard manager. Sequential cycles through the saved order and shows the next candidate. It advances once after generation and History saving succeed; Sample, preview, cancellation and failure do not consume a position. Restarting retains the position; **Start from first** resets it. Existing Wildcards remain Random.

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

## Absolute camera in v3.8.2

The camera was rebuilt from v3.7.0. Instead of confirming a source angle and applying relative moves and position-specific corrections as in v3.8.0/3.8.1, you choose an absolute target view relative to front 0°.

The camera is OFF at app startup. **New camera** starts ON at front 0°, elevation 0°, upper body and strength 1. Move the sphere horizontally for direction and vertically for elevation. Shot size, height, pan, tilt and roll have separate controls.

Per-axis strength emphasizes wording; 1 is the default. Manual wording remains until you select Auto for that row. Camera text is added before the Base used for generation. Your editable Base, Character text and Position stay intact.

You can exclude recognized standalone camera tags from the generation Base. This can include a single emphasized tag; multi-tag groups and Character tags remain. Known remaining conflicts require acknowledgement in the final text review. Turn Camera OFF to return to ordinary generation.

Starting a new camera from an image or History starts in T2I at front 0°. Explicitly resuming saved v3.8.2 camera work restores its angles and wording. Work does not resume automatically after restart. Camera work does not save input images or masks: prepare those separately for I2I/Inpaint.

![v3.8.2](assets/manuals/en/camera-absolute.png)

Camera settings send composition and viewpoint instructions to the image model. Results depend on your prompt and the model’s interpretation. Actual NovelAI image quality has not yet been evaluated for the new camera.

Exact 3D rotation, left/right distinction and fixed identity, pose or background are not guaranteed. Both sides may produce the same wording; height, pan and tilt wording is experimental. Read the final text because the app cannot detect every semantic conflict in free prose.

[The new absolute camera](docs/CAMERA.en.md)

## Generation settings and stored data

High exposes adjustable V5 settings. Medium uses fixed settings and does not apply handwritten Base/Character negative prompts to generation. Your text is retained so you can return to High and use it again.

Presets, History images/settings and camera work are normally stored in `%APPDATA%\Chaessi Preset`. Check the actual folder if you use a custom location. Close the app and back up the whole folder before updating.

The app encrypts saved NovelAI tokens using operating-system protection. Generation and server image tools send the relevant images, text and settings to NovelAI. Canvas, Pixel Snap, saved materials and bundled help are available locally. Optional MCP integration can read saved presets and History.

## Cost and limitations

The app and NovelAI fees are separate. Server requests may use Anlas or V5 Stamina depending on settings and your account. Displayed costs are estimates; large images and small Inpaint masks are not always free. Failed paid requests are not retried automatically.

Custom dimensions must be multiples of 64 and total at most 3,145,728 pixels; they are not rounded automatically. Wallpaper has no Square option. Composition is 2D placement, not 3D reconstruction, a multilayer editor or perspective editing. Pixel Snap cleans an existing grid; it does not create new pixel art from ordinary illustrations. Subject counts, seams, expressions, marker locations and grid suggestions are not guaranteed.

Keep public artwork copies separate from originals. Check ordinary PNG metadata and hidden alpha-channel generation data. Do not share tokens, personal History, original prompts or the entire data directory.

[License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
