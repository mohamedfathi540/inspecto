"""Barcode formatting, generation, and parsing service (MMYYDD format)."""

import re
from datetime import date
from typing import Any, Dict, Optional

# Barcode format: {MODEL}-{MMYYDD}-{G1|G2|SC}-{SEQ}
BARCODE_RE = re.compile(r"^([A-Z0-9]+)-(\d{6})-(G1|G2|SC)-(\d{3,6})$")
CMD_PRINT_RE = re.compile(r"^CMD-(?:PRINT-)?([A-Z0-9]+)-(G1|G2|SC)$")


def iso_to_mmyydd(iso_date: str) -> str:
    """Convert YYYY-MM-DD to MMYYDD (obfuscated date order for end-user barcodes)."""
    clean = (iso_date or "").strip()
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", clean):
        raise ValueError("Invalid production date format. Expected YYYY-MM-DD")
    yy = clean[2:4]
    mm = clean[5:7]
    dd = clean[8:10]
    # Validate calendar date
    date(int(clean[0:4]), int(mm), int(dd))
    return f"{mm}{yy}{dd}"


def mmyydd_to_iso(mmyydd: str) -> Optional[str]:
    """Convert MMYYDD back to YYYY-MM-DD, returning None if not a valid date."""
    if not mmyydd or len(mmyydd) != 6 or not mmyydd.isdigit():
        return None
    mm = int(mmyydd[0:2])
    yy = int(mmyydd[2:4])
    dd = int(mmyydd[4:6])
    year = 2000 + yy
    try:
        date(year, mm, dd)
    except ValueError:
        return None
    return f"{year:04d}-{mm:02d}-{dd:02d}"


def build_piece_barcode(model_code: str, prod_date: str, grade: str, seq: int) -> str:
    """Build canonical piece barcode string: MODEL-MMYYDD-GRADE-SEQ."""
    mmyydd = iso_to_mmyydd(prod_date)
    return f"{model_code.strip().upper()}-{mmyydd}-{grade.strip().upper()}-{seq:04d}"


def parse_barcode(raw: str) -> Optional[Dict[str, Any]]:
    """Parse MODEL-MMYYDD-GRADE-SEQ into structured components."""
    code = (raw or "").strip().upper()
    m = BARCODE_RE.match(code)
    if not m:
        return None
    mmyydd = m.group(2)
    prod_date = mmyydd_to_iso(mmyydd)
    if not prod_date:
        return None
    return {
        "barcode": code,
        "modelCode": m.group(1),
        "dateToken": mmyydd,
        "prodDate": prod_date,
        "grade": m.group(3),
        "seq": int(m.group(4)),
    }
