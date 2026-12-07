import {
    Minus,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";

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

export interface PositionBadgeFormat {
    text: string;
    className: string;
}

export interface ChangeIndicatorFormat {
    icon: ReactNode;
    text: string;
    className: string;
}

export function getPositionBadge(
    position: number | null,
): PositionBadgeFormat {
    if (position === null) {
        return {
            text: "Not Ranked",
            className: "text-muted-foreground bg-muted/50",
        };
    }

    if (position <= 3) {
        return {
            text: `#${position}`,
            className:
                "text-emerald-400 bg-emerald-500/15 border border-emerald-500/30",
        };
    }

    if (position <= 10) {
        return {
            text: `#${position}`,
            className: "text-primary bg-primary/15 border border-primary/30",
        };
    }

    if (position <= 20) {
        return {
            text: `#${position}`,
            className: "text-accent bg-accent/15 border border-accent/30",
        };
    }

    return {
        text: `#${position}`,
        className: "text-danger bg-danger/15 border border-danger/30",
    };
}

export function getChangeIndicator(
    change: number | null,
): ChangeIndicatorFormat {
    if (change === null) {
        return {
            icon: <Minus size={14} />,
            text: "—",
            className: "text-muted-foreground",
        };
    }

    if (change > 0) {
        return {
            icon: <TrendingUp size={14} />,
            text: `+${change}`,
            className: "text-emerald-500",
        };
    }

    if (change < 0) {
        return {
            icon: <TrendingDown size={14} />,
            text: `${change}`,
            className: "text-danger",
        };
    }

    return {
        icon: <Minus size={14} />,
        text: "0",
        className: "text-muted-foreground",
    };
}
