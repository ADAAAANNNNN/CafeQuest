const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');
const router = express.Router();

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role, cafe_id: row.cafe_id };
}

router.post('/register', async (req, res, next) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password || password.length < 8) {
      return res.status(400).json({ message: 'First name, last name, valid email, and password (8+ chars) are required.' });
    }
    const [exists] = await db.query('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (exists.length) return res.status(409).json({ message: 'Email is already registered.' });
    
    const hash = await bcrypt.hash(password, 12);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    
    const [result] = await db.query(
      "INSERT INTO users (first_name, last_name, name, email, password_hash, role) VALUES (?,?,?,?,?,'customer')",
      [firstName.trim(), lastName.trim(), fullName, email.trim().toLowerCase(), hash]
    );
    res.status(201).json({ message: 'Account created.', userId: result.insertId });
  } catch (err) { next(err); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE email = ? AND is_active = TRUE', [(email || '').trim().toLowerCase()]);
    if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash)))
      return res.status(401).json({ message: 'Incorrect email or password.' });
    const user = publicUser(rows[0]);
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
    res.json({ token, user });
  } catch (err) { next(err); }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT id,name,email,role,cafe_id FROM users WHERE id=? AND is_active=TRUE', [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'Account not found.' });
    res.json({ user: publicUser(rows[0]) });
  } catch (err) { next(err); }
});

router.put('/profile', authenticate, allowRoles('customer','seller'), async (req, res, next) => {
  try {
    const { name, email } = req.body;
    if (!name?.trim() || !email?.trim()) return res.status(400).json({ message: 'Name and email are required.' });
    const [duplicate] = await db.query('SELECT id FROM users WHERE email=? AND id<>?', [email.trim().toLowerCase(), req.user.id]);
    if (duplicate.length) return res.status(409).json({ message: 'That email is already in use.' });
    await db.query('UPDATE users SET name=?, email=? WHERE id=?', [name.trim(), email.trim().toLowerCase(), req.user.id]);
    const [rows] = await db.query('SELECT id,name,email,role,cafe_id FROM users WHERE id=?', [req.user.id]);
    res.json({ message: 'Profile updated.', user: publicUser(rows[0]) });
  } catch (err) { next(err); }
});

router.put('/password', authenticate, allowRoles('customer','seller'), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8)
      return res.status(400).json({ message: 'Current password and a new password of at least 8 characters are required.' });
    const [rows] = await db.query('SELECT password_hash FROM users WHERE id=?', [req.user.id]);
    if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password_hash)))
      return res.status(400).json({ message: 'Current password is incorrect.' });
    const hash = await bcrypt.hash(newPassword, 12);
    await db.query('UPDATE users SET password_hash=? WHERE id=?', [hash, req.user.id]);
    res.json({ message: 'Password changed successfully. Please log in again on other devices.' });
  } catch (err) { next(err); }
});

module.exports = router;
