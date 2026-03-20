const db = require('../db');
const axios = require('axios');

const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function processClaimForEvent(weatherEvent) {
  const policies = await db.query(
    `SELECT p.*, u.avg_daily_hours, u.weekly_income_range, u.id as uid, u.pincode
     FROM policies p JOIN users u ON p.user_id = u.id
     WHERE u.pincode = $1 AND p.status = 'active' AND p.is_paid = true
       AND p.week_start <= CURRENT_DATE AND p.week_end >= CURRENT_DATE`,
    [weatherEvent.pincode]
  );

  for (const policy of policies.rows) {
    const dup = await db.query(
      `SELECT id FROM claims WHERE policy_id = $1 AND weather_event_id = $2`,
      [policy.id, weatherEvent.id]
    );
    if (dup.rows.length > 0) continue;

    const incomeMap = { '2000-3000': 2500, '3000-5000': 4000, '5000+': 6000 };
    const weeklyIncome = incomeMap[policy.weekly_income_range] || 3000;
    const avgHourlyIncome = weeklyIncome / (parseFloat(policy.avg_daily_hours) * 6);
    const hoursLost = parseFloat(weatherEvent.hours_affected);
    const payoutAmount = Math.min(hoursLost * avgHourlyIncome, parseFloat(policy.coverage_amount));

    let fraudScore = 0.0;
    try {
      const fraudRes = await axios.post(`${AI_URL}/fraud/check`, {
        user_id: policy.uid,
        pincode: policy.pincode,
        event_type: weatherEvent.event_type,
        claim_amount: payoutAmount,
      });
      fraudScore = fraudRes.data.fraud_score || 0.0;
    } catch { fraudScore = 0.0; }

    const claimStatus = fraudScore > 0.7 ? 'fraud_flagged' : 'auto_approved';

    const claimRes = await db.query(
      `INSERT INTO claims (policy_id, user_id, weather_event_id, event_type, hours_lost, avg_hourly_income, payout_amount, status, fraud_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [policy.id, policy.uid, weatherEvent.id, weatherEvent.event_type,
       hoursLost, avgHourlyIncome, payoutAmount, claimStatus, fraudScore]
    );

    if (claimStatus === 'fraud_flagged') {
      await db.query(
        `INSERT INTO fraud_logs (user_id, claim_id, fraud_type, details, fraud_score)
         VALUES ($1,$2,$3,$4,$5)`,
        [policy.uid, claimRes.rows[0].id, 'anomaly', JSON.stringify({ event_type: weatherEvent.event_type }), fraudScore]
      );
    } else {
      const txnId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6).toUpperCase();
      await db.query(
        `INSERT INTO payments (claim_id, user_id, amount, transaction_id, payment_method, status)
         VALUES ($1,$2,$3,$4,'upi','success')`,
        [claimRes.rows[0].id, policy.uid, payoutAmount, txnId]
      );
      await db.query(`UPDATE claims SET status = 'paid' WHERE id = $1`, [claimRes.rows[0].id]);
      await db.query(`UPDATE policies SET status = 'claimed' WHERE id = $1`, [policy.id]);
    }
  }
}

module.exports = { processClaimForEvent };
