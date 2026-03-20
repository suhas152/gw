const router = require('express').Router();
const auth = require('../middleware/auth');
const axios = require('axios');
const db = require('../db');

const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// GET /risk/score
router.get('/score', auth, async (req, res) => {
  try {
    const userRes = await db.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const user = userRes.rows[0];
    const aiRes = await axios.post(`${AI_URL}/risk/score`, {
      pincode: user.pincode,
      city: user.city,
      work_type: user.work_type,
      avg_daily_hours: parseFloat(user.avg_daily_hours),
      weekly_income_range: user.weekly_income_range,
    });
    res.json(aiRes.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /risk/predict-next-week
router.get('/predict-next-week', auth, async (req, res) => {
  try {
    const userRes = await db.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const user = userRes.rows[0];
    const aiRes = await axios.post(`${AI_URL}/risk/predict-next-week`, {
      pincode: user.pincode,
      city: user.city,
    });
    res.json(aiRes.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
