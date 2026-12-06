
export interface RankHistory {
  date: string;
  position: number | null;
  page: number | null;
  title: string;
  snippet: string;
}

export interface Competitor {
  position: number;
  url: string;
  domain: string;
  title: string;
  snippet: string;
}

export type TrackingStatus =
  | "pending"
  | "checking"
  | "completed"
  | "failed";

export interface RankTracker {
  _id: string;
  userId: string;
  keyword: string;
  url: string;
  domain: string;
  currentPosition: number | null;
  currentPage: number | null;
  bestPosition: number | null;
  positionChange: number | null;
  active: boolean;
  lastChecked: string | null;
  status: TrackingStatus;
  rankHistory: RankHistory[];
  competitors: Competitor[];
  createdAt: string;
  updatedAt: string;
  __v?: number;
}

export interface CreateTrackerInput {
  keyword: string;
  url: string;
}

export interface GetTrackersResponse {
  success: boolean;
  keywords: RankTracker[];
}

export interface GetTrackerResponse {
  success: boolean;
  tracking: RankTracker;
}

export interface CreateTrackerResponse {
  success: boolean;
  message: string;
  data: RankTracker;
  rankingCheck?: {
    status: "checking";
  };
}

export interface DeleteTrackerResponse {
  success: boolean;
  message: string;
}

export interface ToggleTrackerResponse {
  success: boolean;
  message?: string;
  tracking?: RankTracker;
  data?: RankTracker;
}

export interface RefreshTrackerResponse {
  success: boolean;
  message?: string;
  tracking?: RankTracker;
  data?: RankTracker;
  rankingCheck?: {
    success: boolean;
  };
}
