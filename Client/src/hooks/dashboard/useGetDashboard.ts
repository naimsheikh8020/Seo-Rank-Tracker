
import { useQuery } from "@tanstack/react-query";
import { getDashboardApi } from "../../api/dashboard.api";

export const dashboardKeys = {
  all: ["dashboard"] as const,
};

export const useGetDashboard = () => {
  return useQuery({
    queryKey: dashboardKeys.all,
    queryFn: getDashboardApi,
    staleTime: 30 * 1000,
  });
};
