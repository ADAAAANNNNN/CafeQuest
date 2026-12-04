require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db'); // This now has the SSL config

async function createAdmin() {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in .env.");
    }

    const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    
    // Using the db pool which now has SSL
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) 
       VALUES (?, ?, ?, 'admin') 
       ON DUPLICATE KEY UPDATE 
       name=VALUES(name), password_hash=VALUES(password_hash), role='admin', is_active=TRUE`,
      [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]
    );
    
    console.log(`Administrator ready: ${ADMIN_EMAIL}`);
    process.exit(0);
  } catch (error) {
    console.error("Could not create admin:", error.message);
    process.exit(1);
  }
}

createAdmin();