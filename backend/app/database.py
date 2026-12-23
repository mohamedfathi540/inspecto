import json
import os
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .config import get_settings

SEED_DIR = Path(__file__).resolve().parent.parent / "seed"
BARCODE_RE = re.compile(r"^([A-Z0-9]+)-(\d{6})-(G1|G2|SC)-(\d{3,6})$")
CMD_PRINT_RE = re.compile(r"^CMD-([A-Z0-9]+)-(G1|G2|SC)$")


def _resolve_db_path() -> str:
    return os.getenv("DB_PATH") or get_settings().DB_PATH


def get_conn() -> sqlite3.Connection:
    db_path = _resolve_db_path()
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS product_models (
            code TEXT PRIMARY KEY,
            material TEXT NOT NULL,
            name_en TEXT NOT NULL,
            name_ar TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS barcode_sequences (
            seq_key TEXT PRIMARY KEY,
            last_seq INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS piece_barcodes (
            barcode TEXT PRIMARY KEY,
            model_code TEXT NOT NULL,
            material TEXT NOT NULL,
            name_en TEXT NOT NULL,
            name_ar TEXT NOT NULL DEFAULT '',
            grade TEXT NOT NULL,
            prod_date TEXT NOT NULL,
            qc_date TEXT,
            qc_time TEXT,
            status TEXT NOT NULL DEFAULT 'PRINTED',
            seq INTEGER NOT NULL,
            defect_reason TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            inspector TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_pieces_qc_date ON piece_barcodes(qc_date);
        CREATE INDEX IF NOT EXISTS ix_pieces_prod_date ON piece_barcodes(prod_date);
        CREATE INDEX IF NOT EXISTS ix_pieces_model ON piece_barcodes(model_code);
        CREATE INDEX IF NOT EXISTS ix_pieces_status ON piece_barcodes(status);
        """
    )
    conn.commit()

    count = cur.execute("SELECT COUNT(*) FROM product_models").fetchone()[0]
    seed_file = SEED_DIR / "models.json"
    if count == 0 and seed_file.exists():
        models = json.loads(seed_file.read_text(encoding="utf-8"))
        for m in models:
            cur.execute(
                """
                INSERT OR IGNORE INTO product_models (code, material, name_en, name_ar)
                VALUES (?, ?, ?, ?)
                """,
                (m["code"].upper(), m["material"], m["nameEn"], m.get("nameAr", "")),
            )
        conn.commit()
    conn.close()


def _row_to_model(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "code": r["code"],
        "material": r["material"],
        "nameEn": r["name_en"],
        "nameAr": r["name_ar"],
    }


def _row_to_piece(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "barcode": r["barcode"],
        "modelCode": r["model_code"],
        "material": r["material"],
        "nameEn": r["name_en"],
        "nameAr": r["name_ar"],
        "grade": r["grade"],
        "prodDate": r["prod_date"],
        "qcDate": r["qc_date"],
        "qcTime": r["qc_time"],
        "status": r["status"],
        "seq": r["seq"],
        "defectReason": r["defect_reason"],
        "notes": r["notes"],
        "inspector": r["inspector"],
        "createdAt": r["created_at"],
    }


def parse_barcode(raw: str) -> Optional[Dict[str, Any]]:
    code = (raw or "").strip().upper()
    m = BARCODE_RE.match(code)
    if not m:
        return None
    yymmdd = m.group(2)
    prod_date = f"20{yymmdd[0:2]}-{yymmdd[2:4]}-{yymmdd[4:6]}"
    return {
        "barcode": code,
        "modelCode": m.group(1),
        "yymmdd": yymmdd,
        "prodDate": prod_date,
        "grade": m.group(3),
        "seq": int(m.group(4)),
    }


def list_models() -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute("SELECT * FROM product_models ORDER BY code").fetchall()
    conn.close()
    return [_row_to_model(r) for r in rows]


def get_model(code: str) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM product_models WHERE code = ?", (code.strip().upper(),)
    ).fetchone()
    conn.close()
    return _row_to_model(row) if row else None


def upsert_model(code: str, material: str, name_en: str, name_ar: str) -> Dict[str, Any]:
    clean_code = re.sub(r"[^A-Z0-9]", "", code.strip().upper())
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO product_models (code, material, name_en, name_ar)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET
            material = excluded.material,
            name_en = excluded.name_en,
            name_ar = excluded.name_ar
        """,
        (clean_code, material, name_en.strip(), name_ar.strip()),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM product_models WHERE code = ?", (clean_code,)).fetchone()
    conn.close()
    return _row_to_model(row)


def delete_model(code: str) -> bool:
    conn = get_conn()
    cur = conn.execute("DELETE FROM product_models WHERE code = ?", (code.strip().upper(),))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted


def generate_batch(
    model_code: str,
    prod_date: str,
    grade: str,
    quantity: int,
    defect_reason: str = "",
    notes: str = "",
    inspector: str = "QC Inspector 1",
) -> List[Dict[str, Any]]:
    model = get_model(model_code)
    if not model:
        raise ValueError(f"Model {model_code} not found")

    yymmdd = prod_date[2:4] + prod_date[5:7] + prod_date[8:10]
    seq_key = f"{model['code']}_{yymmdd}"
    now_iso = datetime.now(timezone.utc).isoformat()

    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT last_seq FROM barcode_sequences WHERE seq_key = ?", (seq_key,)).fetchone()
    last_seq = int(row["last_seq"]) if row else 0

    created: List[Dict[str, Any]] = []
    for _ in range(quantity):
        last_seq += 1
        barcode = f"{model['code']}-{yymmdd}-{grade}-{last_seq:04d}"
        cur.execute(
            """
            INSERT INTO piece_barcodes (
                barcode, model_code, material, name_en, name_ar,
                grade, prod_date, qc_date, qc_time, status,
                seq, defect_reason, notes, inspector, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'PRINTED', ?, ?, ?, ?, ?)
            """,
            (
                barcode,
                model["code"],
                model["material"],
                model["nameEn"],
                model["nameAr"],
                grade,
                prod_date,
                last_seq,
                "" if grade == "G1" else defect_reason,
                "" if grade == "G1" else notes,
                inspector,
                now_iso,
            ),
        )
        created.append(
            {
                "barcode": barcode,
                "modelCode": model["code"],
                "material": model["material"],
                "nameEn": model["nameEn"],
                "nameAr": model["nameAr"],
                "grade": grade,
                "prodDate": prod_date,
                "qcDate": None,
                "qcTime": None,
                "status": "PRINTED",
                "seq": last_seq,
                "defectReason": "" if grade == "G1" else defect_reason,
                "notes": "" if grade == "G1" else notes,
                "inspector": inspector,
                "createdAt": now_iso,
            }
        )

    cur.execute(
        """
        INSERT INTO barcode_sequences (seq_key, last_seq)
        VALUES (?, ?)
        ON CONFLICT(seq_key) DO UPDATE SET last_seq = excluded.last_seq
        """,
        (seq_key, last_seq),
    )
    conn.commit()
    conn.close()
    return created


def scan_piece(raw_barcode: str, inspector: str = "QC Inspector 1") -> Tuple[str, Dict[str, Any]]:
    code = raw_barcode.strip().upper()
    now_local = datetime.now()
    today_iso = now_local.strftime("%Y-%m-%d")
    time_str = now_local.strftime("%H:%M:%S")
    now_utc = datetime.now(timezone.utc).isoformat()

    conn = get_conn()
    cur = conn.cursor()
    existing = cur.execute("SELECT * FROM piece_barcodes WHERE barcode = ?", (code,)).fetchone()
    if existing:
        if existing["status"] == "SCANNED":
            piece = _row_to_piece(existing)
            conn.close()
            return ("duplicate", piece)
        cur.execute(
            """
            UPDATE piece_barcodes
            SET status = 'SCANNED', qc_date = ?, qc_time = ?, inspector = ?
            WHERE barcode = ?
            """,
            (today_iso, time_str, inspector, code),
        )
        conn.commit()
        updated = cur.execute("SELECT * FROM piece_barcodes WHERE barcode = ?", (code,)).fetchone()
        conn.close()
        return ("recorded", _row_to_piece(updated))

    parsed = parse_barcode(code)
    if not parsed:
        conn.close()
        raise ValueError("Invalid barcode format. Expected MODEL-YYMMDD-G1|G2|SC-SEQ")

    model = get_model(parsed["modelCode"])
    material = model["material"] if model else "Foam"
    name_en = model["nameEn"] if model else parsed["modelCode"]
    name_ar = model["nameAr"] if model else ""
    seq_key = f"{parsed['modelCode']}_{parsed['yymmdd']}"

    cur.execute(
        """
        INSERT INTO barcode_sequences (seq_key, last_seq)
        VALUES (?, ?)
        ON CONFLICT(seq_key) DO UPDATE SET last_seq = MAX(last_seq, excluded.last_seq)
        """,
        (seq_key, parsed["seq"]),
    )
    cur.execute(
        """
        INSERT INTO piece_barcodes (
            barcode, model_code, material, name_en, name_ar,
            grade, prod_date, qc_date, qc_time, status,
            seq, defect_reason, notes, inspector, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCANNED', ?, '', 'Scanned directly via barcode', ?, ?)
        """,
        (
            parsed["barcode"],
            parsed["modelCode"],
            material,
            name_en,
            name_ar,
            parsed["grade"],
            parsed["prodDate"],
            today_iso,
            time_str,
            parsed["seq"],
            inspector,
            now_utc,
        ),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM piece_barcodes WHERE barcode = ?", (parsed["barcode"],)).fetchone()
    conn.close()
    return ("auto_registered", _row_to_piece(row))


def lookup_piece(raw_barcode: str) -> Optional[Dict[str, Any]]:
    code = raw_barcode.strip().upper()
    conn = get_conn()
    row = conn.execute("SELECT * FROM piece_barcodes WHERE barcode = ?", (code,)).fetchone()
    conn.close()
    return _row_to_piece(row) if row else None


def execute_command_print(
    model_code: str,
    grade: str,
    prod_date: str,
    inspector: str = "QC Inspector 1",
) -> Dict[str, Any]:
    clean_code = model_code.strip().upper()
    clean_grade = grade.strip().upper()
    if clean_grade not in ("G1", "G2", "SC"):
        raise ValueError(f"Invalid grade {grade}")

    yymmdd = prod_date[2:4] + prod_date[5:7] + prod_date[8:10]
    now_local = datetime.now()
    today_iso = now_local.strftime("%Y-%m-%d")
    time_str = now_local.strftime("%H:%M:%S")
    now_utc = datetime.now(timezone.utc).isoformat()

    conn = get_conn()
    try:
        cur = conn.cursor()
        model_row = cur.execute(
            "SELECT * FROM product_models WHERE code = ?",
            (clean_code,),
        ).fetchone()
        if not model_row:
            raise ValueError(f"Model {clean_code} not found")
        model = _row_to_model(model_row)

        seq_key = f"{model['code']}_{yymmdd}"
        seq_row = cur.execute(
            "SELECT last_seq FROM barcode_sequences WHERE seq_key = ?",
            (seq_key,),
        ).fetchone()
        next_seq = (int(seq_row["last_seq"]) if seq_row else 0) + 1
        barcode = f"{model['code']}-{yymmdd}-{clean_grade}-{next_seq:04d}"

        cur.execute(
            """
            INSERT INTO barcode_sequences (seq_key, last_seq)
            VALUES (?, ?)
            ON CONFLICT(seq_key) DO UPDATE SET last_seq = excluded.last_seq
            """,
            (seq_key, next_seq),
        )
        cur.execute(
            """
            INSERT INTO piece_barcodes (
                barcode, model_code, material, name_en, name_ar,
                grade, prod_date, qc_date, qc_time, status,
                seq, defect_reason, notes, inspector, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCANNED', ?, '', '1-Scan Command Mode', ?, ?)
            """,
            (
                barcode,
                model["code"],
                model["material"],
                model["nameEn"],
                model["nameAr"],
                clean_grade,
                prod_date,
                today_iso,
                time_str,
                next_seq,
                inspector,
                now_utc,
            ),
        )
        conn.commit()
        created_row = cur.execute(
            "SELECT * FROM piece_barcodes WHERE barcode = ?",
            (barcode,),
        ).fetchone()
        return _row_to_piece(created_row)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def undo_last_scanned() -> Optional[Dict[str, Any]]:
    conn = get_conn()
    try:
        cur = conn.cursor()
        row = cur.execute(
            """
            SELECT * FROM piece_barcodes
            WHERE status = 'SCANNED'
            ORDER BY created_at DESC, rowid DESC
            LIMIT 1
            """
        ).fetchone()
        if not row:
            return None
        piece = _row_to_piece(row)
        cur.execute("DELETE FROM piece_barcodes WHERE barcode = ?", (piece["barcode"],))
        conn.commit()
        return piece
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def list_pieces(limit: int = 500) -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM piece_barcodes ORDER BY created_at DESC, rowid DESC LIMIT ?",
        (limit,),
    ).fetchall()
    conn.close()
    return [_row_to_piece(r) for r in rows]


def delete_piece(barcode: str) -> bool:
    conn = get_conn()
    cur = conn.execute("DELETE FROM piece_barcodes WHERE barcode = ?", (barcode.strip().upper(),))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted


def clear_pieces() -> None:
    conn = get_conn()
    conn.execute("DELETE FROM piece_barcodes")
    conn.execute("DELETE FROM barcode_sequences")
    conn.commit()
    conn.close()


def get_daily_report(
    date_val: str = "ALL",
    date_type: str = "qcDate",
    material: str = "ALL",
) -> Dict[str, Any]:
    conn = get_conn()
    clauses = ["status = 'SCANNED'"]
    params: List[Any] = []

    if material != "ALL":
        clauses.append("material = ?")
        params.append(material)

    if date_val != "ALL":
        col = "prod_date" if date_type == "prodDate" else "qc_date"
        clauses.append(f"{col} = ?")
        params.append(date_val)

    sql = f"SELECT * FROM piece_barcodes WHERE {' AND '.join(clauses)} ORDER BY qc_date DESC, qc_time DESC, rowid DESC"
    rows_raw = conn.execute(sql, params).fetchall()
    conn.close()

    pieces = [_row_to_piece(r) for r in rows_raw]
    by_model: Dict[str, Dict[str, Any]] = {}
    for p in pieces:
        m = by_model.setdefault(
            p["modelCode"],
            {
                "code": p["modelCode"],
                "nameEn": p["nameEn"],
                "nameAr": p["nameAr"],
                "material": p["material"],
                "G1": 0,
                "G2": 0,
                "SC": 0,
                "total": 0,
            },
        )
        m[p["grade"]] = m.get(p["grade"], 0) + 1
        m["total"] += 1

    summary_rows = []
    for item in sorted(by_model.values(), key=lambda x: (-x["total"], x["code"])):
        item["yieldPct"] = round((item["G1"] / item["total"]) * 100, 1) if item["total"] > 0 else 0.0
        summary_rows.append(item)

    total_scanned = len(pieces)
    total_g1 = sum(1 for p in pieces if p["grade"] == "G1")
    total_g2 = sum(1 for p in pieces if p["grade"] == "G2")
    total_sc = sum(1 for p in pieces if p["grade"] == "SC")
    yield_pct = round((total_g1 / total_scanned) * 100, 1) if total_scanned > 0 else 0.0

    return {
        "dateFilter": date_val,
        "dateType": date_type,
        "materialFilter": material,
        "totalScanned": total_scanned,
        "totalG1": total_g1,
        "totalG2": total_g2,
        "totalSC": total_sc,
        "yieldPct": yield_pct,
        "rows": summary_rows,
        "pieces": pieces,
    }


def export_backup() -> Dict[str, Any]:
    conn = get_conn()
    seqs = {
        r["seq_key"]: int(r["last_seq"])
        for r in conn.execute("SELECT seq_key, last_seq FROM barcode_sequences")
    }
    conn.close()
    return {
        "models": list_models(),
        "pieces": list_pieces(limit=50000),
        "sequences": seqs,
    }


def import_backup(models: List[Dict[str, Any]], pieces: List[Dict[str, Any]], sequences: Dict[str, int]) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM piece_barcodes")
    cur.execute("DELETE FROM barcode_sequences")
    cur.execute("DELETE FROM product_models")
    for m in models:
        cur.execute(
            "INSERT OR REPLACE INTO product_models (code, material, name_en, name_ar) VALUES (?, ?, ?, ?)",
            (m["code"].upper(), m["material"], m["nameEn"], m.get("nameAr", "")),
        )
    for k, v in sequences.items():
        cur.execute("INSERT OR REPLACE INTO barcode_sequences (seq_key, last_seq) VALUES (?, ?)", (k, int(v)))
    for p in pieces:
        cur.execute(
            """
            INSERT OR REPLACE INTO piece_barcodes (
                barcode, model_code, material, name_en, name_ar,
                grade, prod_date, qc_date, qc_time, status,
                seq, defect_reason, notes, inspector, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                p["barcode"], p["modelCode"], p["material"], p["nameEn"], p.get("nameAr", ""),
                p["grade"], p["prodDate"], p.get("qcDate"), p.get("qcTime"), p["status"],
                int(p["seq"]), p.get("defectReason", ""), p.get("notes", ""), p.get("inspector", ""),
                p.get("createdAt") or datetime.now(timezone.utc).isoformat(),
            ),
        )
    conn.commit()
    conn.close()
