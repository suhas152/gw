const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

// POST /auth/register
router.post('/register', async (req, res) => {
  const { name, phone, email, password, pincode, city, work_type, weekly_income_range, avg_daily_hours } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (name, phone, email, password_hash, pincode, city, work_type, weekly_income_range, avg_daily_hours)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, name, phone, role`,
      [name, phone, email, hash, pincode, city, work_type, weekly_income_range, avg_daily_hours || 8]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET || 'gigshield_secret', { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Phone or email already registered' });
    res.status(500).json({ error: err.message });
  }
});

// POST /auth/login
router.post('/login', async (req, res) => {
  const { phone, password } = req.body;
  try {
    const result = await db.query('SELECT * FROM users WHERE phone = $1', [phone]);
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET || 'gigshield_secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, phone: user.phone, role: user.role, pincode: user.pincode, city: user.city } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
