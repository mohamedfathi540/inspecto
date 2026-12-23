# Inspecto

**Inspecto** is a full-stack **Quality Control (QC), Production Order Management, Raw Material Traceability, and Shop-Floor Inspection System** built with FastAPI, SQLite (WAL), OpenPyXL, Nginx, Tailwind CSS, Chart.js, and modular Vanilla JavaScript. Designed for foam, memory foam, and micro-fiber mold-injection manufacturing lines, Inspecto manages the complete QC lifecycle—from raw material formulation per production order and screen-free 1-scan inspection to post-scan defect logging, customer-return traceability across archived production orders, bilingual Arabic/English UI, and native Excel end-of-day reporting.

## Features

### Core QC & Production Management
- **Production Orders (Batches), Archiving & Full Order Drill-Down** — Create, switch, edit, and archive **Production Numbers** directly from the workstation or **Materials & Batches** tab. Archiving a finished production order keeps the active shift selector clean while permanently preserving all order notes, raw material formulations, and produced pieces for future customer-return investigations. Clicking any Production Order code anywhere in the system opens the **Production Order Detail** view with KPIs (Total, G1, G2, SC, Yield %), notes, configured raw materials, and every piece produced under that order.
- **Raw Materials Library & Per-Batch Formulation Snapshots** — Manage raw materials used in Foam, Memory Foam, and Micro Fiber production (polyols, TDI/MDI isocyanates, surfactants, catalysts, blowing agents, additives) with full Add, Edit, Remove, category filtering, and bulk editing. Configure which raw materials (including optional **Lot #** and **Ratio / phr**) belong to each Production Order. Every piece stores an **immutable JSON snapshot** of its batch's raw materials at production time—never printed on the barcode, and revealed automatically when the piece is scanned or traced.
- **Privacy-First Piece Barcodes (`MMYYDD` + Arabic Labels)** — Generates scannable 1D Code 128 piece barcodes formatted as `{MODEL}-{MMYYDD}-{G1|G2|SC}-{SEQ}` (obfuscating date order for end-users). Thermal labels and preview cards display the model code, short grade code only (`G1`, `G2`, or `SC`), the **Arabic product name** (RTL), and the Code 128 barcode—intentionally omitting explicit production dates, full grade wording, and sensitive raw material data.
- **Screen-Free 1-Scan Shop-Floor Inspection & Laminated Control Sheet** — Operate away from the PC using any USB HID 1D barcode scanner, a thermal printer (`--kiosk-printing`), and a printable A4 **Control Sheet** (`CMD-{MODEL}-G1|G2|SC` and high-visibility `CMD-UNDO` banners). A single scan atomically generates the piece barcode, records it as `SCANNED` under the active Production Order, prints its thermal label, plays a grade-distinct audio beep, and announces the result via **Voice Readout**.
- **Post-Scan Defect Reason Logging (`G2` / `SC`)** — Because inspectors often scan away from the PC/monitor, Inspecto allows selecting a standard defect reason (bilingual EN/AR) or typing a custom defect reason and inspector note **after scanning**—from the **Last Scan Banner**, **Recent QC Scans**, **Piece Traceability**, **Master Piece Registry**, or in bulk across multiple selected `G2`/`SC` pieces.
- **End-to-End Piece Traceability & Customer Return Lookup** — Scan or enter any piece barcode to inspect Production Date, QC Inspect Date & Time, Inspector, Model details, clickable Production Order (including archived orders and order notes), Defect Reason, and the exact **Raw Materials Used in This Piece** (with Lot # and Ratio).
- **Bulk Selection & Multi-Item Editing/Removal** — Every editable or removable table (**Recent QC Scans**, **Master Piece Registry**, **Models DB**, **Production Batches**, and **Raw Materials Library**) supports row checkboxes, **Select All** (with indeterminate state), and contextual bulk action bars for bulk delete, bulk archive, bulk print/scan, bulk defect reason assignment, and bulk material/category updates.
- **Pre-Loaded START Models Database (56 Models)** — Automatically seeds 56 bilingual (English/Arabic) product models across Foam, Memory Foam, and Micro Fiber on first boot (`backend/seed/models.json`), with full CRUD, search, material filtering, and quick-print shortcuts.
- **End-of-Day Analytics & Native Excel (`.xlsx`) Reports** — Interactive Chart.js breakdowns (per-model stacked grades + grade distribution doughnut) paired with a native two-sheet `.xlsx` export (**Daily Model Summary** + **Scanned Pieces Log** including Production Number and Raw Materials Used) with full UTF-8 Arabic support.

### Localization & UX
- **Bilingual System Language (`English` / `العربية`)** — Top-bar language selector (`#lang-select`) switches the interface between English (LTR) and Arabic (RTL with `Cairo` typography) without page reload and persists the choice in `localStorage`.
- **Dark & Light Mode** — Persisted theme toggle with zero flash of unstyled content and high-contrast dark styling across all cards, pills, modals, and charts—while keeping barcode labels and Control Sheet cells crisp black-on-white for reliable optical/laser scanning.
- **Offline-Resilient Sync & JSON Backup** — Syncs live with the FastAPI + SQLite backend, falls back gracefully to local browser storage if the network drops, and provides full JSON backup/restore (`models`, `pieces`, `sequences`, `rawMaterials`, `batches`).

### Operations
- **One-Command Hybrid Dev Environment** — Launches a Dockerized Nginx reverse proxy alongside hot-reloading host Uvicorn and static frontend servers via `./dev.sh` and tears them down cleanly via `./dev-stop.sh`.
- **Containerized Production Stack** — Deploys `backend` (`inspecto-api`) and `frontend` (`inspecto-web`) containers with persistent SQLite volume (`inspecto_data`) and optional Cloudflare Zero Trust Tunnel (`cloudflared`) support, isolated on port `:8086`.

## Architecture

```mermaid
flowchart TB
    subgraph Frontend["Frontend Layer (Nginx, Vanilla JS, Tailwind, Chart.js)"]
        AppUI["Inspecto QC Workspace (index.html, app.js, styles.css)"]
        I18n["Bilingual Engine (i18n.js — EN / AR RTL)"]
        APIClient["REST Client (api.js)"]
        BarcodeUI["Code 128 SVG Engine & Thermal / A4 Control Sheet Print"]
    end

    subgraph Proxy["Reverse Proxy (Nginx 1.27 Alpine)"]
        Nginx["Nginx Gateway (:8086)"]
    end

    subgraph Backend["Backend Services (FastAPI, Python 3.11+)"]
        ModelsRouter["Models Router (/api/models)"]
        MaterialsRouter["Materials & Batches Router (/api/materials, /api/batches)"]
        PiecesRouter["Pieces & Scanning Router (/api/pieces)"]
        ReportsRouter["Reports & Backup Router (/api/reports, /api/backup)"]
        BarcodeSvc["Barcode Service (services/barcode_service.py — MMYYDD)"]
        ExcelGen["Native Excel Exporter (openpyxl)"]
    end

    subgraph Data["Data Layer"]
        SQLite["SQLite WAL Database (product_models, raw_materials, production_batches, batch_materials, piece_barcodes, barcode_sequences)"]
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
    AppUI --> I18n
    AppUI --> BarcodeUI
    AppUI --> APIClient
    APIClient --> Nginx
    Nginx --> ModelsRouter
    Nginx --> MaterialsRouter
    Nginx --> PiecesRouter
    Nginx --> ReportsRouter
    PiecesRouter --> BarcodeSvc
    ReportsRouter --> ExcelGen
    ModelsRouter --> SQLite
    MaterialsRouter --> SQLite
    PiecesRouter --> SQLite
    ReportsRouter --> SQLite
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

# 2. Configure environment variables
cp .env.example .env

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
# 1. Copy the environment template
cp .env.example .env

# 2. Build and start containers
docker compose up -d --build
```

Services exposed:
- **Inspecto QC Web App**: `http://localhost:8086`
- **Interactive API Docs (Swagger)**: `http://localhost:8086/docs`
- **API Healthcheck**: `http://localhost:8086/api/health`

### Local Development (Manual Alternative)

#### 1. Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

DB_PATH=./data/inspecto.db uvicorn app.main:app --host 127.0.0.1 --port 8006 --reload
```

#### 2. Frontend
```bash
cd frontend/public
python3 -m http.server 5186 --bind 127.0.0.1
```

## Usage

### 1. Configure Raw Materials & Production Orders
1. Open the **Materials & Batches** tab.
2. Under **Raw Materials Library**, review the pre-seeded Foam & Memory Foam materials or add/edit/remove your own (code, name, category, supplier, unit, notes).
3. Under **Production Batches**, click **Add Production Batch** (or click **New Production #** on the **Print & Scan** tab), enter a Production Number (e.g., `PN-2026-001`), add batch notes, check the raw materials used in this batch (with optional Lot # and Ratio), and set it as the **Active Production Number**.
4. When a Production Order is completed, click **Archive** to move it out of the active shift selector while preserving all notes, raw materials, and piece records for future return lookups.

### 2. Print & Scan Workstation (Manual or Screen-Free 1-Scan Mode)
- **Manual Batch Mode:** Select a product model, QC grade (`G1`, `G2`, `SC`), production date, and quantity, then click **Generate Unique Barcodes** and **Print Batch**. Scan pieces with a USB scanner to log them into the daily report.
- **Screen-Free 1-Scan Mode (Away from PC):**
  1. Open the **Control Sheet** tab, select your daily active models (or click **Select Top 12**), and click **Print Laminated Control Sheet (A4)**.
  2. Set your thermal printer as the default OS printer and launch Chrome with silent printing:
     ```bat
     "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing http://localhost:8086
     ```
  3. Enable **Screen-Free Kiosk Mode**, **Auto-Print on 1-Scan Command**, and **Voice Readout** on the **Print & Scan** tab.
  4. Scan `CMD-{MODEL}-G1|G2|SC` on the laminated sheet → Inspecto generates the piece barcode, records it as `SCANNED` under the active Production Order, prints the Arabic thermal label, and confirms via beep + voice. Scan `CMD-UNDO` on the red banner to cancel the last mistake.

### 3. Post-Scan Defect Reason Logging (`G2` / `SC`)
- After scanning `G2` or `SC` pieces away from the PC, click **`+ Reason` / `Edit Defect Reason`** on the **Last Scan Banner**, **Recent QC Scans**, **Piece Traceability**, or select multiple `G2`/`SC` pieces and click **Set Defect Reason** in the bulk bar to pick a standard reason or type a custom explanation and note.

### 4. Piece Traceability & Archived Production Order Investigation
- Open **Piece Traceability** and scan any returned piece barcode to view its Production Date, QC Date/Time, Inspector, Defect Reason, clickable **Production Order** (even if archived), order notes, and the exact **Raw Materials Used in This Piece**.
- Click any **Production Order code** anywhere in the app to open the **Production Order Detail** modal displaying order KPIs, notes, configured raw materials, and every piece produced under that order.

### 5. End-of-Day Reports & Language / Theme Controls
- Open **End-of-Day Report** to filter by QC Date or Production Date and Material, inspect charts and per-model yield %, and click **Export Excel (`.xlsx`)** for a native two-sheet report.
- Switch between **English** and **العربية** anytime from the top-bar language selector, or toggle **Dark / Light** mode.

### API Endpoints

#### Health & Models
- `GET /api/health` — Service health & seeded models count
- `GET /api/models` — List all product models
- `POST /api/models` — Create a new product model
- `PUT /api/models/{code}` — Update an existing product model
- `DELETE /api/models/{code}` — Delete a product model

#### Raw Materials & Production Orders (Batches)
- `GET /api/materials` — List all raw materials
- `POST /api/materials` — Add a raw material
- `PUT /api/materials/{material_id}` — Edit an existing raw material
- `DELETE /api/materials/{material_id}` — Remove a raw material
- `GET /api/batches` — List all production orders (active & archived)
- `GET /api/batches/active` — Get the currently active production order
- `GET /api/batches/{production_number}` — Get a single production order
- `GET /api/batches/{production_number}/details` — Get full production order info, summary KPIs, and all related pieces
- `POST /api/batches` — Create a production order with configured raw materials
- `PUT /api/batches/{production_number}` — Update production order metadata & raw material configuration
- `POST /api/batches/{production_number}/activate` — Set a production order as active
- `POST /api/batches/{production_number}/archive` — Archive a completed production order
- `POST /api/batches/{production_number}/unarchive` — Restore an archived production order
- `DELETE /api/batches/{production_number}` — Delete a production order

#### Pieces, Scanning & Post-Scan Defects
- `GET /api/pieces?limit=500` — List recent piece records
- `POST /api/pieces/generate` — Generate a batch of unique `MMYYDD` piece barcodes stamped with the active Production Order & raw materials snapshot
- `POST /api/pieces/scan` — Record a QC scan (with duplicate protection & auto-registration)
- `POST /api/pieces/command-scan` — Execute a 1-Scan Command barcode (`CMD-{MODEL}-{GRADE}` or `CMD-UNDO`)
- `GET /api/pieces/lookup/{barcode}` — Trace a piece by barcode
- `PUT /api/pieces/{barcode}/defect` — Add or update defect reason & notes after scanning (`G2` / `SC`)
- `DELETE /api/pieces/{barcode}` — Delete a piece record
- `POST /api/pieces/clear` — Clear piece history & sequences

#### Reports & Backup
- `GET /api/reports/daily?date=ALL&date_type=qcDate&material=ALL` — Daily QC summary & piece list
- `GET /api/reports/export.xlsx?date=ALL&date_type=qcDate&material=ALL` — Download native 2-sheet Excel workbook
- `GET /api/backup/export` — Export complete JSON backup (models, pieces, sequences, raw materials, batches)
- `POST /api/backup/import` — Restore complete JSON backup

## Project Structure

```text
inspecto/
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app, CORS, security headers & router registration
│   │   ├── config.py                    # Pydantic BaseSettings (.env loader)
│   │   ├── database.py                  # SQLite WAL schema, auto-migrations, seeding & repository CRUD
│   │   ├── services/
│   │   │   └── barcode_service.py       # MMYYDD date encoding, barcode builder & parser
│   │   ├── schemas/
│   │   │   └── qc_schemas.py            # Pydantic v2 request/response models
│   │   └── routes/
│   │       ├── models_router.py         # /api/models CRUD endpoints
│   │       ├── materials_router.py      # /api/materials & /api/batches (archive/details) endpoints
│   │       ├── pieces_router.py         # /api/pieces generate, scan, command-scan, lookup & defect endpoints
│   │       └── reports_router.py        # /api/reports/daily, /export.xlsx & /api/backup endpoints
│   ├── tests/
│   │   └── test_qc_api.py               # Automated pytest suite for QC workflow, 1-scan, materials & archiving
│   ├── seed/
│   │   └── models.json                  # 56 pre-loaded Foam / Memory Foam / Micro Fiber models (EN/AR)
│   ├── data/                            # Local SQLite database directory (gitignored)
│   ├── requirements.txt                 # Python backend dependencies
│   └── Dockerfile                       # Python backend container image
├── frontend/
│   ├── public/
│   │   ├── index.html                   # Main Inspecto QC workspace & modals
│   │   ├── favicon.jpg                  # Custom "I" Viewfinder brand logo & favicon
│   │   ├── css/
│   │   │   └── styles.css               # Dark mode, RTL Arabic support, thermal & A4 print styles
│   │   └── js/
│   │       ├── i18n.js                  # Bilingual English / Arabic (RTL) translation engine
│   │       ├── api.js                   # FastAPI REST client
│   │       └── app.js                   # QC workstation, Code 128 SVG, bulk selection, batches & charts
│   ├── nginx.conf                       # Production Nginx config (static files & /api reverse proxy)
│   └── Dockerfile                       # Nginx 1.27 Alpine frontend container image
├── Docker/
│   ├── docker-compose.dev.yml           # Hybrid dev Nginx reverse proxy container
│   └── Nginx/
│       └── Default.dev.conf             # Dev Nginx routing to host :8006 (API) & :5186 (Frontend)
├── docker-compose.yml                   # Production multi-container stack (+ optional cloudflared)
├── dev.sh                               # One-command hybrid dev startup script
├── dev-stop.sh                          # Clean teardown script for hybrid dev services
└── .env.example                         # Environment variable template
```

## Configuration

See [`.env.example`](.env.example) for all supported environment variables.

| Variable | Description |
| --- | --- |
| `APP_ENV` | Runtime environment (`development` or `production`). |
| `APP_PORT` | External HTTP port exposed by Docker production Nginx (default: `8086`). |
| `PORT_NGINX` | Nginx gateway port used by `./dev.sh` (default: `8086`). |
| `PORT_BACKEND` | Host FastAPI Uvicorn port used by `./dev.sh` (default: `8006`). |
| `PORT_FRONTEND` | Host static frontend port used by `./dev.sh` (default: `5186`). |
| `DB_PATH` | Path to the SQLite database file (default: `./backend/data/inspecto.db` locally, `/app/data/inspecto.db` in Docker). |
| `CORS_ORIGINS` | Comma-separated allow-list of trusted frontend origins. |
| `CLOUDFLARE_TUNNEL_TOKEN` | Optional Cloudflare Zero Trust Tunnel token for HTTPS public exposure. |

## Security & Data Integrity

| Layer | Component | Purpose |
| --- | --- | --- |
| Input Validation | Pydantic v2 (`qc_schemas.py`) & `barcode_service.py` | Strict allow-list validation on dates, grades, categories, lengths, and barcode patterns. |
| SQL Safety | Parameterized `sqlite3` queries (`database.py`) | Zero raw SQL string interpolation of user input; foreign-key cascading enabled (`PRAGMA foreign_keys = ON`). |
| XSS Prevention | Safe DOM construction (`createElement`, `textContent`, `DOMParser`) & HTML escaping | Prevents script injection when rendering piece notes, defect reasons, raw materials, and SVGs. |
| Barcode Privacy | `barcode_service.py` & `printLabels()` | Obfuscates dates (`MMYYDD`), hides readable dates, full grade names, and raw material details from printed labels. |
| Historical Immutability | `piece_barcodes.raw_materials_json` | Snapshots batch raw materials onto each piece so later edits, archiving, or deletions never corrupt traceability records. |
| HTTP Security Headers | FastAPI middleware (`main.py`) | Enforces explicit CORS origins, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy`. |

## Tech Stack

### Backend
- **Python 3.11+** — Core runtime
- **FastAPI 0.115 & Uvicorn** — Async REST API framework and OpenAPI docs
- **Pydantic v2 & pydantic-settings** — Request/response validation and `.env` configuration
- **SQLite3 (WAL mode)** — Embedded relational database with automatic idempotent schema migrations
- **OpenPyXL** — Native multi-sheet `.xlsx` report generation with Arabic UTF-8 support
- **Pytest & HTTPX** — Automated end-to-end API testing

### Frontend
- **HTML5 & Vanilla JavaScript** — Zero-build modular frontend (`i18n.js`, `api.js`, `app.js`)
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
Run the automated `pytest` suite covering `MMYYDD` barcodes, scanning, duplicate blocking, post-scan defect updates, 1-scan commands & undo, raw materials CRUD, production order archiving, order detail drill-down, and Excel exports:

```bash
cd backend
PYTHONPATH=. .venv/bin/pytest -v tests/test_qc_api.py
```

### Frontend Syntax Check
Validate all frontend JavaScript modules with Node.js:

```bash
for f in i18n api app; do
  node --check "frontend/public/js/${f}.js"
done
```

### Health Check & Logs
```bash
# Verify API health
curl -s http://127.0.0.1:8086/api/health

# Inspect hybrid dev logs
tail -f /tmp/inspecto/logs/backend.log

# Inspect Docker production logs
docker compose logs -f backend frontend
```

## Recent Changes

| Date | Change | Details |
| --- | --- | --- |
| 2026-12-23 | **Production Order Archiving & Clickable Order Drill-Down** | Added `is_archived` / `archived_at` lifecycle (`POST /api/batches/{pn}/archive` & `/unarchive`), Active/Archived/All filter pills, `GET /api/batches/{pn}/details`, and clickable Production Order codes across all views opening a full order & related-pieces modal. |
| 2026-12-23 | **Bilingual Arabic / English UI (`i18n.js`)** | Added top-bar language switcher (**English** / **العربية**) with full RTL layout mirroring, `Cairo` Arabic typography, and `localStorage` persistence. |
| 2026-12-23 | **Post-Scan Defect Reason Logging (`G2` / `SC`)** | Added `PUT /api/pieces/{barcode}/defect` and a post-scan Defect Reason modal (select standard reason or type custom reason + note) accessible from the Last Scan Banner, Recent QC Scans, Piece Traceability, Registry, and bulk bars. |
| 2026-12-23 | **Bulk Selection & Select All Across All Tables** | Added row checkboxes, indeterminate **Select All**, and contextual bulk action bars (delete, archive, print/scan, set defect reason, set material/category) to all 5 editable/removable tables. |
| 2026-12-23 | **Arabic Product Names on Barcode Labels** | Updated thermal labels and barcode preview cards to render product names in Arabic (`dir="rtl"`), falling back to English only when no Arabic name exists. |
| 2026-12-23 | **Production Numbers, Raw Materials Library & Privacy-First Barcodes** | Added `raw_materials`, `production_batches`, and `batch_materials` tables + `/api/materials` & `/api/batches` routes, switched barcode dates from `YYMMDD` to `MMYYDD` (`barcode_service.py`), removed readable dates/grade names/materials from printed labels, and snapped raw material formulations onto every piece for scan-time traceability. |
| 2026-12-23 | **Dark Mode Contrast & Label Styling Fixes** | Fixed dark-mode styling for scanner toggle pills, white barcode label cards (`Print` button & status text), and Control Sheet cells/undo banners. |
| 2026-12-22 | **Initial Inspecto QC & 1-Scan Control Sheet Release** | Launched FastAPI + SQLite + Nginx hybrid stack, 56 seeded models, Code 128B generator, USB HID kiosk mode, laminated A4 Control Sheet (`CMD-MODEL-GRADE` / `CMD-UNDO`), and native `.xlsx` reporting. |

## License

This repository does not currently include a standalone `LICENSE` file. All rights are reserved by the repository owner unless a license is added.

## Self-Hosting Guide

### Phase 1: Server Preparation
- Provision a Linux host with Docker and Docker Compose v2 installed.
- Clone the repository and create `.env` from `.env.example`.

### Phase 2: Configure & Launch
```bash
cp .env.example .env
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

- **`./dev.sh: Permission denied`**
  Run `chmod +x dev.sh dev-stop.sh` once, then re-run `./dev.sh`.
- **Thermal printer shows print dialog during 1-Scan Mode**
  Set the thermal printer as your OS default printer and launch Chrome with `--kiosk-printing` (`chrome.exe --kiosk-printing http://localhost:8086`).
- **UI changes not appearing after update**
  Perform a hard refresh (`Ctrl+Shift+R`) to bypass cached CSS/JS assets.
