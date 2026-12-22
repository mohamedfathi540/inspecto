# Inspecto — Production Line QC Barcode & Traceability System

**Inspecto** is a production-ready Quality Control (QC) barcode printing, USB scanner logging, piece-level traceability, and end-of-day Excel reporting platform built for foam mold-injection lines. Architected on the **Nestor** design system and hybrid Docker + FastAPI + Nginx stack.

## Key Capabilities

- **Unique Per-Piece Code 128 Barcodes**: Every piece receives a scannable 1D Code 128 barcode formatted as:
  `{MODEL}-{YYMMDD}-{GRADE}-{SEQ}` (e.g., `HT101L-261222-G1-0001`).
- **3 Embedded QC Grades**: First Grade (`G1`), Second Grade (`G2`), and Scrap (`SC`) encoded directly inside each piece barcode, with defect reason tracking for `G2` and `SC`.
- **Pre-Loaded START Database (56 Models)**: Includes all Foam (21), Memory Foam (33), and Micro Fiber (2) models with bilingual English/Arabic names (`backend/seed/models.json`), automatically seeded on first boot.
- **USB HID Scanner Ready**: Plug-and-play with standard 1D supermarket barcode scanners (typing + `Enter`), audio beep feedback, and duplicate-scan protection.
- **Instant Piece Traceability**: Scan any piece barcode at any time to retrieve Production Date, QC Inspect Date & Time, Model Number, Material, Grade, and Inspector.
- **End-of-Day Native Excel (`.xlsx`) Reports**: Two-sheet workbook (**Daily Model Summary** + **Scanned Pieces Log**) with auto-sized columns, totals row, and full Arabic UTF-8 support—works across all Windows regional locales.

## Repository Structure

```text
inspecto/
├── docker-compose.yml              # Production stack (FastAPI + SQLite volume + Nginx on :8086)
├── Docker/
│   ├── docker-compose.dev.yml      # Hybrid dev Nginx gateway (:8086)
│   └── Nginx/Default.dev.conf      # Dev reverse proxy -> :8006 (API) & :5186 (Frontend)
├── dev.sh / dev-stop.sh            # Hybrid local dev launcher & teardown scripts
├── .env.example                    # Environment configuration template
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── seed/models.json            # 56 START product models
│   ├── app/
│   │   ├── main.py                 # FastAPI entrypoint & security headers
│   │   ├── config.py               # Pydantic Settings (.env loader)
│   │   ├── database.py             # SQLite WAL engine + auto-seed + queries
│   │   ├── schemas/qc_schemas.py   # Pydantic v2 request/response schemas
│   │   └── routes/                 # models_router, pieces_router, reports_router
│   └── tests/test_qc_api.py        # Automated pytest workflow verification
└── frontend/
    ├── Dockerfile                  # Nginx 1.27 Alpine static + API proxy
    ├── nginx.conf
    └── public/
        ├── index.html
        ├── favicon.svg
        ├── css/styles.css
        └── js/
            ├── api.js              # FastAPI REST client
            └── app.js              # Barcode generator, scanner, charts & UI
```

## Quick Start (Production with Docker)

```bash
cp .env.example .env
docker compose up -d --build
```

Open **http://localhost:8086** (isolated from Nestor on `:8085` and RxTract).
Interactive API docs are available at **http://localhost:8086/docs**.

## Hybrid Local Development

```bash
chmod +x dev.sh dev-stop.sh
./dev.sh
# When finished:
./dev-stop.sh
```

## Running Backend Tests

```bash
cd backend
pytest -v
```

## Publishing to GitHub

```bash
cd inspecto
git init
git add .
git commit -m "feat: initial Inspecto QC barcode and traceability system"
git branch -M main
git remote add origin https://github.com/<your-username>/inspecto.git
git push -u origin main
```
