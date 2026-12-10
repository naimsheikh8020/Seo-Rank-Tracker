import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, Loader2 } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import useAuthStore from "../../stores/auth.store";
import { useInitiatePayment } from "../../hooks/payment/useInitiatePayment";
import { generateIdempotencyKey } from "../../lib/idempotency";
import { useUsdToBdt } from "../../hooks/payment/useUsdToBdt";

type Currency = "BDT" | "USD";

interface PaymentErrorResponse {
    message?: string;
}

const USD_PRICE = 9;

export default function Pricing() {
    const user = useAuthStore((s) => s.user);
    const { mutate: initiatePayment, isPending } = useInitiatePayment();
    const { rate: usdToBdt, loading: rateLoading } = useUsdToBdt();

    const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey());
    const [currency, setCurrency] = useState<Currency>("USD");

    const isPro = user?.plan === "pro";

    // USD is the source of truth. BDT is derived.
    const bdtPrice =
        usdToBdt && !rateLoading
            ? Math.round(USD_PRICE * usdToBdt).toLocaleString()
            : null;

    const displayPrice =
        currency === "USD"
            ? `$${USD_PRICE}`
            : bdtPrice
            ? `৳${bdtPrice}`
            : "৳…";

    const conversionNote =
        currency === "USD" ? (
            <>≈ ৳{bdtPrice ?? "…"} BDT at current rate · Billed in USD</>
        ) : (
            <>≈ ${USD_PRICE} USD · Billed in USD</>
        );

    const handleUpgrade = () => {
        if (!user) {
            window.location.href = "/login";
            return;
        }
        initiatePayment(
            { plan: "pro", idempotencyKey },
            {
                onError: (error) => {
                    setIdempotencyKey(generateIdempotencyKey());
                    const message = axios.isAxiosError<PaymentErrorResponse>(error)
                        ? error.response?.data?.message
                        : undefined;
                    toast.error(message || "Unable to start payment. Please try again.");
                },
            }
        );
    };

    return (
        <section id="pricing" className="relative md:min-h-screen flex flex-col justify-center items-center max-lg:py-24">
            <div className="bg-dot-pattern absolute inset-0 -z-1 opacity-10"></div>
            <div className="max-w-5xl w-full mx-auto px-4">
                <div className="text-center mb-8">
                    <h2 className="text-3xl sm:text-4xl font-semibold mb-4 text-foreground">
                        Simple <span className="gradient-text">Pricing</span>
                    </h2>
                    <p className="text-muted-foreground">Start free. Upgrade when you need more.</p>
                </div>

                {/* Currency Toggle */}
                <div className="flex justify-center mb-10">
                    <div className="inline-flex items-center bg-muted border border-border rounded-full p-1">
                        <button
                            onClick={() => setCurrency("USD")}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                                currency === "USD"
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                            style={currency === "USD" ? { color: "var(--background)" } : {}}
                        >
                            $ USD
                        </button>
                        <button
                            onClick={() => setCurrency("BDT")}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                                currency === "BDT"
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                            style={currency === "BDT" ? { color: "var(--background)" } : {}}
                        >
                            ৳ BDT
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                    {/* Free */}
                    <div className="bg-card border border-border rounded-2xl p-8 flex flex-col">
                        <h3 className="text-xl font-semibold mb-1 text-foreground">Free</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-4xl font-bold text-foreground">
                                {currency === "USD" ? "$0" : "৳0"}
                            </span>
                            <span className="text-muted-foreground">/month</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["5 analyses per day", "Full SEO report", "Keyword analysis", "Issue detection", "Export results"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        {isPro ? (
                            <div className="block w-full py-3 rounded-xl bg-muted text-center text-sm text-muted-foreground">
                                Current plan
                            </div>
                        ) : (
                            <Link
                                to={user ? "/dashboard" : "/register"}
                                className="block w-full py-3 rounded-xl bg-primary/10 text-secondary-foreground text-center text-sm hover:opacity-90 transition-colors"
                            >
                                {user ? "Go to Dashboard" : "Get Started Free"}
                            </Link>
                        )}
                    </div>

                    {/* Pro */}
                    <div className="relative rounded-2xl p-8 flex flex-col bg-card border border-primary/30 overflow-hidden">
                        <div
                            className="absolute top-4 right-4 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium"
                            style={{ color: "var(--background)" }}
                        >
                            Popular
                        </div>
                        <h3 className="text-xl font-semibold mb-1 text-foreground">Pro</h3>
                        <div className="flex items-baseline gap-1 mb-2">
                            <span className="text-4xl font-bold text-primary">{displayPrice}</span>
                            <span className="text-muted-foreground">/month</span>
                        </div>
                        <p className="text-xs text-muted-foreground mb-6">{conversionNote}</p>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["Unlimited analyses", "Priority processing", "Competitor analysis", "Historical tracking", "API access", "Email reports"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>

                        {isPro ? (
                            <div className="w-full py-3 rounded-xl bg-success/10 text-success text-center text-sm font-medium">
                                ✓ Current Plan
                            </div>
                        ) : (
                            <button
                                onClick={handleUpgrade}
                                disabled={isPending}
                                className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-center text-sm hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                                style={{ color: "var(--background)" }}
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Redirecting to payment...
                                    </>
                                ) : (
                                    "Upgrade to Pro"
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}