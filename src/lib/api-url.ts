const BLOCKED_PRODUCTION_HOSTS = new Set([
  "voiceerp.mapleitfirm.com",
]);

function isLoopbackOrPrivateHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!normalized) return true;
  if (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized === "::1" ||
    normalized === "::"
  ) {
    return true;
  }

  // IPv6 ULA (fc00::/7) and link-local (fe80::/10)
  if (
    /^f[cd][0-9a-f]{0,2}:/i.test(normalized) ||
    /^fe[89ab][0-9a-f]:/i.test(normalized)
  ) {
    return true;
  }

  const ipv4Source = normalized.startsWith("::ffff:")
    ? normalized.slice(7)
    : normalized;
  let octets: number[] | null = null;
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(
    ipv4Source,
  );
  if (ipv4Match) {
    octets = ipv4Match.slice(1).map((part) => Number(part));
    if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return false;
    }
  } else if (normalized.startsWith("::ffff:")) {
    // WHATWG URL canonicalizes ::ffff:a.b.c.d into ::ffff:xxxx:yyyy
    const hexMatch = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(
      normalized,
    );
    if (hexMatch) {
      const hi = Number.parseInt(hexMatch[1], 16);
      const lo = Number.parseInt(hexMatch[2], 16);
      octets = [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff];
    }
  }
  if (!octets) return false;

  const [a, b] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

function normalizeRawApiBaseUrl(rawValue: string | undefined): string {
  const trimmed = rawValue?.trim() ?? "";
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

/**
 * Resolves the web ERP API base URL (`/api` suffix) and origin (no `/api` suffix)
 * from `NEXT_PUBLIC_API_URL`, failing closed in staging if missing, non-HTTPS,
 * loopback/private, or targeting legacy blocked host `voiceerp.mapleitfirm.com`.
 */
export function resolveWebApiConfig(
  rawApiUrl: string | undefined,
  appEnv: string | undefined,
): {
  apiBaseUrl: string;
  apiOrigin: string;
} {
  const isStaging = appEnv?.trim().toLowerCase() === "staging";
  const normalized = normalizeRawApiBaseUrl(rawApiUrl);

  if (isStaging) {
    if (!normalized) {
      throw new Error(
        "Staging web builds require NEXT_PUBLIC_API_URL to be explicitly set to an HTTPS ERP API URL.",
      );
    }

    let parsed: URL;
    try {
      parsed = new URL(normalized);
    } catch {
      throw new Error(
        "Staging web NEXT_PUBLIC_API_URL must be a valid absolute URL.",
      );
    }

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      throw new Error(
        "Staging web NEXT_PUBLIC_API_URL must use https: without embedded credentials.",
      );
    }

    if (parsed.search || parsed.hash || /[?#]/.test(normalized)) {
      throw new Error(
        "Staging web NEXT_PUBLIC_API_URL must not contain query parameters or fragments.",
      );
    }

    const host = parsed.hostname.toLowerCase();
    if (isLoopbackOrPrivateHost(host)) {
      throw new Error(
        "Staging web builds must target a non-local, non-private HTTPS ERP host.",
      );
    }

    if (BLOCKED_PRODUCTION_HOSTS.has(host)) {
      throw new Error(
        "Staging web builds must never target legacy production host voiceerp.mapleitfirm.com.",
      );
    }
  }

  if (!normalized) {
    // Same-origin proxy fallback when NEXT_PUBLIC_API_URL is omitted outside staging.
    return {
      apiBaseUrl: "/api",
      apiOrigin: "",
    };
  }

  const apiOrigin = normalized.replace(/\/api\/?$/i, "").replace(/\/+$/, "");
  const apiBaseUrl = /\/api$/i.test(normalized)
    ? normalized
    : `${apiOrigin}/api`;

  return {
    apiBaseUrl,
    apiOrigin,
  };
}

// Static property reads are required so Next.js inlines NEXT_PUBLIC_* into client bundles.
const resolved = resolveWebApiConfig(
  process.env.NEXT_PUBLIC_API_URL,
  process.env.NEXT_PUBLIC_APP_ENV,
);

export const WEB_API_BASE_URL = resolved.apiBaseUrl;
export const WEB_API_ORIGIN = resolved.apiOrigin;
