import { Plus } from "lucide-react";

interface RankTrackerHeaderProps {
    onTrackKeyword: () => void;
}

export default function RankTrackerHeader({
    onTrackKeyword,
}: RankTrackerHeaderProps) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
                <h1 className="text-2xl sm:text-3xl font-medium text-foreground">
                    <span className="gradient-text">Rank Tracker</span>
                </h1>
                <p className="text-muted-foreground text-sm mt-1">
                    Track your keyword rankings on Google — updated daily.
                </p>
            </div>

            <button
                onClick={onTrackKeyword}
                className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity flex items-center gap-2 self-start"
                id="add-keyword-btn"
                style={{ color: "var(--background)" }}
            >
                <Plus size={18} />
                Track Keyword
            </button>
        </div>
    );
}
