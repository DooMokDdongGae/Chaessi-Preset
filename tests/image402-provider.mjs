// Runs only as the isolated test server's preload. Fail closed for every URL.
import assert from 'node:assert/strict';
assert.ok(process.send && process.env.CHAESSI_PRIVATE_TEST_PROFILE &&
  process.env.CHAESSI_USER_DATA_DIR === process.env.CHAESSI_PRIVATE_TEST_PROFILE);
globalThis.fetch = async () => {throw new Error('Live network disabled in image tests.');};
await import('./mock-image-tools-provider.mjs');
process.env.NAI_ACCESS_TOKEN = 'synthetic-local-only';
