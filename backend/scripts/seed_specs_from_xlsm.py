#!/usr/bin/env python3
"""CLI bulk seeder for the 4 Product_FullSpec *.xlsm workbooks."""

import argparse
import sys
from pathlib import Path

# Allow running directly as `python backend/scripts/seed_specs_from_xlsm.py <folder>`
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import init_db  # noqa: E402
from app.services.spec_import_service import SpecImportService  # noqa: E402

CATEGORY_MATCHERS = [
    ("matt", "matt"),
    ("pillow", "pillows"),
    ("seat", "seats"),
    ("support", "support"),
]


def _detect_category(filename: str) -> str | None:
    low = filename.lower()
    for token, slug in CATEGORY_MATCHERS:
        if token in low:
            return slug
    return None


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Idempotently import Product_FullSpec *.xlsm workbooks into Inspecto."
    )
    parser.add_argument(
        "folder",
        type=Path,
        help="Directory containing Product_FullSpec Matt/Pillows/Seats/Support .xlsm files",
    )
    args = parser.parse_args()

    folder: Path = args.folder.expanduser().resolve()
    if not folder.exists() or not folder.is_dir():
        print(f"Error: folder not found: {folder}", file=sys.stderr)
        return 1

    init_db()
    service = SpecImportService()

    files = sorted(
        [p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in (".xlsm", ".xlsx") and not p.name.startswith("~$")]
    )
    if not files:
        print(f"No .xlsm/.xlsx files found in {folder}")
        return 0

    print(f"{'Workbook':<36} {'Category':<10} {'Created':>8} {'Updated':>8} {'Photos':>8}")
    print("-" * 76)
    total_created = total_updated = total_photos = 0

    for f in files:
        cat = _detect_category(f.name)
        if not cat:
            print(f"Skipping unrecognized workbook: {f.name}")
            continue
        res = service.import_workbook_path(f, cat)
        total_created += res["modelsCreated"]
        total_updated += res["modelsUpdated"]
        total_photos += res["photosImported"]
        print(
            f"{f.name:<36} {cat:<10} {res['modelsCreated']:>8} {res['modelsUpdated']:>8} {res['photosImported']:>8}"
        )
        for w in res.get("warnings") or []:
            print(f"  [warn] {w}")

    print("-" * 76)
    print(f"{'TOTAL':<47} {total_created:>8} {total_updated:>8} {total_photos:>8}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
