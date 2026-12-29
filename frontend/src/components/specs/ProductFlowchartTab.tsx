import { useMemo, useState, type ClipboardEvent, type DragEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Box,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Package,
  PlayCircle,
  Plus,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import {
  copyFlowchartFromProduct,
  createFlowchartPart,
  createFlowchartStep,
  deleteFlowchartPart,
  deleteFlowchartStep,
  deleteFlowchartStepPhoto,
  getProductFlowchart,
  listFlowchartParts,
  listFlowchartSources,
  renameFlowchartPart,
  reorderFlowchartSteps,
  updateFlowchartStep,
  uploadFlowchartStepPhoto,
} from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { useAuthStore } from "@/stores/authStore";
import type { FlowchartNodeType, FlowchartStepRecord } from "@/types";

interface PartDef {
  slug: string;
  labelEn: string;
  labelAr: string;
  badgeClass: string;
  headerClass: string;
  icon: "foam" | "outer" | "inner" | "bag" | "packing";
  isCustom?: boolean;
}

interface TemplateStep {
  nodeType: FlowchartNodeType;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  qcEn: string;
  qcAr: string;
}

const STANDARD_PARTS: PartDef[] = [
  {
    slug: "foam_injection",
    labelEn: "Foam Injection",
    labelAr: "حقن الفوم",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "foam",
  },
  {
    slug: "outer_cover",
    labelEn: "Outer Cover",
    labelAr: "الكسوة الخارجية",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  {
    slug: "inner_cover",
    labelEn: "Inner Cover",
    labelAr: "الكسوة الداخلية",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "inner",
  },
  {
    slug: "bag_packing",
    labelEn: "Bag Packing",
    labelAr: "شنطة التعبئة",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "bag",
  },
  {
    slug: "packing",
    labelEn: "Final Packing",
    labelAr: "التعبئة النهائية",
    badgeClass: "bg-slate-100 border-slate-200 text-slate-700",
    headerClass: "bg-slate-50 border-b border-slate-200 text-slate-700",
    icon: "packing",
  },
];

const SHOE_PARTS: PartDef[] = [
  {
    slug: "shoes_upper",
    labelEn: "Upper & Lining",
    labelAr: "وجه الحذاء والبطانة",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  {
    slug: "shoes_sole",
    labelEn: "Sole & Insole",
    labelAr: "النعل والفرش الداخلي",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "foam",
  },
  {
    slug: "shoes_stitching",
    labelEn: "Stitching & Trims",
    labelAr: "الخياطة والإكسسوارات",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "inner",
  },
  {
    slug: "shoes_assembly",
    labelEn: "Assembly & Finishing",
    labelAr: "التجميع والتشطيب",
    badgeClass: "bg-rose-50 border-rose-200 text-rose-700",
    headerClass: "bg-rose-50 border-b border-rose-200 text-rose-700",
    icon: "bag",
  },
  {
    slug: "packing",
    labelEn: "Packing & Labels",
    labelAr: "التعبئة والليبول",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "packing",
  },
];

const STARTER_TEMPLATES: Record<string, TemplateStep[]> = {
  foam_injection: [
    {
      nodeType: "start",
      titleEn: "Mold Cleaning, Waxing & Pre-Heat",
      titleAr: "تنظيف القالب ووضع الشمع العازل والتسخين",
      descEn: "Clean mold cavity, apply mold release agent & wax evenly, verify mold temperature.",
      descAr: "تنظيف تجويف القالب ورش المادة العازلة والشمع والتأكد من درجة الحرارة.",
      qcEn: "Clean cavity, zero residue",
      qcAr: "قالب نظيف وخالٍ من الرواسب",
    },
    {
      nodeType: "process",
      titleEn: "Chemical Mixing & Foam Injection",
      titleAr: "خلط الكيماويات وحقن الفوم",
      descEn: "Verify Isocyanate & Polyol batch lots and inject target raw weight into mold.",
      descAr: "التأكد من تشغيلات الأيزو والبوليول وحقن الوزن المطلوب داخل القالب.",
      qcEn: "Match spec Iso/Polyol ratio",
      qcAr: "مطابقة نسبة الخلط والوزن الخام",
    },
    {
      nodeType: "process",
      titleEn: "Curing, Demolding & Trimming",
      titleAr: "التصلب والفك والتشذيب",
      descEn: "Allow full curing time, demold gently, trim flash edges, and rest piece to stabilize.",
      descAr: "ترك القطعة للتصلب الكامل ثم الفك وتنظيف الزوائد.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "qc_check",
      titleEn: "Foam QC Inspection (Weight, Dimensions & Rebound)",
      titleAr: "فحص جودة الفوم (الوزن والأبعاد والارتداد)",
      descEn: "Inspect surface for voids/cracks, check net weight, dimensions, and rebound time.",
      descAr: "فحص السطح ضد الفراغات أو التشققات وقياس الوزن والأبعاد وزمن الارتداد.",
      qcEn: "Zero voids, within weight & dimension tolerance",
      qcAr: "خالي من الفراغات ومطابق للوزن والأبعاد",
    },
    {
      nodeType: "end",
      titleEn: "Apply Piece Barcode & Release to Cover Line",
      titleAr: "لصق باركود القطعة والتسليم لخط الكسوة",
      descEn: "Scan Grade A barcode and transfer approved foam pieces to assembly.",
      descAr: "طباعة ولصق باركود الفرز وتحويل القطع المقبولة للتلبيس.",
      qcEn: "",
      qcAr: "",
    },
  ],
  outer_cover: [
    {
      nodeType: "start",
      titleEn: "Fabric Inspection, Spreading & Cutting",
      titleAr: "فحص القماش والفرد والقص",
      descEn: "Check fabric color/shade and defects, spread layers, and cut according to pattern.",
      descAr: "فحص درجة اللون وخلو القماش من العيوب ثم الفرد والقص طبقاً للباترون.",
      qcEn: "No fabric tears, stains, or shade mismatch",
      qcAr: "خالي من العيوب والبقع واختلاف اللون",
    },
    {
      nodeType: "process",
      titleEn: "Overlock Sewing & Zipper Assembly",
      titleAr: "الخياطة وتركيب السوستة والجرار",
      descEn: "Sew cover panels, attach zipper & slider, and add elastic/velcro/clips if required.",
      descAr: "تجميع أجزاء الكسوة وتركيب السوستة والجرار والأستك أو الكلبس إن وجد.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "process",
      titleEn: "Sew HT Brand Label & Trimming",
      titleAr: "تركيب ليبول HT وتنظيف الخيوط",
      descEn: "Stitch HT Medical label in the designated seam and trim all loose threads.",
      descAr: "تثبيت ليبول HT في موضعه المحدد وتنظيف جميع الخيوط الزائدة.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "qc_check",
      titleEn: "Outer Cover QC Check",
      titleAr: "فحص جودة الكسوة الخارجية",
      descEn: "Test zipper smoothness, seam strength, label placement, and overall finish.",
      descAr: "اختبار سلاسة السوستة ومتانة الغرز وموضع الليبول والنظافة العامة.",
      qcEn: "Smooth zipper, tight seams, zero loose threads",
      qcAr: "سوستة سلسة وغرز متماسكة بدون خيوط زائدة",
    },
  ],
  inner_cover: [
    {
      nodeType: "start",
      titleEn: "Inner Prasola Fabric Cutting",
      titleAr: "قص قماش البراسولا الداخلي",
      descEn: "Cut white Prasola inner cover panels to product pattern dimensions.",
      descAr: "قص أجزاء الكسوة الداخلية من قماش البراسولا الأبيض حسب المقاس.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "process",
      titleEn: "Overlock Stitching & Fitting",
      titleAr: "خياطة الأوفرلوك والتلبيس",
      descEn: "Stitch inner cover seams cleanly and fit smoothly over the foam piece.",
      descAr: "تقفيل الكسوة الداخلية بالأوفرلوك وتلبيسها على قطعة الفوم.",
      qcEn: "Clean seams, snug fit without wrinkling",
      qcAr: "خياطة نظيفة وتلبيس محكم بدون كرمشة",
    },
  ],
  bag_packing: [
    {
      nodeType: "start",
      titleEn: "PVC & Lining Fabric Cutting",
      titleAr: "قص المشمع PVC وقماش البطانة",
      descEn: "Cut clear PVC009 panels and black 90g bag lining fabric to bag dimensions.",
      descAr: "قص مشمع الشنط الكلير وقماش البطانة الأسود حسب مقاس الشنطة.",
      qcEn: "Clear PVC free of scratches or creases",
      qcAr: "مشمع شفاف خالي من الخدوش أو التكسير",
    },
    {
      nodeType: "process",
      titleEn: "Attach Piping (BA), Handle (PA) & Bag Zipper",
      titleAr: "تركيب بكر BA واليد PA وسوستة الشنطة",
      descEn: "Sew piping around edges, reinforce PA handle straps, and install bag zipper.",
      descAr: "خياطة البكر المحيطي وتثبيت اليد وتركيب سوستة الشنطة.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "qc_check",
      titleEn: "Bag Seam & Handle Pull Test",
      titleAr: "فحص خياطة الشنطة وقوة تحمل اليد",
      descEn: "Verify handle stitching strength, zipper closure, and clean edges.",
      descAr: "التأكد من متانة خياطة اليد وسلاسة السوستة ونظافة التقفيل.",
      qcEn: "Handle holds load, zipper closes cleanly",
      qcAr: "يد متماسكة وسوستة تعمل بسلاسة",
    },
  ],
  packing: [
    {
      nodeType: "start",
      titleEn: "Assemble Foam Core into Cover",
      titleAr: "تجميع الفوم داخل الكسوة وإغلاق السوستة",
      descEn: "Insert approved foam (with inner cover if applicable) into outer cover and align corners.",
      descAr: "إدخال الفوم داخل الكسوة وضبط الزوايا وإغلاق السوستة.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "process",
      titleEn: "Insert Brochure & Pack into Bag / Box",
      titleAr: "وضع البروشور والتعبئة في الشنطة أو العلبة",
      descEn: "Place product brochure facing outward and seal inside carry bag or product box.",
      descAr: "وضع البروشور في الواجهة وإغلاق الشنطة أو العلبة بإحكام.",
      qcEn: "Correct product brochure & clean packaging",
      qcAr: "بروشور مطابق للموديل وعبوة نظيفة",
    },
    {
      nodeType: "qc_check",
      titleEn: "Final QC & Barcode Verification",
      titleAr: "الفحص النهائي ومراجعة الباركود",
      descEn: "Verify product label, model code, color, cleanliness, and GS1/piece barcode.",
      descAr: "التأكد من كود الموديل واللون والنظافة والباركود قبل التقفيل.",
      qcEn: "100% match to spec sheet",
      qcAr: "مطابقة 100% لمواصفة المنتج",
    },
    {
      nodeType: "end",
      titleEn: "Master Carton Packing & Warehouse Release",
      titleAr: "التعبئة في الكرتونة الرئيسية والتسليم للمخزن",
      descEn: "Pack standard box quantity into master carton, print box label, and release.",
      descAr: "تعبئة العدد القياسي في الكرتونة ولصق ليبل الكرتونة والتسليم للمخزن.",
      qcEn: "",
      qcAr: "",
    },
  ],
  shoes_upper: [
    {
      nodeType: "start",
      titleEn: "Leather & Lining Cutting",
      titleAr: "قص الجلد والبطانة والإسفنج",
      descEn: "Die-cut upper leather, lining fabric, and 7mm padding sponge per shoe size.",
      descAr: "قص الجلد الخارجي وقماش البطانة والإسفنج حسب المقاس.",
      qcEn: "Zero leather defects or cuts",
      qcAr: "خالي من عيوب الجلد أو القطع",
    },
    {
      nodeType: "process",
      titleEn: "Upper Preparation & Skiving",
      titleAr: "تجهيز الوجه وتخفيف الحواف",
      descEn: "Prepare upper edges, bond lining & sponge padding, and mark stitch lines.",
      descAr: "تجهيز حواف الوجه ولصق البطانة والإسفنج وتحديد خطوط الخياطة.",
      qcEn: "",
      qcAr: "",
    },
  ],
  shoes_sole: [
    {
      nodeType: "start",
      titleEn: "Insole & Sole Preparation",
      titleAr: "تجهيز النعل والفرش الداخلي",
      descEn: "Cut insole sheets (Bori/Bates), inspect outsole pair for defects, and clean with acetone.",
      descAr: "قص الفرش الداخلي وفحص النعل وتنظيفه بالأسيتون.",
      qcEn: "Matched left/right pair, zero cracks",
      qcAr: "تطابق الفردتين وخلو النعل من التشققات",
    },
  ],
  shoes_stitching: [
    {
      nodeType: "process",
      titleEn: "Upper Stitching, Velcro & Hardware",
      titleAr: "خياطة الوجه وتركيب الأسكوتش والحلقات",
      descEn: "Stitch upper seams with heavy shoe thread, attach velcro straps, piping, and metal rings.",
      descAr: "خياطة الوجه بخيط الأحذية وتركيب الأسكوتش والبكر والحلقات المعدنية.",
      qcEn: "Even stitching, secure velcro & rings",
      qcAr: "غرز منتظمة وتثبيت محكم للأسكوتش والحلقات",
    },
  ],
  shoes_assembly: [
    {
      nodeType: "process",
      titleEn: "Lasting, Adhesive Bonding & Pressing",
      titleAr: "الشد على القالب واللصق والكبس",
      descEn: "Apply polyurethane/red/white adhesives, bond upper to sole, press firmly, and apply matte finish.",
      descAr: "وضع الكولة ولصق الوجه بالنعل والكبس والتشطيب بالفنش المط.",
      qcEn: "",
      qcAr: "",
    },
    {
      nodeType: "qc_check",
      titleEn: "Sole Bond & Finish Inspection",
      titleAr: "فحص قوة اللصق والتشطيب النهائي",
      descEn: "Check sole adhesion around entire perimeter, remove glue marks, verify symmetrical pair.",
      descAr: "فحص ثبات اللصق على كامل المحيط وإزالة أي آثار كولة ومطابقة الفردتين.",
      qcEn: "No sole gaps, clean matte finish",
      qcAr: "بدون فتحات في النعل وتشطيب نظيف",
    },
  ],
};

const NODE_TYPE_META: Record<
  FlowchartNodeType,
  {
    labelEn: string;
    labelAr: string;
    pillClass: string;
    borderClass: string;
  }
> = {
  start: {
    labelEn: "Start / Input",
    labelAr: "بداية / مدخلات",
    pillClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    borderClass: "border-emerald-200",
  },
  process: {
    labelEn: "Process Step",
    labelAr: "خطوة تشغيل",
    pillClass: "bg-blue-50 border-blue-200 text-blue-700",
    borderClass: "border-slate-200",
  },
  qc_check: {
    labelEn: "QC Inspection",
    labelAr: "نقطة فحص جودة",
    pillClass: "bg-amber-50 border-amber-200 text-amber-700",
    borderClass: "border-amber-200",
  },
  decision: {
    labelEn: "Decision / Gate",
    labelAr: "قرار / فرز",
    pillClass: "bg-rose-50 border-rose-200 text-rose-700",
    borderClass: "border-rose-200",
  },
  end: {
    labelEn: "Finish / Output",
    labelAr: "نهاية / مخرج",
    pillClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    borderClass: "border-indigo-200",
  },
};

function renderPartIcon(icon: PartDef["icon"]) {
  switch (icon) {
    case "foam":
      return <Box className="w-3.5 h-3.5 shrink-0" />;
    case "outer":
      return <Scissors className="w-3.5 h-3.5 shrink-0" />;
    case "inner":
      return <ShieldCheck className="w-3.5 h-3.5 shrink-0" />;
    case "bag":
      return <ShoppingBag className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Package className="w-3.5 h-3.5 shrink-0" />;
  }
}

function renderNodeIcon(nodeType: FlowchartNodeType) {
  switch (nodeType) {
    case "start":
      return <PlayCircle className="w-3.5 h-3.5 shrink-0" />;
    case "qc_check":
      return <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />;
    case "decision":
      return <GitBranch className="w-3.5 h-3.5 shrink-0" />;
    case "end":
      return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Layers className="w-3.5 h-3.5 shrink-0" />;
  }
}

interface Props {
  modelCode: string;
  categorySlug?: string | null;
}

export function ProductFlowchartTab({ modelCode, categorySlug }: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const baseParts = categorySlug === "shoes" ? SHOE_PARTS : STANDARD_PARTS;
  const [selectedPart, setSelectedPart] = useState<string>(baseParts[0].slug);

  // Add / Rename / Delete flowchart part modal state
  const [partModalOpen, setPartModalOpen] = useState(false);
  const [editingPartDef, setEditingPartDef] = useState<PartDef | null>(null);
  const [partLabelAr, setPartLabelAr] = useState("");
  const [partLabelEn, setPartLabelEn] = useState("");
  const [partError, setPartError] = useState("");
  const [deletePartTarget, setDeletePartTarget] = useState<PartDef | null>(null);

  // Inline quick-add state per part
  const [quickTitle, setQuickTitle] = useState<Record<string, string>>({});
  const [quickQc, setQuickQc] = useState<Record<string, string>>({});
  const [quickType, setQuickType] = useState<Record<string, FlowchartNodeType>>({});

  // Drag-and-drop highlight state
  const [dragStepId, setDragStepId] = useState<number | null>(null);

  // Copy-from-product modal state
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copySourceCode, setCopySourceCode] = useState("");
  const [copyScope, setCopyScope] = useState<"part" | "all">("all");
  const [copyReplace, setCopyReplace] = useState(false);
  const [copyError, setCopyError] = useState("");

  // Modal state for full add / edit step
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<FlowchartStepRecord | null>(null);
  const [formPart, setFormPart] = useState<string>(baseParts[0].slug);
  const [formNodeType, setFormNodeType] = useState<FlowchartNodeType>("process");
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formQc, setFormQc] = useState("");
  const [formPhotoFile, setFormPhotoFile] = useState<File | null>(null);
  const [formPhotoPreview, setFormPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  // Lightbox zoom state
  const [zoomPhoto, setZoomPhoto] = useState<{ url: string; title: string } | null>(null);

  const { data: allSteps = [], isLoading } = useQuery({
    queryKey: ["specs", "flowchart", modelCode],
    queryFn: () => getProductFlowchart(modelCode),
    enabled: Boolean(modelCode),
  });

  const { data: savedParts = [] } = useQuery({
    queryKey: ["specs", "flowchart", "parts", modelCode],
    queryFn: () => listFlowchartParts(modelCode),
    enabled: Boolean(modelCode),
  });

  const parts = useMemo<PartDef[]>(() => {
    const overrides = new Map(savedParts.map((p) => [p.partSlug, p]));
    const merged: PartDef[] = baseParts.map((bp) => {
      const ov = overrides.get(bp.slug);
      return ov
        ? { ...bp, labelAr: ov.labelAr, labelEn: ov.labelEn || ov.labelAr }
        : bp;
    });
    const knownSlugs = new Set(merged.map((p) => p.slug));
    for (const sp of savedParts) {
      if (!knownSlugs.has(sp.partSlug)) {
        merged.push({
          slug: sp.partSlug,
          labelAr: sp.labelAr,
          labelEn: sp.labelEn || sp.labelAr,
          badgeClass: "bg-teal-50 border-teal-200 text-teal-700",
          headerClass: "bg-teal-50 border-b border-teal-200 text-teal-700",
          icon: "packing",
          isCustom: true,
        });
        knownSlugs.add(sp.partSlug);
      }
    }
    return merged;
  }, [baseParts, savedParts]);

  const { data: copySources = [] } = useQuery({
    queryKey: ["specs", "flowchart", "sources"],
    queryFn: listFlowchartSources,
    enabled: copyModalOpen,
  });

  const availableCopySources = useMemo(
    () => copySources.filter((s) => s.modelCode !== modelCode),
    [copySources, modelCode]
  );

  const stepsByPart = useMemo(() => {
    const map = new Map<string, FlowchartStepRecord[]>();
    for (const p of parts) {
      map.set(p.slug, []);
    }
    for (const st of allSteps) {
      const list = map.get(st.partSlug) || [];
      list.push(st);
      map.set(st.partSlug, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.stepOrder - b.stepOrder || a.id - b.id);
    }
    return map;
  }, [allSteps, parts]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["specs", "flowchart", modelCode] });
    qc.invalidateQueries({ queryKey: ["specs", "flowchart", "parts", modelCode] });
    qc.invalidateQueries({ queryKey: ["specs", "flowchart", "sources"] });
  };

  const savePartMut = useMutation({
    mutationFn: async () => {
      const ar = partLabelAr.trim();
      const en = partLabelEn.trim();
      if (!ar && !en) {
        throw new Error(isAr ? "يرجى إدخال اسم الخريطة" : "Please enter a flowchart name");
      }
      const finalAr = ar || en;
      const finalEn = en || ar;
      if (editingPartDef) {
        return renameFlowchartPart(modelCode, editingPartDef.slug, {
          labelAr: finalAr,
          labelEn: finalEn,
        });
      }
      return createFlowchartPart(modelCode, {
        labelAr: finalAr,
        labelEn: finalEn,
      });
    },
    onSuccess: (saved) => {
      invalidate();
      setSelectedPart(saved.partSlug);
      setPartModalOpen(false);
      setEditingPartDef(null);
      setPartError("");
    },
    onError: (err) => setPartError(err instanceof Error ? err.message : "Failed to save flowchart"),
  });

  const deletePartMut = useMutation({
    mutationFn: (partSlug: string) => deleteFlowchartPart(modelCode, partSlug),
    onSuccess: (_, deletedSlug) => {
      invalidate();
      if (selectedPart === deletedSlug) {
        setSelectedPart(parts[0]?.slug || "all");
      }
      setDeletePartTarget(null);
    },
  });

  function openNewPartModal() {
    setEditingPartDef(null);
    setPartLabelAr("");
    setPartLabelEn("");
    setPartError("");
    setPartModalOpen(true);
  }

  function openRenamePartModal(part: PartDef) {
    setEditingPartDef(part);
    setPartLabelAr(part.labelAr);
    setPartLabelEn(part.labelEn);
    setPartError("");
    setPartModalOpen(true);
  }

  const quickAddMut = useMutation({
    mutationFn: async ({
      partSlug,
      title,
      nodeType,
      qcCriteria,
    }: {
      partSlug: string;
      title: string;
      nodeType: FlowchartNodeType;
      qcCriteria: string;
    }) =>
      createFlowchartStep(modelCode, {
        partSlug,
        title: title.trim(),
        description: "",
        nodeType,
        qcCriteria: qcCriteria.trim(),
      }),
    onSuccess: (_, vars) => {
      setQuickTitle((prev) => ({ ...prev, [vars.partSlug]: "" }));
      setQuickQc((prev) => ({ ...prev, [vars.partSlug]: "" }));
      invalidate();
    },
  });

  const applyTemplateMut = useMutation({
    mutationFn: async (partSlug: string) => {
      const tpl = STARTER_TEMPLATES[partSlug] || [];
      for (const item of tpl) {
        await createFlowchartStep(modelCode, {
          partSlug,
          title: item.titleAr,
          description: item.descAr,
          nodeType: item.nodeType,
          qcCriteria: item.qcAr,
        });
      }
    },
    onSuccess: invalidate,
  });

  const copyFromMut = useMutation({
    mutationFn: () =>
      copyFlowchartFromProduct(modelCode, {
        sourceModelCode: copySourceCode,
        partSlug: copyScope === "part" && selectedPart !== "all" ? selectedPart : null,
        replaceExisting: copyReplace,
      }),
    onSuccess: () => {
      invalidate();
      setCopyModalOpen(false);
      setCopyError("");
    },
    onError: (err) => setCopyError(err instanceof Error ? err.message : "Copy failed"),
  });

  const saveStepMut = useMutation({
    mutationFn: async () => {
      if (!formTitle.trim()) {
        throw new Error(isAr ? "عنوان الخطوة مطلوب" : "Step title is required");
      }
      let saved: FlowchartStepRecord;
      if (editingStep) {
        saved = await updateFlowchartStep(modelCode, editingStep.id, {
          partSlug: formPart,
          title: formTitle.trim(),
          description: formDesc.trim(),
          nodeType: formNodeType,
          qcCriteria: formQc.trim(),
        });
      } else {
        saved = await createFlowchartStep(modelCode, {
          partSlug: formPart,
          title: formTitle.trim(),
          description: formDesc.trim(),
          nodeType: formNodeType,
          qcCriteria: formQc.trim(),
        });
      }
      if (formPhotoFile) {
        saved = await uploadFlowchartStepPhoto(modelCode, saved.id, formPhotoFile);
      }
      return saved;
    },
    onSuccess: (saved) => {
      invalidate();
      if (selectedPart !== "all") {
        setSelectedPart(saved.partSlug);
      }
      closeModal();
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : "Failed to save step"),
  });

  const deleteStepMut = useMutation({
    mutationFn: (stepId: number) => deleteFlowchartStep(modelCode, stepId),
    onSuccess: invalidate,
  });

  const uploadPhotoMut = useMutation({
    mutationFn: ({ stepId, file }: { stepId: number; file: File }) =>
      uploadFlowchartStepPhoto(modelCode, stepId, file),
    onSuccess: invalidate,
  });

  const removePhotoMut = useMutation({
    mutationFn: (stepId: number) => deleteFlowchartStepPhoto(modelCode, stepId),
    onSuccess: invalidate,
  });

  const reorderMut = useMutation({
    mutationFn: ({ partSlug, stepIds }: { partSlug: string; stepIds: number[] }) =>
      reorderFlowchartSteps(modelCode, partSlug, stepIds),
    onSuccess: invalidate,
  });

  function openCreateModal(partSlug: string) {
    const resolvedPart = partSlug === "all" ? parts[0].slug : partSlug;
    setEditingStep(null);
    setFormPart(resolvedPart);
    const currentList = stepsByPart.get(resolvedPart) || [];
    setFormNodeType(currentList.length === 0 ? "start" : "process");
    setFormTitle("");
    setFormDesc("");
    setFormQc("");
    setFormPhotoFile(null);
    setFormPhotoPreview(null);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(step: FlowchartStepRecord) {
    setEditingStep(step);
    setFormPart(step.partSlug);
    setFormNodeType(step.nodeType);
    setFormTitle(step.title);
    setFormDesc(step.description);
    setFormQc(step.qcCriteria);
    setFormPhotoFile(null);
    setFormPhotoPreview(step.photoUrl || null);
    setFormError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (formPhotoPreview && formPhotoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(formPhotoPreview);
    }
    setModalOpen(false);
    setEditingStep(null);
    setFormPhotoFile(null);
    setFormPhotoPreview(null);
    setFormError("");
  }

  function handleMoveStep(partSlug: string, steps: FlowchartStepRecord[], index: number, dir: -1 | 1) {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const ids = steps.map((s) => s.id);
    [ids[index], ids[targetIdx]] = [ids[targetIdx], ids[index]];
    reorderMut.mutate({ partSlug, stepIds: ids });
  }

  function handleStepDrop(e: DragEvent<HTMLDivElement>, stepId: number) {
    e.preventDefault();
    setDragStepId(null);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      uploadPhotoMut.mutate({ stepId, file });
    }
  }

  function handleStepPaste(e: ClipboardEvent<HTMLDivElement>, stepId: number) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          uploadPhotoMut.mutate({ stepId, file });
          break;
        }
      }
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    saveStepMut.mutate();
  }

  const visibleParts = selectedPart === "all" ? parts : parts.filter((p) => p.slug === selectedPart);

  return (
    <div className="space-y-5">
      {/* Header + Quick Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <GitBranch className="w-4 h-4 text-indigo-600" />
            <span>
              {isAr
                ? "خريطة خطوات التصنيع والفحص لكل جزء"
                : "Process & QC Flowchart by Product Part"}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? "أضف خطوات سريعاً من الأسفل، أو استخدم القالب الجاهز، أو اسحب صورة (أو Ctrl+V) مباشرة على أي خطوة."
              : "Type below to quick-add steps, load a 1-click template, or drag & drop / paste (Ctrl+V) a photo onto any step."}
          </p>
        </div>

        <Can permission="specs:manage">
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => {
                setCopyError("");
                setCopySourceCode("");
                setCopyScope(selectedPart === "all" ? "all" : "part");
                setCopyReplace(false);
                setCopyModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{isAr ? "نسخ من منتج آخر" : "Copy From Product"}</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateModal(selectedPart)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? "خطوة تفصيلية" : "Detailed Step"}</span>
            </button>
          </div>
        </Can>
      </div>

      {/* Part Selector Pills */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        <button
          type="button"
          onClick={() => setSelectedPart("all")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
            selectedPart === "all"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <span>{isAr ? "كل الأجزاء" : "All Parts"}</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              selectedPart === "all"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {allSteps.length}
          </span>
        </button>

        {parts.map((part) => {
          const count = (stepsByPart.get(part.slug) || []).length;
          const active = selectedPart === part.slug;
          return (
            <button
              key={part.slug}
              type="button"
              onClick={() => setSelectedPart(part.slug)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                active ? "bg-slate-900 text-white border-slate-900" : part.badgeClass
              }`}
            >
              {renderPartIcon(part.icon)}
              <span>{isAr ? part.labelAr : part.labelEn}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  active ? "bg-white/20 text-white" : "bg-black/10"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        <Can permission="specs:manage">
          <button
            type="button"
            onClick={openNewPartModal}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-dashed border-teal-400 bg-teal-50 hover:bg-teal-100 text-teal-700 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? "إضافة خريطة جديدة" : "New Flowchart"}</span>
          </button>
        </Can>
      </div>

      {/* Flowchart Canvas */}
      {isLoading ? (
        <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
          {isAr ? "جارٍ تحميل الخريطة..." : "Loading flowchart..."}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleParts.map((part) => {
            const steps = stepsByPart.get(part.slug) || [];
            const hasTemplate = Boolean(STARTER_TEMPLATES[part.slug]?.length);
            const curTitle = quickTitle[part.slug] || "";
            const curQc = quickQc[part.slug] || "";
            const curType: FlowchartNodeType =
              quickType[part.slug] || (steps.length === 0 ? "start" : "process");

            return (
              <div
                key={part.slug}
                className="border border-slate-200 rounded-2xl overflow-hidden bg-white"
              >
                {/* Part Banner */}
                <div
                  className={`px-4 py-3 flex items-center justify-between gap-2 ${part.headerClass}`}
                >
                  <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wide">
                    {renderPartIcon(part.icon)}
                    <span>{isAr ? part.labelAr : part.labelEn}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/60 border border-current/20">
                      {steps.length} {isAr ? "خطوة" : steps.length === 1 ? "step" : "steps"}
                    </span>
                    <Can permission="specs:manage">
                      <button
                        type="button"
                        onClick={() => openRenamePartModal(part)}
                        title={isAr ? "تعديل اسم الخريطة" : "Rename flowchart"}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/60 hover:bg-white text-[11px] font-bold border border-current/20 transition no-print"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{isAr ? "تعديل الاسم" : "Rename"}</span>
                      </button>
                      {part.isCustom && (
                        <button
                          type="button"
                          onClick={() => setDeletePartTarget(part)}
                          title={isAr ? "حذف الخريطة" : "Delete flowchart"}
                          className="p-1 rounded-lg bg-white/60 hover:bg-rose-50 text-rose-600 border border-current/20 transition no-print"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </Can>
                  </div>
                </div>

                {/* Visual Vertical Flow */}
                <div className="p-4 sm:p-5 bg-slate-50/50 space-y-4">
                  {steps.length === 0 ? (
                    <div className="py-7 px-4 rounded-xl border border-dashed border-slate-300 bg-white text-center space-y-3">
                      <GitBranch className="w-7 h-7 mx-auto text-slate-400 opacity-60" />
                      <div className="text-xs font-semibold text-slate-600">
                        {isAr
                          ? `لا توجد خطوات لجزء "${part.labelAr}" بعد — ابدأ بقالب جاهز أو أضف خطوة بالأسفل.`
                          : `No steps for "${part.labelEn}" yet — load the standard template or type a step below.`}
                      </div>
                      <Can permission="specs:manage">
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {hasTemplate && (
                            <button
                              type="button"
                              disabled={applyTemplateMut.isPending}
                              onClick={() => applyTemplateMut.mutate(part.slug)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                {applyTemplateMut.isPending
                                  ? isAr
                                    ? "جارٍ إنشاء القالب..."
                                    : "Creating..."
                                  : isAr
                                  ? "إنشاء القالب القياسي (نقرة واحدة)"
                                  : "Use Standard Flow (1-Click)"}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setCopyError("");
                              setCopySourceCode("");
                              setCopyScope("part");
                              setCopyReplace(false);
                              setCopyModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isAr ? "نسخ من منتج آخر" : "Copy From Product"}</span>
                          </button>
                        </div>
                      </Can>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      {steps.map((step, idx) => {
                        const nMeta = NODE_TYPE_META[step.nodeType] || NODE_TYPE_META.process;
                        const isDraggingOver = dragStepId === step.id;
                        return (
                          <div key={step.id} className="w-full max-w-2xl flex flex-col items-center">
                            {/* Flowchart Node Card (supports Drag & Drop + Paste Photo) */}
                            <div
                              tabIndex={0}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragStepId(step.id);
                              }}
                              onDragLeave={() => setDragStepId((cur) => (cur === step.id ? null : cur))}
                              onDrop={(e) => handleStepDrop(e, step.id)}
                              onPaste={(e) => handleStepPaste(e, step.id)}
                              className={`w-full rounded-2xl bg-white border-2 shadow-xs overflow-hidden transition outline-none focus:ring-2 focus:ring-indigo-400/50 ${
                                isDraggingOver
                                  ? "border-indigo-500 ring-4 ring-indigo-500/20"
                                  : nMeta.borderClass
                              }`}
                            >
                              <div className="p-4 flex flex-col sm:flex-row gap-4">
                                {/* Left / Main Info */}
                                <div className="flex-1 min-w-0 space-y-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-900 text-white text-[11px] font-extrabold shrink-0">
                                      {String(idx + 1).padStart(2, "0")}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${nMeta.pillClass}`}
                                    >
                                      {renderNodeIcon(step.nodeType)}
                                      <span>{isAr ? nMeta.labelAr : nMeta.labelEn}</span>
                                    </span>
                                    {isDraggingOver && (
                                      <span className="text-[11px] font-bold text-indigo-600">
                                        {isAr ? "أفلت الصورة هنا..." : "Drop photo to attach..."}
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="font-extrabold text-sm text-slate-900" dir="auto">
                                    {step.title}
                                  </h4>

                                  {step.description && (
                                    <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed" dir="auto">
                                      {step.description}
                                    </p>
                                  )}

                                  {step.qcCriteria && (
                                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                                      <div className="font-extrabold text-[10px] uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                        <ClipboardCheck className="w-3.5 h-3.5" />
                                        <span>{isAr ? "معيار الفحص (QC)" : "QC Inspection Criteria"}</span>
                                      </div>
                                      <div className="font-semibold whitespace-pre-wrap" dir="auto">
                                        {step.qcCriteria}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Right: Step Photo */}
                                <div className="sm:w-44 shrink-0 flex flex-col gap-2">
                                  {step.photoUrl ? (
                                    <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                                      <img
                                        src={step.photoUrl}
                                        alt={step.title}
                                        loading="lazy"
                                        decoding="async"
                                        onClick={() =>
                                          setZoomPhoto({ url: step.photoUrl!, title: step.title })
                                        }
                                        className="w-full h-full object-cover cursor-zoom-in"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setZoomPhoto({ url: step.photoUrl!, title: step.title })
                                        }
                                        className="absolute bottom-1.5 end-1.5 p-1 rounded-lg bg-slate-900/80 text-white opacity-80 group-hover:opacity-100 transition no-print"
                                        title={isAr ? "تكبير الصورة" : "Zoom Photo"}
                                      >
                                        <ZoomIn className="w-3.5 h-3.5" />
                                      </button>
                                      <Can permission="specs:manage">
                                        <button
                                          type="button"
                                          onClick={() => removePhotoMut.mutate(step.id)}
                                          className="absolute top-1.5 end-1.5 p-1 rounded-lg bg-rose-600/90 text-white opacity-0 group-hover:opacity-100 transition no-print"
                                          title={isAr ? "حذف الصورة" : "Remove Photo"}
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </Can>
                                    </div>
                                  ) : (
                                    <Can permission="specs:manage">
                                      <label className="aspect-[4/3] rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-indigo-400 flex flex-col items-center justify-center gap-1 px-2 text-center text-slate-500 hover:text-indigo-600 cursor-pointer transition no-print">
                                        <Camera className="w-5 h-5" />
                                        <span className="text-[11px] font-bold">
                                          {isAr ? "اضغط أو اسحب صورة" : "Click / Drop Photo"}
                                        </span>
                                        <span className="text-[10px] opacity-70">Ctrl+V</span>
                                        <input
                                          type="file"
                                          accept="image/jpeg,image/png,image/webp"
                                          className="hidden"
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) uploadPhotoMut.mutate({ stepId: step.id, file: f });
                                            e.target.value = "";
                                          }}
                                        />
                                      </label>
                                    </Can>
                                  )}

                                  {step.photoUrl && (
                                    <Can permission="specs:manage">
                                      <label className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:text-indigo-600 cursor-pointer transition no-print">
                                        <Upload className="w-3 h-3" />
                                        <span>{isAr ? "تغيير الصورة" : "Replace Photo"}</span>
                                        <input
                                          type="file"
                                          accept="image/jpeg,image/png,image/webp"
                                          className="hidden"
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) uploadPhotoMut.mutate({ stepId: step.id, file: f });
                                            e.target.value = "";
                                          }}
                                        />
                                      </label>
                                    </Can>
                                  )}
                                </div>
                              </div>

                              {/* Node Actions Footer */}
                              <Can permission="specs:manage">
                                <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 no-print">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0 || reorderMut.isPending}
                                      onClick={() => handleMoveStep(part.slug, steps, idx, -1)}
                                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-35"
                                      title={isAr ? "تحريك لأعلى" : "Move Up"}
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === steps.length - 1 || reorderMut.isPending}
                                      onClick={() => handleMoveStep(part.slug, steps, idx, 1)}
                                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-35"
                                      title={isAr ? "تحريك لأسفل" : "Move Down"}
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(step)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 hover:text-indigo-700"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>{isAr ? "تعديل" : "Edit"}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteStepMut.mutate(step.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>{isAr ? "حذف" : "Delete"}</span>
                                    </button>
                                  </div>
                                </div>
                              </Can>
                            </div>

                            {/* Connector Arrow to Next Step */}
                            {idx < steps.length - 1 && (
                              <div className="flex flex-col items-center py-1 text-slate-400">
                                <div className="w-0.5 h-4 bg-slate-300" />
                                <ArrowDown className="w-4 h-4 -mt-1" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Quick-Add Bar (Zero-Modal Fast Creation) */}
                  <Can permission="specs:manage">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!curTitle.trim()) return;
                        quickAddMut.mutate({
                          partSlug: part.slug,
                          title: curTitle,
                          nodeType: curType,
                          qcCriteria: curQc,
                        });
                      }}
                      className="max-w-2xl mx-auto p-3 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-2 no-print"
                    >
                      <select
                        value={curType}
                        onChange={(e) =>
                          setQuickType((prev) => ({
                            ...prev,
                            [part.slug]: e.target.value as FlowchartNodeType,
                          }))
                        }
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold shrink-0"
                      >
                        {(Object.keys(NODE_TYPE_META) as FlowchartNodeType[]).map((nt) => (
                          <option key={nt} value={nt}>
                            {isAr ? NODE_TYPE_META[nt].labelAr : NODE_TYPE_META[nt].labelEn}
                          </option>
                        ))}
                      </select>

                      <input
                        dir="auto"
                        value={curTitle}
                        onChange={(e) =>
                          setQuickTitle((prev) => ({ ...prev, [part.slug]: e.target.value }))
                        }
                        placeholder="اكتب عنوان الخطوة واضغط Enter للإضافة السريعة..."
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />

                      <input
                        dir="auto"
                        value={curQc}
                        onChange={(e) =>
                          setQuickQc((prev) => ({ ...prev, [part.slug]: e.target.value }))
                        }
                        placeholder="معيار الفحص QC (اختياري)"
                        className="sm:w-44 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />

                      <button
                        type="submit"
                        disabled={!curTitle.trim() || quickAddMut.isPending}
                        className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 disabled:opacity-40 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? "إضافة" : "Add"}</span>
                      </button>
                    </form>
                  </Can>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Copy From Another Product Modal */}
      {copyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                <Copy className="w-4 h-4 text-indigo-600" />
                <span>{isAr ? "نسخ خريطة من منتج آخر" : "Copy Flowchart From Product"}</span>
              </div>
              <button
                type="button"
                onClick={() => setCopyModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {copyError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {copyError}
                </div>
              )}

              {availableCopySources.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-center">
                  {isAr
                    ? "لا توجد منتجات أخرى بها خرائط تصنيع بعد. أنشئ خريطة لأول منتج ثم انسخها لباقي المنتجات بنقرة واحدة."
                    : "No other products have flowcharts yet. Create one product's flowchart first, then copy it across similar models in 1 click."}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isAr ? "اختر المنتج المصدر" : "Select Source Product"}
                    </label>
                    <select
                      value={copySourceCode}
                      onChange={(e) => setCopySourceCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    >
                      <option value="">
                        {isAr ? "-- اختر منتج --" : "-- Choose a product --"}
                      </option>
                      {availableCopySources.map((src) => (
                        <option key={src.modelCode} value={src.modelCode}>
                          {src.modelCode} — {isAr && src.nameAr ? src.nameAr : src.nameEn} ({src.totalSteps}{" "}
                          {isAr ? "خطوة" : "steps"})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedPart !== "all" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCopyScope("part")}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                          copyScope === "part"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {isAr ? "هذا الجزء فقط" : "Current Part Only"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCopyScope("all")}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                          copyScope === "all"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {isAr ? "كل أجزاء المنتج" : "All Parts"}
                      </button>
                    </div>
                  )}

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyReplace}
                      onChange={(e) => setCopyReplace(e.target.checked)}
                      className="rounded"
                    />
                    <span>
                      {isAr
                        ? "استبدال الخطوات الحالية بدلاً من الإضافة عليها"
                        : "Replace existing steps instead of appending"}
                    </span>
                  </label>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCopyModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                {availableCopySources.length > 0 && (
                  <button
                    type="button"
                    disabled={!copySourceCode || copyFromMut.isPending}
                    onClick={() => copyFromMut.mutate()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {copyFromMut.isPending
                      ? isAr
                        ? "جارٍ النسخ..."
                        : "Copying..."
                      : isAr
                      ? "نسخ الخريطة"
                      : "Copy Flowchart"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Detailed Step Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900">
                {editingStep
                  ? isAr
                    ? "تعديل خطوة في الخريطة"
                    : "Edit Flowchart Step"
                  : isAr
                  ? "إضافة خطوة تفصيلية"
                  : "Add Detailed Flowchart Step"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? "الجزء" : "Product Part"}
                  </label>
                  <select
                    value={formPart}
                    onChange={(e) => setFormPart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                  >
                    {parts.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {isAr ? p.labelAr : p.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? "نوع الخطوة" : "Node Type"}
                  </label>
                  <select
                    value={formNodeType}
                    onChange={(e) => setFormNodeType(e.target.value as FlowchartNodeType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                  >
                    {(Object.keys(NODE_TYPE_META) as FlowchartNodeType[]).map((nt) => (
                      <option key={nt} value={nt}>
                        {isAr ? NODE_TYPE_META[nt].labelAr : NODE_TYPE_META[nt].labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "عنوان الخطوة" : "Step Title"}
                </label>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={
                    isAr
                      ? "مثال: قص قماش القطيفة حسب الباترون"
                      : "e.g. Cut outer velvet fabric according to pattern"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "تفاصيل وتعليمات التشغيل" : "Work Instructions / Details"}
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder={
                    isAr
                      ? "اشرح خطوات العمل والأدوات المطلوبة..."
                      : "Describe the process steps, tools, and tolerances..."
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "معيار الفحص والجودة (اختياري)" : "QC Inspection Criteria (Optional)"}
                </label>
                <input
                  value={formQc}
                  onChange={(e) => setFormQc(e.target.value)}
                  placeholder={
                    isAr
                      ? "مثال: التأكد من وزن الفوم ±15 جم وعدم وجود فراغات"
                      : "e.g. Verify net weight ±15g and zero air voids"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "صورة توضيحية للخطوة (اختياري)" : "Reference Photo (Optional)"}
                </label>
                <div className="flex items-center gap-3">
                  {formPhotoPreview ? (
                    <img
                      src={formPhotoPreview}
                      alt="Preview"
                      className="w-20 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-16 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {formPhotoFile
                        ? formPhotoFile.name
                        : isAr
                        ? "اختيار صورة (JPG / PNG / WebP)"
                        : "Choose Photo (JPG / PNG / WebP)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setFormPhotoFile(f);
                          setFormPhotoPreview(URL.createObjectURL(f));
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={saveStepMut.isPending}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {saveStepMut.isPending
                    ? isAr
                      ? "جارٍ الحفظ..."
                      : "Saving..."
                    : editingStep
                    ? isAr
                      ? "حفظ التعديلات"
                      : "Save Changes"
                    : isAr
                    ? "إضافة الخطوة"
                    : "Create Step"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Rename Flowchart Part Modal */}
      {partModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                {editingPartDef
                  ? isAr
                    ? "تعديل اسم الخريطة"
                    : "Rename Flowchart"
                  : isAr
                  ? "إضافة خريطة تصنيع جديدة"
                  : "Add New Flowchart"}
              </h3>
              <button
                type="button"
                onClick={() => setPartModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                savePartMut.mutate();
              }}
              className="p-5 space-y-4"
            >
              {partError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {partError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "اسم الخريطة (بالعربي) *" : "Flowchart Name (Arabic) *"}
                </label>
                <input
                  type="text"
                  required
                  dir="rtl"
                  value={partLabelAr}
                  onChange={(e) => setPartLabelAr(e.target.value)}
                  placeholder={isAr ? "مثال: تركيب السوستة أو فحص الجل..." : "e.g. تركيب الجل المبرد"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "اسم الخريطة (بالإنجليزي — اختياري)" : "Flowchart Name (English — optional)"}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={partLabelEn}
                  onChange={(e) => setPartLabelEn(e.target.value)}
                  placeholder="e.g. Cooling Gel Assembly"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPartModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={savePartMut.isPending}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold"
                >
                  {savePartMut.isPending
                    ? isAr
                      ? "جارٍ الحفظ..."
                      : "Saving..."
                    : editingPartDef
                    ? isAr
                      ? "حفظ الاسم"
                      : "Save Name"
                    : isAr
                    ? "إنشاء الخريطة"
                    : "Create Flowchart"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Custom Flowchart Confirmation Modal */}
      {deletePartTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {isAr ? "تأكيد حذف الخريطة" : "Delete Custom Flowchart"}
            </h3>
            <p className="text-xs text-slate-600">
              {isAr
                ? `هل تريد حذف خريطة "${deletePartTarget.labelAr}" وجميع خطواتها وصورها نهائياً؟`
                : `Permanently delete flowchart "${deletePartTarget.labelEn}" and all of its steps and photos?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletePartTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={deletePartMut.isPending}
                onClick={() => deletePartMut.mutate(deletePartTarget.slug)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                {isAr ? "حذف نهائياً" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox Zoom Modal */}
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 no-print"
          onClick={() => setZoomPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 truncate">{zoomPhoto.title}</span>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center max-h-[80vh]">
              <img
                src={zoomPhoto.url}
                alt={zoomPhoto.title}
                className="max-h-[75vh] max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
