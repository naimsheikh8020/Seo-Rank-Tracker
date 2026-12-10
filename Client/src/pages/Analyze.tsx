
// import { useState, useEffect, useRef } from "react";
// import { useNavigate, useSearchParams } from "react-router-dom";
// import {
//   SearchIcon,
//   GlobeIcon,
//   FileSearchIcon,
//   BrainIcon,
//   CheckCircleIcon,
//   AlertCircle,
//   Loader2,
//   ArrowRightIcon,
// } from "lucide-react";

// import { useStartAnalysis } from "../hooks/analysis/useStartAnalysis";
// import { useGetAnalysis } from "../hooks/analysis/useGetAnalysis";

// const STEPS = [
//   {
//     icon: <GlobeIcon size={22} />,
//     label: "Connecting to browser",
//     desc: "Creating cloud browser session...",
//   },
//   {
//     icon: <FileSearchIcon size={22} />,
//     label: "Scanning website",
//     desc: "Extracting meta tags, links, images...",
//   },
//   {
//     icon: <BrainIcon size={22} />,
//     label: "AI Analysis",
//     desc: "Gemini is analyzing your SEO data...",
//   },
//   {
//     icon: <CheckCircleIcon size={22} />,
//     label: "Report Ready",
//     desc: "Your SEO report is complete!",
//   },
// ];

// export default function Analyze() {
//   const [url, setUrl] = useState("");
//   const [analysisId, setAnalysisId] = useState("");
//   const [submitError, setSubmitError] = useState("");

//   const [searchParams] = useSearchParams();
//   const navigate = useNavigate();

//   const autoStartedRef = useRef(false);

//   const prefillUrl = searchParams.get("url");

//   const startAnalysis = useStartAnalysis();

//   const {
//     data: analysisData,
//     isError: isPollingError,
//     error: pollingError,
//   } = useGetAnalysis(analysisId);

//   const analysis = analysisData?.analysis;

//   const analyzing =
//     startAnalysis.isPending ||
//     (!!analysisId &&
//       (!analysis ||
//         analysis.status === "pending" ||
//         analysis.status === "processing"));

//   // Start analysis
//   const handleAnalyze = (submitUrl?: string) => {
//     const targetUrl = (submitUrl ?? url).trim();

//     if (!targetUrl) {
//       setSubmitError("Please enter a website URL.");
//       return;
//     }

//     setSubmitError("");
//     setAnalysisId("");

//     startAnalysis.mutate(targetUrl, {
//       onSuccess: (response) => {
//         setAnalysisId(response.analysisId);
//       },
//     });
//   };

//   // Auto-start URL from query parameters.
//   // Ref prevents duplicate submissions in React Strict Mode.
//   useEffect(() => {
//     if (!prefillUrl || autoStartedRef.current) return;

//     autoStartedRef.current = true;
//     handleAnalyze(prefillUrl);
//   }, [prefillUrl]);

//   // Navigate when analysis completes.
//   useEffect(() => {
//     if (analysis?.status === "completed" && analysisId) {
//       navigate(`/report/${analysisId}`, { replace: true });
//     }
//   }, [analysis?.status, analysisId, navigate]);

//   // Derive errors instead of storing query errors in state.
//   const error =
//     submitError ||
//     (startAnalysis.isError
//       ? startAnalysis.error instanceof Error
//         ? startAnalysis.error.message
//         : "Failed to start website analysis."
//       : "") ||
//     (analysis?.status === "failed"
//       ? analysis.errorMessage || "Website analysis failed. Please try again."
//       : "") ||
//     (isPollingError
//       ? pollingError instanceof Error
//         ? pollingError.message
//         : "Unable to retrieve analysis status."
//       : "");

//   const currentStep =
//     analysis?.status === "completed"
//       ? 3
//       : analysis?.status === "processing"
//         ? 2
//         : 0;

//   const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
//     e.preventDefault();
//     handleAnalyze();
//   };

//   return (
//     <div className="min-h-screen pt-16 md:pt-24 bg-background">
//       <div className="max-w-3xl mx-auto px-4 py-12">
//         {!analyzing ? (
//           <div>
//             <div className="text-center mb-10 mt-24">
//               <h1 className="text-3xl sm:text-4xl font-medium text-foreground mb-3">
//                 Analyze <span className="gradient-text">Any Website</span>
//               </h1>

//               <p className="text-muted-foreground">
//                 Enter a URL to get a comprehensive AI-powered SEO audit report.
//               </p>
//             </div>

//             {error && (
//               <div className="mb-6 px-4 py-3 rounded-xl severity-critical text-sm flex items-center gap-2 max-w-xl mx-auto">
//                 <AlertCircle size={18} className="shrink-0" />
//                 {error}
//               </div>
//             )}

//             <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
//               <div className="border border-primary/20 rounded-full p-1.5 px-2 flex items-center gap-2">
//                 <div className="flex items-center gap-3 flex-1 px-3">
//                   <SearchIcon size={20} className="text-muted-foreground shrink-0" />

//                   <input
//                     type="url"
//                     value={url}
//                     onChange={(e) => setUrl(e.target.value)}
//                     placeholder="Enter website URL (e.g., https://example.com)"
//                     className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-base py-3"
//                     id="analyze-url-input"
//                     autoFocus
//                     required
//                   />
//                 </div>

//                 <button
//                   type="submit"
//                   disabled={startAnalysis.isPending}
//                   className="bg-primary px-6 py-3 rounded-full flex items-center gap-2 text-primary-foreground text-sm hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50"
//                   id="analyze-submit-btn"
//                   style={{ color: "var(--background)" }}
//                 >
//                   {startAnalysis.isPending ? "Starting..." : "Analyze"}
//                   <ArrowRightIcon className="text-background size-4 shrink-0" />
//                 </button>
//               </div>
//             </form>

//             <div className="mt-6 text-center text-sm text-muted-foreground">
//               Examples:{" "}
//               {["github.com", "stripe.com", "vercel.com"].map((ex, i) => (
//                 <span key={ex}>
//                   <button
//                     type="button"
//                     onClick={() => setUrl(`https://${ex}`)}
//                     className="text-primary hover:underline"
//                   >
//                     {ex}
//                   </button>
//                   {i < 2 ? ", " : ""}
//                 </span>
//               ))}
//             </div>
//           </div>
//         ) : (
//           <div>
//             <div className="text-center mb-12">
//               <h2 className="text-2xl font-medium text-foreground">
//                 Analyzing Your Website
//               </h2>

//               <div className="flex justify-center items-center gap-2 mt-2">
//                 <Loader2 size={16} className="text-primary/60 mt-0.5 animate-spin" />
//                 <p className="text-muted-foreground sm:text-lg">{url || prefillUrl}</p>
//               </div>
//             </div>

//             <div className="max-w-md mx-auto space-y-4">
//               {STEPS.map((step, i) => {
//                 const isComplete = i < currentStep;
//                 const isCurrent = i === currentStep;
//                 const isPending = i > currentStep;

//                 return (
//                   <div
//                     key={step.label}
//                     className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
//                       isCurrent
//                         ? "glass-strong border-primary/30"
//                         : isComplete
//                           ? "glass opacity-60"
//                           : "glass opacity-30"
//                     }`}
//                   >
//                     <div
//                       className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
//                         isComplete
//                           ? "bg-success/15 text-success"
//                           : isCurrent
//                             ? "bg-primary text-primary-foreground"
//                             : "bg-muted text-muted-foreground"
//                       }`}
//                       style={isCurrent ? { color: "var(--background)" } : {}}
//                     >
//                       {isComplete ? <CheckCircleIcon size={20} /> : step.icon}
//                     </div>

//                     <div className="flex-1">
//                       <p
//                         className={`text-sm font-medium ${
//                           isPending ? "text-muted-foreground" : "text-foreground"
//                         }`}
//                       >
//                         {step.label}
//                       </p>

//                       <p className="text-xs text-muted-foreground">
//                         {step.desc}
//                       </p>
//                     </div>

//                     {isCurrent && (
//                       <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
//                     )}
//                   </div>
//                 );
//               })}
//             </div>

//             <p className="text-center text-xs text-muted-foreground mt-8">
//               This may take 2-5 minute depending on the website.
//             </p>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }


import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  SearchIcon,
  GlobeIcon,
  FileSearchIcon,
  BrainIcon,
  CheckCircleIcon,
  AlertCircle,
  Loader2,
  ArrowRightIcon,
} from "lucide-react";

import { useStartAnalysis } from "../hooks/analysis/useStartAnalysis";
import { useGetAnalysis } from "../hooks/analysis/useGetAnalysis";
import { useGetDashboard } from "../hooks/dashboard/useGetDashboard";

const STEPS = [
  {
    icon: <GlobeIcon size={22} />,
    label: "Connecting to browser",
    desc: "Creating cloud browser session...",
  },
  {
    icon: <FileSearchIcon size={22} />,
    label: "Scanning website",
    desc: "Extracting meta tags, links, images...",
  },
  {
    icon: <BrainIcon size={22} />,
    label: "AI Analysis",
    desc: "Gemini is analyzing your SEO data...",
  },
  {
    icon: <CheckCircleIcon size={22} />,
    label: "Report Ready",
    desc: "Your SEO report is complete!",
  },
];

export default function Analyze() {
  const [url, setUrl] = useState("");
  const [analysisId, setAnalysisId] = useState("");
  const [submitError, setSubmitError] = useState("");

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Prevent duplicate automatic submissions in React Strict Mode.
  const autoStartedRef = useRef<string | null>(null);

  const prefillUrl = searchParams.get("url");

  const startAnalysis = useStartAnalysis();

  // Fetch dashboard and scan quota.
  const {
    data: dashboardData,
    isLoading: isDashboardLoading,
    isError: isDashboardError,
  } = useGetDashboard();

  const dashboard = dashboardData?.dashboard;
  const scansLeft = dashboard?.scansLeftToday ?? 0;

  const quotaReached = scansLeft <= 0;

  const isAnalyzeDisabled =
    isDashboardLoading ||
    isDashboardError ||
    !dashboard ||
    quotaReached ||
    startAnalysis.isPending;

  // Fetch analysis status.
  const {
    data: analysisData,
    isError: isPollingError,
    error: pollingError,
  } = useGetAnalysis(analysisId);

  const analysis = analysisData?.analysis;

  const analyzing =
    startAnalysis.isPending ||
    (!!analysisId &&
      (!analysis ||
        analysis.status === "pending" ||
        analysis.status === "processing"));

  // Manual analysis submission.
  const handleAnalyze = (submitUrl?: string) => {
    const targetUrl = (submitUrl ?? url).trim();

    if (isDashboardLoading) {
      setSubmitError("Checking your scan availability. Please wait.");
      return;
    }

    if (isDashboardError || !dashboard) {
      setSubmitError(
        "Unable to verify your scan limit. Please try again."
      );
      return;
    }

    if (quotaReached) {
      setSubmitError(
        "You have reached your scan limit. Please upgrade your plan."
      );
      return;
    }

    if (!targetUrl) {
      setSubmitError("Please enter a website URL.");
      return;
    }

    setSubmitError("");
    setUrl(targetUrl);
    setAnalysisId("");

    startAnalysis.mutate(targetUrl, {
      onSuccess: (response) => {
        setAnalysisId(response.analysisId);
      },
    });
  };

  // Automatically start analysis from URL query parameters.
  // Do not call handleAnalyze here because it synchronously calls setState.
  useEffect(() => {
    if (!prefillUrl || isDashboardLoading) {
      return;
    }

    // Allow retry if dashboard fetching fails.
    if (isDashboardError || !dashboard) {
      return;
    }

    // Already attempted this URL.
    if (autoStartedRef.current === prefillUrl) {
      return;
    }

    // Remember the URL before starting the mutation.
    autoStartedRef.current = prefillUrl;

    // Do not start analysis if quota is exhausted.
    if (scansLeft <= 0) {
      return;
    }

    startAnalysis.mutate(prefillUrl.trim(), {
      onSuccess: (response) => {
        setAnalysisId(response.analysisId);
      },
    });
  }, [
    prefillUrl,
    isDashboardLoading,
    isDashboardError,
    dashboard,
    scansLeft,
    startAnalysis.mutate,
  ]);

  // Navigate when analysis completes.
  useEffect(() => {
    if (analysis?.status === "completed" && analysisId) {
      navigate(`/report/${analysisId}`, { replace: true });
    }
  }, [analysis?.status, analysisId, navigate]);

  // Derive error messages.
  const error =
    submitError ||
    (isDashboardError
      ? "Unable to verify your scan limit. Please try again."
      : "") ||
    (quotaReached && prefillUrl
      ? "You have reached your scan limit. Please upgrade your plan."
      : "") ||
    (startAnalysis.isError
      ? startAnalysis.error instanceof Error
        ? startAnalysis.error.message
        : "Failed to start website analysis."
      : "") ||
    (analysis?.status === "failed"
      ? analysis.errorMessage ||
        "Website analysis failed. Please try again."
      : "") ||
    (isPollingError
      ? pollingError instanceof Error
        ? pollingError.message
        : "Unable to retrieve analysis status."
      : "");

  const currentStep =
    analysis?.status === "completed"
      ? 3
      : analysis?.status === "processing"
        ? 2
        : 0;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleAnalyze();
  };

  return (
    <div className="min-h-screen pt-16 md:pt-24 bg-background">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {!analyzing ? (
          <div>
            {/* Header */}
            <div className="text-center mb-10 mt-24">
              <h1 className="text-3xl sm:text-4xl font-medium text-foreground mb-3">
                Analyze <span className="gradient-text">Any Website</span>
              </h1>

              <p className="text-muted-foreground">
                Enter a URL to get a comprehensive AI-powered SEO audit report.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 px-4 py-3 rounded-xl severity-critical text-sm flex items-center gap-2 max-w-xl mx-auto">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            {/* Analyze Form */}
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
              <div className="border border-primary/20 rounded-full p-1.5 px-2 flex items-center gap-2">
                <div className="flex items-center gap-3 flex-1 px-3">
                  <SearchIcon
                    size={20}
                    className="text-muted-foreground shrink-0"
                  />

                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Enter website URL (e.g., https://example.com)"
                    className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-base py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                    id="analyze-url-input"
                    autoFocus
                    required
                    disabled={isAnalyzeDisabled}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAnalyzeDisabled}
                  className="bg-primary px-6 py-3 rounded-full flex items-center gap-2 text-primary-foreground text-sm hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  id="analyze-submit-btn"
                  style={{ color: "var(--background)" }}
                >
                  {isDashboardLoading
                    ? "Checking..."
                    : quotaReached
                      ? "Limit Reached"
                      : startAnalysis.isPending
                        ? "Starting..."
                        : "Analyze"}

                  <ArrowRightIcon className="text-background size-4 shrink-0" />
                </button>
              </div>
            </form>

            {/* Quota Exhausted */}
            {quotaReached &&
              !isDashboardLoading &&
              !isDashboardError &&
              dashboard && (
                <div className="mt-5 text-center">
                  <p className="text-sm text-muted-foreground mb-3">
                    You have used all your available scans.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate("/pricing")}
                    className="bg-primary px-5 py-2.5 rounded-full text-sm font-semibold"
                    style={{ color: "var(--background)" }}
                  >
                    Upgrade to Pro
                  </button>
                </div>
              )}

            {/* Dashboard Error */}
            {isDashboardError && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => navigate(0)}
                  className="text-sm text-primary hover:underline"
                >
                  Reload and try again
                </button>
              </div>
            )}

            {/* Remaining Scans */}
            {!isDashboardLoading &&
              !isDashboardError &&
              dashboard &&
              !quotaReached && (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  {scansLeft} {scansLeft === 1 ? "scan" : "scans"} remaining.
                </p>
              )}

            {/* Example URLs */}
            <div className="mt-6 text-center text-sm text-muted-foreground">
              Examples:{" "}
              {["github.com", "stripe.com", "vercel.com"].map((ex, i) => (
                <span key={ex}>
                  <button
                    type="button"
                    disabled={isAnalyzeDisabled}
                    onClick={() => setUrl(`https://${ex}`)}
                    className="text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {ex}
                  </button>
                  {i < 2 ? ", " : ""}
                </span>
              ))}
            </div>
          </div>
        ) : (
          /* Analysis Progress */
          <div>
            <div className="text-center mb-12">
              <h2 className="text-2xl font-medium text-foreground">
                Analyzing Your Website
              </h2>

              <div className="flex justify-center items-center gap-2 mt-2">
                <Loader2
                  size={16}
                  className="text-primary/60 mt-0.5 animate-spin"
                />

                <p className="text-muted-foreground sm:text-lg">
                  {url || prefillUrl}
                </p>
              </div>
            </div>

            <div className="max-w-md mx-auto space-y-4">
              {STEPS.map((step, i) => {
                const isComplete = i < currentStep;
                const isCurrent = i === currentStep;
                const isPending = i > currentStep;

                return (
                  <div
                    key={step.label}
                    className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                      isCurrent
                        ? "glass-strong border-primary/30"
                        : isComplete
                          ? "glass opacity-60"
                          : "glass opacity-30"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isComplete
                          ? "bg-success/15 text-success"
                          : isCurrent
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                      style={isCurrent ? { color: "var(--background)" } : {}}
                    >
                      {isComplete ? (
                        <CheckCircleIcon size={20} />
                      ) : (
                        step.icon
                      )}
                    </div>

                    <div className="flex-1">
                      <p
                        className={`text-sm font-medium ${
                          isPending
                            ? "text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {step.label}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>

                    {isCurrent && (
                      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-center text-xs text-muted-foreground mt-8">
              This may take 2-5 minutes depending on the website.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
