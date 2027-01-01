# GRAMSEVA — Final Delivery Report

**Project:** GRAMSEVA — Digital Complaint Portal for Gram Panchayat Volunteers  
**Institution:** Karavali Institute of Technology, Neerumarga, Mangalore – 575029  
**Department:** Artificial Intelligence and Machine Learning  
**Academic Year:** 2026–27  
**Primary Reference:** `Community_Project_Israr_Khan.pdf`

---

## 1. Production Readiness Audit & Fixes Applied

1. **Web Responsiveness & UX:**
   - Replaced fixed `gridColumn: "span 2"` in `CitizenDashboardPage.tsx` with responsive `.dashboard-grid` (`2fr 1fr` on desktop, `1fr` below `860px`).
   - Added authenticated evidence attachment viewing in `TrackPage.tsx` using Bearer-token fetch to blob URLs.
   - Configured `manualChunks` in `apps/web/vite.config.ts` (`react-vendor`, `gsap-vendor`, `three-vendor`) to eliminate bundle size warnings.
   - Fixed Visual QA findings: prevented nav label wrapping at `1280px` (`white-space: nowrap`), shortened `trackPlaceholder` so it never truncates on mobile/desktop, and completed Kannada translations for section subtitles.
2. **Backend Validation:**
   - Added `Department` existence validation when creating `DEPARTMENT_OFFICIAL` users in `backend/app/routes/admin.py`.
3. **Android Release Readiness:**
   - Migrated deprecated `kotlinOptions` to `kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }` in `apps/android/app/build.gradle.kts`.
   - Replaced deprecated `Icons.Default.ArrowBack` with `Icons.AutoMirrored.Filled.ArrowBack` in `CitizenScreens.kt`.
   - Moved `android:usesCleartextTraffic="true"` from `src/main/AndroidManifest.xml` to `src/debug/AndroidManifest.xml` so release builds enforce HTTPS.
   - Verified package identifier (`in.edu.kit.gramseva`), `API_BASE_URL` build config, adaptive launcher icons, English & Kannada (`values-kn`) strings, and release signing configuration.

---

## 2. Actual Tests & Build Results

| Component | Command | Verified Result |
|---|---|---|
| **Backend API, RBAC & E2E Tests** | `cd backend; .\.venv\Scripts\python.exe -m pytest -v` | **5 passed in 26.53s** (`test_health_and_catalog`, `test_registration_validation_and_duplicate_prevention`, `test_complaint_lifecycle_and_idempotency`, `test_rbac_and_cross_user_isolation`, `test_end_to_end_citizen_to_resolution_workflow`) |
| **Visual QA (Desktop & Mobile)** | Live `http://localhost:5173` + Flask API at `1280x800` & `390x844` | **Passed** (0 console errors, 0 horizontal overflow on mobile, EN/KN toggle verified, `/track?ref=GS-2026-DEMO01` verified, Admin Control Centre live DB stats verified) |
| **Web Production Build** | `cd apps\web; npm.cmd run build` | **Passed** (`tsc -b && vite build`, 0 warnings, clean split chunks) |
| **Android Debug APK Build** | `gradle.bat assembleDebug --no-daemon` | **Passed** (`BUILD SUCCESSFUL in 1m 13s`, 0 Kotlin/Gradle deprecation warnings) |

---

## 3. Deliverable Locations

- **Backend Source:** `backend/` (`app/`, `tests/`, `run.py`, `requirements.txt`, `Procfile`)
- **Web Source & Production Build:** `apps/web/` (`src/`, `dist/`, `vercel.json`)
- **Android Source:** `apps/android/`
- **Android Debug APK:** `apps/android/app/build/outputs/apk/debug/app-debug.apk`
- **Documentation:** `README.md`, `docs/API.md`, `database/README.md`
- **Deployment Blueprints:** `deployment/render.yaml`, `apps/web/vercel.json`, `backend/Procfile`

---

## 4. Deployment Status & External Requirements

- **Website URL:** Not deployed yet (pending Vercel authentication).
- **API URL:** Not deployed yet (pending Render + PostgreSQL authentication).
- **GitHub:** Repository initialized locally; `github` plugin OAuth is not connected (`gh` CLI unauthenticated).
- **CodeRabbit:** `coderabbit` MCP/CLI requires user sign-in via Plugins Manager.
- **Remaining External Steps:** Authenticate GitHub, Render (with `deployment/render.yaml` for Flask + PostgreSQL), and Vercel (with `apps/web` + `VITE_API_BASE_URL` pointing to Render), plus set `GRAMSEVA_KEYSTORE_*` environment variables if building a signed release APK.
