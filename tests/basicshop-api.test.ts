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
    if (specifier === "@/lib/api-client") {
      return { url: "mock://api-client", shortCircuit: true };
    }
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
    if (url === "mock://api-client") {
      return {
        format: "module",
        shortCircuit: true,
        source: `export const api = { get: async () => ({ success: true, data: null }), post: async () => ({ success: true, data: { success: true, processed: 1 } }) };`,
      };
    }
    if (url.startsWith("file:") && (url.endsWith(".ts") || url.endsWith(".tsx"))) {
      const filePath = fileURLToPath(url);
      if (!filePath.endsWith(`${path.sep}tests${path.sep}basicshop-api.test.ts`)) {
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
          shortCircuit: true,
          source: transpiled.outputText,
        };
      }
    }
    return nextLoad(url, context);
  },
});

const mem = new Map<string, string>();
(globalThis as Record<string, unknown>).window = {};
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => mem.set(k, v),
  removeItem: (k: string) => mem.delete(k),
};

const {
  buildPartyUpsertMutation,
  buildProductUpsertMutation,
  buildTransactionUpsertBatch,
  loadPendingBasicShopCommands,
  mapSnapshotToSmeDatabase,
  savePendingBasicShopCommands,
} = await import("../src/services/basicshop.services.ts");

test("DEF-FE-005: mapSnapshotToSmeDatabase maps authoritative ERP snapshot to Web Basic Shop state", () => {
  const db = mapSnapshotToSmeDatabase({
    businessId: "biz-1",
    fetchedAt: "2026-12-23T00:00:00.000Z",
    settings: { shop: "ERP Shop", openingCash: 500 },
    products: [
      {
        id: "p1",
        name: "Rice",
        unit: "kg",
        price: 80,
        cost: 65,
        low: 5,
        stock: 10,
        stockKnown: true,
        syncStatus: "synced",
        updatedAt: "2026-12-23T00:00:00.000Z",
      },
    ],
    parties: [
      {
        id: "c1",
        type: "customer",
        name: "Rahim",
        phone: "01700000000",
        balance: 100,
        syncStatus: "synced",
        updatedAt: "2026-12-23T00:00:00.000Z",
      },
    ],
    transactions: [
      {
        id: "t1",
        type: "sale",
        date: "2026-12-23",
        partyId: "c1",
        total: 160,
        paid: 60,
        amount: null,
        method: "cash",
        discount: 0,
        note: null,
        category: null,
        opening: false,
        quick: false,
        refund: null,
        restock: false,
        dir: null,
        expected: null,
        counted: null,
        reason: null,
        originalSaleId: null,
        sourceOperationKey: "idem-1",
        syncStatus: "synced",
        createdAt: "2026-12-23T00:00:00.000Z",
        updatedAt: "2026-12-23T00:00:00.000Z",
        lines: [{ pid: "p1", qty: 2, price: 80, cost: 65, delta: 0 }],
      },
    ],
  });

  assert.equal(db.settings.shop, "ERP Shop");
  assert.equal(db.settings.openingCash, 500);
  assert.equal(db.products.length, 1);
  assert.equal(db.parties.length, 1);
  assert.equal(db.txns.length, 1);
  assert.equal(db.txns[0].lines?.[0].price, 80);
});

test("DEF-FE-005: buildTransactionUpsertBatch attaches stable source_operation_key and routes sale vs purchase items", () => {
  let seq = 0;
  const batch = buildTransactionUpsertBatch(
    {
      id: "txn-sale-1",
      type: "sale",
      date: "2026-12-23",
      partyId: "c1",
      total: 160,
      paid: 160,
      method: "cash",
      lines: [{ pid: "p1", qty: 2, price: 80, cost: 65 }],
    },
    "stable-op-key-123",
    () => `line-${++seq}`,
  );
  assert.equal(batch[0].table, "transactions");
  assert.equal(batch[0].data?.source_operation_key, "stable-op-key-123");
  assert.equal(batch[1].table, "sales_items");

  const purchaseBatch = buildTransactionUpsertBatch(
    {
      id: "txn-pur-1",
      type: "purchase",
      date: "2026-12-23",
      total: 500,
      paid: 500,
      lines: [{ pid: "p1", qty: 5, cost: 100 }],
    },
    "stable-op-key-456",
    () => `line-${++seq}`,
  );
  assert.equal(purchaseBatch[1].table, "purchase_items");
  assert.equal(buildProductUpsertMutation({ id: "p1", name: "Rice", unit: "kg", price: 80, cost: 65, low: 5 }).table, "products");
  assert.equal(buildPartyUpsertMutation({ id: "c1", type: "customer", name: "Rahim", phone: "" }).table, "parties");
});

test("DEF-FE-005: pending command queue is strictly scoped by businessId", () => {
  mem.clear();
  savePendingBasicShopCommands("biz-a", [
    {
      idempotencyKey: "k-a",
      businessId: "biz-a",
      createdAt: "2026-12-23T00:00:00.000Z",
      attempts: 1,
      status: "PENDING",
      batch: [],
    },
  ]);
  assert.equal(loadPendingBasicShopCommands("biz-a").length, 1);
  assert.equal(loadPendingBasicShopCommands("biz-b").length, 0);
  savePendingBasicShopCommands("biz-a", []);
  assert.equal(loadPendingBasicShopCommands("biz-a").length, 0);
});

test("WEB-P0-02: originalSaleId round-trips through snapshot mapping and mutation serialization", () => {
  const db = mapSnapshotToSmeDatabase({
    businessId: "biz-1",
    fetchedAt: "2026-12-23T00:00:00.000Z",
    settings: { shop: "ERP Shop", openingCash: 0 },
    products: [],
    parties: [],
    transactions: [
      {
        id: "ret-1",
        type: "return",
        date: "2026-12-23",
        partyId: "c1",
        total: 100,
        paid: null,
        amount: 100,
        method: "cash",
        discount: null,
        note: "Damaged item",
        category: null,
        opening: false,
        quick: false,
        refund: "cash",
        restock: true,
        dir: null,
        expected: null,
        counted: null,
        reason: null,
        originalSaleId: "sale-orig-1",
        sourceOperationKey: "txn:ret-1",
        syncStatus: "synced",
        createdAt: "2026-12-23T00:00:00.000Z",
        updatedAt: "2026-12-23T00:00:00.000Z",
        lines: [{ pid: "p1", qty: 1, price: 100, cost: null, delta: null }],
      },
      {
        id: "ret-2",
        type: "return",
        date: "2026-12-23",
        partyId: null,
        total: 50,
        paid: null,
        amount: 50,
        method: "cash",
        discount: null,
        note: null,
        category: null,
        opening: false,
        quick: false,
        refund: "cash",
        restock: false,
        dir: null,
        expected: null,
        counted: null,
        reason: null,
        originalSaleId: "sale-orig-2",
        sourceOperationKey: "txn:ret-2",
        syncStatus: "synced",
        createdAt: "2026-12-23T00:00:00.000Z",
        updatedAt: "2026-12-23T00:00:00.000Z",
        lines: [],
      },
    ],
  });

  assert.equal(db.txns[0].originalSaleId, "sale-orig-1");
  assert.equal(db.txns[0].restock, true);
  assert.equal(db.txns[1].originalSaleId, "sale-orig-2");
  assert.equal(db.txns[1].restock, false);

  let seq = 0;
  const retBatch = buildTransactionUpsertBatch(
    db.txns[0],
    "txn:ret-1",
    () => `ret-line-${++seq}`,
  );
  assert.equal(retBatch[0].table, "transactions");
  assert.equal(retBatch[0].data?.original_sale_id, "sale-orig-1");
  assert.equal(retBatch[0].data?.restock, 1);

  const nonRestockBatch = buildTransactionUpsertBatch(
    db.txns[1],
    "txn:ret-2",
    () => `ret-line-${++seq}`,
  );
  assert.equal(nonRestockBatch[0].data?.original_sale_id, "sale-orig-2");
  assert.equal(nonRestockBatch[0].data?.restock, 0);
});
