const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
  api_key: process.env.CLOUDINARY_API_KEY?.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
});
cloudinary.uploader.upload(
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  { folder: 'cafequest', allowed_formats: ['jpg', 'png', 'jpeg', 'webp'] }
)
  .then((res) => console.log('Direct upload OK:', res.secure_url))
  .catch((err) => console.error('Direct upload ERR:', err));
// Temporary check to verify what Cloudinary actually loaded at runtime
const activeCfg = cloudinary.config();
console.log('Active Cloudinary config:', {
  cloud_name: activeCfg.cloud_name,
  api_key: activeCfg.api_key,
  secret_len: activeCfg.api_secret?.length,
  secret_edge: activeCfg.api_secret
    ? `${activeCfg.api_secret.slice(0, 2)}...${activeCfg.api_secret.slice(-2)}`
    : null,
});

// Configure Multer to use Cloudinary
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'cafequest', // All images will go into this folder in Cloudinary
    allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// Keep the same export structure so your routes don't break
module.exports = {
  menuUpload: upload,
  galleryUpload: upload,
  updatesUpload: upload,
};