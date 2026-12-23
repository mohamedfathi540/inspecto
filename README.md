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

## Screen-Free Shop-Floor Setup (1-Scan Mode)

Operate Inspecto away from the PC using only a **USB HID 1D barcode scanner**, a **thermal label printer**, and a **laminated A4 Control Sheet**—**1 scan per piece**, zero screen clicks, instant silent printing, and voice/beep confirmation.

### 1. Print & Laminate the A4 Control Sheet
1. Open Inspecto and switch to the **Control Sheet** tab.
2. Filter by material (`All`, `Foam`, `Memory Foam`, `Micro Fiber`) or search, and check your active daily models (or click **Select Top 12**).
3. Click **Print Laminated Control Sheet (A4)** to print a clean A4 sheet containing:
   - High-visibility red **UNDO LAST (`CMD-UNDO`)** barcodes at the top and bottom.
   - Side-by-side color-coded Code 128 barcodes for each model:
     - **Green:** `CMD-{MODEL}-G1` (First Grade)
     - **Amber:** `CMD-{MODEL}-G2` (Second Grade)
     - **Red:** `CMD-{MODEL}-SC` (Scrap)
4. Laminate the sheet and mount it next to the QC inspection station.

### 2. Launch Chrome with Silent Thermal Printing
Set your thermal label printer as the default Windows printer, then launch Chrome with `--kiosk-printing` so labels print immediately without showing a print dialog:

```bat
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing http://localhost:8086
```

### 3. Enable Screen-Free Controls
On the **Print & Scan** tab:
- Enable **Screen-Free Kiosk Mode** so the USB scanner is captured globally even if the input box loses focus.
- Keep **Auto-Print on 1-Scan Command** enabled (default) for instant thermal label output.
- Keep **Voice Readout** enabled (default) to hear spoken confirmation (e.g., *"HT101L First Grade"* or *"Undone HT101L"*) alongside distinct audio beeps.

### 4. Shop-Floor Workflow
- **Normal piece:** Scan `CMD-HT101L-G1` on the laminated sheet → Inspecto atomically generates the next unique piece barcode, records it as `SCANNED`, plays a confirmation beep + voice readout, and silently prints the thermal label to stick on the piece.
- **Mistake recovery:** Scan `CMD-UNDO` on the red banner → Inspecto deletes the most recently scanned piece record, plays a descending two-tone undo beep, and speaks *"Undone {MODEL}"*.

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
