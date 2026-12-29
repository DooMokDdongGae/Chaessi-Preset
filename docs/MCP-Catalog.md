# Chaessi Preset 5.0.1 · MCP 5.0.1

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md) · [JSON Schema](../mcp/tools.json)

공통 등록부에서 생성합니다. *는 필수, =는 기본값입니다. 현재 연결의 허용 범위는 tools/list에서 확인하세요.

Generated from the shared registry. * marks required fields and = marks defaults. Check tools/list for access on this connection.

共通の登録情報から生成します。* は必須、= は既定値です。接続ごとの権限は tools/list で確認します。

도구 · Tools · ツール 213 · SHA-256 · `4a1d54c1f324a3681a87edffd97507c88c9081a45cb96962856bcd670edc1a77`

| UI / MCP | 효과 · Effect · 効果 | 입력 · Input · 入力 | 출력 · Output · 出力 | 범위 · 승인 · 비용 / Scope · Approval · Cost / 範囲 · 承認 · 費用 |
|---|---|---|---|---|
| `status` | `read` | — | `connected*`, `actor*`, `app_version*` | `actor` · `none` · `none` |
| `account_usage` | `online` | — | `ok`, `images` | `actor` · `none` · `none` |
| `generation_submit` | `paid` | `request_id*`, `preview_id`, `raw`, `max_anlas`, `count`, `keep_camera_conflicts` | `id*`, `status*` | `actor` · `none` · `possible` |
| `job_status` | `read` | `id`, `request_id` | `jobs`, `id`, `status` | `actor` · `none` · `none` |
| `job_cancel` | `delete` | `id*` | `id*`, `status*` | `actor` · `none` · `none` |
| `library_list` | `read` | `kind*`, `query`, `filter`, `categories`, `language`, `expected_snapshot`, `sort`, `offset`, `limit` | `items*`, `total*` | `shared` · `none` · `none` |
| `library_get` | `read` | `kind*`, `id*`, `prompt_only`, `revision_id`, `include_prompts` | `ok`, `images` | `shared` · `none` · `none` |
| `library_revisions` | `read` | `id*` | `ok`, `images` | `shared` · `none` · `none` |
| `library_thumbnail` | `read` | `kind*`, `id*` | `id*`, `images` | `shared` · `none` · `none` |
| `library_create` | `write` | `prompt_only`, `expected_revision`, `kind*`, `name`, `index`, `data`, `from_workspace`, `thumbnail` | `ok`, `images` | `shared` · `required` · `none` |
| `library_update` | `write` | `prompt_only`, `expected_revision`, `kind*`, `name`, `index`, `data`, `from_workspace`, `thumbnail`, `id*`, `updated_at*`, `patch`, `revision_id`, `commands` | `ok`, `images` | `shared` · `required` · `none` |
| `library_delete` | `delete` | `kind*`, `id*` | `ok`, `images` | `shared` · `required` · `none` |
| `category_list` | `read` | — | `ok`, `images` | `shared` · `none` · `none` |
| `category_add` | `write` | `name*`, `parent` | `ok`, `images` | `shared` · `required` · `none` |
| `wildcard_preview` | `read` | `id`, `text`, `export_text` | `ok`, `images` | `shared` · `none` · `none` |
| `wildcard_reset` | `write` | `id*` | `ok`, `images` | `shared` · `required` · `none` |
| `history_images` | `read` | `ids*`, `asset`, `index`, `preview` | `records*`, `images` | `shared` · `none` · `none` |
| `history_chunk` | `read` | `id*`, `asset`, `index`, `offset*`, `length*` | `data*`, `offset*` | `shared` · `none` · `none` |
| `history_export` | `write` | `ids`, `all`, `asset`, `index`, `expected_count`, `expected_list_hash` | `saved*`, `failed*` | `shared` · `required` · `none` |
| `history_delete` | `delete` | `ids*` | `ok`, `images` | `shared` · `required` · `none` |
| `editor_options` | `read` | — | `models*`, `camera*` | `actor` · `none` · `none` |
| `workspace_get` | `read` | — | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `workspace_edit` | `write` | `name`, `base`, `undesired`, `params`, `characters`, `position_mode`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `workspace_reset` | `delete` | `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `workspace_previous` | `write` | `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `workspace_restore` | `write` | `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `workspace_undo` | `write` | `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `workspace_redo` | `write` | `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `character_edit` | `write` | `index`, `slot_id`, `to`, `character`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `character_remove` | `delete` | `index*`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `prompt_edit` | `write` | `index`, `slot_id`, `mode`, `field*`, `text`, `wildcard_id`, `start`, `end`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `preset_apply` | `write` | `kind*`, `id*`, `revision_id`, `include_settings`, `slot_id`, `index`, `action`, `prompt_offset`, `undesired_offset`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `history_apply` | `write` | `id*`, `part*`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `import_parse` | `read` | `raw_json*` | `import_result*` | `actor` · `none` · `none` |
| `import_apply` | `write` | `raw_json`, `import_result`, `camera_new`, `options`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `camera_get` | `read` | `id`, `list` | `ok`, `images` | `actor` · `none` · `none` |
| `camera_edit` | `write` | `reset`, `camera`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `camera_save` | `write` | `name*`, `expected_revision` | `ok`, `images` | `shared` · `required` · `none` |
| `camera_load` | `write` | `id*`, `expected_revision` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `inspect_tags` | `read` | `text*` | `text*`, `offset_unit*`, `tags*`, `duplicates*`, `camera_tags*` | `actor` · `none` · `none` |
| `prompt_tokens` | `read` | — | `ok`, `images` | `actor` · `none` · `none` |
| `generation_preview` | `read` | `opus_available`, `raw`, `count` | `payload*` | `actor` · `none` · `none` |
| `generation_cost` | `read` | `opus_available` | `reference_anlas*` | `actor` · `none` · `none` |
| `workspace_batch` | `write` | `commands*`, `expected_revision*` | `preset*`, `mode*`, `can_undo*`, `can_redo*` | `actor` · `none` · `none` |
| `image_status` | `read` | — | `mode*`, `settings*`, `coverage*`, `cards*` | `actor` · `none` · `none` |
| `image_source` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `clear`, `mode` | `mode*`, `settings*`, `coverage*`, `cards*` | `actor` · `none` · `none` |
| `image_settings` | `write` | `mode`, `i2iStrength`, `i2iNoise`, `inpaintStrength`, `generationPadding` | `mode*`, `settings*`, `coverage*`, `cards*` | `actor` · `none` · `none` |
| `image_mask` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `channel`, `clear`, `strokes` | `coverage*` | `actor` · `none` · `none` |
| `image_read` | `read` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `preview`, `offset`, `length` | `images`, `mimeType*`, `bytes` | `actor` · `none` · `none` |
| `prepare_inpaint_mask` | `read` | `data`, `padding` | `mimeType*`, `images` | `actor` · `none` · `none` |
| `list_workspace_images` | `read` | `offset`, `limit` | `items*`, `total*` | `actor` · `none` · `none` |
| `workspace_read` | `read` | `file_id*`, `offset`, `length` | `ok`, `images` | `actor` · `none` · `none` |
| `workspace_export` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `preview`, `pair_ids`, `pair_zip`, `background_id`, `mask_id`, `saved_reference` | `ok`, `images` | `shared` · `required` · `none` |
| `image_metadata` | `read` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `include_prompts` | `import_result*` | `actor` · `none` · `none` |
| `image_canvas` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `actions*` | `width*`, `height*` | `actor` · `none` · `none` |
| `pixel_detect` | `read` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id` | `ok`, `images` | `actor` · `none` · `none` |
| `pixel_snap` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `settings` | `geometry*`, `paletteSize*` | `actor` · `none` · `none` |
| `image_local_save` | `write` | `tool*`, `prompt_source` | `ok`, `images` | `shared` · `required` · `none` |
| `director_tokens` | `read` | `prompt*` | `tokens*`, `limit*` | `actor` · `none` · `none` |
| `image_prepare` | `prepare` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `tool*`, `prompt_source`, `settings` | `prepared_id*`, `plan*`, `images` | `actor` · `none` · `none` |
| `image_run` | `paid` | `prepared_id*`, `request_id*`, `max_anlas` | `id*`, `status*` | `actor` · `none` · `possible` |
| `image_variant` | `write` | `id*`, `index*` | `ok`, `images` | `shared` · `required` · `none` |
| `composition_edit` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `restore_id`, `draft`, `use_current_preset`, `transform`, `bindings`, `edges`, `settings`, `strokes`, `clear_mask` | `recipe*`, `settings*`, `coverage*` | `actor` · `none` · `none` |
| `composition_export` | `read` | — | `draft*` | `actor` · `none` · `none` |
| `background_list` | `read` | `id` | `ok`, `images` | `shared` · `none` · `none` |
| `background_read` | `read` | `id*`, `mask_id` | `images`, `mimeType*`, `bytes` | `actor` · `none` · `none` |
| `background_save` | `write` | `name`, `lock` | `ok`, `images` | `shared` · `required` · `none` |
| `background_use` | `write` | `id*`, `mask_id`, `lock` | `item*`, `locked*`, `coverage*` | `actor` · `none` · `none` |
| `background_lock` | `write` | `lock*`, `name` | `locked*` | `shared` · `required` · `none` |
| `background_rename` | `write` | `id*`, `name*` | `ok`, `images` | `shared` · `required` · `none` |
| `background_spot_save` | `write` | `name` | `item*` | `shared` · `required` · `none` |
| `background_delete` | `delete` | `id*`, `mask_id` | `ok`, `images` | `shared` · `required` · `none` |
| `background_pairs` | `read` | `ids*` | `mimeType*`, `data*`, `bytes*` | `shared` · `none` · `none` |
| `reference_add` | `write` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `type`, `strength`, `fidelity`, `preferSameOutfit`, `enabled` | `id*`, `index*` | `actor` · `none` · `none` |
| `reference_edit` | `write` | `id*`, `type`, `strength`, `fidelity`, `preferSameOutfit`, `enabled`, `index` | `id*`, `index*` | `actor` · `none` · `none` |
| `reference_remove` | `delete` | `id`, `all` | `remaining*` | `actor` · `none` · `none` |
| `reference_list` | `read` | `id`, `scope` | `ok`, `images` | `shared` · `none` · `none` |
| `reference_asset` | `read` | `id*`, `version*`, `slot*` | `mimeType*`, `images` | `shared` · `none` · `none` |
| `reference_save` | `write` | `name*`, `card_id` | `item*` | `shared` · `required` · `none` |
| `reference_replace` | `write` | `name*`, `card_id`, `id*`, `version*` | `item*` | `shared` · `required` · `none` |
| `reference_rename` | `write` | `id*`, `version*`, `name*` | `ok`, `images` | `shared` · `required` · `none` |
| `reference_use` | `write` | `id*`, `version*` | `ids*`, `count*` | `actor` · `none` · `none` |
| `reference_delete` | `delete` | `items*` | `ok`, `images` | `shared` · `required` · `none` |
| `image_plan` | `read` | `data`, `fileName`, `history_id`, `asset`, `index`, `file_id`, `entry`, `from`, `reference_id`, `tool*`, `prompt_source`, `settings` | `ok`, `images` | `actor` · `none` · `none` |
| `review_composite_inpaint` | `read` | `asset*`, `overlay*`, `mask*` | `width*`, `height*`, `sha256*`, `transform*`, `feather*`, `channel*`, `legacy*`, `coverage*`, `inputs*`, `actual_anlas*`, `external*`, `review_id*`, `expires_at*`, `images`, `review*`, `request_id*`, `review_sha256*`, `expires*`, `executable*`, `local_approval_required*` | `actor` · `none` · `none` |
| `execute_composite_inpaint` | `write` | `review_id`, `request_id`, `review_sha256` | `width*`, `height*`, `sha256*`, `transform*`, `feather*`, `channel*`, `legacy*`, `coverage*`, `inputs*`, `actual_anlas*`, `external*`, `history_id*`, `image_path*`, `variant*`, `committed*`, `request_id`, `review_sha256`, `file_id*`, `result*`, `result_sha256*` | `shared` · `required` · `none` |
| `composite_inpaint` | `write` | `asset*`, `overlay*`, `mask*` | `width*`, `height*`, `sha256*`, `transform*`, `feather*`, `channel*`, `legacy*`, `coverage*`, `inputs*`, `actual_anlas*`, `external*`, `history_id*`, `image_path*`, `variant*`, `committed*`, `request_id`, `review_sha256`, `file_id*`, `result*`, `result_sha256*` | `shared` · `required` · `none` |
| `composite_edit` | `write` | `asset`, `overlay`, `mask`, `transform`, `channel`, `feather`, `strokes`, `fill`, `expected_revision`, `restore_id`, `action` | `width*`, `height*`, `sha256*`, `transform*`, `feather*`, `channel*`, `legacy*`, `coverage*`, `inputs*`, `actual_anlas*`, `external*`, `active*`, `revision*`, `can_undo*`, `can_redo*`, `images` | `actor` · `none` · `none` |
| `composite_read` | `read` | `role`, `expected_revision`, `offset`, `length` | `width`, `height`, `sha256`, `transform`, `feather`, `channel`, `legacy`, `coverage`, `inputs`, `actual_anlas`, `external`, `active*`, `revision*`, `can_undo*`, `can_redo*`, `images`, `role`, `bytes`, `mimeType`, `offset`, `next`, `data` | `actor` · `none` · `none` |
| `composite_save` | `write` | `expected_revision*` | `width*`, `height*`, `sha256*`, `transform*`, `feather*`, `channel*`, `legacy*`, `coverage*`, `inputs*`, `actual_anlas*`, `external*`, `history_id*`, `image_path*`, `variant*` | `shared` · `required` · `none` |
| `desktop_get` | `read` | — | `closeToTray*`, `launchAtLogin*`, `loginAvailable*`, `simulated*`, `language*`, `error` | `shared` · `none` · `none` |
| `desktop_edit` | `write` | `key*`, `value*` | `closeToTray*`, `launchAtLogin*`, `loginAvailable*`, `simulated*`, `language*`, `error` | `shared` · `required` · `none` |
| `plan_references` | `read` | `items*`, `model="nai-diffusion-5-full"`, `effort="high"`, `mode="text-to-image"`, `width=832`, `height=1216`, `steps`, `strength`, `opus_available` | `items*`, `conditions*`, `cards*`, `active*`, `held*`, `disabled*`, `reference_fee*`, `cost*`, `actual_anlas*` | `shared` · `none` · `none` |
| `manual` | `read` | `language*`, `chapter` | `version*`, `manual_version*`, `app_version*`, `languages*`, `language*`, `chapters*` | `shared` · `none` · `none` |
| `edit_artboard` | `write` | `revision*`, `action*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `preview_artboard` | `read` | `revision*`, `kind*`, `padding=16`, `seam=0`, `pixel` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `review_export_artboard` | `read` | `revision*`, `kind*`, `padding=16`, `seam=0`, `pixel` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `actor` · `none` · `none` |
| `execute_export_artboard` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `actor` · `required` · `none` |
| `review_edit_workspace_image` | `read` | `asset*`, `edit*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `actor` · `none` · `none` |
| `execute_edit_workspace_image` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `actor` · `required` · `none` |
| `review_save_history_edit` | `read` | `asset*`, `edit*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_save_history_edit` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_prepare_inpaint_mask` | `read` | `asset*`, `mask*`, `padding=16` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `actor` · `none` · `none` |
| `execute_prepare_inpaint_mask` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `actor` · `required` · `none` |
| `studio_review_composite_inpaint` | `read` | `asset*`, `mask*`, `overlay*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `actor` · `none` · `none` |
| `studio_execute_composite_inpaint` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `actor` · `required` · `none` |
| `view_workspace` | `read` | `asset*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `view_result` | `read` | `id*` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_generate_image` | `read` | `revision*`, `job_id*`, `model*`, `mode*`, `source`, `confirm_full_edit`, `mask`, `padding=16`, `strength`, `image_strength`, `noise`, `references=[]`, `camera`, `accept_camera_conflicts`, `repeat=1` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_generate_image` | `paid` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `none` · `possible` |
| `review_image_operation` | `read` | `revision*`, `job_id*`, `source*`, `tool*`, `settings={}`, `edited`, `mask`, `confirm_full_edit` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_image_operation` | `paid` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `none` · `possible` |
| `studio_job_status` | `read` | `job_id*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `stop_job` | `delete` | `job_id*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `list_categories` | `read` | `locale="ko"` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_add_category` | `read` | `name*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_add_category` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_add_subcategory` | `read` | `category*`, `name*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_add_subcategory` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `list_presets` | `read` | `kind="character"`, `locale="ko"`, `sort="name-asc"`, `query=""`, `filters=[]`, `offset=0`, `limit=50`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_preset` | `read` | `kind="character"`, `id*` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_create_preset` | `read` | `kind*`, `name*`, `data*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_create_preset` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_update_preset` | `read` | `id*`, `kind*`, `patch*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_update_preset` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_delete_preset` | `read` | `id*`, `kind*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_delete_preset` | `delete` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `list_preset_revisions` | `read` | `id*`, `offset=0`, `limit=50`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_preset_revision` | `read` | `id*`, `revision_id*` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_restore_preset_revision` | `read` | `id*`, `revision_id*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_restore_preset_revision` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_edit_character_slot` | `read` | `id*`, `action*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_edit_character_slot` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_edit_prompt_text` | `read` | `id*`, `character_id`, `field*`, `mode*`, `value*`, `selection` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_edit_prompt_text` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_apply_character_preset` | `read` | `id*`, `source_id*`, `character_id`, `mode*`, `active`, `caret` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_apply_character_preset` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `studio_manual` | `read` | `language*`, `chapter` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `read_draft` | `read` | — | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `edit_draft` | `write` | `revision*`, `edits*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `draft_history` | `write` | `revision*`, `direction*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `load_draft` | `write` | `revision*`, `kind*`, `id*`, `index`, `mode="replace"` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `review_save_draft` | `read` | `revision*`, `name*`, `category`, `thumbnail`, `replace_id` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_save_draft` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `load_history_draft` | `write` | `revision*`, `id*`, `part*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `import_draft` | `write` | `revision*`, `apply*`, `asset`, `metadata` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `open_full_editor` | `write` | `revision*`, `confirm*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `get_status` | `read` | — | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `review_export_all_history` | `read` | `order="oldest-first"`, `expected_count*`, `expected_snapshot*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_export_all_history` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `list_history` | `read` | `offset=0`, `limit=50`, `order="oldest-first"`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_history` | `read` | `id*`, `include_prompts=false` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_history_image` | `read` | `id*`, `role="result"`, `index=0` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_export_history` | `read` | `ids*`, `role="result"`, `index=0` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_export_history` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_export_history_pair` | `read` | `id*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_export_history_pair` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_select_history_variant` | `read` | `id*`, `index*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_select_history_variant` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_delete_history` | `read` | `ids*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_delete_history` | `delete` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `list_backgrounds` | `read` | `offset=0`, `limit=50` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_background` | `read` | `id*` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_save_background` | `read` | `name*`, `asset*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_save_background` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_rename_background` | `read` | `id*`, `name*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_rename_background` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_add_background_mask` | `read` | `id*`, `name*`, `asset*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_add_background_mask` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_remove_background_mask` | `read` | `id*`, `mask_id*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_remove_background_mask` | `delete` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_export_background` | `read` | `id*`, `mask_id` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `actor` · `none` · `none` |
| `execute_export_background` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `actor` · `required` · `none` |
| `review_delete_background` | `read` | `id*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_delete_background` | `delete` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `studio_list_workspace_images` | `read` | `offset=0`, `limit=50` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `inspect_image_metadata` | `read` | `asset*`, `include_prompts=false` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `detect_pixel_grid` | `read` | `asset*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `list_wildcards` | `read` | `query=""`, `offset=0`, `limit=50`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_wildcard` | `read` | `id*`, `offset=0`, `limit=50`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `preview_wildcards` | `read` | `text*` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_create_wildcard` | `read` | `key*`, `name`, `entries*`, `selection_mode="sequential"` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_create_wildcard` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_update_wildcard` | `read` | `id*`, `name`, `entries`, `selection_mode` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_update_wildcard` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_reset_wildcard_sequence` | `read` | `id*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_reset_wildcard_sequence` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_delete_wildcard` | `read` | `id*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_delete_wildcard` | `delete` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `list_camera_works` | `read` | `offset=0`, `limit=50`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `get_camera_work` | `read` | `id*` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `preview_camera` | `read` | `preset_id*`, `camera*`, `params` | `result*`, `snapshot_sha256*`, `images` | `shared` · `none` · `none` |
| `review_save_camera_work` | `read` | `name*`, `preset_id*`, `camera*`, `params` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_save_camera_work` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `list_models` | `read` | — | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `preview_settings` | `read` | `params*`, `base=""`, `undesired=""` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `studio_inspect_tags` | `read` | `text*`, `offset=0`, `limit=50`, `expected_snapshot` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `preview_image_mode` | `read` | `asset*`, `mask`, `padding=16`, `effort="high"`, `steps=23`, `strength=0.7`, `noise=0`, `inpaint_strength=1` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `preview_image_tool` | `read` | `asset*`, `effort="high"`, `steps=23`, `operation*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `preview_generation` | `read` | `id*`, `params` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `list_references` | `read` | `offset=0`, `limit=50` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `get_reference` | `read` | `id*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `studio_plan_references` | `read` | `id*`, `version*`, `model*`, `effort*`, `mode*` | `result*`, `snapshot_sha256*`, `images` | `actor` · `none` · `none` |
| `review_rename_reference` | `read` | `id*`, `version*`, `name*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_rename_reference` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_delete_references` | `read` | `items*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_delete_references` | `delete` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_export_reference` | `read` | `id*`, `version*`, `index*`, `role="original"` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_export_reference` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_save_reference` | `read` | `name*`, `scope*`, `cards*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_save_reference` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |
| `review_replace_reference` | `read` | `name*`, `scope*`, `cards*`, `id*`, `version*` | `review*`, `executable*`, `request_id`, `review_sha256`, `expires`, `local_approval_required`, `images` | `shared` · `none` · `none` |
| `execute_replace_reference` | `write` | `request_id*`, `review_sha256*` | `committed*`, `request_id*`, `review_sha256*`, `result*`, `result_sha256*`, `images` | `shared` · `required` · `none` |

## 상세 · Details · 詳細

### `status`

Check connection, running app version and operator. No account call.

```json
{
  "name": "status",
  "description": "Check connection, running app version and operator. No account call.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "connected": {
        "type": "boolean"
      },
      "actor": {
        "type": "string"
      },
      "app_version": {
        "type": "string"
      }
    },
    "required": [
      "connected",
      "actor",
      "app_version"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "status",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "control",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `account_usage`

Query NovelAI Anlas balance and subscription usage. No purchase.

```json
{
  "name": "account_usage",
  "description": "Query NovelAI Anlas balance and subscription usage. No purchase.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": true
  },
  "_meta": {
    "chaessi.dev/effect": "online",
    "chaessi.dev/action": {
      "id": "account_usage",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": true,
      "cost": "none",
      "source": "control",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `generation_submit`

Queue a reviewed generation. Use generation_preview first and pass preview_id to bind the first image. A direct image request covers necessary Anlas within the requested limits. Do not ask again about cost. Automatic seeds and random or sequential selections may vary on repeat turns. Request IDs persist per actor across app restarts. Check job_status after uncertain delivery, never retry automatically.

```json
{
  "name": "generation_submit",
  "description": "Queue a reviewed generation. Use generation_preview first and pass preview_id to bind the first image. A direct image request covers necessary Anlas within the requested limits. Do not ask again about cost. Automatic seeds and random or sequential selections may vary on repeat turns. Request IDs persist per actor across app restarts. Check job_status after uncertain delivery, never retry automatically.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "minLength": 1
      },
      "preview_id": {
        "type": "string",
        "minLength": 1
      },
      "raw": {
        "type": "boolean"
      },
      "max_anlas": {
        "type": "integer",
        "minimum": 0,
        "description": "Maximum total estimated Anlas for the entire batch. For free only, preview with opus_available=true, require cost.anlas=0 and set max_anlas=0. The app verifies allowance before each free-only send."
      },
      "count": {
        "type": "integer",
        "minimum": 1
      },
      "keep_camera_conflicts": {
        "type": "boolean",
        "description": "Keep conflicting manual terms after reviewing generation_preview."
      }
    },
    "required": [
      "request_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "status": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "status"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": true
  },
  "_meta": {
    "chaessi.dev/effect": "paid",
    "chaessi.dev/action": {
      "id": "generation_submit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": true,
      "cost": "possible",
      "source": "control",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "cost_limit",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `job_status`

Look up a receipt by job id or request_id. Omit both to list this operator’s jobs. Retrieve results separately with history_images.

```json
{
  "name": "job_status",
  "description": "Look up a receipt by job id or request_id. Omit both to list this operator’s jobs. Retrieve results separately with history_images.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "minLength": 1
      },
      "request_id": {
        "type": "string",
        "minLength": 1
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "jobs": {
        "type": "array"
      },
      "id": {
        "type": "string"
      },
      "status": {
        "type": "string"
      }
    },
    "required": [],
    "minProperties": 1,
    "anyOf": [
      {
        "required": [
          "id"
        ]
      },
      {
        "required": [
          "jobs"
        ]
      }
    ]
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "job_status",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "control",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `job_cancel`

Stop this operator’s queued or running request. Already sent work may still incur charges.

```json
{
  "name": "job_cancel",
  "description": "Stop this operator’s queued or running request. Already sent work may still incur charges.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "minLength": 1
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "status": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "status"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "job_cancel",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "control",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_list`

Search shared records by name, id or summary, filter by exact fields and page with offset/limit. Pass snapshot as expected_snapshot on later pages. For all-history export use total and list_hash from unfiltered history.

```json
{
  "name": "library_list",
  "description": "Search shared records by name, id or summary, filter by exact fields and page with offset/limit. Pass snapshot as expected_snapshot on later pages. For all-history export use total and list_hash from unfiltered history.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character",
          "base",
          "uc",
          "params",
          "wildcard",
          "history"
        ]
      },
      "query": {
        "type": "string"
      },
      "filter": {
        "type": "object"
      },
      "categories": {
        "type": "array",
        "minItems": 1,
        "items": {
          "type": "object",
          "properties": {
            "category": {
              "type": "string"
            },
            "subCategory": {
              "type": "string"
            }
          },
          "required": [
            "category"
          ],
          "additionalProperties": false
        },
        "description": "Match any character category and optional subcategory pair."
      },
      "language": {
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      },
      "expected_snapshot": {
        "type": "string"
      },
      "sort": {
        "type": "string",
        "enum": [
          "name-asc",
          "name-desc",
          "updated-desc",
          "updated-asc",
          "created-desc",
          "created-asc"
        ]
      },
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "limit": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [
      "kind"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array"
      },
      "total": {
        "type": "integer",
        "minimum": 0
      }
    },
    "required": [
      "items",
      "total"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "library_list",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_get`

Read a saved record, or a full preset revision. History returns available asset counts and indices. Set include_prompts=false to omit prompt-bearing data.

```json
{
  "name": "library_get",
  "description": "Read a saved record, or a full preset revision. History returns available asset counts and indices. Set include_prompts=false to omit prompt-bearing data.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character",
          "base",
          "uc",
          "params",
          "wildcard",
          "history"
        ]
      },
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "prompt_only": {
        "type": "boolean",
        "description": "For preset, store or return only prompts and character cards, without settings."
      },
      "revision_id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "include_prompts": {
        "type": "boolean"
      }
    },
    "required": [
      "kind",
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "library_get",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_revisions`

List full preset save history.

```json
{
  "name": "library_revisions",
  "description": "List full preset save history.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "library_revisions",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_thumbnail`

Return the saved thumbnail at original quality.

```json
{
  "name": "library_thumbnail",
  "description": "Return the saved thumbnail at original quality.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character"
        ]
      },
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "kind",
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [
      "id"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "library_thumbnail",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_create`

Save a new shared preset or wildcard. Ignores embedded ids. Omit data to use the current editor.

```json
{
  "name": "library_create",
  "description": "Save a new shared preset or wildcard. Ignores embedded ids. Omit data to use the current editor.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "prompt_only": {
        "type": "boolean",
        "description": "For preset, store or return only prompts and character cards, without settings."
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      },
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character",
          "base",
          "uc",
          "params",
          "wildcard"
        ]
      },
      "name": {
        "type": "string"
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Character index, zero based."
      },
      "data": {
        "type": "object",
        "description": "Complete record or prompt/undesired, params, character category/subCategory. Wildcard requires key and entries or text. Defaults to sequential on creation."
      },
      "from_workspace": {
        "type": "boolean",
        "description": "Use current editor as base. Defaults true when data omitted."
      },
      "thumbnail": {
        "type": "object",
        "properties": {
          "data": {
            "type": "string"
          },
          "mimeType": {
            "type": "string",
            "enum": [
              "image/png",
              "image/webp",
              "image/jpeg"
            ]
          }
        },
        "required": [
          "data",
          "mimeType"
        ],
        "additionalProperties": false
      }
    },
    "required": [
      "kind"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "library_create",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_update`

Replace or patch a shared record. For presets use revision_id to restore, or commands to edit cards and prompts directly. Supply updated_at from the last read to guard against overwrites.

```json
{
  "name": "library_update",
  "description": "Replace or patch a shared record. For presets use revision_id to restore, or commands to edit cards and prompts directly. Supply updated_at from the last read to guard against overwrites.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "prompt_only": {
        "type": "boolean",
        "description": "For preset, store or return only prompts and character cards, without settings."
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      },
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character",
          "base",
          "uc",
          "params",
          "wildcard"
        ]
      },
      "name": {
        "type": "string"
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Character index, zero based."
      },
      "data": {
        "type": "object",
        "description": "Complete record or prompt/undesired, params, character category/subCategory. Wildcard requires key and entries or text. Defaults to sequential on creation."
      },
      "from_workspace": {
        "type": "boolean",
        "description": "Use current editor as base. Defaults true when data omitted."
      },
      "thumbnail": {
        "type": "object",
        "properties": {
          "data": {
            "type": "string"
          },
          "mimeType": {
            "type": "string",
            "enum": [
              "image/png",
              "image/webp",
              "image/jpeg"
            ]
          }
        },
        "required": [
          "data",
          "mimeType"
        ],
        "additionalProperties": false
      },
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "updated_at": {
        "type": "string"
      },
      "patch": {
        "type": "object"
      },
      "revision_id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "commands": {
        "type": "array",
        "minItems": 1,
        "maxItems": 128,
        "items": {
          "oneOf": [
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "workspace_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "name": {
                      "type": "string"
                    },
                    "base": {
                      "type": "string"
                    },
                    "undesired": {
                      "type": "string"
                    },
                    "params": {
                      "type": "object",
                      "properties": {
                        "model": {
                          "type": "string",
                          "enum": [
                            "nai-diffusion-5-full",
                            "nai-diffusion-5-curated"
                          ]
                        },
                        "effort": {
                          "type": "string",
                          "enum": [
                            "high",
                            "medium"
                          ]
                        },
                        "dataset": {
                          "type": "string",
                          "enum": [
                            "anime",
                            "furry"
                          ]
                        },
                        "width": {
                          "type": "integer"
                        },
                        "height": {
                          "type": "integer"
                        },
                        "steps": {
                          "type": "integer"
                        },
                        "scale": {
                          "type": "number"
                        },
                        "cfg_rescale": {
                          "type": "number"
                        },
                        "sampler": {
                          "type": "string",
                          "enum": [
                            "k_euler_ancestral",
                            "k_euler",
                            "k_dpmpp_2s_ancestral",
                            "k_dpmpp_2m_sde",
                            "k_dpmpp_2m",
                            "k_dpmpp_sde"
                          ]
                        },
                        "seed": {
                          "type": [
                            "integer",
                            "null"
                          ]
                        },
                        "extra_noise_seed": {
                          "type": [
                            "integer",
                            "null"
                          ]
                        },
                        "n_samples": {
                          "type": "integer",
                          "enum": [
                            1
                          ]
                        },
                        "noise_schedule": {
                          "type": "string"
                        },
                        "qualityToggle": {
                          "type": "boolean"
                        },
                        "qualityPreset": {
                          "type": "string",
                          "enum": [
                            "standard",
                            "light",
                            "none"
                          ]
                        },
                        "ucPreset": {
                          "type": "integer",
                          "minimum": 0,
                          "maximum": 4
                        },
                        "transparentBackground": {
                          "type": "boolean"
                        },
                        "sm": {
                          "type": "boolean"
                        },
                        "sm_dyn": {
                          "type": "boolean"
                        },
                        "dynamic_thresholding": {
                          "type": "boolean"
                        }
                      },
                      "required": [],
                      "additionalProperties": false
                    },
                    "characters": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "id": {
                            "type": "string"
                          },
                          "name": {
                            "type": "string"
                          },
                          "enabled": {
                            "type": "boolean"
                          },
                          "prompt": {
                            "type": "string"
                          },
                          "undesired": {
                            "type": "string"
                          },
                          "position_mode": {
                            "type": "string",
                            "enum": [
                              "auto",
                              "custom"
                            ]
                          },
                          "centers": {
                            "type": "array",
                            "items": {
                              "type": "object",
                              "properties": {
                                "x": {
                                  "type": "number",
                                  "minimum": 0,
                                  "maximum": 1
                                },
                                "y": {
                                  "type": "number",
                                  "minimum": 0,
                                  "maximum": 1
                                }
                              },
                              "required": [
                                "x",
                                "y"
                              ],
                              "additionalProperties": false
                            }
                          }
                        },
                        "required": [],
                        "additionalProperties": false
                      }
                    },
                    "position_mode": {
                      "type": "string",
                      "enum": [
                        "auto",
                        "custom"
                      ]
                    }
                  },
                  "required": [],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "character_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "slot_id": {
                      "type": "string",
                      "minLength": 1,
                      "description": "Unique saved character ID instead of index."
                    },
                    "to": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "character": {
                      "type": "object",
                      "properties": {
                        "name": {
                          "type": "string"
                        },
                        "enabled": {
                          "type": "boolean"
                        },
                        "prompt": {
                          "type": "string"
                        },
                        "undesired": {
                          "type": "string"
                        },
                        "position_mode": {
                          "type": "string",
                          "enum": [
                            "auto",
                            "custom"
                          ]
                        },
                        "centers": {
                          "type": "array",
                          "items": {
                            "type": "object",
                            "properties": {
                              "x": {
                                "type": "number",
                                "minimum": 0,
                                "maximum": 1
                              },
                              "y": {
                                "type": "number",
                                "minimum": 0,
                                "maximum": 1
                              }
                            },
                            "required": [
                              "x",
                              "y"
                            ],
                            "additionalProperties": false
                          }
                        }
                      },
                      "required": [],
                      "additionalProperties": false
                    }
                  },
                  "required": [],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "character_remove"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    }
                  },
                  "required": [
                    "index"
                  ],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "prompt_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "slot_id": {
                      "type": "string",
                      "minLength": 1,
                      "description": "Unique saved character ID instead of index."
                    },
                    "mode": {
                      "type": "string",
                      "enum": [
                        "replace",
                        "append"
                      ]
                    },
                    "field": {
                      "type": "string",
                      "enum": [
                        "positive",
                        "undesired"
                      ]
                    },
                    "text": {
                      "type": "string"
                    },
                    "wildcard_id": {
                      "type": "string"
                    },
                    "start": {
                      "type": "integer"
                    },
                    "end": {
                      "type": "integer"
                    }
                  },
                  "required": [
                    "field"
                  ],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "preset_apply"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "kind": {
                      "type": "string",
                      "enum": [
                        "preset",
                        "character",
                        "base",
                        "uc",
                        "params"
                      ]
                    },
                    "id": {
                      "type": "string"
                    },
                    "revision_id": {
                      "type": "string"
                    },
                    "include_settings": {
                      "type": "boolean"
                    },
                    "slot_id": {
                      "type": "string",
                      "minLength": 1,
                      "description": "Unique saved character ID instead of index."
                    },
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "action": {
                      "type": "string",
                      "enum": [
                        "replace",
                        "append"
                      ]
                    },
                    "prompt_offset": {
                      "type": [
                        "integer",
                        "null"
                      ]
                    },
                    "undesired_offset": {
                      "type": [
                        "integer",
                        "null"
                      ]
                    }
                  },
                  "required": [
                    "kind",
                    "id"
                  ],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            }
          ]
        }
      }
    },
    "required": [
      "kind",
      "id",
      "updated_at"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "library_update",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `library_delete`

Delete one shared record by kind and id, including associated files.

```json
{
  "name": "library_delete",
  "description": "Delete one shared record by kind and id, including associated files.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character",
          "base",
          "uc",
          "params",
          "wildcard",
          "history"
        ]
      },
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "kind",
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "library_delete",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `category_list`

List character categories and subcategories.

```json
{
  "name": "category_list",
  "description": "List character categories and subcategories.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "category_list",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `category_add`

Create a category, or a subcategory when parent is supplied.

```json
{
  "name": "category_add",
  "description": "Create a category, or a subcategory when parent is supplied.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "parent": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "category_add",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `wildcard_preview`

Preview arbitrary text and sequential_choices, or sample one saved id without advancing. export_text applies to id only.

```json
{
  "name": "wildcard_preview",
  "description": "Preview arbitrary text and sequential_choices, or sample one saved id without advancing. export_text applies to id only.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "text": {
        "type": "string"
      },
      "export_text": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "wildcard_preview",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `wildcard_reset`

Reset sequential selection for a saved wildcard.

```json
{
  "name": "wildcard_reset",
  "description": "Reset sequential selection for a saved wildcard.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "wildcard_reset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `history_images`

Return selected original PNGs in order. For large transfers use one id at a time or history_chunk.

```json
{
  "name": "history_images",
  "description": "Return selected original PNGs in order. For large transfers use one id at a time or history_chunk.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "type": "array",
        "minItems": 1,
        "items": {
          "type": "string",
          "pattern": "^[a-zA-Z0-9_-]+$"
        }
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based reference or variant number. Other roles use 0."
      },
      "preview": {
        "type": "boolean",
        "description": "Metadata-free white background PNG, up to 512 px, no enlargement."
      }
    },
    "required": [
      "ids"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "records": {
        "type": "array"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [
      "records"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "history_images",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `history_chunk`

Read a byte range of one original PNG as base64, with total size and SHA256. Offset is in bytes.

```json
{
  "name": "history_chunk",
  "description": "Read a byte range of one original PNG as base64, with total size and SHA256. Offset is in bytes.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based reference or variant number. Other roles use 0."
      },
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "length": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [
      "id",
      "offset",
      "length"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string"
      },
      "offset": {
        "type": "number"
      }
    },
    "required": [
      "data",
      "offset"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "history_chunk",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `history_export`

Save selected (ids) or all (all=true) PNGs without overwrite. For all, verify expected_count and expected_list_hash from library_list.

```json
{
  "name": "history_export",
  "description": "Save selected (ids) or all (all=true) PNGs without overwrite. For all, verify expected_count and expected_list_hash from library_list.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "type": "array",
        "minItems": 1,
        "items": {
          "type": "string",
          "pattern": "^[a-zA-Z0-9_-]+$"
        }
      },
      "all": {
        "type": "boolean"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based reference or variant number. Other roles use 0."
      },
      "expected_count": {
        "type": "integer",
        "minimum": 0
      },
      "expected_list_hash": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "saved": {
        "type": "number"
      },
      "failed": {
        "type": "number"
      }
    },
    "required": [
      "saved",
      "failed"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "history_export",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `history_delete`

Delete selected history records and their files.

```json
{
  "name": "history_delete",
  "description": "Delete selected history records and their files.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "type": "array",
        "minItems": 1,
        "items": {
          "type": "string",
          "pattern": "^[a-zA-Z0-9_-]+$"
        }
      }
    },
    "required": [
      "ids"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "history_delete",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "library",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `editor_options`

List model profiles, active generation modes, resolution presets and camera controls.

```json
{
  "name": "editor_options",
  "description": "List model profiles, active generation modes, resolution presets and camera controls.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "models": {
        "type": "array"
      },
      "camera": {
        "type": "object"
      }
    },
    "required": [
      "models",
      "camera"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "editor_options",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_get`

Read this operator’s revision, current preset, prompts, camera, generation mode and undo state. Images are retrieved separately.

```json
{
  "name": "workspace_get",
  "description": "Read this operator’s revision, current preset, prompts, camera, generation mode and undo state. Images are retrieved separately.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "workspace_get",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_edit`

Patch the current draft. Model and Effort switch first. Supplied characters replace the list. Prompts are literal.

```json
{
  "name": "workspace_edit",
  "description": "Patch the current draft. Model and Effort switch first. Supplied characters replace the list. Prompts are literal.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "base": {
        "type": "string"
      },
      "undesired": {
        "type": "string"
      },
      "params": {
        "type": "object",
        "properties": {
          "model": {
            "type": "string",
            "enum": [
              "nai-diffusion-5-full",
              "nai-diffusion-5-curated"
            ]
          },
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "dataset": {
            "type": "string",
            "enum": [
              "anime",
              "furry"
            ]
          },
          "width": {
            "type": "integer"
          },
          "height": {
            "type": "integer"
          },
          "steps": {
            "type": "integer"
          },
          "scale": {
            "type": "number"
          },
          "cfg_rescale": {
            "type": "number"
          },
          "sampler": {
            "type": "string",
            "enum": [
              "k_euler_ancestral",
              "k_euler",
              "k_dpmpp_2s_ancestral",
              "k_dpmpp_2m_sde",
              "k_dpmpp_2m",
              "k_dpmpp_sde"
            ]
          },
          "seed": {
            "type": [
              "integer",
              "null"
            ]
          },
          "extra_noise_seed": {
            "type": [
              "integer",
              "null"
            ]
          },
          "n_samples": {
            "type": "integer",
            "enum": [
              1
            ]
          },
          "noise_schedule": {
            "type": "string"
          },
          "qualityToggle": {
            "type": "boolean"
          },
          "qualityPreset": {
            "type": "string",
            "enum": [
              "standard",
              "light",
              "none"
            ]
          },
          "ucPreset": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "transparentBackground": {
            "type": "boolean"
          },
          "sm": {
            "type": "boolean"
          },
          "sm_dyn": {
            "type": "boolean"
          },
          "dynamic_thresholding": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "characters": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "enabled": {
              "type": "boolean"
            },
            "prompt": {
              "type": "string"
            },
            "undesired": {
              "type": "string"
            },
            "position_mode": {
              "type": "string",
              "enum": [
                "auto",
                "custom"
              ]
            },
            "centers": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number",
                    "minimum": 0,
                    "maximum": 1
                  },
                  "y": {
                    "type": "number",
                    "minimum": 0,
                    "maximum": 1
                  }
                },
                "required": [
                  "x",
                  "y"
                ],
                "additionalProperties": false
              }
            }
          },
          "required": [],
          "additionalProperties": false
        }
      },
      "position_mode": {
        "type": "string",
        "enum": [
          "auto",
          "custom"
        ]
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_reset`

Clear the temporary workbench including images and camera. Undoable. Saved data is retained.

```json
{
  "name": "workspace_reset",
  "description": "Clear the temporary workbench including images and camera. Undoable. Saved data is retained.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "workspace_reset",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_previous`

Swap the current preset with the preceding workbench. This is separate from step-by-step undo.

```json
{
  "name": "workspace_previous",
  "description": "Swap the current preset with the preceding workbench. This is separate from step-by-step undo.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_previous",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_restore`

Restore the last saved or loaded full preset for this operator.

```json
{
  "name": "workspace_restore",
  "description": "Restore the last saved or loaded full preset for this operator.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_restore",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_undo`

Undo the preceding draft operation, including image state.

```json
{
  "name": "workspace_undo",
  "description": "Undo the preceding draft operation, including image state.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_undo",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_redo`

Reapply the undone draft operation.

```json
{
  "name": "workspace_redo",
  "description": "Reapply the undone draft operation.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_redo",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `character_edit`

Patch or move a character by index. Omit index to add a slot. Use to for its final zero-based position.

```json
{
  "name": "character_edit",
  "description": "Patch or move a character by index. Omit index to add a slot. Use to for its final zero-based position.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based character slot. Omit for Base on prompt operations."
      },
      "slot_id": {
        "type": "string",
        "minLength": 1,
        "description": "Unique saved character ID instead of index."
      },
      "to": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based character slot. Omit for Base on prompt operations."
      },
      "character": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string"
          },
          "enabled": {
            "type": "boolean"
          },
          "prompt": {
            "type": "string"
          },
          "undesired": {
            "type": "string"
          },
          "position_mode": {
            "type": "string",
            "enum": [
              "auto",
              "custom"
            ]
          },
          "centers": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "x": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                },
                "y": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                }
              },
              "required": [
                "x",
                "y"
              ],
              "additionalProperties": false
            }
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "character_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `character_remove`

Remove a character from the temporary draft. No saved file is changed.

```json
{
  "name": "character_remove",
  "description": "Remove a character from the temporary draft. No saved file is changed.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based character slot. Omit for Base on prompt operations."
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "index"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "character_remove",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `prompt_edit`

Replace a UTF-16 range with literal text or a stored wildcard by ID. With no range, replace the field. For insertion set start alone. Mode append concatenates the literal input.

```json
{
  "name": "prompt_edit",
  "description": "Replace a UTF-16 range with literal text or a stored wildcard by ID. With no range, replace the field. For insertion set start alone. Mode append concatenates the literal input.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based character slot. Omit for Base on prompt operations."
      },
      "slot_id": {
        "type": "string",
        "minLength": 1,
        "description": "Unique saved character ID instead of index."
      },
      "mode": {
        "type": "string",
        "enum": [
          "replace",
          "append"
        ]
      },
      "field": {
        "type": "string",
        "enum": [
          "positive",
          "undesired"
        ]
      },
      "text": {
        "type": "string"
      },
      "wildcard_id": {
        "type": "string"
      },
      "start": {
        "type": "integer"
      },
      "end": {
        "type": "integer"
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "field"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "prompt_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `preset_apply`

Load prompts and cards, retaining current settings. Set include_settings to explicitly restore a full snapshot or revision. Append uses remembered or supplied UTF-16 carets. Use null for newline fallback.

```json
{
  "name": "preset_apply",
  "description": "Load prompts and cards, retaining current settings. Set include_settings to explicitly restore a full snapshot or revision. Append uses remembered or supplied UTF-16 carets. Use null for newline fallback.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "preset",
          "character",
          "base",
          "uc",
          "params"
        ]
      },
      "id": {
        "type": "string"
      },
      "revision_id": {
        "type": "string"
      },
      "include_settings": {
        "type": "boolean"
      },
      "slot_id": {
        "type": "string",
        "minLength": 1,
        "description": "Unique saved character ID instead of index."
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "description": "Zero-based character slot. Omit for Base on prompt operations."
      },
      "action": {
        "type": "string",
        "enum": [
          "replace",
          "append"
        ]
      },
      "prompt_offset": {
        "type": [
          "integer",
          "null"
        ]
      },
      "undesired_offset": {
        "type": [
          "integer",
          "null"
        ]
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "kind",
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "preset_apply",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `history_apply`

Reuse a History seed, params, full draft, new camera or recorded camera. Use the image tools for source pixels.

```json
{
  "name": "history_apply",
  "description": "Reuse a History seed, params, full draft, new camera or recorded camera. Use the image tools for source pixels.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "part": {
        "type": "string",
        "enum": [
          "seed",
          "params",
          "preset",
          "camera_new",
          "camera_resume"
        ]
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "id",
      "part"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "history_apply",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `import_parse`

Inspect raw NovelAI JSON with the app importer without changing the draft.

```json
{
  "name": "import_parse",
  "description": "Inspect raw NovelAI JSON with the app importer without changing the draft.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "raw_json": {
        "anyOf": [
          {
            "type": "string"
          },
          {
            "type": "object",
            "additionalProperties": true
          }
        ]
      }
    },
    "required": [
      "raw_json"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "import_result": {
        "type": "object"
      }
    },
    "required": [
      "import_result"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "import_parse",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `import_apply`

Apply raw JSON or the import_result from the app JSON/image reader. Omit options for all fields. camera_new starts a fresh camera from the imported draft.

```json
{
  "name": "import_apply",
  "description": "Apply raw JSON or the import_result from the app JSON/image reader. Omit options for all fields. camera_new starts a fresh camera from the imported draft.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "raw_json": {
        "anyOf": [
          {
            "type": "string"
          },
          {
            "type": "object",
            "additionalProperties": true
          }
        ]
      },
      "import_result": {
        "type": "object",
        "additionalProperties": true
      },
      "camera_new": {
        "type": "boolean"
      },
      "options": {
        "type": "object",
        "properties": {
          "applyBasePrompt": {
            "type": "boolean"
          },
          "applyUndesired": {
            "type": "boolean"
          },
          "applyCharacters": {
            "type": "boolean"
          },
          "applyParams": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "import_apply",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `camera_get`

Inspect current camera, generated copy and conflicts, list saved work, or fetch one work by id.

```json
{
  "name": "camera_get",
  "description": "Inspect current camera, generated copy and conflicts, list saved work, or fetch one work by id.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "list": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "camera_get",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `camera_edit`

Patch camera, optionally reset first. Set enabled to apply it on generation. Does not overwrite prompt text.

```json
{
  "name": "camera_edit",
  "description": "Patch camera, optionally reset first. Set enabled to apply it on generation. Does not overwrite prompt text.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "reset": {
        "type": "boolean"
      },
      "camera": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "excludeBaseTags": {
            "type": "boolean"
          },
          "yaw": {
            "type": "number"
          },
          "elevation": {
            "type": "number"
          },
          "roll": {
            "type": "number"
          },
          "tilt": {
            "type": "number"
          },
          "pan": {
            "type": "number"
          },
          "shot": {
            "type": "string",
            "enum": [
              "close-up",
              "upper body",
              "cowboy shot",
              "full body",
              "wide shot"
            ]
          },
          "height": {
            "type": "string",
            "enum": [
              "none",
              "eye-level",
              "waist-level view",
              "ground-level view"
            ]
          },
          "weights": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "number"
              },
              "direction": {
                "type": "number"
              },
              "elevation": {
                "type": "number"
              },
              "height": {
                "type": "number"
              },
              "pan": {
                "type": "number"
              },
              "tilt": {
                "type": "number"
              },
              "roll": {
                "type": "number"
              }
            },
            "required": [],
            "additionalProperties": false
          },
          "overrides": {
            "type": "object",
            "properties": {
              "shot": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              },
              "direction": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              },
              "elevation": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              },
              "height": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              },
              "pan": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              },
              "tilt": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              },
              "roll": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "Use null to restore automatic wording."
              }
            },
            "required": [],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "camera_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `camera_save`

Save current camera, prompts and settings as new named work in the shared app library.

```json
{
  "name": "camera_save",
  "description": "Save current camera, prompts and settings as new named work in the shared app library.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "camera_save",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `camera_load`

Resume saved camera work in Text to Image mode.

```json
{
  "name": "camera_load",
  "description": "Resume saved camera work in Text to Image mode.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "camera_load",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `inspect_tags`

Inspect literal prompt segments, whitespace, duplicates and camera terms. UTF-16 offsets are end-exclusive.

```json
{
  "name": "inspect_tags",
  "description": "Inspect literal prompt segments, whitespace, duplicates and camera terms. UTF-16 offsets are end-exclusive.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": {
        "type": "string"
      }
    },
    "required": [
      "text"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "text": {
        "type": "string"
      },
      "offset_unit": {
        "type": "string"
      },
      "tags": {
        "type": "array",
        "items": {
          "type": "object"
        }
      },
      "duplicates": {
        "type": "array",
        "items": {
          "type": "object"
        }
      },
      "camera_tags": {
        "type": "array",
        "items": {
          "type": "object"
        }
      }
    },
    "required": [
      "text",
      "offset_unit",
      "tags",
      "duplicates",
      "camera_tags"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "inspect_tags",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `prompt_tokens`

Count the current editor text with the app model tokenizer and context ranges. No clipping.

```json
{
  "name": "prompt_tokens",
  "description": "Count the current editor text with the app model tokenizer and context ranges. No clipping.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "prompt_tokens",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `generation_preview`

Preview the first request without external calls or counter advancement. Pass the single-use preview_id to generation_submit. max_anlas covers all turns without assuming free allowance. Random text, sequential choices and automatic seeds may vary after turn one.

```json
{
  "name": "generation_preview",
  "description": "Preview the first request without external calls or counter advancement. Pass the single-use preview_id to generation_submit. max_anlas covers all turns without assuming free allowance. Random text, sequential choices and automatic seeds may vary after turn one.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "opus_available": {
        "type": [
          "boolean",
          "null"
        ],
        "description": "Optional value from account usage. If absent, eligible estimates are conditional."
      },
      "raw": {
        "type": "boolean"
      },
      "count": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "payload": {
        "type": "object"
      }
    },
    "required": [
      "payload"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "generation_preview",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `generation_cost`

Estimate Anlas for one image including effective reference fees. No network request.

```json
{
  "name": "generation_cost",
  "description": "Estimate Anlas for one image including effective reference fees. No network request.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "opus_available": {
        "type": [
          "boolean",
          "null"
        ],
        "description": "Optional value from account usage. If absent, eligible estimates are conditional."
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "reference_anlas": {
        "type": "number"
      }
    },
    "required": [
      "reference_anlas"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "generation_cost",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_batch`

Apply 1–128 ordered draft commands atomically with a single Undo. Read revision with workspace_get first.

```json
{
  "name": "workspace_batch",
  "description": "Apply 1–128 ordered draft commands atomically with a single Undo. Read revision with workspace_get first.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "commands": {
        "type": "array",
        "minItems": 1,
        "maxItems": 128,
        "items": {
          "oneOf": [
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "workspace_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "name": {
                      "type": "string"
                    },
                    "base": {
                      "type": "string"
                    },
                    "undesired": {
                      "type": "string"
                    },
                    "params": {
                      "type": "object",
                      "properties": {
                        "model": {
                          "type": "string",
                          "enum": [
                            "nai-diffusion-5-full",
                            "nai-diffusion-5-curated"
                          ]
                        },
                        "effort": {
                          "type": "string",
                          "enum": [
                            "high",
                            "medium"
                          ]
                        },
                        "dataset": {
                          "type": "string",
                          "enum": [
                            "anime",
                            "furry"
                          ]
                        },
                        "width": {
                          "type": "integer"
                        },
                        "height": {
                          "type": "integer"
                        },
                        "steps": {
                          "type": "integer"
                        },
                        "scale": {
                          "type": "number"
                        },
                        "cfg_rescale": {
                          "type": "number"
                        },
                        "sampler": {
                          "type": "string",
                          "enum": [
                            "k_euler_ancestral",
                            "k_euler",
                            "k_dpmpp_2s_ancestral",
                            "k_dpmpp_2m_sde",
                            "k_dpmpp_2m",
                            "k_dpmpp_sde"
                          ]
                        },
                        "seed": {
                          "type": [
                            "integer",
                            "null"
                          ]
                        },
                        "extra_noise_seed": {
                          "type": [
                            "integer",
                            "null"
                          ]
                        },
                        "n_samples": {
                          "type": "integer",
                          "enum": [
                            1
                          ]
                        },
                        "noise_schedule": {
                          "type": "string"
                        },
                        "qualityToggle": {
                          "type": "boolean"
                        },
                        "qualityPreset": {
                          "type": "string",
                          "enum": [
                            "standard",
                            "light",
                            "none"
                          ]
                        },
                        "ucPreset": {
                          "type": "integer",
                          "minimum": 0,
                          "maximum": 4
                        },
                        "transparentBackground": {
                          "type": "boolean"
                        },
                        "sm": {
                          "type": "boolean"
                        },
                        "sm_dyn": {
                          "type": "boolean"
                        },
                        "dynamic_thresholding": {
                          "type": "boolean"
                        }
                      },
                      "required": [],
                      "additionalProperties": false
                    },
                    "characters": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "id": {
                            "type": "string"
                          },
                          "name": {
                            "type": "string"
                          },
                          "enabled": {
                            "type": "boolean"
                          },
                          "prompt": {
                            "type": "string"
                          },
                          "undesired": {
                            "type": "string"
                          },
                          "position_mode": {
                            "type": "string",
                            "enum": [
                              "auto",
                              "custom"
                            ]
                          },
                          "centers": {
                            "type": "array",
                            "items": {
                              "type": "object",
                              "properties": {
                                "x": {
                                  "type": "number",
                                  "minimum": 0,
                                  "maximum": 1
                                },
                                "y": {
                                  "type": "number",
                                  "minimum": 0,
                                  "maximum": 1
                                }
                              },
                              "required": [
                                "x",
                                "y"
                              ],
                              "additionalProperties": false
                            }
                          }
                        },
                        "required": [],
                        "additionalProperties": false
                      }
                    },
                    "position_mode": {
                      "type": "string",
                      "enum": [
                        "auto",
                        "custom"
                      ]
                    }
                  },
                  "required": [],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "character_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "slot_id": {
                      "type": "string",
                      "minLength": 1,
                      "description": "Unique saved character ID instead of index."
                    },
                    "to": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "character": {
                      "type": "object",
                      "properties": {
                        "name": {
                          "type": "string"
                        },
                        "enabled": {
                          "type": "boolean"
                        },
                        "prompt": {
                          "type": "string"
                        },
                        "undesired": {
                          "type": "string"
                        },
                        "position_mode": {
                          "type": "string",
                          "enum": [
                            "auto",
                            "custom"
                          ]
                        },
                        "centers": {
                          "type": "array",
                          "items": {
                            "type": "object",
                            "properties": {
                              "x": {
                                "type": "number",
                                "minimum": 0,
                                "maximum": 1
                              },
                              "y": {
                                "type": "number",
                                "minimum": 0,
                                "maximum": 1
                              }
                            },
                            "required": [
                              "x",
                              "y"
                            ],
                            "additionalProperties": false
                          }
                        }
                      },
                      "required": [],
                      "additionalProperties": false
                    }
                  },
                  "required": [],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "character_remove"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    }
                  },
                  "required": [
                    "index"
                  ],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "prompt_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "index": {
                      "type": "integer",
                      "minimum": 0,
                      "description": "Zero-based character slot. Omit for Base on prompt operations."
                    },
                    "slot_id": {
                      "type": "string",
                      "minLength": 1,
                      "description": "Unique saved character ID instead of index."
                    },
                    "mode": {
                      "type": "string",
                      "enum": [
                        "replace",
                        "append"
                      ]
                    },
                    "field": {
                      "type": "string",
                      "enum": [
                        "positive",
                        "undesired"
                      ]
                    },
                    "text": {
                      "type": "string"
                    },
                    "wildcard_id": {
                      "type": "string"
                    },
                    "start": {
                      "type": "integer"
                    },
                    "end": {
                      "type": "integer"
                    }
                  },
                  "required": [
                    "field"
                  ],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "op": {
                  "type": "string",
                  "enum": [
                    "camera_edit"
                  ]
                },
                "args": {
                  "type": "object",
                  "properties": {
                    "reset": {
                      "type": "boolean"
                    },
                    "camera": {
                      "type": "object",
                      "properties": {
                        "enabled": {
                          "type": "boolean"
                        },
                        "excludeBaseTags": {
                          "type": "boolean"
                        },
                        "yaw": {
                          "type": "number"
                        },
                        "elevation": {
                          "type": "number"
                        },
                        "roll": {
                          "type": "number"
                        },
                        "tilt": {
                          "type": "number"
                        },
                        "pan": {
                          "type": "number"
                        },
                        "shot": {
                          "type": "string",
                          "enum": [
                            "close-up",
                            "upper body",
                            "cowboy shot",
                            "full body",
                            "wide shot"
                          ]
                        },
                        "height": {
                          "type": "string",
                          "enum": [
                            "none",
                            "eye-level",
                            "waist-level view",
                            "ground-level view"
                          ]
                        },
                        "weights": {
                          "type": "object",
                          "properties": {
                            "shot": {
                              "type": "number"
                            },
                            "direction": {
                              "type": "number"
                            },
                            "elevation": {
                              "type": "number"
                            },
                            "height": {
                              "type": "number"
                            },
                            "pan": {
                              "type": "number"
                            },
                            "tilt": {
                              "type": "number"
                            },
                            "roll": {
                              "type": "number"
                            }
                          },
                          "required": [],
                          "additionalProperties": false
                        },
                        "overrides": {
                          "type": "object",
                          "properties": {
                            "shot": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            },
                            "direction": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            },
                            "elevation": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            },
                            "height": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            },
                            "pan": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            },
                            "tilt": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            },
                            "roll": {
                              "type": [
                                "string",
                                "null"
                              ],
                              "description": "Use null to restore automatic wording."
                            }
                          },
                          "required": [],
                          "additionalProperties": false
                        }
                      },
                      "required": [],
                      "additionalProperties": false
                    }
                  },
                  "required": [],
                  "additionalProperties": false
                }
              },
              "required": [
                "op",
                "args"
              ],
              "additionalProperties": false
            }
          ]
        }
      },
      "expected_revision": {
        "type": "string",
        "minLength": 1,
        "description": "Revision returned by workspace_get. Stale edits fail without changing the draft."
      }
    },
    "required": [
      "commands",
      "expected_revision"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object"
      },
      "mode": {
        "type": "string"
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      }
    },
    "required": [
      "preset",
      "mode",
      "can_undo",
      "can_redo"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_batch",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "editor",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_status`

Inspect working source, model-specific controls, mask coverage, background, local edits, independent composite, composition and reference cards.

```json
{
  "name": "image_status",
  "description": "Inspect working source, model-specific controls, mask coverage, background, local edits, independent composite, composition and reference cards.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "mode": {
        "type": "string"
      },
      "settings": {
        "type": "object"
      },
      "coverage": {
        "type": "number"
      },
      "cards": {
        "type": "array"
      }
    },
    "required": [
      "mode",
      "settings",
      "coverage",
      "cards"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "image_status",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_source`

Set or clear the generation source and reset mask. Original bytes are kept. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "image_source",
  "description": "Set or clear the generation source and reset mask. Original bytes are kept. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "clear": {
        "type": "boolean"
      },
      "mode": {
        "type": "string",
        "enum": [
          "text-to-image",
          "image-to-image",
          "inpaint"
        ]
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "mode": {
        "type": "string"
      },
      "settings": {
        "type": "object"
      },
      "coverage": {
        "type": "number"
      },
      "cards": {
        "type": "array"
      }
    },
    "required": [
      "mode",
      "settings",
      "coverage",
      "cards"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "image_source",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_settings`

Change generation mode and per-model image settings. Fixed backgrounds use Inpaint strength 1.

```json
{
  "name": "image_settings",
  "description": "Change generation mode and per-model image settings. Fixed backgrounds use Inpaint strength 1.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "mode": {
        "type": "string",
        "enum": [
          "text-to-image",
          "image-to-image",
          "inpaint"
        ]
      },
      "i2iStrength": {
        "type": "number",
        "minimum": 0.01,
        "maximum": 1
      },
      "i2iNoise": {
        "type": "number",
        "minimum": 0,
        "maximum": 0.99
      },
      "inpaintStrength": {
        "type": "number",
        "minimum": 0.01,
        "maximum": 1
      },
      "generationPadding": {
        "type": "integer",
        "minimum": 0,
        "maximum": 32,
        "multipleOf": 4
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "mode": {
        "type": "string"
      },
      "settings": {
        "type": "object"
      },
      "coverage": {
        "type": "number"
      },
      "cards": {
        "type": "array"
      }
    },
    "required": [
      "mode",
      "settings",
      "coverage",
      "cards"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "image_settings",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_mask`

Replace with matching PNG, clear, or paint on the current mask in source pixels. RGB selects white on black, alpha selects opaque pixels. History masks use RGB.

```json
{
  "name": "image_mask",
  "description": "Replace with matching PNG, clear, or paint on the current mask in source pixels. RGB selects white on black, alpha selects opaque pixels. History masks use RGB.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "clear": {
        "type": "boolean"
      },
      "strokes": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "tool": {
              "type": "string",
              "enum": [
                "brush",
                "eraser"
              ]
            },
            "size": {
              "type": "number",
              "minimum": 1,
              "maximum": 512
            },
            "points": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number"
                  },
                  "y": {
                    "type": "number"
                  }
                },
                "required": [
                  "x",
                  "y"
                ],
                "additionalProperties": false
              },
              "minItems": 1
            }
          },
          "required": [
            "tool",
            "points"
          ],
          "additionalProperties": false
        },
        "minItems": 1
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "coverage": {
        "type": "number"
      }
    },
    "required": [
      "coverage"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "image_mask",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_read`

Return image bytes, optionally by byte range. from=generationMask uses current padding and 8px alignment. preview=true returns a metadata-free PNG on white within 512px. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "image_read",
  "description": "Return image bytes, optionally by byte range. from=generationMask uses current padding and 8px alignment. preview=true returns a metadata-free PNG on white within 512px. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "preview": {
        "type": "boolean"
      },
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "length": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      },
      "mimeType": {
        "type": "string"
      },
      "bytes": {
        "type": "number"
      }
    },
    "required": [
      "mimeType"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "image_read",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `prepare_inpaint_mask`

Get the exact padded 8px-aligned PNG before generation. Supply a black/white selection PNG or use the current selection.

```json
{
  "name": "prepare_inpaint_mask",
  "description": "Get the exact padded 8px-aligned PNG before generation. Supply a black/white selection PNG or use the current selection.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string"
      },
      "padding": {
        "type": "integer",
        "minimum": 0,
        "maximum": 32,
        "multipleOf": 4
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "mimeType": {
        "type": "string"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [
      "mimeType"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "prepare_inpaint_mask",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `list_workspace_images`

List images and stored pair ZIPs in this operator’s app folder. Use file_id and the listed entry for ZIP images.

```json
{
  "name": "list_workspace_images",
  "description": "List images and stored pair ZIPs in this operator’s app folder. Use file_id and the listed entry for ZIP images.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "limit": {
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array"
      },
      "total": {
        "type": "integer",
        "minimum": 0
      }
    },
    "required": [
      "items",
      "total"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_workspace_images",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_read`

Read original file bytes (including ZIP) as base64, optionally by byte range.

```json
{
  "name": "workspace_read",
  "description": "Read original file bytes (including ZIP) as base64, optionally by byte range.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "length": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [
      "file_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "workspace_read",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `workspace_export`

Save a new file in this operator’s folder. Supply one image input, background_id with optional mask_id, saved_reference, pair_ids of Inpaint results, or pair_zip base64. preview saves only a clean thumbnail.

```json
{
  "name": "workspace_export",
  "description": "Save a new file in this operator’s folder. Supply one image input, background_id with optional mask_id, saved_reference, pair_ids of Inpaint results, or pair_zip base64. preview saves only a clean thumbnail.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "preview": {
        "type": "boolean"
      },
      "pair_ids": {
        "type": "array",
        "items": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]+$"
        },
        "minItems": 1
      },
      "pair_zip": {
        "type": "string"
      },
      "background_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "mask_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "saved_reference": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[A-Za-z0-9_-]+$"
          },
          "version": {
            "type": "integer",
            "minimum": 1
          },
          "slot": {
            "type": "integer",
            "minimum": 0
          }
        },
        "required": [
          "id",
          "version",
          "slot"
        ],
        "additionalProperties": false
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "workspace_export",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_metadata`

Read metadata with the app importer for later import_result application. Set include_prompts=false for detection flags only. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "image_metadata",
  "description": "Read metadata with the app importer for later import_result application. Set include_prompts=false for detection flags only. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "include_prompts": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "import_result": {
        "type": "object"
      }
    },
    "required": [
      "import_result"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "image_metadata",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_canvas`

Apply ordered edits. Omit input to continue on Canvas or start from original. Use image_read from canvas for preview.

```json
{
  "name": "image_canvas",
  "description": "Apply ordered edits. Omit input to continue on Canvas or start from original. Use image_read from canvas for preview.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "actions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "tool": {
              "type": "string",
              "enum": [
                "pen",
                "eraser",
                "fill",
                "crop",
                "resize"
              ]
            },
            "color": {
              "type": "string",
              "pattern": "^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$",
              "description": "RGB or RGBA hex. Pen blends once per stroke. Fill replaces RGBA."
            },
            "size": {
              "type": "number",
              "minimum": 1,
              "maximum": 512
            },
            "points": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number"
                  },
                  "y": {
                    "type": "number"
                  }
                },
                "required": [
                  "x",
                  "y"
                ],
                "additionalProperties": false
              },
              "minItems": 1
            },
            "x": {
              "type": "integer",
              "minimum": 0
            },
            "y": {
              "type": "integer",
              "minimum": 0
            },
            "width": {
              "type": "integer",
              "minimum": 1
            },
            "height": {
              "type": "integer",
              "minimum": 1
            }
          },
          "required": [
            "tool"
          ],
          "additionalProperties": false
        },
        "minItems": 1
      }
    },
    "required": [
      "actions"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "number"
      },
      "height": {
        "type": "number"
      }
    },
    "required": [
      "width",
      "height"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "image_canvas",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `pixel_detect`

Suggest Pixel Snap grid and confidence without mutating the workspace. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "pixel_detect",
  "description": "Suggest Pixel Snap grid and confidence without mutating the workspace. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "pixel_detect",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `pixel_snap`

Create Pixel Snap preview. Use image_read from pixel for PNG. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "pixel_snap",
  "description": "Create Pixel Snap preview. Use image_read from pixel for PNG. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "settings": {
        "type": "object",
        "properties": {
          "gridX": {
            "type": "number"
          },
          "gridY": {
            "type": "number"
          },
          "offsetX": {
            "type": "number"
          },
          "offsetY": {
            "type": "number"
          },
          "edges": {
            "type": "string",
            "enum": [
              "keep",
              "crop"
            ]
          },
          "palette": {
            "type": "string",
            "enum": [
              "preserve",
              "auto",
              "limit"
            ]
          },
          "alpha": {
            "type": "string",
            "enum": [
              "binary",
              "preserve"
            ]
          },
          "colors": {
            "type": "integer"
          },
          "threshold": {
            "type": "integer"
          },
          "scale": {
            "type": "integer"
          }
        },
        "required": [],
        "additionalProperties": false
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "geometry": {
        "type": "object"
      },
      "paletteSize": {
        "type": "number"
      }
    },
    "required": [
      "geometry",
      "paletteSize"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "pixel_snap",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_local_save`

Store current Canvas or Pixel Snap result in History with no NovelAI call.

```json
{
  "name": "image_local_save",
  "description": "Store current Canvas or Pixel Snap result in History with no NovelAI call.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "tool": {
        "type": "string",
        "enum": [
          "canvas",
          "pixel-snap"
        ]
      },
      "prompt_source": {
        "type": "string",
        "enum": [
          "original",
          "current"
        ]
      }
    },
    "required": [
      "tool"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "image_local_save",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `director_tokens`

Count a Director prompt with the app CLIP tokenizer.

```json
{
  "name": "director_tokens",
  "description": "Count a Director prompt with the app CLIP tokenizer.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "prompt": {
        "type": "string"
      }
    },
    "required": [
      "prompt"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "tokens": {
        "type": "number"
      },
      "limit": {
        "type": "number"
      }
    },
    "required": [
      "tokens",
      "limit"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "director_tokens",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_prepare`

Review a fixed image operation and estimate Anlas. Use prepared_id once within the requested limits. May check account, never generates. Use composition_edit first for composition. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "image_prepare",
  "description": "Review a fixed image operation and estimate Anlas. Use prepared_id once within the requested limits. May check account, never generates. Use composition_edit first for composition. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "tool": {
        "type": "string",
        "enum": [
          "enhance",
          "max-enhance",
          "upscale",
          "outpaint",
          "focused-inpaint",
          "composition",
          "bg-removal",
          "lineart",
          "sketch",
          "colorize",
          "emotion",
          "declutter",
          "declutter-keep-bubbles"
        ]
      },
      "prompt_source": {
        "type": "string",
        "enum": [
          "current",
          "original"
        ]
      },
      "settings": {
        "type": "object",
        "properties": {
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "inpaint_strength": {
            "type": "number"
          },
          "image_strength": {
            "type": "number"
          },
          "image_noise": {
            "type": "number"
          },
          "padding": {
            "type": "integer"
          },
          "seam": {
            "type": "integer"
          },
          "magnitude": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "strength": {
            "type": "number"
          },
          "noise": {
            "type": "number"
          },
          "factor": {
            "type": "number"
          },
          "prompt": {
            "type": "string"
          },
          "emotion": {
            "type": "string",
            "enum": [
              "neutral",
              "happy",
              "sad",
              "angry",
              "scared",
              "surprised",
              "tired",
              "excited",
              "nervous",
              "thinking",
              "confused",
              "shy",
              "disgusted",
              "smug",
              "bored",
              "laughing",
              "irritated",
              "aroused",
              "embarrassed",
              "worried",
              "love",
              "determined",
              "hurt",
              "playful"
            ]
          },
          "defry": {
            "type": "integer"
          },
          "extension": {
            "type": "object",
            "properties": {
              "top": {
                "type": "integer",
                "minimum": 0
              },
              "left": {
                "type": "integer",
                "minimum": 0
              },
              "right": {
                "type": "integer",
                "minimum": 0
              },
              "bottom": {
                "type": "integer",
                "minimum": 0
              }
            },
            "required": [],
            "additionalProperties": false
          },
          "selection": {
            "type": "object",
            "properties": {
              "x": {
                "type": "integer",
                "minimum": 0
              },
              "y": {
                "type": "integer",
                "minimum": 0
              },
              "width": {
                "type": "integer",
                "minimum": 1
              },
              "height": {
                "type": "integer",
                "minimum": 1
              }
            },
            "required": [
              "x",
              "y",
              "width",
              "height"
            ],
            "additionalProperties": false
          },
          "context": {
            "type": "integer",
            "minimum": 0
          }
        },
        "required": [],
        "additionalProperties": false
      }
    },
    "required": [
      "tool"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "prepared_id": {
        "type": "string"
      },
      "plan": {
        "type": "object"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [
      "prepared_id",
      "plan"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": true
  },
  "_meta": {
    "chaessi.dev/effect": "prepare",
    "chaessi.dev/action": {
      "id": "image_prepare",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": true,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_run`

Run the prepared image operation once. A direct image request covers necessary Anlas within its limits. Do not ask again about cost. Check job_status after uncertain delivery. Request IDs persist across restarts per actor.

```json
{
  "name": "image_run",
  "description": "Run the prepared image operation once. A direct image request covers necessary Anlas within its limits. Do not ask again about cost. Check job_status after uncertain delivery. Request IDs persist across restarts per actor.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "prepared_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "request_id": {
        "type": "string"
      },
      "max_anlas": {
        "type": "integer",
        "minimum": 0,
        "description": "Maximum estimated Anlas."
      }
    },
    "required": [
      "prepared_id",
      "request_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "status": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "status"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": true
  },
  "_meta": {
    "chaessi.dev/effect": "paid",
    "chaessi.dev/action": {
      "id": "image_run",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": true,
      "cost": "possible",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "cost_limit",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_variant`

Save an existing alternate result to a new History item at zero cost.

```json
{
  "name": "image_variant",
  "description": "Save an existing alternate result to a new History item at zero cost.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "index": {
        "type": "integer",
        "minimum": 0
      }
    },
    "required": [
      "id",
      "index"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "image_variant",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `composition_edit`

Start with image input, current source, draft or restore_id. Continue by omitting inputs. Transform in frame pixels and radians, paint in frame pixels, set source/frame character bindings.

```json
{
  "name": "composition_edit",
  "description": "Start with image input, current source, draft or restore_id. Continue by omitting inputs. Transform in frame pixels and radians, paint in frame pixels, set source/frame character bindings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "restore_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "draft": {
        "type": "object"
      },
      "use_current_preset": {
        "type": "boolean"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number"
          },
          "y": {
            "type": "number"
          },
          "angle": {
            "type": "number"
          },
          "scale": {
            "type": "number"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "bindings": {
        "type": "array",
        "items": {
          "type": "string",
          "enum": [
            "source",
            "frame"
          ]
        }
      },
      "edges": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "edge": {
              "type": "string",
              "enum": [
                "top",
                "bottom",
                "left",
                "right"
              ]
            },
            "delta": {
              "type": "number"
            }
          },
          "required": [
            "edge",
            "delta"
          ],
          "additionalProperties": false
        },
        "minItems": 1
      },
      "settings": {
        "type": "object",
        "properties": {
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "inpaint_strength": {
            "type": "number"
          },
          "image_strength": {
            "type": "number"
          },
          "image_noise": {
            "type": "number"
          },
          "padding": {
            "type": "integer"
          },
          "seam": {
            "type": "integer"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "strokes": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "tool": {
              "type": "string",
              "enum": [
                "brush",
                "eraser"
              ]
            },
            "size": {
              "type": "number",
              "minimum": 1,
              "maximum": 512
            },
            "points": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number"
                  },
                  "y": {
                    "type": "number"
                  }
                },
                "required": [
                  "x",
                  "y"
                ],
                "additionalProperties": false
              },
              "minItems": 1
            }
          },
          "required": [
            "tool",
            "points"
          ],
          "additionalProperties": false
        },
        "minItems": 1
      },
      "clear_mask": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "recipe": {
        "type": "object"
      },
      "settings": {
        "type": "object"
      },
      "coverage": {
        "type": "number"
      }
    },
    "required": [
      "recipe",
      "settings",
      "coverage"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "composition_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `composition_export`

Return the current composition as the app’s editable JSON draft including original PNG and manual mask.

```json
{
  "name": "composition_export",
  "description": "Return the current composition as the app’s editable JSON draft including original PNG and manual mask.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "draft": {
        "type": "object"
      }
    },
    "required": [
      "draft"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "composition_export",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_list`

List shared backgrounds and saved spots, or read one by id.

```json
{
  "name": "background_list",
  "description": "List shared backgrounds and saved spots, or read one by id.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "background_list",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_read`

Read a shared background or spot PNG.

```json
{
  "name": "background_read",
  "description": "Read a shared background or spot PNG.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "mask_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      },
      "mimeType": {
        "type": "string"
      },
      "bytes": {
        "type": "number"
      }
    },
    "required": [
      "mimeType"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "background_read",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_save`

Save the current source to the shared background library. Optionally lock and switch to Inpaint.

```json
{
  "name": "background_save",
  "description": "Save the current source to the shared background library. Optionally lock and switch to Inpaint.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "lock": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "background_save",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_use`

Load a saved background in Inpaint. Optional mask_id applies a saved spot. Set lock to fix or release the source.

```json
{
  "name": "background_use",
  "description": "Load a saved background in Inpaint. Optional mask_id applies a saved spot. Set lock to fix or release the source.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "mask_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "lock": {
        "type": "boolean"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "item": {
        "type": "object"
      },
      "locked": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number"
      }
    },
    "required": [
      "item",
      "locked",
      "coverage"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "background_use",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_lock`

Toggle fixed background. Locking saves an unsaved source and selects Inpaint.

```json
{
  "name": "background_lock",
  "description": "Toggle fixed background. Locking saves an unsaved source and selects Inpaint.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "lock": {
        "type": "boolean"
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "lock"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "locked": {
        "type": "boolean"
      }
    },
    "required": [
      "locked"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "background_lock",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_rename`

Rename a saved background.

```json
{
  "name": "background_rename",
  "description": "Rename a saved background.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "background_rename",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_spot_save`

Add the current mask as a named spot on the current saved background.

```json
{
  "name": "background_spot_save",
  "description": "Add the current mask as a named spot on the current saved background.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "item": {
        "type": "object"
      }
    },
    "required": [
      "item"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "background_spot_save",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_delete`

Delete the shared background with its spots, or just mask_id if given. History is preserved.

```json
{
  "name": "background_delete",
  "description": "Delete the shared background with its spots, or just mask_id if given. History is preserved.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "mask_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "background_delete",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `background_pairs`

Export selected Inpaint results and original backgrounds in the existing ZIP format.

```json
{
  "name": "background_pairs",
  "description": "Export selected Inpaint results and original backgrounds in the existing ZIP format.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "type": "array",
        "items": {
          "type": "string",
          "pattern": "^[A-Za-z0-9_-]+$"
        },
        "minItems": 1
      }
    },
    "required": [
      "ids"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "mimeType": {
        "type": "string"
      },
      "data": {
        "type": "string"
      },
      "bytes": {
        "type": "number"
      }
    },
    "required": [
      "mimeType",
      "data",
      "bytes"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "background_pairs",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_add`

Register a Precise Reference. Original bytes remain separate from V5 request crop. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "reference_add",
  "description": "Register a Precise Reference. Original bytes remain separate from V5 request crop. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "type": {
        "type": "string",
        "enum": [
          "character",
          "character&style",
          "style",
          "outfit"
        ]
      },
      "strength": {
        "type": "number"
      },
      "fidelity": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "preferSameOutfit": {
        "type": "boolean"
      },
      "enabled": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "index": {
        "type": "number"
      }
    },
    "required": [
      "id",
      "index"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "reference_add",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_edit`

Update a reference card and/or move it to index (zero based).

```json
{
  "name": "reference_edit",
  "description": "Update a reference card and/or move it to index (zero based).",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "type": {
        "type": "string",
        "enum": [
          "character",
          "character&style",
          "style",
          "outfit"
        ]
      },
      "strength": {
        "type": "number"
      },
      "fidelity": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "preferSameOutfit": {
        "type": "boolean"
      },
      "enabled": {
        "type": "boolean"
      },
      "index": {
        "type": "integer",
        "minimum": 0
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "index": {
        "type": "number"
      }
    },
    "required": [
      "id",
      "index"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "reference_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_remove`

Remove one registered reference or clear the current list with all=true. Leaves saved entries intact.

```json
{
  "name": "reference_remove",
  "description": "Remove one registered reference or clear the current list with all=true. Leaves saved entries intact.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "all": {
        "type": "boolean"
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "remaining": {
        "type": "number"
      }
    },
    "required": [
      "remaining"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "reference_remove",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_list`

List shared saved reference entries or read a single entry with asset slot numbers.

```json
{
  "name": "reference_list",
  "description": "List shared saved reference entries or read a single entry with asset slot numbers.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "scope": {
        "type": "string",
        "enum": [
          "single",
          "set"
        ]
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "reference_list",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_asset`

Get original image or thumbnail bytes by entry id, version and asset slot.

```json
{
  "name": "reference_asset",
  "description": "Get original image or thumbnail bytes by entry id, version and asset slot.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "version": {
        "type": "integer",
        "minimum": 1
      },
      "slot": {
        "type": "integer",
        "minimum": 0
      }
    },
    "required": [
      "id",
      "version",
      "slot"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "mimeType": {
        "type": "string"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [
      "mimeType"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "reference_asset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_save`

Save one registered card by card_id, or the whole current set if omitted.

```json
{
  "name": "reference_save",
  "description": "Save one registered card by card_id, or the whole current set if omitted.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "card_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      }
    },
    "required": [
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "item": {
        "type": "object"
      }
    },
    "required": [
      "item"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "reference_save",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_replace`

Replace a saved entry of the same scope. Requires the current version.

```json
{
  "name": "reference_replace",
  "description": "Replace a saved entry of the same scope. Requires the current version.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "card_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "version": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [
      "name",
      "id",
      "version"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "item": {
        "type": "object"
      }
    },
    "required": [
      "item"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "reference_replace",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_rename`

Rename a shared entry using its current version.

```json
{
  "name": "reference_rename",
  "description": "Rename a shared entry using its current version.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "version": {
        "type": "integer",
        "minimum": 1
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "version",
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "reference_rename",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_use`

Append a saved single reference or load a set in place of the current cards.

```json
{
  "name": "reference_use",
  "description": "Append a saved single reference or load a set in place of the current cards.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "version": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [
      "id",
      "version"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "type": "array"
      },
      "count": {
        "type": "number"
      }
    },
    "required": [
      "ids",
      "count"
    ],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "reference_use",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `reference_delete`

Delete saved entries by id and version.

```json
{
  "name": "reference_delete",
  "description": "Delete saved entries by id and version.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string",
              "pattern": "^[A-Za-z0-9_-]+$"
            },
            "version": {
              "type": "integer",
              "minimum": 1
            }
          },
          "required": [
            "id",
            "version"
          ],
          "additionalProperties": false
        },
        "minItems": 1
      }
    },
    "required": [
      "items"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "reference_delete",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `image_plan`

Estimate locally without checking the account, reserving a job or generating. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.

```json
{
  "name": "image_plan",
  "description": "Estimate locally without checking the account, reserving a job or generating. Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "data": {
        "type": "string",
        "description": "Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG."
      },
      "fileName": {
        "type": "string"
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "asset": {
        "type": "string",
        "enum": [
          "image",
          "source",
          "requestSource",
          "mask",
          "generationMask",
          "manualMask",
          "applyMask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "type": "integer",
        "minimum": 0
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "entry": {
        "type": "string",
        "minLength": 1,
        "maxLength": 180
      },
      "from": {
        "type": "string",
        "enum": [
          "original",
          "source",
          "canvas",
          "pixel",
          "mask",
          "binary",
          "generationMask",
          "reference",
          "composition",
          "manual"
        ]
      },
      "reference_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "tool": {
        "type": "string",
        "enum": [
          "enhance",
          "max-enhance",
          "upscale",
          "outpaint",
          "focused-inpaint",
          "composition",
          "bg-removal",
          "lineart",
          "sketch",
          "colorize",
          "emotion",
          "declutter",
          "declutter-keep-bubbles"
        ]
      },
      "prompt_source": {
        "type": "string",
        "enum": [
          "current",
          "original"
        ]
      },
      "settings": {
        "type": "object",
        "properties": {
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "inpaint_strength": {
            "type": "number"
          },
          "image_strength": {
            "type": "number"
          },
          "image_noise": {
            "type": "number"
          },
          "padding": {
            "type": "integer"
          },
          "seam": {
            "type": "integer"
          },
          "magnitude": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "strength": {
            "type": "number"
          },
          "noise": {
            "type": "number"
          },
          "factor": {
            "type": "number"
          },
          "prompt": {
            "type": "string"
          },
          "emotion": {
            "type": "string",
            "enum": [
              "neutral",
              "happy",
              "sad",
              "angry",
              "scared",
              "surprised",
              "tired",
              "excited",
              "nervous",
              "thinking",
              "confused",
              "shy",
              "disgusted",
              "smug",
              "bored",
              "laughing",
              "irritated",
              "aroused",
              "embarrassed",
              "worried",
              "love",
              "determined",
              "hurt",
              "playful"
            ]
          },
          "defry": {
            "type": "integer"
          },
          "extension": {
            "type": "object",
            "properties": {
              "top": {
                "type": "integer",
                "minimum": 0
              },
              "left": {
                "type": "integer",
                "minimum": 0
              },
              "right": {
                "type": "integer",
                "minimum": 0
              },
              "bottom": {
                "type": "integer",
                "minimum": 0
              }
            },
            "required": [],
            "additionalProperties": false
          },
          "selection": {
            "type": "object",
            "properties": {
              "x": {
                "type": "integer",
                "minimum": 0
              },
              "y": {
                "type": "integer",
                "minimum": 0
              },
              "width": {
                "type": "integer",
                "minimum": 1
              },
              "height": {
                "type": "integer",
                "minimum": 1
              }
            },
            "required": [
              "x",
              "y",
              "width",
              "height"
            ],
            "additionalProperties": false
          },
          "context": {
            "type": "integer",
            "minimum": 0
          }
        },
        "required": [],
        "additionalProperties": false
      }
    },
    "required": [
      "tool"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/(png|jpeg|webp|gif)$"
            }
          },
          "required": [
            "data",
            "mimeType"
          ]
        }
      }
    },
    "required": [],
    "minProperties": 1
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "image_plan",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "V5 workspace; operation-specific model, mode and asset checks are applied before use.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "image",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `review_composite_inpaint`

Review same-size PNG asset + overlay + mask as RGB. Returns a five-minute, single-use request_id and review_sha256, or use review_id. White reveals the overlay.

```json
{
  "name": "review_composite_inpaint",
  "description": "Review same-size PNG asset + overlay + mask as RGB. Returns a five-minute, single-use request_id and review_sha256, or use review_id. White reveals the overlay.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "overlay": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "mask": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "asset",
      "overlay",
      "mask"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "integer",
        "minimum": 0
      },
      "height": {
        "type": "integer",
        "minimum": 0
      },
      "sha256": {
        "type": "string"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "legacy": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inputs": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "originalMask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "applied": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "minimum": 0,
        "maximum": 0
      },
      "external": {
        "type": "boolean",
        "const": false
      },
      "review_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "expires_at": {
        "type": "integer",
        "minimum": 0
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "mimeType": {
              "type": "string"
            },
            "data": {
              "type": "string"
            }
          },
          "required": [
            "mimeType",
            "data"
          ],
          "additionalProperties": false
        }
      },
      "review": {
        "type": "object",
        "properties": {
          "source": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              },
              "size": {
                "type": "integer",
                "minimum": 0
              },
              "mime": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256",
              "size",
              "mime"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              },
              "size": {
                "type": "integer",
                "minimum": 0
              },
              "mime": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256",
              "size",
              "mime"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              },
              "size": {
                "type": "integer",
                "minimum": 0
              },
              "mime": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256",
              "size",
              "mime"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "sha256": {
                "type": "string",
                "pattern": "^[a-f0-9]{64}$"
              },
              "size": {
                "type": "integer",
                "minimum": 0
              }
            },
            "required": [
              "sha256",
              "size"
            ],
            "additionalProperties": false
          }
        },
        "required": [
          "source",
          "mask",
          "overlay",
          "result"
        ],
        "additionalProperties": false
      },
      "request_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer",
        "minimum": 0
      },
      "executable": {
        "type": "boolean"
      },
      "local_approval_required": {
        "type": "boolean"
      }
    },
    "required": [
      "width",
      "height",
      "sha256",
      "transform",
      "feather",
      "channel",
      "legacy",
      "coverage",
      "inputs",
      "actual_anlas",
      "external",
      "review_id",
      "expires_at",
      "review",
      "request_id",
      "review_sha256",
      "expires",
      "executable",
      "local_approval_required"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_composite_inpaint",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Local PNG composite. No account, model switch or external generation.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "composite/composite.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `execute_composite_inpaint`

Save the reviewed RGB PNG to the workspace and History. This local write has no Anlas cost. Pass request_id + review_sha256 or review_id alone.

```json
{
  "name": "execute_composite_inpaint",
  "description": "Save the reviewed RGB PNG to the workspace and History. This local write has no Anlas cost. Pass request_id + review_sha256 or review_id alone.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "review_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [],
    "additionalProperties": false,
    "minProperties": 1
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "integer",
        "minimum": 0
      },
      "height": {
        "type": "integer",
        "minimum": 0
      },
      "sha256": {
        "type": "string"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "legacy": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inputs": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "originalMask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "applied": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "minimum": 0,
        "maximum": 0
      },
      "external": {
        "type": "boolean",
        "const": false
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "image_path": {
        "type": "string"
      },
      "variant": {
        "type": "integer",
        "minimum": 0
      },
      "committed": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object",
        "properties": {
          "sha256": {
            "type": "string",
            "pattern": "^[a-f0-9]{64}$"
          },
          "size": {
            "type": "integer",
            "minimum": 0
          },
          "asset": {
            "type": "string"
          }
        },
        "required": [
          "asset",
          "size",
          "sha256"
        ],
        "additionalProperties": false
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [
      "width",
      "height",
      "sha256",
      "transform",
      "feather",
      "channel",
      "legacy",
      "coverage",
      "inputs",
      "actual_anlas",
      "external",
      "history_id",
      "image_path",
      "variant",
      "committed",
      "file_id",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_composite_inpaint",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Local PNG composite. No account, model switch or external generation.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "composite/composite.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `composite_inpaint`

Save a same-size RGB composite directly. Effective opacity = foreground alpha × mask brightness × mask alpha. No provider call.

```json
{
  "name": "composite_inpaint",
  "description": "Save a same-size RGB composite directly. Effective opacity = foreground alpha × mask brightness × mask alpha. No provider call.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "overlay": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "mask": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "asset",
      "overlay",
      "mask"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "integer",
        "minimum": 0
      },
      "height": {
        "type": "integer",
        "minimum": 0
      },
      "sha256": {
        "type": "string"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "legacy": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inputs": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "originalMask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "applied": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "minimum": 0,
        "maximum": 0
      },
      "external": {
        "type": "boolean",
        "const": false
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "image_path": {
        "type": "string"
      },
      "variant": {
        "type": "integer",
        "minimum": 0
      },
      "committed": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "file_id": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object",
        "properties": {
          "sha256": {
            "type": "string",
            "pattern": "^[a-f0-9]{64}$"
          },
          "size": {
            "type": "integer",
            "minimum": 0
          },
          "asset": {
            "type": "string"
          }
        },
        "required": [
          "asset",
          "size",
          "sha256"
        ],
        "additionalProperties": false
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [
      "width",
      "height",
      "sha256",
      "transform",
      "feather",
      "channel",
      "legacy",
      "coverage",
      "inputs",
      "actual_anlas",
      "external",
      "history_id",
      "image_path",
      "variant",
      "committed",
      "file_id",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "composite_inpaint",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Local PNG composite. No account, model switch or external generation.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "composite/composite.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `composite_edit`

Start with asset + overlay and optional canvas mask, continue with edits, or reopen restore_id. Reset centers and fits. Restore also resets the initial mask. Brush reveals and eraser hides in canvas pixels. Preserves background transparency.

```json
{
  "name": "composite_edit",
  "description": "Start with asset + overlay and optional canvas mask, continue with edits, or reopen restore_id. Reset centers and fits. Restore also resets the initial mask. Brush reveals and eraser hides in canvas pixels. Preserves background transparency.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "overlay": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "mask": {
        "description": "One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.",
        "oneOf": [
          {
            "type": "string",
            "minLength": 1
          },
          {
            "type": "object",
            "properties": {
              "data": {
                "type": "string",
                "minLength": 1
              },
              "history_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "asset": {
                "type": "string",
                "enum": [
                  "image",
                  "source",
                  "requestSource",
                  "mask",
                  "generationMask",
                  "manualMask",
                  "applyMask",
                  "reference",
                  "variant"
                ]
              },
              "index": {
                "type": "integer",
                "minimum": 0
              },
              "background_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "file_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              },
              "entry": {
                "type": "string"
              },
              "from": {
                "type": "string",
                "enum": [
                  "original",
                  "source",
                  "canvas",
                  "pixel",
                  "mask",
                  "binary",
                  "reference",
                  "composition",
                  "manual",
                  "result"
                ]
              },
              "reference_id": {
                "type": "string",
                "pattern": "^[A-Za-z0-9_-]+$"
              }
            },
            "required": [],
            "additionalProperties": false
          }
        ]
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "strokes": {
        "type": "array",
        "minItems": 1,
        "maxItems": 256,
        "items": {
          "type": "object",
          "properties": {
            "tool": {
              "type": "string",
              "enum": [
                "brush",
                "eraser"
              ]
            },
            "size": {
              "type": "number",
              "minimum": 1,
              "maximum": 512
            },
            "points": {
              "type": "array",
              "minItems": 1,
              "maxItems": 8192,
              "items": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number",
                    "minimum": -33554432,
                    "maximum": 33554432
                  },
                  "y": {
                    "type": "number",
                    "minimum": -33554432,
                    "maximum": 33554432
                  }
                },
                "required": [
                  "x",
                  "y"
                ],
                "additionalProperties": false
              }
            }
          },
          "required": [
            "tool",
            "size",
            "points"
          ],
          "additionalProperties": false
        }
      },
      "fill": {
        "type": "integer",
        "enum": [
          0,
          255
        ]
      },
      "expected_revision": {
        "type": "integer",
        "minimum": 0,
        "description": "Current composite revision from composite_read. Stale writes fail."
      },
      "restore_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "action": {
        "type": "string",
        "enum": [
          "edit",
          "undo",
          "redo",
          "reset",
          "restore"
        ]
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "integer",
        "minimum": 0
      },
      "height": {
        "type": "integer",
        "minimum": 0
      },
      "sha256": {
        "type": "string"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "legacy": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inputs": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "originalMask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "applied": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "minimum": 0,
        "maximum": 0
      },
      "external": {
        "type": "boolean",
        "const": false
      },
      "active": {
        "type": "boolean"
      },
      "revision": {
        "type": "integer",
        "minimum": 0
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "mimeType": {
              "type": "string"
            },
            "data": {
              "type": "string"
            }
          },
          "required": [
            "mimeType",
            "data"
          ],
          "additionalProperties": false
        }
      }
    },
    "required": [
      "active",
      "revision",
      "can_undo",
      "can_redo",
      "width",
      "height",
      "sha256",
      "transform",
      "feather",
      "channel",
      "legacy",
      "coverage",
      "inputs",
      "actual_anlas",
      "external"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "composite_edit",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Local PNG composite. No account, model switch or external generation.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "composite/composite.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `composite_read`

Read the active composite, a layer or status. Optional byte range returns base64. Result is a clean PNG.

```json
{
  "name": "composite_read",
  "description": "Read the active composite, a layer or status. Optional byte range returns base64. Result is a clean PNG.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "role": {
        "type": "string",
        "enum": [
          "status",
          "result",
          "asset",
          "overlay",
          "mask",
          "applied",
          "originalMask"
        ]
      },
      "expected_revision": {
        "type": "integer",
        "minimum": 0,
        "description": "Current composite revision from composite_read. Stale writes fail."
      },
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "length": {
        "type": "integer",
        "minimum": 1
      }
    },
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "integer",
        "minimum": 0
      },
      "height": {
        "type": "integer",
        "minimum": 0
      },
      "sha256": {
        "type": "string"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "legacy": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inputs": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "originalMask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "applied": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "minimum": 0,
        "maximum": 0
      },
      "external": {
        "type": "boolean",
        "const": false
      },
      "active": {
        "type": "boolean"
      },
      "revision": {
        "type": "integer",
        "minimum": 0
      },
      "can_undo": {
        "type": "boolean"
      },
      "can_redo": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "mimeType": {
              "type": "string"
            },
            "data": {
              "type": "string"
            }
          },
          "required": [
            "mimeType",
            "data"
          ],
          "additionalProperties": false
        }
      },
      "role": {
        "type": "string"
      },
      "bytes": {
        "type": "integer",
        "minimum": 0
      },
      "mimeType": {
        "type": "string"
      },
      "offset": {
        "type": "integer",
        "minimum": 0
      },
      "next": {
        "type": "integer",
        "minimum": 0
      },
      "data": {
        "type": "string"
      }
    },
    "required": [
      "active",
      "revision",
      "can_undo",
      "can_redo"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "composite_read",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Local PNG composite. No account, model switch or external generation.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "composite/composite.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `composite_save`

Save an editable History item and independent PNG (variant 0). Reuse history_id in image_source, image_prepare with current prompt, or composite_edit restore_id.

```json
{
  "name": "composite_save",
  "description": "Save an editable History item and independent PNG (variant 0). Reuse history_id in image_source, image_prepare with current prompt, or composite_edit restore_id.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "expected_revision": {
        "type": "integer",
        "minimum": 0,
        "description": "Current composite revision from composite_read. Stale writes fail."
      }
    },
    "required": [
      "expected_revision"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "width": {
        "type": "integer",
        "minimum": 0
      },
      "height": {
        "type": "integer",
        "minimum": 0
      },
      "sha256": {
        "type": "string"
      },
      "transform": {
        "type": "object",
        "properties": {
          "x": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center X in background pixels."
          },
          "y": {
            "type": "number",
            "minimum": -33554432,
            "maximum": 33554432,
            "description": "Foreground center Y in background pixels."
          },
          "scale": {
            "type": "number",
            "minimum": 1e-8,
            "maximum": 128,
            "description": "Uniform scale. Default centers and shrinks to fit."
          },
          "angle": {
            "type": "number",
            "minimum": -360,
            "maximum": 360,
            "description": "Clockwise degrees."
          },
          "flip": {
            "type": "boolean"
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "feather": {
        "type": "integer",
        "minimum": 0,
        "maximum": 64,
        "description": "Gaussian mask blur in pixels. Zero disables."
      },
      "channel": {
        "type": "string",
        "enum": [
          "rgb",
          "alpha"
        ]
      },
      "legacy": {
        "type": "boolean"
      },
      "coverage": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inputs": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "overlay": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "originalMask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "mask": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "applied": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          },
          "result": {
            "type": "object",
            "properties": {
              "width": {
                "type": "integer",
                "minimum": 0
              },
              "height": {
                "type": "integer",
                "minimum": 0
              },
              "sha256": {
                "type": "string"
              }
            },
            "required": [
              "width",
              "height",
              "sha256"
            ],
            "additionalProperties": false
          }
        },
        "required": [],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "minimum": 0,
        "maximum": 0
      },
      "external": {
        "type": "boolean",
        "const": false
      },
      "history_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]+$"
      },
      "image_path": {
        "type": "string"
      },
      "variant": {
        "type": "integer",
        "minimum": 0
      }
    },
    "required": [
      "width",
      "height",
      "sha256",
      "transform",
      "feather",
      "channel",
      "legacy",
      "coverage",
      "inputs",
      "actual_anlas",
      "external",
      "history_id",
      "image_path",
      "variant"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "composite_save",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Local PNG composite. No account, model switch or external generation.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "composite/composite.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `desktop_get`

Read app language, close-to-tray and startup settings. Simulated startup never changes Windows.

```json
{
  "name": "desktop_get",
  "description": "Read app language, close-to-tray and startup settings. Simulated startup never changes Windows.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "required": [],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "closeToTray": {
        "type": "boolean"
      },
      "launchAtLogin": {
        "type": "boolean"
      },
      "loginAvailable": {
        "type": "boolean"
      },
      "simulated": {
        "type": "boolean"
      },
      "language": {
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      },
      "error": {
        "type": "string",
        "enum": [
          "login"
        ]
      }
    },
    "required": [
      "closeToTray",
      "launchAtLogin",
      "loginAvailable",
      "simulated",
      "language"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "desktop_get",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Running desktop app with an authenticated connection.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "desktop/settings.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `desktop_edit`

Change one shared desktop setting after one-time approval in the app. Set language to ko, en or ja. Set closeToTray or launchAtLogin to a boolean. Read back after uncertain delivery.

```json
{
  "name": "desktop_edit",
  "description": "Change one shared desktop setting after one-time approval in the app. Set language to ko, en or ja. Set closeToTray or launchAtLogin to a boolean. Read back after uncertain delivery.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "key": {
        "type": "string",
        "enum": [
          "closeToTray",
          "launchAtLogin",
          "language"
        ]
      },
      "value": {
        "anyOf": [
          {
            "type": "boolean"
          },
          {
            "type": "string",
            "enum": [
              "ko",
              "en",
              "ja"
            ]
          }
        ]
      }
    },
    "required": [
      "key",
      "value"
    ],
    "additionalProperties": false,
    "oneOf": [
      {
        "properties": {
          "key": {
            "enum": [
              "closeToTray",
              "launchAtLogin"
            ]
          },
          "value": {
            "type": "boolean"
          }
        }
      },
      {
        "properties": {
          "key": {
            "enum": [
              "language"
            ]
          },
          "value": {
            "type": "string",
            "enum": [
              "ko",
              "en",
              "ja"
            ]
          }
        }
      }
    ]
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "closeToTray": {
        "type": "boolean"
      },
      "launchAtLogin": {
        "type": "boolean"
      },
      "loginAvailable": {
        "type": "boolean"
      },
      "simulated": {
        "type": "boolean"
      },
      "language": {
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      },
      "error": {
        "type": "string",
        "enum": [
          "login"
        ]
      }
    },
    "required": [
      "closeToTray",
      "launchAtLogin",
      "loginAvailable",
      "simulated",
      "language"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "desktop_edit",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Running desktop app with an authenticated connection.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "desktop/settings.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `plan_references`

Estimate one V5 image with saved single references and sets in the supplied order. Use id and version from reference_list. Does not load, generate, or query the account. Omit opus_available for an unverified estimate.

```json
{
  "name": "plan_references",
  "description": "Estimate one V5 image with saved single references and sets in the supplied order. Use id and version from reference_list. Does not load, generate, or query the account. Omit opus_available for an unverified estimate.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "minItems": 1,
        "maxItems": 16,
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string",
              "pattern": "^[a-f0-9-]{36}$"
            },
            "version": {
              "type": "integer",
              "minimum": 1
            }
          },
          "required": [
            "id",
            "version"
          ],
          "additionalProperties": false
        }
      },
      "model": {
        "type": "string",
        "enum": [
          "nai-diffusion-5-full",
          "nai-diffusion-5-curated"
        ],
        "default": "nai-diffusion-5-full"
      },
      "effort": {
        "type": "string",
        "enum": [
          "high",
          "medium"
        ],
        "default": "high"
      },
      "mode": {
        "type": "string",
        "enum": [
          "text-to-image",
          "image-to-image",
          "inpaint"
        ],
        "default": "text-to-image"
      },
      "width": {
        "type": "integer",
        "minimum": 64,
        "multipleOf": 64,
        "default": 832
      },
      "height": {
        "type": "integer",
        "minimum": 64,
        "multipleOf": 64,
        "default": 1216
      },
      "steps": {
        "type": "integer",
        "minimum": 1,
        "maximum": 50,
        "description": "Defaults to the selected effort’s effective steps."
      },
      "strength": {
        "type": "number",
        "minimum": 0,
        "maximum": 1,
        "description": "Image to Image strength only. Defaults to 0.7."
      },
      "opus_available": {
        "type": "boolean"
      }
    },
    "required": [
      "items"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "minItems": 1,
        "maxItems": 16,
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string",
              "pattern": "^[a-f0-9-]{36}$"
            },
            "version": {
              "type": "integer",
              "minimum": 1
            }
          },
          "required": [
            "id",
            "version"
          ],
          "additionalProperties": false
        }
      },
      "conditions": {
        "type": "object",
        "properties": {
          "model": {
            "type": "string",
            "enum": [
              "nai-diffusion-5-full",
              "nai-diffusion-5-curated"
            ]
          },
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "mode": {
            "type": "string",
            "enum": [
              "text-to-image",
              "image-to-image",
              "inpaint"
            ]
          },
          "width": {
            "type": "integer",
            "minimum": 64,
            "multipleOf": 64
          },
          "height": {
            "type": "integer",
            "minimum": 64,
            "multipleOf": 64
          },
          "steps": {
            "type": "integer",
            "minimum": 1,
            "maximum": 50
          },
          "strength": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          },
          "opus_available": {
            "anyOf": [
              {
                "type": "boolean"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "model",
          "effort",
          "mode",
          "width",
          "height",
          "steps",
          "strength",
          "opus_available"
        ],
        "additionalProperties": false
      },
      "cards": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "index": {
              "type": "integer",
              "minimum": 0
            },
            "type": {
              "type": "string"
            },
            "enabled": {
              "type": "boolean"
            },
            "active": {
              "type": "boolean"
            },
            "strength": {
              "type": "number"
            },
            "fidelity": {
              "type": "number",
              "minimum": 0,
              "maximum": 1
            },
            "preferSameOutfit": {
              "type": "boolean"
            }
          },
          "required": [
            "id",
            "index",
            "type",
            "enabled",
            "active",
            "strength",
            "fidelity"
          ],
          "additionalProperties": false
        }
      },
      "active": {
        "type": "integer",
        "minimum": 0
      },
      "held": {
        "type": "integer",
        "minimum": 0
      },
      "disabled": {
        "type": "integer",
        "minimum": 0
      },
      "reference_fee": {
        "type": "integer",
        "minimum": 0
      },
      "cost": {
        "type": "object",
        "properties": {
          "anlas": {
            "type": "integer",
            "minimum": 0
          },
          "base_anlas": {
            "type": "integer",
            "minimum": 0
          },
          "reference_anlas": {
            "type": "integer",
            "minimum": 0
          },
          "held_references": {
            "type": "integer",
            "minimum": 0
          },
          "basis": {
            "type": "string"
          },
          "kind": {
            "type": "string"
          },
          "stamina": {
            "anyOf": [
              {
                "type": "boolean"
              },
              {
                "const": "unknown"
              }
            ]
          },
          "model": {
            "type": "string"
          },
          "mode": {
            "type": "string",
            "enum": [
              "text-to-image",
              "image-to-image",
              "inpaint"
            ]
          },
          "width": {
            "type": "integer",
            "minimum": 64,
            "multipleOf": 64
          },
          "height": {
            "type": "integer",
            "minimum": 64,
            "multipleOf": 64
          }
        },
        "required": [
          "anlas",
          "base_anlas",
          "reference_anlas",
          "held_references",
          "basis",
          "kind",
          "stamina",
          "model",
          "mode",
          "width",
          "height"
        ],
        "additionalProperties": false
      },
      "actual_anlas": {
        "type": "integer",
        "const": 0
      }
    },
    "required": [
      "items",
      "conditions",
      "cards",
      "active",
      "held",
      "disabled",
      "reference_fee",
      "cost",
      "actual_anlas"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "plan_references",
      "version": "1",
      "scope": "shared",
      "models": [
        "nai-diffusion-5-full",
        "nai-diffusion-5-curated"
      ],
      "conditions": "Up to 16 cards. Full High text and Curated High text or image apply references. Medium uses 14 steps. Curated has no Inpaint.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "services/reference-plan.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `manual`

Read the bundled guide. Supply language alone for chapter titles and image IDs, or add a chapter ID for its text, steps, notes, captions and examples. No network or account access.

```json
{
  "name": "manual",
  "description": "Read the bundled guide. Supply language alone for chapter titles and image IDs, or add a chapter ID for its text, steps, notes, captions and examples. No network or account access.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "language": {
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      },
      "chapter": {
        "type": "string",
        "minLength": 1,
        "description": "ID returned by the table of contents."
      }
    },
    "required": [
      "language"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "version": {
        "type": "string"
      },
      "manual_version": {
        "type": "string"
      },
      "app_version": {
        "type": "string"
      },
      "languages": {
        "type": "array",
        "items": {
          "type": "string",
          "enum": [
            "ko",
            "en",
            "ja"
          ]
        }
      },
      "language": {
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      },
      "chapters": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "title": {
              "type": "string"
            },
            "image": {
              "anyOf": [
                {
                  "type": "string"
                },
                {
                  "type": "null"
                }
              ]
            },
            "image_ids": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "body": {
              "type": "array",
              "minItems": 4,
              "maxItems": 4,
              "items": {
                "anyOf": [
                  {
                    "type": "string"
                  },
                  {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  }
                ]
              }
            },
            "images": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "caption": {
                    "type": "string"
                  }
                },
                "required": [
                  "id",
                  "caption"
                ],
                "additionalProperties": false
              }
            },
            "table": {
              "type": "array",
              "items": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "request": {
              "type": "string"
            },
            "links": {
              "type": "array",
              "items": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "config": {
              "type": "string"
            },
            "example": {
              "type": "string"
            }
          },
          "required": [
            "id",
            "title",
            "image",
            "image_ids"
          ],
          "additionalProperties": false
        }
      }
    },
    "required": [
      "version",
      "manual_version",
      "app_version",
      "languages",
      "language",
      "chapters"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "manual",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "The bundled guide must match the running app version.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "ui/manual.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed"
      ]
    }
  }
}
```

### `edit_artboard`

Open, paint, place or undo a session artboard at its current revision. Angles are radians.

```json
{
  "name": "edit_artboard",
  "description": "Open, paint, place or undo a session artboard at its current revision. Angles are radians.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "action": {
        "oneOf": [
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "open"
              },
              "asset": {
                "type": "string",
                "maxLength": 101,
                "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
              }
            },
            "required": [
              "type",
              "asset"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "stroke"
              },
              "layer": {
                "type": "string",
                "enum": [
                  "mask",
                  "canvas"
                ]
              },
              "tool": {
                "type": "string",
                "enum": [
                  "brush",
                  "eraser"
                ]
              },
              "space": {
                "default": "source",
                "type": "string",
                "enum": [
                  "source",
                  "frame"
                ]
              },
              "points": {
                "minItems": 1,
                "maxItems": 4096,
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "x": {
                      "type": "number"
                    },
                    "y": {
                      "type": "number"
                    }
                  },
                  "required": [
                    "x",
                    "y"
                  ],
                  "additionalProperties": false
                }
              },
              "diameter": {
                "type": "number",
                "minimum": 1,
                "maximum": 512
              },
              "rgba": {
                "type": "array",
                "items": [
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 255
                  },
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 255
                  },
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 255
                  },
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 255
                  }
                ],
                "additionalItems": false,
                "minItems": 4,
                "maxItems": 4
              }
            },
            "required": [
              "type",
              "layer",
              "tool",
              "points",
              "diameter"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "frame"
              },
              "edge": {
                "type": "string",
                "enum": [
                  "left",
                  "right",
                  "top",
                  "bottom"
                ]
              },
              "delta": {
                "type": "integer",
                "minimum": -4096,
                "maximum": 4096
              }
            },
            "required": [
              "type",
              "edge",
              "delta"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "transform"
              },
              "transform": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number"
                  },
                  "y": {
                    "type": "number"
                  },
                  "scale": {
                    "type": "number"
                  },
                  "angle": {
                    "type": "number"
                  }
                },
                "required": [
                  "x",
                  "y",
                  "scale",
                  "angle"
                ],
                "additionalProperties": false
              }
            },
            "required": [
              "type",
              "transform"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "bindings"
              },
              "bindings": {
                "maxItems": 32,
                "type": "array",
                "items": {
                  "type": "string",
                  "enum": [
                    "frame",
                    "source"
                  ]
                }
              }
            },
            "required": [
              "type",
              "bindings"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "clear_mask"
              }
            },
            "required": [
              "type"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "reset"
              }
            },
            "required": [
              "type"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "undo"
              }
            },
            "required": [
              "type"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "redo"
              }
            },
            "required": [
              "type"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "cancel"
              }
            },
            "required": [
              "type"
            ],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "revision",
      "action"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "edit_artboard",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "edit_artboard",
      "phase": "session",
      "requires": [
        "workspace_read",
        "image_canvas",
        "image_mask",
        "composition_edit"
      ]
    }
  }
}
```

### `preview_artboard`

Render the selected artboard layer, full PNG hash and bounded display copy.

```json
{
  "name": "preview_artboard",
  "description": "Render the selected artboard layer, full PNG hash and bounded display copy.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "kind": {
        "type": "string",
        "enum": [
          "selection",
          "generation",
          "manual",
          "composition",
          "logical",
          "apply",
          "canvas",
          "pixel"
        ]
      },
      "padding": {
        "default": 16,
        "type": "integer",
        "minimum": 0,
        "maximum": 32,
        "multipleOf": 4
      },
      "seam": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 32
      },
      "pixel": {
        "type": "object",
        "propertyNames": {
          "type": "string"
        },
        "additionalProperties": {
          "type": [
            "string",
            "number"
          ]
        }
      }
    },
    "required": [
      "revision",
      "kind"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_artboard",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_artboard",
      "phase": "read",
      "requires": [
        "image_read",
        "pixel_detect"
      ]
    }
  }
}
```

### `review_export_artboard`

Review only. No changes or external requests. Write the reviewed full-resolution artboard render to a separate workspace PNG.

```json
{
  "name": "review_export_artboard",
  "description": "Review only. No changes or external requests. Write the reviewed full-resolution artboard render to a separate workspace PNG.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "kind": {
        "type": "string",
        "enum": [
          "selection",
          "generation",
          "manual",
          "composition",
          "logical",
          "apply",
          "canvas",
          "pixel"
        ]
      },
      "padding": {
        "default": 16,
        "type": "integer",
        "minimum": 0,
        "maximum": 32,
        "multipleOf": 4
      },
      "seam": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 32
      },
      "pixel": {
        "type": "object",
        "propertyNames": {
          "type": "string"
        },
        "additionalProperties": {
          "type": [
            "string",
            "number"
          ]
        }
      }
    },
    "required": [
      "revision",
      "kind"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_export_artboard",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_export_artboard",
      "phase": "review",
      "requires": [
        "image_read"
      ]
    }
  }
}
```

### `execute_export_artboard`

Execute one unchanged review on this connection after local approval. Write the reviewed full-resolution artboard render to a separate workspace PNG.

```json
{
  "name": "execute_export_artboard",
  "description": "Execute one unchanged review on this connection after local approval. Write the reviewed full-resolution artboard render to a separate workspace PNG.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_export_artboard",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_export_artboard",
      "phase": "execute",
      "requires": [
        "image_read",
        "workspace_export"
      ]
    }
  }
}
```

### `review_edit_workspace_image`

Review only. No changes or external requests. Crop then resize, or snap pixels into a separate workspace PNG.

```json
{
  "name": "review_edit_workspace_image",
  "description": "Review only. No changes or external requests. Crop then resize, or snap pixels into a separate workspace PNG.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "edit": {
        "oneOf": [
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "canvas"
              },
              "crop": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 16384
                  },
                  "y": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 16384
                  },
                  "width": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  },
                  "height": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  }
                },
                "required": [
                  "x",
                  "y",
                  "width",
                  "height"
                ],
                "additionalProperties": false
              },
              "resize": {
                "type": "object",
                "properties": {
                  "width": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  },
                  "height": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  }
                },
                "required": [
                  "width",
                  "height"
                ],
                "additionalProperties": false
              }
            },
            "required": [
              "kind"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "pixel-snap"
              },
              "gridX": {
                "type": "number",
                "minimum": 1,
                "maximum": 128
              },
              "gridY": {
                "type": "number",
                "minimum": 1,
                "maximum": 128
              },
              "offsetX": {
                "type": "number",
                "minimum": 0,
                "maximum": 128
              },
              "offsetY": {
                "type": "number",
                "minimum": 0,
                "maximum": 128
              },
              "scale": {
                "default": 1,
                "type": "integer",
                "minimum": 1,
                "maximum": 16
              },
              "edges": {
                "type": "string",
                "enum": [
                  "keep",
                  "crop"
                ]
              },
              "palette": {
                "type": "string",
                "enum": [
                  "preserve",
                  "auto",
                  "limit"
                ]
              },
              "colors": {
                "type": "integer",
                "minimum": 2,
                "maximum": 256
              },
              "alpha": {
                "type": "string",
                "enum": [
                  "preserve",
                  "binary"
                ]
              },
              "threshold": {
                "type": "integer",
                "minimum": 1,
                "maximum": 255
              }
            },
            "required": [
              "kind",
              "gridX"
            ],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "asset",
      "edit"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_edit_workspace_image",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_edit_workspace_image",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read"
      ]
    }
  }
}
```

### `execute_edit_workspace_image`

Execute one unchanged review on this connection after local approval. Crop then resize, or snap pixels into a separate workspace PNG.

```json
{
  "name": "execute_edit_workspace_image",
  "description": "Execute one unchanged review on this connection after local approval. Crop then resize, or snap pixels into a separate workspace PNG.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_edit_workspace_image",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_edit_workspace_image",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "workspace_export",
        "image_canvas",
        "pixel_snap"
      ]
    }
  }
}
```

### `review_save_history_edit`

Review only. No changes or external requests. Keep the source and store the local edit in a new History record.

```json
{
  "name": "review_save_history_edit",
  "description": "Review only. No changes or external requests. Keep the source and store the local edit in a new History record.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "edit": {
        "oneOf": [
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "canvas"
              },
              "crop": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 16384
                  },
                  "y": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 16384
                  },
                  "width": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  },
                  "height": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  }
                },
                "required": [
                  "x",
                  "y",
                  "width",
                  "height"
                ],
                "additionalProperties": false
              },
              "resize": {
                "type": "object",
                "properties": {
                  "width": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  },
                  "height": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  }
                },
                "required": [
                  "width",
                  "height"
                ],
                "additionalProperties": false
              }
            },
            "required": [
              "kind"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "pixel-snap"
              },
              "gridX": {
                "type": "number",
                "minimum": 1,
                "maximum": 128
              },
              "gridY": {
                "type": "number",
                "minimum": 1,
                "maximum": 128
              },
              "offsetX": {
                "type": "number",
                "minimum": 0,
                "maximum": 128
              },
              "offsetY": {
                "type": "number",
                "minimum": 0,
                "maximum": 128
              },
              "scale": {
                "default": 1,
                "type": "integer",
                "minimum": 1,
                "maximum": 16
              },
              "edges": {
                "type": "string",
                "enum": [
                  "keep",
                  "crop"
                ]
              },
              "palette": {
                "type": "string",
                "enum": [
                  "preserve",
                  "auto",
                  "limit"
                ]
              },
              "colors": {
                "type": "integer",
                "minimum": 2,
                "maximum": 256
              },
              "alpha": {
                "type": "string",
                "enum": [
                  "preserve",
                  "binary"
                ]
              },
              "threshold": {
                "type": "integer",
                "minimum": 1,
                "maximum": 255
              }
            },
            "required": [
              "kind",
              "gridX"
            ],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "asset",
      "edit"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_save_history_edit",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_save_history_edit",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read"
      ]
    }
  }
}
```

### `execute_save_history_edit`

Execute one unchanged review on this connection after local approval. Keep the source and store the local edit in a new History record.

```json
{
  "name": "execute_save_history_edit",
  "description": "Execute one unchanged review on this connection after local approval. Keep the source and store the local edit in a new History record.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_save_history_edit",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_save_history_edit",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "image_local_save",
        "image_canvas",
        "pixel_snap"
      ]
    }
  }
}
```

### `review_prepare_inpaint_mask`

Review only. No changes or external requests. Validate a painted selection and save its padded, block-aligned generation mask.

```json
{
  "name": "review_prepare_inpaint_mask",
  "description": "Review only. No changes or external requests. Validate a painted selection and save its padded, block-aligned generation mask.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "mask": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "padding": {
        "default": 16,
        "type": "integer",
        "minimum": 0,
        "maximum": 32
      }
    },
    "required": [
      "asset",
      "mask"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_prepare_inpaint_mask",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_prepare_inpaint_mask",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "prepare_inpaint_mask"
      ]
    }
  }
}
```

### `execute_prepare_inpaint_mask`

Execute one unchanged review on this connection after local approval. Validate a painted selection and save its padded, block-aligned generation mask.

```json
{
  "name": "execute_prepare_inpaint_mask",
  "description": "Execute one unchanged review on this connection after local approval. Validate a painted selection and save its padded, block-aligned generation mask.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_prepare_inpaint_mask",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_prepare_inpaint_mask",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "prepare_inpaint_mask",
        "workspace_export"
      ]
    }
  }
}
```

### `studio_review_composite_inpaint`

Review only. No changes or external requests. Apply foreground alpha and logical mask, then save one separate local RGB PNG at no Anlas cost.

```json
{
  "name": "studio_review_composite_inpaint",
  "description": "Review only. No changes or external requests. Apply foreground alpha and logical mask, then save one separate local RGB PNG at no Anlas cost.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "mask": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "overlay": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      }
    },
    "required": [
      "asset",
      "mask",
      "overlay"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "studio_review_composite_inpaint",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_composite_inpaint",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "review_composite_inpaint"
      ]
    }
  }
}
```

### `studio_execute_composite_inpaint`

Execute one unchanged review on this connection after local approval. Apply foreground alpha and logical mask, then save one separate local RGB PNG at no Anlas cost.

```json
{
  "name": "studio_execute_composite_inpaint",
  "description": "Execute one unchanged review on this connection after local approval. Apply foreground alpha and logical mask, then save one separate local RGB PNG at no Anlas cost.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "studio_execute_composite_inpaint",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_composite_inpaint",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "review_composite_inpaint",
        "execute_composite_inpaint",
        "workspace_export"
      ]
    }
  }
}
```

### `view_workspace`

Display an opaque metadata-free preview of a workspace PNG, up to 512 px.

```json
{
  "name": "view_workspace",
  "description": "Display an opaque metadata-free preview of a workspace PNG, up to 512 px.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      }
    },
    "required": [
      "asset"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "view_workspace",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "view_workspace",
      "phase": "read",
      "requires": [
        "list_workspace_images",
        "workspace_read"
      ]
    }
  }
}
```

### `view_result`

Display an opaque metadata-free History preview, up to 512 px.

```json
{
  "name": "view_result",
  "description": "Display an opaque metadata-free History preview, up to 512 px.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "view_result",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "view_result",
      "phase": "read",
      "requires": [
        "history_images"
      ]
    }
  }
}
```

### `review_generate_image`

Review only. No changes or external requests. Generate from a fixed V5 draft with optional source, mask, references and camera. Use job_id to check uncertain delivery. Never retry automatically.

```json
{
  "name": "review_generate_image",
  "description": "Review only. No changes or external requests. Generate from a fixed V5 draft with optional source, mask, references and camera. Use job_id to check uncertain delivery. Never retry automatically.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "job_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]{8,80}$"
      },
      "model": {
        "type": "string",
        "enum": [
          "nai-diffusion-5-curated",
          "nai-diffusion-5-full"
        ]
      },
      "mode": {
        "type": "string",
        "enum": [
          "text-to-image",
          "image-to-image",
          "inpaint"
        ]
      },
      "source": {
        "anyOf": [
          {
            "type": "object",
            "properties": {
              "asset": {
                "type": "string",
                "maxLength": 101,
                "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
              }
            },
            "required": [
              "asset"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "generation_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              }
            },
            "required": [
              "generation_id"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "background_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              }
            },
            "required": [
              "background_id",
              "mask_id"
            ],
            "additionalProperties": false
          }
        ]
      },
      "confirm_full_edit": {
        "type": "boolean"
      },
      "mask": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "padding": {
        "default": 16,
        "type": "integer",
        "minimum": 0,
        "maximum": 64
      },
      "strength": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "image_strength": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "noise": {
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "references": {
        "default": [],
        "maxItems": 16,
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "asset": {
              "type": "string",
              "maxLength": 101,
              "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
            },
            "type": {
              "type": "string",
              "enum": [
                "character",
                "character&style",
                "style",
                "outfit"
              ]
            },
            "strength": {
              "type": "number",
              "minimum": 0,
              "maximum": 4
            },
            "prefer_same_outfit": {
              "type": "boolean"
            }
          },
          "required": [
            "asset",
            "type",
            "strength"
          ],
          "additionalProperties": false
        }
      },
      "camera": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "yaw": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "elevation": {
            "type": "number",
            "minimum": -90,
            "maximum": 90
          },
          "shot": {
            "type": "string",
            "enum": [
              "close-up",
              "upper body",
              "cowboy shot",
              "full body",
              "wide shot"
            ]
          },
          "height": {
            "type": "string",
            "enum": [
              "none",
              "eye-level",
              "waist-level view",
              "ground-level view"
            ]
          },
          "pan": {
            "type": "number",
            "minimum": -100,
            "maximum": 100
          },
          "tilt": {
            "type": "number",
            "minimum": -90,
            "maximum": 90
          },
          "roll": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "excludeBaseTags": {
            "type": "boolean"
          },
          "weights": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "direction": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "elevation": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "height": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "pan": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "tilt": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "roll": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              }
            },
            "additionalProperties": false
          },
          "overrides": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "string",
                "maxLength": 300
              },
              "direction": {
                "type": "string",
                "maxLength": 300
              },
              "elevation": {
                "type": "string",
                "maxLength": 300
              },
              "height": {
                "type": "string",
                "maxLength": 300
              },
              "pan": {
                "type": "string",
                "maxLength": 300
              },
              "tilt": {
                "type": "string",
                "maxLength": 300
              },
              "roll": {
                "type": "string",
                "maxLength": 300
              }
            },
            "additionalProperties": false
          }
        },
        "additionalProperties": false
      },
      "accept_camera_conflicts": {
        "type": "boolean"
      },
      "repeat": {
        "default": 1,
        "type": "integer",
        "minimum": 1,
        "maximum": 20
      }
    },
    "required": [
      "revision",
      "job_id",
      "model",
      "mode"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": false
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_generate_image",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_generate_image",
      "phase": "review",
      "requires": [
        "workspace_get",
        "list_workspace_images",
        "workspace_read",
        "history_images",
        "background_read",
        "job_status",
        "generation_preview"
      ]
    }
  }
}
```

### `execute_generate_image`

Execute one unchanged review on this connection within the requested quantity and Anlas limits. No separate cost confirmation. Generate from a fixed V5 draft with optional source, mask, references and camera. Use job_id to check uncertain delivery. Never retry automatically.

```json
{
  "name": "execute_generate_image",
  "description": "Execute one unchanged review on this connection within the requested quantity and Anlas limits. No separate cost confirmation. Generate from a fixed V5 draft with optional source, mask, references and camera. Use job_id to check uncertain delivery. Never retry automatically.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": true
  },
  "_meta": {
    "chaessi.dev/effect": "paid",
    "chaessi.dev/action": {
      "id": "execute_generate_image",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": true,
      "cost": "possible",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "cost_limit",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_generate_image",
      "phase": "execute",
      "requires": [
        "workspace_get",
        "list_workspace_images",
        "workspace_read",
        "history_images",
        "background_read",
        "job_status",
        "generation_preview",
        "generation_submit"
      ]
    }
  }
}
```

### `review_image_operation`

Review only. No changes or external requests. Apply one fixed image plan to a workspace, history or saved background image. Canvas and pixel edits keep the local History write check. Other tools can consume Anlas.

```json
{
  "name": "review_image_operation",
  "description": "Review only. No changes or external requests. Apply one fixed image plan to a workspace, history or saved background image. Canvas and pixel edits keep the local History write check. Other tools can consume Anlas.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "job_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]{8,80}$"
      },
      "source": {
        "anyOf": [
          {
            "type": "object",
            "properties": {
              "asset": {
                "type": "string",
                "maxLength": 101,
                "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
              }
            },
            "required": [
              "asset"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "generation_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              }
            },
            "required": [
              "generation_id"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "background_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              },
              "mask_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              }
            },
            "required": [
              "background_id",
              "mask_id"
            ],
            "additionalProperties": false
          }
        ]
      },
      "tool": {
        "type": "string",
        "enum": [
          "canvas",
          "pixel-snap",
          "composition",
          "focused-inpaint",
          "outpaint",
          "upscale",
          "enhance",
          "max-enhance",
          "bg-removal",
          "lineart",
          "sketch",
          "colorize",
          "emotion",
          "declutter",
          "declutter-keep-bubbles"
        ]
      },
      "settings": {
        "default": {},
        "type": "object",
        "propertyNames": {
          "type": "string"
        },
        "additionalProperties": {
          "$ref": "#/definitions/__schema0"
        }
      },
      "edited": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "mask": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "confirm_full_edit": {
        "type": "boolean"
      }
    },
    "required": [
      "revision",
      "job_id",
      "source",
      "tool"
    ],
    "additionalProperties": false,
    "definitions": {
      "__schema0": {
        "anyOf": [
          {
            "type": "string"
          },
          {
            "type": "number"
          },
          {
            "type": "boolean"
          },
          {
            "type": "null"
          },
          {
            "type": "array",
            "items": {
              "$ref": "#/definitions/__schema0"
            }
          },
          {
            "type": "object",
            "propertyNames": {
              "type": "string"
            },
            "additionalProperties": {
              "$ref": "#/definitions/__schema0"
            }
          }
        ]
      }
    }
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "type": "boolean"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_image_operation",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_image_operation",
      "phase": "review",
      "requires": [
        "workspace_get",
        "list_workspace_images",
        "workspace_read",
        "history_images",
        "background_read",
        "job_status",
        "image_plan"
      ]
    }
  }
}
```

### `execute_image_operation`

Execute one unchanged review on this connection within the requested quantity and Anlas limits. No separate cost confirmation. Apply one fixed image plan to a workspace, history or saved background image. Canvas and pixel edits keep the local History write check. Other tools can consume Anlas.

```json
{
  "name": "execute_image_operation",
  "description": "Execute one unchanged review on this connection within the requested quantity and Anlas limits. No separate cost confirmation. Apply one fixed image plan to a workspace, history or saved background image. Canvas and pixel edits keep the local History write check. Other tools can consume Anlas.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": true
  },
  "_meta": {
    "chaessi.dev/effect": "paid",
    "chaessi.dev/action": {
      "id": "execute_image_operation",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": true,
      "cost": "possible",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "cost_limit",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_image_operation",
      "phase": "execute",
      "requires": [
        "workspace_get",
        "list_workspace_images",
        "workspace_read",
        "history_images",
        "background_read",
        "job_status",
        "image_plan",
        "image_prepare",
        "image_run"
      ]
    }
  }
}
```

### `studio_job_status`

Read the current operator’s receipt by job_id, including partial or uncertain results.

```json
{
  "name": "studio_job_status",
  "description": "Read the current operator’s receipt by job_id, including partial or uncertain results.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "job_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]{8,80}$"
      }
    },
    "required": [
      "job_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "studio_job_status",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "job_status",
      "phase": "read",
      "requires": [
        "job_status"
      ]
    }
  }
}
```

### `stop_job`

Stop by job_id. Already transmitted work can still be charged.

```json
{
  "name": "stop_job",
  "description": "Stop by job_id. Already transmitted work can still be charged.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "job_id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]{8,80}$"
      }
    },
    "required": [
      "job_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "stop_job",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "stop_job",
      "phase": "session",
      "requires": [
        "job_status",
        "job_cancel"
      ]
    }
  }
}
```

### `list_categories`

Count saved characters in built-in, custom and discovered categories and subcategories.

```json
{
  "name": "list_categories",
  "description": "Count saved characters in built-in, custom and discovered categories and subcategories.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "locale": {
        "default": "ko",
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_categories",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_categories",
      "phase": "read",
      "requires": [
        "category_list",
        "library_list"
      ]
    }
  }
}
```

### `review_add_category`

Review only. No changes or external requests. Add a character category.

```json
{
  "name": "review_add_category",
  "description": "Review only. No changes or external requests. Add a character category.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      }
    },
    "required": [
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_add_category",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_add_category",
      "phase": "review",
      "requires": [
        "category_list"
      ]
    }
  }
}
```

### `execute_add_category`

Execute one unchanged review on this connection after local approval. Add a character category.

```json
{
  "name": "execute_add_category",
  "description": "Execute one unchanged review on this connection after local approval. Add a character category.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_add_category",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_add_category",
      "phase": "execute",
      "requires": [
        "category_list",
        "category_add"
      ]
    }
  }
}
```

### `review_add_subcategory`

Review only. No changes or external requests. Add a subcategory under an existing character category.

```json
{
  "name": "review_add_subcategory",
  "description": "Review only. No changes or external requests. Add a subcategory under an existing character category.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "category": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      }
    },
    "required": [
      "category",
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_add_subcategory",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_add_subcategory",
      "phase": "review",
      "requires": [
        "category_list"
      ]
    }
  }
}
```

### `execute_add_subcategory`

Execute one unchanged review on this connection after local approval. Add a subcategory under an existing character category.

```json
{
  "name": "execute_add_subcategory",
  "description": "Execute one unchanged review on this connection after local approval. Add a subcategory under an existing character category.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_add_subcategory",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_add_subcategory",
      "phase": "execute",
      "requires": [
        "category_list",
        "category_add"
      ]
    }
  }
}
```

### `list_presets`

Search saved names. Match any filter, combining its category and subcategory. Page using expected_snapshot.

```json
{
  "name": "list_presets",
  "description": "Search saved names. Match any filter, combining its category and subcategory. Page using expected_snapshot.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "default": "character",
        "type": "string",
        "enum": [
          "full",
          "character",
          "base",
          "negative",
          "settings"
        ]
      },
      "locale": {
        "default": "ko",
        "type": "string",
        "enum": [
          "ko",
          "en",
          "ja"
        ]
      },
      "sort": {
        "default": "name-asc",
        "type": "string",
        "enum": [
          "name-asc",
          "name-desc",
          "updated-desc",
          "updated-asc",
          "created-desc",
          "created-asc"
        ]
      },
      "query": {
        "default": "",
        "type": "string",
        "maxLength": 300
      },
      "filters": {
        "default": [],
        "maxItems": 30,
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "category": {
              "type": "string",
              "minLength": 1,
              "maxLength": 120,
              "pattern": "^[^\\x00-\\x1f\\x7f]+$"
            },
            "subcategory": {
              "type": "string",
              "minLength": 1,
              "maxLength": 120,
              "pattern": "^[^\\x00-\\x1f\\x7f]+$"
            }
          },
          "additionalProperties": false
        }
      },
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_presets",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_presets",
      "phase": "read",
      "requires": [
        "library_list",
        "library_get"
      ]
    }
  }
}
```

### `get_preset`

Read one preset. Full returns prompt cards only. Settings returns generation parameters.

```json
{
  "name": "get_preset",
  "description": "Read one preset. Full returns prompt cards only. Settings returns generation parameters.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "default": "character",
        "type": "string",
        "enum": [
          "full",
          "character",
          "base",
          "negative",
          "settings"
        ]
      },
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_preset",
      "phase": "read",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `review_create_preset`

Review only. No changes or external requests. Save full prompt cards, character, base, negative or settings without changing the draft.

```json
{
  "name": "review_create_preset",
  "description": "Review only. No changes or external requests. Save full prompt cards, character, base, negative or settings without changing the draft.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "full",
          "character",
          "base",
          "negative",
          "settings"
        ]
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      },
      "data": {
        "type": "object",
        "properties": {
          "category": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120,
            "pattern": "^[^\\x00-\\x1f\\x7f]+$"
          },
          "subcategory": {
            "anyOf": [
              {
                "type": "string",
                "minLength": 1,
                "maxLength": 120,
                "pattern": "^[^\\x00-\\x1f\\x7f]+$"
              },
              {
                "type": "string",
                "const": ""
              }
            ]
          },
          "enabled": {
            "type": "boolean"
          },
          "centers": {
            "minItems": 1,
            "maxItems": 32,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "x": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                },
                "y": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                }
              },
              "required": [
                "x",
                "y"
              ],
              "additionalProperties": false
            }
          },
          "prompt": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "undesired": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "base": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "params": {
            "type": "object",
            "properties": {
              "raw": {
                "type": "boolean"
              },
              "model": {
                "type": "string",
                "enum": [
                  "nai-diffusion-5-full",
                  "nai-diffusion-5-curated"
                ]
              },
              "width": {
                "type": "integer",
                "minimum": 64,
                "maximum": 49152,
                "multipleOf": 64
              },
              "height": {
                "type": "integer",
                "minimum": 64,
                "maximum": 49152,
                "multipleOf": 64
              },
              "steps": {
                "type": "integer",
                "minimum": 1,
                "maximum": 100
              },
              "scale": {
                "type": "number",
                "minimum": 0,
                "maximum": 100
              },
              "cfg_rescale": {
                "type": "number",
                "minimum": 0,
                "maximum": 1
              },
              "sampler": {
                "type": "string",
                "enum": [
                  "k_euler_ancestral",
                  "k_euler",
                  "k_dpmpp_2s_ancestral",
                  "k_dpmpp_2m_sde",
                  "k_dpmpp_2m",
                  "k_dpmpp_sde"
                ]
              },
              "seed": {
                "anyOf": [
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 4294967295
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "extra_noise_seed": {
                "anyOf": [
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 4294967295
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "noise_schedule": {
                "type": "string",
                "const": "karras"
              },
              "ucPreset": {
                "type": "integer",
                "minimum": 0,
                "maximum": 4
              },
              "effort": {
                "type": "string",
                "enum": [
                  "high",
                  "medium"
                ]
              },
              "qualityPreset": {
                "type": "string",
                "enum": [
                  "standard",
                  "light",
                  "none"
                ]
              },
              "transparentBackground": {
                "type": "boolean"
              },
              "dataset": {
                "type": "string",
                "enum": [
                  "anime",
                  "furry"
                ]
              },
              "n_samples": {
                "type": "number",
                "const": 1
              }
            },
            "additionalProperties": false
          },
          "position_mode": {
            "type": "string",
            "enum": [
              "auto",
              "custom"
            ]
          },
          "characters": {
            "maxItems": 32,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "name": {
                  "type": "string",
                  "minLength": 1,
                  "maxLength": 120,
                  "pattern": "^[^\\x00-\\x1f\\x7f]+$"
                },
                "prompt": {
                  "type": "string",
                  "pattern": "^[^\\x00]*$"
                },
                "undesired": {
                  "type": "string",
                  "pattern": "^[^\\x00]*$"
                },
                "enabled": {
                  "type": "boolean"
                },
                "centers": {
                  "minItems": 1,
                  "maxItems": 32,
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "x": {
                        "type": "number",
                        "minimum": 0,
                        "maximum": 1
                      },
                      "y": {
                        "type": "number",
                        "minimum": 0,
                        "maximum": 1
                      }
                    },
                    "required": [
                      "x",
                      "y"
                    ],
                    "additionalProperties": false
                  }
                }
              },
              "additionalProperties": false
            }
          }
        },
        "additionalProperties": false
      }
    },
    "required": [
      "kind",
      "name",
      "data"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_create_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_create_preset",
      "phase": "review",
      "requires": []
    }
  }
}
```

### `execute_create_preset`

Execute one unchanged review on this connection after local approval. Save full prompt cards, character, base, negative or settings without changing the draft.

```json
{
  "name": "execute_create_preset",
  "description": "Execute one unchanged review on this connection after local approval. Save full prompt cards, character, base, negative or settings without changing the draft.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_create_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_create_preset",
      "phase": "execute",
      "requires": [
        "library_create"
      ]
    }
  }
}
```

### `review_update_preset`

Review only. No changes or external requests. Patch only the supplied fields. Full position_mode affects all slots. Parameters belong to settings.

```json
{
  "name": "review_update_preset",
  "description": "Review only. No changes or external requests. Patch only the supplied fields. Full position_mode affects all slots. Parameters belong to settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "kind": {
        "type": "string",
        "enum": [
          "full",
          "character",
          "base",
          "negative",
          "settings"
        ]
      },
      "patch": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120,
            "pattern": "^[^\\x00-\\x1f\\x7f]+$"
          },
          "category": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120,
            "pattern": "^[^\\x00-\\x1f\\x7f]+$"
          },
          "subcategory": {
            "anyOf": [
              {
                "type": "string",
                "minLength": 1,
                "maxLength": 120,
                "pattern": "^[^\\x00-\\x1f\\x7f]+$"
              },
              {
                "type": "string",
                "const": ""
              }
            ]
          },
          "enabled": {
            "type": "boolean"
          },
          "centers": {
            "minItems": 1,
            "maxItems": 32,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "x": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                },
                "y": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                }
              },
              "required": [
                "x",
                "y"
              ],
              "additionalProperties": false
            }
          },
          "prompt": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "undesired": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "base": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "params": {
            "type": "object",
            "properties": {
              "raw": {
                "type": "boolean"
              },
              "model": {
                "type": "string",
                "enum": [
                  "nai-diffusion-5-full",
                  "nai-diffusion-5-curated"
                ]
              },
              "width": {
                "type": "integer",
                "minimum": 64,
                "maximum": 49152,
                "multipleOf": 64
              },
              "height": {
                "type": "integer",
                "minimum": 64,
                "maximum": 49152,
                "multipleOf": 64
              },
              "steps": {
                "type": "integer",
                "minimum": 1,
                "maximum": 100
              },
              "scale": {
                "type": "number",
                "minimum": 0,
                "maximum": 100
              },
              "cfg_rescale": {
                "type": "number",
                "minimum": 0,
                "maximum": 1
              },
              "sampler": {
                "type": "string",
                "enum": [
                  "k_euler_ancestral",
                  "k_euler",
                  "k_dpmpp_2s_ancestral",
                  "k_dpmpp_2m_sde",
                  "k_dpmpp_2m",
                  "k_dpmpp_sde"
                ]
              },
              "seed": {
                "anyOf": [
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 4294967295
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "extra_noise_seed": {
                "anyOf": [
                  {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 4294967295
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "noise_schedule": {
                "type": "string",
                "const": "karras"
              },
              "ucPreset": {
                "type": "integer",
                "minimum": 0,
                "maximum": 4
              },
              "effort": {
                "type": "string",
                "enum": [
                  "high",
                  "medium"
                ]
              },
              "qualityPreset": {
                "type": "string",
                "enum": [
                  "standard",
                  "light",
                  "none"
                ]
              },
              "transparentBackground": {
                "type": "boolean"
              },
              "dataset": {
                "type": "string",
                "enum": [
                  "anime",
                  "furry"
                ]
              },
              "n_samples": {
                "type": "number",
                "const": 1
              }
            },
            "additionalProperties": false
          },
          "position_mode": {
            "type": "string",
            "enum": [
              "auto",
              "custom"
            ]
          }
        },
        "additionalProperties": false
      }
    },
    "required": [
      "id",
      "kind",
      "patch"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_update_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_update_preset",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_update_preset`

Execute one unchanged review on this connection after local approval. Patch only the supplied fields. Full position_mode affects all slots. Parameters belong to settings.

```json
{
  "name": "execute_update_preset",
  "description": "Execute one unchanged review on this connection after local approval. Patch only the supplied fields. Full position_mode affects all slots. Parameters belong to settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_update_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_update_preset",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_update"
      ]
    }
  }
}
```

### `review_delete_preset`

Review only. No changes or external requests. Delete one record with its owned thumbnails and revisions. Unexpected files block deletion.

```json
{
  "name": "review_delete_preset",
  "description": "Review only. No changes or external requests. Delete one record with its owned thumbnails and revisions. Unexpected files block deletion.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "kind": {
        "type": "string",
        "enum": [
          "full",
          "character",
          "base",
          "negative",
          "settings"
        ]
      }
    },
    "required": [
      "id",
      "kind"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_delete_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_delete_preset",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_delete_preset`

Execute one unchanged review on this connection after local approval. Delete one record with its owned thumbnails and revisions. Unexpected files block deletion.

```json
{
  "name": "execute_delete_preset",
  "description": "Execute one unchanged review on this connection after local approval. Delete one record with its owned thumbnails and revisions. Unexpected files block deletion.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "execute_delete_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_delete_preset",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_delete"
      ]
    }
  }
}
```

### `list_preset_revisions`

Page through past versions of a full preset.

```json
{
  "name": "list_preset_revisions",
  "description": "Page through past versions of a full preset.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_preset_revisions",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_preset_revisions",
      "phase": "read",
      "requires": [
        "library_revisions"
      ]
    }
  }
}
```

### `get_preset_revision`

Read the prompt cards of a saved revision.

```json
{
  "name": "get_preset_revision",
  "description": "Read the prompt cards of a saved revision.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "revision_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id",
      "revision_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_preset_revision",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_preset_revision",
      "phase": "read",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `review_restore_preset_revision`

Review only. No changes or external requests. Restore saved cards and name while retaining the current thumbnail and settings.

```json
{
  "name": "review_restore_preset_revision",
  "description": "Review only. No changes or external requests. Restore saved cards and name while retaining the current thumbnail and settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "revision_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id",
      "revision_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_restore_preset_revision",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_restore_preset_revision",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_restore_preset_revision`

Execute one unchanged review on this connection after local approval. Restore saved cards and name while retaining the current thumbnail and settings.

```json
{
  "name": "execute_restore_preset_revision",
  "description": "Execute one unchanged review on this connection after local approval. Restore saved cards and name while retaining the current thumbnail and settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_restore_preset_revision",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_restore_preset_revision",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_update"
      ]
    }
  }
}
```

### `review_edit_character_slot`

Review only. No changes or external requests. Add, patch, move or remove a saved slot by ID. Destination indices start at zero.

```json
{
  "name": "review_edit_character_slot",
  "description": "Review only. No changes or external requests. Add, patch, move or remove a saved slot by ID. Destination indices start at zero.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "action": {
        "oneOf": [
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "add"
              },
              "slot": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string",
                    "minLength": 1,
                    "maxLength": 120,
                    "pattern": "^[^\\x00-\\x1f\\x7f]+$"
                  },
                  "prompt": {
                    "type": "string",
                    "pattern": "^[^\\x00]*$"
                  },
                  "undesired": {
                    "type": "string",
                    "pattern": "^[^\\x00]*$"
                  },
                  "enabled": {
                    "type": "boolean"
                  },
                  "centers": {
                    "minItems": 1,
                    "maxItems": 32,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "x": {
                          "type": "number",
                          "minimum": 0,
                          "maximum": 1
                        },
                        "y": {
                          "type": "number",
                          "minimum": 0,
                          "maximum": 1
                        }
                      },
                      "required": [
                        "x",
                        "y"
                      ],
                      "additionalProperties": false
                    }
                  }
                },
                "additionalProperties": false
              }
            },
            "required": [
              "type",
              "slot"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "update"
              },
              "character_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              },
              "patch": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string",
                    "minLength": 1,
                    "maxLength": 120,
                    "pattern": "^[^\\x00-\\x1f\\x7f]+$"
                  },
                  "prompt": {
                    "type": "string",
                    "pattern": "^[^\\x00]*$"
                  },
                  "undesired": {
                    "type": "string",
                    "pattern": "^[^\\x00]*$"
                  },
                  "enabled": {
                    "type": "boolean"
                  },
                  "centers": {
                    "minItems": 1,
                    "maxItems": 32,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "x": {
                          "type": "number",
                          "minimum": 0,
                          "maximum": 1
                        },
                        "y": {
                          "type": "number",
                          "minimum": 0,
                          "maximum": 1
                        }
                      },
                      "required": [
                        "x",
                        "y"
                      ],
                      "additionalProperties": false
                    }
                  }
                },
                "additionalProperties": false
              }
            },
            "required": [
              "type",
              "character_id",
              "patch"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "move"
              },
              "character_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              },
              "to_index": {
                "type": "integer",
                "minimum": 0,
                "maximum": 31
              }
            },
            "required": [
              "type",
              "character_id",
              "to_index"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "const": "remove"
              },
              "character_id": {
                "type": "string",
                "maxLength": 180,
                "pattern": "^[a-zA-Z0-9_-]+$"
              }
            },
            "required": [
              "type",
              "character_id"
            ],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "id",
      "action"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_edit_character_slot",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_edit_character_slot",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_edit_character_slot`

Execute one unchanged review on this connection after local approval. Add, patch, move or remove a saved slot by ID. Destination indices start at zero.

```json
{
  "name": "execute_edit_character_slot",
  "description": "Execute one unchanged review on this connection after local approval. Add, patch, move or remove a saved slot by ID. Destination indices start at zero.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_edit_character_slot",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_edit_character_slot",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_update"
      ]
    }
  }
}
```

### `review_edit_prompt_text`

Review only. No changes or external requests. Replace or literally insert saved positive or negative text. Use UTF-16 offsets or append on a new line.

```json
{
  "name": "review_edit_prompt_text",
  "description": "Review only. No changes or external requests. Replace or literally insert saved positive or negative text. Use UTF-16 offsets or append on a new line.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "character_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "field": {
        "type": "string",
        "enum": [
          "positive",
          "negative"
        ]
      },
      "mode": {
        "type": "string",
        "enum": [
          "replace",
          "insert"
        ]
      },
      "value": {
        "type": "string",
        "pattern": "^[^\\x00]*$"
      },
      "selection": {
        "type": "object",
        "properties": {
          "value": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "start": {
            "type": "integer",
            "minimum": 0,
            "maximum": 9007199254740991
          },
          "end": {
            "type": "integer",
            "minimum": 0,
            "maximum": 9007199254740991
          },
          "direction": {
            "type": "string",
            "enum": [
              "none",
              "forward",
              "backward"
            ]
          }
        },
        "required": [
          "value",
          "start",
          "end",
          "direction"
        ],
        "additionalProperties": false
      }
    },
    "required": [
      "id",
      "field",
      "mode",
      "value"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_edit_prompt_text",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_edit_prompt_text",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_edit_prompt_text`

Execute one unchanged review on this connection after local approval. Replace or literally insert saved positive or negative text. Use UTF-16 offsets or append on a new line.

```json
{
  "name": "execute_edit_prompt_text",
  "description": "Execute one unchanged review on this connection after local approval. Replace or literally insert saved positive or negative text. Use UTF-16 offsets or append on a new line.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_edit_prompt_text",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_edit_prompt_text",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_update"
      ]
    }
  }
}
```

### `review_apply_character_preset`

Review only. No changes or external requests. Insert both texts or replace a saved slot including name, enabled and coordinates. Omit character_id for Base.

```json
{
  "name": "review_apply_character_preset",
  "description": "Review only. No changes or external requests. Insert both texts or replace a saved slot including name, enabled and coordinates. Omit character_id for Base.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "source_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "character_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "mode": {
        "type": "string",
        "enum": [
          "replace",
          "insert"
        ]
      },
      "active": {
        "type": "string",
        "enum": [
          "prompt",
          "undesired"
        ]
      },
      "caret": {
        "type": "object",
        "properties": {
          "value": {
            "type": "string",
            "pattern": "^[^\\x00]*$"
          },
          "start": {
            "type": "integer",
            "minimum": 0,
            "maximum": 9007199254740991
          },
          "end": {
            "type": "integer",
            "minimum": 0,
            "maximum": 9007199254740991
          },
          "direction": {
            "type": "string",
            "enum": [
              "none",
              "forward",
              "backward"
            ]
          }
        },
        "required": [
          "value",
          "start",
          "end",
          "direction"
        ],
        "additionalProperties": false
      }
    },
    "required": [
      "id",
      "source_id",
      "mode"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_apply_character_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_apply_character_preset",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_apply_character_preset`

Execute one unchanged review on this connection after local approval. Insert both texts or replace a saved slot including name, enabled and coordinates. Omit character_id for Base.

```json
{
  "name": "execute_apply_character_preset",
  "description": "Execute one unchanged review on this connection after local approval. Insert both texts or replace a saved slot including name, enabled and coordinates. Omit character_id for Base.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_apply_character_preset",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_apply_character_preset",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_update"
      ]
    }
  }
}
```

### `studio_manual`

Read the localized contents or a chapter with picture identifiers.

```json
{
  "name": "studio_manual",
  "description": "Read the localized contents or a chapter with picture identifiers.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "language": {
        "type": "string",
        "enum": [
          "ko",
          "ja",
          "en"
        ]
      },
      "chapter": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "language"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "studio_manual",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "manual",
      "phase": "read",
      "requires": [
        "manual"
      ]
    }
  }
}
```

### `read_draft`

Read the operator draft, numeric revision and available character fields.

```json
{
  "name": "read_draft",
  "description": "Read the operator draft, numeric revision and available character fields.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "read_draft",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "read_draft",
      "phase": "read",
      "requires": [
        "workspace_get"
      ]
    }
  }
}
```

### `edit_draft`

Apply an ordered batch of up to 128 text, selection, card, position or settings edits atomically.

```json
{
  "name": "edit_draft",
  "description": "Apply an ordered batch of up to 128 text, selection, card, position or settings edits atomically.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "edits": {
        "minItems": 1,
        "maxItems": 128,
        "type": "array",
        "items": {
          "oneOf": [
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "text"
                },
                "index": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 31
                },
                "field": {
                  "type": "string",
                  "enum": [
                    "positive",
                    "negative"
                  ]
                },
                "mode": {
                  "type": "string",
                  "enum": [
                    "replace",
                    "append"
                  ]
                },
                "value": {
                  "type": "string",
                  "pattern": "^[^\\x00]*$"
                },
                "selection": {
                  "type": "object",
                  "properties": {
                    "start": {
                      "type": "integer",
                      "minimum": 0,
                      "maximum": 9007199254740991
                    },
                    "end": {
                      "type": "integer",
                      "minimum": 0,
                      "maximum": 9007199254740991
                    },
                    "value": {
                      "type": "string",
                      "pattern": "^[^\\x00]*$"
                    },
                    "direction": {
                      "type": "string",
                      "enum": [
                        "none",
                        "forward",
                        "backward"
                      ]
                    }
                  },
                  "required": [
                    "start",
                    "end",
                    "value",
                    "direction"
                  ],
                  "additionalProperties": false
                }
              },
              "required": [
                "type",
                "field",
                "mode",
                "value"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "settings"
                },
                "patch": {
                  "type": "object",
                  "properties": {
                    "raw": {
                      "type": "boolean"
                    },
                    "model": {
                      "type": "string",
                      "enum": [
                        "nai-diffusion-5-full",
                        "nai-diffusion-5-curated"
                      ]
                    },
                    "width": {
                      "type": "integer",
                      "minimum": 64,
                      "maximum": 49152,
                      "multipleOf": 64
                    },
                    "height": {
                      "type": "integer",
                      "minimum": 64,
                      "maximum": 49152,
                      "multipleOf": 64
                    },
                    "steps": {
                      "type": "integer",
                      "minimum": 1,
                      "maximum": 100
                    },
                    "scale": {
                      "type": "number",
                      "minimum": 0,
                      "maximum": 100
                    },
                    "cfg_rescale": {
                      "type": "number",
                      "minimum": 0,
                      "maximum": 1
                    },
                    "sampler": {
                      "type": "string",
                      "enum": [
                        "k_euler_ancestral",
                        "k_euler",
                        "k_dpmpp_2s_ancestral",
                        "k_dpmpp_2m_sde",
                        "k_dpmpp_2m",
                        "k_dpmpp_sde"
                      ]
                    },
                    "seed": {
                      "anyOf": [
                        {
                          "type": "integer",
                          "minimum": 0,
                          "maximum": 4294967295
                        },
                        {
                          "type": "null"
                        }
                      ]
                    },
                    "extra_noise_seed": {
                      "anyOf": [
                        {
                          "type": "integer",
                          "minimum": 0,
                          "maximum": 4294967295
                        },
                        {
                          "type": "null"
                        }
                      ]
                    },
                    "noise_schedule": {
                      "type": "string",
                      "const": "karras"
                    },
                    "ucPreset": {
                      "type": "integer",
                      "minimum": 0,
                      "maximum": 4
                    },
                    "effort": {
                      "type": "string",
                      "enum": [
                        "high",
                        "medium"
                      ]
                    },
                    "qualityPreset": {
                      "type": "string",
                      "enum": [
                        "standard",
                        "light",
                        "none"
                      ]
                    },
                    "transparentBackground": {
                      "type": "boolean"
                    },
                    "dataset": {
                      "type": "string",
                      "enum": [
                        "anime",
                        "furry"
                      ]
                    },
                    "n_samples": {
                      "type": "number",
                      "const": 1
                    }
                  },
                  "additionalProperties": false
                }
              },
              "required": [
                "type",
                "patch"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "insert"
                },
                "index": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 31
                },
                "card": {
                  "type": "object",
                  "properties": {
                    "prompt": {
                      "type": "string",
                      "pattern": "^[^\\x00]*$"
                    },
                    "undesired": {
                      "type": "string",
                      "pattern": "^[^\\x00]*$"
                    },
                    "name": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 120,
                      "pattern": "^[^\\x00-\\x1f\\x7f]+$"
                    },
                    "enabled": {
                      "type": "boolean"
                    },
                    "position_mode": {
                      "type": "string",
                      "enum": [
                        "auto",
                        "custom"
                      ]
                    },
                    "centers": {
                      "minItems": 1,
                      "maxItems": 32,
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "x": {
                            "type": "number",
                            "minimum": 0,
                            "maximum": 1
                          },
                          "y": {
                            "type": "number",
                            "minimum": 0,
                            "maximum": 1
                          }
                        },
                        "required": [
                          "x",
                          "y"
                        ],
                        "additionalProperties": false
                      }
                    }
                  },
                  "additionalProperties": false
                }
              },
              "required": [
                "type",
                "index",
                "card"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "move"
                },
                "index": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 31
                },
                "to": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 31
                }
              },
              "required": [
                "type",
                "index",
                "to"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "remove"
                },
                "index": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 31
                }
              },
              "required": [
                "type",
                "index"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "slot"
                },
                "index": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 31
                },
                "patch": {
                  "type": "object",
                  "properties": {
                    "prompt": {
                      "type": "string",
                      "pattern": "^[^\\x00]*$"
                    },
                    "undesired": {
                      "type": "string",
                      "pattern": "^[^\\x00]*$"
                    },
                    "name": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 120,
                      "pattern": "^[^\\x00-\\x1f\\x7f]+$"
                    },
                    "enabled": {
                      "type": "boolean"
                    },
                    "position_mode": {
                      "type": "string",
                      "enum": [
                        "auto",
                        "custom"
                      ]
                    },
                    "centers": {
                      "minItems": 1,
                      "maxItems": 32,
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "x": {
                            "type": "number",
                            "minimum": 0,
                            "maximum": 1
                          },
                          "y": {
                            "type": "number",
                            "minimum": 0,
                            "maximum": 1
                          }
                        },
                        "required": [
                          "x",
                          "y"
                        ],
                        "additionalProperties": false
                      }
                    }
                  },
                  "additionalProperties": false
                }
              },
              "required": [
                "type",
                "index",
                "patch"
              ],
              "additionalProperties": false
            },
            {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string",
                  "const": "position"
                },
                "mode": {
                  "type": "string",
                  "enum": [
                    "auto",
                    "custom"
                  ]
                },
                "positions": {
                  "maxItems": 32,
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "x": {
                        "type": "number",
                        "minimum": 0,
                        "maximum": 1
                      },
                      "y": {
                        "type": "number",
                        "minimum": 0,
                        "maximum": 1
                      }
                    },
                    "required": [
                      "x",
                      "y"
                    ],
                    "additionalProperties": false
                  }
                }
              },
              "required": [
                "type",
                "mode",
                "positions"
              ],
              "additionalProperties": false
            }
          ]
        }
      }
    },
    "required": [
      "revision",
      "edits"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "edit_draft",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "edit_draft",
      "phase": "session",
      "requires": [
        "workspace_get",
        "workspace_edit",
        "workspace_batch",
        "character_edit",
        "character_remove",
        "prompt_edit"
      ]
    }
  }
}
```

### `draft_history`

Undo or redo one revision of this connection’s draft.

```json
{
  "name": "draft_history",
  "description": "Undo or redo one revision of this connection’s draft.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "direction": {
        "type": "string",
        "enum": [
          "undo",
          "redo"
        ]
      }
    },
    "required": [
      "revision",
      "direction"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "draft_history",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "draft_history",
      "phase": "session",
      "requires": [
        "workspace_get",
        "workspace_edit",
        "workspace_undo",
        "workspace_redo"
      ]
    }
  }
}
```

### `load_draft`

Apply a saved prompt card, settings or selected prompt fields. Full cards keep current generation settings.

```json
{
  "name": "load_draft",
  "description": "Apply a saved prompt card, settings or selected prompt fields. Full cards keep current generation settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "kind": {
        "type": "string",
        "enum": [
          "full",
          "settings",
          "base",
          "negative",
          "character"
        ]
      },
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "maximum": 31
      },
      "mode": {
        "default": "replace",
        "type": "string",
        "enum": [
          "replace",
          "append"
        ]
      }
    },
    "required": [
      "revision",
      "kind",
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "load_draft",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "load_draft",
      "phase": "session",
      "requires": [
        "workspace_get",
        "workspace_edit",
        "library_get",
        "preset_apply"
      ]
    }
  }
}
```

### `review_save_draft`

Review only. No changes or external requests. Review a prompt-only preset and optional workspace PNG, then save the reviewed revision with local approval.

```json
{
  "name": "review_save_draft",
  "description": "Review only. No changes or external requests. Review a prompt-only preset and optional workspace PNG, then save the reviewed revision with local approval.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      },
      "category": {
        "type": "string",
        "maxLength": 120
      },
      "thumbnail": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "replace_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "revision",
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_save_draft",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_save_draft",
      "phase": "review",
      "requires": [
        "workspace_get",
        "library_get",
        "library_thumbnail",
        "list_workspace_images",
        "workspace_read"
      ]
    }
  }
}
```

### `execute_save_draft`

Execute one unchanged review on this connection after local approval. Review a prompt-only preset and optional workspace PNG, then save the reviewed revision with local approval.

```json
{
  "name": "execute_save_draft",
  "description": "Execute one unchanged review on this connection after local approval. Review a prompt-only preset and optional workspace PNG, then save the reviewed revision with local approval.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_save_draft",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_save_draft",
      "phase": "execute",
      "requires": [
        "workspace_get",
        "library_get",
        "library_thumbnail",
        "list_workspace_images",
        "workspace_read",
        "library_create",
        "library_update"
      ]
    }
  }
}
```

### `load_history_draft`

Restore only a seed, recorded settings or the entire recorded work.

```json
{
  "name": "load_history_draft",
  "description": "Restore only a seed, recorded settings or the entire recorded work.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "part": {
        "type": "string",
        "enum": [
          "seed",
          "settings",
          "work"
        ]
      }
    },
    "required": [
      "revision",
      "id",
      "part"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "load_history_draft",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "load_history_draft",
      "phase": "session",
      "requires": [
        "workspace_get",
        "workspace_edit",
        "library_get",
        "history_apply"
      ]
    }
  }
}
```

### `import_draft`

Import selected fields from workspace PNG metadata or supplied JSON.

```json
{
  "name": "import_draft",
  "description": "Import selected fields from workspace PNG metadata or supplied JSON.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "apply": {
        "type": "object",
        "properties": {
          "applyBasePrompt": {
            "type": "boolean"
          },
          "applyUndesired": {
            "type": "boolean"
          },
          "applyCharacters": {
            "type": "boolean"
          },
          "applyParams": {
            "type": "boolean"
          }
        },
        "required": [
          "applyBasePrompt",
          "applyUndesired",
          "applyCharacters",
          "applyParams"
        ],
        "additionalProperties": false
      },
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "metadata": {
        "type": "string"
      }
    },
    "required": [
      "revision",
      "apply"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "import_draft",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "import_draft",
      "phase": "session",
      "requires": [
        "workspace_get",
        "workspace_edit",
        "image_metadata",
        "list_workspace_images",
        "workspace_read",
        "import_apply"
      ]
    }
  }
}
```

### `open_full_editor`

Explicitly resume the Full editor while preserving the other model’s draft.

```json
{
  "name": "open_full_editor",
  "description": "Explicitly resume the Full editor while preserving the other model’s draft.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "revision": {
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "confirm": {
        "type": "boolean",
        "const": true
      }
    },
    "required": [
      "revision",
      "confirm"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "open_full_editor",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": true,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "open_full_editor",
      "phase": "session",
      "requires": [
        "workspace_get",
        "workspace_edit"
      ]
    }
  }
}
```

### `get_status`

Show allowed tools, grants, profile fingerprint, transport and generation availability.

```json
{
  "name": "get_status",
  "description": "Show allowed tools, grants, profile fingerprint, transport and generation availability.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_status",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_status",
      "phase": "read",
      "requires": [
        "status"
      ]
    }
  }
}
```

### `review_export_all_history`

Review only. No changes or external requests. Export up to 5000 original result PNGs in the reviewed order. Supply total and snapshot from list_history.

```json
{
  "name": "review_export_all_history",
  "description": "Review only. No changes or external requests. Export up to 5000 original result PNGs in the reviewed order. Supply total and snapshot from list_history.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "order": {
        "default": "oldest-first",
        "type": "string",
        "enum": [
          "oldest-first",
          "newest-first"
        ]
      },
      "expected_count": {
        "type": "integer",
        "minimum": 1,
        "maximum": 5000
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "expected_count",
      "expected_snapshot"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_export_all_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_export_all_history",
      "phase": "review",
      "requires": [
        "library_list",
        "history_images"
      ]
    }
  }
}
```

### `execute_export_all_history`

Execute one unchanged review on this connection after local approval. Export up to 5000 original result PNGs in the reviewed order. Supply total and snapshot from list_history.

```json
{
  "name": "execute_export_all_history",
  "description": "Execute one unchanged review on this connection after local approval. Export up to 5000 original result PNGs in the reviewed order. Supply total and snapshot from list_history.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_export_all_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_export_all_history",
      "phase": "execute",
      "requires": [
        "library_list",
        "history_images",
        "history_export",
        "workspace_export"
      ]
    }
  }
}
```

### `list_history`

Page through History in chronological or reverse order. Pass expected_snapshot to reject changes.

```json
{
  "name": "list_history",
  "description": "Page through History in chronological or reverse order. Pass expected_snapshot to reject changes.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 1000000
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "order": {
        "default": "oldest-first",
        "type": "string",
        "enum": [
          "oldest-first",
          "newest-first"
        ]
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_history",
      "phase": "read",
      "requires": [
        "library_list"
      ]
    }
  }
}
```

### `get_history`

Read History settings and declared assets. Final and saved prompts require include_prompts=true.

```json
{
  "name": "get_history",
  "description": "Read History settings and declared assets. Final and saved prompts require include_prompts=true.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$"
      },
      "include_prompts": {
        "default": false,
        "type": "boolean"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_history",
      "phase": "read",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `get_history_image`

Inspect an original History PNG by role and zero-based index. Returns dimensions, size, MIME type and SHA256 only.

```json
{
  "name": "get_history_image",
  "description": "Inspect an original History PNG by role and zero-based index. Returns dimensions, size, MIME type and SHA256 only.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$"
      },
      "role": {
        "default": "result",
        "type": "string",
        "enum": [
          "result",
          "source",
          "request-source",
          "mask",
          "generation-mask",
          "manual-mask",
          "apply-mask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 63
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_history_image",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_history_image",
      "phase": "read",
      "requires": [
        "history_images"
      ]
    }
  }
}
```

### `review_export_history`

Review only. No changes or external requests. Export one role and index for 1–50 distinct History IDs into this operator’s workspace, preserving original PNG metadata.

```json
{
  "name": "review_export_history",
  "description": "Review only. No changes or external requests. Export one role and index for 1–50 distinct History IDs into this operator’s workspace, preserving original PNG metadata.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "minItems": 1,
        "maxItems": 50,
        "type": "array",
        "items": {
          "type": "string",
          "pattern": "^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$"
        }
      },
      "role": {
        "default": "result",
        "type": "string",
        "enum": [
          "result",
          "source",
          "request-source",
          "mask",
          "generation-mask",
          "manual-mask",
          "apply-mask",
          "reference",
          "variant"
        ]
      },
      "index": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 63
      }
    },
    "required": [
      "ids"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_export_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_export_history",
      "phase": "review",
      "requires": [
        "history_images"
      ]
    }
  }
}
```

### `execute_export_history`

Execute one unchanged review on this connection after local approval. Export one role and index for 1–50 distinct History IDs into this operator’s workspace, preserving original PNG metadata.

```json
{
  "name": "execute_export_history",
  "description": "Execute one unchanged review on this connection after local approval. Export one role and index for 1–50 distinct History IDs into this operator’s workspace, preserving original PNG metadata.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_export_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_export_history",
      "phase": "execute",
      "requires": [
        "history_images",
        "history_export",
        "workspace_export"
      ]
    }
  }
}
```

### `review_export_history_pair`

Review only. No changes or external requests. Save a single Inpaint result, its background, masks and prompts as a workspace ZIP.

```json
{
  "name": "review_export_history_pair",
  "description": "Review only. No changes or external requests. Save a single Inpaint result, its background, masks and prompts as a workspace ZIP.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_export_history_pair",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_export_history_pair",
      "phase": "review",
      "requires": [
        "library_get",
        "background_pairs"
      ]
    }
  }
}
```

### `execute_export_history_pair`

Execute one unchanged review on this connection after local approval. Save a single Inpaint result, its background, masks and prompts as a workspace ZIP.

```json
{
  "name": "execute_export_history_pair",
  "description": "Execute one unchanged review on this connection after local approval. Save a single Inpaint result, its background, masks and prompts as a workspace ZIP.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_export_history_pair",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_export_history_pair",
      "phase": "execute",
      "requires": [
        "library_get",
        "background_pairs",
        "workspace_export"
      ]
    }
  }
}
```

### `review_select_history_variant`

Review only. No changes or external requests. Select an existing zero-based variant as a new local History record. Preserve the original at zero cost.

```json
{
  "name": "review_select_history_variant",
  "description": "Review only. No changes or external requests. Select an existing zero-based variant as a new local History record. Preserve the original at zero cost.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$"
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "maximum": 63
      }
    },
    "required": [
      "id",
      "index"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_select_history_variant",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_select_history_variant",
      "phase": "review",
      "requires": [
        "library_get",
        "history_images"
      ]
    }
  }
}
```

### `execute_select_history_variant`

Execute one unchanged review on this connection after local approval. Select an existing zero-based variant as a new local History record. Preserve the original at zero cost.

```json
{
  "name": "execute_select_history_variant",
  "description": "Execute one unchanged review on this connection after local approval. Select an existing zero-based variant as a new local History record. Preserve the original at zero cost.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_select_history_variant",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_select_history_variant",
      "phase": "execute",
      "requires": [
        "library_get",
        "history_images",
        "image_variant"
      ]
    }
  }
}
```

### `review_delete_history`

Review only. No changes or external requests. Permanently delete the reviewed records and their owned attachments. Records with provider receipts require the app.

```json
{
  "name": "review_delete_history",
  "description": "Review only. No changes or external requests. Permanently delete the reviewed records and their owned attachments. Records with provider receipts require the app.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "ids": {
        "minItems": 1,
        "maxItems": 50,
        "type": "array",
        "items": {
          "type": "string",
          "pattern": "^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$"
        }
      }
    },
    "required": [
      "ids"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_delete_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_delete_history",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_delete_history`

Execute one unchanged review on this connection after local approval. Permanently delete the reviewed records and their owned attachments. Records with provider receipts require the app.

```json
{
  "name": "execute_delete_history",
  "description": "Execute one unchanged review on this connection after local approval. Permanently delete the reviewed records and their owned attachments. Records with provider receipts require the app.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "execute_delete_history",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_delete_history",
      "phase": "execute",
      "requires": [
        "library_get",
        "history_delete"
      ]
    }
  }
}
```

### `list_backgrounds`

Page saved backgrounds and their named spots with a full inventory snapshot.

```json
{
  "name": "list_backgrounds",
  "description": "Page saved backgrounds and their named spots with a full inventory snapshot.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 1000000
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_backgrounds",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_backgrounds",
      "phase": "read",
      "requires": [
        "background_list"
      ]
    }
  }
}
```

### `get_background`

Verify a background PNG and inspect its masks and metadata revision.

```json
{
  "name": "get_background",
  "description": "Verify a background PNG and inspect its masks and metadata revision.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^bg_[a-f0-9]{12}$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_background",
      "phase": "read",
      "requires": [
        "background_list",
        "background_read"
      ]
    }
  }
}
```

### `review_save_background`

Review only. No changes or external requests. Save a workspace PNG to the shared library without replacing duplicate pixels or changing the active source.

```json
{
  "name": "review_save_background",
  "description": "Review only. No changes or external requests. Save a workspace PNG to the shared library without replacing duplicate pixels or changing the active source.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 80,
        "pattern": "^[^\\\\/:*\\u0000-\\u001f\\u007f]+$"
      },
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      }
    },
    "required": [
      "name",
      "asset"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_save_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_save_background",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "background_list",
        "background_read"
      ]
    }
  }
}
```

### `execute_save_background`

Execute one unchanged review on this connection after local approval. Save a workspace PNG to the shared library without replacing duplicate pixels or changing the active source.

```json
{
  "name": "execute_save_background",
  "description": "Execute one unchanged review on this connection after local approval. Save a workspace PNG to the shared library without replacing duplicate pixels or changing the active source.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_save_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_save_background",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "background_list",
        "background_read",
        "background_save"
      ]
    }
  }
}
```

### `review_rename_background`

Review only. No changes or external requests. Review the current background and rename it.

```json
{
  "name": "review_rename_background",
  "description": "Review only. No changes or external requests. Review the current background and rename it.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^bg_[a-f0-9]{12}$"
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 80,
        "pattern": "^[^\\\\/:*\\u0000-\\u001f\\u007f]+$"
      }
    },
    "required": [
      "id",
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_rename_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_rename_background",
      "phase": "review",
      "requires": [
        "background_list",
        "background_read"
      ]
    }
  }
}
```

### `execute_rename_background`

Execute one unchanged review on this connection after local approval. Review the current background and rename it.

```json
{
  "name": "execute_rename_background",
  "description": "Execute one unchanged review on this connection after local approval. Review the current background and rename it.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_rename_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_rename_background",
      "phase": "execute",
      "requires": [
        "background_list",
        "background_read",
        "background_rename"
      ]
    }
  }
}
```

### `review_add_background_mask`

Review only. No changes or external requests. Register a matching nonempty PNG as a named spot on the specified background.

```json
{
  "name": "review_add_background_mask",
  "description": "Review only. No changes or external requests. Register a matching nonempty PNG as a named spot on the specified background.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^bg_[a-f0-9]{12}$"
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 80,
        "pattern": "^[^\\\\/:*\\u0000-\\u001f\\u007f]+$"
      },
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      }
    },
    "required": [
      "id",
      "name",
      "asset"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_add_background_mask",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_add_background_mask",
      "phase": "review",
      "requires": [
        "background_list",
        "background_read",
        "list_workspace_images",
        "workspace_read"
      ]
    }
  }
}
```

### `execute_add_background_mask`

Execute one unchanged review on this connection after local approval. Register a matching nonempty PNG as a named spot on the specified background.

```json
{
  "name": "execute_add_background_mask",
  "description": "Execute one unchanged review on this connection after local approval. Register a matching nonempty PNG as a named spot on the specified background.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_add_background_mask",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_add_background_mask",
      "phase": "execute",
      "requires": [
        "background_list",
        "background_read",
        "list_workspace_images",
        "workspace_read",
        "background_spot_save"
      ]
    }
  }
}
```

### `review_remove_background_mask`

Review only. No changes or external requests. Permanently remove only the selected spot.

```json
{
  "name": "review_remove_background_mask",
  "description": "Review only. No changes or external requests. Permanently remove only the selected spot.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^bg_[a-f0-9]{12}$"
      },
      "mask_id": {
        "type": "string",
        "pattern": "^spot_[a-f0-9]{12}$"
      }
    },
    "required": [
      "id",
      "mask_id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_remove_background_mask",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_remove_background_mask",
      "phase": "review",
      "requires": [
        "background_list",
        "background_read"
      ]
    }
  }
}
```

### `execute_remove_background_mask`

Execute one unchanged review on this connection after local approval. Permanently remove only the selected spot.

```json
{
  "name": "execute_remove_background_mask",
  "description": "Execute one unchanged review on this connection after local approval. Permanently remove only the selected spot.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "execute_remove_background_mask",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_remove_background_mask",
      "phase": "execute",
      "requires": [
        "background_list",
        "background_read",
        "background_delete"
      ]
    }
  }
}
```

### `review_export_background`

Review only. No changes or external requests. Export the checked background or spot as a new PNG in the current operator’s workspace.

```json
{
  "name": "review_export_background",
  "description": "Review only. No changes or external requests. Export the checked background or spot as a new PNG in the current operator’s workspace.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^bg_[a-f0-9]{12}$"
      },
      "mask_id": {
        "type": "string",
        "pattern": "^spot_[a-f0-9]{12}$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_export_background",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_export_background",
      "phase": "review",
      "requires": [
        "background_list",
        "background_read"
      ]
    }
  }
}
```

### `execute_export_background`

Execute one unchanged review on this connection after local approval. Export the checked background or spot as a new PNG in the current operator’s workspace.

```json
{
  "name": "execute_export_background",
  "description": "Execute one unchanged review on this connection after local approval. Export the checked background or spot as a new PNG in the current operator’s workspace.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_export_background",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_export_background",
      "phase": "execute",
      "requires": [
        "background_list",
        "background_read",
        "workspace_export"
      ]
    }
  }
}
```

### `review_delete_background`

Review only. No changes or external requests. Delete one reviewed background and its known spots. Extra files prevent deletion.

```json
{
  "name": "review_delete_background",
  "description": "Review only. No changes or external requests. Delete one reviewed background and its known spots. Extra files prevent deletion.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^bg_[a-f0-9]{12}$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_delete_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_delete_background",
      "phase": "review",
      "requires": [
        "background_list",
        "background_read"
      ]
    }
  }
}
```

### `execute_delete_background`

Execute one unchanged review on this connection after local approval. Delete one reviewed background and its known spots. Extra files prevent deletion.

```json
{
  "name": "execute_delete_background",
  "description": "Execute one unchanged review on this connection after local approval. Delete one reviewed background and its known spots. Extra files prevent deletion.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "execute_delete_background",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_delete_background",
      "phase": "execute",
      "requires": [
        "background_list",
        "background_read",
        "background_delete"
      ]
    }
  }
}
```

### `studio_list_workspace_images`

Page this operator’s images and exported pair ZIPs by asset name and size.

```json
{
  "name": "studio_list_workspace_images",
  "description": "Page this operator’s images and exported pair ZIPs by asset name and size.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 1000000
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "studio_list_workspace_images",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_workspace_images",
      "phase": "read",
      "requires": [
        "list_workspace_images"
      ]
    }
  }
}
```

### `inspect_image_metadata`

Inspect local PNG, WebP, JPEG or JSON by workspace name. Omit prompt text unless explicitly requested.

```json
{
  "name": "inspect_image_metadata",
  "description": "Inspect local PNG, WebP, JPEG or JSON by workspace name. Omit prompt text unless explicitly requested.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "anyOf": [
          {
            "type": "string",
            "maxLength": 101,
            "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
          },
          {
            "type": "string",
            "pattern": "^[A-Za-z0-9_-]{1,96}\\.json$"
          }
        ]
      },
      "include_prompts": {
        "default": false,
        "type": "boolean"
      }
    },
    "required": [
      "asset"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "inspect_image_metadata",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "inspect_image_metadata",
      "phase": "read",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "image_metadata",
        "import_parse"
      ]
    }
  }
}
```

### `detect_pixel_grid`

Estimate the pixel grid of a workspace PNG locally.

```json
{
  "name": "detect_pixel_grid",
  "description": "Estimate the pixel grid of a workspace PNG locally.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      }
    },
    "required": [
      "asset"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "detect_pixel_grid",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "detect_pixel_grid",
      "phase": "read",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "pixel_detect"
      ]
    }
  }
}
```

### `list_wildcards`

Search wildcard keys and names with stable pages and sequential positions.

```json
{
  "name": "list_wildcards",
  "description": "Search wildcard keys and names with stable pages and sequential positions.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "default": "",
        "type": "string",
        "maxLength": 300
      },
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_wildcards",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_wildcards",
      "phase": "read",
      "requires": [
        "library_list"
      ]
    }
  }
}
```

### `get_wildcard`

Read an ordered page of wildcard entries without moving the cursor.

```json
{
  "name": "get_wildcard",
  "description": "Read an ordered page of wildcard entries without moving the cursor.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_wildcard",
      "phase": "read",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `preview_wildcards`

Resolve random blocks and wildcard references locally without advancing sequential choices.

```json
{
  "name": "preview_wildcards",
  "description": "Resolve random blocks and wildcard references locally without advancing sequential choices.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": {
        "type": "string",
        "pattern": "^[^\\x00]*$"
      }
    },
    "required": [
      "text"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_wildcards",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_wildcards",
      "phase": "read",
      "requires": [
        "wildcard_preview"
      ]
    }
  }
}
```

### `review_create_wildcard`

Review only. No changes or external requests. Create a normalized wildcard. Defaults to sequential selection.

```json
{
  "name": "review_create_wildcard",
  "description": "Review only. No changes or external requests. Create a normalized wildcard. Defaults to sequential selection.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "key": {
        "type": "string",
        "pattern": "^[a-z0-9][a-z0-9_-]{0,63}$"
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      },
      "entries": {
        "minItems": 1,
        "maxItems": 100000,
        "type": "array",
        "items": {
          "type": "string",
          "maxLength": 65536,
          "pattern": "^[^\\r\\n\\x00]+$"
        }
      },
      "selection_mode": {
        "default": "sequential",
        "type": "string",
        "enum": [
          "sequential",
          "random"
        ]
      }
    },
    "required": [
      "key",
      "entries"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_create_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_create_wildcard",
      "phase": "review",
      "requires": [
        "library_list"
      ]
    }
  }
}
```

### `execute_create_wildcard`

Execute one unchanged review on this connection after local approval. Create a normalized wildcard. Defaults to sequential selection.

```json
{
  "name": "execute_create_wildcard",
  "description": "Execute one unchanged review on this connection after local approval. Create a normalized wildcard. Defaults to sequential selection.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_create_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_create_wildcard",
      "phase": "execute",
      "requires": [
        "library_list",
        "library_create"
      ]
    }
  }
}
```

### `review_update_wildcard`

Review only. No changes or external requests. Edit the name, entries or selection mode without changing the reference key.

```json
{
  "name": "review_update_wildcard",
  "description": "Review only. No changes or external requests. Edit the name, entries or selection mode without changing the reference key.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      },
      "entries": {
        "minItems": 1,
        "maxItems": 100000,
        "type": "array",
        "items": {
          "type": "string",
          "maxLength": 65536,
          "pattern": "^[^\\r\\n\\x00]+$"
        }
      },
      "selection_mode": {
        "type": "string",
        "enum": [
          "sequential",
          "random"
        ]
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_update_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_update_wildcard",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_update_wildcard`

Execute one unchanged review on this connection after local approval. Edit the name, entries or selection mode without changing the reference key.

```json
{
  "name": "execute_update_wildcard",
  "description": "Execute one unchanged review on this connection after local approval. Edit the name, entries or selection mode without changing the reference key.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_update_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_update_wildcard",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_update"
      ]
    }
  }
}
```

### `review_reset_wildcard_sequence`

Review only. No changes or external requests. Reset a sequential wildcard to its first choice.

```json
{
  "name": "review_reset_wildcard_sequence",
  "description": "Review only. No changes or external requests. Reset a sequential wildcard to its first choice.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_reset_wildcard_sequence",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_reset_wildcard_sequence",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_reset_wildcard_sequence`

Execute one unchanged review on this connection after local approval. Reset a sequential wildcard to its first choice.

```json
{
  "name": "execute_reset_wildcard_sequence",
  "description": "Execute one unchanged review on this connection after local approval. Reset a sequential wildcard to its first choice.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_reset_wildcard_sequence",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_reset_wildcard_sequence",
      "phase": "execute",
      "requires": [
        "library_get",
        "wildcard_reset"
      ]
    }
  }
}
```

### `review_delete_wildcard`

Review only. No changes or external requests. Remove a single wildcard definition. Keep prompt references and past records.

```json
{
  "name": "review_delete_wildcard",
  "description": "Review only. No changes or external requests. Remove a single wildcard definition. Keep prompt references and past records.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_delete_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_delete_wildcard",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_delete_wildcard`

Execute one unchanged review on this connection after local approval. Remove a single wildcard definition. Keep prompt references and past records.

```json
{
  "name": "execute_delete_wildcard",
  "description": "Execute one unchanged review on this connection after local approval. Remove a single wildcard definition. Keep prompt references and past records.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "execute_delete_wildcard",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_delete_wildcard",
      "phase": "execute",
      "requires": [
        "library_get",
        "library_delete"
      ]
    }
  }
}
```

### `list_camera_works`

Page through saved camera work names and timestamps.

```json
{
  "name": "list_camera_works",
  "description": "Page through saved camera work names and timestamps.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_camera_works",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_camera_works",
      "phase": "read",
      "requires": [
        "camera_get"
      ]
    }
  }
}
```

### `get_camera_work`

Return a saved camera and its active prompt cards without changing the editor.

```json
{
  "name": "get_camera_work",
  "description": "Return a saved camera and its active prompt cards without changing the editor.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_camera_work",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_camera_work",
      "phase": "read",
      "requires": [
        "camera_get"
      ]
    }
  }
}
```

### `preview_camera`

Inspect camera tags, conflicts and exclusions on a saved preset. Keep wildcard text literal.

```json
{
  "name": "preview_camera",
  "description": "Inspect camera tags, conflicts and exclusions on a saved preset. Keep wildcard text literal.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "preset_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "camera": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "yaw": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "elevation": {
            "type": "number",
            "minimum": -90,
            "maximum": 90
          },
          "shot": {
            "type": "string",
            "enum": [
              "close-up",
              "upper body",
              "cowboy shot",
              "full body",
              "wide shot"
            ]
          },
          "height": {
            "type": "string",
            "enum": [
              "none",
              "eye-level",
              "waist-level view",
              "ground-level view"
            ]
          },
          "pan": {
            "type": "number",
            "minimum": -100,
            "maximum": 100
          },
          "tilt": {
            "type": "number",
            "minimum": -90,
            "maximum": 90
          },
          "roll": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "excludeBaseTags": {
            "type": "boolean"
          },
          "weights": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "direction": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "elevation": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "height": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "pan": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "tilt": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "roll": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              }
            },
            "additionalProperties": false
          },
          "overrides": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "string",
                "maxLength": 300
              },
              "direction": {
                "type": "string",
                "maxLength": 300
              },
              "elevation": {
                "type": "string",
                "maxLength": 300
              },
              "height": {
                "type": "string",
                "maxLength": 300
              },
              "pan": {
                "type": "string",
                "maxLength": 300
              },
              "tilt": {
                "type": "string",
                "maxLength": 300
              },
              "roll": {
                "type": "string",
                "maxLength": 300
              }
            },
            "additionalProperties": false
          }
        },
        "additionalProperties": false
      },
      "params": {
        "type": "object",
        "properties": {
          "raw": {
            "type": "boolean"
          },
          "model": {
            "type": "string",
            "enum": [
              "nai-diffusion-5-full",
              "nai-diffusion-5-curated"
            ]
          },
          "width": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "height": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "steps": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100
          },
          "scale": {
            "type": "number",
            "minimum": 0,
            "maximum": 100
          },
          "cfg_rescale": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          },
          "sampler": {
            "type": "string",
            "enum": [
              "k_euler_ancestral",
              "k_euler",
              "k_dpmpp_2s_ancestral",
              "k_dpmpp_2m_sde",
              "k_dpmpp_2m",
              "k_dpmpp_sde"
            ]
          },
          "seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "extra_noise_seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "noise_schedule": {
            "type": "string",
            "const": "karras"
          },
          "ucPreset": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "qualityPreset": {
            "type": "string",
            "enum": [
              "standard",
              "light",
              "none"
            ]
          },
          "transparentBackground": {
            "type": "boolean"
          },
          "dataset": {
            "type": "string",
            "enum": [
              "anime",
              "furry"
            ]
          },
          "n_samples": {
            "type": "number",
            "const": 1
          }
        },
        "additionalProperties": false
      }
    },
    "required": [
      "preset_id",
      "camera"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_camera",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_camera",
      "phase": "read",
      "requires": [
        "library_get",
        "camera_get"
      ]
    }
  }
}
```

### `review_save_camera_work`

Review only. No changes or external requests. Save a separate camera work from a saved prompt and explicit V5 settings.

```json
{
  "name": "review_save_camera_work",
  "description": "Review only. No changes or external requests. Save a separate camera work from a saved prompt and explicit V5 settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "pattern": "^[^\\x00-\\x1f\\x7f]+$"
      },
      "preset_id": {
        "type": "string",
        "maxLength": 180,
        "pattern": "^[a-zA-Z0-9_-]+$"
      },
      "camera": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "yaw": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "elevation": {
            "type": "number",
            "minimum": -90,
            "maximum": 90
          },
          "shot": {
            "type": "string",
            "enum": [
              "close-up",
              "upper body",
              "cowboy shot",
              "full body",
              "wide shot"
            ]
          },
          "height": {
            "type": "string",
            "enum": [
              "none",
              "eye-level",
              "waist-level view",
              "ground-level view"
            ]
          },
          "pan": {
            "type": "number",
            "minimum": -100,
            "maximum": 100
          },
          "tilt": {
            "type": "number",
            "minimum": -90,
            "maximum": 90
          },
          "roll": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "excludeBaseTags": {
            "type": "boolean"
          },
          "weights": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "direction": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "elevation": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "height": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "pan": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "tilt": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              },
              "roll": {
                "type": "number",
                "minimum": -10,
                "maximum": 10
              }
            },
            "additionalProperties": false
          },
          "overrides": {
            "type": "object",
            "properties": {
              "shot": {
                "type": "string",
                "maxLength": 300
              },
              "direction": {
                "type": "string",
                "maxLength": 300
              },
              "elevation": {
                "type": "string",
                "maxLength": 300
              },
              "height": {
                "type": "string",
                "maxLength": 300
              },
              "pan": {
                "type": "string",
                "maxLength": 300
              },
              "tilt": {
                "type": "string",
                "maxLength": 300
              },
              "roll": {
                "type": "string",
                "maxLength": 300
              }
            },
            "additionalProperties": false
          }
        },
        "additionalProperties": false
      },
      "params": {
        "type": "object",
        "properties": {
          "raw": {
            "type": "boolean"
          },
          "model": {
            "type": "string",
            "enum": [
              "nai-diffusion-5-full",
              "nai-diffusion-5-curated"
            ]
          },
          "width": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "height": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "steps": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100
          },
          "scale": {
            "type": "number",
            "minimum": 0,
            "maximum": 100
          },
          "cfg_rescale": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          },
          "sampler": {
            "type": "string",
            "enum": [
              "k_euler_ancestral",
              "k_euler",
              "k_dpmpp_2s_ancestral",
              "k_dpmpp_2m_sde",
              "k_dpmpp_2m",
              "k_dpmpp_sde"
            ]
          },
          "seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "extra_noise_seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "noise_schedule": {
            "type": "string",
            "const": "karras"
          },
          "ucPreset": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "qualityPreset": {
            "type": "string",
            "enum": [
              "standard",
              "light",
              "none"
            ]
          },
          "transparentBackground": {
            "type": "boolean"
          },
          "dataset": {
            "type": "string",
            "enum": [
              "anime",
              "furry"
            ]
          },
          "n_samples": {
            "type": "number",
            "const": 1
          }
        },
        "additionalProperties": false
      }
    },
    "required": [
      "name",
      "preset_id",
      "camera"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_save_camera_work",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_save_camera_work",
      "phase": "review",
      "requires": [
        "library_get"
      ]
    }
  }
}
```

### `execute_save_camera_work`

Execute one unchanged review on this connection after local approval. Save a separate camera work from a saved prompt and explicit V5 settings.

```json
{
  "name": "execute_save_camera_work",
  "description": "Execute one unchanged review on this connection after local approval. Save a separate camera work from a saved prompt and explicit V5 settings.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_save_camera_work",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_save_camera_work",
      "phase": "execute",
      "requires": [
        "library_get",
        "camera_save"
      ]
    }
  }
}
```

### `list_models`

List V5 model limits, settings, resolutions and session generation permission.

```json
{
  "name": "list_models",
  "description": "List V5 model limits, settings, resolutions and session generation permission.",
  "inputSchema": {
    "type": "object",
    "properties": {},
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_models",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_models",
      "phase": "read",
      "requires": [
        "editor_options"
      ]
    }
  }
}
```

### `preview_settings`

Compile supplied settings and text locally, without changing the editor or reserving a generation.

```json
{
  "name": "preview_settings",
  "description": "Compile supplied settings and text locally, without changing the editor or reserving a generation.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "params": {
        "type": "object",
        "properties": {
          "raw": {
            "type": "boolean"
          },
          "model": {
            "type": "string",
            "enum": [
              "nai-diffusion-5-full",
              "nai-diffusion-5-curated"
            ]
          },
          "width": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "height": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "steps": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100
          },
          "scale": {
            "type": "number",
            "minimum": 0,
            "maximum": 100
          },
          "cfg_rescale": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          },
          "sampler": {
            "type": "string",
            "enum": [
              "k_euler_ancestral",
              "k_euler",
              "k_dpmpp_2s_ancestral",
              "k_dpmpp_2m_sde",
              "k_dpmpp_2m",
              "k_dpmpp_sde"
            ]
          },
          "seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "extra_noise_seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "noise_schedule": {
            "type": "string",
            "const": "karras"
          },
          "ucPreset": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "qualityPreset": {
            "type": "string",
            "enum": [
              "standard",
              "light",
              "none"
            ]
          },
          "transparentBackground": {
            "type": "boolean"
          },
          "dataset": {
            "type": "string",
            "enum": [
              "anime",
              "furry"
            ]
          },
          "n_samples": {
            "type": "number",
            "const": 1
          }
        },
        "additionalProperties": false
      },
      "base": {
        "default": "",
        "type": "string",
        "pattern": "^[^\\x00]*$"
      },
      "undesired": {
        "default": "",
        "type": "string",
        "pattern": "^[^\\x00]*$"
      }
    },
    "required": [
      "params"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_settings",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_settings",
      "phase": "read",
      "requires": [
        "generation_preview"
      ]
    }
  }
}
```

### `studio_inspect_tags`

Page literal prompt segments with their text snapshot and camera matches.

```json
{
  "name": "studio_inspect_tags",
  "description": "Page literal prompt segments with their text snapshot and camera matches.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": {
        "type": "string",
        "pattern": "^[^\\x00]*$"
      },
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 9007199254740991
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      },
      "expected_snapshot": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      }
    },
    "required": [
      "text"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "studio_inspect_tags",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "inspect_tags",
      "phase": "read",
      "requires": [
        "inspect_tags"
      ]
    }
  }
}
```

### `preview_image_mode`

Check a workspace PNG and optional mask, alignment and V5 cost offline.

```json
{
  "name": "preview_image_mode",
  "description": "Check a workspace PNG and optional mask, alignment and V5 cost offline.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "mask": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "padding": {
        "default": 16,
        "type": "integer",
        "minimum": 0,
        "maximum": 32
      },
      "effort": {
        "default": "high",
        "type": "string",
        "enum": [
          "high",
          "medium"
        ]
      },
      "steps": {
        "default": 23,
        "type": "integer",
        "minimum": 1,
        "maximum": 50
      },
      "strength": {
        "default": 0.7,
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "noise": {
        "default": 0,
        "type": "number",
        "minimum": 0,
        "maximum": 1
      },
      "inpaint_strength": {
        "default": 1,
        "type": "number",
        "minimum": 0,
        "maximum": 1
      }
    },
    "required": [
      "asset"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_image_mode",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_image_mode",
      "phase": "read",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "generation_cost"
      ]
    }
  }
}
```

### `preview_image_tool`

Plan an image tool on a workspace PNG using sample text, without account access or execution.

```json
{
  "name": "preview_image_tool",
  "description": "Plan an image tool on a workspace PNG using sample text, without account access or execution.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "asset": {
        "type": "string",
        "maxLength": 101,
        "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
      },
      "effort": {
        "default": "high",
        "type": "string",
        "enum": [
          "high",
          "medium"
        ]
      },
      "steps": {
        "default": 23,
        "type": "integer",
        "minimum": 1,
        "maximum": 50
      },
      "operation": {
        "oneOf": [
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "upscale"
              }
            },
            "required": [
              "kind"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "enum": [
                  "bg-removal",
                  "lineart",
                  "sketch",
                  "colorize",
                  "emotion",
                  "declutter",
                  "declutter-keep-bubbles"
                ]
              },
              "prompt": {
                "type": "string",
                "maxLength": 1000
              },
              "emotion": {
                "type": "string",
                "enum": [
                  "neutral",
                  "happy",
                  "sad",
                  "angry",
                  "scared",
                  "surprised",
                  "tired",
                  "excited",
                  "nervous",
                  "thinking",
                  "confused",
                  "shy",
                  "disgusted",
                  "smug",
                  "bored",
                  "laughing",
                  "irritated",
                  "aroused",
                  "embarrassed",
                  "worried",
                  "love",
                  "determined",
                  "hurt",
                  "playful"
                ]
              },
              "defry": {
                "type": "integer",
                "minimum": 0,
                "maximum": 5
              }
            },
            "required": [
              "kind"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "enum": [
                  "enhance",
                  "max-enhance"
                ]
              },
              "factor": {
                "anyOf": [
                  {
                    "type": "number",
                    "const": 1
                  },
                  {
                    "type": "number",
                    "const": 1.5
                  },
                  {
                    "type": "number",
                    "const": 2
                  }
                ]
              },
              "magnitude": {
                "type": "integer",
                "minimum": 0,
                "maximum": 4
              },
              "strength": {
                "type": "number",
                "minimum": 0,
                "maximum": 1
              },
              "noise": {
                "type": "number",
                "minimum": 0,
                "maximum": 1
              }
            },
            "required": [
              "kind"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "outpaint"
              },
              "padding": {
                "type": "integer",
                "minimum": 0,
                "maximum": 32
              },
              "extension": {
                "type": "object",
                "properties": {
                  "left": {
                    "default": 0,
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 2048
                  },
                  "right": {
                    "default": 0,
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 2048
                  },
                  "top": {
                    "default": 0,
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 2048
                  },
                  "bottom": {
                    "default": 0,
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 2048
                  }
                },
                "additionalProperties": false
              }
            },
            "required": [
              "kind",
              "extension"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "focused-inpaint"
              },
              "padding": {
                "type": "integer",
                "minimum": 0,
                "maximum": 32
              },
              "selection": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 16384
                  },
                  "y": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 16384
                  },
                  "width": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  },
                  "height": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  }
                },
                "required": [
                  "x",
                  "y",
                  "width",
                  "height"
                ],
                "additionalProperties": false
              },
              "context": {
                "type": "integer",
                "minimum": 0,
                "maximum": 1024
              }
            },
            "required": [
              "kind",
              "selection"
            ],
            "additionalProperties": false
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "const": "composition"
              },
              "padding": {
                "type": "integer",
                "minimum": 0,
                "maximum": 32
              },
              "manual_mask": {
                "type": "string",
                "maxLength": 101,
                "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
              },
              "seam": {
                "type": "integer",
                "minimum": 0,
                "maximum": 32
              },
              "frame": {
                "type": "object",
                "properties": {
                  "width": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  },
                  "height": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 4096
                  }
                },
                "required": [
                  "width",
                  "height"
                ],
                "additionalProperties": false
              },
              "transform": {
                "type": "object",
                "properties": {
                  "x": {
                    "type": "number"
                  },
                  "y": {
                    "type": "number"
                  },
                  "scale": {
                    "type": "number"
                  },
                  "angle": {
                    "type": "number"
                  }
                },
                "required": [
                  "x",
                  "y",
                  "scale",
                  "angle"
                ],
                "additionalProperties": false
              }
            },
            "required": [
              "kind",
              "manual_mask"
            ],
            "additionalProperties": false
          }
        ]
      }
    },
    "required": [
      "asset",
      "operation"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_image_tool",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_image_tool",
      "phase": "read",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "image_plan"
      ]
    }
  }
}
```

### `preview_generation`

Preview a saved prompt with supplied settings or Full defaults, preserving sequences and the live editor.

```json
{
  "name": "preview_generation",
  "description": "Preview a saved prompt with supplied settings or Full defaults, preserving sequences and the live editor.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "pattern": "^[A-Za-z0-9_-]{1,180}$"
      },
      "params": {
        "type": "object",
        "properties": {
          "raw": {
            "type": "boolean"
          },
          "model": {
            "type": "string",
            "enum": [
              "nai-diffusion-5-full",
              "nai-diffusion-5-curated"
            ]
          },
          "width": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "height": {
            "type": "integer",
            "minimum": 64,
            "maximum": 49152,
            "multipleOf": 64
          },
          "steps": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100
          },
          "scale": {
            "type": "number",
            "minimum": 0,
            "maximum": 100
          },
          "cfg_rescale": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          },
          "sampler": {
            "type": "string",
            "enum": [
              "k_euler_ancestral",
              "k_euler",
              "k_dpmpp_2s_ancestral",
              "k_dpmpp_2m_sde",
              "k_dpmpp_2m",
              "k_dpmpp_sde"
            ]
          },
          "seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "extra_noise_seed": {
            "anyOf": [
              {
                "type": "integer",
                "minimum": 0,
                "maximum": 4294967295
              },
              {
                "type": "null"
              }
            ]
          },
          "noise_schedule": {
            "type": "string",
            "const": "karras"
          },
          "ucPreset": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4
          },
          "effort": {
            "type": "string",
            "enum": [
              "high",
              "medium"
            ]
          },
          "qualityPreset": {
            "type": "string",
            "enum": [
              "standard",
              "light",
              "none"
            ]
          },
          "transparentBackground": {
            "type": "boolean"
          },
          "dataset": {
            "type": "string",
            "enum": [
              "anime",
              "furry"
            ]
          },
          "n_samples": {
            "type": "number",
            "const": 1
          }
        },
        "additionalProperties": false
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "preview_generation",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "preview_generation",
      "phase": "read",
      "requires": [
        "library_get",
        "generation_preview"
      ]
    }
  }
}
```

### `list_references`

보관함의 개별 정밀 참조와 구성 목록을 조회합니다.

```json
{
  "name": "list_references",
  "description": "보관함의 개별 정밀 참조와 구성 목록을 조회합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "offset": {
        "default": 0,
        "type": "integer",
        "minimum": 0,
        "maximum": 1000000
      },
      "limit": {
        "default": 50,
        "type": "integer",
        "minimum": 1,
        "maximum": 100
      }
    },
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "list_references",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "list_references",
      "phase": "read",
      "requires": [
        "reference_list"
      ]
    }
  }
}
```

### `get_reference`

저장한 카드 순서, 종류, 활성 상태, 강도와 의상 설정을 조회합니다.

```json
{
  "name": "get_reference",
  "description": "저장한 카드 순서, 종류, 활성 상태, 강도와 의상 설정을 조회합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$"
      }
    },
    "required": [
      "id"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "get_reference",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "get_reference",
      "phase": "read",
      "requires": [
        "reference_list"
      ]
    }
  }
}
```

### `studio_plan_references`

V5 Full의 모드와 Effort별 적용 수, 보류 수와 추가 비용을 오프라인으로 계산합니다.

```json
{
  "name": "studio_plan_references",
  "description": "V5 Full의 모드와 Effort별 적용 수, 보류 수와 추가 비용을 오프라인으로 계산합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$"
      },
      "version": {
        "type": "integer",
        "exclusiveMinimum": 0,
        "maximum": 9007199254740991
      },
      "model": {
        "type": "string",
        "enum": [
          "nai-diffusion-5-full"
        ]
      },
      "effort": {
        "type": "string",
        "enum": [
          "high",
          "medium"
        ]
      },
      "mode": {
        "type": "string",
        "enum": [
          "text-to-image",
          "image-to-image",
          "inpaint"
        ]
      }
    },
    "required": [
      "id",
      "version",
      "model",
      "effort",
      "mode"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "result": {
        "type": "object"
      },
      "snapshot_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "result",
      "snapshot_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "studio_plan_references",
      "version": "1",
      "scope": "actor",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "plan_references",
      "phase": "read",
      "requires": [
        "reference_list",
        "plan_references"
      ]
    }
  }
}
```

### `review_rename_reference`

Review only. No changes or external requests. 버전을 확인하고 보관함의 참조 이름을 변경합니다.

```json
{
  "name": "review_rename_reference",
  "description": "Review only. No changes or external requests. 버전을 확인하고 보관함의 참조 이름을 변경합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$"
      },
      "version": {
        "type": "integer",
        "exclusiveMinimum": 0,
        "maximum": 9007199254740991
      },
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 80,
        "pattern": "^[^\\\\/:*\\u0000-\\u001f\\u007f]+$"
      }
    },
    "required": [
      "id",
      "version",
      "name"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_rename_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_rename_reference",
      "phase": "review",
      "requires": [
        "reference_list"
      ]
    }
  }
}
```

### `execute_rename_reference`

Execute one unchanged review on this connection after local approval. 버전을 확인하고 보관함의 참조 이름을 변경합니다.

```json
{
  "name": "execute_rename_reference",
  "description": "Execute one unchanged review on this connection after local approval. 버전을 확인하고 보관함의 참조 이름을 변경합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_rename_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_rename_reference",
      "phase": "execute",
      "requires": [
        "reference_list",
        "reference_rename"
      ]
    }
  }
}
```

### `review_delete_references`

Review only. No changes or external requests. 버전을 확인한 뒤 선택한 참조와 카드 이미지를 한 번에 삭제합니다.

```json
{
  "name": "review_delete_references",
  "description": "Review only. No changes or external requests. 버전을 확인한 뒤 선택한 참조와 카드 이미지를 한 번에 삭제합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "items": {
        "minItems": 1,
        "maxItems": 50,
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string",
              "format": "uuid",
              "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$"
            },
            "version": {
              "type": "integer",
              "exclusiveMinimum": 0,
              "maximum": 9007199254740991
            }
          },
          "required": [
            "id",
            "version"
          ],
          "additionalProperties": false
        }
      }
    },
    "required": [
      "items"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_delete_references",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_delete_references",
      "phase": "review",
      "requires": [
        "reference_list"
      ]
    }
  }
}
```

### `execute_delete_references`

Execute one unchanged review on this connection after local approval. 버전을 확인한 뒤 선택한 참조와 카드 이미지를 한 번에 삭제합니다.

```json
{
  "name": "execute_delete_references",
  "description": "Execute one unchanged review on this connection after local approval. 버전을 확인한 뒤 선택한 참조와 카드 이미지를 한 번에 삭제합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "delete",
    "chaessi.dev/action": {
      "id": "execute_delete_references",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_delete_references",
      "phase": "execute",
      "requires": [
        "reference_list",
        "reference_delete"
      ]
    }
  }
}
```

### `review_export_reference`

Review only. No changes or external requests. 카드 원본 또는 미리보기를 작업자 폴더의 새 파일로 내보냅니다.

```json
{
  "name": "review_export_reference",
  "description": "Review only. No changes or external requests. 카드 원본 또는 미리보기를 작업자 폴더의 새 파일로 내보냅니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$"
      },
      "version": {
        "type": "integer",
        "exclusiveMinimum": 0,
        "maximum": 9007199254740991
      },
      "index": {
        "type": "integer",
        "minimum": 0,
        "maximum": 63
      },
      "role": {
        "default": "original",
        "type": "string",
        "enum": [
          "original",
          "thumbnail"
        ]
      }
    },
    "required": [
      "id",
      "version",
      "index"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_export_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_export_reference",
      "phase": "review",
      "requires": [
        "reference_list",
        "reference_asset"
      ]
    }
  }
}
```

### `execute_export_reference`

Execute one unchanged review on this connection after local approval. 카드 원본 또는 미리보기를 작업자 폴더의 새 파일로 내보냅니다.

```json
{
  "name": "execute_export_reference",
  "description": "Execute one unchanged review on this connection after local approval. 카드 원본 또는 미리보기를 작업자 폴더의 새 파일로 내보냅니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_export_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_export_reference",
      "phase": "execute",
      "requires": [
        "reference_list",
        "reference_asset",
        "workspace_export"
      ]
    }
  }
}
```

### `review_save_reference`

Review only. No changes or external requests. 작업 폴더 이미지로 개별 정밀 참조 또는 구성을 보관함에 저장합니다.

```json
{
  "name": "review_save_reference",
  "description": "Review only. No changes or external requests. 작업 폴더 이미지로 개별 정밀 참조 또는 구성을 보관함에 저장합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 80,
        "pattern": "^[^\\\\/:*\\u0000-\\u001f\\u007f]+$"
      },
      "scope": {
        "type": "string",
        "enum": [
          "single",
          "set"
        ]
      },
      "cards": {
        "minItems": 1,
        "maxItems": 64,
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "asset": {
              "type": "string",
              "maxLength": 101,
              "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
            },
            "type": {
              "type": "string",
              "enum": [
                "character",
                "style",
                "character&style",
                "outfit"
              ]
            },
            "strength": {
              "type": "number"
            },
            "enabled": {
              "default": true,
              "type": "boolean"
            },
            "fidelity": {
              "default": 1,
              "type": "number",
              "minimum": 0,
              "maximum": 1
            },
            "preferSameOutfit": {
              "type": "boolean"
            }
          },
          "required": [
            "asset",
            "type",
            "strength"
          ],
          "additionalProperties": false
        }
      }
    },
    "required": [
      "name",
      "scope",
      "cards"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_save_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_save_reference",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read"
      ]
    }
  }
}
```

### `execute_save_reference`

Execute one unchanged review on this connection after local approval. 작업 폴더 이미지로 개별 정밀 참조 또는 구성을 보관함에 저장합니다.

```json
{
  "name": "execute_save_reference",
  "description": "Execute one unchanged review on this connection after local approval. 작업 폴더 이미지로 개별 정밀 참조 또는 구성을 보관함에 저장합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_save_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_save_reference",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "reference_save"
      ]
    }
  }
}
```

### `review_replace_reference`

Review only. No changes or external requests. 보관함의 동일한 범위와 버전의 정밀 참조를 교체합니다.

```json
{
  "name": "review_replace_reference",
  "description": "Review only. No changes or external requests. 보관함의 동일한 범위와 버전의 정밀 참조를 교체합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "minLength": 1,
        "maxLength": 80,
        "pattern": "^[^\\\\/:*\\u0000-\\u001f\\u007f]+$"
      },
      "scope": {
        "type": "string",
        "enum": [
          "single",
          "set"
        ]
      },
      "cards": {
        "minItems": 1,
        "maxItems": 64,
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "asset": {
              "type": "string",
              "maxLength": 101,
              "pattern": "^[A-Za-z0-9_-]{1,96}\\.(?:png|webp|jpg|jpeg)$"
            },
            "type": {
              "type": "string",
              "enum": [
                "character",
                "style",
                "character&style",
                "outfit"
              ]
            },
            "strength": {
              "type": "number"
            },
            "enabled": {
              "default": true,
              "type": "boolean"
            },
            "fidelity": {
              "default": 1,
              "type": "number",
              "minimum": 0,
              "maximum": 1
            },
            "preferSameOutfit": {
              "type": "boolean"
            }
          },
          "required": [
            "asset",
            "type",
            "strength"
          ],
          "additionalProperties": false
        }
      },
      "id": {
        "type": "string",
        "format": "uuid",
        "pattern": "^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$"
      },
      "version": {
        "type": "integer",
        "exclusiveMinimum": 0,
        "maximum": 9007199254740991
      }
    },
    "required": [
      "name",
      "scope",
      "cards",
      "id",
      "version"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "review": {
        "type": "object"
      },
      "executable": {
        "type": "boolean"
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "expires": {
        "type": "integer"
      },
      "local_approval_required": {
        "const": true
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "review",
      "executable"
    ],
    "additionalProperties": false,
    "if": {
      "properties": {
        "executable": {
          "const": true
        }
      }
    },
    "then": {
      "required": [
        "request_id",
        "review_sha256",
        "expires",
        "local_approval_required"
      ]
    },
    "else": {
      "not": {
        "anyOf": [
          {
            "required": [
              "request_id"
            ]
          },
          {
            "required": [
              "review_sha256"
            ]
          },
          {
            "required": [
              "expires"
            ]
          },
          {
            "required": [
              "local_approval_required"
            ]
          }
        ]
      }
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "read",
    "chaessi.dev/action": {
      "id": "review_replace_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "none",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "review_replace_reference",
      "phase": "review",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "reference_list"
      ]
    }
  }
}
```

### `execute_replace_reference`

Execute one unchanged review on this connection after local approval. 보관함의 동일한 범위와 버전의 정밀 참조를 교체합니다.

```json
{
  "name": "execute_replace_reference",
  "description": "Execute one unchanged review on this connection after local approval. 보관함의 동일한 범위와 버전의 정밀 참조를 교체합니다.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[0-9a-f]{64}$"
      }
    },
    "required": [
      "request_id",
      "review_sha256"
    ],
    "additionalProperties": false
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "committed": {
        "const": true
      },
      "request_id": {
        "type": "string",
        "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"
      },
      "review_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "result": {
        "type": "object"
      },
      "result_sha256": {
        "type": "string",
        "pattern": "^[a-f0-9]{64}$"
      },
      "images": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "data",
            "mimeType"
          ],
          "properties": {
            "data": {
              "type": "string",
              "minLength": 1
            },
            "mimeType": {
              "type": "string",
              "pattern": "^image/"
            }
          }
        }
      }
    },
    "required": [
      "committed",
      "request_id",
      "review_sha256",
      "result",
      "result_sha256"
    ],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": false,
    "destructiveHint": true,
    "idempotentHint": false,
    "openWorldHint": false
  },
  "_meta": {
    "chaessi.dev/effect": "write",
    "chaessi.dev/action": {
      "id": "execute_replace_reference",
      "version": "1",
      "scope": "shared",
      "models": [
        "*"
      ],
      "conditions": "Authorized studio session; original operation and model constraints apply.",
      "approval": "required",
      "undo": false,
      "external": false,
      "cost": "none",
      "source": "studio/bridge.action.js",
      "errors": [
        "invalid_arguments",
        "permission_denied",
        "unsupported_model",
        "approval_required",
        "invalid_result",
        "operation_failed",
        "invalid_request",
        "already_consumed",
        "review_changed",
        "expired",
        "too_many_reviews"
      ],
      "legacy": "execute_replace_reference",
      "phase": "execute",
      "requires": [
        "list_workspace_images",
        "workspace_read",
        "reference_list",
        "reference_replace"
      ]
    }
  }
}
```
