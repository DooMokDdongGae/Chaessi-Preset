import { updateManual } from '../../src/ui/manual-update.js';
// Preserve online-only captions and examples while applying the shared version update.
import fs from 'node:fs';
export const manualChapters = JSON.parse(fs.readFileSync(new URL('./chapters.json', import.meta.url), 'utf8'));

updateManual(manualChapters);
