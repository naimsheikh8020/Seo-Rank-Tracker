interface ReportTab {
    id: string;
    label: string;
}

// Renders the report tab navigation.
export default function ReportTabs({
    tabs,
    activeTab,
    onChange,
    issueCount,
}: {
    tabs: ReportTab[];
    activeTab: string;
    onChange: (tabId: string) => void;
    issueCount: number;
}) {
    return (
        <div className="flex gap-1 mb-6 overflow-x-auto pb-1" style={{ animationDelay: "200ms" }}>
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => onChange(tab.id)}
                    className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                        activeTab === tab.id
                            ? "bg-primary text-primary-foreground"
                            : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                    style={activeTab === tab.id ? { color: "var(--background)" } : {}}
                >
                    {tab.label}
                    {tab.id === "issues" && issueCount > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-danger/20 text-danger">
                            {issueCount}
                        </span>
                    )}
                </button>
            ))}
        </div>
    );
}
