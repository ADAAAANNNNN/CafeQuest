const express = require('express');
const db = require('../config/db');
const { menuUpload } = require('../middleware/upload');  // Import your multer setup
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
    
    if (!rating || !comment) {
      return res.status(400).json({ message: "Rating and comment are required." });
    }

    // If a file was uploaded, multer saves it and puts the path in req.file
    const imageUrl = req.file ? `/uploads/menu/${req.file.filename}` : null;

    await db.query(
      "INSERT INTO reviews (cafe_id, user_id, rating, title, comment, status, image_url) VALUES (?, ?, ?, ?, ?, 'published', ?)",
      [req.params.cafeId, req.user.id, rating, title || null, comment, imageUrl]
    );
    
    res.status(201).json({ message: "Review posted." });
  } catch (err) { next(err); }
});

module.exports = router;