import { useQuery } from "@tanstack/react-query";
import { getPaymentHistoryApi } from "../../api/payment.api";

export const usePaymentStatus = (tranId: string | null) => {
  return useQuery({
    queryKey: ["payment-status", tranId],
    queryFn: async () => {
      const res = await getPaymentHistoryApi();
      return res.data.find((p) => p.tran_id === tranId) ?? null;
    },
    enabled: Boolean(tranId),
    refetchInterval: (query) => {
      const payment = query.state.data;
      if (!payment) return 3000;
      // Stop polling if resolved
      if (["valid", "failed", "cancelled", "expired"].includes(payment.status)) {
        return false;
      }
      return 3000;
    },
  });
};