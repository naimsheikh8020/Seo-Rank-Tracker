import { useQuery } from "@tanstack/react-query";
import { getPaymentHistoryApi, type PaymentRecord } from "../../api/payment.api";

export const paymentKeys = {
  all: ["payments"] as const,
  history: () => [...paymentKeys.all, "history"] as const,
};

export const usePaymentHistory = () => {
  return useQuery<PaymentRecord[]>({
    queryKey: paymentKeys.history(),
    queryFn: async () => {
      const res = await getPaymentHistoryApi();
      return res.data;
    },
    staleTime: 30_000, // 30s
  });
};