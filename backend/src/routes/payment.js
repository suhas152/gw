const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /payment/history
router.get('/history', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT pay.*, c.event_type, c.hours_lost FROM payments pay
       JOIN claims c ON pay.claim_id = c.id
       WHERE pay.user_id = $1 ORDER BY pay.paid_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /payment/simulate (Razorpay mock)
router.post('/simulate', auth, async (req, res) => {
  const { amount, purpose } = req.body;
  const txnId = 'RZP_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9).toUpperCase();
  res.json({
    success: true,
    transaction_id: txnId,
    amount,
    purpose,
    payment_method: 'upi',
    razorpay_order_id: 'order_' + Math.random().toString(36).substr(2, 14),
    status: 'captured',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
