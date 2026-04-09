# MediLink - Biological Intelligence Engine PRD

## Original Problem Statement
Build a longitudinal biological pattern engine that collects data silently over months/years, then explains the user's body back to them in plain language — detecting serious health conditions 3–10 years before clinical diagnosis. Two input sources: Phone (manual food logging, medical file uploads, mood input, family history) and Wearable (Apple Watch / Google Fit / Fitbit).

## Architecture
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React + Tailwind CSS + Shadcn UI + Recharts
- **AI**: Claude Sonnet 4.5 via Emergent LLM Key (emergentintegrations library)
- **Food Database**: Open Food Facts (free API)
- **OCR**: Mock implementation (pattern-based extraction ready for Tesseract)

## User Personas
- Health-conscious individuals wanting longitudinal body intelligence
- Users with family history of chronic conditions seeking early detection
- People tracking wearable data wanting AI-powered pattern analysis

## Core Requirements (Static)
1. Auth + Onboarding with family history form
2. Dashboard with AI-generated Body State narrative
3. Food logging with external food database search
4. Wearable data ingestion (manual + API sync)
5. Lab report upload with OCR parsing
6. Risk intelligence (5 condition panels)
7. AI summary generation (daily/weekly/on-demand)
8. 90-day trend charts with personal baselines

## What's Been Implemented (April 2026)
- [x] JWT authentication (register/login/profile)
- [x] 3-step onboarding with family history
- [x] Dashboard with AI Body State narrative (Claude Sonnet 4.5)
- [x] Food log with Open Food Facts search + manual entry + daily totals
- [x] Body Data page with Recharts trend lines (HRV, HR, Sleep, Steps, SpO2, BP, Mood)
- [x] Lab Results upload + mock OCR parsing + biomarker display
- [x] Risk Intelligence (5 panels: Diabetes, CVD, Autoimmune, Cancer Watch, Neuro)
- [x] AI Summary generation (on-demand + daily)
- [x] Profile with wearable provider management (Google Fit, Apple Health, Fitbit, Mock)
- [x] Demo data seeding (90 days wearable, 14 days food, 3 lab results)
- [x] Sidebar navigation, dark medical theme
- [x] All backend calculation functions (baselines, Framingham, diabetes trajectory, recovery score, autoimmune signal)

## Prioritized Backlog
### P0 (Critical)
- None remaining for MVP

### P1 (High)
- Real Google Fit OAuth integration (requires user's Google Cloud credentials)
- Real Apple HealthKit data import
- Real OCR with Tesseract/Google Vision for lab report parsing
- Weekly auto-summary generation (scheduled task)
- Food log weekly bar chart view

### P2 (Medium)
- Fitbit API integration
- Google Maps API for nearest facility in Cancer Watch
- Chart annotations (food/event overlays on trend dips/spikes)
- Data export functionality
- Notification preferences (build logic, disable UI for V2)

### P3 (Low)
- CGM hardware reference
- Push notifications UI
- Multi-user / family plans
- Payments / subscription

## Next Tasks
1. Implement real Google Fit OAuth flow (user needs to set up Google Cloud project)
2. Add Tesseract.js OCR for real lab report parsing
3. Build weekly bar chart for food log macro distribution
4. Add chart annotations for food/event correlations on Body Data
5. Implement scheduled AI summary generation (daily/weekly cron)
