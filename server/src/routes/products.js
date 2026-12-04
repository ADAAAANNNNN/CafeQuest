const express = require('express');
const db = require('../config/db');
const { menuUpload } = require('../middleware/upload');
const { authenticate, allowRoles } = require('../middleware/auth');
const router = express.Router();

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

// Just update your POST route to handle this:
router.post('/', authenticate, allowRoles('seller'), menuUpload.single('image'), async (req, res, next) => {
  try {
    const cafeId = await assignedCafe(req);
    const { name, price, category, is_best_seller } = req.body;
    // If they just upload a photo (no name/price), we default it:
    const itemName = name?.trim() || "Menu Item Photo";
    const itemPrice = Number(price) || 0;
    
    const imageUrl = req.file ? `/uploads/menu/${req.file.filename}` : null;
    const [result] = await db.query(
      'INSERT INTO products (cafe_id, name, price, category, is_best_seller, image_url) VALUES (?,?,?,?,?,?)',
      [cafeId, itemName, itemPrice, category || 'Uncategorized', is_best_seller === 'true' ? 1 : 0, imageUrl]
    );
    res.status(201).json({ message: 'Menu item added.', id: result.insertId });
  } catch (err) { next(err); }
});

router.put('/:id', authenticate, allowRoles('seller'), menuUpload.single('image'), async (req, res, next) => {
  try {
    const cafeId = await assignedCafe(req);
    if (!cafeId) return res.status(403).json({ message: 'No café is assigned to this seller account.' });
    const { name, description, price, category, is_best_seller, is_available } = req.body;
    const [existing] = await db.query('SELECT id,image_url FROM products WHERE id=? AND cafe_id=?', [req.params.id, cafeId]);
    if (!existing.length) return res.status(404).json({ message: 'Menu item not found in your café.' });
    const imageUrl = req.file ? `/uploads/menu/${req.file.filename}` : existing[0].image_url;
    await db.query(
      `UPDATE products SET name=?,description=?,price=?,category=?,is_best_seller=?,is_available=?,image_url=?
       WHERE id=? AND cafe_id=?`,
      [name?.trim() || '', description || null, Number(price), category || null,
       is_best_seller === 'true' ? 1 : 0, is_available !== 'false' ? 1 : 0, imageUrl, req.params.id, cafeId]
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
