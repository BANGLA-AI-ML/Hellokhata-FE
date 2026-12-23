import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const clean = specifier.split("?")[0];
      const base = clean.startsWith("@/")
        ? path.join(REPO_ROOT, "src", clean.slice(2))
        : clean.startsWith("./") || clean.startsWith("../")
          ? path.resolve(parentDir, clean)
          : null;
      if (base) {
        for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            return { url: pathToFileURL(candidate).href, shortCircuit: true };
          }
        }
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file:") && (url.endsWith(".ts") || url.endsWith(".tsx"))) {
      const filePath = fileURLToPath(url);
      if (!filePath.endsWith(`${path.sep}tests${path.sep}web-basic-shop-ai-v2.test.ts`)) {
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

const { createV2Transport } = await import("../src/services/ai-v2.transport.ts");
const { createV2StateClient } = await import("../src/services/ai-v2.state-client.ts");
type RecoveryTarget = import("../src/services/ai-v2.state-client.ts").RecoveryTarget;
const {
  canStartNewV2Chat,
  hasUnresolvedV2Recovery,
  loadRecovery,
  saveRecovery,
} = await import("../src/services/ai-v2.recovery.ts");

function compileAlwaysValid() {
  return () => true;
}

test("HKA-15 Web Basic Shop AI V2 transport sends x-app-mode, x-source-operation-key on CONFIRM, and recovers receipts", async () => {
  const calls: Array<{
    url: string;
    method?: string;
    headers: Record<string, string>;
    body?: BodyInit | null;
  }> = [];
  const actionId = "11111111-1111-4111-8111-111111111111";
  const requestId = "22222222-2222-4222-8222-222222222222";
  const conversationId = "33333333-3333-4333-8333-333333333333";
  const clientRequestId = "44444444-4444-4444-8444-444444444444";
  const toolCallId = "55555555-5555-4555-8555-555555555555";
  const idempotencyKey = "66666666-6666-4666-8666-666666666666";
  const operationId = "77777777-7777-4777-8777-777777777777";
  const receiptId = "88888888-8888-4888-8888-888888888888";

  const fakeFetch: typeof fetch = async (url, init) => {
    const hdrs = Object.fromEntries(new Headers(init?.headers).entries());
    calls.push({ url: String(url), method: init?.method, headers: hdrs, body: init?.body });
    const u = String(url);
    if (u.endsWith("/ai/v2/requests")) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "PENDING_ACTION",
            action: {
              actionId,
              version: 1,
              call: { toolCallId, name: "basicshop.products.create", version: "1", arguments: { name: "Miniket", unit: "kg" } },
              summary: "নতুন পণ্য Miniket যোগ করুন",
              expiresAtMs: Date.now() + 60000,
              status: "PENDING",
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes(`/ai/v2/actions/${actionId}/commands`)) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "RECEIPT",
            receipt: {
              actionId,
              actionVersion: 1,
              operationId,
              completedAtMs: Date.now(),
              status: "EXECUTED",
              result: { ok: true, id: "prod-1" },
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes(`/ai/v2/operations/by-key/`) || u.includes(`/ai/v2/receipts/${receiptId}`)) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "RECEIPT",
            receipt: {
              actionId,
              actionVersion: 1,
              operationId,
              completedAtMs: Date.now(),
              status: "EXECUTED",
              result: { ok: true },
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(null, { status: 404 });
  };

  const transport = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({
      Authorization: "Bearer test-token",
      "x-business-id": "biz-1",
      "x-branch-id": "branch-1",
      "x-app-mode": "BASIC_SHOP",
    }),
    fetch: fakeFetch,
  });

  const proposal = await transport.submit({
    contractVersion: "2.0.0",
    clientRequestId,
    input: {
      modality: "text",
      text: "Miniket চাল যোগ করো",
      language: "bn",
    },
  });
  assert.equal(proposal.status, 200);
  assert.equal(calls[0].headers["x-app-mode"], "BASIC_SHOP");

  const confirm = await transport.command({
    contractVersion: "2.0.0",
    actionId,
    expectedVersion: 1,
    idempotencyKey,
    command: "CONFIRM",
  });
  assert.equal(confirm.status, 200);
  assert.equal(calls[1].headers["x-source-operation-key"], idempotencyKey);
  assert.equal(calls[1].headers["x-app-mode"], "BASIC_SHOP");

  const byKey = await transport.recoverOperationByKey(idempotencyKey);
  assert.equal(byKey.status, 200);
  assert.ok(calls[2].url.includes(`/ai/v2/operations/by-key/${idempotencyKey}`));

  const receipt = await transport.getReceipt(receiptId);
  assert.equal(receipt.status, 200);
  assert.ok(calls[3].url.includes(`/ai/v2/receipts/${receiptId}`));
});

test("F-01/F-02 regression: preserves 409 retryable state and re-POSTs same clientRequestId on recover()", async () => {
  const clientRequestId = "4f7980fe-0e67-49ce-9596-20998facc23d";
  const requestId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const conversationId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const calls: Array<{ method: string; url: string; clientRequestId?: string }> = [];
  let postAttempt = 0;

  const fakeFetch: typeof fetch = async (url, init) => {
    const u = String(url);
    const method = init?.method ?? "GET";
    const parsedBody = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, url: u, clientRequestId: parsedBody?.clientRequestId });

    if (method === "POST" && u.endsWith("/ai/v2/requests")) {
      postAttempt += 1;
      if (postAttempt === 1) {
        return new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "AI_V2_REQUEST_FAILED",
              message: "AI_V2_REQUEST_FAILED",
              retryable: true,
            },
          }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "ANSWER",
            text: "আজকের বিক্রি ৫০০০ টাকা।",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    if (method === "GET" && u.includes(`/ai/v2/requests/by-client/${clientRequestId}`)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "AI_V2_REQUEST_FAILED",
            message: "AI_V2_REQUEST_FAILED",
            retryable: true,
          },
        }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(null, { status: 404 });
  };

  const transport = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({ "x-app-mode": "BASIC_SHOP" }),
    fetch: fakeFetch,
  });

  const states: Array<Record<string, unknown>> = [];
  const client = createV2StateClient(transport, (next) => {
    states.push(next as unknown as Record<string, unknown>);
  });

  await client.submit({
    contractVersion: "2.0.0",
    clientRequestId,
    input: {
      modality: "text",
      text: "আজকের বিক্রি কত?",
      language: "bn-BD",
    },
  });

  const afterSubmit = client.getState();
  assert.equal(afterSubmit.kind, "FAILED");
  if (afterSubmit.kind === "FAILED") {
    assert.equal(afterSubmit.code, "AI_V2_REQUEST_FAILED");
    assert.equal(afterSubmit.status, 503);
    assert.equal(afterSubmit.retryable, true);
  }

  // Simulate GET /by-client returning 409 RETRYABLE
  await client.restore({ clientRequestId });
  const afterRestore = client.getState();
  assert.equal(afterRestore.kind, "FAILED");
  if (afterRestore.kind === "FAILED") {
    assert.equal(afterRestore.code, "AI_V2_REQUEST_FAILED");
    assert.equal(afterRestore.status, 409);
    assert.equal(afterRestore.retryable, true);
  }

  // recover() must re-POST with the SAME clientRequestId instead of looping GET -> 409
  await client.recover();
  const afterRecover = client.getState();
  assert.equal(afterRecover.kind, "ANSWER");
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].clientRequestId, clientRequestId);
});

test("F-04 regression: restore({ operationKey }) recovers authoritative ERP receipt", async () => {
  const operationKey = "66666666-6666-4666-8666-666666666666";
  const actionId = "11111111-1111-4111-8111-111111111111";
  const requestId = "22222222-2222-4222-8222-222222222222";
  const conversationId = "33333333-3333-4333-8333-333333333333";
  const operationId = "77777777-7777-4777-8777-777777777777";

  const transport = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({ "x-app-mode": "BASIC_SHOP" }),
    fetch: async (url) => {
      assert.ok(String(url).includes(`/ai/v2/operations/by-key/${operationKey}`));
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "RECEIPT",
            receipt: {
              actionId,
              actionVersion: 1,
              operationId,
              completedAtMs: Date.now(),
              status: "EXECUTED",
              result: { ok: true },
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const client = createV2StateClient(transport, () => {});
  await client.restore({ operationKey });
  const state = client.getState();
  assert.equal(state.kind, "COMPLETED");
  if (state.kind === "COMPLETED") {
    assert.equal(state.receipt.operationId, operationId);
  }
});

test("F-03 regression: canStartNewV2Chat blocks New Chat while retryable request or action/operationKey is unresolved", () => {
  const clientRequestId = "4f7980fe-0e67-49ce-9596-20998facc23d";
  const actionId = "11111111-1111-4111-8111-111111111111";
  const operationKey = "66666666-6666-4666-8666-666666666666";

  // Blocked when FAILED + retryable + clientRequestId
  assert.equal(
    hasUnresolvedV2Recovery(
      { kind: "FAILED", retryable: true },
      { clientRequestId },
    ),
    true,
  );
  assert.equal(
    canStartNewV2Chat({
      busy: false,
      contextChanged: false,
      audioState: "IDLE",
      state: { kind: "FAILED", retryable: true },
      expired: false,
      recoveryTarget: { clientRequestId },
    }),
    false,
  );

  // Blocked when actionId or operationKey is unresolved
  assert.equal(
    canStartNewV2Chat({
      busy: false,
      contextChanged: false,
      audioState: "IDLE",
      state: { kind: "FAILED", retryable: false },
      expired: false,
      recoveryTarget: { actionId },
    }),
    false,
  );
  assert.equal(
    canStartNewV2Chat({
      busy: false,
      contextChanged: false,
      audioState: "IDLE",
      state: { kind: "FAILED", retryable: false },
      expired: false,
      recoveryTarget: { operationKey },
    }),
    false,
  );

  // Allowed when FAILED is terminal (retryable: false) and no action/operationKey
  assert.equal(
    canStartNewV2Chat({
      busy: false,
      contextChanged: false,
      audioState: "IDLE",
      state: { kind: "FAILED", retryable: false },
      expired: false,
      recoveryTarget: { clientRequestId },
    }),
    true,
  );
});

test("Reload-after-RETRYABLE regression: fresh state client restores pendingRequest from storage and recovers from 409", async () => {
  const store = new Map<string, string>();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };

  const clientRequestId = "4f7980fe-0e67-49ce-9596-20998facc23d";
  const requestId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const conversationId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const ctx = "user1:biz1:branch1";
  let lastSaved: RecoveryTarget | undefined;

  const transport1 = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({ "x-app-mode": "BASIC_SHOP" }),
    fetch: async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "AI_V2_REQUEST_FAILED",
            message: "AI_V2_REQUEST_FAILED",
            retryable: true,
          },
        }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      ),
  });

  const client1 = createV2StateClient(
    transport1,
    () => {},
    undefined,
    undefined,
    (target) => {
      lastSaved = target;
      saveRecovery(ctx, target);
    },
  );

  await client1.submit({
    contractVersion: "2.0.0",
    clientRequestId,
    input: { modality: "text", text: "আজকের বিক্রি কত?", language: "bn-BD" },
  });
  assert.ok(lastSaved?.pendingRequest);

  // Simulate full browser reload: loadRecovery() + brand-new createV2StateClient
  const loaded = loadRecovery(ctx);
  assert.ok(loaded?.pendingRequest);
  assert.equal(loaded?.pendingRequest?.clientRequestId, clientRequestId);

  const calls: Array<{ method: string; body?: string }> = [];
  const transport2 = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({ "x-app-mode": "BASIC_SHOP" }),
    fetch: async (url, init) => {
      const method = init?.method ?? "GET";
      calls.push({ method, body: init?.body ? String(init.body) : undefined });
      if (method === "GET") {
        return new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "AI_V2_REQUEST_FAILED",
              message: "AI_V2_REQUEST_FAILED",
              retryable: true,
            },
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "ANSWER",
            text: "আজকের বিক্রি ৫০০০ টাকা।",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const client2 = createV2StateClient(transport2, () => {});
  await client2.restore(loaded!);
  assert.equal(client2.getState().kind, "FAILED");

  // Recover on reloaded client2 re-POSTs the persisted pendingRequest with same clientRequestId
  await client2.recover();
  assert.equal(client2.getState().kind, "ANSWER");
  assert.equal(calls[1].method, "POST");
  assert.equal(JSON.parse(calls[1].body!).clientRequestId, clientRequestId);
});

test("202 PROCESSING -> worker lease expiry -> browser reload regression: preserves pendingRequest on 202, recovers 409 WORKER_LEASE_EXPIRED, and re-POSTs same clientRequestId", async () => {
  const store = new Map<string, string>();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };

  const clientRequestId = "4f7980fe-0e67-49ce-9596-20998facc23d";
  const requestId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const conversationId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const ctx = "user1:biz1:branch1";
  let savedTarget: RecoveryTarget | undefined;

  // 1. Initial submit returns 202 PROCESSING
  const transport1 = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({ "x-app-mode": "BASIC_SHOP" }),
    fetch: async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            kind: "PROCESSING",
            requestId,
            conversationId,
          },
        }),
        {
          status: 202,
          headers: { "Content-Type": "application/json", "Retry-After": "2" },
        },
      ),
  });

  const client1 = createV2StateClient(
    transport1,
    () => {},
    undefined,
    undefined,
    (target) => {
      savedTarget = target;
      saveRecovery(ctx, target);
    },
  );

  await client1.submit({
    contractVersion: "2.0.0",
    clientRequestId,
    input: { modality: "text", text: "স্টক কত আছে?", language: "bn-BD" },
  });

  assert.equal(client1.getState().kind, "PROCESSING");
  assert.equal(savedTarget?.requestId, requestId);
  assert.equal(savedTarget?.clientRequestId, clientRequestId);
  assert.ok(savedTarget?.pendingRequest);

  // 2. Simulate full browser reload from sessionStorage
  const loaded = loadRecovery(ctx);
  assert.ok(loaded?.pendingRequest);
  assert.equal(loaded?.requestId, requestId);
  assert.equal(loaded?.clientRequestId, clientRequestId);

  // 3. Reloaded client calls restore(loaded) -> GET /requests/:requestId returns 409 WORKER_LEASE_EXPIRED (retryable: true)
  const calls: Array<{ method: string; url: string; body?: string }> = [];
  const transport2 = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({ "x-app-mode": "BASIC_SHOP" }),
    fetch: async (url, init) => {
      const method = init?.method ?? "GET";
      const u = String(url);
      calls.push({ method, url: u, body: init?.body ? String(init.body) : undefined });
      if (method === "GET" && u.includes(`/ai/v2/requests/${requestId}`)) {
        return new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "WORKER_LEASE_EXPIRED",
              message: "WORKER_LEASE_EXPIRED",
              retryable: true,
            },
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        );
      }
      if (method === "POST" && u.endsWith("/ai/v2/requests")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              contractVersion: "2.0.0",
              requestId,
              conversationId,
              kind: "ANSWER",
              text: "চাল ৪৫ কেজি আছে।",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    },
  });

  const client2 = createV2StateClient(transport2, () => {});
  await client2.restore(loaded!);
  const afterRestore = client2.getState();
  assert.equal(afterRestore.kind, "FAILED");
  if (afterRestore.kind === "FAILED") {
    assert.equal(afterRestore.code, "WORKER_LEASE_EXPIRED");
    assert.equal(afterRestore.status, 409);
    assert.equal(afterRestore.retryable, true);
  }

  // 4. recover() re-POSTs exact pendingRequest with same clientRequestId -> 200 ANSWER
  await client2.recover();
  const afterRecover = client2.getState();
  assert.equal(afterRecover.kind, "ANSWER");
  assert.equal(calls[1].method, "POST");
  const replayed = JSON.parse(calls[1].body!);
  assert.equal(replayed.clientRequestId, clientRequestId);
  assert.equal(replayed.input.text, "স্টক কত আছে?");
});

test("R1-05 Basic Shop 20-tool lifecycle: sales.return EDIT -> CONFIRM -> authoritative RECEIPT with originalSaleId, and REJECT", async () => {
  const requestId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const conversationId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  const actionId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  const seenHeaders: Array<Record<string, string>> = [];
  const seenCommands: Array<{ command: string; expectedVersion: number }> = [];

  const transport = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({
      "x-app-mode": "BASIC_SHOP",
      "x-business-id": "biz-bs-1",
    }),
    fetch: async (_url, init) => {
      const hdrs = (init?.headers ?? {}) as Record<string, string>;
      seenHeaders.push(hdrs);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (body?.command) {
        seenCommands.push({
          command: body.command,
          expectedVersion: body.expectedVersion,
        });
      }
      if (body?.command === "EDIT") {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              contractVersion: "2.0.0",
              requestId,
              conversationId,
              kind: "PENDING_ACTION",
              action: {
                actionId,
                version: 2,
                call: {
                  toolCallId: "ffffffff-ffff-4fff-8fff-ffffffffffff",
                  name: "basicshop.sales.return",
                  version: "1",
                  arguments: body.arguments,
                },
                summary: "Return 1 against txn-orig-sale-1",
                expiresAtMs: Date.now() + 60_000,
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (body?.command === "CONFIRM") {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              contractVersion: "2.0.0",
              requestId,
              conversationId,
              kind: "RECEIPT",
              receipt: {
                receiptId: "rcpt-1",
                operationId: "op-1",
                actionId,
                actionVersion: 2,
                status: "EXECUTED",
                summary: "Sales return recorded against txn-orig-sale-1",
                result: {
                  entityType: "sales_return",
                  transactionId: "txn-ret-1",
                  originalSaleId: "txn-orig-sale-1",
                  applied: true,
                },
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "PENDING_ACTION",
            action: {
              actionId,
              version: 1,
              call: {
                toolCallId: "ffffffff-ffff-4fff-8fff-ffffffffffff",
                name: "basicshop.sales.return",
                version: "1",
                arguments: {
                  originalSaleId: "txn-orig-sale-1",
                  items: [{ productId: "prod-rice", qty: 2, unitPrice: 80 }],
                },
              },
              summary: "Return 2 against txn-orig-sale-1",
              expiresAtMs: Date.now() + 60_000,
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const client = createV2StateClient(transport, () => {});
  await client.submit({
    contractVersion: "2.0.0",
    clientRequestId: "11111111-1111-4111-8111-111111111111",
    conversationId,
    input: {
      modality: "text",
      text: "txn-orig-sale-1 থেকে prod-rice ২ কেজি ফেরত",
      language: "bn-BD",
    },
  });
  assert.equal(client.getState().kind, "ACTION_REVIEW");

  await client.edit(
    {
      originalSaleId: "txn-orig-sale-1",
      items: [{ productId: "prod-rice", qty: 1, unitPrice: 80 }],
    },
    "22222222-2222-4222-8222-222222222222",
  );
  assert.equal(client.getState().kind, "ACTION_REVIEW");

  await client.confirm("33333333-3333-4333-8333-333333333333");
  const finalState = client.getState();
  assert.equal(finalState.kind, "COMPLETED");
  if (finalState.kind === "COMPLETED") {
    assert.equal(finalState.receipt.status, "EXECUTED");
    assert.equal(finalState.receipt.result?.originalSaleId, "txn-orig-sale-1");
  }
  assert.deepEqual(seenCommands, [
    { command: "EDIT", expectedVersion: 1 },
    { command: "CONFIRM", expectedVersion: 2 },
  ]);
  assert.equal(seenHeaders[2]["x-app-mode"], "BASIC_SHOP");
  assert.ok(seenHeaders[2]["x-source-operation-key"]);
});

test("R1-05 Web REJECT runtime lifecycle: transitions ACTION_REVIEW -> ACTION_CLOSED (NOT_EXECUTED) without mutation", async () => {
  const requestId = "77777777-7777-4777-8777-777777777777";
  const conversationId = "88888888-8888-4888-8888-888888888888";
  const actionId = "99999999-9999-4999-8999-999999999999";
  const seenCommands: string[] = [];

  const transport = createV2Transport({
    baseUrl: "https://erp.test/api",
    compile: compileAlwaysValid,
    headers: () => ({
      "x-app-mode": "BASIC_SHOP",
      "x-business-id": "biz-bs-1",
    }),
    fetch: async (_url, init) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (body?.command) {
        seenCommands.push(body.command);
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              contractVersion: "2.0.0",
              requestId,
              conversationId,
              kind: "ACTION_TERMINAL",
              outcome: {
                actionId,
                actionVersion: 1,
                executionOutcome: "NOT_EXECUTED",
                summary: "Proposal rejected by user.",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            contractVersion: "2.0.0",
            requestId,
            conversationId,
            kind: "PENDING_ACTION",
            action: {
              actionId,
              version: 1,
              call: {
                toolCallId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab",
                name: "basicshop.expenses.create",
                version: "1",
                arguments: { amount: 500, category: "utility" },
              },
              summary: "Expense 500",
              expiresAtMs: Date.now() + 60_000,
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const client = createV2StateClient(transport, () => {});
  await client.submit({
    contractVersion: "2.0.0",
    clientRequestId: "12121212-1212-4121-8121-121212121212",
    conversationId,
    input: { modality: "text", text: "বিদ্যুৎ বিল ৫০০ টাকা", language: "bn-BD" },
  });
  assert.equal(client.getState().kind, "ACTION_REVIEW");

  await client.reject("13131313-1313-4131-8131-131313131313");
  const rejectedState = client.getState();
  assert.equal(rejectedState.kind, "ACTION_CLOSED");
  if (rejectedState.kind === "ACTION_CLOSED") {
    assert.equal(rejectedState.outcome.executionOutcome, "NOT_EXECUTED");
  }
  assert.deepEqual(seenCommands, ["REJECT"]);
  assert.equal(
    canStartNewV2Chat({
      busy: false,
      contextChanged: false,
      audioState: "IDLE",
      state: rejectedState,
      expired: false,
      recoveryTarget: undefined,
    }),
    true,
  );
});

test("R1-05 Web 20-tool canonical coverage: 10 READ + 8 C-005 financial mutations + 2 C-004 catalog upserts", async () => {
  const readTools = [
    "basicshop.products.search",
    "basicshop.parties.search",
    "basicshop.parties.ledger",
    "basicshop.transactions.list",
    "basicshop.sync.status",
    "basicshop.reports.sales",
    "basicshop.reports.dues",
    "basicshop.reports.cashbox",
    "basicshop.inventory.low_stock",
    "basicshop.audit.gaps",
  ];
  const mutationTools: Array<{ name: string; args: Record<string, unknown> }> = [
    { name: "basicshop.sales.create", args: { items: [{ productId: "prod-rice", qty: 1 }] } },
    { name: "basicshop.purchases.create", args: { items: [{ productId: "prod-rice", qty: 2 }] } },
    { name: "basicshop.khata.due", args: { partyId: "cust-rahim", amount: 100 } },
    { name: "basicshop.khata.payment", args: { partyId: "cust-rahim", direction: "payin", amount: 50 } },
    { name: "basicshop.expenses.create", args: { amount: 200, category: "rent" } },
    { name: "basicshop.cashbox.draw", args: { amount: 150, dir: "out" } },
    { name: "basicshop.sales.return", args: { originalSaleId: "txn-1", items: [{ productId: "prod-rice", qty: 1 }] } },
    { name: "basicshop.dayclose.record", args: { counted: 950 } },
    { name: "basicshop.products.upsert", args: { name: "চাল", unit: "kg", price: 80 } },
    { name: "basicshop.parties.upsert", args: { type: "customer", name: "রহিম" } },
  ];
  assert.equal(readTools.length + mutationTools.length, 20);

  for (const toolName of readTools) {
    const requestId = crypto.randomUUID();
    const conversationId = crypto.randomUUID();
    const transport = createV2Transport({
      baseUrl: "https://erp.test/api",
      compile: compileAlwaysValid,
      headers: () => ({ "x-app-mode": "BASIC_SHOP", "x-business-id": "biz-bs-1" }),
      fetch: async () =>
        new Response(
          JSON.stringify({
            success: true,
            data: {
              contractVersion: "2.0.0",
              requestId,
              conversationId,
              kind: "ANSWER",
              text: `${toolName}: OK`,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    });
    const client = createV2StateClient(transport, () => {});
    await client.submit({
      contractVersion: "2.0.0",
      clientRequestId: crypto.randomUUID(),
      conversationId,
      input: { modality: "text", text: `Run ${toolName}`, language: "bn-BD" },
    });
    assert.equal(client.getState().kind, "ANSWER");
  }

  for (const { name, args } of mutationTools) {
    const requestId = crypto.randomUUID();
    const conversationId = crypto.randomUUID();
    const actionId = crypto.randomUUID();
    const seenHeaders: Array<Record<string, string>> = [];
    const transport = createV2Transport({
      baseUrl: "https://erp.test/api",
      compile: compileAlwaysValid,
      headers: () => ({ "x-app-mode": "BASIC_SHOP", "x-business-id": "biz-bs-1" }),
      fetch: async (_url, init) => {
        seenHeaders.push((init?.headers ?? {}) as Record<string, string>);
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        if (body?.command === "CONFIRM") {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                contractVersion: "2.0.0",
                requestId,
                conversationId,
                kind: "RECEIPT",
                receipt: {
                  receiptId: `rcpt-${name}`,
                  operationId: `op-${name}`,
                  actionId,
                  actionVersion: 1,
                  status: "EXECUTED",
                  summary: `${name} executed`,
                  result: { applied: true, ...(name === "basicshop.sales.return" ? { originalSaleId: "txn-1" } : {}) },
                },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              contractVersion: "2.0.0",
              requestId,
              conversationId,
              kind: "PENDING_ACTION",
              action: {
                actionId,
                version: 1,
                call: { toolCallId: crypto.randomUUID(), name, version: "1", arguments: args },
                summary: `Proposal for ${name}`,
                expiresAtMs: Date.now() + 60_000,
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    });
    const client = createV2StateClient(transport, () => {});
    await client.submit({
      contractVersion: "2.0.0",
      clientRequestId: crypto.randomUUID(),
      conversationId,
      input: { modality: "text", text: `Propose ${name}`, language: "bn-BD" },
    });
    assert.equal(client.getState().kind, "ACTION_REVIEW");
    await client.confirm(crypto.randomUUID());
    assert.equal(client.getState().kind, "COMPLETED");
    assert.equal(seenHeaders[1]["x-app-mode"], "BASIC_SHOP");
    assert.ok(seenHeaders[1]["x-source-operation-key"]);
  }
});
