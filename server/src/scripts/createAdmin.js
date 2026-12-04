require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

(async () => {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)
      throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.');
    const [rows] = await db.query('SELECT id FROM users WHERE email=?', [process.env.ADMIN_EMAIL.toLowerCase()]);
    if (rows.length) {
      console.log('Admin account already exists.');
    } else {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
      await db.query("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')",
        [process.env.ADMIN_NAME || 'CafeQuest Administrator',process.env.ADMIN_EMAIL.toLowerCase(),hash]);
      console.log('Admin account created successfully.');
    }
  } catch (err) {
    console.error('Could not create admin:', err.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();
