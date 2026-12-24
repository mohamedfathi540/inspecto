import { apiClient } from "./client";
import type { BoxLabelRecord, PieceRecord, ProductionBatchRecord } from "@/types";

export interface HealthInfo {
  status: string;
  service: string;
  authEnabled: boolean;
  modelsCount: number;
}

export interface FoamModel {
  code: string;
  material: string;
  nameEn: string;
  nameAr: string;
  stdBoxQty?: number | null;
}

export async function getHealth(): Promise<HealthInfo> {
  const res = await apiClient.get<HealthInfo>("/health");
  return res.data;
}

export async function listFoamModels(): Promise<FoamModel[]> {
  const res = await apiClient.get<FoamModel[]>("/models");
  return res.data;
}

export async function listBatches(): Promise<ProductionBatchRecord[]> {
  const res = await apiClient.get<ProductionBatchRecord[]>("/batches");
  return res.data;
}

export async function getActiveBatch(): Promise<ProductionBatchRecord | null> {
  const res = await apiClient.get<ProductionBatchRecord | null>("/batches/active");
  return res.data;
}

export async function createBatch(payload: {
  productionNumber: string;
  materialCategory: string;
  notes: string;
  isActive: boolean;
  materials: Array<{ materialId: number; lotNumber: string; ratio: string }>;
}): Promise<ProductionBatchRecord> {
  const res = await apiClient.post<ProductionBatchRecord>("/batches", payload);
  return res.data;
}

export async function activateBatch(productionNumber: string): Promise<ProductionBatchRecord> {
  const res = await apiClient.post<ProductionBatchRecord>(
    `/batches/${encodeURIComponent(productionNumber)}/activate`
  );
  return res.data;
}

export async function archiveBatch(productionNumber: string): Promise<ProductionBatchRecord> {
  const res = await apiClient.post<ProductionBatchRecord>(
    `/batches/${encodeURIComponent(productionNumber)}/archive`
  );
  return res.data;
}

export async function unarchiveBatch(productionNumber: string): Promise<ProductionBatchRecord> {
  const res = await apiClient.post<ProductionBatchRecord>(
    `/batches/${encodeURIComponent(productionNumber)}/unarchive`
  );
  return res.data;
}

export async function deleteBatch(productionNumber: string): Promise<void> {
  await apiClient.delete(`/batches/${encodeURIComponent(productionNumber)}`);
}

export async function listPieces(limit = 500): Promise<PieceRecord[]> {
  const res = await apiClient.get<PieceRecord[]>("/pieces", { params: { limit } });
  return res.data;
}

export async function generatePieces(payload: {
  modelCode: string;
  prodDate: string;
  grade: "G1" | "G2" | "SC";
  quantity: number;
  defectReason?: string;
  notes?: string;
  inspector?: string;
  productionNumber?: string;
}): Promise<PieceRecord[]> {
  const res = await apiClient.post<PieceRecord[]>("/pieces/generate", payload);
  return res.data;
}

export async function scanPiece(payload: {
  barcode: string;
  inspector?: string;
  productionNumber?: string;
}): Promise<{ outcome: "recorded" | "duplicate" | "auto_registered"; piece: PieceRecord }> {
  const res = await apiClient.post("/pieces/scan", payload);
  return res.data;
}

export async function commandScan(payload: {
  command: string;
  prodDate?: string;
  inspector?: string;
  productionNumber?: string;
}): Promise<{ action: "recorded_and_print" | "undone"; piece?: PieceRecord | null; message: string }> {
  const res = await apiClient.post("/pieces/command-scan", payload);
  return res.data;
}

export async function lookupPiece(barcode: string): Promise<PieceRecord> {
  const res = await apiClient.get<PieceRecord>(`/pieces/lookup/${encodeURIComponent(barcode)}`);
  return res.data;
}

export async function updatePieceDefect(
  barcode: string,
  payload: { defectReason: string; notes: string }
): Promise<PieceRecord> {
  const res = await apiClient.put<PieceRecord>(
    `/pieces/${encodeURIComponent(barcode)}/defect`,
    payload
  );
  return res.data;
}

export async function deletePiece(barcode: string): Promise<void> {
  await apiClient.delete(`/pieces/${encodeURIComponent(barcode)}`);
}

export async function clearPieces(): Promise<void> {
  await apiClient.post("/pieces/clear");
}

export async function listBoxes(limit = 500): Promise<BoxLabelRecord[]> {
  const res = await apiClient.get<BoxLabelRecord[]>("/boxes", { params: { limit } });
  return res.data;
}

export async function generateBoxes(payload: {
  modelCode: string;
  packDate: string;
  grade: "G1" | "G2" | "SC";
  piecesQty: number;
  boxCount: number;
  productionNumber?: string;
  notes?: string;
  packer?: string;
}): Promise<BoxLabelRecord[]> {
  const res = await apiClient.post<BoxLabelRecord[]>("/boxes/generate", payload);
  return res.data;
}

export async function deleteBox(boxBarcode: string): Promise<void> {
  await apiClient.delete(`/boxes/${encodeURIComponent(boxBarcode)}`);
}

export async function getDailyReport(params?: {
  date?: string;
  date_type?: "qcDate" | "prodDate";
  material?: string;
}) {
  const res = await apiClient.get("/reports/daily", { params });
  return res.data;
}

export async function getDailyArchive(): Promise<
  Array<{
    date: string;
    total: number;
    G1: number;
    G2: number;
    SC: number;
    yieldPct: number;
  }>
> {
  const res = await apiClient.get("/reports/daily-archive");
  return res.data;
}

export async function downloadExcelReport(params: {
  date: string;
  date_type: "qcDate" | "prodDate";
  material: string;
}): Promise<void> {
  const res = await apiClient.get("/reports/export.xlsx", {
    params,
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Inspecto_QC_Report_${params.date}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportBackupJson(): Promise<void> {
  const res = await apiClient.get("/backup/export");
  const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `inspecto_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackupJson(payload: unknown): Promise<void> {
  await apiClient.post("/backup/import", payload);
}
