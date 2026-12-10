import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
const { resolveDashboardAccessState } = await import(
  new URL("../src/lib/dashboard-auth-guard.ts", import.meta.url).href
);

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

test("resolveDashboardAccessState handles loading, unauthenticated, and authenticated states without premature redirects", () => {
  // Unmounted SSR / pre-mount -> loading
  assert.equal(
    resolveDashboardAccessState({ mounted: false, isLoading: true, isAuthenticated: false }),
    "loading",
  );
  assert.equal(
    resolveDashboardAccessState({ mounted: false, isLoading: false, isAuthenticated: false }),
    "loading",
  );
  assert.equal(
    resolveDashboardAccessState({ mounted: false, isLoading: false, isAuthenticated: true }),
    "loading",
  );

  // Mounted but session still hydrating -> loading (must NOT redirect yet)
  assert.equal(
    resolveDashboardAccessState({ mounted: true, isLoading: true, isAuthenticated: false }),
    "loading",
  );

  // Mounted + hydration complete + unauthenticated -> redirect_login
  assert.equal(
    resolveDashboardAccessState({ mounted: true, isLoading: false, isAuthenticated: false }),
    "redirect_login",
  );

  // Mounted + authenticated -> authenticated (even if isLoading flips later)
  assert.equal(
    resolveDashboardAccessState({ mounted: true, isLoading: false, isAuthenticated: true }),
    "authenticated",
  );
});

test("DashboardLayout does not invoke router navigation during render", () => {
  const layoutSource = fs.readFileSync(
    path.join(REPO_ROOT, "src/app/(dashboard)/layout.tsx"),
    "utf8",
  );

  assert.equal(
    layoutSource.includes("return router.push("),
    false,
    "DashboardLayout must not call router.push() during render",
  );
  assert.match(layoutSource, /useEffect\(\(\)\s*=>\s*\{[\s\S]*?accessState\s*===\s*['"]redirect_login['"][\s\S]*?router\.replace\(['"]\/login['"]\)/);
  assert.match(layoutSource, /resolveDashboardAccessState/);
});
