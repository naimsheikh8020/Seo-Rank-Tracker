export type RankDetailTab = "overview" | "competitors" | "history";

interface RankDetailTabsProps {
    activeTab: RankDetailTab;
    competitorCount: number;
    onTabChange: (tab: RankDetailTab) => void;
}

export default function RankDetailTabs({
    activeTab,
    competitorCount,
    onTabChange,
}: RankDetailTabsProps) {
    const tabs: { id: RankDetailTab; label: string }[] = [
        { id: "overview", label: "Overview" },
        { id: "competitors", label: `Competitors (${competitorCount})` },
        { id: "history", label: "History" },
    ];

    return (
        <div
            className="flex gap-1 mb-6 overflow-x-auto pb-1"
            style={{ animationDelay: "200ms" }}
        >
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                        activeTab === tab.id
                            ? "bg-primary text-primary-foreground"
                            : "glass text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                    style={
                        activeTab === tab.id
                            ? { color: "var(--background)" }
                            : {}
                    }
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}
