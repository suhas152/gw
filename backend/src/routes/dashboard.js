const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /dashboard/user
router.get('/user', auth, async (req, res) => {
  const uid = req.user.id;
  try {
    const [userRes, policyRes, claimsRes, paymentsRes] = await Promise.all([
      db.query('SELECT id, name, phone, city, pincode, work_type, weekly_income_range FROM users WHERE id = $1', [uid]),
      db.query(`SELECT * FROM policies WHERE user_id = $1 AND status = 'active' AND week_end >= CURRENT_DATE LIMIT 1`, [uid]),
      db.query(`SELECT c.*, pay.transaction_id FROM claims c LEFT JOIN payments pay ON pay.claim_id = c.id WHERE c.user_id = $1 ORDER BY c.created_at DESC LIMIT 5`, [uid]),
      db.query(`SELECT COALESCE(SUM(amount),0) as total_paid FROM payments WHERE user_id = $1 AND status = 'success'`, [uid]),
    ]);

    const incomeMap = { '2000-3000': 2500, '3000-5000': 4000, '5000+': 6000 };
    const user = userRes.rows[0];
    const weeklyIncome = incomeMap[user?.weekly_income_range] || 3000;

    res.json({
      user: user,
      active_policy: policyRes.rows[0] || null,
      recent_claims: claimsRes.rows,
      total_payouts: parseFloat(paymentsRes.rows[0].total_paid),
      earnings_protected: policyRes.rows[0]?.coverage_amount || 0,
      weekly_income_estimate: weeklyIncome,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /dashboard/admin
router.get('/admin', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  try {
    const [users, policies, claims, fraud, payments, riskZones] = await Promise.all([
      db.query('SELECT COUNT(*) as total, COUNT(CASE WHEN is_active THEN 1 END) as active FROM users WHERE role = $1', ['worker']),
      db.query(`SELECT COUNT(*) as total, COUNT(CASE WHEN status='active' THEN 1 END) as active, COUNT(CASE WHEN status='claimed' THEN 1 END) as claimed FROM policies`),
      db.query(`SELECT COUNT(*) as total, COUNT(CASE WHEN status='paid' THEN 1 END) as paid, COUNT(CASE WHEN status='fraud_flagged' THEN 1 END) as flagged FROM claims`),
      db.query('SELECT COUNT(*) as total FROM fraud_logs'),
      db.query(`SELECT COALESCE(SUM(amount),0) as total_paid FROM payments WHERE status='success'`),
      db.query(`SELECT u.pincode, u.city, AVG(rs.risk_score) as avg_risk, COUNT(u.id) as workers
                FROM users u LEFT JOIN risk_scores rs ON rs.user_id = u.id
                WHERE u.role = 'worker' GROUP BY u.pincode, u.city ORDER BY avg_risk DESC LIMIT 10`),
    ]);

    res.json({
      total_users: parseInt(users.rows[0].total),
      active_users: parseInt(users.rows[0].active),
      policies: policies.rows[0],
      claims: claims.rows[0],
      fraud_alerts: parseInt(fraud.rows[0].total),
      total_payouts: parseFloat(payments.rows[0].total_paid),
      risk_heatmap: riskZones.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
