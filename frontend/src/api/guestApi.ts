import { apiFetch } from './client';

export interface PublicOverviewResponse {
  platform: string;
  accessMode: string;
  publicFeatures: string[];
}

export interface PublicFarmSummary {
  farmId: string;
  name: string;
  farmerDisplayName: string;
  location: string[];
  acreage: number | null;
  approvedBatchCount: number;
  crops: string[];
  updatedAt: string;
}

export interface PublicFarmsResponse {
  farms: PublicFarmSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  filters: {
    locations: string[];
    crops: string[];
  };
}

export interface PublicBatchSummary {
  batchId: string;
  cropName: string;
  plantedAt: string | null;
  expectedHarvest: string | null;
  actualHarvest: string | null;
  quantity: number | null;
  quantityUnit: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  farm: {
    farmId: string;
    name: string;
    farmerDisplayName: string;
    location: string[];
    acreage?: number | null;
  };
}

export interface PublicBatchesResponse {
  batches: PublicBatchSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  filters: {
    crops: string[];
    locations: string[];
  };
}

export interface PublicFarmDetail {
  farmId: string;
  name: string;
  location: string[];
  batches: Array<{
    batchId: string;
    cropName: string;
    plantedAt: string | null;
    expectedHarvest: string | null;
    actualHarvest: string | null;
    quantity: number | null;
    quantityUnit: string | null;
    status: string;
    notes: string | null;
  }>;
}

export interface PublicSearchResponse {
  farms: Array<{
    farmId: string;
    name: string;
    farmerDisplayName: string;
    location: string[];
  }>;
  batches: Array<{
    batchId: string;
    cropName: string;
    status: string;
    farmId: string;
    farmName: string;
    location: string[];
  }>;
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && String(v).trim() !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const guestApi = {
  getOverview: () => apiFetch<PublicOverviewResponse>('/api/public/overview'),
  getFarms: (params: { q?: string; location?: string; crop?: string; page?: number; limit?: number } = {}) =>
    apiFetch<PublicFarmsResponse>(`/api/public/farms${buildQuery(params)}`),
  getFarmByPublicId: (farmPublicId: string) =>
    apiFetch<{ farm: PublicFarmDetail }>(`/api/public/farms/${encodeURIComponent(farmPublicId)}`),
  getBatches: (params: { q?: string; location?: string; crop?: string; status?: string; sort?: string; page?: number; limit?: number } = {}) =>
    apiFetch<PublicBatchesResponse>(`/api/public/batches${buildQuery(params)}`),
  getBatchById: (batchId: string) =>
    apiFetch<{ batch: PublicBatchSummary }>(`/api/public/batches/${encodeURIComponent(batchId)}`),
  search: (q: string) => apiFetch<PublicSearchResponse>(`/api/public/search${buildQuery({ q })}`),
};
