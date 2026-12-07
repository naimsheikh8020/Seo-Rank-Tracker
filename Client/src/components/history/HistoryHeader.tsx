import { Link } from "react-router-dom";

// Displays the history page title and new analysis link.
export default function HistoryHeader() {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
                <h1 className="text-2xl sm:text-3xl font-medium text-foreground">
                    Analysis <span className="gradient-text">History</span>
                </h1>
                <p className="text-muted-foreground text-sm mt-1">
                    View and manage all your past SEO analyses.
                </p>
            </div>
            <Link
                to="/analyze"
                className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity self-start"
                style={{ color: "var(--background)" }}
            >
                New Analysis
            </Link>
        </div>
    );
}
