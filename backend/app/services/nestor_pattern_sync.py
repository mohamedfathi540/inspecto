"""Live read-only sync of 1:1 SVG cutting patterns from Nestor's SQLite database.

Watches Nestor's SQLite database file (and its -wal journal) for modifications,
generates sanitized 1:1 solo and whole-unit SVG files for every mapped product,
and keeps Inspecto's `product_patterns` table automatically in sync without
ever modifying Nestor's database or touching manually uploaded Inspecto patterns.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import re
import sqlite3
import threading
import uuid
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from ..config import get_settings
from ..controllers.pattern_controller import sanitize_svg_bytes
from ..database import get_conn, resolve_upload_dir

logger = logging.getLogger("inspecto.nestor_sync")

SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)

GENERATOR_VERSION = "nestor-svg-v1"

_sync_lock = threading.Lock()
_last_db_signature: Optional[Tuple[Tuple[int, int], Tuple[int, int]]] = None
_last_sync_status: Dict[str, Any] = {
    "enabled": True,
    "nestorDbPath": "",
    "nestorDbAvailable": False,
    "lastCheckedAt": None,
    "lastSyncedAt": None,
    "lastError": None,
    "stats": {
        "nestorPatterns": 0,
        "syncedModels": 0,
        "inserted": 0,
        "updated": 0,
        "deleted": 0,
        "unchanged": 0,
        "unmappedProducts": [],
    },
}


def _norm_ar(raw: str) -> str:
    s = (raw or "").replace("\u200b", "").replace("\u200c", "").replace("\ufeff", "").strip().lower()
    for src, dst in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه")):
        s = s.replace(src, dst)
    s = re.sub(r"[\s_\-]+", " ", s).strip()
    return s


# Explicit product/family & bag mapping rules from Nestor product name -> Inspecto model codes.
# Direct model code extraction also runs automatically for any new codes added in Nestor.
EXPLICIT_PRODUCT_MAP: Dict[str, List[str]] = {
    "ht201": ["HT201L", "HT201S"],
    "ht209": ["HT209", "HTG209"],
    "ht213 ht203": ["HT213", "HT203", "HTG213"],
    "ht216": ["HT216", "HT206"],
    "ht312 ht302": ["HT312", "HT302"],
    "rc901l": ["RC901"],
    # Bag patterns (شنطة التعبئة)
    "شنطه بواسير حديثه": ["HT202"],
    "شنطه بواسير حديثه مشمع شنط": ["HT202"],
    "شنطه بواسير كبيره": ["HT201L", "HT211L"],
    "شنطه بوتكس": ["HT106"],
    "شنطه رقبه سفر": ["HT401", "HT402"],
    "شنطه شيت مربع": ["HT205", "HT215", "HTG215"],
    "شنطه شيت مربع مشمع شنط": ["HT205", "HT215", "HTG215"],
    "شنطه عصعص": ["HT204"],
    "شنطه مخده صغيره": ["HT101S"],
    "شنطه مخده كبيره": ["HT101L", "HTG101L"],
    "شنطه مخده ميكي": ["HT101KM"],
    "شنطه مخده وسط": ["HT101M", "HTG101M"],
    "شنطه مسند وسط": ["HT302", "HT312"],
    "شنطه منحدر اطفال": ["HT103K", "HT103MK"],
    "شنطه نص دائري": ["HT231"],
}


def _resolve_model_codes(
    nestor_product: str,
    known_codes_desc: List[str],
    known_set: set[str],
) -> List[str]:
    norm = _norm_ar(nestor_product)
    if norm in EXPLICIT_PRODUCT_MAP:
        valid = [c for c in EXPLICIT_PRODUCT_MAP[norm] if c in known_set]
        if valid:
            return valid

    # Dynamic multi-code extraction (e.g. "HT213-HT203", "HT102", "HT105U")
    upper = (nestor_product or "").strip().upper()
    tokens = [re.sub(r"[^A-Z0-9_]", "", t) for t in re.split(r"[\s/\-,()]+", upper) if t]
    matched: List[str] = []
    for tok in tokens:
        if tok in known_set and tok not in matched:
            matched.append(tok)
    if matched:
        return matched

    # Substring fallback for compact codes like "RC901L" -> "RC901"
    compact = re.sub(r"[^A-Z0-9]", "", upper)
    for code in known_codes_desc:
        if len(code) >= 4 and code in compact and code not in matched:
            matched.append(code)
            break
    return matched


def _is_bag_pattern(product: str, fabric: str) -> bool:
    combined = _norm_ar(f"{product} {fabric}")
    return "شنط" in combined or "مشمع" in combined


def _parse_poly_points(poly_json: str, width_cm: float, height_cm: float) -> List[Tuple[float, float]]:
    """Convert Nestor normalized [0..1] polygon points to cm coordinates."""
    try:
        raw = json.loads(poly_json or "[]")
    except (ValueError, TypeError):
        raw = []
    pts: List[Tuple[float, float]] = []
    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, (list, tuple)) and len(item) >= 2:
                try:
                    x = float(item[0]) * width_cm
                    y = float(item[1]) * height_cm
                    pts.append((x, y))
                except (ValueError, TypeError):
                    continue
    if len(pts) < 3:
        pts = [(0.0, 0.0), (width_cm, 0.0), (width_cm, height_cm), (0.0, height_cm)]
    return pts


def _points_to_path_d(pts: List[Tuple[float, float]], dx: float = 0.0, dy: float = 0.0) -> str:
    if not pts:
        return ""
    parts = [f"M {pts[0][0] + dx:.3f} {pts[0][1] + dy:.3f}"]
    for x, y in pts[1:]:
        parts.append(f"L {x + dx:.3f} {y + dy:.3f}")
    parts.append("Z")
    return " ".join(parts)


def _add_direction_arrow(parent: ET.Element, x: float, y: float, w: float, h: float, direction: str) -> None:
    d = (direction or "").strip().lower()
    if d not in ("up", "down", "left", "right"):
        return
    cx = x + w / 2.0
    cy = y + h / 2.0
    span = max(1.5, min(w, h) * 0.18)
    head = span * 0.35
    if d == "up":
        x1, y1, x2, y2 = cx, cy + span / 2, cx, cy - span / 2
        arrow = f"M {x2 - head:.2f} {y2 + head:.2f} L {x2:.2f} {y2:.2f} L {x2 + head:.2f} {y2 + head:.2f}"
    elif d == "down":
        x1, y1, x2, y2 = cx, cy - span / 2, cx, cy + span / 2
        arrow = f"M {x2 - head:.2f} {y2 - head:.2f} L {x2:.2f} {y2:.2f} L {x2 + head:.2f} {y2 - head:.2f}"
    elif d == "left":
        x1, y1, x2, y2 = cx + span / 2, cy, cx - span / 2, cy
        arrow = f"M {x2 + head:.2f} {y2 - head:.2f} L {x2:.2f} {y2:.2f} L {x2 + head:.2f} {y2 + head:.2f}"
    else:
        x1, y1, x2, y2 = cx - span / 2, cy, cx + span / 2, cy
        arrow = f"M {x2 - head:.2f} {y2 - head:.2f} L {x2:.2f} {y2:.2f} L {x2 - head:.2f} {y2 + head:.2f}"

    ET.SubElement(
        parent,
        f"{{{SVG_NS}}}line",
        {
            "x1": f"{x1:.2f}",
            "y1": f"{y1:.2f}",
            "x2": f"{x2:.2f}",
            "y2": f"{y2:.2f}",
            "stroke": "#2563eb",
            "stroke-width": "0.18",
            "stroke-linecap": "round",
        },
    )
    ET.SubElement(
        parent,
        f"{{{SVG_NS}}}path",
        {
            "d": arrow,
            "fill": "none",
            "stroke": "#2563eb",
            "stroke-width": "0.18",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
        },
    )


def build_solo_pattern_svg(row: Dict[str, Any], model_code: str) -> bytes:
    w = max(0.5, float(row["width_cm"] or 1.0))
    h = max(0.5, float(row["height_cm"] or 1.0))
    pad = 0.4
    vw = w + pad * 2
    vh = h + pad * 2
    pts = _parse_poly_points(row["poly_json"], w, h)

    svg = ET.Element(
        f"{{{SVG_NS}}}svg",
        {
            "width": f"{vw:.2f}cm",
            "height": f"{vh:.2f}cm",
            "viewBox": f"0 0 {vw:.2f} {vh:.2f}",
            "data-source": "nestor-live-sync",
            "data-product": model_code,
            "data-part-id": str(row["id"]),
            "data-part-name": str(row["name"]),
            "data-fabric": str(row["fabric"]),
            "data-qty-per-unit": str(row["qty_per_unit"]),
            "data-orientation": str(row["orientation"]),
            "data-width-cm": f"{w:.2f}",
            "data-height-cm": f"{h:.2f}",
        },
    )
    title_el = ET.SubElement(svg, f"{{{SVG_NS}}}title")
    title_el.text = f"{model_code} — {row['id']} ({w:.1f} × {h:.1f} cm, qty {row['qty_per_unit']}/unit)"

    ET.SubElement(
        svg,
        f"{{{SVG_NS}}}path",
        {
            "id": str(row["id"]),
            "d": _points_to_path_d(pts, dx=pad, dy=pad),
            "fill": "#eff6ff",
            "fill-opacity": "0.35",
            "stroke": "#0f172a",
            "stroke-width": "0.18",
            "stroke-linejoin": "round",
            "stroke-linecap": "round",
        },
    )
    _add_direction_arrow(svg, pad, pad, w, h, str(row.get("direction_mark") or ""))

    raw = ET.tostring(svg, encoding="utf-8", xml_declaration=True)
    return sanitize_svg_bytes(raw)


def build_whole_unit_svg(rows: List[Dict[str, Any]], model_code: str) -> bytes:
    """Pack all parts (repeated by qty_per_unit) into a 1:1 shelf-packed sheet with 10x10cm scale check."""
    gap = 1.5
    margin = 1.5
    header_h = 3.5

    instances: List[Tuple[Dict[str, Any], int, float, float, List[Tuple[float, float]]]] = []
    for r in rows:
        w = max(0.5, float(r["width_cm"] or 1.0))
        h = max(0.5, float(r["height_cm"] or 1.0))
        qty = max(1, int(r["qty_per_unit"] or 1))
        pts = _parse_poly_points(r["poly_json"], w, h)
        for copy_idx in range(1, qty + 1):
            instances.append((r, copy_idx, w, h, pts))

    # Sort tallest first for compact shelf packing
    instances.sort(key=lambda it: (-it[3], -it[2]))
    max_part_w = max((it[2] for it in instances), default=30.0)
    shelf_max_w = max(120.0, max_part_w + 14.0)

    placements: List[Tuple[float, float, Dict[str, Any], int, float, float, List[Tuple[float, float]]]] = []
    cur_x = margin
    cur_y = margin + header_h
    row_h = 0.0
    used_w = 0.0

    for r, copy_idx, w, h, pts in instances:
        if cur_x > margin and (cur_x + w + margin) > shelf_max_w:
            cur_x = margin
            cur_y += row_h + gap
            row_h = 0.0
        placements.append((cur_x, cur_y, r, copy_idx, w, h, pts))
        used_w = max(used_w, cur_x + w)
        cur_x += w + gap
        row_h = max(row_h, h)

    total_w = max(used_w + margin, 30.0)
    # Reserve space for 10x10cm scale box at the bottom
    scale_y = cur_y + row_h + gap
    total_h = scale_y + 10.0 + margin

    svg = ET.Element(
        f"{{{SVG_NS}}}svg",
        {
            "width": f"{total_w:.2f}cm",
            "height": f"{total_h:.2f}cm",
            "viewBox": f"0 0 {total_w:.2f} {total_h:.2f}",
            "data-source": "nestor-live-sync",
            "data-product": model_code,
            "data-sheet-type": "whole-unit",
            "data-unique-parts": str(len(rows)),
            "data-total-cuts": str(len(instances)),
        },
    )
    title_el = ET.SubElement(svg, f"{{{SVG_NS}}}title")
    title_el.text = f"{model_code} — Whole Unit 1:1 ({len(rows)} parts, {len(instances)} cuts)"

    # Sheet header
    hdr = ET.SubElement(
        svg,
        f"{{{SVG_NS}}}text",
        {
            "x": f"{margin:.2f}",
            "y": f"{margin + 1.8:.2f}",
            "font-family": "sans-serif",
            "font-size": "1.6",
            "font-weight": "bold",
            "fill": "#0f172a",
        },
    )
    hdr.text = f"{model_code} — Whole Unit 1:1 ({len(rows)} unique parts / {len(instances)} cuts)"

    for px, py, r, copy_idx, w, h, pts in placements:
        g = ET.SubElement(svg, f"{{{SVG_NS}}}g")
        ET.SubElement(
            g,
            f"{{{SVG_NS}}}path",
            {
                "d": _points_to_path_d(pts, dx=px, dy=py),
                "fill": "#eff6ff",
                "fill-opacity": "0.35",
                "stroke": "#0f172a",
                "stroke-width": "0.18",
                "stroke-linejoin": "round",
                "stroke-linecap": "round",
            },
        )
        _add_direction_arrow(g, px, py, w, h, str(r.get("direction_mark") or ""))
        lbl = ET.SubElement(
            g,
            f"{{{SVG_NS}}}text",
            {
                "x": f"{px + w / 2.0:.2f}",
                "y": f"{py + h / 2.0:.2f}",
                "text-anchor": "middle",
                "dominant-baseline": "central",
                "font-family": "sans-serif",
                "font-size": f"{max(0.7, min(1.4, min(w, h) * 0.14)):.2f}",
                "fill": "#1e293b",
            },
        )
        suffix = f" #{copy_idx}" if int(r["qty_per_unit"] or 1) > 1 else ""
        lbl.text = f"{r['id']}{suffix} ({w:.1f}×{h:.1f}cm)"

    # 10x10 cm scale reference square
    ET.SubElement(
        svg,
        f"{{{SVG_NS}}}rect",
        {
            "x": f"{margin:.2f}",
            "y": f"{scale_y:.2f}",
            "width": "10.00",
            "height": "10.00",
            "fill": "none",
            "stroke": "#dc2626",
            "stroke-width": "0.15",
            "stroke-dasharray": "0.5 0.3",
        },
    )
    sc_txt = ET.SubElement(
        svg,
        f"{{{SVG_NS}}}text",
        {
            "x": f"{margin + 5.0:.2f}",
            "y": f"{scale_y + 5.2:.2f}",
            "text-anchor": "middle",
            "font-family": "sans-serif",
            "font-size": "1.1",
            "font-weight": "bold",
            "fill": "#dc2626",
        },
    )
    sc_txt.text = "10 × 10 cm"

    raw = ET.tostring(svg, encoding="utf-8", xml_declaration=True)
    return sanitize_svg_bytes(raw)


def _compute_part_hash(row: Dict[str, Any], model_code: str) -> str:
    payload = {
        "v": GENERATOR_VERSION,
        "model": model_code,
        "id": row["id"],
        "name": row["name"],
        "product": row["product"],
        "fabric": row["fabric"],
        "w": round(float(row["width_cm"] or 0), 4),
        "h": round(float(row["height_cm"] or 0), 4),
        "qty": int(row["qty_per_unit"] or 1),
        "orient": row["orientation"],
        "dir": row.get("direction_mark") or "",
        "poly": row["poly_json"],
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()


def _safe_unlink_upload(upload_root: Path, rel_path: str) -> None:
    if not rel_path:
        return
    try:
        candidate = (upload_root / rel_path.lstrip("/")).resolve()
        if str(candidate).startswith(str(upload_root) + os.sep) and candidate.is_file():
            candidate.unlink()
    except OSError:
        pass


def _safe_write_svg(upload_root: Path, model_code: str, svg_bytes: bytes) -> str:
    clean_code = re.sub(r"[^A-Z0-9_-]", "", model_code.upper())
    rel_path = f"patterns/{clean_code}/{uuid.uuid4().hex}.svg"
    target = (upload_root / rel_path).resolve()
    if not str(target).startswith(str(upload_root) + os.sep):
        raise ValueError("Invalid pattern target path")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(svg_bytes)
    return rel_path


def _get_file_sig(path: Path) -> Tuple[int, int]:
    try:
        st = path.stat()
        return (st.st_mtime_ns, st.st_size)
    except OSError:
        return (0, 0)


def _get_nestor_db_signature(db_path: Path) -> Tuple[Tuple[int, int], Tuple[int, int]]:
    wal_path = Path(str(db_path) + "-wal")
    return (_get_file_sig(db_path), _get_file_sig(wal_path))


def get_nestor_sync_status() -> Dict[str, Any]:
    return json.loads(json.dumps(_last_sync_status))


def sync_patterns_from_nestor(*, force: bool = False) -> Dict[str, Any]:
    """Read Nestor's SQLite DB (read-only) and synchronize mapped patterns into Inspecto."""
    global _last_db_signature

    settings = get_settings()
    db_path = Path(settings.NESTOR_DB_PATH).expanduser().resolve()
    now_iso = datetime.now(timezone.utc).isoformat()

    with _sync_lock:
        _last_sync_status["enabled"] = bool(settings.NESTOR_SYNC_ENABLED)
        _last_sync_status["nestorDbPath"] = str(db_path)
        _last_sync_status["lastCheckedAt"] = now_iso

        if not db_path.is_file():
            _last_sync_status["nestorDbAvailable"] = False
            _last_sync_status["lastError"] = f"Nestor database not found at {db_path}"
            return get_nestor_sync_status()

        _last_sync_status["nestorDbAvailable"] = True
        sig = _get_nestor_db_signature(db_path)
        if not force and _last_db_signature == sig:
            return get_nestor_sync_status()

        try:
            # 1. Read all patterns from Nestor (strictly read-only URI)
            nconn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=5.0)
            nconn.row_factory = sqlite3.Row
            try:
                nestor_rows = [
                    dict(r)
                    for r in nconn.execute(
                        """
                        SELECT user_id, id, name, product, fabric, width_cm, height_cm,
                               qty_per_unit, orientation, poly_json, direction_mark
                        FROM patterns
                        ORDER BY user_id, product, id
                        """
                    ).fetchall()
                ]
            finally:
                nconn.close()

            # 2. Load known Inspecto product models
            upload_root = resolve_upload_dir()
            iconn = get_conn()
            try:
                known_codes = sorted(
                    [r["code"] for r in iconn.execute("SELECT code FROM product_models").fetchall()],
                    key=len,
                    reverse=True,
                )
                known_set = set(known_codes)

                # Group desired Nestor targets by (model_code, source_key)
                # desired_entries[(model_code, source_key)] = (source_hash, meta_dict)
                desired_entries: Dict[Tuple[str, str], Tuple[str, Dict[str, Any]]] = {}
                grouped_cover_parts: Dict[Tuple[str, int, str], List[Dict[str, Any]]] = {}
                unmapped_products: set[str] = set()
                synced_models: set[str] = set()

                for row in nestor_rows:
                    product_name = str(row["product"] or "").strip()
                    model_codes = _resolve_model_codes(product_name, known_codes, known_set)
                    if not model_codes:
                        if product_name:
                            unmapped_products.add(product_name)
                        continue

                    is_bag = _is_bag_pattern(product_name, str(row["fabric"] or ""))
                    base_part = "شنطة التعبئة" if is_bag else "الكسوة الخارجية"
                    part_label = f"{base_part} — قطعة باترون"

                    w = float(row["width_cm"] or 0.0)
                    h = float(row["height_cm"] or 0.0)
                    qty = int(row["qty_per_unit"] or 1)
                    fabric = str(row["fabric"] or "").strip()
                    orient = str(row["orientation"] or "horizontal").strip()

                    for mcode in model_codes:
                        synced_models.add(mcode)
                        skey = f"nestor:part:{row['user_id']}:{row['id']}"
                        shash = _compute_part_hash(row, mcode)
                        safe_stem = re.sub(r"[^A-Za-z0-9._\-\u0600-\u06FF]+", "_", f"{row['id']}_{row['name']}").strip("_")
                        orig_name = f"{safe_stem}_{w:.1f}x{h:.1f}cm_1to1.svg"
                        title = f"{row['id']} — {row['name']} ({w:.1f}×{h:.1f} سم)"
                        notes = (
                            f"مزامنة تلقائية من Nestor | مقياس 1:1 | القماش: {fabric} | "
                            f"الأبعاد: {w:.1f} × {h:.1f} سم | العدد للقطعة: {qty} | الاتجاه: {orient}"
                        )
                        desired_entries[(mcode, skey)] = (
                            shash,
                            {
                                "kind": "part",
                                "row": row,
                                "title": title,
                                "part_label": part_label,
                                "original_filename": orig_name,
                                "notes": notes,
                            },
                        )
                        if not is_bag:
                            grouped_cover_parts.setdefault((mcode, int(row["user_id"]), product_name), []).append(row)

                # Build Whole-Unit merged SVGs for multi-part cover products
                for (mcode, uid, product_name), parts in grouped_cover_parts.items():
                    total_cuts = sum(max(1, int(p["qty_per_unit"] or 1)) for p in parts)
                    if len(parts) <= 1 and total_cuts <= 1:
                        continue
                    skey = f"nestor:whole:{uid}:{product_name}"
                    combo_hashes = [_compute_part_hash(p, mcode) for p in parts]
                    shash = hashlib.sha256(
                        f"{GENERATOR_VERSION}:whole:{'|'.join(combo_hashes)}".encode("utf-8")
                    ).hexdigest()
                    desired_entries[(mcode, skey)] = (
                        shash,
                        {
                            "kind": "whole",
                            "rows": parts,
                            "title": f"{mcode} — الباترون الكامل للوحدة (1:1)",
                            "part_label": "الكسوة الخارجية — الباترون الكامل",
                            "original_filename": f"{mcode}_whole_unit_1to1.svg",
                            "notes": (
                                f"مزامنة تلقائية من Nestor | مقياس حقيقي 1:1 | "
                                f"عدد الأجزاء الفريدة: {len(parts)} | إجمالي القصات للقطعة: {total_cuts}"
                            ),
                        },
                    )

                # 3. Clean up legacy one-off svg-zip-import rows for models now synced live from Nestor
                if synced_models:
                    placeholders = ",".join("?" for _ in synced_models)
                    legacy_rows = iconn.execute(
                        f"""
                        SELECT id, file_path FROM product_patterns
                        WHERE uploaded_by = 'svg-zip-import'
                          AND source_key IS NULL
                          AND model_code IN ({placeholders})
                        """,
                        tuple(synced_models),
                    ).fetchall()
                    for lr in legacy_rows:
                        iconn.execute("DELETE FROM product_patterns WHERE id = ?", (lr["id"],))
                        _safe_unlink_upload(upload_root, lr["file_path"])

                # 4. Load existing Nestor-synced rows in Inspecto
                existing_rows = iconn.execute(
                    """
                    SELECT id, model_code, source_key, source_hash, file_path
                    FROM product_patterns
                    WHERE source_key IS NOT NULL
                    """
                ).fetchall()
                existing_map: Dict[Tuple[str, str], sqlite3.Row] = {
                    (r["model_code"], r["source_key"]): r for r in existing_rows
                }

                inserted = 0
                updated = 0
                deleted = 0
                unchanged = 0

                # Insert or update
                for key, (shash, meta) in desired_entries.items():
                    mcode, skey = key
                    prev = existing_map.get(key)
                    if prev is not None and prev["source_hash"] == shash:
                        unchanged += 1
                        continue

                    if meta["kind"] == "part":
                        svg_bytes = build_solo_pattern_svg(meta["row"], mcode)
                    else:
                        svg_bytes = build_whole_unit_svg(meta["rows"], mcode)

                    rel_path = _safe_write_svg(upload_root, mcode, svg_bytes)

                    if prev is None:
                        iconn.execute(
                            """
                            INSERT INTO product_patterns (
                                model_code, title, part_label, file_path, original_filename,
                                file_size_bytes, notes, uploaded_by, created_at, source_key, source_hash
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                mcode,
                                meta["title"],
                                meta["part_label"],
                                rel_path,
                                meta["original_filename"],
                                len(svg_bytes),
                                meta["notes"],
                                "nestor-sync",
                                now_iso,
                                skey,
                                shash,
                            ),
                        )
                        inserted += 1
                    else:
                        old_path = prev["file_path"]
                        iconn.execute(
                            """
                            UPDATE product_patterns
                            SET title = ?, part_label = ?, file_path = ?, original_filename = ?,
                                file_size_bytes = ?, notes = ?, uploaded_by = ?, created_at = ?,
                                source_hash = ?
                            WHERE id = ?
                            """,
                            (
                                meta["title"],
                                meta["part_label"],
                                rel_path,
                                meta["original_filename"],
                                len(svg_bytes),
                                meta["notes"],
                                "nestor-sync",
                                now_iso,
                                shash,
                                prev["id"],
                            ),
                        )
                        _safe_unlink_upload(upload_root, old_path)
                        updated += 1

                # Delete patterns removed from Nestor
                for key, prev in existing_map.items():
                    if key not in desired_entries:
                        iconn.execute("DELETE FROM product_patterns WHERE id = ?", (prev["id"],))
                        _safe_unlink_upload(upload_root, prev["file_path"])
                        deleted += 1

                iconn.commit()
            except Exception:
                iconn.rollback()
                raise
            finally:
                iconn.close()

            _last_db_signature = sig
            _last_sync_status["lastSyncedAt"] = now_iso
            _last_sync_status["lastError"] = None
            _last_sync_status["stats"] = {
                "nestorPatterns": len(nestor_rows),
                "syncedModels": len(synced_models),
                "inserted": inserted,
                "updated": updated,
                "deleted": deleted,
                "unchanged": unchanged,
                "unmappedProducts": sorted(unmapped_products),
            }
            if inserted or updated or deleted:
                logger.info(
                    "Nestor pattern sync complete: +%d ~%d -%d (unchanged=%d, models=%d)",
                    inserted,
                    updated,
                    deleted,
                    unchanged,
                    len(synced_models),
                )
        except Exception as exc:
            logger.exception("Nestor pattern sync failed")
            _last_sync_status["lastError"] = str(exc)

        return get_nestor_sync_status()


async def nestor_sync_watcher_loop(stop_event: asyncio.Event) -> None:
    """Background asyncio task that polls Nestor DB mtime/size and auto-syncs changes."""
    settings = get_settings()
    if not settings.NESTOR_SYNC_ENABLED:
        return
    interval = max(3, int(settings.NESTOR_SYNC_INTERVAL_SECONDS or 10))
    # Initial sync shortly after startup
    await asyncio.to_thread(sync_patterns_from_nestor, force=False)
    while not stop_event.is_set():
        try:
            await asyncio.wait_for(stop_event.wait(), timeout=interval)
            break
        except asyncio.TimeoutError:
            await asyncio.to_thread(sync_patterns_from_nestor, force=False)
