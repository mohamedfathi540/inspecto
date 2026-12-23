from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

MaterialType = Literal["Foam", "Memory Foam", "Micro Fiber"]
GradeType = Literal["G1", "G2", "SC"]
PieceStatus = Literal["PRINTED", "SCANNED"]


class ProductModelBase(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    material: MaterialType
    nameEn: str = Field(..., min_length=1, max_length=120)
    nameAr: str = Field("", max_length=160)


class ProductModelCreate(ProductModelBase):
    pass


class ProductModelUpdate(BaseModel):
    material: MaterialType
    nameEn: str = Field(..., min_length=1, max_length=120)
    nameAr: str = Field("", max_length=160)


class GenerateBatchRequest(BaseModel):
    modelCode: str = Field(..., min_length=2, max_length=32)
    prodDate: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    grade: GradeType = "G1"
    quantity: int = Field(1, ge=1, le=200)
    defectReason: str = Field("", max_length=160)
    notes: str = Field("", max_length=400)
    inspector: str = Field("QC Inspector 1", max_length=80)


class ScanPieceRequest(BaseModel):
    barcode: str = Field(..., min_length=6, max_length=64)
    inspector: str = Field("QC Inspector 1", max_length=80)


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
    createdAt: str


class ScanResultResponse(BaseModel):
    outcome: Literal["recorded", "duplicate", "auto_registered"]
    piece: PieceRecord


class CommandScanRequest(BaseModel):
    command: str = Field(..., min_length=4, max_length=64)
    prodDate: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    inspector: str = Field("QC Inspector 1", max_length=80)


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


class BackupPayload(BaseModel):
    models: List[ProductModelBase]
    pieces: List[PieceRecord]
    sequences: Dict[str, int] = Field(default_factory=dict)
    inspectorName: Optional[str] = "QC Inspector 1"
