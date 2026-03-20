import React, { useEffect, useState } from 'react';
import API from '../api';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [fraudLogs, setFraudLogs] = useState([]);
  const [trigger, setTrigger] = useState({ pincode: '400050', event_type: 'heavy_rain', event_value: 65, hours_affected: 4 });
  const [triggerResult, setTriggerResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);

  useEffect(() => {
    Promise.all([API.get('/dashboard/admin'), API.get('/fraud/logs').catch(() => ({ data: [] }))])
      .then(([s, f]) => { setStats(s.data); setFraudLogs(f.data); })
      .finally(() => setLoading(false));
  }, []);

  const handleTrigger = async () => {
    setTriggering(true); setTriggerResult(null);
    try {
      const res = await API.post('/claim/trigger', trigger);
      setTriggerResult({ success: true, message: res.data.message });
    } catch (err) {
      setTriggerResult({ success: false, message: err.response?.data?.error || 'Trigger failed' });
    } finally { setTriggering(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-4xl animate-spin">🛵</div>;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center gap-3 mb-6">
        <span className="text-3xl">⚙️</span>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Admin Dashboard</h2>
          <p className="text-gray-500 text-sm">GigShield Operations Center</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { icon: '👥', label: 'Total Workers', value: stats?.total_users, color: 'blue' },
          { icon: '📋', label: 'Active Policies', value: stats?.policies?.active, color: 'green' },
          { icon: '💰', label: 'Total Payouts', value: `₹${(stats?.total_payouts || 0).toLocaleString()}`, color: 'orange' },
          { icon: '🚨', label: 'Fraud Alerts', value: stats?.fraud_alerts, color: 'red' },
        ].map(s => (
          <div key={s.label} className={`bg-white rounded-2xl shadow p-4 border-l-4 ${
            s.color === 'blue' ? 'border-blue-500' : s.color === 'green' ? 'border-green-500' :
            s.color === 'orange' ? 'border-orange-500' : 'border-red-500'}`}>
            <div className="text-2xl mb-1">{s.icon}</div>
            <p className="text-2xl font-bold text-gray-800">{s.value ?? 0}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Claims Summary */}
        <div className="bg-white rounded-2xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4">📊 Claims Overview</h3>
          <div className="space-y-3">
            {[
              ['Total Claims', stats?.claims?.total, 'gray'],
              ['Paid Out', stats?.claims?.paid, 'green'],
              ['Fraud Flagged', stats?.claims?.flagged, 'red'],
            ].map(([label, val, color]) => (
              <div key={label} className="flex justify-between items-center">
                <span className="text-sm text-gray-500">{label}</span>
                <span className={`font-bold text-lg ${color === 'green' ? 'text-green-600' : color === 'red' ? 'text-red-600' : 'text-gray-700'}`}>{val ?? 0}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Heatmap */}
        <div className="bg-white rounded-2xl shadow p-6">
          <h3 className="font-semibold text-gray-700 mb-4">🗺️ Risk Heatmap (Top Zones)</h3>
          <div className="space-y-2">
            {(stats?.risk_heatmap || []).slice(0, 5).map(zone => (
              <div key={zone.pincode} className="flex items-center gap-3">
                <span className="text-xs font-mono text-gray-500 w-16">{zone.pincode}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-2">
                  <div className="h-2 rounded-full bg-gradient-to-r from-yellow-400 to-red-500"
                    style={{ width: `${(zone.avg_risk || 0.5) * 100}%` }}></div>
                </div>
                <span className="text-xs text-gray-600 w-8">{((zone.avg_risk || 0.5) * 100).toFixed(0)}%</span>
                <span className="text-xs text-gray-400">{zone.city}</span>
              </div>
            ))}
            {!stats?.risk_heatmap?.length && <p className="text-gray-400 text-sm">No data yet</p>}
          </div>
        </div>
      </div>

      {/* Manual Trigger */}
      <div className="bg-white rounded-2xl shadow p-6 mb-6">
        <h3 className="font-semibold text-gray-700 mb-4">⚡ Manual Parametric Trigger</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Pincode</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={trigger.pincode} onChange={e => setTrigger({ ...trigger, pincode: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Event Type</label>
            <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={trigger.event_type} onChange={e => setTrigger({ ...trigger, event_type: e.target.value })}>
              <option value="heavy_rain">🌧️ Heavy Rain</option>
              <option value="extreme_heat">🌡️ Extreme Heat</option>
              <option value="high_aqi">😷 High AQI</option>
              <option value="flood">🌊 Flood</option>
              <option value="curfew">🚫 Curfew</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Event Value</label>
            <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={trigger.event_value} onChange={e => setTrigger({ ...trigger, event_value: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Hours Affected</label>
            <input type="number" step="0.5" className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={trigger.hours_affected} onChange={e => setTrigger({ ...trigger, hours_affected: e.target.value })} />
          </div>
        </div>
        <button onClick={handleTrigger} disabled={triggering}
          className="bg-red-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 transition text-sm">
          {triggering ? '⏳ Processing...' : '🚨 Trigger Claims Now'}
        </button>
        {triggerResult && (
          <div className={`mt-3 p-3 rounded-lg text-sm ${triggerResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {triggerResult.success ? '✅' : '❌'} {triggerResult.message}
          </div>
        )}
      </div>

      {/* Fraud Logs */}
      <div className="bg-white rounded-2xl shadow p-6">
        <h3 className="font-semibold text-gray-700 mb-4">🚨 Fraud Alerts</h3>
        {fraudLogs.length === 0 ? (
          <p className="text-gray-400 text-sm">No fraud alerts — system is clean ✅</p>
        ) : (
          <div className="space-y-3">
            {fraudLogs.map(log => (
              <div key={log.id} className="flex justify-between items-center p-3 bg-red-50 rounded-lg border border-red-100">
                <div>
                  <p className="text-sm font-medium text-gray-700">{log.name} · {log.phone}</p>
                  <p className="text-xs text-gray-400 capitalize">{log.fraud_type?.replace(/_/g, ' ')} · {new Date(log.created_at).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-red-600 font-bold">{(log.fraud_score * 100).toFixed(0)}%</p>
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">{log.action_taken}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
