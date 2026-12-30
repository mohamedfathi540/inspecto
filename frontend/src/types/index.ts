export type Locale = "en" | "ar";

export type UserRole = "admin" | "supervisor" | "operator" | "warehouse" | "viewer";

export interface AuthUser {
  user_id: number;
  user_uuid: string;
  username: string;
  full_name: string;
  role: UserRole;
  permissions: string[];
  is_active: boolean;
  last_login_at?: string | null;
  created_at?: string;
}

export interface ProductCategoryRecord {
  slug: string;
  nameEn: string;
  nameAr: string;
  description: string;
  coverPhoto?: string | null;
  sortOrder: number;
  modelsCount: number;
}

export interface ProductPhotoRecord {
  id: number;
  modelCode: string;
  url: string;
  caption: string;
  isPrimary: boolean;
  sortOrder: number;
  uploadedBy: string;
  createdAt: string;
}

export interface ProductSpecPayload {
  isocyanateWeightG?: number | null;
  polyolWeightG?: number | null;
  totalRawWeightG?: number | null;
  mixingRatio: string;
  coolingGel: string;
  outerCoverComponents: string;
  outerCoverDetails: string;
  hasInnerCover: string;
  innerCoverSpecs: string;
  dimensionsCm: string;
  cartonDimensionsCm: string;
  netWeightSpec: string;
  grossWeightSpec: string;
  availableColors: string;
  compressionSpec: string;
  reboundTimeSpec: string;
  gs1Barcode: string;
  descriptionAr: string;
  descriptionEn: string;
  intendedUseAr: string;
  intendedUseEn: string;
  contraindications: string;
  warranty: string;
  deviceClassification: string;
  standardsCompliance: string;
  primaryPackaging: string;
  boxContents: string;
  bagType: string;
  bagDimensionsCm: string;
  bagMaterial: string;
  bagDetails: string;
  washingInstructions: string;
  warningLabels: string;
  extraNotes: string;
  customFields: Record<string, unknown>;
  updatedAt?: string | null;
}

export interface ProductBomItem {
  id: number;
  modelCode: string;
  materialId: number;
  materialCode: string;
  materialName: string;
  sectionSlug: string;
  supplier: string;
  usageStage: string;
  qtyPerUnit?: number | null;
  unit: string;
  notes: string;
}

export interface ProductBomLinkUpsert {
  materialId: number;
  usageStage: string;
  qtyPerUnit?: number | null;
  unit: string;
  notes: string;
}

export interface ProductSummaryCard {
  code: string;
  categorySlug?: string | null;
  material: string;
  brand: string;
  nameEn: string;
  nameAr: string;
  stdBoxQty?: number | null;
  primaryPhotoUrl?: string | null;
  hasFullSpec: boolean;
  dimensionsCm: string;
  netWeightSpec: string;
  brochureBrands?: string[];
}

export interface ProductFullDetailResponse {
  code: string;
  categorySlug?: string | null;
  material: string;
  brand: string;
  nameEn: string;
  nameAr: string;
  stdBoxQty?: number | null;
  isActive: boolean;
  spec: ProductSpecPayload;
  photos: ProductPhotoRecord[];
  materials: ProductBomItem[];
}

export interface SpecImportSummary {
  categorySlug: string;
  modelsCreated: number;
  modelsUpdated: number;
  specsUpserted: number;
  photosImported: number;
  warnings: string[];
}

export type FlowchartNodeType = "start" | "process" | "qc_check" | "decision" | "end";

export interface FlowchartStepRecord {
  id: number;
  modelCode: string;
  partSlug: string;
  stepOrder: number;
  title: string;
  description: string;
  nodeType: FlowchartNodeType;
  qcCriteria: string;
  photoUrl?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlowchartStepPayload {
  partSlug: string;
  title: string;
  description: string;
  nodeType: FlowchartNodeType;
  qcCriteria: string;
  stepOrder?: number;
}

export interface FlowchartSourceSummary {
  modelCode: string;
  nameEn: string;
  nameAr: string;
  totalSteps: number;
  parts: string[];
}

export interface FlowchartPartRecord {
  modelCode: string;
  partSlug: string;
  labelAr: string;
  labelEn: string;
  sortOrder: number;
  isCustom: boolean;
  updatedAt: string;
}

export type BrochureBrand = "HT" | "MAX";
export type BrochureDocType = "brochure" | "box";

export interface ProductBrochureRecord {
  id: number;
  modelCode: string;
  brand: BrochureBrand;
  docType: BrochureDocType;
  version: number;
  isCurrent: boolean;
  viewPdfUrl: string;
  originalPdfUrl?: string | null;
  previewUrl?: string | null;
  originalFilename: string;
  viewSizeBytes: number;
  originalSizeBytes: number;
  pageCount: number;
  changeNotes: string;
  uploadedBy: string;
  createdAt: string;
}

export interface ProductPatternRecord {
  id: number;
  modelCode: string;
  title: string;
  partLabel: string;
  svgUrl: string;
  originalFilename: string;
  fileSizeBytes: number;
  notes: string;
  uploadedBy: string;
  createdAt: string;
}

export interface SectionFieldDef {
  key: string;
  labelEn: string;
  labelAr: string;
  fieldType: "text" | "number" | "select";
  unit: string;
  options: string[];
  required: boolean;
}

export interface FactorySectionRecord {
  slug: string;
  nameEn: string;
  nameAr: string;
  description: string;
  icon: string;
  fieldSchema: SectionFieldDef[];
  sortOrder: number;
  isActive: boolean;
  materialsCount: number;
}

export interface MaterialExtendedRecord {
  id: number;
  code: string;
  name: string;
  category: string;
  supplier: string;
  unit: string;
  notes: string;
  sectionSlug: string;
  subCategory: string;
  specs: Record<string, unknown>;
  photoUrl?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionBatchRecord {
  productionNumber: string;
  materialCategory: string;
  notes: string;
  isActive: boolean;
  isArchived: boolean;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  materials: Array<{
    materialId: number;
    code: string;
    name: string;
    category: string;
    supplier: string;
    unit: string;
    lotNumber: string;
    ratio: string;
  }>;
}

export interface PieceRecord {
  barcode: string;
  modelCode: string;
  material: string;
  nameEn: string;
  nameAr: string;
  grade: "G1" | "G2" | "SC";
  prodDate: string;
  qcDate?: string | null;
  qcTime?: string | null;
  status: "PRINTED" | "SCANNED";
  seq: number;
  defectReason: string;
  notes: string;
  inspector: string;
  productionNumber: string;
  rawMaterials: Array<{
    materialId: number;
    code: string;
    name: string;
    lotNumber: string;
    ratio: string;
  }>;
  createdAt: string;
}

export interface BoxLabelRecord {
  boxBarcode: string;
  modelCode: string;
  material: string;
  nameEn: string;
  nameAr: string;
  grade: "G1" | "G2" | "SC";
  packDate: string;
  productionNumber: string;
  piecesQty: number;
  notes: string;
  packer: string;
  seq: number;
  createdAt: string;
}

export interface AuditLogItem {
  log_id: number;
  actor_user_id?: number | null;
  actor_username: string;
  actor_full_name: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
}

// ── Incoming Material Inspection (IQC) ──────────────────────────────────────

export type IQCDecision = "APPROVED" | "REJECTED" | "CONDITIONAL";
export type IQCCheckStatus = "PASS" | "FAIL" | "NA";

export interface IQCChecklistItem {
  id: string;
  titleEn: string;
  titleAr: string;
  howToCheck: string;
  approveCriteria: string;
  rejectCriteria: string;
  testTool: string;
  required: boolean;
}

export interface IQCTemplateResponse {
  id?: number | null;
  materialId: number;
  materialCode: string;
  materialName: string;
  sectionSlug: string;
  subCategory: string;
  supplier: string;
  unit: string;
  specs: Record<string, unknown>;
  hasTemplate: boolean;
  docCode: string;
  revision: string;
  approveSpecs: string;
  rejectSpecs: string;
  samplingPlan: string;
  toolsRequired: string;
  storageConditions: string;
  checklistItems: IQCChecklistItem[];
  updatedBy: string;
  updatedAt: string;
}

export interface IQCMaterialSummary {
  materialId: number;
  materialCode: string;
  materialName: string;
  sectionSlug: string;
  subCategory: string;
  supplier: string;
  unit: string;
  hasTemplate: boolean;
  docCode: string;
  revision: string;
  checklistCount: number;
  totalInspections: number;
  approvedCount: number;
  rejectedCount: number;
  conditionalCount: number;
  lastDecision?: IQCDecision | null;
  lastInspectedAt?: string | null;
}

export interface IQCInspectionItemResult {
  itemId: string;
  titleEn: string;
  titleAr: string;
  howToCheck: string;
  approveCriteria: string;
  rejectCriteria: string;
  testTool: string;
  status: IQCCheckStatus;
  measuredValue: string;
  notes: string;
}

export interface IQCInspectionRecord {
  id: number;
  inspectionNumber: string;
  materialId: number;
  materialCode: string;
  materialName: string;
  sectionSlug: string;
  subCategory: string;
  docCode: string;
  supplier: string;
  lotNumber: string;
  poNumber: string;
  receivedQty: number;
  unit: string;
  inspectedQty: number;
  decision: IQCDecision;
  results: IQCInspectionItemResult[];
  overallNotes: string;
  inspector: string;
  inspectedAt: string;
  createdAt: string;
}
