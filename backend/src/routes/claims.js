const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const { processClaimForEvent } = require('../services/claimProcessor');

// POST /claim/trigger (admin manual trigger)
router.post('/trigger', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const { pincode, event_type, event_value, hours_affected } = req.body;
  const thresholds = { heavy_rain: 50, extreme_heat: 42, high_aqi: 300, flood: 1, curfew: 1 };

  try {
    const evRes = await db.query(
      `INSERT INTO weather_events (pincode, event_type, event_value, threshold_value, event_time, hours_affected)
       VALUES ($1,$2,$3,$4,NOW(),$5) RETURNING *`,
      [pincode, event_type, event_value, thresholds[event_type] || 0, hours_affected || 4]
    );
    await processClaimForEvent(evRes.rows[0]);
    res.json({ success: true, event: evRes.rows[0], message: 'Claims auto-processed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /claim/user
router.get('/user', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.*, p.week_start, p.week_end, pay.transaction_id, pay.paid_at
       FROM claims c
       LEFT JOIN policies p ON c.policy_id = p.id
       LEFT JOIN payments pay ON pay.claim_id = c.id
       WHERE c.user_id = $1 ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
