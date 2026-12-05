require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const authRoutes = require('./routes/auth');
const cafeRoutes = require('./routes/cafes');
const productRoutes = require('./routes/products');
const reviewRoutes = require('./routes/reviews');
const sellerRoutes = require('./routes/seller');
const adminRoutes = require('./routes/admin');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value at least 32 characters long.');
}

// Warn early if Cloudinary is not configured (uploads would fail otherwise)
['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].forEach((key) => {
  if (!process.env[key]) console.warn(`WARNING: ${key} is not set. Image uploads will fail.`);
});

const app = express();
app.use(cors()); // Temporarily allow all traffic
app.use(express.json({ limit: '2mb' }));

// NOTE: images are stored on Cloudinary, so there is no local /uploads static route anymore.

app.get('/api/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', message: 'CafeQuest API and MySQL are connected.' });
  } catch {
    res.status(503).json({ status: 'error', message: 'API is running, but MySQL is unavailable.' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/cafes', cafeRoutes);
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Image must be 5 MB or smaller.' });
  if (err.code === 'LIMIT_UNEXPECTED_FILE') return res.status(400).json({ message: 'Too many files (max 10) or wrong upload field.' });
  if (err.message?.startsWith('Only JPG')) return res.status(400).json({ message: err.message });
  // Cloudinary errors carry an http_code (e.g. 401 for bad credentials)
  if (err.http_code) return res.status(502).json({ message: 'Image upload failed. Please try again.' });

  const body = { message: 'Something went wrong on the server.' };
  // Set DEBUG_ERRORS=true on Render to see the real error in the browser's Network tab.
  // Remove it once things work so internal errors are not exposed.
  if (process.env.DEBUG_ERRORS === 'true') body.detail = err.sqlMessage || err.message;
  res.status(500).json(body);
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`CafeQuest API running on port ${port}`));