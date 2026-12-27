# Chaessi Preset v4.0.4 · Update and recovery

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[Download · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [Reader 1.1.1](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/releases/tag/v1.1.1) · [v3.9.1](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v3.9.1)

## Moving from v3.9.1

1. Save edits, let accepted work finish, disconnect AI clients and **Quit** every version from the tray. Securely back up the entire default Windows data folder `%APPDATA%\Chaessi Preset` and any custom data location. Keep the previous EXE, its companion files and client configuration separately.
2. Download the ZIP and `SHA256SUMS.txt` from the official Release. In the download folder compare the first command’s SHA-256 with the matching entry. If it matches, extract everything into a new folder. From that folder run the second command to check the EXE too. On any mismatch, stop and download again from the official release.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-Windows-x64.zip'
```

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-x64.exe'
```

3. Run the new EXE under the same Windows account with the existing data intact. Only one version may use a data folder at a time. Check full and character presets, names, categories, subcategories, thumbnails, History originals, settings, Wildcards, references, sets and backgrounds. Saved credentials use OS protection. If they cannot be read under another account, authenticate again in the app.
4. Choose the new running Preset in Reader 1.1.1. Keep the four files below beside the EXE. If Reader refuses it, check for mixed versions and extract the whole ZIP again. Reader signatures and Windows Authenticode are separate. Leave verification enabled.

```text
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.json
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.sig
chaessi-publisher-keys.json
chaessi-publisher-keys.sig
```

5. Review tray and sign-in options under App info → Startup and background. If sign-in startup is enabled, switch it off before moving or renaming the EXE, then enable it again from the new location. Keep the v3.9.1 read-only entry separate and review new permissions before connecting AI. On later updates keep the complete `mcp` folder at the same stable path or update the script path. Reconnect and check status twice. App and MCP are independently versioned and update manually.

## Recovery

If records appear missing, avoid saving and check the account and actual data folder. To roll back, quit fully, keep the current data separately, restore the earlier backup in full to the original location and use its matching EXE and companions. Avoid merging version folders. Restore the earlier client configuration only for its original server. The backup excludes later changes.

## V4.5 · V5 · Camera

- **Models** — V5 Full offers High and Medium, and V5 Curated offers High for Text to Image and Image to Image (I2I). To inpaint a Curated result, set it as the source, select Full yourself and paint the Inpaint mask. The model never switches automatically. You can read, edit and save V4.5 records. Choose V5 for new images.

Existing presets, characters/outfits, categories, Wildcards, settings, images and History remain available without a forced batch conversion. Legacy camera details can be read in History, but old sessions/calibration cannot be edited, rerun or converted. Use v3.8.1 with a matching data backup to run earlier camera work. V4.5 records remain readable, editable and saveable; select V5 for new generation.

Starting a new camera from an image or History starts in T2I at front 0°. Explicitly resuming saved v3.8.2 camera work restores its angles and wording. Work does not resume automatically after restart. Camera work does not save input images or masks: prepare those separately for I2I/Inpaint.

Save As creates a separate preset. Automatic updates and recovery of unsaved edits after exit are unavailable. Never share tokens, personal History, original prompts or the full data folder.

[Connect AI](MCP.en.md) · [Developer reference](MCP-Developer.en.md) · [tools.json](../mcp/tools.json) · [Update and recovery](UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en) · [Camera](CAMERA.en.md) · [README](../README.en.md)
