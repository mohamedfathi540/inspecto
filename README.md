# Inspecto

**Inspecto** is a full-stack **Quality Control (QC), Production Order Management, Warehouse Box Packing, Raw Material Traceability, Internal RBAC, and Activity Audit System** built with FastAPI, SQLite (WAL), PyJWT, Passlib (`bcrypt`), SlowAPI, OpenPyXL, Nginx, Tailwind CSS, Chart.js, and modular Vanilla JavaScript. Designed for foam, memory foam, and micro-fiber mold-injection manufacturing lines, Inspecto manages the complete operational lifecycle—from raw material formulation per production order and screen-free 1-scan QC inspection to post-scan defect logging, auto-calculated warehouse carton packing, daily & production-order archiving, bilingual Arabic/English UI, and Admin-controlled role-based access with an append-only audit trail.

## Features

### Core QC, Traceability & Warehouse Packing
- **Production Orders (Batches), Archiving & Clickable Order Drill-Down** — Create, switch, edit, and archive **Production Numbers** directly from the workstation or **Materials & Batches** tab. Archiving a finished order removes it from the active shift selector while permanently preserving all order notes, raw material formulations, and produced pieces for customer-return investigations. Clicking any Production Order code anywhere in the system opens the **Production Order Detail** modal with live KPIs (Total, G1/G2/SC counts & percentages, Yield %), notes, configured raw materials, and every piece produced under that order.
- **Raw Materials Library & Immutable Per-Piece Formulation Snapshots** — Manage raw materials for Foam, Memory Foam, and Micro Fiber production (polyols, TDI/MDI isocyanates, surfactants, catalysts, blowing agents, additives) with full Add, Edit, Remove, category filtering, and bulk editing. Configure which raw materials (with optional **Lot #** and **Ratio / phr**) belong to each Production Order. Every piece stores an **immutable JSON snapshot** of its batch's raw materials at production time—never printed on the barcode, and revealed automatically when the piece is scanned or traced.
- **Warehouse Box Packing & Daily Auto-Packing Plan** — Dedicated **Box Packing** section (`BOX-{MODEL}-{MMYYDD}-{GRADE}-{SEQ}`) that automatically reads inspected daily production numbers, subtracts already-packed boxes, and calculates exact full + partial boxes needed using each model's editable **Standard Box Qty** (`stdBoxQty`, empty until configured and editable inline in both **Box Packing** and **Models DB**). Supports 1-click **Generate X Boxes** per model/grade, **Generate All Needed Boxes** for the whole day (auto-tagging partial remainders), custom notes printed directly on carton labels, **Print All Labels**, and a searchable **Packed Boxes Log**.
- **Privacy-First Piece Barcodes (`MMYYDD` + Arabic Labels)** — Generates scannable 1D Code 128 piece barcodes formatted as `{MODEL}-{MMYYDD}-{G1|G2|SC}-{SEQ}` (obfuscating date order for end-users). Printed thermal labels and preview cards display the model code, short grade code only (`G1`, `G2`, or `SC`), the **Arabic product name** (RTL), and the Code 128 barcode—intentionally omitting explicit production dates, full grade wording, and raw material details.
- **Screen-Free 1-Scan Shop-Floor Inspection & Laminated Control Sheet** — Operate away from the PC using any USB HID 1D barcode scanner, a thermal printer (`--kiosk-printing`), and a printable A4 **Control Sheet** (`CMD-{MODEL}-G1|G2|SC` and red `CMD-UNDO` banners). A single scan atomically generates the piece barcode, records it as `SCANNED` under the active Production Order, prints its thermal label, plays a grade-distinct audio beep, and announces the result via **Voice Readout**.
- **Post-Scan Defect Reason Logging (`G2` / `SC`)** — Because inspectors scan away from the PC/monitor, Inspecto lets them select a standard defect reason (bilingual EN/AR) or type a custom defect reason and inspector note **after scanning**—from the **Last Scan Banner**, **Recent QC Scans**, **Piece Traceability**, **Master Piece Registry**, **Daily Archive**, or in bulk across multiple selected `G2`/`SC` pieces.
- **Daily Production Archive & End-of-Day Excel (`.xlsx`) Reports** — Browse every completed day in the **Daily Archive** sub-view with per-model counts, percentages for every grade (`G1%`, `G2%`, `SC%`), grouped **Second Grade (G2)** and **Scrap (SC)** defect reason pills, and an interactive defect piece log—paired with Chart.js analytics and a native two-sheet `.xlsx` export (**Daily Model Summary** + **Scanned Pieces Log** with Production Number and Raw Materials Used).
- **Bulk Selection & Multi-Item Actions** — Every editable/removable table (**Recent QC Scans**, **Master Piece Registry**, **Packed Boxes Log**, **Models DB**, **Production Batches**, and **Raw Materials Library**) supports row checkboxes, indeterminate **Select All**, and contextual bulk action bars.
- **Pre-Loaded START Models Database (56 Models)** — Automatically seeds 56 bilingual (English/Arabic) product models across Foam, Memory Foam, and Micro Fiber on first boot (`backend/seed/models.json`).

### Internal Authentication, RBAC & Activity Audit Log
- **Internal Company Sign-In (No Email / No Self-Registration)** — Username + password authentication at `/login.html` using `bcrypt` password hashing and HS256 JWTs with configurable shift expiration (`JWT_EXPIRE_MINUTES=480`). Only Administrators can create, edit, reset passwords for, deactivate, or delete accounts.
- **Role Presets + 15 Granular Permissions** — Central permission registry (`backend/app/helpers/permissions.py`) defines 5 role presets (**Admin**, **Supervisor**, **Operator**, **Warehouse**, **Viewer**) and 15 `resource:action` permissions enforced on **both** the FastAPI backend (`require_permission`, `require_admin`) and the frontend UI (hiding unauthorized tabs/buttons, disabling read-only inputs, and blocking local state mutations on `403`).
- **Live DB Auth & Instant `token_version` Revocation** — Every authenticated request verifies the live SQLite `users` record (`is_active`, `token_version`, and latest `permissions`). Deactivating a user, resetting a password, or revoking a permission takes effect **immediately**—not when the JWT expires.
- **Admin Self-Protection & Idempotent Super-Admin Bootstrap** — Startup `lifespan` hook automatically seeds the initial Admin from `.env` if none exists; Admins cannot deactivate, demote, or delete their own account via UI or API.
- **Append-Only Admin Activity Audit Log** — Tracks logins, password changes, user lifecycle events, QC scans, defect updates, model/box edits, deletions, and report exports in `audit_logs` with denormalized actor snapshots (`actor_username`, `actor_full_name` preserved via `ON DELETE SET NULL` even if an employee is later deleted), client IP extraction, automatic secret/password sanitization, server-side pagination/filtering, and UTF-8 CSV export.
- **IP Rate Limiting & Production Secret Guard** — Throttles `/api/v1/auth/login` and `/change-password` to `10/minute` per IP via `slowapi`, refuses startup in `APP_ENV=production` if `JWT_SECRET` is missing or `< 32` characters, and clears all cached local state on sign-out for shared factory PCs.

### Localization, Branding & Operations
- **Categorized Two-Tier Toolbar & Custom Branding** — Features the full-bleed `"I"` Viewfinder vector logo (`favicon.svg`), a unified **Preferences Pill** (`EN / العربية` | `Beep` | `Dark/Light`), **Account & Sign Out** controls, and a categorized workspace rail (**Operations** | **Setup** | **Admin**).
- **Bilingual UI (`English` / `العربية`) & High-Contrast Dark Mode** — Persisted LTR/RTL language switcher (`Cairo` Arabic font) and Dark/Light theme toggle with zero light-mode contrast gaps while keeping barcode labels and Control Sheet cells crisp black-on-white.
- **One-Command Hybrid Dev & Docker Production Stack** — `./dev.sh` / `./dev-stop.sh` for hybrid local development and `docker compose up -d --build` for containerized production on port `:8086` with optional Cloudflare Tunnel support.

## Architecture

```mermaid
flowchart TB
    subgraph Frontend["Frontend Layer (Nginx, Vanilla JS, Tailwind, Chart.js)"]
        LoginUI["Internal Sign-In (/login.html)"]
        AppUI["Inspecto QC Workspace (index.html, app.js, styles.css)"]
        AuthStore["Auth Store & UI Gates (auth.js — Bearer JWT + data-perm)"]
        I18n["Bilingual Engine (i18n.js — EN / AR RTL)"]
        APIClient["REST Client (api.js — 401 auto-logout + Blob exports)"]
    end

    subgraph Proxy["Reverse Proxy (Nginx 1.27 Alpine)"]
        Nginx["Nginx Gateway (:8086)"]
    end

    subgraph Backend["Backend Services (FastAPI, Python 3.11+)"]
        AuthRoutes["Auth Routes (/api/v1/auth — SlowAPI 10/min)"]
        AdminRoutes["Admin Routes (/api/v1/admin/users & /audit-logs)"]
        FeatureRoutes["Protected QC Routes (/api/models, /materials, /batches, /boxes, /pieces, /reports)"]
        Controllers["Controllers (auth_controller, admin_user_controller, audit_log_controller)"]
        Deps["RBAC Deps (get_current_user, require_admin, require_permission)"]
        Helpers["Helpers & Services (permissions.py, audit_actions.py, barcode_service.py)"]
        Repos["Repositories (user_model.py, audit_log_model.py, database.py)"]
    end

    subgraph Data["Data Layer"]
        SQLite["SQLite WAL Database (users, audit_logs, product_models, raw_materials, production_batches, batch_materials, piece_barcodes, box_labels, barcode_sequences)"]
    end

    subgraph ShopFloor["Shop-Floor Hardware"]
        Scanner["USB HID 1D Barcode Scanner"]
        Thermal["Thermal Label Printer (--kiosk-printing)"]
    end

    subgraph External["External Services (Optional)"]
        Cloudflare["Cloudflare Tunnel (cloudflared)"]
    end

    Scanner --> AppUI
    AppUI --> Thermal
    Cloudflare --> Nginx
    LoginUI --> APIClient
    AppUI --> AuthStore
    AppUI --> I18n
    AppUI --> APIClient
    APIClient --> Nginx
    Nginx --> AuthRoutes
    Nginx --> AdminRoutes
    Nginx --> FeatureRoutes
    AuthRoutes --> Controllers
    AdminRoutes --> Deps --> Controllers
    FeatureRoutes --> Deps --> Helpers
    Controllers --> Helpers
    Controllers --> Repos --> SQLite
    FeatureRoutes --> Repos
```

## Quick Start

### Prerequisites
- **Python 3.11+**
- **Docker** and **Docker Compose** (v2+)
- **Optional (Shop Floor):** Any standard USB HID 1D barcode scanner and a thermal label printer

### One-Command Hybrid Development (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/inspecto.git
cd inspecto

# 2. Configure environment variables (generate a 64-char JWT_SECRET and set INITIAL_ADMIN_PASSWORD)
cp .env.example .env
python3 -c "import secrets; print(secrets.token_hex(32))"

# 3. Start the hybrid development environment
chmod +x dev.sh dev-stop.sh
./dev.sh
```

`./dev.sh` starts all development services in the background:
1. **Docker Nginx Gateway** (`inspecto_nginx_dev`) on `http://localhost:8086`
2. **Local FastAPI Backend** (`uvicorn --reload`) on `http://localhost:8006`
3. **Local Static Frontend Server** on `http://localhost:5186`

To stop all services cleanly:

```bash
./dev-stop.sh
```

### Docker Deployment (Production)

```bash
# 1. Copy and configure .env (set APP_ENV=production, a 64-char JWT_SECRET, and INITIAL_ADMIN_PASSWORD)
cp .env.example .env

# 2. Build and start containers
docker compose up -d --build
```

Services exposed:
- **Inspecto QC Web App**: `http://localhost:8086`
- **Internal Sign-In**: `http://localhost:8086/login.html`
- **Interactive API Docs (Swagger)**: `http://localhost:8086/docs`
- **API Healthcheck**: `http://localhost:8086/api/health`

## Roles & Granular Permissions

| Role Preset | Default Access |
| --- | --- |
| **`admin`** | Unconditional full access, including **Users & Access** and **Activity Log**. |
| **`supervisor`** | All operational, warehouse, reporting, master-data, and backup permissions (excluding `users:manage`). |
| **`operator`** *(QC Inspector)* | `workstation:view`, `scan:create`, `lookup:view`, `reports:view`, `models:view`, `materials:view`, `control_sheet:view`. |
| **`warehouse`** *(Box Packer)* | `boxes:view`, `boxes:manage`, `lookup:view`, `models:view`, `materials:view`. |
| **`viewer`** *(Read-Only)* | `lookup:view`, `reports:view`, `reports:export`, `models:view`, `materials:view`, `boxes:view`. |

Admins can start from any Role Preset and toggle any of the **15 granular permissions** per employee in **Admin → Users & Access**.

## API Endpoints

### Public Endpoints
- `GET /api/health` — Service health, auth status & seeded models count
- `POST /api/v1/auth/login` — Username + password sign-in returning Bearer JWT (`10/minute` IP rate limit)

### Authenticated User Endpoints (`Authorization: Bearer <token>`)
- `GET /api/v1/auth/me` — Live user profile, role & latest permissions
- `POST /api/v1/auth/change-password` — Self-service password update (revokes prior sessions via `token_version`)

### Admin-Only Endpoints (`require_admin`)
- `GET /api/v1/admin/users/permissions-catalog` — Granular permission catalog & role presets
- `GET /api/v1/admin/users` — List all internal users
- `POST /api/v1/admin/users` — Create a new user with role preset & permissions
- `PATCH /api/v1/admin/users/{user_id}` — Update full name, role, permissions, or active status (with self-protection)
- `POST /api/v1/admin/users/{user_id}/reset-password` — Reset user password & revoke active sessions
- `DELETE /api/v1/admin/users/{user_id}` — Permanently delete a user (with self-protection)
- `GET /api/v1/admin/audit-logs` — Paginated, filterable append-only activity audit log (`username`, `action`, `entity_type`, `date_from`, `date_to`, `search`, `limit`, `offset`)
- `GET /api/v1/admin/audit-logs/export` — Export filtered audit logs as UTF-8 CSV (records `report.exported`)

### Protected QC, Warehouse & Reporting Endpoints (`get_current_user` + `require_permission`)
- **Models:** `GET /api/models`, `POST /api/models` (`models:manage`), `PUT /api/models/{code}` (`models:manage`), `DELETE /api/models/{code}` (`models:manage`)
- **Raw Materials & Production Orders:** `GET/POST/PUT/DELETE /api/materials` (`materials:manage`), `GET/POST/PUT/DELETE /api/batches`, `GET /api/batches/active`, `GET /api/batches/{pn}/details`, `POST /api/batches/{pn}/activate|archive|unarchive` (`materials:manage`)
- **Warehouse Box Packing:** `GET /api/boxes`, `POST /api/boxes/generate` (`boxes:manage`), `DELETE /api/boxes/{box_barcode}` (`boxes:manage`)
- **Pieces & Scanning:** `GET /api/pieces`, `POST /api/pieces/generate` (`scan:create`), `POST /api/pieces/scan` (`scan:create`), `POST /api/pieces/command-scan` (`scan:create` / `scan:delete` for `CMD-UNDO`), `GET /api/pieces/lookup/{barcode}`, `PUT /api/pieces/{barcode}/defect` (`scan:create`), `DELETE /api/pieces/{barcode}` (`scan:delete`), `POST /api/pieces/clear` (`scan:delete`)
- **Reports & Backup:** `GET /api/reports/daily`, `GET /api/reports/daily-archive`, `GET /api/reports/export.xlsx` (`reports:export`), `GET /api/backup/export` & `POST /api/backup/import` (`backup:manage`)

## Project Structure

```text
inspecto/
├── backend/
│   ├── app/
│   │   ├── main.py                              # FastAPI app, lifespan bootstrap, SlowAPI, CORS & routers
│   │   ├── config.py                            # Pydantic BaseSettings (.env loader & JWT/Admin settings)
│   │   ├── database.py                          # SQLite WAL schema, auto-migrations, seeding & QC/Box CRUD
│   │   ├── helpers/
│   │   │   ├── permissions.py                   # UserRole, Permission (15 keys), PERMISSION_CATALOG & ROLE_PRESETS
│   │   │   └── audit_actions.py                 # AuditAction enum (entity.verb)
│   │   ├── models/
│   │   │   ├── user_model.py                    # SQLite UserModel repository
│   │   │   └── audit_log_model.py               # Append-only AuditLogModel repository
│   │   ├── controllers/
│   │   │   ├── auth_controller.py               # bcrypt, HS256 JWT, login, password change & admin seeder
│   │   │   ├── admin_user_controller.py         # Admin user CRUD, self-protection & token_version revocation
│   │   │   ├── auth_dependencies.py             # get_current_user (live DB), require_admin & require_permission
│   │   │   └── audit_log_controller.py          # extract_client_ip, secret sanitization & record_audit
│   │   ├── services/
│   │   │   └── barcode_service.py               # MMYYDD date encoding, barcode builder & parser
│   │   ├── schemas/
│   │   │   ├── auth_schemas.py                  # Pydantic v2 auth & admin user schemas
│   │   │   ├── audit_schemas.py                 # Pydantic v2 audit log item & pagination schemas
│   │   │   └── qc_schemas.py                    # Pydantic v2 models, materials, batches, boxes, pieces & reports
│   │   └── routes/
│   │       ├── auth_router.py                   # /api/v1/auth/* (rate-limited login, /me, /change-password)
│   │       ├── admin_users_router.py            # /api/v1/admin/users/* (Admin-only)
│   │       ├── admin_audit_logs_router.py       # /api/v1/admin/audit-logs/* (Admin-only + CSV export)
│   │       ├── models_router.py                 # /api/models CRUD + stdBoxQty
│   │       ├── materials_router.py              # /api/materials & /api/batches (archive & details)
│   │       ├── boxes_router.py                  # /api/boxes warehouse box labels
│   │       ├── pieces_router.py                 # /api/pieces generate, scan, 1-scan, lookup & post-scan defect
│   │       └── reports_router.py                # /api/reports/daily, /daily-archive, /export.xlsx & /backup
│   ├── tests/
│   │   └── test_qc_api.py                       # Automated pytest suite (QC, 1-scan, materials, boxes, RBAC & audit)
│   ├── seed/
│   │   └── models.json                          # 56 pre-loaded Foam / Memory Foam / Micro Fiber models (EN/AR)
│   ├── data/                                    # Local SQLite database directory (gitignored)
│   ├── requirements.txt                         # Python backend dependencies
│   └── Dockerfile                               # Python backend container image
├── frontend/
│   ├── public/
│   │   ├── index.html                           # Categorized QC workspace, Box Packing, Daily Archive & Admin consoles
│   │   ├── login.html                           # Internal company sign-in page
│   │   ├── favicon.svg                          # Full-bleed "I" Viewfinder vector logo & favicon
│   │   ├── favicon.jpg                          # Uploaded brand icon fallback
│   │   ├── css/
│   │   │   └── styles.css                       # High-contrast dark mode, RTL Arabic support & thermal/A4 print styles
│   │   └── js/
│   │       ├── i18n.js                          # Bilingual English / Arabic (RTL) translation engine
│   │       ├── auth.js                          # Auth store, permission helpers, UI gates & cache-clearing logout
│   │       ├── api.js                           # Authenticated Bearer REST client, 401 handler & Blob exports
│   │       └── app.js                           # QC workstation, Box Packing, Daily Archive, Admin Users & Audit UI
│   ├── nginx.conf                               # Production Nginx config (static files & /api reverse proxy)
│   └── Dockerfile                               # Nginx 1.27 Alpine frontend container image
├── Docker/
│   ├── docker-compose.dev.yml                   # Hybrid dev Nginx reverse proxy container
│   └── Nginx/
│       └── Default.dev.conf                     # Dev Nginx routing to host :8006 (API) & :5186 (Frontend)
├── docker-compose.yml                           # Production multi-container stack (+ optional cloudflared)
├── dev.sh                                       # One-command hybrid dev startup script
├── dev-stop.sh                                  # Clean teardown script for hybrid dev services
└── .env.example                                 # Environment variable template
```

## Configuration

See [`.env.example`](.env.example) for all supported environment variables.

| Variable | Description |
| --- | --- |
| `APP_ENV` | Runtime environment (`development` or `production`). In `production`, a 32+ char `JWT_SECRET` and `INITIAL_ADMIN_PASSWORD` (on first boot) are strictly required. |
| `JWT_SECRET` | Cryptographically random secret used to sign HS256 JWT access tokens. |
| `JWT_EXPIRE_MINUTES` | Access token lifetime in minutes (default: `480` = 8-hour shift). |
| `INITIAL_ADMIN_USERNAME` | Username for the initial bootstrapped Super Admin (default: `admin`). |
| `INITIAL_ADMIN_PASSWORD` | Initial password for the bootstrapped Super Admin (only used when no admin exists yet). |
| `INITIAL_ADMIN_FULL_NAME` | Full name for the initial Super Admin (default: `System Administrator`). |
| `APP_PORT` / `PORT_NGINX` | External HTTP port exposed by Nginx (default: `8086`). |
| `PORT_BACKEND` / `PORT_FRONTEND` | Host ports used by `./dev.sh` (defaults: `8006` and `5186`). |
| `DB_PATH` | Path to the SQLite database file (default: `./backend/data/inspecto.db` locally, `/app/data/inspecto.db` in Docker). |
| `CORS_ORIGINS` | Comma-separated allow-list of trusted frontend origins. |
| `CLOUDFLARE_TUNNEL_TOKEN` | Optional Cloudflare Zero Trust Tunnel token for HTTPS public exposure. |

## Security & Data Integrity

| Layer | Component | Purpose |
| --- | --- | --- |
| Authentication | `AuthController` (`PyJWT` HS256) | Issues and validates signed Bearer JWTs with hardcoded algorithm verification, UTC `exp`, and `token_version`. |
| Password Storage | `passlib[bcrypt]` + `bcrypt==4.0.1` | Salted bcrypt password hashing with zero plaintext credential storage. |
| Live Authorization | `get_current_user` + `require_permission` | Re-validates live DB `is_active`, `token_version`, and `permissions` on every request; revocations take effect immediately. |
| Rate Limiting | `slowapi` (`10/minute` per IP) | Protects `/api/v1/auth/login` and `/change-password` against password guessing. |
| Append-Only Audit Trail | `AuditLogModel` + `record_audit` | Immutable `audit_logs` table (no update/delete routes), secret/password key stripping, and preserved actor snapshots via `ON DELETE SET NULL`. |
| Frontend Enforcement | `auth.js` (`applyPermissionGates`) + `requirePerm()` | Hides unauthorized UI controls, disables read-only inputs, awaits backend confirmation before mutating local state, and clears cached state on logout. |
| Barcode Privacy & Immutability | `barcode_service.py` + `raw_materials_json` | Obfuscates dates (`MMYYDD`), hides readable dates/grades/materials on printed labels, and snapshots raw materials onto every piece. |
| HTTP Security Headers | FastAPI middleware (`main.py`) | Enforces explicit CORS origins, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy`. |

## Tech Stack

### Backend
- **Python 3.11+** — Core runtime
- **FastAPI 0.115 & Uvicorn** — REST API framework and OpenAPI docs
- **PyJWT, Passlib (`bcrypt==4.0.1`) & SlowAPI** — JWT sessions, bcrypt hashing, and IP rate limiting
- **Pydantic v2 & pydantic-settings** — Request/response validation and `.env` configuration
- **SQLite3 (WAL mode)** — Embedded relational database with automatic idempotent schema migrations
- **OpenPyXL** — Native multi-sheet `.xlsx` report generation with Arabic UTF-8 support
- **Pytest & HTTPX** — Automated end-to-end API, RBAC, and audit log testing

### Frontend
- **HTML5 & Vanilla JavaScript** — Zero-build modular frontend (`i18n.js`, `auth.js`, `api.js`, `app.js`)
- **Tailwind CSS** — Responsive utility-first UI with Dark/Light mode and RTL Arabic support
- **Chart.js** — Per-model stacked bar and grade distribution charts
- **Lucide Icons** — Crisp vector UI iconography
- **Pure JS Code 128B SVG Generator** — Native high-resolution 1D barcode rendering for thermal & A4 printing

### DevOps & Infrastructure
- **Docker & Docker Compose** — Multi-container deployment with persistent SQLite volume (`inspecto_data`)
- **Nginx 1.27 Alpine** — Static delivery and `/api` reverse proxy
- **Cloudflare Tunnel (`cloudflared`)** — Optional zero-open-port HTTPS exposure

## Testing

### Backend Verification
Run the automated `pytest` suite covering `MMYYDD` barcodes, 1-scan commands/undo, raw materials, production order archiving, warehouse box packing, internal auth, RBAC enforcement, live token revocation, and the append-only audit log:

```bash
cd backend
PYTHONPATH=. .venv/bin/pytest -v tests/test_qc_api.py
```

### Frontend Syntax Check
Validate all frontend JavaScript modules with Node.js:

```bash
for f in i18n auth api app; do
  node --check "frontend/public/js/${f}.js"
done
```

## Recent Changes

| Date | Change | Details |
| --- | --- | --- |
| 2026-12-23 | **Full Frontend & Backend Permission Enforcement** | Locked down every UI button, inline input, and action handler (`can()`, `requirePerm()`); eliminated optimistic local mutations before backend confirmation so unauthorized users cannot alter their local view and always receive clear permission-denied feedback. |
| 2026-12-23 | **Categorized Two-Tier Toolbar** | Reorganized header into a unified Preferences Pill (`EN/AR` \| `Beep` \| `Theme`), Account/Settings + Sign Out controls, and 3 categorized navigation pills (**Operations** \| **Setup** \| **Admin**). |
| 2026-12-23 | **Append-Only Admin Activity Audit Log** | Added `audit_logs` table, `AuditAction` enum, `AuditLogModel`, `record_audit()` with secret sanitization & IP extraction, `/api/v1/admin/audit-logs` + CSV export, and the Admin **Activity Log** tab with filtering & pagination. |
| 2026-12-23 | **Internal Company Auth & Admin RBAC** | Added `users` table, `permissions.py` (5 roles, 15 granular permissions), `bcrypt` + HS256 JWT with live `token_version` revocation, `slowapi` rate limiting, `/login.html`, `auth.js`, and the Admin **Users & Access** console. |
| 2026-12-23 | **Daily Production Archive & All-Grade Percentages** | Added `GET /api/reports/daily-archive`, the **Daily Archive** sub-view (browse any completed day with per-model counts and grouped G2/Scrap defect reasons), and live `%` shares for `G1`, `G2`, and `SC` KPIs. |
| 2026-12-23 | **Warehouse Box Packing & Daily Auto-Packing Plan** | Added `box_labels` table, `std_box_qty` on `product_models`, `/api/boxes` endpoints, auto-calculated **Daily Packing Plan** (full + partial boxes), carton label printing with notes, and **Print All Labels**. |
| 2026-12-23 | **Custom `"I"` Viewfinder Logo & Dark Mode Audit** | Installed edge-to-edge vector `favicon.svg`, audited every page/modal in `styles.css`, and resolved all remaining dark-mode contrast and hover gaps. |
| 2026-12-23 | **Production Order Archiving, Bilingual UI, Post-Scan Defects & Bulk Selection** | Added Production Order archiving & clickable detail modal, **English / العربية** RTL switcher (`i18n.js`), post-scan G2/SC defect reason modal, Arabic product names on barcode labels, `MMYYDD` privacy-first barcodes, Raw Materials Library, and Select / Select All bulk actions across all tables. |
| 2026-12-22 | **Initial Inspecto QC & 1-Scan Control Sheet Release** | Launched FastAPI + SQLite + Nginx hybrid stack, 56 seeded models, Code 128B generator, USB HID kiosk mode, laminated A4 Control Sheet, and native `.xlsx` reporting. |

## License

This repository does not currently include a standalone `LICENSE` file. All rights are reserved by the repository owner unless a license is added.

## Self-Hosting Guide

### Phase 1: Server Preparation
- Provision a Linux host with Docker and Docker Compose v2 installed.
- Clone the repository and create `.env` from `.env.example`.

### Phase 2: Configure Secrets & Launch
```bash
cp .env.example .env
# Generate JWT_SECRET and set APP_ENV=production & INITIAL_ADMIN_PASSWORD in .env
python3 -c "import secrets; print(secrets.token_hex(32))"
docker compose up -d --build
```
Verify both containers are running:
```bash
docker compose ps
```

### Phase 3: HTTPS Exposure (Optional Cloudflare Tunnel)
1. Uncomment the `cloudflared` service in [`docker-compose.yml`](docker-compose.yml).
2. Add `CLOUDFLARE_TUNNEL_TOKEN` to `.env` and update `CORS_ORIGINS` with your public HTTPS domain.
3. Point your Cloudflare Public Hostname to `http://frontend:80` and run `docker compose up -d`.

### Troubleshooting

- **`RuntimeError: JWT_SECRET must be set to at least 32 characters when APP_ENV=production`**
  Generate a secret with `python3 -c "import secrets; print(secrets.token_hex(32))"`, add `JWT_SECRET=<value>` to `.env`, and restart the backend.
- **`429 Too Many Requests` on `/api/v1/auth/login`**
  SlowAPI limits login attempts to 10 per minute per IP. Wait 60 seconds before retrying.
- **`./dev.sh: Permission denied`**
  Run `chmod +x dev.sh dev-stop.sh` once, then re-run `./dev.sh`.
- **Thermal printer shows print dialog during 1-Scan Mode**
  Set the thermal printer as your OS default printer and launch Chrome with `--kiosk-printing` (`chrome.exe --kiosk-printing http://localhost:8086`).
