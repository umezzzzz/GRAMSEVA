# GRAMSEVA — Digital Complaint Portal for Gram Panchayat Volunteers

**Institution:** Karavali Institute of Technology, Neerumarga, Mangalore – 575029  
**Department:** Artificial Intelligence and Machine Learning  
**Academic Year:** 2026–27

## Overview
GRAMSEVA digitizes rural Gram Panchayat complaint management—replacing verbal requests and paper registers with a centralized, transparent, and trackable ecosystem connecting **Citizens**, **Gram Panchayat Volunteers**, **Department Officials**, and **Panchayat Administrators**.

## Repository Structure
```
GRAMSEVA/
  apps/
    web/          # React + TypeScript + Vite + GSAP + Three.js
    android/      # Native Kotlin + Jetpack Compose + Material 3 + MVVM + Retrofit + Room + DataStore
  backend/        # Python Flask + SQLAlchemy + JWT + RBAC + Rate Limiting
  database/       # Schema documentation (SQLite dev + PostgreSQL prod)
  docs/           # REST API v1 contract documentation
  deployment/     # Render (render.yaml) & Vercel configs
```

## Technology Stack
- **Website:** React 19, TypeScript, Vite, custom 60-30-10 CSS design system (`#F7F6F2`, `#1B4332`, `#C85A17`), GSAP ScrollTrigger, Three.js, English & Kannada (`en`/`kn`).
- **Backend:** Python 3, Flask, SQLAlchemy, Flask-Migrate, PyJWT, Flask-Limiter, Flask-CORS, Gunicorn.
- **Database:** SQLite (local/academic demo) & PostgreSQL (production).
- **Android:** Native Kotlin, Jetpack Compose, Material 3, MVVM, Retrofit, Room, DataStore Preferences, Android Notification Channels.

## Local Setup

### 1. Backend API
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe run.py
```
The API starts on `http://127.0.0.1:5000`, initializes SQLite (`backend/instance/gramseva.db`), and seeds demo data.

### 2. Website
```powershell
cd apps\web
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` to `http://127.0.0.1:5000`.

### 3. Native Android App
Open `apps/android` in Android Studio or build via Gradle:
```powershell
cd apps\android
gradle assembleDebug
```

## Academic Demo Accounts (Password: `GramSeva@2026`)
- **Citizen:** `citizen@gramseva.demo`
- **Volunteer:** `volunteer@gramseva.demo`
- **Department Official:** `official.water@gramseva.demo`
- **Panchayat Admin:** `admin@gramseva.demo`
- **Super Admin:** `superadmin@gramseva.demo`

## Deployment
- **Backend (Render):** Use `deployment/render.yaml` with PostgreSQL and `backend/Procfile`.
- **Website (Vercel):** Deploy `apps/web` with `VITE_API_BASE_URL` pointing to the Render API URL; SPA routing is configured in `apps/web/vercel.json`.
