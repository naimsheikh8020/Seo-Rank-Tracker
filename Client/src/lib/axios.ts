
import axios, {
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from "axios";

import useAuthStore from "../stores/auth.store";
import queryClient from "./query-client";

const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
if (!configuredApiUrl) {
  throw new Error("VITE_API_URL must be configured.");
}

const API_URL = configuredApiUrl.endsWith("/api")
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate instance: avoids the main response interceptor.
const authApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let csrfToken: string | null = null;
let csrfPromise: Promise<string> | null = null;
let refreshPromise: Promise<void> | null = null;

const unsafeMethods = ["post", "put", "patch", "delete"];

const excludedRefreshPaths = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/csrf-token",
];

const getCsrfToken = async (): Promise<string> => {
  if (csrfToken) return csrfToken;

  if (!csrfPromise) {
    csrfPromise = authApi
      .get("/auth/csrf-token", {
        params: { _: Date.now() },
      })
      .then((response) => {
        csrfToken = response.data.csrfToken;

        if (!csrfToken) {
          throw new Error("CSRF token was not returned by the server");
        }

        return csrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
};

const isInvalidCsrfError = (error: unknown): boolean =>
  axios.isAxiosError<{ message?: string }>(error) &&
  error.response?.status === 403 &&
  error.response.data?.message === "invalid csrf token";

const postRefreshWithCsrf = async (): Promise<void> => {
  const postRefresh = async () => {
    const token = await getCsrfToken();

    await authApi.post(
      "/auth/refresh",
      {},
      {
        headers: {
          "X-CSRF-Token": token,
        },
      }
    );
  };

  try {
    await postRefresh();
  } catch (error) {
    if (!isInvalidCsrfError(error)) throw error;

    csrfToken = null;
    await postRefresh();
  }
};

const refreshAccessToken = async (): Promise<void> => {
  if (!refreshPromise) {
    refreshPromise = postRefreshWithCsrf().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

// Attach CSRF token to every unsafe request.
api.interceptors.request.use(async (config) => {
  if (unsafeMethods.includes(config.method?.toLowerCase() ?? "")) {
    const token = await getCsrfToken();

    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set("X-CSRF-Token", token);
  }

  return config;
});

// Refresh access token after an expired-token response.
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & {
          _retry?: boolean;
          _csrfRetry?: boolean;
        })
      | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    if (isInvalidCsrfError(error) && !originalRequest._csrfRetry) {
      originalRequest._csrfRetry = true;
      csrfToken = null;

      try {
        const token = await getCsrfToken();
        originalRequest.headers = AxiosHeaders.from(originalRequest.headers);
        originalRequest.headers.set("X-CSRF-Token", token);
        return api(originalRequest).catch((retryError) => {
          if (isInvalidCsrfError(retryError)) {
            csrfToken = null;
          }
          return Promise.reject(retryError);
        });
      } catch (csrfError) {
        csrfToken = null;
        return Promise.reject(csrfError);
      }
    }

    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url ?? "";
    const isCurrentUserRequest = /\/auth\/me(?:\?|$)/.test(requestUrl);

    const isAuthEndpoint = excludedRefreshPaths.some((path) =>
      requestUrl.includes(path)
    );

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      await refreshAccessToken();

      // Retry the original request with the new access cookie.
      return api(originalRequest);
    } catch (refreshError) {
      if (isInvalidCsrfError(refreshError)) {
        csrfToken = null;
      }

      const refreshWasRejected =
        axios.isAxiosError(refreshError) &&
        refreshError.response?.status === 401;
      if (refreshWasRejected) {
        useAuthStore.getState().clearUser();

        // Guest initialization should not clear unrelated application queries.
        if (!isCurrentUserRequest) {
          queryClient.clear();
        }
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;
