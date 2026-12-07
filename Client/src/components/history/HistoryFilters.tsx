import { ArrowUpDown, Filter, Search } from "lucide-react";

// Renders the history search, status, and sort controls.
export default function HistoryFilters({
    searchQuery,
    onSearchChange,
    statusFilter,
    onStatusChange,
    sortBy,
    onSortChange,
}: {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusChange: (value: string) => void;
    sortBy: string;
    onSortChange: (value: string) => void;
}) {
    return (
        <div className="mb-6 flex flex-col md:flex-row gap-3" style={{ animationDelay: "100ms" }}>
            <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 flex-1">
                <Search size={18} className="text-muted-foreground" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search by URL..."
                    className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none flex-1"
                    id="history-search-input"
                />
            </div>

            <div className="flex gap-3">
                <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                    <Filter size={16} className="text-muted-foreground" />
                    <select
                        value={statusFilter}
                        onChange={(e) => onStatusChange(e.target.value)}
                        className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                    >
                        <option value="all" className="bg-background">All Status</option>
                        <option value="completed" className="bg-background">Completed</option>
                        <option value="processing" className="bg-background">Processing</option>
                        <option value="failed" className="bg-background">Failed</option>
                    </select>
                </div>
                <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                    <ArrowUpDown size={16} className="text-muted-foreground" />
                    <select
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value)}
                        className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                    >
                        <option value="newest" className="bg-background">Newest First</option>
                        <option value="oldest" className="bg-background">Oldest First</option>
                        <option value="score_high" className="bg-background">Highest Score</option>
                        <option value="score_low" className="bg-background">Lowest Score</option>
                    </select>
                </div>
            </div>
        </div>
    );
}
