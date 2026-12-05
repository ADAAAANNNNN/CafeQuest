const express = require('express');
const db = require('../config/db');
const { galleryUpload, updatesUpload } = require('../middleware/upload');
const { authenticate, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, allowRoles('seller'));

async function cafeForSeller(userId) {
  const [rows] = await db.query('SELECT c.* FROM cafes c JOIN users u ON u.cafe_id=c.id WHERE u.id=? AND u.role="seller" AND u.is_active=TRUE', [userId]);
  return rows[0] || null;
}

router.get('/me', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café is assigned to this seller.' });

    try {
      const [images] = await db.query('SELECT * FROM cafe_images WHERE cafe_id = ?', [cafe.id]);
      cafe.gallery_images = images;
    } catch (e) {
      cafe.gallery_images = [];
    }

    res.json(cafe);
  } catch (err) { next(err); }
});

router.put('/cafe', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });
    const b = req.body;

    const ambienceJson = Array.isArray(b.ambience) ? JSON.stringify(b.ambience) : JSON.stringify([b.ambience || 'Cozy']);

    await db.query(
      `UPDATE cafes SET description=?, address=?, city=?, latitude=?, longitude=?, opening_hours=?, ambience=?,
       wifi_available=?, power_outlets=?, has_restroom=?, price_min=?, price_max=?, phone=?, instagram_url=?, facebook_url=?, is_published=? WHERE id=?`,
      [
        b.description || null,
        b.address || null,
        b.city || null,
        b.latitude || null,
        b.longitude || null,
        b.opening_hours ? JSON.stringify(b.opening_hours) : null,
        ambienceJson,
        b.wifi_available ? 1 : 0,
        b.power_outlets ? 1 : 0,
        b.has_restroom ? 1 : 0,
        b.price_min || null,
        b.price_max || null,
        b.phone || null,
        b.instagram_url || null,
        b.facebook_url || null,
        b.is_published ? 1 : 0,
        cafe.id
      ]
    );
    res.json({ message: 'Café details saved.' });
  } catch (err) { next(err); }
});

router.get('/reviews', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });
    const [rows] = await db.query(
      `SELECT r.*,u.name AS customer_name,rr.reply FROM reviews r
       JOIN users u ON u.id=r.user_id LEFT JOIN review_replies rr ON rr.review_id=r.id
       WHERE r.cafe_id=? ORDER BY r.created_at DESC`, [cafe.id]);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/gallery', galleryUpload.array('images', 10), async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });
    if (!req.files || req.files.length === 0) return res.status(400).json({ message: 'No images uploaded.' });

    // file.path is the full Cloudinary https URL (set in middleware/upload.js)
    const values = req.files.map(file => [cafe.id, file.path]);
    await db.query('INSERT INTO cafe_images (cafe_id, image_url) VALUES ?', [values]);

    res.status(201).json({ message: 'Gallery images uploaded.' });
  } catch (err) { next(err); }
});

// Delete a specific gallery image
router.delete('/gallery/:imageId', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });

    const [result] = await db.query('DELETE FROM cafe_images WHERE id = ? AND cafe_id = ?', [req.params.imageId, cafe.id]);

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Image not found or does not belong to your cafe.' });
    }

    res.json({ message: 'Image deleted successfully.' });
  } catch (err) { next(err); }
});

// ---------- Café updates ----------

// List this seller's posted updates (newest first)
router.get('/updates', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });
    const [rows] = await db.query('SELECT * FROM cafe_updates WHERE cafe_id=? ORDER BY id DESC', [cafe.id]);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/updates', updatesUpload.single('image'), async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });

    const title = req.body.title?.trim();
    const content = req.body.content?.trim();
    if (!title || !content) return res.status(400).json({ message: 'Title and content are required.' });

    const imageUrl = req.file ? req.file.path : null;

    await db.query('INSERT INTO cafe_updates (cafe_id, title, content, image_url) VALUES (?,?,?,?)',
      [cafe.id, title, content, imageUrl]);

    res.status(201).json({ message: 'Update published.' });
  } catch (err) { next(err); }
});

router.put('/updates/:id', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });

    const title = req.body.title?.trim();
    const content = req.body.content?.trim();
    if (!title || !content) return res.status(400).json({ message: 'Title and content are required.' });

    const [result] = await db.query('UPDATE cafe_updates SET title=?, content=? WHERE id=? AND cafe_id=?',
      [title, content, req.params.id, cafe.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Update not found in your café.' });
    res.json({ message: 'Update edited.' });
  } catch (err) { next(err); }
});

router.delete('/updates/:id', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });
    const [result] = await db.query('DELETE FROM cafe_updates WHERE id=? AND cafe_id=?', [req.params.id, cafe.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Update not found in your café.' });
    res.json({ message: 'Update deleted.' });
  } catch (err) { next(err); }
});

router.post('/reviews/:reviewId/reply', async (req, res, next) => {
  try {
    const cafe = await cafeForSeller(req.user.id);
    if (!cafe) return res.status(404).json({ message: 'No café assigned.' });
    const { reply } = req.body;
    if (!reply?.trim()) return res.status(400).json({ message: 'Reply cannot be empty.' });
    const [owned] = await db.query('SELECT id FROM reviews WHERE id=? AND cafe_id=?', [req.params.reviewId, cafe.id]);
    if (!owned.length) return res.status(404).json({ message: 'Review does not belong to your café.' });
    await db.query(
      `INSERT INTO review_replies (review_id,seller_id,reply) VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE seller_id=VALUES(seller_id),reply=VALUES(reply),created_at=CURRENT_TIMESTAMP`,
      [req.params.reviewId, req.user.id, reply.trim()]);
    res.json({ message: 'Reply posted.' });
  } catch (err) { next(err); }
});

module.exports = router;