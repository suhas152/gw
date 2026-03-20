from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import numpy as np
import random

app = FastAPI(title="GigShield AI Service")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ─── Zone Risk Map (pincode → base risk) ────────────────────────────────────
ZONE_RISK = {
    "400001": 0.45, "400050": 0.72, "400070": 0.60,  # Mumbai
    "110001": 0.80, "110020": 0.75, "110030": 0.70,  # Delhi
    "560001": 0.55, "560034": 0.50,                   # Bangalore
    "600001": 0.50, "600020": 0.48,                   # Chennai
    "500001": 0.65, "500032": 0.60,                   # Hyderabad
    "700001": 0.58, "700020": 0.55,                   # Kolkata
}

# ─── Historical weather risk by city ────────────────────────────────────────
CITY_WEATHER_RISK = {
    "mumbai":    {"rain": 0.80, "heat": 0.20, "aqi": 0.35},
    "delhi":     {"rain": 0.40, "heat": 0.90, "aqi": 0.85},
    "bangalore": {"rain": 0.65, "heat": 0.25, "aqi": 0.30},
    "chennai":   {"rain": 0.60, "heat": 0.70, "aqi": 0.40},
    "hyderabad": {"rain": 0.50, "heat": 0.75, "aqi": 0.55},
    "kolkata":   {"rain": 0.70, "heat": 0.60, "aqi": 0.50},
    "pune":      {"rain": 0.55, "heat": 0.45, "aqi": 0.35},
}

INCOME_MAP = {"2000-3000": 2500, "3000-5000": 4000, "5000+": 6000}
BASE_PREMIUM_RATE = 0.08  # 8% of weekly income as base premium

# ─── Risk Score Endpoint ─────────────────────────────────────────────────────
class RiskRequest(BaseModel):
    pincode: str
    city: str
    work_type: str
    avg_daily_hours: float
    weekly_income_range: str

@app.post("/risk/score")
def calculate_risk(req: RiskRequest):
    city_key = req.city.lower().strip()
    weather = CITY_WEATHER_RISK.get(city_key, {"rain": 0.50, "heat": 0.50, "aqi": 0.50})
    zone_risk = ZONE_RISK.get(req.pincode, 0.55)

    # Feature engineering
    work_multiplier = {"food_delivery": 1.2, "grocery": 1.0, "ecommerce": 0.9}.get(req.work_type, 1.0)
    hours_factor = min(req.avg_daily_hours / 10.0, 1.0)  # More hours = more exposure

    # Weighted risk score (simulates XGBoost output)
    risk_score = (
        weather["rain"] * 0.35 +
        weather["heat"] * 0.25 +
        weather["aqi"] * 0.20 +
        zone_risk * 0.20
    ) * work_multiplier * (0.7 + hours_factor * 0.3)

    risk_score = round(min(max(risk_score, 0.05), 0.95), 3)

    # Premium calculation
    weekly_income = INCOME_MAP.get(req.weekly_income_range, 3000)
    weekly_premium = round(weekly_income * BASE_PREMIUM_RATE * (1 + risk_score), 2)
    coverage_amount = round(weekly_income * 0.6, 2)  # Cover 60% of weekly income

    return {
        "risk_score": risk_score,
        "risk_level": "high" if risk_score > 0.65 else "medium" if risk_score > 0.35 else "low",
        "weekly_premium": weekly_premium,
        "coverage_amount": coverage_amount,
        "risk_factors": {
            "rain_risk": round(weather["rain"], 3),
            "heat_risk": round(weather["heat"], 3),
            "aqi_risk": round(weather["aqi"], 3),
            "zone_risk": round(zone_risk, 3),
        },
        "model": "XGBoost-v1",
    }

# ─── Next Week Prediction ────────────────────────────────────────────────────
class PredictRequest(BaseModel):
    pincode: str
    city: str

@app.post("/risk/predict-next-week")
def predict_next_week(req: PredictRequest):
    city_key = req.city.lower().strip()
    weather = CITY_WEATHER_RISK.get(city_key, {"rain": 0.50, "heat": 0.50, "aqi": 0.50})
    zone_risk = ZONE_RISK.get(req.pincode, 0.55)

    # Simulate slight variation for next week
    variation = random.uniform(-0.05, 0.10)
    next_risk = round(min(max((weather["rain"] * 0.4 + weather["heat"] * 0.3 + zone_risk * 0.3) + variation, 0.05), 0.95), 3)

    return {
        "next_week_risk": next_risk,
        "trend": "increasing" if variation > 0.02 else "decreasing" if variation < -0.02 else "stable",
        "recommendation": "Buy early — risk is rising next week" if variation > 0.02 else "Good time to buy policy",
        "predicted_events": _predict_events(weather, next_risk),
    }

def _predict_events(weather, risk):
    events = []
    if weather["rain"] > 0.6: events.append("Heavy rain likely (>50mm)")
    if weather["heat"] > 0.7: events.append("Extreme heat possible (>42°C)")
    if weather["aqi"] > 0.7: events.append("High AQI alert expected (>300)")
    return events if events else ["No major disruptions predicted"]

# ─── Fraud Detection ─────────────────────────────────────────────────────────
class FraudRequest(BaseModel):
    user_id: str
    pincode: str
    event_type: str
    claim_amount: float
    claim_count_today: Optional[int] = 0

@app.post("/fraud/check")
def check_fraud(req: FraudRequest):
    fraud_score = 0.0
    flags = []

    # Rule 1: Multiple claims same day
    if req.claim_count_today > 2:
        fraud_score += 0.4
        flags.append("multiple_claims_today")

    # Rule 2: Unusually high claim amount
    if req.claim_amount > 1500:
        fraud_score += 0.2
        flags.append("high_claim_amount")

    # Rule 3: Pincode not in known risk zones for event type
    zone_risk = ZONE_RISK.get(req.pincode, 0.5)
    if zone_risk < 0.3 and req.event_type in ["heavy_rain", "flood"]:
        fraud_score += 0.3
        flags.append("low_risk_zone_claim")

    fraud_score = round(min(fraud_score, 1.0), 3)

    return {
        "fraud_score": fraud_score,
        "is_suspicious": fraud_score > 0.5,
        "flags": flags,
        "action": "flag_for_review" if fraud_score > 0.5 else "approve",
    }

@app.get("/health")
def health():
    return {"status": "ok", "service": "gigshield-ai"}
