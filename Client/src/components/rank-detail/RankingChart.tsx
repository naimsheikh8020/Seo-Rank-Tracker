import { useEffect, useRef } from "react";
import { Calendar, TrendingUp } from "lucide-react";
import type { RankHistory } from "../../types/rank-tracker.types";
import { getRankedHistory } from "../../utils/rank-tracker/rank-chart";

interface RankingChartProps {
    rankHistory: RankHistory[];
}

function drawChart(canvas: HTMLCanvasElement, rankHistory: RankHistory[]) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const history = getRankedHistory(rankHistory);

    if (history.length === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 30, right: 30, bottom: 50, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const positions = history.map((entry) => entry.position);
    const minPosition = Math.max(1, Math.min(...positions) - 2);
    const maxPosition = Math.max(...positions) + 2;

    const styles = getComputedStyle(document.documentElement);
    const borderColor =
        styles.getPropertyValue("--border").trim() ||
        "rgba(128,128,128,0.2)";
    const primaryColor =
        styles.getPropertyValue("--accent").trim() || "#3b82f6";
    const textColor =
        styles.getPropertyValue("--muted-foreground").trim() ||
        "rgba(128,128,128,0.5)";
    const backgroundColor =
        styles.getPropertyValue("--background").trim() || "#ffffff";

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;

    const gridLines = 5;

    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (chartHeight / gridLines) * i;

        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        const position = Math.round(
            minPosition + ((maxPosition - minPosition) / gridLines) * i,
        );

        ctx.fillStyle = textColor;
        ctx.font = "11px Outfit";
        ctx.textAlign = "right";
        ctx.fillText(`#${position}`, padding.left - 8, y + 4);
    }

    ctx.fillStyle = textColor;
    ctx.font = "10px Outfit";
    ctx.textAlign = "center";

    const maxLabels = Math.min(history.length, 7);
    const labelStep = Math.max(1, Math.floor(history.length / maxLabels));

    for (let i = 0; i < history.length; i += labelStep) {
        const x =
            padding.left +
            (chartWidth / Math.max(history.length - 1, 1)) * i;
        const date = new Date(history[i].date);

        ctx.fillText(
            `${date.getMonth() + 1}/${date.getDate()}`,
            x,
            height - padding.bottom + 20,
        );
    }

    const getPointY = (position: number) => {
        const normalized = (position - minPosition) / (maxPosition - minPosition);
        return padding.top + normalized * chartHeight;
    };
    const getPointX = (index: number) =>
        padding.left +
        (chartWidth / Math.max(history.length - 1, 1)) * index;

    ctx.beginPath();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    history.forEach((entry, index) => {
        const x = getPointX(index);
        const y = getPointY(entry.position);

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();

    const gradient = ctx.createLinearGradient(
        0,
        padding.top,
        0,
        height - padding.bottom,
    );
    gradient.addColorStop(0, "rgba(59, 130, 246, 0.15)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0)");

    ctx.beginPath();

    history.forEach((entry, index) => {
        const x = getPointX(index);
        const y = getPointY(entry.position);

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.lineTo(padding.left + chartWidth, height - padding.bottom);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    history.forEach((entry, index) => {
        const x = getPointX(index);
        const y = getPointY(entry.position);

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = primaryColor;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = backgroundColor;
        ctx.fill();
    });

    ctx.save();
    ctx.translate(12, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = textColor;
    ctx.font = "11px Outfit";
    ctx.textAlign = "center";
    ctx.fillText("Position", 0, 0);
    ctx.restore();
}

export default function RankingChart({ rankHistory }: RankingChartProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const hasRankedEntries = rankHistory.some(
        (entry) => entry.position !== null,
    );

    useEffect(() => {
        const canvas = canvasRef.current;
        if (canvas) drawChart(canvas, rankHistory);
    }, [rankHistory]);

    return (
        <div className="glass rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <TrendingUp size={20} className="text-primary" />
                Ranking History
            </h3>

            {hasRankedEntries ? (
                <div className="relative" style={{ height: "300px" }}>
                    <canvas
                        ref={canvasRef}
                        style={{ width: "100%", height: "100%" }}
                        className="rounded-xl"
                    />
                </div>
            ) : (
                <div className="text-center py-12 text-muted-foreground">
                    <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                        No ranking data yet. Check back after the daily tracking
                        runs.
                    </p>
                </div>
            )}

            <p className="text-xs text-muted-foreground mt-3 text-center">
                ↑ Lower position number = higher rank. Updated daily at 6:00 AM
                UTC.
            </p>
        </div>
    );
}
