import json
import os
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .config import get_settings
from .services.barcode_service import (
    BARCODE_RE,
    CMD_PRINT_RE,
    build_piece_barcode,
    iso_to_mmyydd,
    parse_barcode,
)

SEED_DIR = Path(__file__).resolve().parent.parent / "seed"

DEFAULT_RAW_MATERIALS = [
    ("POLYOL-STD", "Conventional Polyol (3000 MW)", "Foam", "", "kg", "Base polyol for standard polyurethane foam"),
    ("POLYOL-VE", "Viscoelastic Polyol", "Memory Foam", "", "kg", "Slow-recovery polyol for memory foam"),
    ("TDI-8020", "TDI 80/20 Isocyanate", "Foam", "", "kg", "Toluene diisocyanate for flexible foam"),
    ("MDI-MOD", "Modified MDI Isocyanate", "Memory Foam", "", "kg", "Methylene diphenyl diisocyanate for molded memory foam"),
    ("SIL-SURF", "Silicone Surfactant", "Both", "", "kg", "Cell stabilizer and opener"),
    ("CAT-AMINE", "Amine Catalyst", "Both", "", "kg", "Blowing & gelling reaction catalyst"),
    ("CAT-TIN", "Stannous Octoate (Tin Catalyst)", "Foam", "", "kg", "Gelling catalyst"),
    ("WATER-BLOW", "Deionized Water (Blowing Agent)", "Both", "", "L", "Primary chemical blowing agent"),
]


DEFAULT_PRODUCT_CATEGORIES = [
    ("matt", "Mattresses", "المراتب", "Medical & orthopedic mattresses and toppers", 1),
    ("pillows", "Pillows", "المخدات والوسائد", "Ergonomic memory foam, gel, and microfiber pillows", 2),
    ("seats", "Seats", "المقاعد الطبية", "Seat cushions, coccyx rings, and wheelchair pads", 3),
    ("support", "Support", "مساند الظهر والدعم", "Lumbar, leg, knee, neck, and positioning supports", 4),
    ("shoes", "Shoes", "الأحذية الطبية", "Diabetic shoes, sandals, clogs, slippers, and cast sandals", 5),
    ("bedding", "Bedding", "المفروشات", "Hospital bed sheets, blankets, and waterproof mattress protectors", 6),
]

DEFAULT_FACTORY_SECTIONS = [
    (
        "foam_injection",
        "Foam Injection",
        "حقن الفوم",
        "Shared live with Foam Line QC batches & traceability",
        "FlaskConical",
        [
            {"key": "chemical_type", "labelEn": "Chemical Type", "labelAr": "نوع المادة الكيميائية", "fieldType": "select", "unit": "", "options": ["Polyol", "Isocyanate", "Catalyst", "Surfactant", "Blowing Agent", "Cooling Gel", "Additive"], "required": False},
            {"key": "density_kg_m3", "labelEn": "Target Density", "labelAr": "الكثافة المستهدفة", "fieldType": "number", "unit": "kg/m³", "options": [], "required": False},
            {"key": "viscosity_cps", "labelEn": "Viscosity", "labelAr": "اللزوجة", "fieldType": "number", "unit": "cPs", "options": [], "required": False},
            {"key": "mix_ratio_part", "labelEn": "Mix Ratio Part", "labelAr": "نسبة الخلط", "fieldType": "text", "unit": "phr", "options": [], "required": False},
            {"key": "storage_temp_c", "labelEn": "Storage Temp", "labelAr": "درجة حرارة التخزين", "fieldType": "text", "unit": "°C", "options": [], "required": False},
        ],
        1,
    ),
    (
        "sewing_line",
        "Sewing Line",
        "خط الحياكة والأقمشة",
        "Outer/inner cover fabrics, spreading parameters, zippers & trims",
        "Scissors",
        [
            {"key": "fabric_type", "labelEn": "Fabric Type", "labelAr": "نوع القماش", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "gsm", "labelEn": "GSM Weight", "labelAr": "الوزن (جرام/م²)", "fieldType": "number", "unit": "g/m²", "options": [], "required": False},
            {"key": "roll_width_cm", "labelEn": "Roll Width", "labelAr": "عرض الرول", "fieldType": "number", "unit": "cm", "options": [], "required": False},
            {"key": "spreading_length_m", "labelEn": "Spreading Length", "labelAr": "طول الفرشة", "fieldType": "number", "unit": "m", "options": [], "required": False},
            {"key": "max_spreading_layers", "labelEn": "Max Spreading Layers", "labelAr": "أقصى عدد طبقات الفرش", "fieldType": "number", "unit": "layers", "options": [], "required": False},
            {"key": "shrinkage_pct", "labelEn": "Shrinkage", "labelAr": "نسبة الانكماش", "fieldType": "number", "unit": "%", "options": [], "required": False},
            {"key": "composition", "labelEn": "Composition", "labelAr": "التركيب النسيجي", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "color_code", "labelEn": "Color Code", "labelAr": "كود اللون", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "trim_or_zipper_spec", "labelEn": "Trim / Zipper Spec", "labelAr": "مواصفات السوستة والإكسسوار", "fieldType": "text", "unit": "", "options": [], "required": False},
        ],
        2,
    ),
    (
        "shoes_line",
        "Shoes Line",
        "خط الأحذية والجلود",
        "Medical footwear leathers, soles, linings, and components",
        "Footprints",
        [
            {"key": "material_subtype", "labelEn": "Material Subtype", "labelAr": "النوع الفرعي", "fieldType": "select", "unit": "", "options": ["Upper Leather", "Lining", "Outsole", "Insole", "Adhesive", "Component"], "required": False},
            {"key": "leather_or_sole_type", "labelEn": "Leather / Sole Type", "labelAr": "نوع الجلد أو النعل", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "thickness_mm", "labelEn": "Thickness", "labelAr": "السماكة", "fieldType": "number", "unit": "mm", "options": [], "required": False},
            {"key": "hardness_shore_a", "labelEn": "Hardness (Shore A)", "labelAr": "الصلابة (Shore A)", "fieldType": "number", "unit": "Shore A", "options": [], "required": False},
            {"key": "finish_texture", "labelEn": "Finish / Texture", "labelAr": "التشطيب والملمس", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "color_code", "labelEn": "Color Code", "labelAr": "كود اللون", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "size_range", "labelEn": "Size Range", "labelAr": "نطاق المقاسات", "fieldType": "text", "unit": "", "options": [], "required": False},
        ],
        3,
    ),
    (
        "packaging_general",
        "Packaging & General",
        "التعبئة والخامات العامة",
        "Master cartons, inner bags, labels, inserts, and general supplies",
        "Package",
        [
            {"key": "packaging_type", "labelEn": "Packaging Type", "labelAr": "نوع التعبئة", "fieldType": "select", "unit": "", "options": ["Master Carton", "Inner Box", "Polybag", "PVC Bag", "Label / Sticker", "Insert / Manual", "Tape / Strap", "Other"], "required": False},
            {"key": "dimensions_cm", "labelEn": "Dimensions", "labelAr": "الأبعاد", "fieldType": "text", "unit": "cm", "options": [], "required": False},
            {"key": "unit_weight_g", "labelEn": "Unit Weight", "labelAr": "وزن الوحدة", "fieldType": "number", "unit": "g", "options": [], "required": False},
            {"key": "print_spec", "labelEn": "Print Spec", "labelAr": "مواصفات الطباعة", "fieldType": "text", "unit": "", "options": [], "required": False},
            {"key": "pack_qty", "labelEn": "Pack Quantity", "labelAr": "عدد القطع بالعبوة", "fieldType": "number", "unit": "pcs", "options": [], "required": False},
        ],
        4,
    ),
]


def _resolve_db_path() -> str:
    return os.getenv("DB_PATH") or get_settings().DB_PATH


def resolve_upload_dir() -> Path:
    raw = os.getenv("UPLOAD_DIR") or get_settings().UPLOAD_DIR
    p = Path(raw).resolve()
    p.mkdir(parents=True, exist_ok=True)
    return p


def get_conn() -> sqlite3.Connection:
    db_path = _resolve_db_path()
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _ensure_column(cur: sqlite3.Cursor, table: str, col_name: str, col_def: str) -> None:
    cols = {r["name"] for r in cur.execute(f"PRAGMA table_info({table})").fetchall()}
    if col_name not in cols:
        cur.execute(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}")


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS product_models (
            code TEXT PRIMARY KEY,
            material TEXT NOT NULL,
            name_en TEXT NOT NULL,
            name_ar TEXT NOT NULL DEFAULT '',
            std_box_qty INTEGER
        );

        CREATE TABLE IF NOT EXISTS barcode_sequences (
            seq_key TEXT PRIMARY KEY,
            last_seq INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS raw_materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'Both',
            supplier TEXT NOT NULL DEFAULT '',
            unit TEXT NOT NULL DEFAULT 'kg',
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS production_batches (
            production_number TEXT PRIMARY KEY,
            material_category TEXT NOT NULL DEFAULT 'All',
            notes TEXT NOT NULL DEFAULT '',
            is_active INTEGER NOT NULL DEFAULT 0,
            is_archived INTEGER NOT NULL DEFAULT 0,
            archived_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS batch_materials (
            production_number TEXT NOT NULL,
            material_id INTEGER NOT NULL,
            lot_number TEXT NOT NULL DEFAULT '',
            ratio TEXT NOT NULL DEFAULT '',
            PRIMARY KEY (production_number, material_id),
            FOREIGN KEY (production_number) REFERENCES production_batches(production_number) ON DELETE CASCADE,
            FOREIGN KEY (material_id) REFERENCES raw_materials(id) ON DELETE CASCADE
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
            production_number TEXT NOT NULL DEFAULT '',
            raw_materials_json TEXT NOT NULL DEFAULT '[]',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS box_labels (
            box_barcode TEXT PRIMARY KEY,
            model_code TEXT NOT NULL,
            material TEXT NOT NULL,
            name_en TEXT NOT NULL,
            name_ar TEXT NOT NULL DEFAULT '',
            grade TEXT NOT NULL,
            pack_date TEXT NOT NULL,
            production_number TEXT NOT NULL DEFAULT '',
            pieces_qty INTEGER NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            packer TEXT NOT NULL DEFAULT '',
            seq INTEGER NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS users (
            user_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_uuid TEXT UNIQUE NOT NULL,
            username TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            hashed_password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'operator',
            permissions_json TEXT NOT NULL DEFAULT '[]',
            is_active INTEGER NOT NULL DEFAULT 1,
            token_version INTEGER NOT NULL DEFAULT 1,
            last_login_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username ON users(username);

        CREATE TABLE IF NOT EXISTS audit_logs (
            log_id INTEGER PRIMARY KEY AUTOINCREMENT,
            actor_user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
            actor_username TEXT NOT NULL,
            actor_full_name TEXT NOT NULL,
            action TEXT NOT NULL,
            entity_type TEXT NOT NULL,
            entity_id TEXT,
            details_json TEXT,
            ip_address TEXT,
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_audit_created_at ON audit_logs(created_at);
        CREATE INDEX IF NOT EXISTS ix_audit_actor_username ON audit_logs(actor_username);
        CREATE INDEX IF NOT EXISTS ix_audit_action ON audit_logs(action);
        CREATE INDEX IF NOT EXISTS ix_audit_entity_type ON audit_logs(entity_type);

        CREATE INDEX IF NOT EXISTS ix_pieces_qc_date ON piece_barcodes(qc_date);
        CREATE INDEX IF NOT EXISTS ix_pieces_prod_date ON piece_barcodes(prod_date);
        CREATE INDEX IF NOT EXISTS ix_pieces_model ON piece_barcodes(model_code);
        CREATE INDEX IF NOT EXISTS ix_pieces_status ON piece_barcodes(status);
        CREATE INDEX IF NOT EXISTS ix_boxes_pack_date ON box_labels(pack_date);
        CREATE INDEX IF NOT EXISTS ix_boxes_prod_num ON box_labels(production_number);

        CREATE TABLE IF NOT EXISTS product_categories (
            slug TEXT PRIMARY KEY,
            name_en TEXT NOT NULL,
            name_ar TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            cover_photo TEXT,
            sort_order INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS product_specifications (
            model_code TEXT PRIMARY KEY REFERENCES product_models(code) ON DELETE CASCADE,
            isocyanate_weight_g REAL,
            polyol_weight_g REAL,
            total_raw_weight_g REAL,
            mixing_ratio TEXT NOT NULL DEFAULT '',
            cooling_gel TEXT NOT NULL DEFAULT '',
            outer_cover_components TEXT NOT NULL DEFAULT '',
            outer_cover_details TEXT NOT NULL DEFAULT '',
            has_inner_cover TEXT NOT NULL DEFAULT '',
            inner_cover_specs TEXT NOT NULL DEFAULT '',
            dimensions_cm TEXT NOT NULL DEFAULT '',
            carton_dimensions_cm TEXT NOT NULL DEFAULT '',
            net_weight_spec TEXT NOT NULL DEFAULT '',
            gross_weight_spec TEXT NOT NULL DEFAULT '',
            available_colors TEXT NOT NULL DEFAULT '',
            compression_spec TEXT NOT NULL DEFAULT '',
            rebound_time_spec TEXT NOT NULL DEFAULT '',
            gs1_barcode TEXT NOT NULL DEFAULT '',
            description_ar TEXT NOT NULL DEFAULT '',
            description_en TEXT NOT NULL DEFAULT '',
            intended_use_ar TEXT NOT NULL DEFAULT '',
            intended_use_en TEXT NOT NULL DEFAULT '',
            contraindications TEXT NOT NULL DEFAULT '',
            warranty TEXT NOT NULL DEFAULT '',
            device_classification TEXT NOT NULL DEFAULT '',
            standards_compliance TEXT NOT NULL DEFAULT '',
            primary_packaging TEXT NOT NULL DEFAULT '',
            box_contents TEXT NOT NULL DEFAULT '',
            washing_instructions TEXT NOT NULL DEFAULT '',
            warning_labels TEXT NOT NULL DEFAULT '',
            extra_notes TEXT NOT NULL DEFAULT '',
            custom_fields_json TEXT NOT NULL DEFAULT '{}',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS product_photos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_code TEXT NOT NULL REFERENCES product_models(code) ON DELETE CASCADE,
            file_path TEXT NOT NULL,
            caption TEXT NOT NULL DEFAULT '',
            is_primary INTEGER NOT NULL DEFAULT 0,
            sort_order INTEGER NOT NULL DEFAULT 0,
            uploaded_by TEXT NOT NULL DEFAULT '',
            sha256 TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_product_photos_model ON product_photos(model_code);

        CREATE TABLE IF NOT EXISTS factory_sections (
            slug TEXT PRIMARY KEY,
            name_en TEXT NOT NULL,
            name_ar TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            icon TEXT NOT NULL DEFAULT 'Layers',
            field_schema_json TEXT NOT NULL DEFAULT '[]',
            sort_order INTEGER NOT NULL DEFAULT 0,
            is_active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS product_material_links (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_code TEXT NOT NULL REFERENCES product_models(code) ON DELETE CASCADE,
            material_id INTEGER NOT NULL REFERENCES raw_materials(id) ON DELETE CASCADE,
            usage_stage TEXT NOT NULL DEFAULT '',
            qty_per_unit REAL,
            unit TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            UNIQUE(model_code, material_id, usage_stage)
        );

        CREATE INDEX IF NOT EXISTS ix_product_bom_model ON product_material_links(model_code);

        CREATE TABLE IF NOT EXISTS product_flowchart_steps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_code TEXT NOT NULL REFERENCES product_models(code) ON DELETE CASCADE,
            part_slug TEXT NOT NULL,
            step_order INTEGER NOT NULL DEFAULT 1,
            title TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            node_type TEXT NOT NULL DEFAULT 'process',
            qc_criteria TEXT NOT NULL DEFAULT '',
            photo_path TEXT,
            created_by TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_flowchart_model_part ON product_flowchart_steps(model_code, part_slug, step_order);

        CREATE TABLE IF NOT EXISTS product_flowchart_parts (
            model_code TEXT NOT NULL REFERENCES product_models(code) ON DELETE CASCADE,
            part_slug TEXT NOT NULL,
            label_ar TEXT NOT NULL,
            label_en TEXT NOT NULL DEFAULT '',
            sort_order INTEGER NOT NULL DEFAULT 100,
            is_custom INTEGER NOT NULL DEFAULT 1,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (model_code, part_slug)
        );

        CREATE TABLE IF NOT EXISTS product_brochures (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_code TEXT NOT NULL REFERENCES product_models(code) ON DELETE CASCADE,
            brand TEXT NOT NULL,
            doc_type TEXT NOT NULL DEFAULT 'brochure',
            version INTEGER NOT NULL DEFAULT 1,
            is_current INTEGER NOT NULL DEFAULT 1,
            view_pdf_path TEXT NOT NULL,
            original_pdf_path TEXT,
            preview_path TEXT,
            original_filename TEXT NOT NULL DEFAULT '',
            view_size_bytes INTEGER NOT NULL DEFAULT 0,
            original_size_bytes INTEGER NOT NULL DEFAULT 0,
            page_count INTEGER NOT NULL DEFAULT 1,
            sha256 TEXT NOT NULL DEFAULT '',
            change_notes TEXT NOT NULL DEFAULT '',
            uploaded_by TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_brochures_model_brand ON product_brochures(model_code, brand, is_current);
        CREATE INDEX IF NOT EXISTS ix_brochures_sha ON product_brochures(sha256);

        CREATE TABLE IF NOT EXISTS product_patterns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_code TEXT NOT NULL REFERENCES product_models(code) ON DELETE CASCADE,
            title TEXT NOT NULL,
            part_label TEXT NOT NULL DEFAULT 'الكسوة الخارجية',
            file_path TEXT NOT NULL,
            original_filename TEXT NOT NULL DEFAULT '',
            file_size_bytes INTEGER NOT NULL DEFAULT 0,
            notes TEXT NOT NULL DEFAULT '',
            uploaded_by TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_patterns_model ON product_patterns(model_code);

        CREATE TABLE IF NOT EXISTS material_iqc_templates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            material_id INTEGER UNIQUE NOT NULL REFERENCES raw_materials(id) ON DELETE CASCADE,
            doc_code TEXT NOT NULL DEFAULT '',
            revision TEXT NOT NULL DEFAULT '1.0',
            approve_specs TEXT NOT NULL DEFAULT '',
            reject_specs TEXT NOT NULL DEFAULT '',
            sampling_plan TEXT NOT NULL DEFAULT '',
            tools_required TEXT NOT NULL DEFAULT '',
            storage_conditions TEXT NOT NULL DEFAULT '',
            checklist_items_json TEXT NOT NULL DEFAULT '[]',
            updated_by TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS incoming_inspections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            inspection_number TEXT UNIQUE NOT NULL,
            material_id INTEGER NOT NULL REFERENCES raw_materials(id) ON DELETE CASCADE,
            supplier TEXT NOT NULL DEFAULT '',
            lot_number TEXT NOT NULL DEFAULT '',
            po_number TEXT NOT NULL DEFAULT '',
            received_qty REAL NOT NULL DEFAULT 0,
            unit TEXT NOT NULL DEFAULT 'kg',
            inspected_qty REAL NOT NULL DEFAULT 0,
            decision TEXT NOT NULL DEFAULT 'APPROVED',
            results_json TEXT NOT NULL DEFAULT '[]',
            overall_notes TEXT NOT NULL DEFAULT '',
            inspector TEXT NOT NULL DEFAULT '',
            inspected_at TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS ix_iqc_inspections_material ON incoming_inspections(material_id);
        CREATE INDEX IF NOT EXISTS ix_iqc_inspections_date ON incoming_inspections(inspected_at);
        CREATE INDEX IF NOT EXISTS ix_iqc_inspections_decision ON incoming_inspections(decision);
        """
    )

    # Safe migrations for pre-existing databases
    _ensure_column(cur, "product_models", "std_box_qty", "INTEGER")
    _ensure_column(cur, "product_models", "category_slug", "TEXT DEFAULT NULL REFERENCES product_categories(slug) ON DELETE SET NULL")
    _ensure_column(cur, "product_models", "brand", "TEXT NOT NULL DEFAULT 'HT Medical'")
    _ensure_column(cur, "product_models", "is_active", "INTEGER NOT NULL DEFAULT 1")
    _ensure_column(cur, "piece_barcodes", "production_number", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "piece_barcodes", "raw_materials_json", "TEXT NOT NULL DEFAULT '[]'")
    _ensure_column(cur, "production_batches", "is_archived", "INTEGER NOT NULL DEFAULT 0")
    _ensure_column(cur, "production_batches", "archived_at", "TEXT")
    _ensure_column(cur, "raw_materials", "section_slug", "TEXT NOT NULL DEFAULT 'foam_injection'")
    _ensure_column(cur, "raw_materials", "sub_category", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "raw_materials", "specs_json", "TEXT NOT NULL DEFAULT '{}'")
    _ensure_column(cur, "raw_materials", "photo_path", "TEXT DEFAULT NULL")
    _ensure_column(cur, "raw_materials", "is_active", "INTEGER NOT NULL DEFAULT 1")
    _ensure_column(cur, "raw_materials", "updated_at", "TEXT DEFAULT ''")
    _ensure_column(cur, "product_photos", "sha256", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "product_brochures", "doc_type", "TEXT NOT NULL DEFAULT 'brochure'")
    _ensure_column(cur, "product_specifications", "bag_type", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "product_specifications", "bag_dimensions_cm", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "product_specifications", "bag_material", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "product_specifications", "bag_details", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(cur, "product_patterns", "source_key", "TEXT DEFAULT NULL")
    _ensure_column(cur, "product_patterns", "source_hash", "TEXT NOT NULL DEFAULT ''")
    cur.execute("CREATE INDEX IF NOT EXISTS ix_pieces_prod_num ON piece_barcodes(production_number)")
    cur.execute("CREATE INDEX IF NOT EXISTS ix_raw_materials_section ON raw_materials(section_slug)")
    cur.execute("CREATE INDEX IF NOT EXISTS ix_patterns_source_key ON product_patterns(model_code, source_key)")
    conn.commit()

    # Seed default 4 product categories idempotently
    for slug, name_en, name_ar, desc, sort_order in DEFAULT_PRODUCT_CATEGORIES:
        cur.execute(
            """
            INSERT OR IGNORE INTO product_categories (slug, name_en, name_ar, description, sort_order)
            VALUES (?, ?, ?, ?, ?)
            """,
            (slug, name_en, name_ar, desc, sort_order),
        )

    # Seed default 4 factory material sections idempotently
    for slug, name_en, name_ar, desc, icon, schema, sort_order in DEFAULT_FACTORY_SECTIONS:
        cur.execute(
            """
            INSERT OR IGNORE INTO factory_sections (slug, name_en, name_ar, description, icon, field_schema_json, sort_order, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
            """,
            (slug, name_en, name_ar, desc, icon, json.dumps(schema), sort_order),
        )
    conn.commit()

    # Seed product models if empty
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

    # Seed default raw materials if empty
    mat_count = cur.execute("SELECT COUNT(*) FROM raw_materials").fetchone()[0]
    if mat_count == 0:
        now_iso = datetime.now(timezone.utc).isoformat()
        for code, name, cat, supplier, unit, notes in DEFAULT_RAW_MATERIALS:
            cur.execute(
                """
                INSERT OR IGNORE INTO raw_materials (code, name, category, supplier, unit, notes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (code, name, cat, supplier, unit, notes, now_iso),
            )
        conn.commit()

    conn.close()


def _row_to_model(r: sqlite3.Row) -> Dict[str, Any]:
    keys = r.keys()
    raw_qty = r["std_box_qty"] if "std_box_qty" in keys else None
    return {
        "code": r["code"],
        "material": r["material"],
        "nameEn": r["name_en"],
        "nameAr": r["name_ar"],
        "stdBoxQty": int(raw_qty) if raw_qty is not None else None,
    }


def _row_to_box_label(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "boxBarcode": r["box_barcode"],
        "modelCode": r["model_code"],
        "material": r["material"],
        "nameEn": r["name_en"],
        "nameAr": r["name_ar"],
        "grade": r["grade"],
        "packDate": r["pack_date"],
        "productionNumber": r["production_number"],
        "piecesQty": int(r["pieces_qty"]),
        "notes": r["notes"],
        "packer": r["packer"],
        "seq": int(r["seq"]),
        "createdAt": r["created_at"],
    }


def _row_to_raw_material(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": int(r["id"]),
        "code": r["code"],
        "name": r["name"],
        "category": r["category"],
        "supplier": r["supplier"],
        "unit": r["unit"],
        "notes": r["notes"],
        "createdAt": r["created_at"],
    }


def _parse_raw_materials_json(raw_json: Optional[str]) -> List[Dict[str, Any]]:
    if not raw_json:
        return []
    try:
        parsed = json.loads(raw_json)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def _row_to_piece(r: sqlite3.Row) -> Dict[str, Any]:
    keys = r.keys()
    prod_num = r["production_number"] if "production_number" in keys else ""
    raw_mats = _parse_raw_materials_json(r["raw_materials_json"]) if "raw_materials_json" in keys else []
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
        "productionNumber": prod_num or "",
        "rawMaterials": raw_mats,
        "createdAt": r["created_at"],
    }


def _clean_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


# =====================================================================
# PRODUCT MODELS
# =====================================================================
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


def upsert_model(
    code: str,
    material: str,
    name_en: str,
    name_ar: str,
    std_box_qty: Optional[int] = None,
) -> Dict[str, Any]:
    clean_code = re.sub(r"[^A-Z0-9]", "", code.strip().upper())
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO product_models (code, material, name_en, name_ar, std_box_qty)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET
            material = excluded.material,
            name_en = excluded.name_en,
            name_ar = excluded.name_ar,
            std_box_qty = excluded.std_box_qty
        """,
        (clean_code, material, name_en.strip(), name_ar.strip(), std_box_qty),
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


# =====================================================================
# RAW MATERIALS (FOAM / MEMORY FOAM / ETC.)
# =====================================================================
def list_raw_materials() -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute("SELECT * FROM raw_materials ORDER BY category, name, code").fetchall()
    conn.close()
    return [_row_to_raw_material(r) for r in rows]


def get_raw_material(material_id: int) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM raw_materials WHERE id = ?", (material_id,)).fetchone()
    conn.close()
    return _row_to_raw_material(row) if row else None


def create_raw_material(
    code: str,
    name: str,
    category: str = "Both",
    supplier: str = "",
    unit: str = "kg",
    notes: str = "",
) -> Dict[str, Any]:
    clean_code = _clean_code(code)
    if not clean_code:
        raise ValueError("Material code must contain alphanumeric characters")
    now_iso = datetime.now(timezone.utc).isoformat()
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO raw_materials (code, name, category, supplier, unit, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (clean_code, name.strip(), category, supplier.strip(), unit.strip() or "kg", notes.strip(), now_iso),
        )
        new_id = cur.lastrowid
        conn.commit()
        row = cur.execute("SELECT * FROM raw_materials WHERE id = ?", (new_id,)).fetchone()
        return _row_to_raw_material(row)
    except sqlite3.IntegrityError:
        conn.rollback()
        raise ValueError(f"Raw material code '{clean_code}' already exists")
    finally:
        conn.close()


def update_raw_material(
    material_id: int,
    code: str,
    name: str,
    category: str = "Both",
    supplier: str = "",
    unit: str = "kg",
    notes: str = "",
) -> Optional[Dict[str, Any]]:
    clean_code = _clean_code(code)
    if not clean_code:
        raise ValueError("Material code must contain alphanumeric characters")
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            UPDATE raw_materials
            SET code = ?, name = ?, category = ?, supplier = ?, unit = ?, notes = ?
            WHERE id = ?
            """,
            (clean_code, name.strip(), category, supplier.strip(), unit.strip() or "kg", notes.strip(), material_id),
        )
        if cur.rowcount == 0:
            conn.rollback()
            return None
        conn.commit()
        row = cur.execute("SELECT * FROM raw_materials WHERE id = ?", (material_id,)).fetchone()
        return _row_to_raw_material(row)
    except sqlite3.IntegrityError:
        conn.rollback()
        raise ValueError(f"Raw material code '{clean_code}' already exists")
    finally:
        conn.close()


def delete_raw_material(material_id: int) -> bool:
    conn = get_conn()
    cur = conn.execute("DELETE FROM raw_materials WHERE id = ?", (material_id,))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted


# =====================================================================
# PRODUCTION BATCHES & BATCH MATERIAL CONFIGURATION
# =====================================================================
def _fetch_batch_materials(conn: sqlite3.Connection, production_number: str) -> List[Dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT rm.id AS material_id, rm.code, rm.name, rm.category, rm.supplier, rm.unit,
               bm.lot_number, bm.ratio
        FROM batch_materials bm
        JOIN raw_materials rm ON rm.id = bm.material_id
        WHERE bm.production_number = ?
        ORDER BY rm.category, rm.name
        """,
        (production_number,),
    ).fetchall()
    return [
        {
            "materialId": int(r["material_id"]),
            "code": r["code"],
            "name": r["name"],
            "category": r["category"],
            "supplier": r["supplier"],
            "unit": r["unit"],
            "lotNumber": r["lot_number"],
            "ratio": r["ratio"],
        }
        for r in rows
    ]


def _row_to_batch(conn: sqlite3.Connection, r: sqlite3.Row) -> Dict[str, Any]:
    pn = r["production_number"]
    keys = r.keys()
    return {
        "productionNumber": pn,
        "materialCategory": r["material_category"],
        "notes": r["notes"],
        "isActive": bool(r["is_active"]),
        "isArchived": bool(r["is_archived"]) if "is_archived" in keys else False,
        "archivedAt": r["archived_at"] if "archived_at" in keys else None,
        "createdAt": r["created_at"],
        "updatedAt": r["updated_at"],
        "materials": _fetch_batch_materials(conn, pn),
    }


def list_production_batches(include_archived: bool = True) -> List[Dict[str, Any]]:
    conn = get_conn()
    if include_archived:
        rows = conn.execute(
            "SELECT * FROM production_batches ORDER BY is_archived ASC, is_active DESC, updated_at DESC, production_number ASC"
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM production_batches WHERE is_archived = 0 ORDER BY is_active DESC, updated_at DESC, production_number ASC"
        ).fetchall()
    result = [_row_to_batch(conn, r) for r in rows]
    conn.close()
    return result


def get_production_batch(production_number: str) -> Optional[Dict[str, Any]]:
    pn = _clean_code(production_number)
    if not pn:
        return None
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM production_batches WHERE production_number = ?", (pn,)
    ).fetchone()
    result = _row_to_batch(conn, row) if row else None
    conn.close()
    return result


def get_active_production_batch() -> Optional[Dict[str, Any]]:
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM production_batches WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1"
    ).fetchone()
    result = _row_to_batch(conn, row) if row else None
    conn.close()
    return result


def upsert_production_batch(
    production_number: str,
    material_category: str = "All",
    notes: str = "",
    materials: Optional[List[Dict[str, Any]]] = None,
    is_active: Optional[bool] = None,
) -> Dict[str, Any]:
    pn = _clean_code(production_number)
    if not pn:
        raise ValueError("Production number must contain alphanumeric characters")
    now_iso = datetime.now(timezone.utc).isoformat()
    conn = get_conn()
    try:
        cur = conn.cursor()
        existing = cur.execute(
            "SELECT is_active FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()

        active_flag = (
            1 if is_active is True else (0 if is_active is False else (int(existing["is_active"]) if existing else 0))
        )
        if active_flag == 1:
            cur.execute("UPDATE production_batches SET is_active = 0")

        if existing:
            cur.execute(
                """
                UPDATE production_batches
                SET material_category = ?, notes = ?, is_active = ?, updated_at = ?
                WHERE production_number = ?
                """,
                (material_category, notes.strip(), active_flag, now_iso, pn),
            )
        else:
            cur.execute(
                """
                INSERT INTO production_batches (
                    production_number, material_category, notes, is_active, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (pn, material_category, notes.strip(), active_flag, now_iso, now_iso),
            )

        if materials is not None:
            cur.execute("DELETE FROM batch_materials WHERE production_number = ?", (pn,))
            for item in materials:
                mat_id = int(item["materialId"])
                lot = str(item.get("lotNumber") or "").strip()
                ratio = str(item.get("ratio") or "").strip()
                # Verify material exists
                exists_mat = cur.execute("SELECT 1 FROM raw_materials WHERE id = ?", (mat_id,)).fetchone()
                if exists_mat:
                    cur.execute(
                        """
                        INSERT OR REPLACE INTO batch_materials (production_number, material_id, lot_number, ratio)
                        VALUES (?, ?, ?, ?)
                        """,
                        (pn, mat_id, lot, ratio),
                    )

        conn.commit()
        row = cur.execute(
            "SELECT * FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()
        return _row_to_batch(conn, row)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def set_active_production_batch(production_number: str) -> Optional[Dict[str, Any]]:
    pn = _clean_code(production_number)
    if not pn:
        return None
    now_iso = datetime.now(timezone.utc).isoformat()
    conn = get_conn()
    try:
        cur = conn.cursor()
        exists = cur.execute(
            "SELECT is_archived FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()
        if not exists:
            return None
        cur.execute("UPDATE production_batches SET is_active = 0")
        cur.execute(
            "UPDATE production_batches SET is_active = 1, is_archived = 0, archived_at = NULL, updated_at = ? WHERE production_number = ?",
            (now_iso, pn),
        )
        conn.commit()
        row = cur.execute(
            "SELECT * FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()
        return _row_to_batch(conn, row)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def set_batch_archived(production_number: str, archived: bool) -> Optional[Dict[str, Any]]:
    pn = _clean_code(production_number)
    if not pn:
        return None
    now_iso = datetime.now(timezone.utc).isoformat()
    conn = get_conn()
    try:
        cur = conn.cursor()
        exists = cur.execute(
            "SELECT 1 FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()
        if not exists:
            return None
        if archived:
            cur.execute(
                """
                UPDATE production_batches
                SET is_archived = 1, is_active = 0, archived_at = ?, updated_at = ?
                WHERE production_number = ?
                """,
                (now_iso, now_iso, pn),
            )
        else:
            cur.execute(
                """
                UPDATE production_batches
                SET is_archived = 0, archived_at = NULL, updated_at = ?
                WHERE production_number = ?
                """,
                (now_iso, pn),
            )
        conn.commit()
        row = cur.execute(
            "SELECT * FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()
        return _row_to_batch(conn, row)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def get_production_batch_details(production_number: str) -> Optional[Dict[str, Any]]:
    pn = _clean_code(production_number)
    if not pn:
        return None
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM production_batches WHERE production_number = ?", (pn,)
    ).fetchone()
    pieces_rows = conn.execute(
        """
        SELECT * FROM piece_barcodes
        WHERE production_number = ?
        ORDER BY created_at DESC, rowid DESC
        """,
        (pn,),
    ).fetchall()
    pieces = [_row_to_piece(r) for r in pieces_rows]

    if row:
        batch = _row_to_batch(conn, row)
    elif pieces:
        # Synthesize metadata if pieces exist for an ad-hoc production number
        now_iso = datetime.now(timezone.utc).isoformat()
        batch = {
            "productionNumber": pn,
            "materialCategory": "All",
            "notes": "",
            "isActive": False,
            "isArchived": False,
            "archivedAt": None,
            "createdAt": pieces[-1]["createdAt"] if pieces else now_iso,
            "updatedAt": pieces[0]["createdAt"] if pieces else now_iso,
            "materials": pieces[0].get("rawMaterials") or [],
        }
    else:
        conn.close()
        return None

    conn.close()
    total = len(pieces)
    g1 = sum(1 for p in pieces if p["grade"] == "G1")
    g2 = sum(1 for p in pieces if p["grade"] == "G2")
    sc = sum(1 for p in pieces if p["grade"] == "SC")
    yield_pct = round((g1 / total) * 100, 1) if total > 0 else 0.0
    return {
        "batch": batch,
        "summary": {
            "total": total,
            "g1": g1,
            "g2": g2,
            "sc": sc,
            "yieldPct": yield_pct,
        },
        "pieces": pieces,
    }


def delete_production_batch(production_number: str) -> bool:
    pn = _clean_code(production_number)
    if not pn:
        return False
    conn = get_conn()
    cur = conn.execute("DELETE FROM production_batches WHERE production_number = ?", (pn,))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted


def _resolve_batch_context(
    conn: sqlite3.Connection, requested_pn: Optional[str]
) -> Tuple[str, List[Dict[str, Any]]]:
    """Resolve production number and its configured raw materials snapshot."""
    pn = _clean_code(requested_pn or "")
    if pn:
        row = conn.execute(
            "SELECT production_number FROM production_batches WHERE production_number = ?", (pn,)
        ).fetchone()
        if row:
            return (pn, _fetch_batch_materials(conn, pn))
        # Custom ad-hoc production number not yet in batches table
        return (pn, [])

    active = conn.execute(
        "SELECT production_number FROM production_batches WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1"
    ).fetchone()
    if active:
        active_pn = active["production_number"]
        return (active_pn, _fetch_batch_materials(conn, active_pn))
    return ("", [])


# =====================================================================
# PIECE BARCODES & SCANNING
# =====================================================================
def generate_batch(
    model_code: str,
    prod_date: str,
    grade: str,
    quantity: int,
    defect_reason: str = "",
    notes: str = "",
    inspector: str = "QC Inspector 1",
    production_number: Optional[str] = None,
) -> List[Dict[str, Any]]:
    model = get_model(model_code)
    if not model:
        raise ValueError(f"Model {model_code} not found")

    mmyydd = iso_to_mmyydd(prod_date)
    seq_key = f"{model['code']}_{mmyydd}"
    now_iso = datetime.now(timezone.utc).isoformat()

    conn = get_conn()
    cur = conn.cursor()
    resolved_pn, batch_mats = _resolve_batch_context(conn, production_number)
    raw_mats_json = json.dumps(batch_mats)

    row = cur.execute("SELECT last_seq FROM barcode_sequences WHERE seq_key = ?", (seq_key,)).fetchone()
    last_seq = int(row["last_seq"]) if row else 0

    created: List[Dict[str, Any]] = []
    for _ in range(quantity):
        last_seq += 1
        barcode = build_piece_barcode(model["code"], prod_date, grade, last_seq)
        cur.execute(
            """
            INSERT INTO piece_barcodes (
                barcode, model_code, material, name_en, name_ar,
                grade, prod_date, qc_date, qc_time, status,
                seq, defect_reason, notes, inspector,
                production_number, raw_materials_json, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'PRINTED', ?, ?, ?, ?, ?, ?, ?)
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
                resolved_pn,
                raw_mats_json,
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
                "productionNumber": resolved_pn,
                "rawMaterials": batch_mats,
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


def scan_piece(
    raw_barcode: str,
    inspector: str = "QC Inspector 1",
    production_number: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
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
        raise ValueError("Invalid barcode format. Expected MODEL-MMYYDD-G1|G2|SC-SEQ")

    model = get_model(parsed["modelCode"])
    material = model["material"] if model else "Foam"
    name_en = model["nameEn"] if model else parsed["modelCode"]
    name_ar = model["nameAr"] if model else ""
    seq_key = f"{parsed['modelCode']}_{parsed['dateToken']}"
    resolved_pn, batch_mats = _resolve_batch_context(conn, production_number)
    raw_mats_json = json.dumps(batch_mats)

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
            seq, defect_reason, notes, inspector,
            production_number, raw_materials_json, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCANNED', ?, '', 'Scanned directly via barcode', ?, ?, ?, ?)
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
            resolved_pn,
            raw_mats_json,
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


def update_piece_defect(
    raw_barcode: str,
    defect_reason: str = "",
    notes: str = "",
) -> Optional[Dict[str, Any]]:
    code = raw_barcode.strip().upper()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE piece_barcodes
        SET defect_reason = ?, notes = ?
        WHERE barcode = ?
        """,
        ((defect_reason or "").strip(), (notes or "").strip(), code),
    )
    if cur.rowcount == 0:
        conn.close()
        return None
    conn.commit()
    row = cur.execute("SELECT * FROM piece_barcodes WHERE barcode = ?", (code,)).fetchone()
    conn.close()
    return _row_to_piece(row) if row else None


def execute_command_print(
    model_code: str,
    grade: str,
    prod_date: str,
    inspector: str = "QC Inspector 1",
    production_number: Optional[str] = None,
) -> Dict[str, Any]:
    clean_code = model_code.strip().upper()
    clean_grade = grade.strip().upper()
    if clean_grade not in ("G1", "G2", "SC"):
        raise ValueError(f"Invalid grade {grade}")

    mmyydd = iso_to_mmyydd(prod_date)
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

        resolved_pn, batch_mats = _resolve_batch_context(conn, production_number)
        raw_mats_json = json.dumps(batch_mats)

        seq_key = f"{model['code']}_{mmyydd}"
        seq_row = cur.execute(
            "SELECT last_seq FROM barcode_sequences WHERE seq_key = ?",
            (seq_key,),
        ).fetchone()
        next_seq = (int(seq_row["last_seq"]) if seq_row else 0) + 1
        barcode = build_piece_barcode(model["code"], prod_date, clean_grade, next_seq)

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
                seq, defect_reason, notes, inspector,
                production_number, raw_materials_json, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCANNED', ?, '', '1-Scan Command Mode', ?, ?, ?, ?)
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
                resolved_pn,
                raw_mats_json,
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


def get_daily_archive() -> List[Dict[str, Any]]:
    """Return all completed days (grouped by qc_date DESC) with per-model counts and G2/SC defect reasons."""
    conn = get_conn()
    rows_raw = conn.execute(
        """
        SELECT * FROM piece_barcodes
        WHERE status = 'SCANNED' AND qc_date IS NOT NULL AND qc_date != ''
        ORDER BY qc_date DESC, qc_time DESC, rowid DESC
        """
    ).fetchall()
    conn.close()

    days_map: Dict[str, List[Dict[str, Any]]] = {}
    for r in rows_raw:
        p = _row_to_piece(r)
        days_map.setdefault(p["qcDate"], []).append(p)

    archive: List[Dict[str, Any]] = []
    for day_str in sorted(days_map.keys(), reverse=True):
        day_pieces = days_map[day_str]
        total = len(day_pieces)
        g1 = sum(1 for p in day_pieces if p["grade"] == "G1")
        g2 = sum(1 for p in day_pieces if p["grade"] == "G2")
        sc = sum(1 for p in day_pieces if p["grade"] == "SC")

        by_model: Dict[str, Dict[str, Any]] = {}
        for p in day_pieces:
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
                    "_g2Map": {},
                    "_scMap": {},
                    "defectPieces": [],
                },
            )
            m[p["grade"]] = m.get(p["grade"], 0) + 1
            m["total"] += 1
            if p["grade"] in ("G2", "SC"):
                reason_lbl = (p.get("defectReason") or "").strip() or "Unspecified"
                bucket = m["_g2Map"] if p["grade"] == "G2" else m["_scMap"]
                bucket[reason_lbl] = bucket.get(reason_lbl, 0) + 1
                m["defectPieces"].append(
                    {
                        "barcode": p["barcode"],
                        "grade": p["grade"],
                        "defectReason": p.get("defectReason", ""),
                        "notes": p.get("notes", ""),
                        "productionNumber": p.get("productionNumber", ""),
                        "qcTime": p.get("qcTime") or "",
                        "inspector": p.get("inspector", ""),
                    }
                )

        models_list = []
        for m in sorted(by_model.values(), key=lambda x: (-x["total"], x["code"])):
            mt = m["total"]
            g2_reasons = [
                {"reason": k, "count": v}
                for k, v in sorted(m.pop("_g2Map").items(), key=lambda kv: (-kv[1], kv[0]))
            ]
            sc_reasons = [
                {"reason": k, "count": v}
                for k, v in sorted(m.pop("_scMap").items(), key=lambda kv: (-kv[1], kv[0]))
            ]
            m["g1Pct"] = round((m["G1"] / mt) * 100, 1) if mt > 0 else 0.0
            m["g2Pct"] = round((m["G2"] / mt) * 100, 1) if mt > 0 else 0.0
            m["scPct"] = round((m["SC"] / mt) * 100, 1) if mt > 0 else 0.0
            m["g2Reasons"] = g2_reasons
            m["scReasons"] = sc_reasons
            models_list.append(m)

        archive.append(
            {
                "date": day_str,
                "totalScanned": total,
                "totalG1": g1,
                "totalG2": g2,
                "totalSC": sc,
                "g1Pct": round((g1 / total) * 100, 1) if total > 0 else 0.0,
                "g2Pct": round((g2 / total) * 100, 1) if total > 0 else 0.0,
                "scPct": round((sc / total) * 100, 1) if total > 0 else 0.0,
                "modelsCount": len(models_list),
                "models": models_list,
            }
        )

    return archive


# =====================================================================
# WAREHOUSE BOX PACKING LABELS
# =====================================================================
def generate_box_labels(
    model_code: str,
    pack_date: str,
    grade: str,
    pieces_qty: int,
    box_count: int = 1,
    production_number: str = "",
    notes: str = "",
    packer: str = "QC Inspector 1",
) -> List[Dict[str, Any]]:
    model = get_model(model_code)
    if not model:
        raise ValueError(f"Model {model_code} not found")

    mmyydd = iso_to_mmyydd(pack_date)
    seq_key = f"BOX_{model['code']}_{mmyydd}"
    now_iso = datetime.now(timezone.utc).isoformat()
    clean_pn = _clean_code(production_number)

    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT last_seq FROM barcode_sequences WHERE seq_key = ?", (seq_key,)).fetchone()
    last_seq = int(row["last_seq"]) if row else 0

    created: List[Dict[str, Any]] = []
    for _ in range(box_count):
        last_seq += 1
        box_barcode = f"BOX-{model['code']}-{mmyydd}-{grade}-{last_seq:04d}"
        cur.execute(
            """
            INSERT INTO box_labels (
                box_barcode, model_code, material, name_en, name_ar,
                grade, pack_date, production_number, pieces_qty,
                notes, packer, seq, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                box_barcode,
                model["code"],
                model["material"],
                model["nameEn"],
                model["nameAr"],
                grade,
                pack_date,
                clean_pn,
                int(pieces_qty),
                (notes or "").strip(),
                (packer or "").strip(),
                last_seq,
                now_iso,
            ),
        )
        created.append(
            {
                "boxBarcode": box_barcode,
                "modelCode": model["code"],
                "material": model["material"],
                "nameEn": model["nameEn"],
                "nameAr": model["nameAr"],
                "grade": grade,
                "packDate": pack_date,
                "productionNumber": clean_pn,
                "piecesQty": int(pieces_qty),
                "notes": (notes or "").strip(),
                "packer": (packer or "").strip(),
                "seq": last_seq,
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


def list_box_labels(limit: int = 500) -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM box_labels ORDER BY created_at DESC, rowid DESC LIMIT ?",
        (limit,),
    ).fetchall()
    conn.close()
    return [_row_to_box_label(r) for r in rows]


def delete_box_label(box_barcode: str) -> bool:
    conn = get_conn()
    cur = conn.execute("DELETE FROM box_labels WHERE box_barcode = ?", (box_barcode.strip().upper(),))
    conn.commit()
    deleted = cur.rowcount > 0
    conn.close()
    return deleted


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
        "rawMaterials": list_raw_materials(),
        "batches": list_production_batches(),
        "boxLabels": list_box_labels(limit=50000),
    }


def import_backup(
    models: List[Dict[str, Any]],
    pieces: List[Dict[str, Any]],
    sequences: Dict[str, int],
    raw_materials: Optional[List[Dict[str, Any]]] = None,
    batches: Optional[List[Dict[str, Any]]] = None,
) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM piece_barcodes")
    cur.execute("DELETE FROM barcode_sequences")
    cur.execute("DELETE FROM product_models")
    for m in models:
        cur.execute(
            "INSERT OR REPLACE INTO product_models (code, material, name_en, name_ar, std_box_qty) VALUES (?, ?, ?, ?, ?)",
            (m["code"].upper(), m["material"], m["nameEn"], m.get("nameAr", ""), m.get("stdBoxQty")),
        )
    for k, v in sequences.items():
        cur.execute("INSERT OR REPLACE INTO barcode_sequences (seq_key, last_seq) VALUES (?, ?)", (k, int(v)))

    if raw_materials:
        cur.execute("DELETE FROM batch_materials")
        cur.execute("DELETE FROM production_batches")
        cur.execute("DELETE FROM raw_materials")
        now_iso = datetime.now(timezone.utc).isoformat()
        for rm in raw_materials:
            cur.execute(
                """
                INSERT OR REPLACE INTO raw_materials (id, code, name, category, supplier, unit, notes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    int(rm["id"]),
                    rm["code"].upper(),
                    rm["name"],
                    rm.get("category", "Both"),
                    rm.get("supplier", ""),
                    rm.get("unit", "kg"),
                    rm.get("notes", ""),
                    rm.get("createdAt") or now_iso,
                ),
            )
    if batches:
        now_iso = datetime.now(timezone.utc).isoformat()
        for b in batches:
            pn = b["productionNumber"].upper()
            cur.execute(
                """
                INSERT OR REPLACE INTO production_batches (
                    production_number, material_category, notes, is_active, is_archived, archived_at, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    pn,
                    b.get("materialCategory", "All"),
                    b.get("notes", ""),
                    1 if b.get("isActive") else 0,
                    1 if b.get("isArchived") else 0,
                    b.get("archivedAt"),
                    b.get("createdAt") or now_iso,
                    b.get("updatedAt") or now_iso,
                ),
            )
            for bm in b.get("materials", []):
                cur.execute(
                    """
                    INSERT OR REPLACE INTO batch_materials (production_number, material_id, lot_number, ratio)
                    VALUES (?, ?, ?, ?)
                    """,
                    (pn, int(bm["materialId"]), bm.get("lotNumber", ""), bm.get("ratio", "")),
                )

    for p in pieces:
        cur.execute(
            """
            INSERT OR REPLACE INTO piece_barcodes (
                barcode, model_code, material, name_en, name_ar,
                grade, prod_date, qc_date, qc_time, status,
                seq, defect_reason, notes, inspector,
                production_number, raw_materials_json, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                p["barcode"],
                p["modelCode"],
                p["material"],
                p["nameEn"],
                p.get("nameAr", ""),
                p["grade"],
                p["prodDate"],
                p.get("qcDate"),
                p.get("qcTime"),
                p["status"],
                int(p["seq"]),
                p.get("defectReason", ""),
                p.get("notes", ""),
                p.get("inspector", ""),
                p.get("productionNumber", ""),
                json.dumps(p.get("rawMaterials") or []),
                p.get("createdAt") or datetime.now(timezone.utc).isoformat(),
            ),
        )
    conn.commit()
    conn.close()
