const express = require('express');
const db = require('../config/db');
const { menuUpload } = require('../middleware/upload');
const { authenticate, allowRoles } = require('../middleware/auth');
const router = express.Router();

// 1. GET: Fetch all reviews for a specific cafe
router.get('/cafe/:cafeId', async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT r.*, u.name AS customer_name, rr.reply
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      LEFT JOIN review_replies rr ON rr.review_id = r.id
      WHERE r.cafe_id = ? AND r.status = 'published'
      ORDER BY r.created_at DESC
    `, [req.params.cafeId]);
    res.json(rows);
  } catch (err) { next(err); }
});

// 2. POST: Submit a review (with optional image)
router.post('/cafe/:cafeId', authenticate, allowRoles('customer'), menuUpload.single('image'), async (req, res, next) => {
  try {
    const { rating, title, comment } = req.body;

    if (!rating || !comment?.trim()) {
      return res.status(400).json({ message: 'Rating and comment are required.' });
    }

    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5.' });
    }

    // req.file.path is the full Cloudinary https URL (set in middleware/upload.js)
    const imageUrl = req.file ? req.file.path : null;

    await db.query(
      "INSERT INTO reviews (cafe_id, user_id, rating, title, comment, status, image_url) VALUES (?, ?, ?, ?, ?, 'published', ?)",
      [req.params.cafeId, req.user.id, ratingNum, title || null, comment.trim(), imageUrl]
    );

    res.status(201).json({ message: 'Review posted.' });
  } catch (err) { next(err); }
});

module.exports = router;