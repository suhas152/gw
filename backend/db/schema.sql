-- GigShield Database Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  city VARCHAR(50) NOT NULL,
  work_type VARCHAR(30) NOT NULL DEFAULT 'food_delivery', -- food_delivery | grocery | ecommerce
  weekly_income_range VARCHAR(20) NOT NULL, -- 2000-3000 | 3000-5000 | 5000+
  avg_daily_hours DECIMAL(4,2) DEFAULT 8.0,
  is_active BOOLEAN DEFAULT true,
  role VARCHAR(10) DEFAULT 'worker', -- worker | admin
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE risk_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  pincode VARCHAR(10) NOT NULL,
  risk_score DECIMAL(4,3) NOT NULL, -- 0.000 to 1.000
  risk_factors JSONB, -- {rain_risk, heat_risk, aqi_risk, zone_risk}
  calculated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  risk_score_id UUID REFERENCES risk_scores(id),
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  weekly_premium DECIMAL(10,2) NOT NULL,
  coverage_amount DECIMAL(10,2) NOT NULL,
  coverage_hours INT NOT NULL DEFAULT 48,
  status VARCHAR(20) DEFAULT 'active', -- active | expired | claimed
  is_paid BOOLEAN DEFAULT false,
  payment_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE weather_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pincode VARCHAR(10) NOT NULL,
  event_type VARCHAR(30) NOT NULL, -- heavy_rain | extreme_heat | high_aqi | flood | curfew
  event_value DECIMAL(10,2), -- mm of rain / temp in C / AQI value
  threshold_value DECIMAL(10,2),
  event_time TIMESTAMP NOT NULL,
  hours_affected DECIMAL(4,2) DEFAULT 4.0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  policy_id UUID REFERENCES policies(id),
  user_id UUID REFERENCES users(id),
  weather_event_id UUID REFERENCES weather_events(id),
  event_type VARCHAR(30) NOT NULL,
  hours_lost DECIMAL(4,2) NOT NULL,
  avg_hourly_income DECIMAL(8,2) NOT NULL,
  payout_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'auto_approved', -- auto_approved | fraud_flagged | paid
  fraud_score DECIMAL(4,3) DEFAULT 0.0,
  auto_triggered BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID REFERENCES claims(id),
  user_id UUID REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  transaction_id VARCHAR(100) UNIQUE NOT NULL,
  payment_method VARCHAR(30) DEFAULT 'upi',
  status VARCHAR(20) DEFAULT 'success', -- success | failed | pending
  razorpay_response JSONB,
  paid_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE fraud_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  claim_id UUID REFERENCES claims(id),
  fraud_type VARCHAR(50), -- gps_mismatch | duplicate_claim | anomaly
  details JSONB,
  fraud_score DECIMAL(4,3),
  action_taken VARCHAR(30) DEFAULT 'flagged', -- flagged | blocked | cleared
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_policies_user ON policies(user_id);
CREATE INDEX idx_claims_user ON claims(user_id);
CREATE INDEX idx_claims_policy ON claims(policy_id);
CREATE INDEX idx_weather_pincode ON weather_events(pincode);
CREATE INDEX idx_fraud_user ON fraud_logs(user_id);

-- Seed admin user (password: admin123)
INSERT INTO users (name, phone, email, password_hash, pincode, city, work_type, weekly_income_range, role)
VALUES ('Admin', '9999999999', 'admin@gigshield.in', '$2a$10$jTozLOGoq.FQCMi/1isPb.Xce2pNxH6bs1q9J1aqm4FdGTkUfePMe', '400001', 'Mumbai', 'food_delivery', '5000+', 'admin');
