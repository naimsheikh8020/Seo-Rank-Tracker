import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    SearchIcon,
    ArrowRightIcon,
    BarChart3Icon,
    GlobeIcon,
    TrendingUpIcon,
} from "lucide-react";
import toast from "react-hot-toast"; // 👈 Added for clean error messages

import AnalysesCard from "../components/AnalysesCard";
import { useGetDashboard } from "../hooks/dashboard/useGetDashboard";
import useAuthStore from "../stores/auth.store";
import { getScoreClass } from "../utils/score";

export default function Dashboard() {
    const { user } = useAuthStore();
    const userName = user?.name || "User";
    
    // Calculate quota fallback (in case dashboard data is still loading)
    const isPro = user?.plan === "pro";
    const limit = isPro ? 50 : 1;
    const used = user?.analysisCount || 0;
    
    const navigate = useNavigate();
    const [url, setUrl] = useState("");

    const { data, isLoading, isError, refetch } = useGetDashboard();

    const dashboard = data?.dashboard;
    const analyses = dashboard?.recentActivity ?? [];

    // 👇 Use the exact number from the backend. Fallback to the math if loading.
    const scansLeft = dashboard?.scansLeftToday ?? Math.max(0, limit - used);

    const handleAnalyze = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmedUrl = url.trim();
        
        if (trimmedUrl) {
            if (scansLeft === 0) {
                toast.error("You have reached your scan limit. Please upgrade to Pro.");
                return;
            }
            navigate(`/analyze?url=${encodeURIComponent(trimmedUrl)}`);
        }
    };

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

                {/* Header */}
                <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-medium text-foreground mb-1">
                            Welcome back, <span className="gradient-text">{userName}</span>
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Analyze websites and boost your SEO performance.
                        </p>
                    </div>
                    
                    {/* Show Upgrade button if free and out of scans */}
                    {!isPro && scansLeft === 0 && (
                        <Link 
                            to="/pricing" 
                            className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 self-start transition-opacity" 
                            style={{ color: "var(--background)" }}
                        >
                            Upgrade to Pro
                        </Link>
                    )}
                </div>

                {/* Quick Analyze */}
                <form onSubmit={handleAnalyze} className="mb-10" style={{ animationDelay: "100ms" }}>
                    <div className="border border-primary/20 rounded-full p-2 flex items-center gap-2 max-w-2xl">
                        <div className="flex items-center gap-3 flex-1 px-3">
                            <SearchIcon size={20} className="text-muted-foreground shrink-0" />
                            <input
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="Enter a URL to analyze..."
                                className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm py-3"
                                disabled={scansLeft === 0}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={scansLeft === 0}
                            className="bg-primary px-5 py-3 rounded-full text-primary-foreground text-sm hover:opacity-90 transition-opacity shrink-0 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ color: "var(--background)" }}
                        >
                            Analyze <ArrowRightIcon size={16} />
                        </button>
                    </div>
                </form>

                {/* Loading State */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : isError || !dashboard ? (
                    <div className="glass rounded-2xl p-8 text-center">
                        <p className="text-sm text-muted-foreground mb-4">Failed to load dashboard data.</p>
                        <button onClick={() => refetch()} className="bg-primary px-5 py-2 rounded-full text-sm" style={{ color: "var(--background)" }}>Try Again</button>
                    </div>
                ) : (
                    <>
                        {/* Stats */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
                            <div className="glass rounded-2xl p-5 flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><GlobeIcon size={22} /></div>
                                <div>
                                    <p className="text-2xl font-bold text-foreground">{dashboard.totalScans}</p>
                                    <p className="text-xs text-muted-foreground">Total Scans</p>
                                </div>
                            </div>

                            <div className="glass rounded-2xl p-5 flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><TrendingUpIcon size={22} /></div>
                                <div>
                                    <p className={`text-2xl font-bold ${getScoreClass(dashboard.avgScore)}`}>{dashboard.avgScore}</p>
                                    <p className="text-xs text-muted-foreground">Avg Score</p>
                                </div>
                            </div>

                            {/* Quota Card */}
                            <div className="glass rounded-2xl p-5 flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent"><BarChart3Icon size={22} /></div>
                                <div>
                                    <p className="text-2xl font-bold text-foreground">{scansLeft}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {isPro ? "Scans Left (Monthly)" : "Lifetime Scan Left"}
                                    </p>
                                </div>
                            </div>
                        </div>
                        
                        {/* Recent Analyses */}
                        <div style={{ animationDelay: "300ms" }}>
                            <div className="flex items-center justify-between mb-5">
                                <h2 className="text-lg font-semibold text-foreground">
                                    Recent Analyses
                                </h2>

                                {dashboard.totalScans > 0 && (
                                    <Link
                                        to="/history"
                                        className="text-sm text-primary hover:underline flex items-center gap-1"
                                    >
                                        View All <ArrowRightIcon size={14} />
                                    </Link>
                                )}
                            </div>

                            {analyses.length === 0 ? (
                                <div className="glass rounded-2xl p-12 text-center">
                                    <SearchIcon size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                                    <h3 className="text-lg font-semibold text-foreground mb-2">No analyses yet</h3>
                                    <p className="text-sm text-muted-foreground mb-6">
                                        Enter a URL above to run your first SEO analysis.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {analyses.map((analysis) => (
                                        <AnalysesCard key={analysis._id} analysis={analysis} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}