import { updateManual } from '../../src/ui/manual-update.js';
import { readerTransferChapter } from '../../src/ui/manual-reader-transfer.js';
// Preserve online-only captions and examples while applying the shared version update.
import fs from 'node:fs';
export const manualChapters = JSON.parse(fs.readFileSync(new URL('./chapters.json', import.meta.url), 'utf8'));

const transfer = manualChapters.find(c => c.id === 'reader-transfer');
for (const lang of ['ko','en','ja']) transfer[lang] = structuredClone(readerTransferChapter[lang]);
updateManual(manualChapters);
