const { app } = require('electron');
const path = require('node:path');
if (!path.isAbsolute(process.env.CHAESSI_PRIVATE_TEST_PROFILE || '') ||
    process.env.CHAESSI_PRIVATE_TEST_PROFILE !== process.env.CHAESSI_ELECTRON_TEST_DATA) {
  throw Error('An isolated profile is required.');
}
app.setPath('appData', process.env.APPDATA);
require('./electron-fixture.cjs');
