"""Pydantic v2 schemas for 4-Section Factory Materials and Product BOM."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class SectionFieldDef(BaseModel):
    key: str = Field(..., min_length=1, max_length=64)
    labelEn: str = Field(..., min_length=1, max_length=120)
    labelAr: str = Field("", max_length=120)
    fieldType: Literal["text", "number", "select"] = "text"
    unit: str = Field("", max_length=32)
    options: List[str] = Field(default_factory=list)
    required: bool = False


class FactorySectionRecord(BaseModel):
    slug: str
    nameEn: str
    nameAr: str
    description: str = ""
    icon: str = "Layers"
    fieldSchema: List[SectionFieldDef] = Field(default_factory=list)
    sortOrder: int = 0
    isActive: bool = True
    materialsCount: int = 0


class FactorySectionCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9_-]+$")
    nameEn: str = Field(..., min_length=1, max_length=120)
    nameAr: str = Field("", max_length=120)
    description: str = Field("", max_length=400)
    icon: str = Field("Layers", max_length=64)
    fieldSchema: List[SectionFieldDef] = Field(default_factory=list)
    sortOrder: int = Field(10, ge=0, le=1000)
    isActive: bool = True


class FactorySectionUpdate(BaseModel):
    nameEn: str = Field(..., min_length=1, max_length=120)
    nameAr: str = Field("", max_length=120)
    description: str = Field("", max_length=400)
    icon: str = Field("Layers", max_length=64)
    fieldSchema: List[SectionFieldDef] = Field(default_factory=list)
    sortOrder: int = Field(10, ge=0, le=1000)
    isActive: bool = True


class MaterialExtendedCreate(BaseModel):
    code: str = Field(..., min_length=1, max_length=32)
    name: str = Field(..., min_length=1, max_length=160)
    category: str = Field("Both", max_length=64)
    supplier: str = Field("", max_length=160)
    unit: str = Field("kg", max_length=24)
    notes: str = Field("", max_length=600)
    sectionSlug: str = Field("foam_injection", max_length=64)
    subCategory: str = Field("", max_length=120)
    specs: Dict[str, Any] = Field(default_factory=dict)
    photoUrl: Optional[str] = None
    isActive: bool = True


class MaterialExtendedUpdate(MaterialExtendedCreate):
    pass


class MaterialExtendedRecord(BaseModel):
    id: int
    code: str
    name: str
    category: str = "Both"
    supplier: str = ""
    unit: str = "kg"
    notes: str = ""
    sectionSlug: str = "foam_injection"
    subCategory: str = ""
    specs: Dict[str, Any] = Field(default_factory=dict)
    photoUrl: Optional[str] = None
    isActive: bool = True
    createdAt: str
    updatedAt: str = ""


class ProductBomLinkUpsert(BaseModel):
    materialId: int
    usageStage: str = Field("", max_length=64)
    qtyPerUnit: Optional[float] = Field(None, ge=0)
    unit: str = Field("", max_length=32)
    notes: str = Field("", max_length=400)


class ProductBomItem(BaseModel):
    id: int
    modelCode: str
    materialId: int
    materialCode: str
    materialName: str
    sectionSlug: str
    supplier: str = ""
    usageStage: str = ""
    qtyPerUnit: Optional[float] = None
    unit: str = ""
    notes: str = ""
