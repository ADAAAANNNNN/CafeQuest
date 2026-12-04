const multer = require('multer');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
  api_key: process.env.CLOUDINARY_API_KEY?.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
});

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const cloudinaryStreamStorage = {
  _handleFile(_req, file, cb) {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'cafequest',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          return cb(error);
        }
        cb(null, {
          path: result.secure_url,
          secure_url: result.secure_url,
          filename: result.public_id,
          size: result.bytes,
        });
      }
    );

    file.stream.on('error', (streamErr) => {
      uploadStream.destroy(streamErr);
      cb(streamErr);
    });

    file.stream.pipe(uploadStream);
  },

  _removeFile(_req, file, cb) {
    if (!file.filename) {
      return cb(null);
    }
    cloudinary.uploader.destroy(file.filename, (err) => cb(err || null));
  },
};

const upload = multer({
  storage: cloudinaryStreamStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter(_req, file, cb) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return cb(new Error('Only JPG, JPEG, PNG, and WEBP images are allowed.'));
    }
    cb(null, true);
  },
});

module.exports = {
  menuUpload: upload,
  galleryUpload: upload,
  updatesUpload: upload,
};