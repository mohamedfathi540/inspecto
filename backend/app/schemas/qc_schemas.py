from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

MaterialType = Literal["Foam", "Memory Foam", "Micro Fiber", "GEL", "Leather / Footwear"]
RawMaterialCategory = Literal["Foam", "Memory Foam", "Both", "Micro Fiber"]
BatchCategory = Literal["All", "Foam", "Memory Foam", "Micro Fiber"]
GradeType = Literal["G1", "G2", "SC"]
PieceStatus = Literal["PRINTED", "SCANNED"]


class ProductModelBase(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    material: MaterialType
    nameEn: str = Field(..., min_length=1, max_length=120)
    nameAr: str = Field("", max_length=160)
    stdBoxQty: Optional[int] = Field(None, ge=1, le=10000)


class ProductModelCreate(ProductModelBase):
    pass


class ProductModelUpdate(BaseModel):
    material: MaterialType
    nameEn: str = Field(..., min_length=1, max_length=120)
    nameAr: str = Field("", max_length=160)
    stdBoxQty: Optional[int] = Field(None, ge=1, le=10000)


class RawMaterialBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=32)
    name: str = Field(..., min_length=1, max_length=120)
    category: RawMaterialCategory = "Both"
    supplier: str = Field("", max_length=120)
    unit: str = Field("kg", max_length=24)
    notes: str = Field("", max_length=400)


class RawMaterialCreate(RawMaterialBase):
    pass


class RawMaterialUpdate(RawMaterialBase):
    pass


class RawMaterialRecord(RawMaterialBase):
    id: int
    createdAt: str


class BatchMaterialAssignment(BaseModel):
    materialId: int
    lotNumber: str = Field("", max_length=80)
    ratio: str = Field("", max_length=60)


class BatchMaterialDetail(BaseModel):
    materialId: int
    code: str
    name: str
    category: str
    supplier: str = ""
    unit: str = "kg"
    lotNumber: str = ""
    ratio: str = ""


class ProductionBatchCreate(BaseModel):
    productionNumber: str = Field(..., min_length=1, max_length=64)
    materialCategory: BatchCategory = "All"
    notes: str = Field("", max_length=400)
    isActive: bool = False
    materials: List[BatchMaterialAssignment] = Field(default_factory=list)


class ProductionBatchUpdate(BaseModel):
    materialCategory: BatchCategory = "All"
    notes: str = Field("", max_length=400)
    isActive: Optional[bool] = None
    materials: List[BatchMaterialAssignment] = Field(default_factory=list)


class ProductionBatchRecord(BaseModel):
    productionNumber: str
    materialCategory: str
    notes: str = ""
    isActive: bool = False
    isArchived: bool = False
    archivedAt: Optional[str] = None
    createdAt: str
    updatedAt: str
    materials: List[BatchMaterialDetail] = Field(default_factory=list)


class GenerateBatchRequest(BaseModel):
    modelCode: str = Field(..., min_length=2, max_length=32)
    prodDate: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    grade: GradeType = "G1"
    quantity: int = Field(1, ge=1, le=200)
    defectReason: str = Field("", max_length=160)
    notes: str = Field("", max_length=400)
    inspector: str = Field("QC Inspector 1", max_length=80)
    productionNumber: Optional[str] = Field(None, max_length=64)


class ScanPieceRequest(BaseModel):
    barcode: str = Field(..., min_length=6, max_length=64)
    inspector: str = Field("QC Inspector 1", max_length=80)
    productionNumber: Optional[str] = Field(None, max_length=64)


class PieceDefectUpdate(BaseModel):
    defectReason: str = Field("", max_length=160)
    notes: str = Field("", max_length=400)


class PieceRecord(BaseModel):
    barcode: str
    modelCode: str
    material: str
    nameEn: str
    nameAr: str = ""
    grade: GradeType
    prodDate: str
    qcDate: Optional[str] = None
    qcTime: Optional[str] = None
    status: PieceStatus
    seq: int
    defectReason: str = ""
    notes: str = ""
    inspector: str = ""
    productionNumber: str = ""
    rawMaterials: List[BatchMaterialDetail] = Field(default_factory=list)
    createdAt: str


class ProductionBatchSummary(BaseModel):
    total: int
    g1: int
    g2: int
    sc: int
    yieldPct: float


class ProductionBatchDetailResponse(BaseModel):
    batch: ProductionBatchRecord
    summary: ProductionBatchSummary
    pieces: List[PieceRecord] = Field(default_factory=list)


class ScanResultResponse(BaseModel):
    outcome: Literal["recorded", "duplicate", "auto_registered"]
    piece: PieceRecord


class CommandScanRequest(BaseModel):
    command: str = Field(..., min_length=4, max_length=64)
    prodDate: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    inspector: str = Field("QC Inspector 1", max_length=80)
    productionNumber: Optional[str] = Field(None, max_length=64)


class CommandScanResponse(BaseModel):
    action: Literal["recorded_and_print", "undone"]
    piece: Optional[PieceRecord] = None
    message: str


class DailyModelRow(BaseModel):
    code: str
    nameEn: str
    nameAr: str
    material: str
    G1: int
    G2: int
    SC: int
    total: int
    yieldPct: float


class DailyReportResponse(BaseModel):
    dateFilter: str
    dateType: str
    materialFilter: str
    totalScanned: int
    totalG1: int
    totalG2: int
    totalSC: int
    yieldPct: float
    rows: List[DailyModelRow]
    pieces: List[PieceRecord]


class GenerateBoxLabelsRequest(BaseModel):
    modelCode: str = Field(..., min_length=2, max_length=32)
    packDate: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    grade: GradeType = "G1"
    piecesQty: int = Field(..., ge=1, le=10000)
    boxCount: int = Field(1, ge=1, le=100)
    productionNumber: str = Field("", max_length=64)
    notes: str = Field("", max_length=400)
    packer: str = Field("QC Inspector 1", max_length=80)


class BoxLabelRecord(BaseModel):
    boxBarcode: str
    modelCode: str
    material: str
    nameEn: str
    nameAr: str = ""
    grade: GradeType
    packDate: str
    productionNumber: str = ""
    piecesQty: int
    notes: str = ""
    packer: str = ""
    seq: int
    createdAt: str


class BackupPayload(BaseModel):
    models: List[ProductModelBase]
    pieces: List[PieceRecord]
    sequences: Dict[str, int] = Field(default_factory=dict)
    rawMaterials: List[RawMaterialRecord] = Field(default_factory=list)
    batches: List[ProductionBatchRecord] = Field(default_factory=list)
    boxLabels: List[BoxLabelRecord] = Field(default_factory=list)
    inspectorName: Optional[str] = "QC Inspector 1"
