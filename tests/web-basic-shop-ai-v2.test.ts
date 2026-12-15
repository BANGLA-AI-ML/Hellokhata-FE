import test from "node:test";
import assert from "node:assert/strict";
import { createV2Transport } from "../src/services/ai-v2.transport.ts";

function compileAlwaysValid() {
  return () => true;
}

test("HKA-15 Web Basic Shop AI V2 transport sends x-app-mode, x-source-operation-key on CONFIRM, and recovers receipts", async () => {
  const calls = [];
  const actionId = "11111111-1111-4111-8111-111111111111";
  const requestId = "22222222-2222-4222-8222-222222222222";
  const conversationId = "33333333-3333-4333-8333-333333333333";
  const clientRequestId = "44444444-4444-4444-8444-444444444444";
  const toolCallId = "55555555-5555-4555-8555-555555555555";
  const idempotencyKey = "66666666-6666-4666-8666-666666666666";
  const operationId = "77777777-7777-4777-8777-777777777777";
  const receiptId = "88888888-8888-4888-8888-888888888888";

  const fakeFetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, headers: init?.headers, body: init?.body });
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
    text: "Miniket চাল যোগ করো",
    language: "bn-BD",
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
