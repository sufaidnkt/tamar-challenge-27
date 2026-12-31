const multer = require('multer');
const path = require('path');
const fs = require('fs');

function safeName(original) {
  return Date.now() + '-' + path.basename(original).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function makeStorage(subfolder) {
  // On Vercel the filesystem is read-only outside /tmp
  const isVercel = process.env.VERCEL === '1';
  const dest = isVercel
    ? path.join('/tmp', subfolder)
    : path.join(__dirname, '..', 'public', 'uploads', subfolder);
  fs.mkdirSync(dest, { recursive: true });
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => cb(null, safeName(file.originalname)),
  });
}

function imageFilter(req, file, cb) {
  if (/^image\/(jpeg|jpg|png|gif|webp)$/.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed.'), false);
  }
}

// Phone camera photos can easily exceed 2MB — allow up to 15MB
const uploadPhoto = multer({
  storage: makeStorage('photos'),
  fileFilter: imageFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

const uploadLogo = multer({
  storage: makeStorage('logos'),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadReceipt = multer({
  storage: makeStorage('receipts'),
  fileFilter: imageFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

// Memory-based uploader for poster generation — no disk I/O, works on Vercel.
// Accepts up to 15 MB (phone camera photos can be large).
const uploadPosterPhoto = multer({
  storage: multer.memoryStorage(),
  fileFilter: imageFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

module.exports = { uploadPhoto, uploadLogo, uploadReceipt, uploadPosterPhoto };
