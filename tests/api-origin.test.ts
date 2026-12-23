import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith("file:")) {
      const parentUrl = new URL(context.parentURL);
      const parentDir = path.dirname(fileURLToPath(parentUrl));
      const cleanSpecifier = specifier.split("?")[0];

      let baseTarget: string | null = null;
      if (cleanSpecifier.startsWith("@/")) {
        baseTarget = path.join(REPO_ROOT, "src", cleanSpecifier.slice(2));
      } else if (
        cleanSpecifier.startsWith("./") ||
        cleanSpecifier.startsWith("../")
      ) {
        baseTarget = path.resolve(parentDir, cleanSpecifier);
      }

      if (baseTarget) {
        const directExists =
          fs.existsSync(baseTarget) && !fs.statSync(baseTarget).isDirectory();
        const resolvedPath = directExists
          ? baseTarget
          : fs.existsSync(`${baseTarget}.ts`)
            ? `${baseTarget}.ts`
            : null;
        if (resolvedPath) {
          const targetUrl = pathToFileURL(resolvedPath);
          const bust = parentUrl.searchParams.get("bust");
          if (bust) {
            targetUrl.searchParams.set("bust", bust);
          }
          return { url: targetUrl.href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { resolveWebApiConfig } = await import("../src/lib/api-url");

test("resolveWebApiConfig derives consistent baseUrl and origin from NEXT_PUBLIC_API_URL including api.hellokhata.com", () => {
  assert.deepEqual(
    resolveWebApiConfig("https://staging-erp.example.com/api", "staging"),
    {
      apiBaseUrl: "https://staging-erp.example.com/api",
      apiOrigin: "https://staging-erp.example.com",
    },
  );
  assert.deepEqual(
    resolveWebApiConfig("https://api.hellokhata.com/api", "staging"),
    {
      apiBaseUrl: "https://api.hellokhata.com/api",
      apiOrigin: "https://api.hellokhata.com",
    },
  );
  assert.deepEqual(
    resolveWebApiConfig("https://staging-erp.example.com/api/", "staging"),
    {
      apiBaseUrl: "https://staging-erp.example.com/api",
      apiOrigin: "https://staging-erp.example.com",
    },
  );
  assert.deepEqual(
    resolveWebApiConfig("https://staging-erp.example.com", "staging"),
    {
      apiBaseUrl: "https://staging-erp.example.com/api",
      apiOrigin: "https://staging-erp.example.com",
    },
  );
  assert.deepEqual(resolveWebApiConfig("http://localhost:8000/api", undefined), {
    apiBaseUrl: "http://localhost:8000/api",
    apiOrigin: "http://localhost:8000",
  });
});

test("resolveWebApiConfig uses same-origin fallback outside staging and never falls back to legacy host", () => {
  const fallback = resolveWebApiConfig(undefined, undefined);
  assert.deepEqual(fallback, { apiBaseUrl: "/api", apiOrigin: "" });
  assert.equal(fallback.apiOrigin.includes("voiceerp.mapleitfirm.com"), false);
  assert.equal(fallback.apiOrigin.includes("api.hellokhata.com"), false);
});

test("resolveWebApiConfig fails closed in staging on missing, HTTP, malformed, credentialed, loopback/private, and voiceerp.mapleitfirm.com URLs", () => {
  assert.throws(() => resolveWebApiConfig(undefined, "staging"), /NEXT_PUBLIC_API_URL/);
  assert.throws(() => resolveWebApiConfig("   ", "staging"), /NEXT_PUBLIC_API_URL/);
  assert.throws(() => resolveWebApiConfig("/api", "staging"), /valid absolute URL/);
  assert.throws(() => resolveWebApiConfig("not-a-url", "staging"), /valid absolute URL/);
  assert.throws(
    () => resolveWebApiConfig("http://staging-erp.example.com/api", "staging"),
    /must use https:/,
  );
  assert.throws(
    () => resolveWebApiConfig("http://localhost:8000/api", "staging"),
    /must use https:/,
  );
  assert.throws(
    () => resolveWebApiConfig("https://user:pass@staging-erp.example.com/api", "staging"),
    /must use https: without embedded credentials/,
  );
  assert.throws(
    () => resolveWebApiConfig("https://staging-erp.example.com/api?tenant=test", "staging"),
    /query parameters or fragments/,
  );
  assert.throws(
    () => resolveWebApiConfig("https://staging-erp.example.com/api#section", "staging"),
    /query parameters or fragments/,
  );
  assert.throws(
    () => resolveWebApiConfig("https://staging-erp.example.com/api?", "staging"),
    /query parameters or fragments/,
  );
  assert.throws(
    () => resolveWebApiConfig("https://staging-erp.example.com/api#", "staging"),
    /query parameters or fragments/,
  );
  assert.throws(
    () => resolveWebApiConfig("https://voiceerp.mapleitfirm.com/api", "staging"),
    /voiceerp\.mapleitfirm\.com/,
  );

  const privateAndLoopbackUrls = [
    "https://localhost/api",
    "https://erp.localhost/api",
    "https://127.0.0.1/api",
    "https://127.0.1.1:8443/api",
    "https://0.0.0.0/api",
    "https://10.0.2.2/api",
    "https://10.20.30.40/api",
    "https://172.16.0.1/api",
    "https://172.31.255.254/api",
    "https://192.168.1.50/api",
    "https://169.254.169.254/api",
    "https://[::1]/api",
    "https://[::]/api",
    "https://[fc00::1]/api",
    "https://[fd00::1]/api",
    "https://[fe80::1]/api",
    "https://[::ffff:127.0.0.1]/api",
    "https://[::ffff:10.0.0.1]/api",
    "https://[::ffff:172.16.0.1]/api",
    "https://[::ffff:192.168.1.50]/api",
    "https://[::ffff:169.254.169.254]/api",
  ];

  for (const badUrl of privateAndLoopbackUrls) {
    assert.throws(
      () => resolveWebApiConfig(badUrl, "staging"),
      /non-local, non-private HTTPS/,
      `Expected resolveWebApiConfig to reject private/loopback URL: ${badUrl}`,
    );
  }
});

test("web source clients contain no hardcoded legacy production origins, preserve V1 AI route, and use leading /api paths", () => {
  const files = [
    "src/lib/axios.ts",
    "src/lib/api-client.ts",
    "src/components/notifications/NotificatoinProvider.tsx",
    "src/services/user.services.ts",
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
    assert.equal(
      content.includes("voiceerp.mapleitfirm.com"),
      false,
      `${rel} must not contain voiceerp.mapleitfirm.com`,
    );
    assert.equal(
      content.includes("api.hellokhata.com"),
      false,
      `${rel} must not contain api.hellokhata.com`,
    );
  }

  const axiosSource = fs.readFileSync(path.join(REPO_ROOT, "src/lib/axios.ts"), "utf8");
  assert.match(axiosSource, /baseURL:\s*WEB_API_ORIGIN/);
  assert.match(axiosSource, /\$\{WEB_API_ORIGIN\}\/api\/auth\/refresh/);

  const notifSource = fs.readFileSync(
    path.join(REPO_ROOT, "src/components/notifications/NotificatoinProvider.tsx"),
    "utf8",
  );
  assert.match(notifSource, /\$\{WEB_API_ORIGIN\}\/api\/notifications\/stream/);

  const userSvcSource = fs.readFileSync(
    path.join(REPO_ROOT, "src/services/user.services.ts"),
    "utf8",
  );
  assert.match(userSvcSource, /client\.post\("\/api\/auth\/register"/);

  const aiServiceSource = fs.readFileSync(
    path.join(REPO_ROOT, "src/services/ai.services.ts"),
    "utf8",
  );
  assert.match(aiServiceSource, /api\.post<AiProposalResponse>\('\/ai\/requests'/);
});

test("registerUser preserves leading /api path under both same-origin fallback and absolute staging origin", async () => {
  const prevUrl = process.env.NEXT_PUBLIC_API_URL;
  const prevEnv = process.env.NEXT_PUBLIC_APP_ENV;

  try {
    // Same-origin fallback (NEXT_PUBLIC_API_URL unset outside staging)
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.NEXT_PUBLIC_APP_ENV;
    const bustSameOrigin = `same-${Date.now()}`;
    const { default: sameOriginClient } = await import(
      new URL(`../src/lib/axios.ts?bust=${bustSameOrigin}`, import.meta.url).href
    );
    const { registerUser: registerSameOrigin } = await import(
      new URL(`../src/services/user.services.ts?bust=${bustSameOrigin}`, import.meta.url).href
    );

    const sameOriginCalls: Array<{ baseURL?: string; url?: string }> = [];
    sameOriginClient.defaults.adapter = async (config: {
      baseURL?: string;
      url?: string;
    }) => {
      sameOriginCalls.push({ baseURL: config.baseURL, url: config.url });
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    };
    await registerSameOrigin({ phone: "01700000000" });
    assert.deepEqual(sameOriginCalls, [{ baseURL: "", url: "/api/auth/register" }]);

    // Absolute staging origin
    process.env.NEXT_PUBLIC_API_URL = "https://staging-erp.example.com/api";
    process.env.NEXT_PUBLIC_APP_ENV = "staging";
    const bustStaging = `staging-${Date.now()}`;
    const { default: stagingClient } = await import(
      new URL(`../src/lib/axios.ts?bust=${bustStaging}`, import.meta.url).href
    );
    const { registerUser: registerStaging } = await import(
      new URL(`../src/services/user.services.ts?bust=${bustStaging}`, import.meta.url).href
    );

    const stagingCalls: Array<{ baseURL?: string; url?: string }> = [];
    stagingClient.defaults.adapter = async (config: {
      baseURL?: string;
      url?: string;
    }) => {
      stagingCalls.push({ baseURL: config.baseURL, url: config.url });
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    };
    await registerStaging({ phone: "01700000000" });
    assert.deepEqual(stagingCalls, [
      { baseURL: "https://staging-erp.example.com", url: "/api/auth/register" },
    ]);
  } finally {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = prevUrl;
    if (prevEnv === undefined) delete process.env.NEXT_PUBLIC_APP_ENV;
    else process.env.NEXT_PUBLIC_APP_ENV = prevEnv;
  }
});

test("axios client uses configured staging origin for requests and 401 token refresh", async () => {
  const prevUrl = process.env.NEXT_PUBLIC_API_URL;
  const prevEnv = process.env.NEXT_PUBLIC_APP_ENV;
  process.env.NEXT_PUBLIC_API_URL = "https://staging-erp.example.com/api";
  process.env.NEXT_PUBLIC_APP_ENV = "staging";

  const { default: axiosPkg } = await import("axios");
  const originalGlobalAdapter = axiosPkg.defaults.adapter;
  const calls: Array<{ url: string; method?: string }> = [];

  try {
    const modUrl = new URL(
      `../src/lib/axios.ts?bust=${Date.now()}`,
      import.meta.url,
    ).href;
    const { default: client } = await import(modUrl);
    assert.equal(client.defaults.baseURL, "https://staging-erp.example.com");

    client.defaults.adapter = async (config: {
      url?: string;
      baseURL?: string;
      method?: string;
      _retry?: boolean;
    }) => {
      const fullUrl = `${config.baseURL ?? ""}${config.url ?? ""}`;
      calls.push({ url: fullUrl, method: config.method });
      if (!config._retry) {
        const err = new Error("Unauthorized") as Error & {
          config: typeof config;
          response: { status: number; data: { message: string } };
        };
        err.config = config;
        err.response = { status: 401, data: { message: "Unauthorized" } };
        throw err;
      }
      return {
        data: { ok: true },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    axiosPkg.defaults.adapter = async (config) => {
      calls.push({ url: config.url ?? "", method: config.method });
      return {
        data: { accessToken: "refreshed" },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    const res = await client.get("/api/branches");
    assert.equal(res.status, 200);
    assert.deepEqual(calls, [
      { url: "https://staging-erp.example.com/api/branches", method: "get" },
      { url: "https://staging-erp.example.com/api/auth/refresh", method: "post" },
      { url: "https://staging-erp.example.com/api/branches", method: "get" },
    ]);
  } finally {
    axiosPkg.defaults.adapter = originalGlobalAdapter;
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = prevUrl;
    if (prevEnv === undefined) delete process.env.NEXT_PUBLIC_APP_ENV;
    else process.env.NEXT_PUBLIC_APP_ENV = prevEnv;
  }
});

test("next.config.ts configures same-origin /api/:path* rewrite proxy in development or when ERP_API_PROXY_TARGET is set, preventing /api/auth/* 404s", () => {
  const nextCfgSource = fs.readFileSync(path.join(REPO_ROOT, "next.config.ts"), "utf8");
  assert.match(nextCfgSource, /ERP_API_PROXY_TARGET/);
  assert.match(nextCfgSource, /source:\s*"\/api\/:path\*"/);
  assert.match(nextCfgSource, /destination:\s*`\$\{normalizedProxyTarget\}\/api\/:path\*`/);
});

test("sessionStore never persists access tokens in localStorage and sme sqlite scopes storage by businessId", () => {
  const sessionStoreSrc = fs.readFileSync(
    path.join(REPO_ROOT, "src/stores/sessionStore.ts"),
    "utf8",
  );
  const partializeStart = sessionStoreSrc.indexOf("partialize:");
  assert.ok(partializeStart > 0);
  const partializeSlice = sessionStoreSrc.slice(partializeStart, partializeStart + 260);
  assert.doesNotMatch(partializeSlice, /token:\s*state\.token/);

  const sqliteSrc = fs.readFileSync(
    path.join(REPO_ROOT, "src/components/sme/sqlite.ts"),
    "utf8",
  );
  assert.match(sqliteSrc, /hellokhata:\$\{scopeId\}\.sqlite/);
  assert.match(sqliteSrc, /hk-sqlite-v1:\$\{scopeId\}/);

  const browserVoiceSrc = fs.readFileSync(
    path.join(REPO_ROOT, "src/services/ai-v2.browser.ts"),
    "utf8",
  );
  assert.match(browserVoiceSrc, /!session\.isAuthenticated && !session\.token/);
  assert.match(browserVoiceSrc, /new URL\(data\.wsPath as string,\s*wsBase\)/);
});
