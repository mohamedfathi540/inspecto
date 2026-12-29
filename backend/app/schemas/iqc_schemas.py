"""Pydantic v2 schemas for Incoming Material Inspection (IQC)."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

IQCDecision = Literal["APPROVED", "REJECTED", "CONDITIONAL"]
IQCCheckStatus = Literal["PASS", "FAIL", "NA"]


class IQCChecklistItem(BaseModel):
    id: str = Field(..., min_length=1, max_length=64)
    titleEn: str = Field(..., min_length=1, max_length=200)
    titleAr: str = Field(default="", max_length=200)
    howToCheck: str = Field(default="", max_length=1000)
    approveCriteria: str = Field(default="", max_length=500)
    rejectCriteria: str = Field(default="", max_length=500)
    testTool: str = Field(default="", max_length=150)
    required: bool = True


class IQCTemplateUpsert(BaseModel):
    docCode: Optional[str] = Field(default=None, max_length=80)
    revision: str = Field(default="1.0", max_length=32)
    approveSpecs: str = Field(default="", max_length=4000)
    rejectSpecs: str = Field(default="", max_length=4000)
    samplingPlan: str = Field(default="", max_length=1000)
    toolsRequired: str = Field(default="", max_length=500)
    storageConditions: str = Field(default="", max_length=500)
    checklistItems: List[IQCChecklistItem] = Field(default_factory=list)


class IQCTemplateResponse(BaseModel):
    id: Optional[int] = None
    materialId: int
    materialCode: str
    materialName: str
    sectionSlug: str
    subCategory: str
    supplier: str
    unit: str
    specs: Dict[str, Any] = Field(default_factory=dict)
    hasTemplate: bool
    docCode: str
    revision: str
    approveSpecs: str
    rejectSpecs: str
    samplingPlan: str
    toolsRequired: str
    storageConditions: str
    checklistItems: List[IQCChecklistItem] = Field(default_factory=list)
    updatedBy: str = ""
    updatedAt: str = ""


class IQCMaterialSummary(BaseModel):
    materialId: int
    materialCode: str
    materialName: str
    sectionSlug: str
    subCategory: str
    supplier: str
    unit: str
    hasTemplate: bool
    docCode: str
    revision: str
    checklistCount: int
    totalInspections: int
    approvedCount: int
    rejectedCount: int
    conditionalCount: int
    lastDecision: Optional[str] = None
    lastInspectedAt: Optional[str] = None


class IQCInspectionItemResult(BaseModel):
    itemId: str = Field(..., min_length=1, max_length=64)
    titleEn: str = Field(default="", max_length=200)
    titleAr: str = Field(default="", max_length=200)
    howToCheck: str = Field(default="", max_length=1000)
    approveCriteria: str = Field(default="", max_length=500)
    rejectCriteria: str = Field(default="", max_length=500)
    testTool: str = Field(default="", max_length=150)
    status: IQCCheckStatus = "PASS"
    measuredValue: str = Field(default="", max_length=200)
    notes: str = Field(default="", max_length=500)


class IQCInspectionCreate(BaseModel):
    materialId: int
    supplier: str = Field(default="", max_length=200)
    lotNumber: str = Field(..., min_length=1, max_length=120)
    poNumber: str = Field(default="", max_length=120)
    receivedQty: float = Field(default=0, ge=0)
    unit: str = Field(default="kg", max_length=40)
    inspectedQty: float = Field(default=0, ge=0)
    decision: IQCDecision
    results: List[IQCInspectionItemResult] = Field(default_factory=list)
    overallNotes: str = Field(default="", max_length=2000)
    inspectedAt: Optional[str] = None


class IQCInspectionResponse(BaseModel):
    id: int
    inspectionNumber: str
    materialId: int
    materialCode: str
    materialName: str
    sectionSlug: str
    subCategory: str
    docCode: str
    supplier: str
    lotNumber: str
    poNumber: str
    receivedQty: float
    unit: str
    inspectedQty: float
    decision: IQCDecision
    results: List[IQCInspectionItemResult] = Field(default_factory=list)
    overallNotes: str
    inspector: str
    inspectedAt: str
    createdAt: str
