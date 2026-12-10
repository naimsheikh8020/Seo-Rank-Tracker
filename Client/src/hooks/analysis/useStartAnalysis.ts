import { useMutation, useQueryClient } from "@tanstack/react-query";
import { startAnalysisApi } from "../../api/analysis.api";
import toast from "react-hot-toast";
import type { AxiosError } from "axios"; // 👈 Import AxiosError

export const analysisKeys = {
  all: ["analysis"] as const,
  lists: () => [...analysisKeys.all, "list"] as const,
  detail: (id: string) => [...analysisKeys.all, "detail", id] as const,
};

// Define what the error response looks like from your backend
interface ErrorResponse {
  message?: string;
}

export const useStartAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startAnalysisApi,

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: analysisKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["auth"] });
    },
    
    // 👇 Replace `any` with AxiosError
    onError: (error: AxiosError<ErrorResponse>) => {
      // Catch the 403 Limit Error
      if (error?.response?.status === 403) {
        toast.error(
          error.response.data?.message || "You have reached your scan limit."
        );
      } else {
        toast.error("Failed to start analysis. Please try again.");
      }
    },
  });
};