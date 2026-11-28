import axios, { type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "../store/authStore";
import type { AuthSessionResponse } from "../types/auth";

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  authRetry?: boolean;
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshInFlight: Promise<AuthSessionResponse> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(error);
    }

    const config = error.config as RetriableRequestConfig;
    const authEndpoint = [
      "/auth/login",
      "/auth/register",
      "/auth/refresh",
      "/auth/logout",
      "/auth/perfil",
    ].some((endpoint) => config.url?.includes(endpoint));
    if (error.response?.status !== 401 || config.authRetry || authEndpoint) {
      return Promise.reject(error);
    }

    const currentSession = useAuthStore.getState();
    if (!currentSession.refreshToken || !currentSession.usuario) {
      currentSession.logout();
      return Promise.reject(error);
    }

    config.authRetry = true;
    if (!refreshInFlight) {
      refreshInFlight = api
        .post<AuthSessionResponse>("/auth/refresh", {
          refresh_token: currentSession.refreshToken,
        })
        .then(({ data }) => data)
        .finally(() => {
          refreshInFlight = null;
        });
    }

    try {
      const session = await refreshInFlight;
      useAuthStore
        .getState()
        .login(
          session.usuario,
          session.access_token,
          session.refresh_token,
          session.expires_at,
        );
      config.headers.Authorization = `Bearer ${session.access_token}`;
      return api.request(config);
    } catch (refreshError) {
      useAuthStore.getState().logout();
      return Promise.reject(refreshError);
    }
  },
);
