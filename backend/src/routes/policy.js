const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const axios = require('axios');

const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// POST /policy/create
router.post('/create', auth, async (req, res) => {
  const userId = req.user.id;
  try {
    // Get user details
    const userRes = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
    const user = userRes.rows[0];

    // Get AI risk score
    const aiRes = await axios.post(`${AI_URL}/risk/score`, {
      pincode: user.pincode,
      city: user.city,
      work_type: user.work_type,
      avg_daily_hours: parseFloat(user.avg_daily_hours),
      weekly_income_range: user.weekly_income_range,
    });
    const { risk_score, weekly_premium, coverage_amount, risk_factors } = aiRes.data;

    // Save risk score
    const rsRes = await db.query(
      `INSERT INTO risk_scores (user_id, pincode, risk_score, risk_factors) VALUES ($1,$2,$3,$4) RETURNING id`,
      [userId, user.pincode, risk_score, JSON.stringify(risk_factors)]
    );

    // Create policy (current week)
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const polRes = await db.query(
      `INSERT INTO policies (user_id, risk_score_id, week_start, week_end, weekly_premium, coverage_amount, coverage_hours)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [userId, rsRes.rows[0].id, weekStart.toISOString().split('T')[0], weekEnd.toISOString().split('T')[0],
       weekly_premium, coverage_amount, 48]
    );

    res.status(201).json({
      policy: polRes.rows[0],
      risk_score,
      risk_factors,
      weekly_premium,
      coverage_amount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /policy/user
router.get('/user', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT p.*, rs.risk_score, rs.risk_factors FROM policies p
       LEFT JOIN risk_scores rs ON p.risk_score_id = rs.id
       WHERE p.user_id = $1 ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /policy/pay/:id
router.post('/pay/:id', auth, async (req, res) => {
  try {
    const txnId = 'TXN_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9).toUpperCase();
    await db.query(`UPDATE policies SET is_paid = true, payment_id = $1 WHERE id = $2 AND user_id = $3`,
      [txnId, req.params.id, req.user.id]);
    res.json({ success: true, transaction_id: txnId, message: 'Policy activated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
