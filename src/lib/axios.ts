import axios, { type InternalAxiosRequestConfig } from "axios";
import { toast } from "sonner";
import { WEB_API_ORIGIN } from "./api-url";
import { useBranchStore } from "@/stores/branchStore";
import { useSessionStore } from "@/stores/sessionStore";

export interface WebAuthIdentity {
  userId: string | null;
  businessId: string | null;
  isAuthenticated: boolean;
  sessionEpoch: number;
}

interface ScopedWebAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _authIdentityAtDispatch?: WebAuthIdentity;
  _branchIdAtDispatch?: string | null;
}

export class WebScopeChangedError extends Error {
  readonly code = "WEB_SCOPE_CHANGED";

  constructor(message = "Active web session or branch scope changed") {
    super(message);
    this.name = "WebScopeChangedError";
  }
}

export function isWebScopeChangedError(err: unknown): err is WebScopeChangedError {
  return (
    err instanceof WebScopeChangedError ||
    (typeof err === "object" &&
      err !== null &&
      (err as { code?: unknown }).code === "WEB_SCOPE_CHANGED")
  );
}

export function readWebAuthIdentity(
  state = useSessionStore.getState(),
): WebAuthIdentity {
  return {
    userId: state.user?.id ?? null,
    businessId: state.business?.id ?? null,
    isAuthenticated: state.isAuthenticated === true,
    sessionEpoch: state.sessionEpoch ?? 0,
  };
}

export function isSameWebAuthIdentity(a: WebAuthIdentity, b: WebAuthIdentity): boolean {
  return (
    a.isAuthenticated === b.isAuthenticated &&
    a.userId === b.userId &&
    a.businessId === b.businessId &&
    a.sessionEpoch === b.sessionEpoch
  );
}

function webIdentityKey(id: WebAuthIdentity): string {
  return JSON.stringify([
    id.isAuthenticated,
    id.userId,
    id.businessId,
    id.sessionEpoch,
  ]);
}

function isWebScopeAndIdentityUnchanged(
  capturedIdentity: WebAuthIdentity,
  capturedBranchId: string | null,
): boolean {
  return (
    isSameWebAuthIdentity(capturedIdentity, readWebAuthIdentity()) &&
    (useBranchStore.getState().currentBranchId ?? null) === capturedBranchId
  );
}

const inFlightRefreshBySession = new Map<
  string,
  { identity: WebAuthIdentity; promise: Promise<void> }
>();

interface WebRefreshAbortEntry {
  identity: WebAuthIdentity;
  controller: AbortController;
  abortedByScopeChange: boolean;
}

const activeWebRefreshControllers = new Set<WebRefreshAbortEntry>();
let webAbortSubscribed = false;

function ensureWebAbortSubscription(): void {
  if (webAbortSubscribed) return;
  const subscribeFn = (useSessionStore as { subscribe?: (listener: () => void) => unknown })
    .subscribe;
  if (typeof subscribeFn === "function") {
    webAbortSubscribed = true;
    subscribeFn(() => {
      const current = readWebAuthIdentity();
      for (const entry of activeWebRefreshControllers) {
        if (!isSameWebAuthIdentity(entry.identity, current)) {
          entry.abortedByScopeChange = true;
          try {
            entry.controller.abort();
          } catch {}
        }
      }
    });
  }
}

function createWebRefreshAbortController(capturedIdentity: WebAuthIdentity) {
  ensureWebAbortSubscription();
  const controller = new AbortController();
  const entry: WebRefreshAbortEntry = {
    identity: capturedIdentity,
    controller,
    abortedByScopeChange: false,
  };
  if (!isSameWebAuthIdentity(capturedIdentity, readWebAuthIdentity())) {
    entry.abortedByScopeChange = true;
    controller.abort();
  } else {
    activeWebRefreshControllers.add(entry);
  }
  return {
    signal: controller.signal,
    wasAbortedByScopeChange: () =>
      entry.abortedByScopeChange ||
      !isSameWebAuthIdentity(capturedIdentity, readWebAuthIdentity()),
    cleanup: () => {
      activeWebRefreshControllers.delete(entry);
    },
  };
}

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

const client = axios.create({
  baseURL: WEB_API_ORIGIN,
  withCredentials: true,
});

client.interceptors.request.use(
  (config) => {
    const scoped = config as ScopedWebAxiosRequestConfig;
    const session = useSessionStore.getState();
    if (!scoped._retry) {
      scoped._authIdentityAtDispatch = readWebAuthIdentity(session);
      scoped._branchIdAtDispatch = useBranchStore.getState().currentBranchId ?? null;
    } else {
      const capturedIdentity = scoped._authIdentityAtDispatch;
      const capturedBranchId = scoped._branchIdAtDispatch ?? null;
      if (
        !capturedIdentity ||
        !isWebScopeAndIdentityUnchanged(capturedIdentity, capturedBranchId)
      ) {
        return Promise.reject(new WebScopeChangedError());
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config as ScopedWebAxiosRequestConfig | undefined;
    const url = originalRequest?.url || "";
    const isAuthEndpoint = AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
    const message = error.response?.data?.message || "Something went wrong!";

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;

      const capturedIdentity =
        originalRequest._authIdentityAtDispatch ?? readWebAuthIdentity();
      const capturedBranchId =
        originalRequest._branchIdAtDispatch ??
        (useBranchStore.getState().currentBranchId ?? null);

      if (!isWebScopeAndIdentityUnchanged(capturedIdentity, capturedBranchId)) {
        return Promise.reject(new WebScopeChangedError());
      }

      const key = webIdentityKey(capturedIdentity);
      let entry = inFlightRefreshBySession.get(key);
      if (!entry) {
        let nextEntry!: { identity: WebAuthIdentity; promise: Promise<void> };
        const refreshAbort = createWebRefreshAbortController(capturedIdentity);
        const promise = axios
          .post(
            `${WEB_API_ORIGIN}/api/auth/refresh`,
            {},
            {
              withCredentials: true,
              signal: refreshAbort.signal,
            },
          )
          .then((refreshRes) => {
            const token = refreshRes?.data?.accessToken;
            if (
              typeof token === "string" &&
              token.length > 0 &&
              capturedIdentity.isAuthenticated &&
              isSameWebAuthIdentity(capturedIdentity, readWebAuthIdentity())
            ) {
              const cur = useSessionStore.getState();
              if (cur.token !== token) {
                useSessionStore.setState({ token });
              }
            }
          })
          .catch((refreshErr) => {
            if (refreshAbort.wasAbortedByScopeChange()) {
              throw new WebScopeChangedError();
            }
            throw refreshErr;
          })
          .finally(() => {
            refreshAbort.cleanup();
            if (inFlightRefreshBySession.get(key) === nextEntry) {
              inFlightRefreshBySession.delete(key);
            }
          });
        nextEntry = { identity: capturedIdentity, promise };
        inFlightRefreshBySession.set(key, nextEntry);
        entry = nextEntry;
      }

      try {
        await entry.promise;

        if (!isWebScopeAndIdentityUnchanged(capturedIdentity, capturedBranchId)) {
          return Promise.reject(new WebScopeChangedError());
        }

        const baseAdapter = axios.getAdapter(
          originalRequest.adapter ??
            client.defaults.adapter ??
            axios.defaults.adapter,
        );
        originalRequest.adapter = async (dispatchConfig) => {
          if (!isWebScopeAndIdentityUnchanged(capturedIdentity, capturedBranchId)) {
            throw new WebScopeChangedError();
          }
          return baseAdapter(dispatchConfig);
        };

        return client(originalRequest);
      } catch (refreshError) {
        if (isWebScopeChangedError(refreshError)) {
          return Promise.reject(refreshError);
        }
        if (
          typeof window !== "undefined" &&
          isSameWebAuthIdentity(capturedIdentity, readWebAuthIdentity())
        ) {
          const refreshStatus =
            (refreshError as { response?: { status?: number }; status?: number })
              ?.response?.status ??
            (refreshError as { status?: number })?.status;
          const isConfirmedAuthFailure =
            refreshStatus === 401 || refreshStatus === 403;

          if (isConfirmedAuthFailure) {
            useSessionStore.getState().logout();
            toast.error("Session expired. Please login again.");

            const pathname = window.location.pathname;
            if (pathname !== "/login" && pathname !== "/verify-forget-otp") {
              window.location.href = "/login";
            }
          } else {
            toast.error("Temporary connection issue. Please try again.");
          }
        }
        return Promise.reject(refreshError);
      }
    }

    if (!axios.isCancel(error) && !isWebScopeChangedError(error)) {
      toast.error(message);
    }
    return Promise.reject(error);
  }
);


export default client;


