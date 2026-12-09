const { promises: fs } = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { photoCardImageDirectory } = require('../config/photo-card-storage');

async function storeImage(buffer, extension) {
  await fs.mkdir(photoCardImageDirectory, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;
  const filePath = path.join(photoCardImageDirectory, fileName);
  await fs.writeFile(filePath, buffer, { flag: 'wx', mode: 0o644 });

  return {
    fileName,
    filePath,
    imageUrl: `/api/uploads/${fileName}`,
  };
}

async function removeImage(filePath) {
  await fs.unlink(filePath);
}

module.exports = {
  photoCardImageDirectory,
  storeImage,
  removeImage,
};
