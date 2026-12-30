"""Pydantic v2 schemas for Product Categories, Full Specifications, and Photos."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from .material_schemas import ProductBomItem
from .qc_schemas import MaterialType


class ProductCategoryRecord(BaseModel):
    slug: str
    nameEn: str
    nameAr: str
    description: str = ""
    coverPhoto: Optional[str] = None
    sortOrder: int = 0
    modelsCount: int = 0


class ProductPhotoRecord(BaseModel):
    id: int
    modelCode: str
    url: str
    caption: str = ""
    isPrimary: bool = False
    sortOrder: int = 0
    uploadedBy: str = ""
    createdAt: str


class ProductSpecPayload(BaseModel):
    # Foam & Formulation
    isocyanateWeightG: Optional[float] = None
    polyolWeightG: Optional[float] = None
    totalRawWeightG: Optional[float] = None
    mixingRatio: str = ""
    coolingGel: str = ""

    # Cover & Sewing
    outerCoverComponents: str = ""
    outerCoverDetails: str = ""
    hasInnerCover: str = ""
    innerCoverSpecs: str = ""

    # Dimensions & QC Targets
    dimensionsCm: str = ""
    cartonDimensionsCm: str = ""
    netWeightSpec: str = ""
    grossWeightSpec: str = ""
    availableColors: str = ""
    compressionSpec: str = ""
    reboundTimeSpec: str = ""
    gs1Barcode: str = ""

    # Technical & Regulatory (ISO 13485)
    descriptionAr: str = ""
    descriptionEn: str = ""
    intendedUseAr: str = ""
    intendedUseEn: str = ""
    contraindications: str = ""
    warranty: str = ""
    deviceClassification: str = ""
    standardsCompliance: str = ""

    # Packaging, Bag & Care
    primaryPackaging: str = ""
    boxContents: str = ""
    bagType: str = ""
    bagDimensionsCm: str = ""
    bagMaterial: str = ""
    bagDetails: str = ""
    washingInstructions: str = ""
    warningLabels: str = ""
    extraNotes: str = ""

    # Extensibility
    customFields: Dict[str, Any] = Field(default_factory=dict)
    updatedAt: Optional[str] = None


class ProductSummaryCard(BaseModel):
    code: str
    categorySlug: Optional[str] = None
    material: str
    brand: str = "HT Medical"
    nameEn: str
    nameAr: str = ""
    stdBoxQty: Optional[int] = None
    primaryPhotoUrl: Optional[str] = None
    hasFullSpec: bool = False
    dimensionsCm: str = ""
    netWeightSpec: str = ""
    brochureBrands: List[str] = Field(default_factory=list)


class ProductFullDetailResponse(BaseModel):
    code: str
    categorySlug: Optional[str] = None
    material: str
    brand: str = "HT Medical"
    nameEn: str
    nameAr: str = ""
    stdBoxQty: Optional[int] = None
    isActive: bool = True
    spec: ProductSpecPayload
    photos: List[ProductPhotoRecord] = Field(default_factory=list)
    materials: List[ProductBomItem] = Field(default_factory=list)


class ProductCreateWithSpecRequest(BaseModel):
    code: Optional[str] = Field(None, min_length=2, max_length=32)
    categorySlug: Optional[str] = Field(None, max_length=64)
    material: MaterialType = "Memory Foam"
    brand: str = Field("HT Medical", max_length=120)
    nameEn: str = Field(..., min_length=1, max_length=160)
    nameAr: str = Field("", max_length=200)
    stdBoxQty: Optional[int] = Field(None, ge=1, le=10000)
    isActive: bool = True
    spec: ProductSpecPayload = Field(default_factory=ProductSpecPayload)


FlowchartNodeType = Literal["start", "process", "qc_check", "decision", "end"]


class FlowchartStepRecord(BaseModel):
    id: int
    modelCode: str
    partSlug: str
    stepOrder: int
    title: str
    description: str = ""
    nodeType: FlowchartNodeType = "process"
    qcCriteria: str = ""
    photoUrl: Optional[str] = None
    createdBy: str = ""
    createdAt: str
    updatedAt: str


class FlowchartStepCreate(BaseModel):
    partSlug: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9_-]+$")
    title: str = Field(..., min_length=1, max_length=180)
    description: str = Field("", max_length=2000)
    nodeType: FlowchartNodeType = "process"
    qcCriteria: str = Field("", max_length=600)
    stepOrder: Optional[int] = Field(None, ge=1, le=500)


class FlowchartStepUpdate(BaseModel):
    partSlug: Optional[str] = Field(None, min_length=2, max_length=64, pattern=r"^[a-z0-9_-]+$")
    title: str = Field(..., min_length=1, max_length=180)
    description: str = Field("", max_length=2000)
    nodeType: FlowchartNodeType = "process"
    qcCriteria: str = Field("", max_length=600)
    stepOrder: Optional[int] = Field(None, ge=1, le=500)


class FlowchartReorderRequest(BaseModel):
    partSlug: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9_-]+$")
    stepIds: List[int] = Field(..., min_length=1)


class FlowchartCopyRequest(BaseModel):
    sourceModelCode: str = Field(..., min_length=2, max_length=32)
    partSlug: Optional[str] = Field(None, min_length=2, max_length=64, pattern=r"^[a-z0-9_-]+$")
    replaceExisting: bool = False


class FlowchartSourceSummary(BaseModel):
    modelCode: str
    nameEn: str
    nameAr: str = ""
    totalSteps: int
    parts: List[str] = Field(default_factory=list)


class FlowchartPartRecord(BaseModel):
    modelCode: str
    partSlug: str
    labelAr: str
    labelEn: str = ""
    sortOrder: int = 100
    isCustom: bool = True
    updatedAt: str = ""


class FlowchartPartCreate(BaseModel):
    labelAr: str = Field(..., min_length=1, max_length=120)
    labelEn: str = Field(default="", max_length=120)


class FlowchartPartUpdate(BaseModel):
    labelAr: str = Field(..., min_length=1, max_length=120)
    labelEn: str = Field(default="", max_length=120)


BrochureBrand = Literal["HT", "MAX"]
BrochureDocType = Literal["brochure", "box"]


class ProductBrochureRecord(BaseModel):
    id: int
    modelCode: str
    brand: BrochureBrand
    docType: BrochureDocType = "brochure"
    version: int
    isCurrent: bool = True
    viewPdfUrl: str
    originalPdfUrl: Optional[str] = None
    previewUrl: Optional[str] = None
    originalFilename: str = ""
    viewSizeBytes: int = 0
    originalSizeBytes: int = 0
    pageCount: int = 1
    changeNotes: str = ""
    uploadedBy: str = ""
    createdAt: str


class ProductPatternRecord(BaseModel):
    id: int
    modelCode: str
    title: str
    partLabel: str = "الكسوة الخارجية"
    svgUrl: str
    originalFilename: str = ""
    fileSizeBytes: int = 0
    notes: str = ""
    uploadedBy: str = ""
    createdAt: str


class SpecImportSummary(BaseModel):
    categorySlug: str
    modelsCreated: int = 0
    modelsUpdated: int = 0
    specsUpserted: int = 0
    photosImported: int = 0
    warnings: List[str] = Field(default_factory=list)
