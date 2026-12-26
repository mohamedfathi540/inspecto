#!/usr/bin/env python3
"""Idempotent CLI seeder to populate standard Arabic process flowcharts for all Inspecto products.

- Creates standard parts for every product (shoes vs standard foam/cover/packing products).
- Creates the `inner_cover` flowchart ONLY for products that actually have an inner cover
  (verified via BOM `Inner Cover` stage or product_specifications `has_inner_cover` / `inner_cover_specs`).
- Skips any (model_code, part_slug) that already has flowchart steps so manual edits are never overwritten.
"""

from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Tuple

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import get_conn, init_db  # noqa: E402

# (node_type, title_ar, desc_ar, qc_ar)
STANDARD_TEMPLATES_AR: Dict[str, List[Tuple[str, str, str, str]]] = {
    "foam_injection": [
        (
            "start",
            "تنظيف القالب ووضع الشمع العازل والتسخين",
            "تنظيف تجويف القالب ورش المادة العازلة والشمع والتأكد من درجة الحرارة.",
            "قالب نظيف وخالٍ من الرواسب",
        ),
        (
            "process",
            "خلط الكيماويات وحقن الفوم",
            "التأكد من تشغيلات الأيزو والبوليول وحقن الوزن المطلوب داخل القالب.",
            "مطابقة نسبة الخلط والوزن الخام",
        ),
        (
            "process",
            "التصلب والفك والتشذيب",
            "ترك القطعة للتصلب الكامل ثم الفك وتنظيف الزوائد.",
            "",
        ),
        (
            "qc_check",
            "فحص جودة الفوم (الوزن والأبعاد والارتداد)",
            "فحص السطح ضد الفراغات أو التشققات وقياس الوزن والأبعاد وزمن الارتداد.",
            "خالي من الفراغات ومطابق للوزن والأبعاد",
        ),
        (
            "end",
            "لصق باركود القطعة والتسليم لخط الكسوة",
            "طباعة ولصق باركود الفرز وتحويل القطع المقبولة للتلبيس.",
            "",
        ),
    ],
    "outer_cover": [
        (
            "start",
            "فحص القماش والفرد والقص",
            "فحص درجة اللون وخلو القماش من العيوب ثم الفرد والقص طبقاً للباترون.",
            "خالي من العيوب والبقع واختلاف اللون",
        ),
        (
            "process",
            "الخياطة وتركيب السوستة والجرار",
            "تجميع أجزاء الكسوة وتركيب السوستة والجرار والأستك أو الكلبس إن وجد.",
            "",
        ),
        (
            "process",
            "تركيب ليبول HT وتنظيف الخيوط",
            "تثبيت ليبول HT في موضعه المحدد وتنظيف جميع الخيوط الزائدة.",
            "",
        ),
        (
            "qc_check",
            "فحص جودة الكسوة الخارجية",
            "اختبار سلاسة السوستة ومتانة الغرز وموضع الليبول والنظافة العامة.",
            "سوستة سلسة وغرز متماسكة بدون خيوط زائدة",
        ),
    ],
    "inner_cover": [
        (
            "start",
            "قص قماش البراسولا الداخلي",
            "قص أجزاء الكسوة الداخلية من قماش البراسولا الأبيض حسب المقاس.",
            "",
        ),
        (
            "process",
            "خياطة الأوفرلوك والتلبيس",
            "تقفيل الكسوة الداخلية بالأوفرلوك وتلبيسها على قطعة الفوم.",
            "خياطة نظيفة وتلبيس محكم بدون كرمشة",
        ),
    ],
    "bag_packing": [
        (
            "start",
            "قص المشمع PVC وقماش البطانة",
            "قص مشمع الشنط الكلير وقماش البطانة الأسود حسب مقاس الشنطة.",
            "مشمع شفاف خالي من الخدوش أو التكسير",
        ),
        (
            "process",
            "تركيب بكر BA واليد PA وسوستة الشنطة",
            "خياطة البكر المحيطي وتثبيت اليد وتركيب سوستة الشنطة.",
            "",
        ),
        (
            "qc_check",
            "فحص خياطة الشنطة وقوة تحمل اليد",
            "التأكد من متانة خياطة اليد وسلاسة السوستة ونظافة التقفيل.",
            "يد متماسكة وسوستة تعمل بسلاسة",
        ),
    ],
    "packing": [
        (
            "start",
            "تجميع الفوم داخل الكسوة وإغلاق السوستة",
            "إدخال الفوم داخل الكسوة وضبط الزوايا وإغلاق السوستة.",
            "",
        ),
        (
            "process",
            "وضع البروشور والتعبئة في الشنطة أو العلبة",
            "وضع البروشور في الواجهة وإغلاق الشنطة أو العلبة بإحكام.",
            "بروشور مطابق للموديل وعبوة نظيفة",
        ),
        (
            "qc_check",
            "الفحص النهائي ومراجعة الباركود",
            "التأكد من كود الموديل واللون والنظافة والباركود قبل التقفيل.",
            "مطابقة 100% لمواصفة المنتج",
        ),
        (
            "end",
            "التعبئة في الكرتونة الرئيسية والتسليم للمخزن",
            "تعبئة العدد القياسي في الكرتونة ولصق ليبل الكرتونة والتسليم للمخزن.",
            "",
        ),
    ],
    "shoes_upper": [
        (
            "start",
            "قص الجلد والبطانة والإسفنج",
            "قص الجلد الخارجي وقماش البطانة والإسفنج حسب المقاس.",
            "خالي من عيوب الجلد أو القطع",
        ),
        (
            "process",
            "تجهيز الوجه وتخفيف الحواف",
            "تجهيز حواف الوجه ولصق البطانة والإسفنج وتحديد خطوط الخياطة.",
            "",
        ),
    ],
    "shoes_sole": [
        (
            "start",
            "تجهيز النعل والفرش الداخلي",
            "قص الفرش الداخلي وفحص النعل وتنظيفه بالأسيتون.",
            "تطابق الفردتين وخلو النعل من التشققات",
        ),
    ],
    "shoes_stitching": [
        (
            "process",
            "خياطة الوجه وتركيب الأسكوتش والحلقات",
            "خياطة الوجه بخيط الأحذية وتركيب الأسكوتش والبكر والحلقات المعدنية.",
            "غرز منتظمة وتثبيت محكم للأسكوتش والحلقات",
        ),
    ],
    "shoes_assembly": [
        (
            "process",
            "الشد على القالب واللصق والكبس",
            "وضع الكولة ولصق الوجه بالنعل والكبس والتشطيب بالفنش المط.",
            "",
        ),
        (
            "qc_check",
            "فحص قوة اللصق والتشطيب النهائي",
            "فحص ثبات اللصق على كامل المحيط وإزالة أي آثار كولة ومطابقة الفردتين.",
            "بدون فتحات في النعل وتشطيب نظيف",
        ),
    ],
}

NEGATIVE_INNER_VALUES = {"", "no", "none", "n/a", "false", "0", "لا", "لا يوجد", "بدون", "-"}


def _has_inner_cover(has_bom_inner: bool, has_inner_spec: str, inner_specs: str) -> bool:
    if has_bom_inner:
        return True
    norm_has = (has_inner_spec or "").strip().lower()
    if norm_has and norm_has not in NEGATIVE_INNER_VALUES:
        return True
    norm_specs = (inner_specs or "").strip().lower()
    if norm_specs and norm_specs not in NEGATIVE_INNER_VALUES:
        return True
    return False


def main() -> int:
    init_db()
    conn = get_conn()
    now_iso = datetime.now(timezone.utc).isoformat()

    bom_inner_models = {
        r["model_code"]
        for r in conn.execute(
            "SELECT DISTINCT model_code FROM product_material_links WHERE usage_stage = 'Inner Cover'"
        ).fetchall()
    }

    products = conn.execute(
        """
        SELECT m.code, COALESCE(m.category_slug, '') AS category_slug,
               COALESCE(s.has_inner_cover, '') AS has_inner_cover,
               COALESCE(s.inner_cover_specs, '') AS inner_cover_specs
        FROM product_models m
        LEFT JOIN product_specifications s ON s.model_code = m.code
        ORDER BY m.code ASC
        """
    ).fetchall()

    existing_parts = {
        (r["model_code"], r["part_slug"])
        for r in conn.execute(
            "SELECT DISTINCT model_code, part_slug FROM product_flowchart_steps"
        ).fetchall()
    }

    parts_created = 0
    parts_skipped = 0
    steps_created = 0
    inner_cover_products: List[str] = []

    try:
        cur = conn.cursor()
        for p in products:
            code = p["code"]
            cat = p["category_slug"]

            if cat == "shoes":
                target_parts = [
                    "shoes_upper",
                    "shoes_sole",
                    "shoes_stitching",
                    "shoes_assembly",
                    "packing",
                ]
            else:
                target_parts = ["foam_injection", "outer_cover", "bag_packing", "packing"]
                if _has_inner_cover(
                    code in bom_inner_models,
                    p["has_inner_cover"],
                    p["inner_cover_specs"],
                ):
                    target_parts.insert(2, "inner_cover")
                    inner_cover_products.append(code)

            for part_slug in target_parts:
                if (code, part_slug) in existing_parts:
                    parts_skipped += 1
                    continue
                tpl_steps = STANDARD_TEMPLATES_AR.get(part_slug, [])
                for idx, (node_type, title, desc, qc) in enumerate(tpl_steps, 1):
                    cur.execute(
                        """
                        INSERT INTO product_flowchart_steps (
                            model_code, part_slug, step_order, title, description,
                            node_type, qc_criteria, photo_path, created_by, created_at, updated_at
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'system', ?, ?)
                        """,
                        (code, part_slug, idx, title, desc, node_type, qc, now_iso, now_iso),
                    )
                    steps_created += 1
                parts_created += 1
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    print(f"Total products processed: {len(products)}")
    print(f"Part flowcharts created: {parts_created} | already existed (skipped): {parts_skipped}")
    print(f"Total flowchart steps inserted: {steps_created}")
    print(f"Products with Inner Cover flowchart ({len(inner_cover_products)}): {inner_cover_products}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
