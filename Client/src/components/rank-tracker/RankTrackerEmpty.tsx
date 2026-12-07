import { Target } from "lucide-react";

interface RankTrackerEmptyProps {
    onTrackKeyword: () => void;
}

export default function RankTrackerEmpty({
    onTrackKeyword,
}: RankTrackerEmptyProps) {
    return (
        <div className="glass rounded-2xl p-12 text-center">
            <Target
                size={48}
                className="mx-auto text-muted-foreground mb-4 opacity-50"
            />
            <h3 className="text-lg font-semibold text-foreground mb-2">
                No keywords tracked yet
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
                Add your first keyword and URL to start tracking your Google
                rankings.
            </p>
            <button
                onClick={onTrackKeyword}
                className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
                style={{ color: "var(--background)" }}
            >
                Track Your First Keyword
            </button>
        </div>
    );
}
