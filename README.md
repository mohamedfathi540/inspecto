# Inspecto

**Inspecto** is a full-stack, multi-module **Internal Factory Operations Platform** built with **FastAPI**, **SQLite (WAL)**, and a modern **React + TypeScript + Vite + Tailwind CSS** SPA. It unifies shop-floor quality control, bilingual ISO 13485 product specifications, multi-section raw materials management, and role-based governance inside a single permission-gated **Factory Hub**.

---

## Core Modules

1. **Factory Hub (`/`)** — Permission-filtered launcher with live KPIs (total models, factory sections, materials, and active Foam Line production batch) and instant switching between modules.
2. **Foam Line QC & Barcode (`/foam-line/*`)**
   - **Screen-Free 1-Scan Command Mode & Auto-Print**: Scan `CMD-<MODEL>-<G1|G2|SC>` (or `CMD-PRINT-<MODEL>-<G1|G2|SC>`) to atomically record a piece, play Web Audio beep feedback, and auto-print its Code-128 thermal label (`--kiosk-printing`), plus `CMD-UNDO` to reverse the last scan.
   - **Printable A4 Control Sheet (`/foam-line/control-sheet`)**: Filter models and print a laminated A4 sheet of `CMD-UNDO` and `G1`/`G2`/`SC` Code-128 command barcodes.
   - **Standard Print & Scan, Box Packing, Traceability & Reports**: Generate/scan piece and box labels, log post-scan defect reasons, trace barcodes to their immutable batch raw-material snapshot, manage/archive production batches, browse the Daily Production Archive, and export native two-sheet `.xlsx` reports.
3. **Product Full Specifications (`/specs`)**
   - **5 Product Categories**: **Mattresses** (`matt`), **Pillows** (`pillows`), **Seats** (`seats`), **Support** (`support`), and **Shoes** (`shoes` — deduplicated medical & diabetic footwear models), sharing the single `product_models` source of truth with Foam Line QC.
   - **Bilingual ISO 13485 Spec Sheets**: 8 structured tabs (*Core & Foam*, *Cover & Sewing*, *Dimensions & QC*, *Packing & Bag*, *ISO 13485 & Care*, *Categorized BOM*, *Process & QC Flowchart*, and *Brochures & Boxes*), inline edit mode, and `@media print` spec sheet layout.
   - **Versioned Brand Brochures & Boxes (HT & MAX)**: Dual-brand (`HT` & `MAX`) and dual-document (`Brochures` / `برشور` & `Boxes / Cartons` / `كراتين`) PDF manager with:
     - Automatic **WebP cover preview** (~60 KB), **150-DPI compressed screen PDF** (~95% smaller for instant inline Quick View), **SHA-256 deduplication**, and strict **`%%EOF` integrity validation** (rejects truncated/corrupted PDFs).
     - **Option-B storage**: keeps the print-ready original for the latest active version and automatically prunes superseded originals on version update (or deletes all unreferenced files from disk on brochure deletion).
     - **Real-time upload & download progress bars** (`%` and `MB / total MB`), drag-and-drop version updates, expandable **Version History** (view / restore / delete), catalog `HT PDF` / `MAX PDF` badges, and a resumable 10GB+ CLI folder importer.
   - **Categorized Product BOM View**: Linked materials are grouped into color-coded inspector cards by product part (*Foam Piece / Core*, *Outer Cover*, *Inner Cover*, *Bag Packing*, *Packaging & Brochure*, plus footwear stages for Shoes) with one-click part filter pills.
   - **Visual Process & QC Flowchart Creator**: Per-product, per-part flowcharts (*Foam Injection*, *Outer Cover*, *Inner Cover*, *Bag Packing*, *Final Packing*, and 5 *Shoes* stages) with step numbering, 5 node types (`Start`, `Process`, `QC Inspection`, `Decision`, `Finish`), inline quick-add (`Enter`), 1-click **Arabic Standard Flow** templates, **Copy From Product** (including photos), up/down reordering, and **step reference photos** (click, drag-and-drop, or `Ctrl+V` paste + lightbox zoom).
   - **Optimized Multi-Photo Gallery & `.xlsm` Bulk Importer**: Upload/manage multiple photos per model with Pillow validation and automatic **WebP optimization** (max 1200px, EXIF-aware), immutable browser caching (`max-age=31536000, immutable`), lazy grid loading (`loading="lazy" decoding="async"`), and `.xlsm`/`.xlsx` bulk import via UI or CLI.
4. **4-Section Factory Materials Master (`/materials`)**
   - Schema-driven, extensible catalog across **Foam Injection** *(live-synced with Foam Line QC batches)*, **Sewing Line**, **Shoes Line**, and **Packaging & General** — plus open custom key-value attributes and configurable section schemas (`sections:manage`).
   - **Usage-Based Material Isolation**: Materials within each section are categorized and grouped into dedicated cards with filter pills (e.g., isolating *Outer Cover*, *Inner Cover*, and *Bag Packing* materials inside Sewing Line; *Foam Chemicals*, *Cooling Gel*, *Mold Release*, and *Microfiber* inside Foam Injection; *Uppers*, *Linings*, *Soles*, *Fasteners*, *Adhesives*, and *Packaging* inside Shoes Line).
   - Deleting a material referenced by an existing production batch is blocked with `409 Conflict` to protect barcode traceability.
5. **Incoming Material Inspection — IQC (`/iqc`)**
   - **Per-Material Approve & Reject Specs**: Dedicated **Specs to Approve** (acceptance criteria), **Specs to Reject** (rejection criteria), sampling plan, required tools, storage conditions, and controlled document code (`IQC-FRM-<CODE>` + Revision) for every raw material across all 4 factory sections.
   - **Unique Step-by-Step Inspection Checklist ("How to Check")**: Editable per-material checklist explaining exact test methods, tools/gauges, pass criteria, and fail criteria — plus 1-click **Auto-Generate** (single material or bulk for all missing materials) tailored to each material's section, sub-category, and known specs.
   - **Live Incoming Lot Inspection & History**: Log incoming deliveries (Supplier, Lot #, PO #, Received/Inspected Qty, Pass/Fail/N/A per check point, Measured Values, and `APPROVED` / `CONDITIONAL` / `REJECTED` decision).
   - **Printable & Exportable Forms**: Print blank A4 Material Checklist Forms and completed Inspection Reports via the clean print window (`printHtmlInCleanFrame`), and export both individual material checklist forms and the full inspection log to native `.xlsx` spreadsheets.
6. **Admin & Governance (`/admin/*`)**
   - Internal username/password authentication (no self-registration) using `bcrypt` + HS256 JWT with live DB verification and instant `token_version` revocation.
   - **5 Role Presets** (`admin`, `supervisor`, `operator`, `warehouse`, `viewer`) + **20 granular permissions** enforced on both FastAPI endpoints and React UI (`<Can>` & `<PermissionRoute>`).
   - **Append-Only Activity Audit Log** with actor/action filtering and CSV export.
7. **Workspace Preferences & UX Performance**
   - Unified topbar pill with **English / العربية (RTL)** toggle, **Scanner Beep Audio** toggle, **Dark / Light Mode** toggle (with balanced semantic contrast and consistent **Inter + Cairo** Arabic typography in both languages), and JSON Database Backup/Restore.
   - **Global Scroll Restoration (`ScrollManager`)**: Returning via browser Back or in-app Back buttons restores your exact previous scroll position across all pages.
   - **Instant Navigation**: Hover/focus prefetching on catalog cards, 60s TanStack Query caching, and deferred BOM materials fetching eliminate loading flashes.

---

## Architecture

```mermaid
flowchart TB
    subgraph Frontend["Frontend SPA (React + TypeScript + Vite + Tailwind)"]
        Hub["Factory Hub (/)"]
        Shell["AppShell (Module Switcher + EN/AR RTL + Beep + Dark Mode)"]
        FoamUI["Foam Line QC (/foam-line/*)"]
        SpecsUI["Product Full Specs (/specs/*)"]
        MatsUI["4-Section Materials (/materials)"]
        AdminUI["Admin Users & Audit Log (/admin/*)"]
        State["Zustand authStore + TanStack Query + Axios apiClient"]
    end

    subgraph Proxy["Reverse Proxy (Nginx 1.27 Alpine)"]
        Nginx["Nginx Gateway (:8086) — SPA fallback + 250MB streaming upload limit"]
    end

    subgraph Backend["Layered FastAPI Backend (backend/app/)"]
        Routes["Routers: auth / admin / specs / materials / models / pieces / boxes / reports"]
        Schemas["Pydantic v2 Schemas (auth / audit / qc / spec / material / flowchart / brochure)"]
        Ctrls["Controllers (Auth / Admin / Audit / Spec / Material / Flowchart / Brochure)"]
        Services["Services: barcode_service + spec_import_service + image_optimizer (WebP) + brochure_optimizer (PyMuPDF)"]
        Repos["Repositories: user / audit_log / spec / material / flowchart / brochure"]
        DB["SQLite WAL DB (product_models, raw_materials, specs, photos, sections, BOM, flowcharts, brochures)"]
        Media["Persistent Uploads Volume (backend/data/uploads/products/, flowcharts/, brochures/)"]
    end

    Hub --> Shell
    Shell --> FoamUI & SpecsUI & MatsUI & AdminUI
    FoamUI & SpecsUI & MatsUI & AdminUI --> State
    State -- "Bearer JWT" --> Nginx --> Routes
    Routes --> Schemas --> Ctrls
    Ctrls --> Services
    Ctrls --> Repos --> DB
    Services --> Media
```

---

## Project Structure

```text
inspecto/
├── backend/
│   ├── app/
│   │   ├── config.py                     # Settings (DB_PATH, UPLOAD_DIR, MAX_UPLOAD_MB, JWT)
│   │   ├── database.py                   # SQLite WAL schema, migrations & default seeds
│   │   ├── main.py                       # FastAPI app, security headers, /api/v1/media & routers
│   │   ├── helpers/
│   │   │   ├── permissions.py            # 5 roles + 18 granular permissions
│   │   │   ├── audit_actions.py          # Append-only AuditAction enum
│   │   │   ├── image_optimizer.py        # Pillow WebP optimizer (max 1200px, EXIF transpose)
│   │   │   └── brochure_optimizer.py     # PyMuPDF PDF validator (%%EOF), WebP preview & 150-DPI compressor
│   │   ├── schemas/                      # Pydantic v2 schemas (qc, auth, audit, spec, material, flowchart, brochure)
│   │   ├── models/                       # SQLite repositories (user, audit_log, spec, material, flowchart, brochure)
│   │   ├── controllers/                  # Business logic + audit logging + RBAC (incl. flowchart & brochure)
│   │   ├── services/
│   │   │   ├── barcode_service.py        # Piece & 1-Scan command barcode parser/builder
│   │   │   └── spec_import_service.py    # Idempotent .xlsm/.xlsx bilingual spec & WebP photo importer
│   │   └── routes/                       # FastAPI routers (auth, admin, specs+flowchart+brochures, materials, qc)
│   ├── scripts/
│   │   ├── seed_specs_from_xlsm.py       # CLI bulk importer for Product_FullSpec_*.xlsm
│   │   ├── seed_boms_from_xlsx.py        # Idempotent HT Medical Master_BOM importer, Shoes seeder & spec backfill
│   │   ├── seed_standard_flowcharts.py   # Idempotent Arabic standard flowchart seeder for all products
│   │   ├── optimize_existing_photos.py   # One-time/idempotent WebP optimizer for uploaded product photos
│   │   └── import_brochures_from_folder.py # Resumable 10GB+ HT/MAX brochure & box PDF importer (name + code matching)
│   ├── seed/models.json                  # Initial Foam Line models seed
│   └── tests/
│       ├── test_qc_api.py                # Foam Line QC, batches, boxes & RBAC tests
│       └── test_v3_platform_api.py       # Specs, WebP photos, XLSM, 4-section materials, BOM, flowchart & brochure tests
├── frontend/
│   ├── index.html                        # Vite SPA entry
│   ├── vite.config.ts                    # Vite config + /api proxy (:8006)
│   ├── Dockerfile                        # Multi-stage Node 20 -> Nginx 1.27 build
│   ├── nginx.conf                        # SPA try_files + /api proxy + 250MB streaming upload limit
│   ├── public/                           # Brand logo assets (favicon.svg, favicon.jpg)
│   └── src/
│       ├── api/                          # Axios client + specs/flowchart/brochures, materials, foamLine, admin APIs
│       ├── stores/authStore.ts           # Zustand persisted auth, locale (EN/AR), theme & beep
│       ├── components/
│       │   ├── auth/Can.tsx              # Declarative RBAC UI gating
│       │   ├── common/Code128Barcode.tsx # Pure TypeScript SVG Code-128 renderer
│       │   ├── layout/                   # AppShell, ProtectedRoute, PermissionRoute, ScrollManager
│       │   ├── specs/                    # ImportXlsmModal, ProductFlowchartTab, ProductBrochuresTab
│       │   └── materials/                # MaterialFormModal, SectionConfigModal
│       └── pages/
│           ├── FactoryHubPage.tsx        # First Layout (/)
│           ├── foam/                     # Workstation & 1-Scan, Boxes, Traceability, Batches, Reports, Control Sheet
│           ├── specs/                    # SpecsOverviewPage (5 categories + prefetch), ProductSpecDetailPage (8 tabs)
│           ├── materials/                # MaterialsMasterPage (4 sections grouped by usage category)
│           └── admin/                    # AdminUsersPage, AdminAuditLogsPage
├── Docker/                               # Dev Nginx gateway & docker-compose.dev.yml
├── docker-compose.yml                    # Production multi-container stack
├── dev.sh / dev-stop.sh                  # One-command hybrid dev launcher & stop script
└── .env.example                          # Environment template
```

---

## Quick Start

### Prerequisites
- **Python 3.11+**
- **Node.js 20+** and **npm**
- **Docker** & **Docker Compose (v2+)**

### 1. Configure Environment

```bash
cp .env.example .env
# Generate a strong JWT_SECRET (>= 32 chars) and set INITIAL_ADMIN_PASSWORD in .env
python3 -c "import secrets; print(secrets.token_hex(32))"
```

### 2. Hybrid Local Development (`./dev.sh`)

```bash
chmod +x dev.sh dev-stop.sh
./dev.sh
```

This starts:
- **Nginx Gateway**: `http://localhost:8086`
- **FastAPI Backend (`uvicorn --reload`)**: `http://localhost:8006` (Docs at `/docs`)
- **Vite React Dev Server (HMR)**: `http://localhost:5186`

Stop all dev services with:

```bash
./dev-stop.sh
```

### 3. Production Deployment (Docker Compose)

```bash
docker compose up -d --build
```

Production mounts a persistent Docker volume (`inspecto_data:/app/data`) storing both `inspecto.db` and `/app/data/uploads/` across restarts.

### 4. Bulk-Importing Specs, BOMs, Flowcharts & Optimizing Photos

```bash
# 1) Import Product_FullSpec_*.xlsm workbooks
backend/.venv/bin/python backend/scripts/seed_specs_from_xlsm.py /path/to/xlsm/folder

# 2) Import HT Medical Master_BOM (deduplicated products + Shoes + categorized materials + missing spec backfill)
backend/.venv/bin/python backend/scripts/seed_boms_from_xlsx.py "HT Medical M.BOM Semi.xlsx"

# 3) Seed standard Arabic process flowcharts for all products (inner cover only where applicable)
backend/.venv/bin/python backend/scripts/seed_standard_flowcharts.py

# 4) Optimize any legacy uploaded product photos to WebP (max 1200px)
backend/.venv/bin/python backend/scripts/optimize_existing_photos.py

# 5) Preview & bulk-import large (10GB+) HT & MAX brochure/box PDF folders (resumable, low-RAM)
#    (Brochures/ and backend/data/ are git-ignored; transfer via scp/WinSCP/rsync)
backend/.venv/bin/python backend/scripts/import_brochures_from_folder.py Brochures --dry-run
backend/.venv/bin/python backend/scripts/import_brochures_from_folder.py Brochures --move
```

*(You can also import individual `.xlsm` workbooks anytime from **Product Specs → Import .xlsm Workbook** with `specs:manage` permission.)*

---

## RBAC Permissions Overview

| Group | Permission Keys |
| :--- | :--- |
| **QC Inspection** | `workstation:view`, `scan:create`, `scan:delete` |
| **Warehouse Packing** | `boxes:view`, `boxes:manage` |
| **Traceability & Reports** | `lookup:view`, `reports:view`, `reports:export` |
| **Product Specifications** | `specs:view`, `specs:manage` |
| **Materials Master** | `materials:view`, `materials:manage`, `sections:manage` |
| **Master Data & Setup** | `models:view`, `models:manage`, `control_sheet:view` |
| **Administration** | `backup:manage`, `users:manage` |

---

## Testing & Verification

```bash
# Backend API, RBAC, XLSM & Security test suite
cd backend && PYTHONPATH=. .venv/bin/pytest -v

# Frontend TypeScript check & production build
cd frontend && npm run build
```
