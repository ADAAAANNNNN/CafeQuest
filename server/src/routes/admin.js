const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate, allowRoles('admin'));

router.get('/overview', async (_req,res,next) => {
  try {
    const [[{ cafes }]] = await db.query('SELECT COUNT(*) AS cafes FROM cafes');
    const [[{ users }]] = await db.query('SELECT COUNT(*) AS users FROM users WHERE role="customer"');
    const [[{ sellers }]] = await db.query('SELECT COUNT(*) AS sellers FROM users WHERE role="seller"');
    const [[{ reviews }]] = await db.query('SELECT COUNT(*) AS reviews FROM reviews');
    res.json({ cafes,users,sellers,reviews });
  } catch(err) { next(err); }
});

// Admin intentionally enters only the café name at creation time.
router.post('/cafes', async (req,res,next) => {
  try {
    const name = req.body.name?.trim();
    if (!name) return res.status(400).json({ message: 'Café name is required.' });
    const [result] = await db.query('INSERT INTO cafes (name) VALUES (?)',[name]);
    res.status(201).json({ message: 'Café created. Assign a seller so they can complete its details.',id:result.insertId });
  } catch(err) { next(err); }
});

router.get('/cafes', async (_req,res,next) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id,c.name,c.is_published,u.id AS seller_id,u.name AS seller_name,u.email AS seller_email
       FROM cafes c LEFT JOIN users u ON u.cafe_id=c.id AND u.role='seller' ORDER BY c.created_at DESC`);
    res.json(rows);
  } catch(err) { next(err); }
});

router.post('/sellers', async (req,res,next) => {
  try {
    const { name,email,password,cafe_id } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 8 || !cafe_id)
      return res.status(400).json({ message: 'Name, email, password (8+ characters), and café assignment are required.' });
    const [cafe] = await db.query('SELECT id FROM cafes WHERE id=?',[cafe_id]);
    if (!cafe.length) return res.status(404).json({ message: 'Selected café does not exist.' });
    const [assigned] = await db.query('SELECT id FROM users WHERE cafe_id=? AND role="seller"',[cafe_id]);
    if (assigned.length) return res.status(409).json({ message: 'This café already has an assigned seller.' });
    const [existing] = await db.query('SELECT id FROM users WHERE email=?',[email.trim().toLowerCase()]);
    if (existing.length) return res.status(409).json({ message: 'Email is already registered.' });
    const hash = await bcrypt.hash(password,12);
    const [result] = await db.query(
      "INSERT INTO users (name,email,password_hash,role,cafe_id) VALUES (?,?,?,'seller',?)",
      [name.trim(),email.trim().toLowerCase(),hash,cafe_id]);
    res.status(201).json({ message: 'Seller account created and assigned to the café.',id:result.insertId });
  } catch(err) { next(err); }
});

router.get('/users', async (_req,res,next) => {
  try {
    const [rows] = await db.query('SELECT id,name,email,role,cafe_id,is_active,created_at FROM users ORDER BY created_at DESC');
    res.json(rows);
  } catch(err) { next(err); }
});

router.delete('/users/:id', async (req,res,next) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    const [result] = await db.query('DELETE FROM users WHERE id=?',[req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Account not found.' });
    res.json({ message: 'Account deleted.' });
  } catch(err) { next(err); }
});

router.delete('/cafes/:id', async (req,res,next) => {
  try {
    const [result] = await db.query('DELETE FROM cafes WHERE id=?',[req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Café not found.' });
    res.json({ message: 'Café and its related menu, reviews, and updates deleted.' });
  } catch(err) { next(err); }
});

router.get('/reviews', async (_req,res,next) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id,r.rating,r.title,r.comment,r.created_at,c.name AS cafe_name,u.name AS customer_name
       FROM reviews r JOIN cafes c ON c.id=r.cafe_id JOIN users u ON u.id=r.user_id
       ORDER BY r.created_at DESC`);
    res.json(rows);
  } catch(err) { next(err); }
});

router.delete('/reviews/:id', async (req,res,next) => {
  try {
    const [result] = await db.query('DELETE FROM reviews WHERE id=?',[req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Review not found.' });
    res.json({ message: 'Review deleted.' });
  } catch(err) { next(err); }
});

module.exports = router;
