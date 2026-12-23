const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadDir = path.resolve(__dirname, '..', process.env.UPLOAD_DIR || './uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' })[file.mimetype];
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const error = new Error('Choose a JPG, PNG, or WebP image (maximum 5 MB).');
      error.status = 400;
      return cb(error);
    }
    return cb(null, true);
  },
});

function removeUploadedFile(filename) {
  if (!filename) return;
  const filePath = path.join(uploadDir, path.basename(filename));
  fs.promises.unlink(filePath).catch(() => {});
}

function hasValidImageSignature(file) {
  if (!file) return true;
  const descriptor = fs.openSync(file.path, 'r');
  const header = Buffer.alloc(12);
  try { fs.readSync(descriptor, header, 0, header.length, 0); }
  finally { fs.closeSync(descriptor); }
  if (file.mimetype === 'image/png') return header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (file.mimetype === 'image/jpeg') return header[0] === 255 && header[1] === 216 && header[2] === 255;
  if (file.mimetype === 'image/webp') return header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

module.exports = { imageUpload, removeUploadedFile, uploadDir, hasValidImageSignature };
