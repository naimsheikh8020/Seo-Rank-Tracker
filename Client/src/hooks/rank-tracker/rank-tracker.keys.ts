export const rankTrackerKeys = {
    all: ["rank-trackers"] as const,
    lists: () => [...rankTrackerKeys.all, "list"] as const,
    details: () => [...rankTrackerKeys.all, "detail"] as const,
    detail: (id: string) =>
        [...rankTrackerKeys.details(), id] as const,
};