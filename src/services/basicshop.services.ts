// Hello Khata Web Basic Shop — Authenticated ERP REST API Service (DEF-FE-005 Option B)
// All authoritative reads/writes go through ERP PostgreSQL `basicshop.*`.
// Browser-local storage holds ONLY unsent pending mutation commands with stable idempotency keys.

import { api } from '@/lib/api-client';
import type { SmeDatabase, SmeParty, SmeProduct, SmeTransaction } from '@/components/sme/types';
import { SMS_DEF_TPL } from '@/components/sme/utils';

export type BasicShopSyncState =
  | 'idle'
  | 'loading'
  | 'synced'
  | 'pending'
  | 'error'
  | 'offline';

export interface BasicShopMutationEntry {
  op: 'PUT' | 'PATCH' | 'DELETE';
  table: 'settings' | 'products' | 'parties' | 'transactions' | 'sales_items' | 'purchase_items';
  id: string;
  data?: Record<string, unknown>;
}

export interface BasicShopPendingCommand {
  idempotencyKey: string;
  businessId: string;
  createdAt: string;
  attempts: number;
  lastError?: string;
  status: 'PENDING' | 'SUBMITTING' | 'ACCEPTED' | 'REJECTED';
  batch: BasicShopMutationEntry[];
}

export interface BasicShopSnapshotPayload {
  businessId: string;
  fetchedAt: string;
  settings: {
    shop: string;
    openingCash: number;
  };
  products: Array<{
    id: string;
    name: string;
    unit: string;
    price: number;
    cost: number | null;
    low: number;
    stock: number;
    stockKnown: boolean;
    syncStatus: string;
    updatedAt: string;
  }>;
  parties: Array<{
    id: string;
    type: string;
    name: string;
    phone: string;
    balance: number;
    syncStatus: string;
    updatedAt: string;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    date: string;
    partyId: string | null;
    total: number | null;
    paid: number | null;
    amount: number | null;
    method: string | null;
    discount: number | null;
    note: string | null;
    category: string | null;
    opening: boolean;
    quick: boolean;
    refund: string | null;
    restock: boolean;
    dir: string | null;
    expected: number | null;
    counted: number | null;
    reason: string | null;
    originalSaleId: string | null;
    sourceOperationKey: string | null;
    syncStatus: string;
    createdAt: string;
    updatedAt: string;
    lines: Array<{
      pid: string;
      qty: number;
      price?: number | null;
      cost?: number | null;
      delta?: number | null;
    }>;
  }>;
}

const PENDING_KEY_PREFIX = 'hk-basicshop-pending-v1:';

function normalizeBusinessScope(businessId?: string | null): string {
  const trimmed = businessId?.trim();
  return trimmed ? trimmed : 'anonymous';
}

function getPendingStorageKey(businessId?: string | null): string {
  return `${PENDING_KEY_PREFIX}${normalizeBusinessScope(businessId)}`;
}

export function loadPendingBasicShopCommands(
  businessId?: string | null,
): BasicShopPendingCommand[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(getPendingStorageKey(businessId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const expected = normalizeBusinessScope(businessId);
    return parsed.filter(
      (item): item is BasicShopPendingCommand =>
        Boolean(item) &&
        typeof item === 'object' &&
        (item as BasicShopPendingCommand).businessId === expected &&
        typeof (item as BasicShopPendingCommand).idempotencyKey === 'string' &&
        Array.isArray((item as BasicShopPendingCommand).batch),
    );
  } catch {
    return [];
  }
}

export function savePendingBasicShopCommands(
  businessId: string | null | undefined,
  commands: BasicShopPendingCommand[],
): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }
  try {
    const key = getPendingStorageKey(businessId);
    if (commands.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(commands));
    }
  } catch {
    // Storage quota or privacy mode; keep in-memory state accurate.
  }
}

export function mapSnapshotToSmeDatabase(
  snapshot: BasicShopSnapshotPayload,
): SmeDatabase {
  const products: SmeProduct[] = snapshot.products.map((p) => ({
    id: p.id,
    name: p.name,
    unit: p.unit,
    price: p.price,
    cost: p.cost,
    low: p.low,
  }));

  const parties: SmeParty[] = snapshot.parties.map((p) => ({
    id: p.id,
    type: p.type === 'supplier' ? 'supplier' : 'customer',
    name: p.name,
    phone: p.phone || '',
  }));

  const txns: SmeTransaction[] = snapshot.transactions.map((t) => ({
    id: t.id,
    type: t.type as SmeTransaction['type'],
    date: t.date,
    partyId: t.partyId ?? undefined,
    total: t.total ?? undefined,
    paid: t.paid ?? undefined,
    amount: t.amount ?? undefined,
    method: (t.method as SmeTransaction['method']) ?? undefined,
    discount: t.discount ?? undefined,
    note: t.note ?? undefined,
    category: t.category ?? undefined,
    opening: t.opening === true,
    quick: t.quick === true,
    refund: (t.refund as SmeTransaction['refund']) ?? undefined,
    restock: t.restock === true,
    dir: (t.dir as SmeTransaction['dir']) ?? undefined,
    expected: t.expected ?? undefined,
    counted: t.counted ?? undefined,
    reason: t.reason ?? undefined,
    originalSaleId: t.originalSaleId ?? undefined,
    lines: t.lines.map((l) => ({
      pid: l.pid,
      qty: l.qty,
      price: l.price ?? undefined,
      cost: l.cost ?? undefined,
      delta: l.delta ?? undefined,
    })),
  }));

  return {
    v: 1,
    sample: false,
    settings: {
      shop: snapshot.settings.shop || 'আমার দোকান',
      openingCash: snapshot.settings.openingCash ?? 0,
    },
    products,
    parties,
    txns,
    sms: {
      balance: 0,
      autoDue: false,
      autoPay: false,
      tpl: { ...SMS_DEF_TPL },
      log: [],
      buys: [],
      optout: [],
    },
  };
}

export async function fetchBasicShopSnapshot(): Promise<BasicShopSnapshotPayload> {
  const res = await api.get<BasicShopSnapshotPayload>('/basicshop/snapshot');
  if (!res.data) {
    throw new Error('ERP returned an empty Basic Shop snapshot.');
  }
  return res.data;
}

export async function submitBasicShopMutations(
  batch: BasicShopMutationEntry[],
): Promise<{ success: boolean; processed: number }> {
  const res = await api.post<{ success: boolean; processed: number }>(
    '/basicshop/mutations',
    { batch },
  );
  return res.data ?? { success: true, processed: batch.length };
}

export function buildProductUpsertMutation(p: SmeProduct): BasicShopMutationEntry {
  return {
    op: 'PUT',
    table: 'products',
    id: p.id,
    data: {
      name: p.name,
      unit: p.unit,
      price: p.price,
      cost: p.cost,
      low: p.low,
    },
  };
}

export function buildPartyUpsertMutation(p: SmeParty): BasicShopMutationEntry {
  return {
    op: 'PUT',
    table: 'parties',
    id: p.id,
    data: {
      type: p.type,
      name: p.name,
      phone: p.phone || '',
    },
  };
}

export function buildTransactionUpsertBatch(
  t: SmeTransaction,
  idempotencyKey: string,
  lineIdFactory: () => string,
): BasicShopMutationEntry[] {
  const entries: BasicShopMutationEntry[] = [
    {
      op: 'PUT',
      table: 'transactions',
      id: t.id,
      data: {
        type: t.type,
        date: t.date,
        partyId: t.partyId ?? null,
        total: t.total ?? null,
        paid: t.paid ?? null,
        amount: t.amount ?? null,
        method: t.method ?? null,
        discount: t.discount ?? null,
        note: t.note ?? null,
        category: t.category ?? null,
        opening: t.opening ? 1 : 0,
        quick: t.quick ? 1 : 0,
        refund: t.refund ?? null,
        restock: t.restock ? 1 : 0,
        dir: t.dir ?? null,
        expected: t.expected ?? null,
        counted: t.counted ?? null,
        reason: t.reason ?? null,
        original_sale_id: t.originalSaleId ?? null,
        source_operation_key: idempotencyKey,
      },
    },
  ];

  const isPurchaseSide = t.type === 'purchase' || t.type === 'adjust';
  for (const line of t.lines ?? []) {
    entries.push({
      op: 'PUT',
      table: isPurchaseSide ? 'purchase_items' : 'sales_items',
      id: lineIdFactory(),
      data: isPurchaseSide
        ? {
            txn_id: t.id,
            pid: line.pid,
            qty: line.qty,
            cost: line.cost ?? null,
            delta: line.delta ?? null,
          }
        : {
            txn_id: t.id,
            pid: line.pid,
            qty: line.qty,
            price: line.price ?? null,
            cost: line.cost ?? null,
            delta: line.delta ?? null,
          },
    });
  }

  return entries;
}

function isPermanentRejection(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  return typeof status === 'number' && status >= 400 && status < 500 && status !== 408 && status !== 429;
}

export async function dispatchBasicShopCommand(
  businessId: string | null | undefined,
  batch: BasicShopMutationEntry[],
  idempotencyKey: string,
): Promise<{ accepted: boolean; pending: boolean; rejected: boolean; error?: string }> {
  const scopeId = normalizeBusinessScope(businessId);
  const existing = loadPendingBasicShopCommands(scopeId);
  const now = new Date().toISOString();
  const cmd: BasicShopPendingCommand = {
    idempotencyKey,
    businessId: scopeId,
    createdAt: now,
    attempts: 1,
    status: 'SUBMITTING',
    batch,
  };
  savePendingBasicShopCommands(scopeId, [
    ...existing.filter((c) => c.idempotencyKey !== idempotencyKey),
    cmd,
  ]);

  try {
    await submitBasicShopMutations(batch);
    const remaining = loadPendingBasicShopCommands(scopeId).filter(
      (c) => c.idempotencyKey !== idempotencyKey,
    );
    savePendingBasicShopCommands(scopeId, remaining);
    return { accepted: true, pending: false, rejected: false };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'ERP sync failed';
    const rejected = isPermanentRejection(err);
    const updated: BasicShopPendingCommand = {
      ...cmd,
      status: rejected ? 'REJECTED' : 'PENDING',
      lastError: message,
    };
    const next = loadPendingBasicShopCommands(scopeId)
      .filter((c) => c.idempotencyKey !== idempotencyKey)
      .concat(updated);
    savePendingBasicShopCommands(scopeId, next);
    return { accepted: false, pending: !rejected, rejected, error: message };
  }
}

export async function retryPendingBasicShopCommands(
  businessId: string | null | undefined,
): Promise<{ accepted: number; pending: number; rejected: number }> {
  const scopeId = normalizeBusinessScope(businessId);
  const queue = loadPendingBasicShopCommands(scopeId);
  let accepted = 0;
  let pending = 0;
  let rejected = 0;
  const survivors: BasicShopPendingCommand[] = [];

  for (const cmd of queue) {
    if (cmd.status === 'REJECTED') {
      rejected += 1;
      survivors.push(cmd);
      continue;
    }
    try {
      await submitBasicShopMutations(cmd.batch);
      accepted += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Retry failed';
      const perm = isPermanentRejection(err);
      if (perm) rejected += 1;
      else pending += 1;
      survivors.push({
        ...cmd,
        attempts: cmd.attempts + 1,
        status: perm ? 'REJECTED' : 'PENDING',
        lastError: message,
      });
    }
  }

  savePendingBasicShopCommands(scopeId, survivors);
  return { accepted, pending, rejected };
}
