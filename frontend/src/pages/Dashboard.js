import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';

const RISK_COLOR = { low: 'text-green-600 bg-green-50', medium: 'text-yellow-600 bg-yellow-50', high: 'text-red-600 bg-red-50' };
const STATUS_COLOR = { paid: 'bg-green-100 text-green-700', auto_approved: 'bg-blue-100 text-blue-700', fraud_flagged: 'bg-red-100 text-red-700' };

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get('/dashboard/user'),
      API.get('/risk/predict-next-week').catch(() => null),
    ]).then(([dash, pred]) => {
      setData(dash.data);
      if (pred) setPrediction(pred.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin text-4xl">🛵</div></div>;
  if (!data) return null;

  const { user, active_policy, recent_claims, total_payouts, earnings_protected, weekly_income_estimate } = data;

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Welcome back, {user?.name} 👋</h2>
        <p className="text-gray-500 text-sm">{user?.city} · {user?.pincode} · {user?.work_type?.replace('_', ' ')}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard icon="🛡️" label="Earnings Protected" value={`₹${earnings_protected?.toLocaleString()}`} color="orange" />
        <StatCard icon="💰" label="Total Payouts" value={`₹${total_payouts?.toLocaleString()}`} color="green" />
        <StatCard icon="📅" label="Weekly Income" value={`₹${weekly_income_estimate?.toLocaleString()}`} color="blue" />
        <StatCard icon="📋" label="Claims Filed" value={recent_claims?.length || 0} color="purple" />
      </div>

      {/* Active Policy */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-2xl shadow p-6 border border-orange-100">
          <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">🛡️ Active Policy</h3>
          {active_policy ? (
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Coverage Period</span>
                <span className="font-medium">{active_policy.week_start} → {active_policy.week_end}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Weekly Premium</span>
                <span className="font-semibold text-orange-600">₹{active_policy.weekly_premium}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Coverage Amount</span>
                <span className="font-semibold text-green-600">₹{active_policy.coverage_amount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Coverage Hours</span>
                <span className="font-medium">{active_policy.coverage_hours}h/week</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${active_policy.is_paid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {active_policy.is_paid ? '✓ Active' : '⚠ Unpaid'}
                </span>
              </div>
              {active_policy.risk_score && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Risk Score</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${RISK_COLOR[active_policy.risk_score > 0.65 ? 'high' : active_policy.risk_score > 0.35 ? 'medium' : 'low']}`}>
                    {(active_policy.risk_score * 100).toFixed(0)}% — {active_policy.risk_score > 0.65 ? 'High' : active_policy.risk_score > 0.35 ? 'Medium' : 'Low'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-gray-400 mb-4">No active policy this week</p>
              <Link to="/policy" className="bg-orange-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-orange-700">
                Buy Protection Now
              </Link>
            </div>
          )}
        </div>

        {/* Next Week Prediction */}
        {prediction && (
          <div className="bg-white rounded-2xl shadow p-6 border border-blue-100">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">🔮 Next Week Forecast</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Predicted Risk</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${RISK_COLOR[prediction.next_week_risk > 0.65 ? 'high' : prediction.next_week_risk > 0.35 ? 'medium' : 'low']}`}>
                  {(prediction.next_week_risk * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Trend</span>
                <span className="font-medium capitalize">{prediction.trend === 'increasing' ? '📈' : prediction.trend === 'decreasing' ? '📉' : '➡️'} {prediction.trend}</span>
              </div>
              <div className="mt-3 p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
                💡 {prediction.recommendation}
              </div>
              {prediction.predicted_events?.map((ev, i) => (
                <div key={i} className="text-xs text-gray-500 flex items-center gap-1">⚠️ {ev}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Claims */}
      <div className="bg-white rounded-2xl shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-gray-700">Recent Claims</h3>
          <Link to="/claims" className="text-orange-600 text-sm hover:underline">View all →</Link>
        </div>
        {recent_claims?.length > 0 ? (
          <div className="space-y-3">
            {recent_claims.map(claim => (
              <div key={claim.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-700 capitalize">{claim.event_type?.replace('_', ' ')}</p>
                  <p className="text-xs text-gray-400">{new Date(claim.created_at).toLocaleDateString()} · {claim.hours_lost}h lost</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600">₹{parseFloat(claim.payout_amount).toFixed(0)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[claim.status] || 'bg-gray-100 text-gray-600'}`}>
                    {claim.status?.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm text-center py-4">No claims yet — you're safe this week 🎉</p>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = { orange: 'bg-orange-50 border-orange-100', green: 'bg-green-50 border-green-100', blue: 'bg-blue-50 border-blue-100', purple: 'bg-purple-50 border-purple-100' };
  return (
    <div className={`rounded-2xl p-4 border ${colors[color]} shadow-sm`}>
      <div className="text-2xl mb-1">{icon}</div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-xl font-bold text-gray-800">{value}</p>
    </div>
  );
}
