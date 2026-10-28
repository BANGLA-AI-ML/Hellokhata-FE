import axios from "axios";
import { toast } from "sonner";
import { ERP_API_ORIGIN } from "./api-url";

const client = axios.create({
  baseURL: ERP_API_ORIGIN,
  withCredentials: true,
});

// Single shared refresh promise to prevent duplicate concurrent refresh calls
let refreshPromise: Promise<any> | null = null;

// Auth endpoints where a 401 should NEVER trigger a token refresh
const AUTH_ENDPOINTS = [
  "/api/auth/signin",
  "/api/auth/register",
  "/api/auth/verify-otp",
  "/api/auth/resend-otp",
  "/api/auth/refresh",
  "/api/auth/forget-password",
  "/api/auth/verify-forget-otp",
  "/api/auth/reset-password",
  "/api/auth/logout",
];

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || "";
    const isAuthEndpoint = AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));

    // Handle 401 Unauthorized for regular API calls (not auth endpoints like login/register)
    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      // Reuse active refresh promise or trigger a new one using the httpOnly cookie
      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${ERP_API_ORIGIN}/api/auth/refresh`, {}, { withCredentials: true })
          .finally(() => {
            refreshPromise = null;
          });
      }

      try {
        await refreshPromise;
        // Retry the original request with the refreshed cookie
        return client(originalRequest);
      } catch (refreshError) {
        // Refresh cookie expired or invalid -> wipe session and redirect to login
        if (typeof window !== "undefined") {
          localStorage.removeItem("hello-khata-session");
          localStorage.removeItem("smartstore-branch");
          toast.error("Session expired. Please login again.");

          if (window.location.pathname !== "/login" && window.location.pathname !== "/verify-forget-otp") {
            window.location.href = "/login";
          }
        }
        return Promise.reject(refreshError);
      }
    }

    // Show error toast for normal errors (and auth endpoints like wrong password)
    const message = error.response?.data?.message || "Something went wrong!";
    toast.error(message);

    return Promise.reject(error);
  }
);

export default client;


