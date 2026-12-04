const express = require('express');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET: Fetch user's favorite cafes
router.get('/favorites/me', authenticate, async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT cafe_id FROM favorites WHERE user_id = ?', [req.user.id]);
    res.json(rows);
  } catch (err) { next(err); }
});
// GET: Fetch full cafe details for user's favorites
router.get('/favorites/list', authenticate, async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, 
      COALESCE(AVG(r.rating), 0) AS average_rating, 
      COUNT(r.id) AS review_count
      FROM favorites f
      JOIN cafes c ON f.cafe_id = c.id
      LEFT JOIN reviews r ON c.id = r.cafe_id
      WHERE f.user_id = ? AND c.is_published = 1
      GROUP BY c.id
      ORDER BY f.id DESC
    `, [req.user.id]);

    // Fetch gallery images for each favorited cafe
    for (let cafe of rows) {
      const [images] = await db.query('SELECT * FROM cafe_images WHERE cafe_id = ?', [cafe.id]);
      cafe.gallery_images = images;
    }

    res.json(rows);
  } catch (err) { next(err); }
});

// GET: All cafes (with filters and gallery images for Home Page)
router.get('/', async (req, res, next) => {
  try {
    const { search, wifi, ambience } = req.query;
    let sql = `
      SELECT c.*, 
      COALESCE(AVG(r.rating), 0) AS average_rating, 
      COUNT(r.id) AS review_count
      FROM cafes c
      LEFT JOIN reviews r ON c.id = r.cafe_id
      WHERE c.is_published = 1
    `;
    const params = [];

    if (search) {
      sql += " AND (c.name LIKE ? OR c.city LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (wifi === 'true') sql += " AND c.wifi_available = 1";
    if (ambience) {
      sql += " AND JSON_CONTAINS(c.ambience, ?)";
      params.push(JSON.stringify(ambience));
    }

    sql += " GROUP BY c.id ORDER BY c.created_at DESC";
    const [rows] = await db.query(sql, params);

    // Fetch gallery images for all cafes so the Home page cards can use them
    for (let cafe of rows) {
      const [images] = await db.query('SELECT * FROM cafe_images WHERE cafe_id = ?', [cafe.id]);
      cafe.gallery_images = images;
    }

    res.json(rows); 
  } catch (err) { next(err); }
});

// GET: Single cafe (Includes Gallery, Updates, and Reviews)
router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, 
      COALESCE(AVG(r.rating), 0) AS average_rating, 
      COUNT(r.id) AS review_count
      FROM cafes c
      LEFT JOIN reviews r ON c.id = r.cafe_id
      WHERE c.id = ? AND c.is_published = 1
      GROUP BY c.id
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ message: "Café not found." });
    
    const cafe = rows[0];

    // Safely fetch gallery images
    try {
      const [images] = await db.query('SELECT * FROM cafe_images WHERE cafe_id = ?', [req.params.id]);
      cafe.gallery_images = images;
    } catch (e) {
      console.log("Warning: could not fetch gallery images.", e.message);
      cafe.gallery_images = [];
    }

    // Safely fetch cafe updates
    try {
      const [updates] = await db.query('SELECT * FROM cafe_updates WHERE cafe_id = ? ORDER BY created_at DESC', [req.params.id]);
      cafe.updates = updates;
    } catch (e) {
      console.log("Warning: could not fetch cafe updates.", e.message);
      cafe.updates = [];
    }

    res.json(cafe); 
  } catch (err) { 
    console.error("500 ERROR ON CAFE FETCH:", err);
    next(err); 
  }
});

// GET: Menu items for a cafe
router.get('/:id/products', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE cafe_id = ? ORDER BY created_at DESC', 
      [req.params.id]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// POST: Toggle Favorite
router.post('/:id/favorite', authenticate, async (req, res, next) => {
  try {
    const [existing] = await db.query('SELECT id FROM favorites WHERE user_id=? AND cafe_id=?', [req.user.id, req.params.id]);
    if (existing.length) {
      await db.query('DELETE FROM favorites WHERE user_id=? AND cafe_id=?', [req.user.id, req.params.id]);
      return res.json({ message: 'Removed from favorites.', favorited: false });
    }
    await db.query('INSERT INTO favorites (user_id, cafe_id) VALUES (?,?)', [req.user.id, req.params.id]);
    res.json({ message: 'Added to favorites.', favorited: true });
  } catch (err) { next(err); }
});

module.exports = router;