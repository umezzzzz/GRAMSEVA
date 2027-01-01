# GRAMSEVA — Final Delivery Report

**Project:** GRAMSEVA — Digital Complaint Portal for Gram Panchayat Volunteers  
**Institution:** Karavali Institute of Technology, Neerumarga, Mangalore – 575029  
**Department:** Artificial Intelligence and Machine Learning  
**Academic Year:** 2026–27  
**Primary Reference:** `Community_Project_Israr_Khan.pdf`

---

## 1. Live Production URLs & Repository

- **GitHub Repository:** `https://github.com/umezzzzz/GRAMSEVA` (branch `main`)
- **Live Website (Vercel):** `https://gramseva-web-tau.vercel.app`
- **Live Backend API (Render):** `https://gramseva-api-0pq0.onrender.com`
- **Health Endpoint:** `https://gramseva-api-0pq0.onrender.com/api/v1/health`
- **Production Database:** Render Managed PostgreSQL 18 (`gramseva-db`)
- **Android Debug APK:** `apps/android/app/build/outputs/apk/debug/app-debug.apk` (configured with `API_BASE_URL = "https://gramseva-api-0pq0.onrender.com/"`)

---

## 2. Production Verification Results

| Check | Target | Verified Result |
|---|---|---|
| **Local Backend Unit & E2E Suite** | `pytest -v` (`backend/tests/test_api.py`) | **5 passed in 26.53s** |
| **Live Render Health & PostgreSQL** | `GET https://gramseva-api-0pq0.onrender.com/api/v1/health` | **HTTP 200** `{"database":"connected","service":"gramseva-api","status":"ok","version":"1.0.0"}` |
| **Live Production E2E Lifecycle** | `POST /auth/login` → `POST /complaints` → `PATCH /status` → `POST /assign` → `PATCH /status` (`RESOLVED`) → `GET /complaints/track/{ref}` | **Passed** (`GS-2027-BAC75D` persisted in PostgreSQL and resolved across Citizen, Volunteer, and Official roles; RBAC 403 isolation verified) |
| **Live Vercel Website (Desktop & Mobile)** | `https://gramseva-web-tau.vercel.app` (`1280x800` & `390x844`) | **Passed** (HTTP 200 over HTTPS, 0 console/CORS errors, EN/KN toggle verified, `/track?ref=GS-2026-DEMO01` verified, `/admin` live PostgreSQL metrics verified, 0 mobile overflow) |
| **Android Debug APK Build** | `gradle.bat assembleDebug --no-daemon` | **Passed** (`BUILD SUCCESSFUL in 19s`, pointing to `https://gramseva-api-0pq0.onrender.com/`) |

---

## 3. Deliverable Locations

- **Backend Source:** `backend/` (`app/`, `tests/`, `run.py`, `requirements.txt`, `Procfile`)
- **Web Source & Production Build:** `apps/web/` (`src/`, `dist/`, `vercel.json`)
- **Android Source & APK:** `apps/android/` (`apps/android/app/build/outputs/apk/debug/app-debug.apk`)
- **Documentation:** `README.md`, `docs/API.md`, `database/README.md`
- **Deployment Blueprints:** `deployment/render.yaml`, `apps/web/vercel.json`, `backend/Procfile`

---

## 4. Academic Demo Credentials

- **Citizen:** `citizen@gramseva.demo` / `GramSeva@2026`
- **Volunteer:** `volunteer@gramseva.demo` / `GramSeva@2026`
- **Department Official:** `official.water@gramseva.demo` / `GramSeva@2026`
- **Panchayat Admin:** `admin@gramseva.demo` / `GramSeva@2026`
- **Super Admin:** `superadmin@gramseva.demo` / `GramSeva@2026`

*(Note: Production `SECRET_KEY`, `JWT_SECRET_KEY`, and `DATABASE_URL` are stored securely in Render environment variables and excluded from Git.)*
