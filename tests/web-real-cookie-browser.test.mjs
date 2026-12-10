import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function transpileFeSource(filePath, webOriginPlaceholder, apiOrigin) {
  let source = fs.readFileSync(filePath, "utf8");
  // Browser ESM shims for Next/TS path aliases used in api-url.ts / sessionStore.ts / axios.ts
  source = source
    .replaceAll("process.env.NEXT_PUBLIC_API_URL", JSON.stringify(`${apiOrigin}/api`))
    .replaceAll("process.env.NEXT_PUBLIC_APP_ENV", JSON.stringify("development"))
    .replaceAll("process.env.APP_ENV", JSON.stringify("development"))
    .replace(/from\s+["']@\/([^"']+)["']/g, (_m, sub) => `from "/src/${sub}.ts"`)
    .replace(/import\s+["']@\/([^"']+)["']/g, (_m, sub) => `import "/src/${sub}.ts"`)
    .replaceAll(webOriginPlaceholder, apiOrigin);

  const transpiled = ts.transpileModule(source, {
    fileName: filePath,
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  return transpiled.outputText;
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const idx = trimmed.indexOf("=");
    if (idx > 0) {
      out[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
    }
  }
  return out;
}

async function readJson(req) {
  const chunks = [];
  for await (const c of req) {
    chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  return text ? JSON.parse(text) : {};
}

test("Web FE real Chromium cookie-jar lifecycle: HttpOnly Set-Cookie, concurrent refresh rotation, replay 401, logout clearing, and delayed refresh abort preservation", async () => {
  let tokenSeq = 0;
  let refreshRequests = 0;
  let delayedRefreshGate = null;
  let releaseDelayedRefresh = null;
  let delayedRefreshResponseGate = null;
  let releaseDelayedRefreshResponse = null;
  let delayedRefreshResponseReached = false;
  let lastDelayedRefreshRotation = null;
  let delayedLogoutGate = null;
  let releaseDelayedLogout = null;
  const activeAccess = new Map();
  const activeRefresh = new Map();
  const users = new Map([
    [
      "01700000701",
      {
        id: "web-user-a",
        branchId: "web-br-a",
        businessId: "web-biz-a",
        name: "Web Owner A",
        phone: "01700000701",
        role: "owner",
        businessName: "Web Shop A",
      },
    ],
    [
      "01700000702",
      {
        id: "web-user-b",
        branchId: "web-br-b",
        businessId: "web-biz-b",
        name: "Web Owner B",
        phone: "01700000702",
        role: "owner",
        businessName: "Web Shop B",
      },
    ],
  ]);

  const issue = (u) => {
    tokenSeq += 1;
    const accessToken = `web-at-${u.id}-${tokenSeq}`;
    const refreshToken = `web-rt-${u.id}-${tokenSeq}`;
    const scope = { userId: u.id, businessId: u.businessId, branchId: u.branchId };
    activeAccess.set(accessToken, scope);
    activeRefresh.set(refreshToken, scope);
    return { accessToken, refreshToken };
  };

  let webOrigin = "";
  const apiServer = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || "/", "http://localhost");
    const origin = req.headers.origin;
    if (origin === webOrigin) {
      res.setHeader("Access-Control-Allow-Origin", webOrigin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type,Authorization,x-business-id,x-user-id,x-user-role,x-branch-id",
      );
      res.setHeader("Vary", "Origin");
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const cookies = parseCookies(req.headers.cookie);

    if (req.method === "POST" && reqUrl.pathname === "/api/auth/signin") {
      const body = await readJson(req);
      const user = users.get(String(body.phone || ""));
      if (!user || body.password !== "SyntheticWeb!946") {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "Unauthorized" }));
        return;
      }
      if (cookies.Refresh) activeRefresh.delete(cookies.Refresh);
      const tokens = issue(user);
      res.writeHead(201, {
        "Content-Type": "application/json",
        "Set-Cookie": [
          `Authentication=${tokens.accessToken}; Path=/; HttpOnly; SameSite=Lax`,
          `Refresh=${tokens.refreshToken}; Path=/; HttpOnly; SameSite=Lax`,
        ],
      });
      res.end(
        JSON.stringify({
          success: true,
          message: "Signin successful.",
          accessToken: tokens.accessToken,
          user: {
            id: user.id,
            branchId: user.branchId,
            name: user.name,
            phone: user.phone,
            role: user.role,
          },
          business: {
            id: user.businessId,
            name: user.businessName,
            logo: null,
            currency: "BDT",
            type: "basic-shop",
          },
        }),
      );
      return;
    }

    if (req.method === "POST" && reqUrl.pathname === "/api/auth/refresh") {
      refreshRequests += 1;
      if (delayedRefreshGate) await delayedRefreshGate;
      const rt = cookies.Refresh;
      const scope = rt ? activeRefresh.get(rt) : null;
      if (!rt || !scope) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "Invalid or expired refresh token" }));
        return;
      }
      activeRefresh.delete(rt);
      const u = [...users.values()].find((x) => x.id === scope.userId);
      const next = issue(u);
      if (delayedRefreshResponseGate) {
        lastDelayedRefreshRotation = next;
        delayedRefreshResponseReached = true;
        await delayedRefreshResponseGate;
      }
      res.writeHead(201, {
        "Content-Type": "application/json",
        "Set-Cookie": [
          `Authentication=${next.accessToken}; Path=/; HttpOnly; SameSite=Lax`,
          `Refresh=${next.refreshToken}; Path=/; HttpOnly; SameSite=Lax`,
        ],
      });
      res.end(JSON.stringify({ success: true, accessToken: next.accessToken }));
      return;
    }

    if (req.method === "POST" && reqUrl.pathname === "/api/auth/logout") {
      if (delayedLogoutGate) await delayedLogoutGate;
      if (cookies.Refresh) activeRefresh.delete(cookies.Refresh);
      res.writeHead(201, {
        "Content-Type": "application/json",
        "Set-Cookie": [
          "Authentication=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax",
          "Refresh=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax",
        ],
      });
      res.end(JSON.stringify({ success: true }));
      return;
    }

    if (req.method === "GET" && reqUrl.pathname === "/api/auth/status") {
      const caller = cookies.Authentication ? activeAccess.get(cookies.Authentication) : null;
      if (!caller) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "Unauthorized" }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, user: { id: caller.userId }, businessId: caller.businessId }));
      return;
    }

    if (req.method === "POST" && reqUrl.pathname === "/api/__test/control") {
      const body = await readJson(req);
      if (body.action === "expire_all_access") {
        activeAccess.clear();
      } else if (body.action === "arm_delayed_refresh") {
        delayedRefreshGate = new Promise((r) => {
          releaseDelayedRefresh = r;
        });
      } else if (body.action === "release_delayed_refresh") {
        delayedRefreshGate = null;
        releaseDelayedRefresh?.();
      } else if (body.action === "arm_delayed_refresh_response") {
        delayedRefreshResponseReached = false;
        delayedRefreshResponseGate = new Promise((r) => { releaseDelayedRefreshResponse = r; });
      } else if (body.action === "release_delayed_refresh_response") {
        delayedRefreshResponseGate = null;
        releaseDelayedRefreshResponse?.();
      } else if (body.action === "arm_delayed_logout") {
        delayedLogoutGate = new Promise((r) => {
          releaseDelayedLogout = r;
        });
      } else if (body.action === "release_delayed_logout") {
        delayedLogoutGate = null;
        releaseDelayedLogout?.();
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          refreshRequests,
          activeRefreshCount: activeRefresh.size,
          delayedRefreshResponseReached,
          lastDelayedRefreshRotation,
        }),
      );
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((r) => apiServer.listen(0, "127.0.0.1", r));
  const apiAddr = apiServer.address();
  const apiOrigin = `http://localhost:${apiAddr.port}`;

  const webServer = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://localhost");
    if (reqUrl.pathname === "/harness") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <script type="importmap">
  {
    "imports": {
      "axios": "/vendor/axios/dist/esm/axios.js",
      "zustand": "/vendor/zustand/esm/index.mjs",
      "zustand/vanilla": "/vendor/zustand/esm/vanilla.mjs",
      "zustand/react": "/vendor/zustand/esm/react.mjs",
      "zustand/middleware": "/vendor/zustand/esm/middleware.mjs",
      "react": "/vendor/react-stub.js",
      "sonner": "/vendor/sonner-stub.js"
    }
  }
  </script>
</head>
<body>
<script type="module">
  import client, { isWebScopeChangedError } from "/src/lib/axios.ts";
  import { useSessionStore } from "/src/stores/sessionStore.ts";
  import { useBranchStore } from "/src/stores/branchStore.ts";
  window.__HARNESS__ = { client, isWebScopeChangedError, useSessionStore, useBranchStore, apiOrigin: ${JSON.stringify(apiOrigin)} };
</script>
</body>
</html>`);
      return;
    }
    if (reqUrl.pathname === "/vendor/react-stub.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(
        `export default { useSyncExternalStore: (s,g)=>g(), useCallback: (f)=>f, useDebugValue: ()=>{} };`,
      );
      return;
    }
    if (reqUrl.pathname === "/vendor/sonner-stub.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(`window.__TOASTS__ = []; export const toast = { error: (m) => window.__TOASTS__.push(m), success: () => {} };`);
      return;
    }
    if (reqUrl.pathname.startsWith("/vendor/")) {
      const rel = reqUrl.pathname.slice("/vendor/".length);
      const target = path.resolve(repoRoot, "node_modules", rel);
      if (target.startsWith(path.resolve(repoRoot, "node_modules")) && fs.existsSync(target)) {
        res.writeHead(200, { "Content-Type": "application/javascript" });
        res.end(fs.readFileSync(target));
        return;
      }
    }
    if (reqUrl.pathname.startsWith("/src/")) {
      const rel = reqUrl.pathname.slice("/src/".length);
      const base = path.resolve(repoRoot, "src", rel);
      const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")];
      const candidate = candidates.find(
        (c) => c.startsWith(path.resolve(repoRoot, "src")) && fs.existsSync(c) && fs.statSync(c).isFile(),
      );
      if (candidate) {
        res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
        res.end(transpileFeSource(candidate, "__UNUSED__", apiOrigin));
        return;
      }
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((r) => webServer.listen(0, "127.0.0.1", r));
  const webAddr = webServer.address();
  webOrigin = `http://localhost:${webAddr.port}`;

  const pyScript = `
import json, sys, urllib.request
from playwright.sync_api import sync_playwright

web_origin = sys.argv[1]
api_origin = sys.argv[2]

def ctrl(action):
    req = urllib.request.Request(
        f"{api_origin}/api/__test/control",
        data=json.dumps({"action": action}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode("utf-8"))

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context()
    page = ctx.new_page()
    errors = []
    console_errs = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda msg: console_errs.append(f"{msg.type}: {msg.text}") if msg.type == "error" else None)
    page.goto(f"{web_origin}/harness", wait_until="networkidle")
    try:
        page.wait_for_function("() => Boolean(window.__HARNESS__)", timeout=5000)
    except Exception as ex:
        raise RuntimeError(f"Harness init failed: {ex}; errors={errors}; console_errs={console_errs}")

    # 1. Signin User A via real FE Axios (withCredentials: true)
    res_a = page.evaluate("""async () => {
      const { client, useSessionStore, useBranchStore } = window.__HARNESS__;
      const res = await client.post("/api/auth/signin", { phone: "01700000701", password: "SyntheticWeb!946" });
      useSessionStore.getState().setSessionFromAuthResponse(res.data);
      useBranchStore.setState({ currentBranchId: res.data.user.branchId });
      return { status: res.status, docCookie: document.cookie, uid: res.data.user.id };
    }""")
    assert res_a["status"] == 201 and res_a["uid"] == "web-user-a"
    assert "Authentication" not in res_a["docCookie"] and "Refresh" not in res_a["docCookie"], "HttpOnly cookies leaked to document.cookie"
    cookies_a1 = {c["name"]: c for c in ctx.cookies()}
    assert cookies_a1["Authentication"]["httpOnly"] is True
    assert cookies_a1["Refresh"]["httpOnly"] is True
    assert cookies_a1["Refresh"]["sameSite"] == "Lax"
    rt_a1 = cookies_a1["Refresh"]["value"]

    # 2. Cookie-only status succeeds
    status_a = page.evaluate("""async () => (await window.__HARNESS__.client.get("/api/auth/status")).data""")
    assert status_a["user"]["id"] == "web-user-a"

    # 3. Expire access token -> two concurrent 401 calls share ONE refresh & rotate cookies
    ctrl("expire_all_access")
    concurrent_res = page.evaluate("""async () => {
      const [r1, r2] = await Promise.all([
        window.__HARNESS__.client.get("/api/auth/status"),
        window.__HARNESS__.client.get("/api/auth/status"),
      ]);
      return [r1.data.user.id, r2.data.user.id];
    }""")
    assert concurrent_res == ["web-user-a", "web-user-a"]
    stats_after_conc = ctrl("noop")
    assert stats_after_conc["refreshRequests"] == 1, stats_after_conc
    cookies_a2 = {c["name"]: c for c in ctx.cookies()}
    rt_a2 = cookies_a2["Refresh"]["value"]
    assert rt_a2 != rt_a1

    # 4. Old RT-A1 replay fails with 401
    req_old = urllib.request.Request(
        f"{api_origin}/api/auth/refresh",
        data=b"{}",
        headers={"Content-Type": "application/json", "Cookie": f"Refresh={rt_a1}"},
        method="POST",
    )
    try:
        urllib.request.urlopen(req_old)
        raise AssertionError("Expected 401 on old Refresh replay")
    except urllib.error.HTTPError as err:
        assert err.code == 401

    # 5. Browser logout clears Chromium cookies and revokes RT-A2
    page.evaluate("""() => window.__HARNESS__.useSessionStore.getState().logout()""")
    page.wait_for_function("() => document !== null")
    # Wait briefly for async fetch('/api/auth/logout') keepalive to complete
    page.wait_for_timeout(150)
    assert len(ctx.cookies()) == 0, f"Expected empty cookie jar after logout, got {ctx.cookies()}"
    req_rt2 = urllib.request.Request(
        f"{api_origin}/api/auth/refresh",
        data=b"{}",
        headers={"Content-Type": "application/json", "Cookie": f"Refresh={rt_a2}"},
        method="POST",
    )
    try:
        urllib.request.urlopen(req_rt2)
        raise AssertionError("Expected 401 after logout")
    except urllib.error.HTTPError as err:
        assert err.code == 401

    # 6. Logout followed by immediate User B signin while delayed logout is still in flight -> User B cookies survive
    page.evaluate("""async () => {
      const { client, useSessionStore, useBranchStore } = window.__HARNESS__;
      const res = await client.post("/api/auth/signin", { phone: "01700000701", password: "SyntheticWeb!946" });
      useSessionStore.getState().setSessionFromAuthResponse(res.data);
      useBranchStore.setState({ currentBranchId: res.data.user.branchId });
    }""")
    ctrl("arm_delayed_logout")
    s6 = page.evaluate("""async () => {
      const { client, useSessionStore, useBranchStore } = window.__HARNESS__;
      useSessionStore.getState().logout();
      const res = await client.post("/api/auth/signin", { phone: "01700000702", password: "SyntheticWeb!946" });
      useSessionStore.getState().setSessionFromAuthResponse(res.data);
      useBranchStore.setState({ currentBranchId: res.data.user.branchId });
      return { status: res.status, at: res.data.accessToken, auth: useSessionStore.getState().isAuthenticated };
    }""")
    cookies_before_release = {c["name"]: c["value"] for c in ctx.cookies()}
    ctrl("release_delayed_logout")
    page.wait_for_timeout(100)
    cookies_b1 = {c["name"]: c["value"] for c in ctx.cookies()}
    assert cookies_b1.get("Authentication", "").startswith("web-at-web-user-b-"), f"s6={s6} before={cookies_before_release} after={cookies_b1}"

    # 7. Delayed User B refresh canceled on logout + User A login -> User A cookies remain uncorrupted in Chromium
    ctrl("expire_all_access")
    ctrl("arm_delayed_refresh")
    page.evaluate("""() => {
      window.__STALE_REFRESH_PROMISE__ = window.__HARNESS__.client.get("/api/auth/status").catch(
        (e) => ({ aborted: window.__HARNESS__.isWebScopeChangedError(e), msg: String(e) })
      );
    }""")
    page.wait_for_timeout(50)
    signin_a2 = page.evaluate("""async () => {
      const { client, useSessionStore, useBranchStore } = window.__HARNESS__;
      useSessionStore.getState().logout();
      const res = await client.post("/api/auth/signin", { phone: "01700000701", password: "SyntheticWeb!946" });
      useSessionStore.getState().setSessionFromAuthResponse(res.data);
      useBranchStore.setState({ currentBranchId: res.data.user.branchId });
      return res.data.accessToken;
    }""")
    ctrl("release_delayed_refresh")
    stale_outcome = page.evaluate("""async () => await window.__STALE_REFRESH_PROMISE__""")
    assert stale_outcome.get("aborted") is True, stale_outcome
    cookies_final = {c["name"]: c["value"] for c in ctx.cookies()}
    assert cookies_final.get("Authentication") == signin_a2, cookies_final
    status_final = page.evaluate("""async () => (await window.__HARNESS__.client.get("/api/auth/status")).data""")
    assert status_final["user"]["id"] == "web-user-a"

    # Server rotates A's refresh token, then delays successful response headers.
    # Switch directly to authenticated B; Chromium must not apply A's stale cookies.
    ctrl("expire_all_access")
    ctrl("arm_delayed_refresh_response")
    page.evaluate("""() => {
      window.__POST_ROTATION_STALE__ = window.__HARNESS__.client.get("/api/auth/status").catch(
        (e) => ({ aborted: window.__HARNESS__.isWebScopeChangedError(e), msg: String(e) })
      );
    }""")
    rotation_state = None
    for _ in range(60):
      rotation_state = ctrl("status")
      if rotation_state.get("delayedRefreshResponseReached"):
        break
      page.wait_for_timeout(25)
    assert rotation_state and rotation_state.get("delayedRefreshResponseReached"), rotation_state
    orphan_rotation = rotation_state.get("lastDelayedRefreshRotation")
    assert orphan_rotation and orphan_rotation.get("refreshToken"), rotation_state

    signin_b3 = page.evaluate("""async () => {
      const { client, useSessionStore, useBranchStore } = window.__HARNESS__;
      const res = await client.post("/api/auth/signin", { phone: "01700000702", password: "SyntheticWeb!946" });
      useSessionStore.getState().setSessionFromAuthResponse(res.data);
      useBranchStore.setState({ currentBranchId: res.data.user.branchId });
      return { accessToken: res.data.accessToken, userId: res.data.user.id };
    }""")
    assert signin_b3["userId"] == "web-user-b"
    ctrl("release_delayed_refresh_response")
    post_rotation_outcome = page.evaluate("""async () => await window.__POST_ROTATION_STALE__""")
    assert post_rotation_outcome.get("aborted") is True, post_rotation_outcome
    cookies_after_rotation = {c["name"]: c["value"] for c in ctx.cookies()}
    assert cookies_after_rotation.get("Authentication") == signin_b3["accessToken"], cookies_after_rotation
    assert cookies_after_rotation.get("Refresh") != orphan_rotation["refreshToken"], cookies_after_rotation
    assert ctrl("status").get("activeRefreshCount", 0) >= 1, "Server retains rotated-but-undelivered token; orphan-token policy is server-side"
    status_b3 = page.evaluate("""async () => (await window.__HARNESS__.client.get("/api/auth/status")).data""")
    assert status_b3["user"]["id"] == "web-user-b"
    assert errors == [], f"Unexpected browser page errors: {errors}"
    browser.close()
print("WEB_CHROMIUM_COOKIES_PASS=1")
`;

  try {
    const result = await new Promise((resolve, reject) => {
      const child = spawn("python", ["-c", pyScript, webOrigin, apiOrigin], {
        stdio: ["ignore", "pipe", "pipe"],
      });
      let stdout = "";
      let stderr = "";
      child.stdout.on("data", (chunk) => {
        stdout += chunk.toString("utf8");
      });
      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString("utf8");
      });
      child.on("error", reject);
      child.on("close", (code) => resolve({ status: code, stdout, stderr }));
    });
    assert.equal(result.status, 0, `Playwright Chromium failed:\nSTDOUT:\n${result.stdout}\nSTDERR:\n${result.stderr}`);
    assert.ok(result.stdout.includes("WEB_CHROMIUM_COOKIES_PASS=1"));
  } finally {
    await new Promise((r) => webServer.close(() => r()));
    await new Promise((r) => apiServer.close(() => r()));
  }
});
