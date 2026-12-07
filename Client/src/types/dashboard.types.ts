
import type { AnalysisStatus } from "./analysis.types";

export interface DashboardActivity {
    _id: string;
    url: string;
    overallScore: number;
    status: AnalysisStatus;
    createdAt: string;
    categories: {
        seo: number;
        performance: number;
        accessibility: number;
        bestPractices: number;
    };
}

export interface Dashboard {
    totalScans: number;
    avgScore: number;
    scansLeftToday: number;
    recentActivity: DashboardActivity[];
}

export interface DashboardResponse {
    success: boolean;
    dashboard: Dashboard;
}
