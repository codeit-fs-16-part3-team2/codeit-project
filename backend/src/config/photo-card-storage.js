const os = require('node:os');
const path = require('node:path');

const photoCardImageDirectory = path.join(
  os.tmpdir(),
  'codeit-project',
  'photocards',
);

module.exports = { photoCardImageDirectory };
