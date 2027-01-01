# GRAMSEVA REST API v1 Documentation

Base URL: `/api/v1` (Local: `http://127.0.0.1:5000/api/v1`)

Authentication: Bearer JWT (`Authorization: Bearer <access_token>`)

## Endpoints

### Health & Catalog
- `GET /health` — Service & database connectivity check.
- `GET /categories` — List bilingual complaint categories (`en` & `kn`).
- `GET /departments` — List active Gram Panchayat departments.
- `POST /departments` *(Admin)* — Create a new department.
- `PATCH /departments/<id>` *(Admin)* — Update department details or head official.
- `GET /officials` *(Staff)* — List department officials.

### Authentication & Users
- `POST /auth/register` — Register a Citizen or apply as Volunteer (requires `consent_accepted: true`).
- `POST /auth/login` — Authenticate with email/phone + password; returns JWT `access_token`.
- `POST /auth/logout` *(Auth)* — Record logout audit event.
- `GET /auth/me` *(Auth)* — Return current authenticated user profile.
- `POST /auth/forgot-password` — Generate password reset token.
- `POST /auth/reset-password` — Complete password reset.
- `PATCH /users/profile` *(Auth)* — Update profile, village, ward, language (`en`/`kn`), notification preference.
- `POST /users/change-password` *(Auth)* — Update password.
- `POST /users/data-deletion-request` *(Citizen)* — DPDP Act anonymization & account deactivation.

### Complaints & Evidence
- `GET /complaints` *(Auth)* — List complaints scoped strictly by user role (`status`, `category_id`, `department_id`, `priority`, `search`, `page`, `per_page`).
- `GET /complaints/track/<reference_id>` — Public safe tracking by Reference ID (returns full details if authenticated & authorized).
- `POST /complaints` *(Auth)* — Submit a new complaint (supports `idempotency_key` to prevent duplicate submissions).
- `GET /complaints/<id>` *(Auth, Owner/Staff)* — Full complaint details, history, comments, attachments.
- `PATCH /complaints/<id>/status` *(Auth, Role-scoped)* — Transition status with mandatory explanation for `REJECTED` or `REOPENED`.
- `POST /complaints/<id>/assign` *(Volunteer/Admin)* — Assign department, official, volunteer, and priority.
- `POST /complaints/<id>/comments` *(Auth, Owner/Staff)* — Add public update or internal staff note.
- `POST /complaints/<id>/attachments` *(Auth, Owner/Staff)* — Upload photo evidence (`png`, `jpg`, `jpeg`, `webp`, max 5 MB).
- `GET /complaints/<id>/attachments/<public_token>` *(Auth, Owner/Staff)* — Securely download evidence.

### Volunteers, Notifications & Admin
- `GET /volunteers` *(Admin)* — List volunteer applications & active volunteers.
- `POST /volunteers` *(Admin)* — Create an approved volunteer account.
- `PATCH /volunteers/<id>` *(Admin)* — Approve, reject, edit ward/responsibilities, or toggle active status.
- `GET /notifications` *(Auth)* — List user notifications and unread count.
- `PATCH /notifications/<id>/read` *(Auth)* — Mark notification as read.
- `POST /notifications/read-all` *(Auth)* — Mark all notifications as read.
- `GET /admin/dashboard` *(Auth)* — Role-scoped real database statistics and distributions.
- `GET /admin/users` *(Admin)* — List users.
- `POST /admin/users` *(Admin)* — Create staff/citizen accounts.
- `PATCH /admin/users/<id>` *(Admin)* — Activate/deactivate or update role.
- `GET /admin/audit-logs` *(Admin)* — View append-only audit trail.
