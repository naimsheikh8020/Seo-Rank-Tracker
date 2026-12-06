
import axiosInstance from "../lib/axios";

import type {
  CreateTrackerInput,
  CreateTrackerResponse,
  DeleteTrackerResponse,
  GetTrackerResponse,
  GetTrackersResponse,
  RefreshTrackerResponse,
  ToggleTrackerResponse,
} from "../types/rank-tracker.types";

const BASE_URL = "/rank";

export const getRankTrackersApi = async (): Promise<GetTrackersResponse> => {
  const { data } = await axiosInstance.get<GetTrackersResponse>(BASE_URL);
  return data;
};

export const getRankTrackerByIdApi = async (
  id: string
): Promise<GetTrackerResponse> => {
  const { data } = await axiosInstance.get<GetTrackerResponse>(
    `${BASE_URL}/${id}`
  );

  return data;
};

export const createRankTrackerApi = async (
  payload: CreateTrackerInput
): Promise<CreateTrackerResponse> => {
  const { data } = await axiosInstance.post<CreateTrackerResponse>(
    BASE_URL,
    payload
  );

  return data;
};

export const refreshRankTrackerApi = async (
  id: string
): Promise<RefreshTrackerResponse> => {
  const { data } = await axiosInstance.post<RefreshTrackerResponse>(
    `${BASE_URL}/${id}/refresh`
  );

  return data;
};

export const toggleRankTrackerApi = async (
  id: string
): Promise<ToggleTrackerResponse> => {
  const { data } = await axiosInstance.patch<ToggleTrackerResponse>(
    `${BASE_URL}/${id}/toggle`
  );

  return data;
};

export const deleteRankTrackerApi = async (
  id: string
): Promise<DeleteTrackerResponse> => {
  const { data } = await axiosInstance.delete<DeleteTrackerResponse>(
    `${BASE_URL}/${id}`
  );

  return data;
};
