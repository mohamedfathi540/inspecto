import { apiClient } from "./client";
import type {
  FactorySectionRecord,
  MaterialExtendedRecord,
  SectionFieldDef,
} from "@/types";

export async function listFactorySections(): Promise<FactorySectionRecord[]> {
  const res = await apiClient.get<FactorySectionRecord[]>("/v1/factory-sections");
  return res.data;
}

export async function createFactorySection(payload: {
  slug: string;
  nameEn: string;
  nameAr: string;
  description: string;
  icon: string;
  fieldSchema: SectionFieldDef[];
  sortOrder: number;
  isActive: boolean;
}): Promise<FactorySectionRecord> {
  const res = await apiClient.post<FactorySectionRecord>("/v1/factory-sections", payload);
  return res.data;
}

export async function updateFactorySection(
  slug: string,
  payload: {
    nameEn: string;
    nameAr: string;
    description: string;
    icon: string;
    fieldSchema: SectionFieldDef[];
    sortOrder: number;
    isActive: boolean;
  }
): Promise<FactorySectionRecord> {
  const res = await apiClient.put<FactorySectionRecord>(
    `/v1/factory-sections/${encodeURIComponent(slug)}`,
    payload
  );
  return res.data;
}

export async function listMaterials(params?: {
  section?: string;
  search?: string;
  includeInactive?: boolean;
}): Promise<MaterialExtendedRecord[]> {
  const res = await apiClient.get<MaterialExtendedRecord[]>("/materials", { params });
  return res.data;
}

export async function createMaterial(payload: {
  code: string;
  name: string;
  category: string;
  supplier: string;
  unit: string;
  notes: string;
  sectionSlug: string;
  subCategory: string;
  specs: Record<string, unknown>;
  isActive: boolean;
}): Promise<MaterialExtendedRecord> {
  const res = await apiClient.post<MaterialExtendedRecord>("/materials", payload);
  return res.data;
}

export async function updateMaterial(
  id: number,
  payload: {
    code: string;
    name: string;
    category: string;
    supplier: string;
    unit: string;
    notes: string;
    sectionSlug: string;
    subCategory: string;
    specs: Record<string, unknown>;
    isActive: boolean;
  }
): Promise<MaterialExtendedRecord> {
  const res = await apiClient.put<MaterialExtendedRecord>(`/materials/${id}`, payload);
  return res.data;
}

export async function deleteMaterial(id: number): Promise<void> {
  await apiClient.delete(`/materials/${id}`);
}
