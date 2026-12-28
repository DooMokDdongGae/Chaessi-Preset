# Chaessi Preset 5.0.0 · Update and recovery

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[Chaessi-Preset-v5.0.0-Windows-x64.zip](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/Chaessi-Preset-v5.0.0-Windows-x64.zip) · [SHA256SUMS.txt](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/SHA256SUMS.txt)

[README](../README.en.md) · [MCP](MCP.en.md) · [Developer guide](MCP-Developer.en.md)

**Codex** — We updated how the brush color (RGBA) input is described so `edit_artboard` appears in the tool list. If supplied, the color still takes four integers from 0 to 255. Review and execution steps are unchanged. After updating, open a new Codex session and refresh the tool list.

[App guide PDF](../manuals/app-en.pdf) · [Wildcard guide PDF](../manuals/wildcard-en.pdf) · [Camera](CAMERA.en.md)

## First launch

1. Download the Windows x64 ZIP from the release page and compare its SHA-256 with the published value. Stop if they differ.
2. Extract everything to a permanent folder. Keep the files below, the entire `mcp` folder, notices and instructions together. Leave the EXE name unchanged.
3. Double-click `Chaessi-Preset-v5.0.0-x64.exe`. Ordinary editing needs neither an AI connection nor a separate Node.js installation. New work starts with V5 Full High. Full Medium and Curated High are also available.

- `Chaessi-Preset-v5.0.0-x64.exe`
- `Chaessi-Preset-v5.0.0-x64.exe.chaessi-release.json`
- `Chaessi-Preset-v5.0.0-x64.exe.chaessi-release.sig`
- `chaessi-publisher-keys.json` · `chaessi-publisher-keys.sig`
- `mcp/server.mjs`

## Replace an existing installation

1. Save edits and wait for running and queued jobs. If startup at sign-in is enabled, switch it off in App info first. Quit from the system tray and close the connected AI clients.
2. Back up the complete application folder, the user data folder (normally `%APPDATA%\Chaessi Preset`) and connection settings separately. Keep backups private.
3. Extract the new ZIP to a separate empty folder. Preserve the old set as a backup and place the entire new set at the **same fixed path**. Keep versions separate. Retain the existing Node.js command, absolute `mcp/server.mjs` path, actor and read-only limits. If an existing path differs, check it before making changes. Avoid duplicate registrations.
4. Open the new EXE under the same Windows account. Check the version in App info, presets, characters, references, backgrounds, Wildcard positions and History. Check that any shortcuts and sign-in startup entries point to the new EXE.
5. For AI access, reconnect and request only one tool list and two `status` checks in a new conversation. This release includes app 5.0.0 and MCP 5.0.0. Permissions may expose only part of the 213 tools. No generation is needed to check connectivity.

## Recover

If data is missing or versions disagree, stop before saving or resetting. Keep a copy of current data and fully close the app and connections. Restore the complete verified previous app and MCP together at the original path. Check data and permissions under the same account. Use the matching data backup only if you need to restore data. If a paid submission is uncertain, check job status and History as the same actor before attempting any new request.
