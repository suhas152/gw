import React, { useEffect, useState } from 'react';
import API from '../api';

const STATUS_STYLE = {
  paid: 'bg-green-100 text-green-700',
  auto_approved: 'bg-blue-100 text-blue-700',
  fraud_flagged: 'bg-red-100 text-red-700',
};

const EVENT_ICONS = {
  heavy_rain: '🌧️', extreme_heat: '🌡️', high_aqi: '😷', flood: '🌊', curfew: '🚫'
};

export default function Claims() {
  const [claims, setClaims] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([API.get('/claim/user'), API.get('/payment/history').catch(() => ({ data: [] }))])
      .then(([c, p]) => { setClaims(c.data); setPayments(p.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64 text-4xl animate-spin">🛵</div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Claims History</h2>
      <p className="text-gray-500 text-sm mb-6">All claims are auto-triggered and processed — zero manual intervention</p>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow p-4 text-center">
          <p className="text-2xl font-bold text-gray-800">{claims.length}</p>
          <p className="text-xs text-gray-500">Total Claims</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4 text-center">
          <p className="text-2xl font-bold text-green-600">
            ₹{claims.filter(c => c.status === 'paid').reduce((s, c) => s + parseFloat(c.payout_amount), 0).toFixed(0)}
          </p>
          <p className="text-xs text-gray-500">Total Received</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{claims.filter(c => c.status === 'paid').length}</p>
          <p className="text-xs text-gray-500">Paid Out</p>
        </div>
      </div>

      {/* Claims List */}
      {claims.length === 0 ? (
        <div className="bg-white rounded-2xl shadow p-12 text-center">
          <div className="text-5xl mb-3">🎉</div>
          <p className="text-gray-500">No claims yet — no disruptions in your area</p>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map(claim => (
            <div key={claim.id} className="bg-white rounded-2xl shadow p-5">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{EVENT_ICONS[claim.event_type] || '⚠️'}</span>
                  <div>
                    <p className="font-semibold text-gray-800 capitalize">{claim.event_type?.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-gray-400">{new Date(claim.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-green-600">₹{parseFloat(claim.payout_amount).toFixed(0)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[claim.status] || 'bg-gray-100 text-gray-600'}`}>
                    {claim.status?.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="font-semibold text-gray-700">{claim.hours_lost}h</p>
                  <p className="text-xs text-gray-400">Hours Lost</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="font-semibold text-gray-700">₹{parseFloat(claim.avg_hourly_income).toFixed(0)}/hr</p>
                  <p className="text-xs text-gray-400">Hourly Rate</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className={`font-semibold ${claim.fraud_score > 0.5 ? 'text-red-600' : 'text-green-600'}`}>
                    {(claim.fraud_score * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs text-gray-400">Fraud Score</p>
                </div>
              </div>

              {claim.transaction_id && (
                <div className="mt-3 p-2 bg-green-50 rounded-lg text-xs text-green-700 flex items-center gap-2">
                  ✅ Paid · TXN: <span className="font-mono">{claim.transaction_id}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
