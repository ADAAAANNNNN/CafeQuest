const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 1. Create the folders if they don't exist
const menuDir = path.join(__dirname, '../../uploads/menu');
const galleryDir = path.join(__dirname, '../../uploads/gallery');
const updatesDir = path.join(__dirname, '../../uploads/updates');
fs.mkdirSync(menuDir, { recursive: true });
fs.mkdirSync(galleryDir, { recursive: true });
fs.mkdirSync(updatesDir, { recursive: true });

// 2. Setup storage for Gallery
const galleryStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, galleryDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

// 3. Setup storage for Updates
const updatesStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, updatesDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

// 4. Setup storage for Menu
const menuStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, menuDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.mimetype)) return cb(new Error('Only JPG, PNG, and WEBP images are allowed.'));
  cb(null, true);
};

module.exports = {
  menuUpload: multer({ storage: menuStorage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter }),
  galleryUpload: multer({ storage: galleryStorage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter }),
  updatesUpload: multer({ storage: updatesStorage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter })
};