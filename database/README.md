# GRAMSEVA Database Architecture

GRAMSEVA uses **SQLAlchemy 2.0** with **Flask-Migrate (Alembic)** so the exact same normalized relational schema runs on:
- **SQLite** (`backend/instance/gramseva.db`) for local development and academic demonstration.
- **PostgreSQL** (`DATABASE_URL=postgresql://...`) for persistent production deployment on Render.

## Core Entities
- `roles`, `permissions`, `role_permissions`: RBAC definitions (`CITIZEN`, `VOLUNTEER`, `DEPARTMENT_OFFICIAL`, `PANCHAYAT_ADMIN`, `SUPER_ADMIN`).
- `users`: Citizen, volunteer, official, and administrator accounts with PBKDF2-SHA256 password hashes, language preference (`en`/`kn`), DPDP consent timestamps, and soft-delete anonymization support.
- `departments`: Gram Panchayat functional departments (`WATER`, `POWER`, `SANITATION`, `DRAINAGE`, `ROADS`, `GENERAL`).
- `volunteers` & `officials`: Role-specific profiles linked 1:1 with `users`.
- `complaint_categories`: Bilingual (`name_en`, `name_kn`) categories mapped to default departments.
- `complaints`: Central civic complaint records with unique `reference_id` (`GS-YYYY-XXXXXX`), `idempotency_key` to prevent duplicate submissions, optional GPS coordinates, and `is_demo` flag.
- `complaint_assignments`: Historical log of volunteer/department/official assignments.
- `complaint_status_history`: Append-only timeline of every status transition (`SUBMITTED -> UNDER_REVIEW -> ASSIGNED -> IN_PROGRESS -> RESOLVED`, plus `REJECTED` and `REOPENED`).
- `complaint_comments`: Public updates and internal staff notes.
- `attachments`: Evidence metadata using non-guessable `public_token` UUIDs served only via authorized endpoints.
- `notifications`: User notification records.
- `audit_logs`: Append-only security & administrative audit trail.
