export type AnalysisStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export interface AnalysisIssue {
  severity: "critical" | "warning" | "info";
  category: string;
  message: string;
  recommendation: string;
  affectedPages?: string[];
}

export interface AnalysisKeyword {
  word: string;
  count: number;
  density: number;
}

export interface AnalysisPage {
  url: string;
  success: boolean;
  statusCode: number | null;
  errorMessage: string | null;
  title: string;
  description: string;
  loadTime: number | null;
  pageSize: number | null;
  wordCount: number | null;
}

export interface PriorityAction {
  action: string;
  estimatedScoreGain: number;
  affectedPages: string[];
}

export interface Analysis {
  _id: string;
  userId: string;
  url: string;

  overallScore: number;

  categories: {
    seo: number;
    performance: number;
    accessibility: number;
    bestPractices: number;
  };

  metaData: {
    title: string;
    description: string;
    canonical: string;
    robots: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    twitterCard: string;
    viewport: string;
    charset: string;
  };

  headings: {
    h1: number;
    h2: number;
    h3: number;
    h4: number;
    h5: number;
    h6: number;
    h1Texts: string[];
  };

  links: {
    internal: number;
    external: number;
    broken: number | null;
    total: number;
  };

  images: {
    total: number;
    missingAlt: number;
    withAlt: number;
  };

  keywords: AnalysisKeyword[];
  issues: AnalysisIssue[];
  priorityActions?: PriorityAction[];
  pages?: AnalysisPage[];

  loadTime: number;
  pageSize: number;
  wordCount: number;

  status: AnalysisStatus;
  errorMessage: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisItem {
  _id: string;
  url: string;
  overallScore: number;
  status: string;
  createdAt: string;
  categories: {
    seo: number;
    performance: number;
    accessibility: number;
    bestPractices: number;
  };
}

export interface AnalysisData {
  _id: string;
  url: string;
  overallScore: number;
  status: string;
  createdAt: string;
  loadTime: number;
  pageSize: number;
  wordCount: number;
  categories: {
    seo: number;
    performance: number;
    accessibility: number;
    bestPractices: number;
  };
  metaData: {
    title: string;
    description: string;
    canonical: string;
    robots: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    twitterCard: string;
    viewport: string;
    charset: string;
  };
  headings: {
    h1: number;
    h2: number;
    h3: number;
    h4: number;
    h5: number;
    h6: number;
    h1Texts: string[];
  };
  links: {
    internal: number;
    external: number;
    broken: number | null;
    total: number;
  };
  images: {
    total: number;
    missingAlt: number;
    withAlt: number;
  };
  keywords: {
    word: string;
    count: number;
    density: number;
  }[];
  issues: {
    severity: string;
    category: string;
    message: string;
    recommendation: string;
    affectedPages?: string[];
  }[];
  priorityActions?: PriorityAction[];
  pages?: AnalysisPage[];
}

export interface StartAnalysisResponse {
  success: boolean;
  message: string;
  analysisId: string;
  status: AnalysisStatus;
}

export interface AnalysisResponse {
  success: boolean;
  analysis: Analysis;
}

export interface AnalysesResponse {
  success: boolean;
  analyses: Analysis[];
}