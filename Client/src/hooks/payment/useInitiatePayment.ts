import { useMutation } from "@tanstack/react-query";
import { initiatePaymentApi, type InitiatePaymentResponse } from "../../api/payment.api";

interface InitiatePaymentVariables {
  plan: string;
  idempotencyKey: string;
}

export const useInitiatePayment = () => {
  return useMutation<InitiatePaymentResponse, Error, InitiatePaymentVariables>({
    mutationFn: ({ plan, idempotencyKey }) =>
      initiatePaymentApi(plan, idempotencyKey),

    onSuccess: (data) => {
      // Redirect the browser to SSLCommerz
      if (data?.data?.GatewayPageURL) {
        window.location.href = data.data.GatewayPageURL;
      }
    },
  });
};