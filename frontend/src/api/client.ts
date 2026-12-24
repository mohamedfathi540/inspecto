import axios, { AxiosError } from "axios";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/stores/authStore";

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 60_000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: unknown }>) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || "";

    if (status === 401 && !reqUrl.includes("/v1/auth/login")) {
      useAuthStore.getState().logout();
      queryClient.clear();
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    const detail = error.response?.data?.detail;
    if (typeof detail === "string" && detail.trim()) {
      error.message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      const joined = detail
        .map((d: { loc?: unknown[]; msg?: string }) => {
          const field = Array.isArray(d.loc) ? d.loc.slice(1).join(".") : "";
          return field ? `${field}: ${d.msg}` : d.msg || "";
        })
        .filter(Boolean)
        .join("; ");
      if (joined) error.message = joined;
    }

    return Promise.reject(error);
  }
);
