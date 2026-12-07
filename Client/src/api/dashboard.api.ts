
import api from "../lib/axios";
import type { DashboardResponse } from "../types/dashboard.types";

export const getDashboardApi = async () => {
  const response = await api.get<DashboardResponse>("/dashboard");

  return response.data;
};
