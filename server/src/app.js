const express = require('express');
const db = require('../config/db');
const { menuUpload } = require('../middleware/upload');
const { authenticate, allowRoles } = require('../middleware/auth');
const router = express.Router();

// Accepts true / 'true' / 1 / '1' (FormData sends strings, JSON sends real booleans)
const toBool = (v) => v === true || v === 'true' || v === 1 || v === '1';

// Turns "150", "150.50", "₱1,500" into a number. Returns null if it is not a valid non-negative price.
function parsePrice(value) {
  if (value === undefined || value === null || value === '') return null;
  const cleaned = String(value).replace(/[^0-9.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// Seller ownership comes from the authenticated user record, never from request body/query params.
async function assignedCafe(req) {
  const [rows] = await db.query('SELECT cafe_id FROM users WHERE id=? AND role="seller" AND is_active=TRUE', [req.user.id]);
  return rows[0]?.cafe_id || null;
}

router.get('/', authenticate, allowRoles('seller'), async (req, res, next) => {
  try {
    const cafeId = await assignedCafe(req);
    if (!cafeId) return res.status(403).json({ message: 'No café is assigned to this seller account.' });
    const [rows] = await db.query('SELECT * FROM products WHERE cafe_id=? ORDER BY created_at DESC', [cafeId]);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', authenticate, allowRoles('seller'), menuUpload.single('image'), async (req, res, next) => {
  try {
    const cafeId = await assignedCafe(req);
    if (!cafeId) return res.status(403).json({ message: 'No café is assigned to this seller account.' });

    const { name, description, price, category, is_best_seller } = req.body;
    const itemName = name?.trim() || 'Menu Item Photo';
    const itemPrice = parsePrice(price) ?? 0;

    // req.file.path is the full Cloudinary https URL (set in middleware/upload.js)
    const imageUrl = req.file ? req.file.path : null;

    const [result] = await db.query(
      'INSERT INTO products (cafe_id, name, description, price, category, is_best_seller, image_url) VALUES (?,?,?,?,?,?,?)',
      [cafeId, itemName, description || null, itemPrice, category || 'Uncategorized', toBool(is_best_seller) ? 1 : 0, imageUrl]
    );
    res.status(201).json({ message: 'Menu item added.', id: result.insertId });
  } catch (err) { next(err); }
});

router.put('/:id', authenticate, allowRoles('seller'), menuUpload.single('image'), async (req, res, next) => {
  try {
    const cafeId = await assignedCafe(req);
    if (!cafeId) return res.status(403).json({ message: 'No café is assigned to this seller account.' });

    const [existing] = await db.query('SELECT * FROM products WHERE id=? AND cafe_id=?', [req.params.id, cafeId]);
    if (!existing.length) return res.status(404).json({ message: 'Menu item not found in your café.' });
    const old = existing[0];

    const { name, description, price, category, is_best_seller, is_available } = req.body;

    let newPrice = old.price ?? 0;
    if (price !== undefined && price !== '') {
      const parsed = parsePrice(price);
      if (parsed === null) return res.status(400).json({ message: 'Please enter a valid price (numbers only).' });
      newPrice = parsed;
    }

    const newName = name !== undefined ? (String(name).trim() || old.name) : old.name;
    const newDescription = description !== undefined ? (description || null) : (old.description ?? null);
    const newCategory = category !== undefined ? (category || null) : (old.category ?? null);
    const newBestSeller = is_best_seller !== undefined ? (toBool(is_best_seller) ? 1 : 0) : (old.is_best_seller ? 1 : 0);
    const newAvailable = is_available !== undefined ? (toBool(is_available) ? 1 : 0) : (old.is_available === undefined || old.is_available ? 1 : 0);
    const imageUrl = req.file ? req.file.path : old.image_url;

    await db.query(
      `UPDATE products SET name=?,description=?,price=?,category=?,is_best_seller=?,is_available=?,image_url=?
       WHERE id=? AND cafe_id=?`,
      [newName, newDescription, newPrice, newCategory, newBestSeller, newAvailable, imageUrl, req.params.id, cafeId]
    );
    res.json({ message: 'Menu item updated.' });
  } catch (err) { next(err); }
});

router.delete('/:id', authenticate, allowRoles('seller'), async (req, res, next) => {
  try {
    const cafeId = await assignedCafe(req);
    if (!cafeId) return res.status(403).json({ message: 'No café is assigned to this seller account.' });
    const [result] = await db.query('DELETE FROM products WHERE id=? AND cafe_id=?', [req.params.id, cafeId]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Menu item not found in your café.' });
    res.json({ message: 'Menu item deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;