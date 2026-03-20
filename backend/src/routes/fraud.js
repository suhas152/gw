const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /fraud/logs (admin)
router.get('/logs', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  try {
    const result = await db.query(
      `SELECT fl.*, u.name, u.phone FROM fraud_logs fl JOIN users u ON fl.user_id = u.id ORDER BY fl.created_at DESC LIMIT 50`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
