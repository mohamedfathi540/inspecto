import { apiClient } from "./client";
import type {
  IQCChecklistItem,
  IQCDecision,
  IQCInspectionItemResult,
  IQCInspectionRecord,
  IQCMaterialSummary,
  IQCTemplateResponse,
} from "@/types";

export async function listIQCMaterials(params?: {
  section?: string;
  sub_category?: string;
  search?: string;
}): Promise<IQCMaterialSummary[]> {
  const { data } = await apiClient.get<IQCMaterialSummary[]>("/v1/iqc/materials", { params });
  return data;
}

export async function getIQCTemplate(materialId: number): Promise<IQCTemplateResponse> {
  const { data } = await apiClient.get<IQCTemplateResponse>(`/v1/iqc/materials/${materialId}/template`);
  return data;
}

export async function saveIQCTemplate(
  materialId: number,
  payload: {
    docCode?: string;
    revision: string;
    approveSpecs: string;
    rejectSpecs: string;
    samplingPlan: string;
    toolsRequired: string;
    storageConditions: string;
    checklistItems: IQCChecklistItem[];
  }
): Promise<IQCTemplateResponse> {
  const { data } = await apiClient.put<IQCTemplateResponse>(
    `/v1/iqc/materials/${materialId}/template`,
    payload
  );
  return data;
}

export async function generateDefaultIQCTemplate(materialId: number): Promise<IQCTemplateResponse> {
  const { data } = await apiClient.post<IQCTemplateResponse>(
    `/v1/iqc/materials/${materialId}/template/generate-default`
  );
  return data;
}

export async function generateMissingIQCTemplates(): Promise<{ created: number }> {
  const { data } = await apiClient.post<{ created: number }>("/v1/iqc/templates/generate-missing");
  return data;
}

export async function downloadMaterialChecklistXlsx(materialId: number, docCode: string): Promise<void> {
  const res = await apiClient.get<Blob>(`/v1/iqc/materials/${materialId}/checklist.xlsx`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${docCode || `IQC-MAT-${materialId}`}_Checklist.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function listIQCInspections(params?: {
  material_id?: number;
  section?: string;
  decision?: string;
  search?: string;
}): Promise<IQCInspectionRecord[]> {
  const { data } = await apiClient.get<IQCInspectionRecord[]>("/v1/iqc/inspections", { params });
  return data;
}

export async function createIQCInspection(payload: {
  materialId: number;
  supplier: string;
  lotNumber: string;
  poNumber: string;
  receivedQty: number;
  unit: string;
  inspectedQty: number;
  decision: IQCDecision;
  results: IQCInspectionItemResult[];
  overallNotes: string;
  inspectedAt?: string;
}): Promise<IQCInspectionRecord> {
  const { data } = await apiClient.post<IQCInspectionRecord>("/v1/iqc/inspections", payload);
  return data;
}

export async function deleteIQCInspection(inspectionId: number): Promise<void> {
  await apiClient.delete(`/v1/iqc/inspections/${inspectionId}`);
}

export async function downloadInspectionsLogXlsx(params?: {
  material_id?: number;
  section?: string;
  decision?: string;
}): Promise<void> {
  const res = await apiClient.get<Blob>("/v1/iqc/inspections/export.xlsx", {
    params,
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Inspecto_Incoming_Inspections_Log.xlsx";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
