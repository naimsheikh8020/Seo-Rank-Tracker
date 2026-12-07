import { ArrowUpDown, Filter, Search } from "lucide-react";
import type {
    RankTrackerSortBy,
    RankTrackerStatusFilter,
} from "../../utils/rank-tracker/rank-tracker-filters";

interface RankTrackerFiltersProps {
    searchQuery: string;
    statusFilter: RankTrackerStatusFilter;
    sortBy: RankTrackerSortBy;
    onSearchQueryChange: (value: string) => void;
    onStatusFilterChange: (value: RankTrackerStatusFilter) => void;
    onSortByChange: (value: RankTrackerSortBy) => void;
}

export default function RankTrackerFilters({
    searchQuery,
    statusFilter,
    sortBy,
    onSearchQueryChange,
    onStatusFilterChange,
    onSortByChange,
}: RankTrackerFiltersProps) {
    return (
        <div
            className="mb-6 flex flex-col md:flex-row gap-3"
            style={{ animationDelay: "100ms" }}
        >
            <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 flex-1">
                <Search size={18} className="text-muted-foreground" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) =>
                        onSearchQueryChange(event.target.value)
                    }
                    placeholder="Search keywords or domains..."
                    className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none flex-1"
                    id="rank-search-input"
                />
            </div>

            <div className="flex gap-3">
                <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                    <Filter size={16} className="text-muted-foreground" />
                    <select
                        value={statusFilter}
                        onChange={(event) => {
                            const value = event.target.value;
                            if (
                                value === "all" ||
                                value === "active" ||
                                value === "paused"
                            ) {
                                onStatusFilterChange(value);
                            }
                        }}
                        className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                    >
                        <option value="all" className="bg-background">
                            All Status
                        </option>
                        <option value="active" className="bg-background">
                            Active
                        </option>
                        <option value="paused" className="bg-background">
                            Paused
                        </option>
                    </select>
                </div>

                <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                    <ArrowUpDown
                        size={16}
                        className="text-muted-foreground"
                    />
                    <select
                        value={sortBy}
                        onChange={(event) => {
                            const value = event.target.value;
                            if (
                                value === "newest" ||
                                value === "rank_asc" ||
                                value === "rank_desc" ||
                                value === "change"
                            ) {
                                onSortByChange(value);
                            }
                        }}
                        className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                    >
                        <option value="newest" className="bg-background">
                            Newest First
                        </option>
                        <option value="rank_asc" className="bg-background">
                            Highest Ranked
                        </option>
                        <option value="rank_desc" className="bg-background">
                            Lowest Ranked
                        </option>
                        <option value="change" className="bg-background">
                            Biggest Gain
                        </option>
                    </select>
                </div>
            </div>
        </div>
    );
}
