export type PositionChangeDirection = "up" | "down" | "neutral";

export interface PositionChangeFormat {
    direction: PositionChangeDirection;
    text: string;
    className: string;
}

export function getPositionColorClass(position: number | null): string {
    if (position === null) return "text-muted-foreground";
    if (position <= 3) return "text-emerald-500";
    if (position <= 10) return "text-primary";
    if (position <= 20) return "text-accent";
    return "text-danger";
}

export function formatPositionChange(
    change: number | null,
): PositionChangeFormat {
    if (change === null || change === 0) {
        return {
            direction: "neutral",
            text: "—",
            className: "text-muted-foreground",
        };
    }

    if (change > 0) {
        return {
            direction: "up",
            text: `+${change}`,
            className: "text-emerald-500",
        };
    }

    return {
        direction: "down",
        text: `${change}`,
        className: "text-danger",
    };
}
