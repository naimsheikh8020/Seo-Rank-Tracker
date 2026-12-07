
import api from "../lib/axios";

import type {
  StartAnalysisResponse,
  AnalysisResponse,
  // AnalysesResponse,
} from "../types/analysis.types";

// Start SEO analysis
export const startAnalysisApi = async (url: string) => {
  const response = await api.post<StartAnalysisResponse>(
    "/analysis",
    { url }
  );

  return response.data;
};

// Get analysis by ID
export const getAnalysisApi = async (id: string) => {
  const response = await api.get<AnalysisResponse>(
    `/analysis/${id}`
  );

  return response.data;
};

// Get all analyses
export const getAnalysesApi = async (page: number = 1) => {
    const { data } = await api.get("/analysis", {
        params: { page },
    });
    return data;
};

// Delete analysis by ID
export const deleteAnalysisApi = async (id: string) => {
  const response = await api.delete<{ success: boolean; message: string }>(
    `/analysis/${id}`
  );

  return response.data;
};
