import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

const RISK_LABELS = { low: { label: 'Low Risk', color: 'text-green-600', bg: 'bg-green-50 border-green-200', bar: 'bg-green-500' },
  medium: { label: 'Medium Risk', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200', bar: 'bg-yellow-500' },
  high: { label: 'High Risk', color: 'text-red-600', bg: 'bg-red-50 border-red-200', bar: 'bg-red-500' } };

export default function BuyPolicy() {
  const [quote, setQuote] = useState(null);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const getQuote = async () => {
    setLoading(true); setError('');
    try {
      const res = await API.post('/policy/create');
      setQuote(res.data);
      setPolicy(res.data.policy);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to get quote');
    } finally { setLoading(false); }
  };

  const payNow = async () => {
    setPaying(true);
    try {
      await API.post(`/policy/pay/${policy.id}`);
      navigate('/dashboard');
    } catch (err) {
      setError('Payment failed');
    } finally { setPaying(false); }
  };

  const riskLevel = quote?.risk_score > 0.65 ? 'high' : quote?.risk_score > 0.35 ? 'medium' : 'low';
  const rl = RISK_LABELS[riskLevel] || RISK_LABELS.medium;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Buy Weekly Protection</h2>
      <p className="text-gray-500 text-sm mb-6">AI-powered pricing based on your location and work pattern</p>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

      {!quote ? (
        <div className="bg-white rounded-2xl shadow p-8 text-center">
          <div className="text-6xl mb-4">🤖</div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Get Your AI Risk Assessment</h3>
          <p className="text-gray-400 text-sm mb-6">Our ML model analyzes your location, weather patterns, and work hours to calculate your personalized premium.</p>
          <button onClick={getQuote} disabled={loading}
            className="bg-orange-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-orange-700 disabled:opacity-50 transition">
            {loading ? '🔄 Analyzing risk...' : '🔍 Get My Quote'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Risk Score Card */}
          <div className={`rounded-2xl border p-6 ${rl.bg}`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-gray-700">Your Risk Assessment</h3>
                <p className={`text-2xl font-bold mt-1 ${rl.color}`}>{rl.label}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-gray-800">{(quote.risk_score * 100).toFixed(0)}%</p>
                <p className="text-xs text-gray-500">Risk Score</p>
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
              <div className={`h-2 rounded-full ${rl.bar}`} style={{ width: `${quote.risk_score * 100}%` }}></div>
            </div>
            <div className="grid grid-cols-4 gap-3 text-center text-xs">
              {Object.entries(quote.risk_factors || {}).map(([k, v]) => (
                <div key={k} className="bg-white bg-opacity-60 rounded-lg p-2">
                  <p className="font-semibold text-gray-700">{(v * 100).toFixed(0)}%</p>
                  <p className="text-gray-500 capitalize">{k.replace('_risk', '')}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Policy Details */}
          <div className="bg-white rounded-2xl shadow p-6">
            <h3 className="font-semibold text-gray-700 mb-4">📋 Policy Details</h3>
            <div className="space-y-3">
              {[
                ['Coverage Period', `${policy.week_start} → ${policy.week_end}`],
                ['Coverage Hours', `${policy.coverage_hours} hours/week`],
                ['Max Coverage', `₹${parseFloat(policy.coverage_amount).toLocaleString()}`],
                ['Triggers', 'Rain >50mm · AQI >300 · Temp >42°C · Flood · Curfew'],
                ['Claim Process', 'Fully Automated — Zero Manual Steps'],
                ['Payout Time', 'Instant (within minutes of trigger)'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm border-b border-gray-50 pb-2">
                  <span className="text-gray-500">{k}</span>
                  <span className="font-medium text-gray-700 text-right max-w-xs">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Premium & CTA */}
          <div className="bg-orange-600 rounded-2xl p-6 text-white">
            <div className="flex justify-between items-center mb-4">
              <div>
                <p className="text-orange-200 text-sm">Weekly Premium</p>
                <p className="text-4xl font-bold">₹{parseFloat(quote.weekly_premium).toFixed(0)}</p>
              </div>
              <div className="text-right">
                <p className="text-orange-200 text-sm">You're covered for</p>
                <p className="text-2xl font-bold">₹{parseFloat(quote.coverage_amount).toFixed(0)}</p>
              </div>
            </div>
            <button onClick={payNow} disabled={paying}
              className="w-full bg-white text-orange-600 py-3 rounded-xl font-bold hover:bg-orange-50 disabled:opacity-50 transition">
              {paying ? '⏳ Processing...' : '💳 Pay & Activate Policy'}
            </button>
            <p className="text-orange-200 text-xs text-center mt-2">Secured via Razorpay · UPI · Instant activation</p>
          </div>
        </div>
      )}
    </div>
  );
}
