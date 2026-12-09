import { useEffect } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, XCircle, Clock, AlertCircle } from "lucide-react";
import { usePaymentStatus } from "../hooks/payment/usePaymentStatus";
import { paymentKeys } from "../hooks/payment/usePaymentHistory";


type Result = "success" | "fail" | "cancel" | "pending";

export default function PaymentResult() {
  const [params] = useSearchParams();
  const location = useLocation();
  const queryClient = useQueryClient();

  const tranId = params.get("tran_id");
  const reason = params.get("reason");

  // Determine result from the URL
  const result: Result = location.pathname.includes("/success")
    ? "success"
    : location.pathname.includes("/cancel")
    ? "cancel"
    : location.pathname.includes("/pending")
    ? "pending"
    : "fail";

  // For pending, poll the status
  const { data: pendingPayment } = usePaymentStatus(
    result === "pending" ? tranId : null
  );

  // Invalidate history + user on any terminal state
  useEffect(() => {
    if (result === "success") {
      queryClient.invalidateQueries({ queryKey: paymentKeys.history() });
      queryClient.invalidateQueries({ queryKey: ["auth"] });
    }
  }, [result, queryClient]);

  // If pending payment resolved, redirect
  useEffect(() => {
    if (result === "pending" && pendingPayment) {
      if (pendingPayment.status === "valid") {
        window.location.replace(`/payment/success?tran_id=${tranId}`);
      } else if (["failed", "cancelled", "expired"].includes(pendingPayment.status)) {
        window.location.replace(`/payment/fail?tran_id=${tranId}`);
      }
    }
  }, [result, pendingPayment, tranId]);

  const config = {
    success: {
      icon: <CheckCircle2 size={56} className="text-success" />,
      title: "Payment Successful",
      message: "Your account has been upgraded to Pro.",
    },
    fail: {
      icon: <XCircle size={56} className="text-danger" />,
      title: "Payment Failed",
      message: reason ? `Reason: ${reason}` : "Your payment could not be processed.",
    },
    cancel: {
      icon: <AlertCircle size={56} className="text-warning" />,
      title: "Payment Cancelled",
      message: "You cancelled the payment. No charge was made.",
    },
    pending: {
      icon: <Clock size={56} className="text-primary animate-pulse" />,
      title: "Processing Payment",
      message: "We're confirming your payment with the bank. This usually takes a few seconds.",
    },
  }[result];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center bg-card border border-border rounded-2xl p-8">
        <div className="flex justify-center mb-4">{config.icon}</div>
        <h1 className="text-2xl font-bold mb-2">{config.title}</h1>
        <p className="text-muted-foreground mb-6">{config.message}</p>

        {tranId && (
          <p className="text-xs text-muted-foreground mb-6">
            Transaction: <code className="font-mono">{tranId}</code>
          </p>
        )}

        <div className="flex gap-2 justify-center">
          <Link
            to="/dashboard"
            className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
            style={{ color: "var(--background)" }}
          >
            Go to Dashboard
          </Link>
          {result !== "success" && (
            <Link
              to="/pricing"
              className="bg-muted px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Try Again
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}