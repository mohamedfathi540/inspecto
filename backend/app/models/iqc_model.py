"""SQLite persistence & smart default checklist generator for Incoming Material Inspection (IQC)."""

import json
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _parse_json(raw: Optional[str], fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def _default_doc_code(material_code: str) -> str:
    clean = (material_code or "MAT").strip().upper().replace(" ", "-")
    return f"IQC-FRM-{clean}"


def build_default_template_for_material(mat: Dict[str, Any]) -> Dict[str, Any]:
    """Generate a tailored Arabic starter IQC template (approve/reject specs + step-by-step how-to-check checklist)
    based on the material's factory section, sub_category, name, and known specs."""
    section = (mat.get("sectionSlug") or "foam_injection").lower()
    sub = (mat.get("subCategory") or "").lower()
    name_low = (mat.get("materialName") or "").lower()
    specs = mat.get("specs") or {}
    doc_code = _default_doc_code(mat.get("materialCode", ""))

    # ── 1. FOAM INJECTION (الكيماويات، البوليول، الإيزوسيانات، الجل، المحفزات) ──
    if section == "foam_injection":
        density_spec = f"الكثافة المستهدفة {specs['density_kg_m3']} كجم/م³ (±5%)" if specs.get("density_kg_m3") else "مطابقة لمدى شهادة التحليل COA (±5%)"
        visc_spec = f"اللزوجة المستهدفة {specs['viscosity_cps']} cPs (±10%)" if specs.get("viscosity_cps") else "مطابقة لمواصفة اللزوجة في شهادة التحليل COA"
        temp_spec = f"{specs['storage_temp_c']} °م" if specs.get("storage_temp_c") else "18–25 °م في مخزن جاف ومظلل"

        return {
            "docCode": doc_code,
            "revision": "1.0",
            "approveSpecs": (
                "• وجود شهادة تحليل (COA) وصحيفة سلامة (SDS) مطابقة لرقم التشغيلة (Lot) على البراميل.\n"
                "• البراميل / العبوات محكمة الغلق وسليمة تماماً بدون تسريب أو تعرض للرطوبة.\n"
                f"• صلاحية متبقية ≥ 6 أشهر؛ {density_spec}؛ {visc_spec}.\n"
                "• نجاح اختبار الخلط المعملي (Cup-Mix) من حيث زمن الفوران والتصلب وتجانس المسام."
            ),
            "rejectSpecs": (
                "• عدم وجود شهادة تحليل (COA) أو اختلاف رقم التشغيلة بين الشهادة وملصق البرميل.\n"
                "• أختام مكسورة، براميل مثقوبة أو بها تسريب، تبلور، انفصال طبقات، أو انتهاء الصلاحية.\n"
                "• وجود شوائب أو مياه أو رائحة/لون غير طبيعي أو فشل اختبار الخلط المعملي."
            ),
            "samplingPlan": "فحص 100% من أختام وملصقات البراميل؛ سحب عينة من 10% من البراميل (برميل واحد على الأقل لكل تشغيلة) للفحص المعملي.",
            "toolsRequired": "ميزان رقمي (0.1 جم)، مقياس لزوجة / هيدرومتر، أكواب خلط معملية، ترمومتر، ساعة إيقاف",
            "storageConditions": f"يُخزن محكم الغلق في درجة حرارة {temp_spec} بعيداً عن أشعة الشمس المباشرة والرطوبة.",
            "checklistItems": [
                {
                    "id": "chem-1",
                    "titleEn": "COA, SDS & Lot Traceability",
                    "titleAr": "التحقق من شهادة التحليل (COA) ورقم التشغيلة والصلاحية",
                    "howToCheck": "مطابقة شهادة التحليل (COA) وإذن التسليم مع الملصقات الفعلية على جميع البراميل الواردة، والتأكد من رقم التشغيلة وتاريخ الإنتاج والانتهاء.",
                    "approveCriteria": "شهادة COA مرفقة ومطابقة 100% لرقم التشغيلة، وصلاحية متبقية ≥ 6 أشهر.",
                    "rejectCriteria": "عدم وجود شهادة COA، اختلاف رقم التشغيلة، أو خامة منتهية/قاربت على الانتهاء.",
                    "testTool": "فحص مستندي وظاهري",
                    "required": True,
                },
                {
                    "id": "chem-2",
                    "titleEn": "Drum Integrity, Seals & Net Weight",
                    "titleAr": "سلامة البراميل والأختام والوزن الصافي",
                    "howToCheck": "فحص جميع البراميل للتأكد من عدم وجود انبعاجات أو صدأ أو تسريب أو كسر في أختام الأمان، ووزن برميل واحد على الأقل من كل بالة على الميزان الأرضي.",
                    "approveCriteria": "جميع الأختام سليمة، لا يوجد أي تسريب، والوزن الصافي في حدود ±1% من الفاتورة.",
                    "rejectCriteria": "ختم مكسور، تسريب بالبرميل، انتفاخ الغطاء، أو عجز في الوزن > 1%.",
                    "testTool": "ميزان أرضي / فحص ظاهري",
                    "required": True,
                },
                {
                    "id": "chem-3",
                    "titleEn": "Visual Appearance & Homogeneity",
                    "titleAr": "الفحص الظاهري واللون والتجانس",
                    "howToCheck": "سحب عينة 200 مل في كوب زجاجي شفاف من أعلى ومنتصف البرميل المختار وفحصها تحت إضاءة بيضاء قوية.",
                    "approveCriteria": "سائل صافي ومتجانس مطابق للون القياسي بدون رواسب أو تكتلات أو تبلور.",
                    "rejectCriteria": "وجود تبلور، كتل متجلطة، تغير داكن في اللون، عكارة، أو شوائب غريبة.",
                    "testTool": "كوب زجاجي شفاف",
                    "required": True,
                },
                {
                    "id": "chem-4",
                    "titleEn": "Viscosity & Density Check",
                    "titleAr": "فحص اللزوجة والكثافة",
                    "howToCheck": "تثبيت درجة حرارة العينة عند 25 °م ثم قياس اللزوجة والكثافة ومقارنتها بحدود شهادة التحليل COA.",
                    "approveCriteria": f"{visc_spec}؛ {density_spec}.",
                    "rejectCriteria": "خروج اللزوجة أو الكثافة عن الحدود المسموحة في شهادة التحليل.",
                    "testTool": "مقياس لزوجة / هيدرومتر / ترمومتر",
                    "required": True,
                },
                {
                    "id": "chem-5",
                    "titleEn": "Lab Cup-Mix Reaction Trial",
                    "titleAr": "اختبار خلط معملي (Cup-Mix Trial)",
                    "howToCheck": "خلط العينة مع المادة المقابلة القياسية بالنسبة المقررة لمدة 8–10 ثوانٍ، وتسجيل زمن الكريم والارتفاع والجفاف وفحص مسام الفوم بعد التصلب.",
                    "approveCriteria": "أزمنة التفاعل في حدود ±5 ثوانٍ من القياسي؛ مسام ناعمة ومتجانسة بدون هبوط أو تشققات.",
                    "rejectCriteria": "هبوط الفوم (Collapse)، مسام مغلقة أو خشنة، احتراق داخلي، أو تفاعل خارج المواصفة.",
                    "testTool": "خلاط معملي، ميزان رقمي، ساعة إيقاف",
                    "required": True,
                },
            ],
        }

    # ── 2. SEWING LINE (أقمشة الكسوة الخارجية والداخلية، السوست، الإكسسوار، الخيوط) ──
    if section == "sewing_line":
        is_trim = any(k in sub or k in name_low for k in ("zipper", "trim", "thread", "elastic", "velcro", "سوست", "خيط", "استك", "اكسسوار"))
        if is_trim:
            return {
                "docCode": doc_code,
                "revision": "1.0",
                "approveSpecs": (
                    "• مطابقة الكود ودرجة اللون والطول/العرض ونوع السنون تماماً للعينة المعتمدة.\n"
                    "• سلاسة حركة الجرار (10 مرات فتح وغلق بدون تعليق) ونظافة حواف الشريط.\n"
                    "• مطابقة العدد أو الطول بالعبوة لأمر الشراء في حدود ±1%."
                ),
                "rejectSpecs": (
                    "• اختلاف درجة اللون، خطأ في الطول أو العرض، سنون مكسورة، أو جرار ثقيل/يعلق.\n"
                    "• وجود صدأ أو بقع أو تنسيل بالشريط أو تشابك بالبكرات أو ضعف في شد الخيط/الاستك."
                ),
                "samplingPlan": "نظام AQL 2.5 مستوى فحص عام II (بحد أدنى 20 قطعة أو 3 عبوات من كل تشغيلة).",
                "toolsRequired": "مسطرة صلب / قدمة (بوكليز)، عينة لون قياسية، مقياس شد",
                "storageConditions": "يُخزن على أرفف جافة ونظيفة بعيداً عن الأتربة وأشعة الشمس والرطوبة.",
                "checklistItems": [
                    {
                        "id": "trim-1",
                        "titleEn": "Label, Spec & Quantity Verification",
                        "titleAr": "مطابقة البطاقة والمقاس والكمية",
                        "howToCheck": "مراجعة بطاقة الكرتونة والعبوات مقابل أمر الشراء (الكود والمقاس والطول) وعد القطع في 3 عبوات عشوائية.",
                        "approveCriteria": "مطابقة كاملة للكود والمقاس، والكمية في حدود ±1%.",
                        "rejectCriteria": "اختلاف الكود أو المقاس أو عجز في الكمية > 1%.",
                        "testTool": "متر قياس / فحص ظاهري",
                        "required": True,
                    },
                    {
                        "id": "trim-2",
                        "titleEn": "Color Shade Match",
                        "titleAr": "مطابقة درجة اللون مع العينة القياسية",
                        "howToCheck": "وضع العينة الواردة مباشرة بجوار العينة القياسية المعتمدة تحت إضاءة نهارية (D65) للمقارنة.",
                        "approveCriteria": "تطابق مقبول في درجة اللون (درجة ≥ 4) وتجانس بين جميع العبوات.",
                        "rejectCriteria": "اختلاف واضح في درجة اللون أو تباين بين العبوات.",
                        "testTool": "العينة القياسية / إضاءة نهارية",
                        "required": True,
                    },
                    {
                        "id": "trim-3",
                        "titleEn": "Functional & Strength Test",
                        "titleAr": "اختبار التشغيل والمتانة (السوستة / الخيط / الاستك)",
                        "howToCheck": "فتح وغلق السوستة 10 مرات متتالية وفحص المصدات وقوة الجرار؛ وللاستك والخيط إجراء اختبار الشد والارتداد.",
                        "approveCriteria": "حركة ناعمة بدون تعليق، مصدات قوية، وارتداد كامل للاستك بدون قطع.",
                        "rejectCriteria": "تعليق الجرار، نقص سنون، انفصال المقبض، أو ضعف وتقطع الخيط.",
                        "testTool": "اختبار تشغيل يدوي / مقياس شد",
                        "required": True,
                    },
                ],
            }

        gsm_val = specs.get("gsm")
        width_val = specs.get("roll_width_cm")
        gsm_spec = f"الوزن المستهدف {gsm_val} جم/م² (±5%)" if gsm_val else "في حدود ±5% من الوزن المحدد (GSM)"
        width_spec = f"العرض المستهدف {width_val} سم (±2 سم)" if width_val else "العرض الصافي مطابق لأمر الشراء (±2 سم)"
        return {
            "docCode": doc_code,
            "revision": "1.0",
            "approveSpecs": (
                f"• وزن القماش (GSM): {gsm_spec}؛ العرض الصافي للرول: {width_spec}.\n"
                "• تطابق درجة اللون مع العينة القياسية بدون تفاوت لون بين الأطراف والمنتصف.\n"
                "• تقييم العيوب بنظام النقاط الأربع ≤ 20 نقطة / 100 ياردة مربعة، وخالٍ من الثقوب والبقع والرائحة.\n"
                "• ملمس ناعم ومناسب للاستخدام الطبي، ونسبة الانكماش بعد الغسيل ≤ 3%."
            ),
            "rejectSpecs": (
                "• انحراف وزن القماش (GSM) بأكثر من ±5% أو عرض صافي أقل من المواصفة.\n"
                "• اختلاف واضح في اللون، خطوط صباغة، ثقوب، نتش، وبرة، أو بقع زيت وشحم.\n"
                "• تقييم عيوب > 20 نقطة / 100 ياردة مربعة، رطوبة/عفن، أو انكماش زائد (> 3%)."
            ),
            "samplingPlan": "فحص 10% من الأتواب لكل حوض صباغة (بحد أدنى توبين) على طاولة الفحص، وقص عينة وزن GSM من كل توب.",
            "toolsRequired": "مقص دائري GSM (100 سم²)، ميزان رقمي (0.01 جم)، متر قياس، العينة القياسية، طاولة إضاءة فحص أقمشة",
            "storageConditions": "يُخزن أفقياً على أرفف مغلفاً بالبولي إيثيلين في مخزن جاف وبارد (18–28 °م، رطوبة < 65%).",
            "checklistItems": [
                {
                    "id": "fab-1",
                    "titleEn": "Roll Packing, Label & Dye Lot",
                    "titleAr": "فحص تغليف الأتواب والبطاقة ورقم حوض الصباغة",
                    "howToCheck": "فحص الغلاف البلاستيكي للأتواب ضد التمزق أو البلل، ومراجعة تذكرة التوب (كود القماش، رقم الصباغة Dye Lot، الطول، والعرض).",
                    "approveCriteria": "تغليف سليم ونظيف، أتواب جافة، وبيانات حوض الصباغة والطول مطابقة لكشف العبوة.",
                    "rejectCriteria": "أتواب مبللة أو متسخة، غياب تذكرة الصباغة، أو خلط أحواض صباغة غير مذكورة.",
                    "testTool": "فحص ظاهري / كشف العبوة",
                    "required": True,
                },
                {
                    "id": "fab-2",
                    "titleEn": "GSM Weight Measurement",
                    "titleAr": "قياس وزن القماش (جرام/م² — GSM)",
                    "howToCheck": "قص 3 عينات دائرية (100 سم²) من اليمين والمنتصف واليسار باستخدام مقص GSM، ووزن كل عينة على ميزان 0.01 جم وضرب الناتج × 100 وحساب المتوسط.",
                    "approveCriteria": gsm_spec,
                    "rejectCriteria": "انحراف المتوسط > ±5% أو تفاوت > 7% بين أطراف ومنتصف التوب.",
                    "testTool": "مقص GSM 100 سم² + ميزان 0.01 جم",
                    "required": True,
                },
                {
                    "id": "fab-3",
                    "titleEn": "Usable Roll Width Measurement",
                    "titleAr": "قياس العرض الصافي للتوب",
                    "howToCheck": "فرد القماش بدون شد وقياس العرض الصافي (داخل ثقوب البرسل) في 3 نقاط مختلفة بطول التوب.",
                    "approveCriteria": width_spec,
                    "rejectCriteria": "عرض صافي أقل من الحد الأدنى مما يسبب هالكاً في القص.",
                    "testTool": "متر قياس معاير",
                    "required": True,
                },
                {
                    "id": "fab-4",
                    "titleEn": "Color Shade & Consistency",
                    "titleAr": "مطابقة اللون وثبات الدرجة عرضياً",
                    "howToCheck": "مقارنة القماش بالعينة القياسية تحت إضاءة نهارية، ثم ثني البرسل الأيمن والأيسر نحو المنتصف للتحقق من عدم وجود تفاوت لون عرضي.",
                    "approveCriteria": "تطابق تام مع العينة القياسية، ولا يوجد تفاوت لون من الطرف للمنتصف أو بين الأتواب.",
                    "rejectCriteria": "اختلاف درجة اللون، خطوط عرضية (Barriness)، أو بقع صباغة غير متجانسة.",
                    "testTool": "العينة القياسية / إضاءة نهارية",
                    "required": True,
                },
                {
                    "id": "fab-5",
                    "titleEn": "Surface Defects & Hand-Feel (4-Point)",
                    "titleAr": "فحص العيوب السطحية والملمس (نظام النقاط الأربع)",
                    "howToCheck": "فحص 10 أمتار على الأقل من كل توب فوق طاولة الإضاءة لاكتشاف الثقوب، التنسيل، العقد، بقع الزيت، أو أي رائحة كيماوية نفاذة.",
                    "approveCriteria": "سطح نظيف ومتجانس، ملمس طبي ناعم، ≤ 20 نقطة عيب / 100 ياردة مربعة، بدون رائحة.",
                    "rejectCriteria": "وجود ثقوب، بقع زيت/شحم، وبرة، ملمس خشن، رائحة نفاذة، أو > 20 نقطة عيب.",
                    "testTool": "طاولة إضاءة فحص القماش",
                    "required": True,
                },
            ],
        }

    # ── 3. SHOES LINE (الجلود، النعال، الفرش، البطانة، اللواصق) ──
    if section == "shoes_line":
        thick_val = specs.get("thickness_mm")
        shore_val = specs.get("hardness_shore_a")
        thick_spec = f"السماكة المستهدفة {thick_val} مم (±0.2 مم)" if thick_val else "سماكة منتظمة في حدود ±0.2 مم من المواصفة"
        shore_spec = f"الصلابة المستهدفة {shore_val} Shore A (±3)" if shore_val else "في حدود ±3 Shore A من الصلابة المستهدفة"
        return {
            "docCode": doc_code,
            "revision": "1.0",
            "approveSpecs": (
                f"• السماكة: {thick_spec}؛ الصلابة (للنعال والفرش): {shore_spec}.\n"
                "• تجانس النقشة ودرجة اللون والتشطيب مطابق تماماً لعينة الحذاء المعتمدة.\n"
                "• مرونة جيدة عند الثني (بدون تشقق أو تقشير بعد 20 ثنية يدوية) ودقة ترقيم المقاسات."
            ),
            "rejectSpecs": (
                "• تشقق، تقشير، انفصال طبقات، ثقوب دقيقة، خدوش، أو اختلاف في النقشة أو اللون.\n"
                "• خروج السماكة أو صلابة Shore A عن الحدود؛ اعوجاج النعل أو خطأ في توزيع المقاسات.\n"
                "• رائحة كيماوية قوية أو آثار رطوبة وعفن."
            ),
            "samplingPlan": "فحص 10% من الكراتين/الرولات (بحد أدنى 5 أزواج للنعال والفرش أو جلدتين/رولين للجلود).",
            "toolsRequired": "مقياس سماكة رقمي / قدمة، جهاز قياس صلابة Shore A، العينة القياسية، قالب المقاسات",
            "storageConditions": "يُخزن مفروداً في مخزن بارد وجاف وجيد التهوية (15–25 °م) بعيداً عن مصادر الحرارة.",
            "checklistItems": [
                {
                    "id": "shoe-1",
                    "titleEn": "Item Code, Size Range & Pairing",
                    "titleAr": "مطابقة الكود والمقاسات وتطابق الفرد (يمين/شمال)",
                    "howToCheck": "مراجعة بطاقة الكرتونة والتأكد من توازن الفرد اليمين والشمال (للنعال والفرش) وتوزيع المقاسات مقارنة بأمر الشراء.",
                    "approveCriteria": "مطابقة 100% للكود، أزواج كاملة (يمين/شمال)، وتوزيع مقاسات صحيح.",
                    "rejectCriteria": "فرد ناقصة أو غير مزدوجة، مقاسات خاطئة، أو عجز في الكمية > 1%.",
                    "testTool": "كشف العبوة / فحص ظاهري",
                    "required": True,
                },
                {
                    "id": "shoe-2",
                    "titleEn": "Thickness & Dimensions",
                    "titleAr": "فحص السماكة والأبعاد",
                    "howToCheck": "قياس السماكة في 3 نقاط (المقدمة، الوسط، الكعب — أو عبر عرض الجلد) باستخدام مقياس السماكة الرقمي.",
                    "approveCriteria": thick_spec,
                    "rejectCriteria": "مناطق رقيقة، عدم انتظام السماكة، أو انحراف > ±0.2 مم.",
                    "testTool": "مقياس سماكة رقمي / قدمة",
                    "required": True,
                },
                {
                    "id": "shoe-3",
                    "titleEn": "Hardness (Shore A) & Flex Test",
                    "titleAr": "فحص الصلابة (Shore A) ومقاومة الانثناء",
                    "howToCheck": "وضع جهاز Shore A عمودياً على 3 نقاط بالنعل/الفرش، ثم ثني العينة يدوياً بزاوية 180° عشرين مرة وفحص خط الثني تحت الإضاءة.",
                    "approveCriteria": f"{shore_spec}؛ بدون أي تشققات سطحية أو ابيضاض أو انفصال طبقات عند الثني.",
                    "rejectCriteria": "صلابة زائدة أو لينة خارج المواصفة، تشققات سطحية، أو تقشير للطبقة الخارجية.",
                    "testTool": "جهاز Shore A / اختبار ثني يدوي",
                    "required": True,
                },
                {
                    "id": "shoe-4",
                    "titleEn": "Surface Finish, Grain & Color",
                    "titleAr": "فحص الملمس والتشطيب ومطابقة اللون",
                    "howToCheck": "مقارنة اللون والملمس واللمعة بالعينة المعتمدة تحت إضاءة بيضاء، وفحص وجود فقاعات هواء أو رايش قوالب أو بقع.",
                    "approveCriteria": "لون ونقشة متجانسة، حواف نظيفة بدون رايش أو فقاعات أو خدوش.",
                    "rejectCriteria": "اختلاف درجة اللون، فقاعات، تمزق، رايش كثيف، أو بقع سطحية.",
                    "testTool": "العينة القياسية / إضاءة نهارية",
                    "required": True,
                },
            ],
        }

    # ── 4. PACKAGING & GENERAL (شنط PVC، أكياس، كراتين، استيكرات، بروشورات) ──
    dim_val = specs.get("dimensions_cm")
    dim_spec = f"الأبعاد المستهدفة {dim_val} سم (±0.5 سم)" if dim_val else "مطابقة لأبعاد التصميم وأمر الشراء (±0.5 سم)"
    return {
        "docCode": doc_code,
        "revision": "1.0",
        "approveSpecs": (
            f"• الأبعاد: {dim_spec}؛ لحامات وسوست ولصق قوي ونظيف بدون تمزق.\n"
            "• الطباعة وشعار HT / MAX والنصوص العربية والإنجليزية والباركود مطابقة لآخر تصميم معتمد.\n"
            "• خامات تعبئة نظيفة وجافة وخالية من الروائح أو الانبعاج أو آثار الرطوبة."
        ),
        "rejectSpecs": (
            "• خطأ في الأبعاد (المنتج لا يدخل بسهولة أو واسع بشكل زائد) أو ضعف اللحامات والسوستة والمقابض.\n"
            "• أخطاء طباعة، تسييل حبر، شعار/كود خاطئ، أخطاء إملائية، أو باركود غير قابل للقراءة.\n"
            "• كراتين مطبقة أو رطبة، رائحة بلاستيك/حبر نفاذة، أو عجز في العدد."
        ),
        "samplingPlan": "نظام AQL 2.5 مستوى II (فحص 10 قطع على الأقل للشنط والعلب، و5 كراتين للكراتين المجمعة).",
        "toolsRequired": "متر قياس / مسطرة، قارئ باركود، بروفة التصميم المعتمدة، ميزان رقمي",
        "storageConditions": "تُخزن مفرودة على بالتات في مكان جاف ونظيف بعيداً عن الرطوبة والحرارة المباشرة.",
        "checklistItems": [
            {
                "id": "pkg-1",
                "titleEn": "Dimensions & Product Fit",
                "titleAr": "قياس الأبعاد وتجربة مطابقة المنتج",
                "howToCheck": "قياس الطول × العرض × الارتفاع لـ 5 عينات عشوائية وتجربة إدخال منتج نهائي فعلي داخل الشنطة أو الكرتونة.",
                "approveCriteria": f"{dim_spec}؛ المنتج يدخل بسهولة وبشكل منسق بدون شد أو فراغ زائد.",
                "rejectCriteria": "أبعاد ضيقة تسبب تمزقاً أو واسعة بشكل يشوه مظهر التعبئة.",
                "testTool": "متر قياس + عينة منتج",
                "required": True,
            },
            {
                "id": "pkg-2",
                "titleEn": "Print Quality, Artwork & Barcode",
                "titleAr": "جودة الطباعة ومطابقة التصميم ومسح الباركود",
                "howToCheck": "مطابقة الشعار وكود الموديل والألوان والنصوص (عربي/إنجليزي) مع آخر بروفة معتمدة، ومسح الباركود المطبوع إن وجد.",
                "approveCriteria": "طباعة واضحة بدون تسييل ومطابقة لأحدث إصدار، والباركود يُقرأ من أول مسحة.",
                "rejectCriteria": "طباعة باهتة أو مرحلة، خطأ في الاسم/الكود/العلامة، تقشير حبر، أو باركود لا يُقرأ.",
                "testTool": "بروفة التصميم / قارئ باركود",
                "required": True,
            },
            {
                "id": "pkg-3",
                "titleEn": "Strength, Seams, Zipper & Handles",
                "titleAr": "متانة الخامة واللحامات والسوستة والمقابض",
                "howToCheck": "إجراء اختبار شد يدوي للحامات والمقابض وتجربة سوستة الشنطة 5 مرات؛ وللكراتين فحص صلابة الكرتون وقوة الغراء.",
                "approveCriteria": "لحامات وخياطة متينة، سوستة ناعمة، مقابض ثابتة، وكرتون جاف ومتماسك.",
                "rejectCriteria": "انفتاح اللحام، انفصال المقبض، تعليق السوستة، أو كرتون طري/رطب.",
                "testTool": "اختبار شد وتشغيل يدوي",
                "required": True,
            },
            {
                "id": "pkg-4",
                "titleEn": "Cleanliness, Odor & Pack Quantity",
                "titleAr": "النظافة والرائحة ومطابقة العدد",
                "howToCheck": "فحص الداخل والخارج ضد الأتربة أو بقع الزيت والحبر أو الرائحة النفاذة، وعد القطع في ربطتين عشوائيتين.",
                "approveCriteria": "سطح نظيف وشفاف/لامع، رائحة طبيعية، وعدد الربطة في حدود ±1%.",
                "rejectCriteria": "شنط متسخة أو مخدوشة، رائحة كريهة، بقع رطوبة، أو عجز في العدد.",
                "testTool": "فحص ظاهري / عد يدوي",
                "required": True,
            },
        ],
    }


def _row_to_template_response(mat_row: sqlite3.Row, tpl_row: Optional[sqlite3.Row]) -> Dict[str, Any]:
    specs = _parse_json(mat_row["specs_json"], {})
    mat_code = mat_row["code"]
    if tpl_row is None:
        return {
            "id": None,
            "materialId": mat_row["id"],
            "materialCode": mat_code,
            "materialName": mat_row["name"],
            "sectionSlug": mat_row["section_slug"] or "foam_injection",
            "subCategory": mat_row["sub_category"] or "",
            "supplier": mat_row["supplier"] or "",
            "unit": mat_row["unit"] or "kg",
            "specs": specs,
            "hasTemplate": False,
            "docCode": _default_doc_code(mat_code),
            "revision": "1.0",
            "approveSpecs": "",
            "rejectSpecs": "",
            "samplingPlan": "",
            "toolsRequired": "",
            "storageConditions": "",
            "checklistItems": [],
            "updatedBy": "",
            "updatedAt": "",
        }
    return {
        "id": tpl_row["id"],
        "materialId": mat_row["id"],
        "materialCode": mat_code,
        "materialName": mat_row["name"],
        "sectionSlug": mat_row["section_slug"] or "foam_injection",
        "subCategory": mat_row["sub_category"] or "",
        "supplier": mat_row["supplier"] or "",
        "unit": mat_row["unit"] or "kg",
        "specs": specs,
        "hasTemplate": True,
        "docCode": tpl_row["doc_code"] or _default_doc_code(mat_code),
        "revision": tpl_row["revision"] or "1.0",
        "approveSpecs": tpl_row["approve_specs"] or "",
        "rejectSpecs": tpl_row["reject_specs"] or "",
        "samplingPlan": tpl_row["sampling_plan"] or "",
        "toolsRequired": tpl_row["tools_required"] or "",
        "storageConditions": tpl_row["storage_conditions"] or "",
        "checklistItems": _parse_json(tpl_row["checklist_items_json"], []),
        "updatedBy": tpl_row["updated_by"] or "",
        "updatedAt": tpl_row["updated_at"] or "",
    }


def _row_to_inspection(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": r["id"],
        "inspectionNumber": r["inspection_number"],
        "materialId": r["material_id"],
        "materialCode": r["material_code"],
        "materialName": r["material_name"],
        "sectionSlug": r["section_slug"] or "foam_injection",
        "subCategory": r["sub_category"] or "",
        "docCode": r["doc_code"] or _default_doc_code(r["material_code"]),
        "supplier": r["supplier"] or "",
        "lotNumber": r["lot_number"] or "",
        "poNumber": r["po_number"] or "",
        "receivedQty": float(r["received_qty"] or 0),
        "unit": r["unit"] or "kg",
        "inspectedQty": float(r["inspected_qty"] or 0),
        "decision": r["decision"],
        "results": _parse_json(r["results_json"], []),
        "overallNotes": r["overall_notes"] or "",
        "inspector": r["inspector"] or "",
        "inspectedAt": r["inspected_at"] or "",
        "createdAt": r["created_at"] or "",
    }


class IQCModel:
    """Data access layer for material IQC templates and incoming inspection logs."""

    def list_materials_with_iqc(
        self,
        section_slug: Optional[str] = None,
        sub_category: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        conn = get_conn()
        try:
            where = ["m.is_active = 1"]
            params: List[Any] = []
            if section_slug and section_slug != "ALL":
                where.append("m.section_slug = ?")
                params.append(section_slug)
            if sub_category and sub_category != "ALL":
                where.append("m.sub_category = ?")
                params.append(sub_category)
            if search and search.strip():
                q = f"%{search.strip()}%"
                where.append("(m.code LIKE ? OR m.name LIKE ? OR m.supplier LIKE ? OR m.sub_category LIKE ?)")
                params.extend([q, q, q, q])

            rows = conn.execute(
                f"""
                SELECT
                    m.id, m.code, m.name, m.section_slug, m.sub_category, m.supplier, m.unit,
                    t.id AS tpl_id, t.doc_code, t.revision, t.checklist_items_json,
                    (SELECT COUNT(*) FROM incoming_inspections i WHERE i.material_id = m.id) AS total_insp,
                    (SELECT COUNT(*) FROM incoming_inspections i WHERE i.material_id = m.id AND i.decision = 'APPROVED') AS approved_cnt,
                    (SELECT COUNT(*) FROM incoming_inspections i WHERE i.material_id = m.id AND i.decision = 'REJECTED') AS rejected_cnt,
                    (SELECT COUNT(*) FROM incoming_inspections i WHERE i.material_id = m.id AND i.decision = 'CONDITIONAL') AS cond_cnt,
                    (SELECT i.decision FROM incoming_inspections i WHERE i.material_id = m.id ORDER BY i.inspected_at DESC, i.id DESC LIMIT 1) AS last_decision,
                    (SELECT i.inspected_at FROM incoming_inspections i WHERE i.material_id = m.id ORDER BY i.inspected_at DESC, i.id DESC LIMIT 1) AS last_inspected_at
                FROM raw_materials m
                LEFT JOIN material_iqc_templates t ON t.material_id = m.id
                WHERE {" AND ".join(where)}
                ORDER BY m.section_slug, m.sub_category, m.code
                """,
                params,
            ).fetchall()

            result: List[Dict[str, Any]] = []
            for r in rows:
                items = _parse_json(r["checklist_items_json"], []) if r["tpl_id"] else []
                result.append(
                    {
                        "materialId": r["id"],
                        "materialCode": r["code"],
                        "materialName": r["name"],
                        "sectionSlug": r["section_slug"] or "foam_injection",
                        "subCategory": r["sub_category"] or "",
                        "supplier": r["supplier"] or "",
                        "unit": r["unit"] or "kg",
                        "hasTemplate": r["tpl_id"] is not None,
                        "docCode": (r["doc_code"] if r["tpl_id"] and r["doc_code"] else _default_doc_code(r["code"])),
                        "revision": r["revision"] if r["tpl_id"] and r["revision"] else "1.0",
                        "checklistCount": len(items),
                        "totalInspections": int(r["total_insp"] or 0),
                        "approvedCount": int(r["approved_cnt"] or 0),
                        "rejectedCount": int(r["rejected_cnt"] or 0),
                        "conditionalCount": int(r["cond_cnt"] or 0),
                        "lastDecision": r["last_decision"],
                        "lastInspectedAt": r["last_inspected_at"],
                    }
                )
            return result
        finally:
            conn.close()

    def get_template(self, material_id: int) -> Optional[Dict[str, Any]]:
        conn = get_conn()
        try:
            mat = conn.execute("SELECT * FROM raw_materials WHERE id = ?", (material_id,)).fetchone()
            if not mat:
                return None
            tpl = conn.execute("SELECT * FROM material_iqc_templates WHERE material_id = ?", (material_id,)).fetchone()
            return _row_to_template_response(mat, tpl)
        finally:
            conn.close()

    def upsert_template(
        self,
        material_id: int,
        data: Dict[str, Any],
        updated_by: str,
    ) -> Optional[Dict[str, Any]]:
        conn = get_conn()
        try:
            mat = conn.execute("SELECT * FROM raw_materials WHERE id = ?", (material_id,)).fetchone()
            if not mat:
                return None
            now = _now_iso()
            doc_code = (data.get("docCode") or "").strip() or _default_doc_code(mat["code"])
            revision = (data.get("revision") or "1.0").strip()
            items_json = json.dumps(data.get("checklistItems") or [], ensure_ascii=False)

            conn.execute(
                """
                INSERT INTO material_iqc_templates (
                    material_id, doc_code, revision, approve_specs, reject_specs,
                    sampling_plan, tools_required, storage_conditions,
                    checklist_items_json, updated_by, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(material_id) DO UPDATE SET
                    doc_code = excluded.doc_code,
                    revision = excluded.revision,
                    approve_specs = excluded.approve_specs,
                    reject_specs = excluded.reject_specs,
                    sampling_plan = excluded.sampling_plan,
                    tools_required = excluded.tools_required,
                    storage_conditions = excluded.storage_conditions,
                    checklist_items_json = excluded.checklist_items_json,
                    updated_by = excluded.updated_by,
                    updated_at = excluded.updated_at
                """,
                (
                    material_id,
                    doc_code,
                    revision,
                    data.get("approveSpecs") or "",
                    data.get("rejectSpecs") or "",
                    data.get("samplingPlan") or "",
                    data.get("toolsRequired") or "",
                    data.get("storageConditions") or "",
                    items_json,
                    updated_by,
                    now,
                ),
            )
            conn.commit()
            tpl = conn.execute("SELECT * FROM material_iqc_templates WHERE material_id = ?", (material_id,)).fetchone()
            return _row_to_template_response(mat, tpl)
        finally:
            conn.close()

    def generate_default_template(self, material_id: int, updated_by: str) -> Optional[Dict[str, Any]]:
        current = self.get_template(material_id)
        if not current:
            return None
        generated = build_default_template_for_material(current)
        return self.upsert_template(material_id, generated, updated_by=updated_by)

    def generate_missing_templates(self, updated_by: str) -> int:
        conn = get_conn()
        try:
            missing = conn.execute(
                """
                SELECT m.id
                FROM raw_materials m
                LEFT JOIN material_iqc_templates t ON t.material_id = m.id
                WHERE m.is_active = 1 AND t.id IS NULL
                """
            ).fetchall()
        finally:
            conn.close()

        count = 0
        for row in missing:
            if self.generate_default_template(row["id"], updated_by=updated_by):
                count += 1
        return count

    def _next_inspection_number(self, conn: sqlite3.Connection, date_str: str) -> str:
        ymd = date_str[:10].replace("-", "")
        if len(ymd) != 8 or not ymd.isdigit():
            ymd = datetime.now(timezone.utc).strftime("%Y%m%d")
        prefix = f"IQC-{ymd}-"
        row = conn.execute(
            "SELECT inspection_number FROM incoming_inspections WHERE inspection_number LIKE ? ORDER BY inspection_number DESC LIMIT 1",
            (f"{prefix}%",),
        ).fetchone()
        seq = 1
        if row and row["inspection_number"]:
            try:
                seq = int(row["inspection_number"].split("-")[-1]) + 1
            except ValueError:
                seq = 1
        return f"{prefix}{seq:03d}"

    def create_inspection(self, data: Dict[str, Any], inspector: str) -> Optional[Dict[str, Any]]:
        conn = get_conn()
        try:
            mat = conn.execute("SELECT * FROM raw_materials WHERE id = ?", (data["materialId"],)).fetchone()
            if not mat:
                return None
            now = _now_iso()
            inspected_at = (data.get("inspectedAt") or "").strip() or now
            insp_num = self._next_inspection_number(conn, inspected_at)
            results_json = json.dumps(data.get("results") or [], ensure_ascii=False)
            supplier = (data.get("supplier") or "").strip() or (mat["supplier"] or "")
            unit = (data.get("unit") or "").strip() or (mat["unit"] or "kg")

            cur = conn.execute(
                """
                INSERT INTO incoming_inspections (
                    inspection_number, material_id, supplier, lot_number, po_number,
                    received_qty, unit, inspected_qty, decision, results_json,
                    overall_notes, inspector, inspected_at, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    insp_num,
                    data["materialId"],
                    supplier,
                    data["lotNumber"].strip(),
                    (data.get("poNumber") or "").strip(),
                    float(data.get("receivedQty") or 0),
                    unit,
                    float(data.get("inspectedQty") or 0),
                    data["decision"],
                    results_json,
                    (data.get("overallNotes") or "").strip(),
                    inspector,
                    inspected_at,
                    now,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            return self.get_inspection(new_id)
        finally:
            conn.close()

    def get_inspection(self, inspection_id: int) -> Optional[Dict[str, Any]]:
        conn = get_conn()
        try:
            row = conn.execute(
                """
                SELECT i.*, m.code AS material_code, m.name AS material_name,
                       m.section_slug, m.sub_category, t.doc_code
                FROM incoming_inspections i
                JOIN raw_materials m ON m.id = i.material_id
                LEFT JOIN material_iqc_templates t ON t.material_id = m.id
                WHERE i.id = ?
                """,
                (inspection_id,),
            ).fetchone()
            return _row_to_inspection(row) if row else None
        finally:
            conn.close()

    def list_inspections(
        self,
        material_id: Optional[int] = None,
        section_slug: Optional[str] = None,
        decision: Optional[str] = None,
        search: Optional[str] = None,
        limit: int = 200,
    ) -> List[Dict[str, Any]]:
        conn = get_conn()
        try:
            where = ["1=1"]
            params: List[Any] = []
            if material_id is not None:
                where.append("i.material_id = ?")
                params.append(material_id)
            if section_slug and section_slug != "ALL":
                where.append("m.section_slug = ?")
                params.append(section_slug)
            if decision and decision != "ALL":
                where.append("i.decision = ?")
                params.append(decision)
            if search and search.strip():
                q = f"%{search.strip()}%"
                where.append(
                    "(i.inspection_number LIKE ? OR i.lot_number LIKE ? OR i.po_number LIKE ? "
                    "OR i.supplier LIKE ? OR m.code LIKE ? OR m.name LIKE ?)"
                )
                params.extend([q, q, q, q, q, q])

            rows = conn.execute(
                f"""
                SELECT i.*, m.code AS material_code, m.name AS material_name,
                       m.section_slug, m.sub_category, t.doc_code
                FROM incoming_inspections i
                JOIN raw_materials m ON m.id = i.material_id
                LEFT JOIN material_iqc_templates t ON t.material_id = m.id
                WHERE {" AND ".join(where)}
                ORDER BY i.inspected_at DESC, i.id DESC
                LIMIT ?
                """,
                [*params, limit],
            ).fetchall()
            return [_row_to_inspection(r) for r in rows]
        finally:
            conn.close()

    def delete_inspection(self, inspection_id: int) -> bool:
        conn = get_conn()
        try:
            cur = conn.execute("DELETE FROM incoming_inspections WHERE id = ?", (inspection_id,))
            conn.commit()
            return cur.rowcount > 0
        finally:
            conn.close()
