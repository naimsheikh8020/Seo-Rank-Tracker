import api from "../lib/axios";

export interface InitiatePaymentResponse {
  success: boolean;
  data: {
    GatewayPageURL: string;
    tran_id: string;
  };
}

export interface PaymentRecord {
  _id: string;
  tran_id: string;
  amount: number;
  currency: string;
  plan: string;
  status: "pending" | "processing" | "valid" | "failed" | "cancelled" | "expired" | "refunded" | "review";
  initializationStatus: "pending" | "success" | "initializing" | "failed" | "succeeded";
  failureReason: string | null;
  subscriptionExpiresAt: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PaymentHistoryResponse {
  success: boolean;
  data: PaymentRecord[];
}

export const initiatePaymentApi = async (
  plan: string,
  idempotencyKey: string
): Promise<InitiatePaymentResponse> => {
  const { data } = await api.post<InitiatePaymentResponse>(
    "/payment/initiate",
    { plan },
    {
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    }
  );
  return data;
};

export const getPaymentHistoryApi = async (): Promise<PaymentHistoryResponse> => {
  const { data } = await api.get<PaymentHistoryResponse>("/payment/history");
  return data;
};