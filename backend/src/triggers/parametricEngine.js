const cron = require('node-cron');
const db = require('../db');
const { processClaimForEvent } = require('../services/claimProcessor');

// Mock weather data per pincode (simulates real API)
const MOCK_WEATHER = {
  '400001': { rain_mm: 0, temp_c: 32, aqi: 180 },   // Mumbai South - normal
  '400050': { rain_mm: 65, temp_c: 28, aqi: 220 },  // Bandra - heavy rain
  '110001': { rain_mm: 5, temp_c: 44, aqi: 350 },   // Delhi - extreme heat + AQI
  '560001': { rain_mm: 80, temp_c: 26, aqi: 90 },   // Bangalore - heavy rain
  '600001': { rain_mm: 10, temp_c: 38, aqi: 160 },  // Chennai - heat
  '500001': { rain_mm: 20, temp_c: 40, aqi: 280 },  // Hyderabad - heat
};

const THRESHOLDS = {
  heavy_rain: 50,    // mm
  extreme_heat: 42,  // Celsius
  high_aqi: 300,     // AQI index
};

async function checkAndTriggerClaims() {
  console.log('[Trigger Engine] Running parametric check at', new Date().toISOString());

  for (const [pincode, weather] of Object.entries(MOCK_WEATHER)) {
    const events = [];

    if (weather.rain_mm > THRESHOLDS.heavy_rain) {
      events.push({ type: 'heavy_rain', value: weather.rain_mm, hours: Math.min((weather.rain_mm - 50) / 10 + 2, 6) });
    }
    if (weather.temp_c > THRESHOLDS.extreme_heat) {
      events.push({ type: 'extreme_heat', value: weather.temp_c, hours: 3 });
    }
    if (weather.aqi > THRESHOLDS.high_aqi) {
      events.push({ type: 'high_aqi', value: weather.aqi, hours: 4 });
    }

    for (const event of events) {
      try {
        // Avoid duplicate events within same hour
        const existing = await db.query(
          `SELECT id FROM weather_events WHERE pincode = $1 AND event_type = $2 AND event_time > NOW() - INTERVAL '1 hour'`,
          [pincode, event.type]
        );
        if (existing.rows.length > 0) continue;

        const evRes = await db.query(
          `INSERT INTO weather_events (pincode, event_type, event_value, threshold_value, event_time, hours_affected)
           VALUES ($1,$2,$3,$4,NOW(),$5) RETURNING *`,
          [pincode, event.type, event.value, THRESHOLDS[event.type], event.hours]
        );

        console.log(`[Trigger] ${event.type} in ${pincode} — value: ${event.value}, hours: ${event.hours}`);
        await processClaimForEvent(evRes.rows[0]);
      } catch (err) {
        console.error(`[Trigger Error] ${pincode}:`, err.message);
      }
    }
  }
}

function startTriggerEngine() {
  // Run every hour
  cron.schedule('0 * * * *', checkAndTriggerClaims);
  // Also run once on startup after 5s delay
  setTimeout(checkAndTriggerClaims, 5000);
  console.log('[Trigger Engine] Parametric engine started — checking every hour');
}

module.exports = { startTriggerEngine, checkAndTriggerClaims };
