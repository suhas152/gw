# GigShield — AI-Powered Parametric Insurance for Gig Delivery Workers

> Insuring income loss for food delivery workers (Swiggy/Zomato) against weather, pollution, and civic disruptions — fully automated, zero manual claims.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                  │
│   React + Tailwind UI  (Worker Dashboard / Admin Panel)             │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ REST / JSON
┌───────────────────────────▼─────────────────────────────────────────┐
│                     API GATEWAY (Node.js/Express)                    │
│   Auth · Policy · Claims · Dashboard · Fraud · Payments             │
└──┬──────────┬──────────┬──────────┬──────────┬──────────────────────┘
   │          │          │          │          │
   ▼          ▼          ▼          ▼          ▼
 Auth      Policy     Claims    Payments   Fraud
Service   Service    Service    Service   Service
   │          │          │          │          │
   └──────────┴──────────┴──────────┴──────────┘
                          │
              ┌───────────▼───────────┐
              │   PostgreSQL Database  │
              └───────────────────────┘
                          │
              ┌───────────▼───────────┐
              │  Python AI Service     │
              │  (FastAPI + ML Model)  │
              │  Risk Score · Premium  │
              │  Fraud Detection       │
              └───────────────────────┘
                          │
              ┌───────────▼───────────┐
              │  Parametric Trigger    │
              │  Engine (Cron Jobs)    │
              │  Weather API Mock      │
              └───────────────────────┘
```

## Mermaid Architecture Diagram

```mermaid
graph TB
    UI[React Frontend] --> GW[Express API Gateway]
    GW --> AUTH[Auth Service]
    GW --> POL[Policy Service]
    GW --> CLM[Claims Service]
    GW --> PAY[Payment Service]
    GW --> FRD[Fraud Service]
    GW --> DASH[Dashboard Service]
    AUTH --> DB[(PostgreSQL)]
    POL --> DB
    CLM --> DB
    PAY --> DB
    FRD --> DB
    DASH --> DB
    CLM --> AI[Python AI/ML FastAPI]
    POL --> AI
    AI --> ML[XGBoost Risk Model]
    AI --> FD[Fraud Detector]
    TRIGGER[Cron Trigger Engine] --> WEATHER[Weather API Mock]
    TRIGGER --> CLM
    PAY --> RAZORPAY[Razorpay Mock]
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Tailwind CSS |
| Backend | Node.js + Express |
| AI/ML | Python 3.11 + FastAPI + XGBoost |
| Database | PostgreSQL |
| Auth | JWT |
| Payments | Razorpay Mock |
| Scheduler | node-cron |
| Containers | Docker + Docker Compose |

## Quick Start

```bash
# Clone and start everything
docker-compose up --build

# Services:
# Frontend:   http://localhost:3000
# Backend:    http://localhost:5000
# AI Service: http://localhost:8000
# DB:         localhost:5432
```

## Demo Flow

1. Worker registers → captures location (pincode), work type, weekly income
2. AI model scores risk based on zone + historical weather
3. Worker buys weekly policy → premium calculated dynamically
4. Cron job polls weather every hour → detects trigger (rain > 50mm, AQI > 300, temp > 42°C)
5. Claim auto-created → payout = hours_lost × avg_hourly_income
6. Fraud engine validates GPS + duplicate check
7. Payment simulated → transaction ID returned
8. Worker sees payout in dashboard instantly

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/register | Register worker |
| POST | /auth/login | Login + JWT |
| POST | /policy/create | Buy weekly policy |
| GET | /policy/user | Get user policies |
| POST | /claim/trigger | Manual trigger (admin) |
| GET | /dashboard/user | Worker dashboard |
| GET | /dashboard/admin | Admin overview |
| POST | /fraud/check | Fraud validation |
| GET | /risk/score | AI risk score |

## Database Schema

See `backend/db/schema.sql`

## Folder Structure

```
gigshield/
├── frontend/          # React + Tailwind
├── backend/           # Node.js API
├── ai-service/        # Python FastAPI ML
├── docker-compose.yml
└── README.md
```
