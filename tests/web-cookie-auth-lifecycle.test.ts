import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import axiosPkg from "axios";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function resolveTsFile(basePath: string): string | null {
  for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    if (fs.existsSync(basePath + ext)) return basePath + ext;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "sonner") {
      return { url: "mock://sonner", shortCircuit: true };
    }
    let resolvedPath: string | null = null;
    if (specifier.startsWith("@/")) {
      resolvedPath = resolveTsFile(path.join(repoRoot, "src", specifier.slice(2)));
    } else if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const direct = path.resolve(parentDir, specifier);
      if (!fs.existsSync(direct) || fs.statSync(direct).isDirectory()) {
        resolvedPath = resolveTsFile(direct);
      } else {
        resolvedPath = direct;
      }
    }
    if (resolvedPath) {
      return { url: pathToFileURL(resolvedPath).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "mock://sonner") {
      return {
        format: "module",
        source: `export const toast = { error: () => {}, success: () => {} };`,
        shortCircuit: true,
      };
    }
    if (url.startsWith("file:") && (url.endsWith(".ts") || url.endsWith(".tsx"))) {
      const filePath = fileURLToPath(url);
      if (!filePath.endsWith(`${path.sep}tests${path.sep}web-cookie-auth-lifecycle.test.ts`)) {
        const source = fs.readFileSync(filePath, "utf8");
        const transpiled = ts.transpileModule(source, {
          fileName: filePath,
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
          },
        });
        return {
          format: "module",
          source: transpiled.outputText,
          shortCircuit: true,
        };
      }
    }
    return nextLoad(url, context);
  },
});

const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => mem.set(k, v),
  removeItem: (k: string) => mem.delete(k),
};

const { default: client, isWebScopeChangedError } = await import("../src/lib/axios.ts");
const { useSessionStore } = await import("../src/stores/sessionStore.ts");
const { useBranchStore } = await import("../src/stores/branchStore.ts");

function loginWeb(opts: { userId: string; businessId: string; branchId: string; token: string }) {
  useSessionStore.getState().setSessionFromAuthResponse({
    success: true,
    message: "ok",
    accessToken: opts.token,
    user: {
      id: opts.userId,
      branchId: opts.branchId,
      name: `User ${opts.userId}`,
      phone: "01700000000",
      role: "owner",
    },
    business: {
      id: opts.businessId,
      name: `Biz ${opts.businessId}`,
      logo: null,
      currency: "BDT",
      type: "basic-shop",
    },
  });
  useBranchStore.setState({ currentBranchId: opts.branchId });
}

function makeRes(config: any, status: number, data: any) {
  return { data, status, statusText: String(status), headers: {}, config };
}

function makeStatusErr(config: any, status: number, data: any) {
  const err = new Error(`Status ${status}`) as any;
  err.config = config;
  err.response = makeRes(config, status, data);
  err.isAxiosError = true;
  return err;
}

test("Web FE cookie-backed refresh retries once on same session/branch and blocks stale replay across logout+relogin, user/business/branch switches, and post-refresh race", async () => {
  const origGlobalAdapter = axiosPkg.defaults.adapter;
  try {
    // 1. Same-scope cookie refresh (no accessToken in body)
    useSessionStore.getState().logout();
    loginWeb({ userId: "u1", businessId: "b1", branchId: "br1", token: "web-tok-1" });
    let apiCalls = 0;
    let refreshCalls = 0;

    axiosPkg.defaults.adapter = async (config) => {
      refreshCalls += 1;
      assert.equal(config.withCredentials, true);
      return makeRes(config, 200, { ok: true });
    };
    client.defaults.adapter = async (config) => {
      apiCalls += 1;
      if (apiCalls === 1) throw makeStatusErr(config, 401, { message: "Expired" });
      return makeRes(config, 200, { ok: true });
    };

    const okRes = await client.get("/api/dashboard/stats");
    assert.equal(okRes.status, 200);
    assert.equal(apiCalls, 2);
    assert.equal(refreshCalls, 1);

    // 2. Logout + re-login as SAME user/business during refresh -> epoch blocks replay & overwrite
    const oldEpoch = useSessionStore.getState().sessionEpoch;
    let reloginCalls = 0;
    axiosPkg.defaults.adapter = async (config) => {
      useSessionStore.getState().logout();
      loginWeb({ userId: "u1", businessId: "b1", branchId: "br1", token: "web-tok-2" });
      return makeRes(config, 200, { accessToken: "web-stale-1" });
    };
    client.defaults.adapter = async (config) => {
      reloginCalls += 1;
      throw makeStatusErr(config, 401, { message: "Expired" });
    };
    await assert.rejects(() => client.get("/api/items"), isWebScopeChangedError);
    assert.equal(reloginCalls, 1);
    assert.notEqual(useSessionStore.getState().sessionEpoch, oldEpoch);
    assert.equal(useSessionStore.getState().token, "web-tok-2");

    // 3. Interleaved A1 -> switch B -> B1 -> A2 joins A1 (Map isolation, both complete cleanly)
    useSessionStore.getState().logout();
    loginWeb({ userId: "uA", businessId: "bA", branchId: "brA", token: "tok-A" });
    let refreshA = 0;
    let refreshB = 0;
    let relA!: (d: any) => void;
    let relB!: (d: any) => void;
    const gateA = new Promise((r) => { relA = r; });
    const gateB = new Promise((r) => { relB = r; });
    let bCalls = 0;

    axiosPkg.defaults.adapter = async (config) => {
      if (refreshA === 0) {
        refreshA += 1;
        return gateA.then((d) => makeRes(config, 200, d));
      }
      refreshB += 1;
      return gateB.then((d) => makeRes(config, 200, d));
    };
    client.defaults.adapter = async (config) => {
      if (String(config.url).includes("/api/a")) {
        throw makeStatusErr(config, 401, { message: "Expired" });
      }
      bCalls += 1;
      if (bCalls === 1) throw makeStatusErr(config, 401, { message: "Expired" });
      return makeRes(config, 200, { ok: "B" });
    };

    const pA1 = client.get("/api/a1");
    const pA2 = client.get("/api/a2");
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(refreshA, 1);

    loginWeb({ userId: "uB", businessId: "bB", branchId: "brB", token: "tok-B" });
    const pB1 = client.get("/api/b1");
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(refreshB, 1);

    relA({ accessToken: "tok-A-rot" });
    await assert.rejects(() => pA1, isWebScopeChangedError);
    await assert.rejects(() => pA2, isWebScopeChangedError);
    assert.equal(useSessionStore.getState().token, "tok-B");

    relB({ accessToken: "tok-B-rot" });
    const resB = await pB1;
    assert.equal(resB.status, 200);
    assert.equal(bCalls, 2);
    assert.equal(useSessionStore.getState().token, "tok-B-rot");

    // 4. Post-refresh / pre-adapter branch switch aborts at final dispatch boundary
    let preAdapterCalls = 0;
    axiosPkg.defaults.adapter = async (config) =>
      makeRes(config, 200, { accessToken: "tok-B-rot2" });
    client.defaults.adapter = async (config) => {
      preAdapterCalls += 1;
      throw makeStatusErr(config, 401, { message: "Expired" });
    };
    await assert.rejects(
      () =>
        client.post(
          "/api/branch-bound",
          { x: 1 },
          {
            transformRequest: [
              (data) => {
                if (useSessionStore.getState().token === "tok-B-rot2") {
                  useBranchStore.setState({ currentBranchId: "brB-other" });
                }
                return JSON.stringify(data);
              },
            ],
          },
        ),
      isWebScopeChangedError,
    );
    assert.equal(preAdapterCalls, 1);

    // 5. Auth endpoints never trigger refresh loop
    let authEndpointCalls = 0;
    client.defaults.adapter = async (config) => {
      authEndpointCalls += 1;
      assert.equal(String(config.url).includes("/api/auth/signin"), true);
      throw makeStatusErr(config, 401, { message: "Invalid credentials" });
    };
    await assert.rejects(() => client.post("/api/auth/signin", {}), /Status 401/);
    assert.equal(authEndpointCalls, 1);
  } finally {
    axiosPkg.defaults.adapter = origGlobalAdapter;
  }
});
