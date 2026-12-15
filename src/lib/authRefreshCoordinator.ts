import { WEB_API_ORIGIN } from "./api-url";

export interface WebRefreshResult {
  ok: boolean;
  status?: number;
  accessToken?: string;
}

const inFlightByKey = new Map<string, Promise<WebRefreshResult>>();

/**
 * Only confirmed invalid/revoked credentials (401/403) should clear a web session.
 * Network errors, timeouts, 429, and 5xx/DB outages must preserve the session.
 */
export function shouldLogoutForWebRefreshFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; response?: { status?: number } };
  const status = err.status ?? err.response?.status;
  return status === 401 || status === 403;
}

/**
 * Single shared in-flight refresh coordinator for Hellokhata-FE
 * (shared across axios, ai-v2.auth, and api-client).
 */
export function runSharedWebSessionRefresh(
  sessionKey: string,
  refreshFn: () => Promise<WebRefreshResult>,
): Promise<WebRefreshResult> {
  const existing = inFlightByKey.get(sessionKey);
  if (existing) return existing;

  const promise = Promise.resolve()
    .then(refreshFn)
    .finally(() => {
      if (inFlightByKey.get(sessionKey) === promise) {
        inFlightByKey.delete(sessionKey);
      }
    });

  inFlightByKey.set(sessionKey, promise);
  return promise;
}

export async function performWebCookieRefresh(
  fetcher: typeof fetch = globalThis.fetch,
): Promise<WebRefreshResult> {
  try {
    const res = await fetcher(WEB_API_ORIGIN + "/api/auth/refresh", {
      method: "POST",
      credentials: "include",
      redirect: "error",
    });
    let accessToken: string | undefined;
    if (res.ok) {
      try {
        const body = (await res.clone().json()) as { accessToken?: string };
        if (typeof body?.accessToken === "string" && body.accessToken.length > 0) {
          accessToken = body.accessToken;
        }
      } catch {
        // Non-JSON or empty refresh body is still valid for cookie-only refresh
      }
    }
    return { ok: res.ok, status: res.status, accessToken };
  } catch {
    return { ok: false, status: undefined };
  }
}
