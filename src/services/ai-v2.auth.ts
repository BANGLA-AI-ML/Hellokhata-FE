import {
  performWebCookieRefresh,
  runSharedWebSessionRefresh,
} from "../lib/authRefreshCoordinator";
import { useSessionStore } from "../stores/sessionStore";

/**
 * Retries one ERP request after the cookie-backed session is refreshed via
 * the shared web refresh coordinator. Preserves the caller's idempotency key.
 */
export async function fetchWithSessionRefresh(
  input: RequestInfo | URL,
  init: RequestInit,
  fetcher: typeof fetch = globalThis.fetch,
): Promise<Response> {
  const buildInit = (overrideToken?: string): RequestInit => {
    if (!overrideToken) return { ...init, credentials: "include" };
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${overrideToken}`);
    return { ...init, headers, credentials: "include" };
  };

  const response = await fetcher(input, buildInit());
  if (response.status !== 401 || init.signal?.aborted) return response;

  const stateBefore = useSessionStore.getState();
  const sessionKey = `${stateBefore.user?.id ?? "anon"}:${stateBefore.business?.id ?? "none"}:${stateBefore.sessionEpoch ?? 0}`;

  const refreshResult = await runSharedWebSessionRefresh(sessionKey, () =>
    performWebCookieRefresh(fetcher),
  );
  if (!refreshResult.ok) return response;

  const stateAfter = useSessionStore.getState();
  const afterKey = `${stateAfter.user?.id ?? "anon"}:${stateAfter.business?.id ?? "none"}:${stateAfter.sessionEpoch ?? 0}`;
  if (afterKey !== sessionKey) return response;

  if (refreshResult.accessToken) {
    useSessionStore.setState({ token: refreshResult.accessToken });
  }

  return fetcher(input, buildInit(refreshResult.accessToken));
}
