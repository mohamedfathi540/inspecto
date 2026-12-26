import { apiClient } from "./client";
import type {
  BrochureBrand,
  FlowchartSourceSummary,
  FlowchartStepPayload,
  FlowchartStepRecord,
  ProductBomItem,
  ProductBomLinkUpsert,
  ProductBrochureRecord,
  ProductCategoryRecord,
  ProductFullDetailResponse,
  ProductPhotoRecord,
  ProductSpecPayload,
  ProductSummaryCard,
  SpecImportSummary,
} from "@/types";

export async function getCategories(): Promise<ProductCategoryRecord[]> {
  const res = await apiClient.get<ProductCategoryRecord[]>("/v1/specs/categories");
  return res.data;
}

export async function listSpecProducts(params?: {
  category?: string;
  material?: string;
  search?: string;
}): Promise<ProductSummaryCard[]> {
  const res = await apiClient.get<ProductSummaryCard[]>("/v1/specs/products", { params });
  return res.data;
}

export async function getProductFullDetail(modelCode: string): Promise<ProductFullDetailResponse> {
  const res = await apiClient.get<ProductFullDetailResponse>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}`
  );
  return res.data;
}

export async function updateProductSpec(
  modelCode: string,
  payload: {
    categorySlug?: string | null;
    material: string;
    brand: string;
    nameEn: string;
    nameAr: string;
    stdBoxQty?: number | null;
    isActive?: boolean;
    spec: ProductSpecPayload;
  }
): Promise<ProductFullDetailResponse> {
  const res = await apiClient.put<ProductFullDetailResponse>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}`,
    payload
  );
  return res.data;
}

export async function uploadProductPhoto(
  modelCode: string,
  file: File,
  caption = "",
  isPrimary = false
): Promise<ProductPhotoRecord> {
  const form = new FormData();
  form.append("file", file);
  form.append("caption", caption);
  form.append("isPrimary", String(isPrimary));
  const res = await apiClient.post<ProductPhotoRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/photos`,
    form
  );
  return res.data;
}

export async function setPrimaryPhoto(modelCode: string, photoId: number): Promise<void> {
  await apiClient.patch(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/photos/${photoId}/primary`
  );
}

export async function deleteProductPhoto(modelCode: string, photoId: number): Promise<void> {
  await apiClient.delete(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/photos/${photoId}`
  );
}

export async function importSpecXlsm(
  categorySlug: string,
  file: File
): Promise<SpecImportSummary> {
  const form = new FormData();
  form.append("category_slug", categorySlug);
  form.append("file", file);
  const res = await apiClient.post<SpecImportSummary>("/v1/specs/import-xlsm", form);
  return res.data;
}

export async function getProductBom(modelCode: string): Promise<ProductBomItem[]> {
  const res = await apiClient.get<ProductBomItem[]>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/bom`
  );
  return res.data;
}

export async function updateProductBom(
  modelCode: string,
  items: ProductBomLinkUpsert[]
): Promise<ProductBomItem[]> {
  const res = await apiClient.put<ProductBomItem[]>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/bom`,
    items
  );
  return res.data;
}

// -------------------- Product Part Process Flowcharts --------------------
export async function getProductFlowchart(
  modelCode: string,
  partSlug?: string
): Promise<FlowchartStepRecord[]> {
  const res = await apiClient.get<FlowchartStepRecord[]>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart`,
    { params: partSlug ? { part: partSlug } : undefined }
  );
  return res.data;
}

export async function createFlowchartStep(
  modelCode: string,
  payload: FlowchartStepPayload
): Promise<FlowchartStepRecord> {
  const res = await apiClient.post<FlowchartStepRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart/steps`,
    payload
  );
  return res.data;
}

export async function updateFlowchartStep(
  modelCode: string,
  stepId: number,
  payload: FlowchartStepPayload
): Promise<FlowchartStepRecord> {
  const res = await apiClient.put<FlowchartStepRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart/steps/${stepId}`,
    payload
  );
  return res.data;
}

export async function deleteFlowchartStep(modelCode: string, stepId: number): Promise<void> {
  await apiClient.delete(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart/steps/${stepId}`
  );
}

export async function uploadFlowchartStepPhoto(
  modelCode: string,
  stepId: number,
  file: File
): Promise<FlowchartStepRecord> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiClient.post<FlowchartStepRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart/steps/${stepId}/photo`,
    form
  );
  return res.data;
}

export async function deleteFlowchartStepPhoto(
  modelCode: string,
  stepId: number
): Promise<FlowchartStepRecord> {
  const res = await apiClient.delete<FlowchartStepRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart/steps/${stepId}/photo`
  );
  return res.data;
}

export async function reorderFlowchartSteps(
  modelCode: string,
  partSlug: string,
  stepIds: number[]
): Promise<FlowchartStepRecord[]> {
  const res = await apiClient.put<FlowchartStepRecord[]>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/flowchart/reorder`,
    { partSlug, stepIds }
  );
  return res.data;
}

export async function listFlowchartSources(): Promise<FlowchartSourceSummary[]> {
  const res = await apiClient.get<FlowchartSourceSummary[]>("/v1/specs/flowchart/sources");
  return res.data;
}

export async function copyFlowchartFromProduct(
  targetModelCode: string,
  payload: {
    sourceModelCode: string;
    partSlug?: string | null;
    replaceExisting?: boolean;
  }
): Promise<FlowchartStepRecord[]> {
  const res = await apiClient.post<FlowchartStepRecord[]>(
    `/v1/specs/products/${encodeURIComponent(targetModelCode)}/flowchart/copy-from`,
    payload
  );
  return res.data;
}

// -------------------- Versioned Brand Brochures (HT & MAX) --------------------
export async function getProductBrochures(
  modelCode: string,
  brand?: BrochureBrand
): Promise<ProductBrochureRecord[]> {
  const res = await apiClient.get<ProductBrochureRecord[]>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/brochures`,
    { params: brand ? { brand } : undefined }
  );
  return res.data;
}

export async function uploadProductBrochure(
  modelCode: string,
  brand: BrochureBrand,
  file: File,
  changeNotes = ""
): Promise<ProductBrochureRecord> {
  const form = new FormData();
  form.append("brand", brand);
  form.append("changeNotes", changeNotes);
  form.append("file", file);
  const res = await apiClient.post<ProductBrochureRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/brochures`,
    form,
    { timeout: 300_000 }
  );
  return res.data;
}

export async function restoreProductBrochure(
  modelCode: string,
  brochureId: number
): Promise<ProductBrochureRecord> {
  const res = await apiClient.patch<ProductBrochureRecord>(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/brochures/${brochureId}/restore`
  );
  return res.data;
}

export async function deleteProductBrochure(
  modelCode: string,
  brochureId: number
): Promise<void> {
  await apiClient.delete(
    `/v1/specs/products/${encodeURIComponent(modelCode)}/brochures/${brochureId}`
  );
}
