// Hello Khata SME Store - Zustand Store backed by SQLite Database
// সরাসরি SQLite ডাটাবেজ নির্ভর স্টেট ও স্টোর ম্যানেজমেন্ট

'use client';

import React, { useEffect } from 'react';
import { create } from 'zustand';
import { useRouter, usePathname } from 'next/navigation';
import { useSessionStore } from '@/stores/sessionStore';
import {
  SmeProduct,
  SmeParty,
  SmeTransaction,
  SmeDatabase,
  SmeCartItem,
  SmeView,
  SmeSheetType,
  SmeToastState,
  ToastAction,
  SmePaymentMethod,
  SmsLogEntry,
  AiMessage,
  AiParsedCommand,
  AiParsedItem,
} from './types';
import {
  uid,
  sum,
  norm,
  num,
  money,
  poss,
  bn,
  daysSince,
  guessCat,
  guessUnit,
  validPhone,
  smsParts,
  isNight,
  nextMorning,
  smsBadWords,
  SMS_DEF_TPL,
  SMS_PACKS,
  qtyNum,
} from './utils';
import {
  createSeedData,
} from './sqlite';
import {
  buildPartyUpsertMutation,
  buildProductUpsertMutation,
  buildTransactionUpsertBatch,
  dispatchBasicShopCommand,
  fetchBasicShopSnapshot,
  loadPendingBasicShopCommands,
  mapSnapshotToSmeDatabase,
  retryPendingBasicShopCommands,
  type BasicShopMutationEntry,
  type BasicShopSyncState,
} from '@/services/basicshop.services';

const makeOpKey = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : uid();

// Authoritative ERP-backed write helpers (DEF-FE-005 Option B).
// Local sql.js / IndexedDB is preserved read-only and never written by store mutations.
const erpSync = (
  scopeId: string | null | undefined,
  batch: BasicShopMutationEntry[],
  opKey: string = makeOpKey(),
  onResult?: (res: { accepted: boolean; pending: boolean; rejected: boolean; error?: string }) => void,
) => {
  void dispatchBasicShopCommand(scopeId, batch, opKey).then((res) => {
    const remaining = loadPendingBasicShopCommands(scopeId).length;
    useSmeStore.setState({
      pendingCount: remaining,
      syncState: res.accepted
        ? remaining > 0
          ? 'pending'
          : 'synced'
        : res.rejected
          ? 'error'
          : 'pending',
      syncError: res.accepted ? null : res.error ?? null,
    });
    onResult?.(res);
  });
};

const prepareParty = (
  db: SmeDatabase,
  name: string,
  type: 'customer' | 'supplier',
): { partyId: string; newParty: SmeParty | null; party: SmeParty } => {
  const trimmed = name.trim();
  const n = norm(trimmed);
  const existing = db.parties.find(
    (p) => p.type === type && (norm(p.name) === n || norm(p.name).startsWith(n)),
  );
  if (existing) {
    return { partyId: existing.id, newParty: null, party: existing };
  }
  const newParty: SmeParty = { id: uid(), type, name: trimmed, phone: '' };
  return { partyId: newParty.id, newParty, party: newParty };
};

const getActiveScope = () => useSessionStore.getState().business?.id ?? null;

const sqliteInsertProduct = (p: SmeProduct) =>
  erpSync(getActiveScope(), [buildProductUpsertMutation(p)], `prod:${p.id}:${Date.now()}`);
const sqliteDeleteProduct = (id: string) =>
  erpSync(getActiveScope(), [{ op: 'DELETE', table: 'products', id }], `prod-del:${id}`);
const sqliteInsertParty = (p: SmeParty) =>
  erpSync(getActiveScope(), [buildPartyUpsertMutation(p)], `party:${p.id}:${Date.now()}`);
const sqliteDeleteParty = (id: string) =>
  erpSync(getActiveScope(), [{ op: 'DELETE', table: 'parties', id }], `party-del:${id}`);
const sqliteInsertTxn = (t: SmeTransaction) => {
  const opKey = `txn:${t.id}`;
  erpSync(getActiveScope(), buildTransactionUpsertBatch(t, opKey, makeOpKey), opKey);
};
const sqliteDeleteTxn = (id: string) =>
  erpSync(getActiveScope(), [{ op: 'DELETE', table: 'transactions', id }], `txn-del:${id}`);
const sqliteSaveMeta = (key: string, val: string) => {
  if (key === 'shop' || key === 'openingCash') {
    erpSync(
      getActiveScope(),
      [{ op: 'PUT', table: 'settings', id: `setting-${key}`, data: { key, value: val } }],
      `setting:${key}:${Date.now()}`,
    );
  }
};
const sqliteInsertSmsLog = (_l: unknown) => {
  // SMS dispatch logs are local UI-only / separate SMS server domain; never written to sql.js ledger.
};
const sqliteInsertSmsBuy = (_b: unknown) => {
  // SMS pack purchases are managed by the ERP SMS module; never written to sql.js ledger.
};
const persistSqlite = async () => {};
const resetSqlite = async (_type: 'sample' | 'blank'): Promise<SmeDatabase> => createSeedData();

let globalRouter: any = null;
export function setGlobalRouter(router: any) {
  globalRouter = router;
}

export function viewToPath(view: SmeView, partyId?: string | null): string {
  switch (view) {
    case 'sell':
      return '/store/sell';
    case 'khata':
      return '/store/khata';
    case 'party':
      return partyId ? `/store/party/${partyId}` : '/store/party';
    case 'more':
      return '/store/more';
    case 'products':
      return '/store/products';
    case 'purchase':
      return '/store/purchase';
    case 'dayclose':
      return '/store/dayclose';
    case 'reports':
      return '/store/reports';
    case 'fixit':
      return '/store/fixit';
    case 'settings':
      return '/store/settings';
    case 'history':
      return '/store/history';
    case 'sms':
      return '/store/sms';
    case 'smslog':
      return '/store/smslog';
    case 'ai':
      return '/store/ai';
    case 'home':
    default:
      return '/store';
  }
}

export interface SmeStoreState {
  db: SmeDatabase;
  sqliteReady: boolean;
  sqliteScopeId: string | null;
  syncState: BasicShopSyncState;
  syncError: string | null;
  pendingCount: number;
  currentView: SmeView;
  selectedPartyId: string | null;
  activeSheet: SmeSheetType | null;
  activeSheetData: any;
  cart: SmeCartItem[];
  discount: number;
  dismissNudge: boolean;
  toast: SmeToastState | null;

  // Baki Sell Mode
  bakiMode: boolean;
  bakiFor: string | null;
  bakiNew: string | null;

  // AI Assistant State
  aiMessages: AiMessage[];
  aiDraft: string;
  aiTyping: boolean;
  aiTab: string;

  // Actions
  initSqlite: (businessId?: string | null) => Promise<void>;
  refreshFromErp: () => Promise<void>;
  retryPendingCommands: () => Promise<void>;
  setView: (view: SmeView, partyId?: string | null) => void;
  setSelectedPartyId: (id: string | null) => void;
  openSheet: (type: SmeSheetType, data?: any) => void;
  closeSheet: () => void;
  startBakiSell: (partyId?: string | null, partyName?: string | null) => void;
  exitBakiMode: () => void;
  showToast: (msg: string, action?: ToastAction | null) => void;
  undo: () => void;
  setDismissNudge: (val: boolean) => void;

  // Cart operations
  addToCart: (productId: string) => void;
  updateCartQty: (index: number, delta: number) => void;
  setCartLine: (index: number, qty: number, price: number) => void;
  removeFromCart: (index: number) => void;
  clearCart: () => void;
  setDiscount: (amount: number) => void;
  cartTotal: () => number;
  cartSub: () => number;
  cartCost: () => number | null;

  // Calculations
  stockOf: (pid: string) => { qty: number; known: boolean };
  stockState: (pid: string) => 'ok' | 'low' | 'out' | 'unk';
  balance: (partyId: string) => number;
  lastPayDays: (partyId: string) => { days: number; paid: boolean };
  wallets: (before?: number) => Record<string, number>;
  gaps: () => Array<{
    kind: 'cost' | 'unk' | 'neg' | 'phone';
    p?: SmeProduct;
    c?: SmeParty;
    qty?: number;
    b?: number;
  }>;
  sanity: (type: string, amount: number, partyId?: string | null) => string;

  // Business transactions
  doCashSale: () => void;
  doCheckout: (
    method: SmePaymentMethod,
    name: string | null,
    paid: number | null,
    sendSms: boolean
  ) => void;
  doQuickSale: (amount: number, method: SmePaymentMethod) => void;
  doGiveDue: (name: string, amount: number, note?: string) => string;
  doReceivePayment: (name: string, amount: number, method: SmePaymentMethod) => string;
  doPaySupplier: (name: string, amount: number, method: SmePaymentMethod) => void;
  doExpense: (amount: number, note: string, category: string, method: SmePaymentMethod) => void;
  doOwnerDraw: (amount: number, dir: 'in' | 'out', method: SmePaymentMethod) => void;
  doRecordPurchase: (purchaseData: {
    sup: string;
    lines: Array<{ n: string; q: string; c: string; s: string }>;
    pay: 'full' | 'due' | 'part';
    paid: string;
    method: SmePaymentMethod;
  }) => boolean;
  doCloseDay: (counted: number, reason?: string) => void;
  doDeleteTxn: (id: string) => void;

  // Product & party mutation
  createProduct: (product: {
    name: string;
    unit: string;
    price: number;
    cost?: number | null;
    low?: number;
  }) => SmeProduct;
  updateProduct: (id: string, updates: Partial<SmeProduct>, countAdjust?: number) => void;
  updateParty: (id: string, name: string, phone: string) => void;
  findOrCreateParty: (name: string, type: 'customer' | 'supplier') => string;

  // SMS actions
  sendSms: (
    partyId: string,
    kind: 'reminder' | 'due' | 'payment' | 'receipt',
    text: string,
    opts?: any
  ) => { ok: boolean; reason?: string; parts?: number };
  smsCheck: (
    p: SmeParty | null | undefined,
    kind: 'reminder' | 'due' | 'payment' | 'receipt',
    text: string
  ) => {
    ok: boolean;
    reason?: string;
    fix?: string;
    parts: number;
    night?: boolean;
  };
  smsFill: (
    kind: 'reminder' | 'due' | 'payment' | 'receipt',
    p: SmeParty,
    vars?: { amount?: number }
  ) => string;
  toggleSmsAuto: (key: 'autoDue' | 'autoPay') => void;
  toggleSmsOptout: (partyId: string) => void;
  saveSmsTemplates: (templates: Record<string, string>) => void;
  buySmsPack: (packIndex: number) => void;
  retrySms: (smsId: string) => void;

  // Settings & DB
  saveShopName: (name: string) => void;
  updateWallets: (walletUpdates: Record<string, number>) => void;
  resetDatabase: (type: 'sample' | 'blank') => void;
  restoreDatabase: (json: string) => boolean;
  addOpeningBalance: (
    name: string,
    amount: number,
    side: 'customer' | 'supplier',
    since: string
  ) => void;

  // AI Assistant Actions
  setAiDraft: (draft: string) => void;
  setAiTab: (tab: any) => void;
  aiAsk: (text?: string) => void;
  aiConfirm: (idx: number, phone?: string) => void;
  aiReject: (idx: number) => void;
  clearAi: () => void;
}

// Initial seed for immediate synchronous rendering before SQLite loads
const initialSeed = createSeedData();

export const useSmeStore = create<SmeStoreState>((set, get) => ({
  db: initialSeed,
  sqliteReady: false,
  sqliteScopeId: null,
  syncState: 'idle',
  syncError: null,
  pendingCount: 0,
  currentView: 'home',
  selectedPartyId: null,
  activeSheet: null,
  activeSheetData: null,
  cart: [],
  discount: 0,
  dismissNudge: false,
  toast: null,

  bakiMode: false,
  bakiFor: null,
  bakiNew: null,

  aiMessages: [],
  aiDraft: '',
  aiTyping: false,
  aiTab: 'write',

  initSqlite: async (businessId?: string | null) => {
    const targetScope = businessId?.trim() || 'anonymous';
    if (get().sqliteReady && get().sqliteScopeId === targetScope) return;
    const pending = loadPendingBasicShopCommands(targetScope);
    set({
      db: createSeedData(),
      sqliteReady: false,
      sqliteScopeId: targetScope,
      syncState: 'loading',
      syncError: null,
      pendingCount: pending.length,
      cart: [],
      discount: 0,
      selectedPartyId: null,
      activeSheet: null,
      activeSheetData: null,
      bakiMode: false,
      bakiFor: null,
      bakiNew: null,
    });
    if (targetScope === 'anonymous') {
      set({ sqliteReady: true, syncState: 'idle', pendingCount: 0 });
      return;
    }
    try {
      const snapshot = await fetchBasicShopSnapshot();
      // Ignore stale snapshot if business switched while request was in flight.
      if (get().sqliteScopeId !== targetScope) return;
      const freshDb = mapSnapshotToSmeDatabase(snapshot);
      const remaining = loadPendingBasicShopCommands(targetScope).length;
      set({
        db: freshDb,
        sqliteReady: true,
        sqliteScopeId: targetScope,
        syncState: remaining > 0 ? 'pending' : 'synced',
        syncError: null,
        pendingCount: remaining,
      });
    } catch (err) {
      if (get().sqliteScopeId !== targetScope) return;
      const message = err instanceof Error ? err.message : 'Unable to load ERP data';
      set({
        sqliteReady: true,
        syncState: 'error',
        syncError: message,
        pendingCount: loadPendingBasicShopCommands(targetScope).length,
      });
    }
  },

  refreshFromErp: async () => {
    const scopeId = get().sqliteScopeId ?? getActiveScope();
    if (!scopeId || scopeId === 'anonymous') return;
    set({ syncState: 'loading', syncError: null });
    try {
      const snapshot = await fetchBasicShopSnapshot();
      if ((get().sqliteScopeId ?? getActiveScope()) !== scopeId) return;
      const remaining = loadPendingBasicShopCommands(scopeId).length;
      set({
        db: mapSnapshotToSmeDatabase(snapshot),
        syncState: remaining > 0 ? 'pending' : 'synced',
        syncError: null,
        pendingCount: remaining,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to refresh ERP data';
      set({
        syncState: 'error',
        syncError: message,
        pendingCount: loadPendingBasicShopCommands(scopeId).length,
      });
    }
  },

  retryPendingCommands: async () => {
    const scopeId = get().sqliteScopeId ?? getActiveScope();
    if (!scopeId || scopeId === 'anonymous') return;
    const result = await retryPendingBasicShopCommands(scopeId);
    const remaining = loadPendingBasicShopCommands(scopeId).length;
    set({
      pendingCount: remaining,
      syncState: remaining > 0 ? (result.rejected > 0 ? 'error' : 'pending') : 'synced',
    });
    if (result.accepted > 0) {
      await get().refreshFromErp();
    }
  },

  setView: (view: SmeView, partyId?: string | null) => {
    set((state) => ({
      currentView: view,
      selectedPartyId: partyId !== undefined ? partyId : state.selectedPartyId,
      activeSheet: null,
    }));
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      const targetPath = viewToPath(view, partyId);
      if (globalRouter && window.location.pathname !== targetPath) {
        globalRouter.push(targetPath);
      }
    }
  },

  setSelectedPartyId: (id: string | null) => set({ selectedPartyId: id }),

  openSheet: (type: SmeSheetType, data: any = {}) => {
    set({ activeSheet: type, activeSheetData: data });
  },

  closeSheet: () => {
    set({ activeSheet: null, activeSheetData: null });
  },

  startBakiSell: (partyId?: string | null, partyName?: string | null) => {
    set({
      bakiMode: true,
      bakiFor: partyId || null,
      bakiNew: partyName || null,
    });
    get().setView('sell');
  },

  exitBakiMode: () => {
    set({ bakiMode: false, bakiFor: null, bakiNew: null });
  },

  showToast: (msg: string, action?: ToastAction | null) => {
    set({ toast: { msg, action } });
  },

  setDismissNudge: (val: boolean) => set({ dismissNudge: val }),

  // Cart operations
  addToCart: (productId: string) => {
    const p = get().db.products.find((x) => x.id === productId);
    if (!p) return;
    set((state) => {
      const found = state.cart.find((item) => item.pid === productId);
      if (found) {
        return {
          cart: state.cart.map((item) =>
            item.pid === productId ? { ...item, qty: item.qty + 1 } : item
          ),
        };
      }
      return { cart: [...state.cart, { pid: productId, qty: 1, price: p.price }] };
    });
  },

  updateCartQty: (index: number, delta: number) => {
    set((state) => {
      const copy = [...state.cart];
      if (!copy[index]) return state;
      const newQty = Math.round((copy[index].qty + delta) * 1000) / 1000;
      if (newQty <= 0) {
        copy.splice(index, 1);
      } else {
        copy[index] = { ...copy[index], qty: newQty };
      }
      return { cart: copy };
    });
  },

  setCartLine: (index: number, qty: number, price: number) => {
    set((state) => {
      const copy = [...state.cart];
      if (!copy[index]) return state;
      copy[index] = { ...copy[index], qty, price };
      return { cart: copy };
    });
  },

  removeFromCart: (index: number) => {
    set((state) => {
      const copy = [...state.cart];
      copy.splice(index, 1);
      return { cart: copy };
    });
  },

  clearCart: () => {
    set({ cart: [], discount: 0 });
  },

  setDiscount: (amount: number) => set({ discount: Math.max(0, amount) }),

  cartSub: () => {
    return Math.round(sum(get().cart, (l) => l.qty * l.price) * 100) / 100;
  },

  cartTotal: () => {
    return Math.max(0, get().cartSub() - get().discount);
  },

  cartCost: () => {
    let c = 0;
    let known = true;
    for (const l of get().cart) {
      const p = get().db.products.find((x) => x.id === l.pid);
      if (p && p.cost !== null) c += p.cost * l.qty;
      else known = false;
    }
    return known ? c : null;
  },

  // Calculations
  stockOf: (pid: string) => {
    let q = 0;
    let known = false;
    for (const t of get().db.txns) {
      if (t.type === 'sale' && t.lines) {
        for (const l of t.lines) if (l.pid === pid) q -= l.qty;
      } else if (t.type === 'return') {
        if (t.restock && t.lines) for (const l of t.lines) if (l.pid === pid) q += l.qty;
      } else if (t.type === 'purchase' && t.lines) {
        for (const l of t.lines) {
          if (l.pid === pid) {
            q += l.qty;
            known = true;
          }
        }
      } else if (t.type === 'adjust' && t.lines) {
        for (const l of t.lines) {
          if (l.pid === pid) {
            q += l.delta || 0;
            known = true;
          }
        }
      }
    }
    return { qty: q, known };
  },

  stockState: (pid: string) => {
    const s = get().stockOf(pid);
    const p = get().db.products.find((x) => x.id === pid);
    if (!s.known) return 'unk';
    if (s.qty <= 0) return 'out';
    if (s.qty <= (p?.low || 5)) return 'low';
    return 'ok';
  },

  balance: (partyId: string) => {
    let b = 0;
    for (const t of get().db.txns) {
      if (t.partyId !== partyId) continue;
      if (t.type === 'sale' || t.type === 'purchase') b += (t.total || 0) - (t.paid || 0);
      else if (t.type === 'due') b += t.amount || 0;
      else if (t.type === 'payin' || t.type === 'payout') b -= t.amount || 0;
      else if (t.type === 'return' && t.refund === 'due') b -= t.total || 0;
    }
    return b;
  },

  lastPayDays: (partyId: string) => {
    let last: number | null = null;
    let first: number | null = null;
    for (const t of get().db.txns) {
      if (t.partyId !== partyId) continue;
      const x = new Date(t.date).getTime();
      if (first === null || x < first) first = x;
      if ((t.type === 'payin' || t.type === 'payout') && (last === null || x > last)) last = x;
    }
    if (first === null) return { days: 0, paid: false };
    return {
      days: daysSince(last !== null ? last : first),
      paid: last !== null,
    };
  },

  wallets: (before?: number) => {
    const { db } = get();
    const m: Record<string, number> = {
      cash: db.settings.openingCash || 0,
      bkash: 0,
      nagad: 0,
      bank: 0,
    };
    for (const t of db.txns) {
      if (before !== undefined && new Date(t.date).getTime() >= before) continue;
      const f: Record<string, number> = (() => {
        switch (t.type) {
          case 'sale':
            return t.paid && t.method ? { [t.method]: t.paid } : {};
          case 'return':
            return t.refund === 'cash' ? { [t.method || 'cash']: -(t.total || 0) } : {};
          case 'payin':
            return t.method ? { [t.method]: t.amount || 0 } : {};
          case 'purchase':
            return t.paid && t.method ? { [t.method]: -t.paid } : {};
          case 'payout':
            return t.method ? { [t.method]: -(t.amount || 0) } : {};
          case 'expense':
            return t.method ? { [t.method]: -(t.amount || 0) } : {};
          case 'draw':
            return t.method ? { [t.method]: t.dir === 'in' ? t.amount || 0 : -(t.amount || 0) } : {};
          case 'dayclose':
          case 'close':
            return { cash: (t.counted || 0) - (t.expected || 0) };
          case 'wset':
            return t.method ? { [t.method]: (t.counted || 0) - (t.expected || 0) } : {};
          default:
            return {};
        }
      })();
      for (const k in f) m[k] = (m[k] || 0) + f[k];
    }
    return m;
  },

  gaps: () => {
    const { db, stockOf, balance } = get();
    const g: Array<{
      kind: 'cost' | 'unk' | 'neg' | 'phone';
      p?: SmeProduct;
      c?: SmeParty;
      qty?: number;
      b?: number;
    }> = [];
    for (const p of db.products) {
      if (p.cost === null) g.push({ kind: 'cost', p });
      const s = stockOf(p.id);
      if (!s.known) g.push({ kind: 'unk', p });
      else if (s.qty < 0) g.push({ kind: 'neg', p, qty: s.qty });
    }
    for (const c of db.parties.filter((x) => x.type === 'customer')) {
      const b = balance(c.id);
      if (!c.phone && b > 0) g.push({ kind: 'phone', c, b });
    }
    return g;
  },

  sanity: (type: string, amount: number, partyId?: string | null) => {
    const { db } = get();
    const now = Date.now();
    const dup = db.txns.find(
      (t) =>
        t.type === type &&
        (t.partyId || null) === (partyId || null) &&
        Math.round(t.amount !== undefined ? t.amount : t.total || 0) === Math.round(amount) &&
        now - new Date(t.date).getTime() < 120000
    );
    if (dup) {
      const mins = Math.max(1, Math.round((now - new Date(dup.date).getTime()) / 60000));
      return `একই এন্ট্রি ${bn(mins)} মিনিট আগে আছে।`;
    }
    const past = db.txns
      .filter((t) => t.type === type)
      .map((t) => (t.amount !== undefined ? t.amount : t.total || 0))
      .filter((v) => v > 0)
      .sort((a, b) => a - b);
    if (past.length >= 5) {
      const med = past[Math.floor(past.length / 2)];
      if (amount > med * 10) return `${money(amount)}, ঠিক তো? সাধারণত ${money(med)}-এর মতো হয়।`;
    }
    return '';
  },

  // Internal commit helper
  undo: () => {
    const { toast, db } = get();
    if (!toast || !toast.action) return;
    const a = toast.action;
    if (a.restore) {
      const restored = a.restore;
      const opKey = `txn:${restored.id}`;
      const batch = buildTransactionUpsertBatch(restored, opKey, makeOpKey);
      erpSync(getActiveScope(), batch, opKey, (res) => {
        if (res.accepted) {
          set((prev) => ({
            db: {
              ...prev.db,
              txns: prev.db.txns.some((t) => t.id === restored.id)
                ? prev.db.txns
                : [...prev.db.txns, restored],
            },
          }));
          get().showToast('এন্ট্রি ফেরত আনলাম', null);
        } else if (res.pending) {
          get().showToast('নেটওয়ার্ক নেই — ফেরত আনা অপেক্ষমাণ আছে', a);
        } else {
          get().showToast(
            res.error ? `এন্ট্রি ফেরত আসেনি: ${res.error}` : 'এন্ট্রি ফেরত আসেনি। আবার চেষ্টা করুন।',
            a,
          );
        }
      });
      return;
    }

    const remainingTxns = db.txns.filter((t) => !a.txns.includes(t.id));
    const batch: BasicShopMutationEntry[] = a.txns.map((tid) => ({
      op: 'DELETE',
      table: 'transactions',
      id: tid,
    }));
    const removedPartyIds: string[] = [];
    const removedProductIds: string[] = [];
    for (const c of a.created) {
      if (c.kind === 'party' && !remainingTxns.some((t) => t.partyId === c.id)) {
        batch.push({ op: 'DELETE', table: 'parties', id: c.id });
        removedPartyIds.push(c.id);
      }
      if (
        c.kind === 'product' &&
        !remainingTxns.some((t) => (t.lines || []).some((l) => l.pid === c.id))
      ) {
        batch.push({ op: 'DELETE', table: 'products', id: c.id });
        removedProductIds.push(c.id);
      }
    }
    if (!batch.length) return;

    const opKey = `undo:${[...a.txns].sort().join(',')}`;
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: prev.db.txns.filter((t) => !a.txns.includes(t.id)),
            parties: removedPartyIds.length
              ? prev.db.parties.filter((p) => !removedPartyIds.includes(p.id))
              : prev.db.parties,
            products: removedProductIds.length
              ? prev.db.products.filter((p: SmeProduct) => !removedProductIds.includes(p.id))
              : prev.db.products,
          },
        }));
        get().showToast('শেষ এন্ট্রি বাতিল করলাম', null);
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — বাতিল অপেক্ষমাণ আছে', a);
      } else {
        get().showToast(
          res.error ? `বাতিল হয়নি: ${res.error}` : 'বাতিল হয়নি। আবার চেষ্টা করুন।',
          a,
        );
      }
    });
  },

  findOrCreateParty: (name: string, type: 'customer' | 'supplier'): string => {
    const trimmed = name.trim();
    const n = norm(trimmed);
    const existing = get().db.parties.find(
      (p) => p.type === type && (norm(p.name) === n || norm(p.name).startsWith(n))
    );
    if (existing) return existing.id;
    const newId = uid();
    const newParty: SmeParty = { id: newId, type, name: trimmed, phone: '' };
    sqliteInsertParty(newParty);
    set((prev) => ({
      db: { ...prev.db, parties: [...prev.db.parties, newParty] },
    }));
    return newId;
  },

  doCashSale: () => {
    const { cart, cartTotal, discount } = get();
    const tot = cartTotal();
    if (!cart.length) return;
    const lines = cart.map((l) => ({ pid: l.pid, qty: l.qty, price: l.price }));
    const t: SmeTransaction = {
      id: uid(),
      type: 'sale',
      date: new Date().toISOString(),
      lines,
      total: tot,
      paid: tot,
      method: 'cash',
      partyId: null,
      discount,
    };
    const opKey = `txn:${t.id}`;
    const batch = buildTransactionUpsertBatch(t, opKey, makeOpKey);
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          cart: [],
          discount: 0,
          activeSheet: null,
          bakiMode: false,
          bakiFor: null,
          bakiNew: null,
        }));
        get().showToast(`${money(tot)} বিক্রি হলো`, { txns: [t.id], created: [] });
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — বিক্রি অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `বিক্রি সেভ হয়নি: ${res.error}` : 'বিক্রি সেভ হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
          null,
        );
      }
    });
  },

  doCheckout: (
    method: SmePaymentMethod,
    name: string | null,
    paid: number | null,
    shouldSendSms: boolean
  ) => {
    const { cart, cartTotal, discount, db, balance, smsFill, sendSms } = get();
    const tot = cartTotal();
    if (!cart.length) return;
    let partyId: string | null = null;
    let newParty: SmeParty | null = null;
    if (name && name.trim()) {
      const trimmed = name.trim();
      const n = norm(trimmed);
      const existing = db.parties.find(
        (p) => p.type === 'customer' && (norm(p.name) === n || norm(p.name).startsWith(n))
      );
      if (existing) {
        partyId = existing.id;
      } else {
        partyId = uid();
        newParty = { id: partyId, type: 'customer', name: trimmed, phone: '' };
      }
    }
    const actualPaid = paid === null ? tot : paid;
    const lines = cart.map((l) => ({ pid: l.pid, qty: l.qty, price: l.price }));
    const t: SmeTransaction = {
      id: uid(),
      type: 'sale',
      date: new Date().toISOString(),
      lines,
      total: tot,
      paid: actualPaid,
      method,
      partyId,
      discount,
    };
    const opKey = `txn:${t.id}`;
    const batch: BasicShopMutationEntry[] = [
      ...(newParty ? [buildPartyUpsertMutation(newParty)] : []),
      ...buildTransactionUpsertBatch(t, opKey, makeOpKey),
    ];
    const p = partyId ? (newParty ?? db.parties.find((x) => x.id === partyId) ?? null) : null;
    const dueRemaining = tot - actualPaid;
    const successMsg =
      p && dueRemaining > 0
        ? `${money(tot)} বিক্রি হলো। ${poss(p.name)} বাকি এখন ${money((newParty ? 0 : balance(p.id)) + dueRemaining)}`
        : `${money(tot)} বিক্রি হলো`;

    // Close sheet while server processes; only commit UI state and success toast after acceptance.
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            parties:
              newParty && !prev.db.parties.some((x) => x.id === newParty!.id)
                ? [...prev.db.parties, newParty!]
                : prev.db.parties,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          cart: [],
          discount: 0,
          activeSheet: null,
          bakiMode: false,
          bakiFor: null,
          bakiNew: null,
        }));
        get().showToast(successMsg, {
          txns: [t.id],
          created: newParty ? [{ kind: 'party', id: newParty.id }] : [],
        });
        if (partyId && shouldSendSms && p) {
          const text = smsFill(dueRemaining > 0 ? 'due' : 'receipt', p, { amount: tot });
          sendSms(partyId, dueRemaining > 0 ? 'due' : 'receipt', text, { txnId: t.id, delayMs: 8000 });
        }
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — বিক্রি অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `বিক্রি সেভ হয়নি: ${res.error}` : 'বিক্রি সেভ হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
          null
        );
      }
    });
  },

  doQuickSale: (amount: number, method: SmePaymentMethod) => {
    const t: SmeTransaction = {
      id: uid(),
      type: 'sale',
      date: new Date().toISOString(),
      lines: [],
      total: amount,
      paid: amount,
      method,
      partyId: null,
      quick: true,
    };
    const opKey = `txn:${t.id}`;
    erpSync(getActiveScope(), buildTransactionUpsertBatch(t, opKey, makeOpKey), opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(`${money(amount)} দ্রুত বিক্রি রাখলাম`, { txns: [t.id], created: [] });
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — দ্রুত বিক্রি অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `দ্রুত বিক্রি সেভ হয়নি: ${res.error}` : 'দ্রুত বিক্রি সেভ হয়নি।',
          null,
        );
      }
    });
  },

  doGiveDue: (name: string, amount: number, note: string = '') => {
    const { db, balance, smsFill, sendSms } = get();
    const { partyId: pid, newParty, party: p } = prepareParty(db, name, 'customer');
    const t: SmeTransaction = {
      id: uid(),
      type: 'due',
      date: new Date().toISOString(),
      partyId: pid,
      amount,
      note: note.trim(),
    };
    const opKey = `txn:${t.id}`;
    const batch: BasicShopMutationEntry[] = [
      ...(newParty ? [buildPartyUpsertMutation(newParty)] : []),
      ...buildTransactionUpsertBatch(t, opKey, makeOpKey),
    ];
    const nextBalance = (newParty ? 0 : balance(pid)) + amount;
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            parties:
              newParty && !prev.db.parties.some((x) => x.id === newParty.id)
                ? [...prev.db.parties, newParty]
                : prev.db.parties,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(`${poss(p.name)} বাকি এখন ${money(nextBalance)}`, {
          txns: [t.id],
          created: newParty ? [{ kind: 'party', id: newParty.id }] : [],
        });
        if (db.sms.autoDue) {
          const text = smsFill('due', p, { amount });
          sendSms(pid, 'due', text, { txnId: t.id, delayMs: 8000 });
        }
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — বাকি এন্ট্রি অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `বাকি সেভ হয়নি: ${res.error}` : 'বাকি সেভ হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
    return pid;
  },

  doReceivePayment: (name: string, amount: number, method: SmePaymentMethod) => {
    const { db, balance, smsFill, sendSms } = get();
    const { partyId: pid, newParty, party: p } = prepareParty(db, name, 'customer');
    const t: SmeTransaction = {
      id: uid(),
      type: 'payin',
      date: new Date().toISOString(),
      partyId: pid,
      amount,
      method,
    };
    const opKey = `txn:${t.id}`;
    const batch: BasicShopMutationEntry[] = [
      ...(newParty ? [buildPartyUpsertMutation(newParty)] : []),
      ...buildTransactionUpsertBatch(t, opKey, makeOpKey),
    ];
    const newBal = (newParty ? 0 : balance(pid)) - amount;
    let msg = 'জমা নিলাম। ';
    if (newBal > 0) msg += `বাকি থাকলো ${money(newBal)}`;
    else if (newBal < 0) msg += `${money(-newBal)} অগ্রিম জমা থাকলো`;
    else msg += 'বাকি শোধ হয়ে গেছে';

    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            parties:
              newParty && !prev.db.parties.some((x) => x.id === newParty.id)
                ? [...prev.db.parties, newParty]
                : prev.db.parties,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(msg, {
          txns: [t.id],
          created: newParty ? [{ kind: 'party', id: newParty.id }] : [],
        });
        if (db.sms.autoPay) {
          const text = smsFill('payment', p, { amount });
          sendSms(pid, 'payment', text, { txnId: t.id, delayMs: 8000 });
        }
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — জমা এন্ট্রি অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `জমা সেভ হয়নি: ${res.error}` : 'জমা সেভ হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
    return pid;
  },

  doPaySupplier: (name: string, amount: number, method: SmePaymentMethod) => {
    const { db, balance } = get();
    const { partyId: pid, newParty, party: p } = prepareParty(db, name, 'supplier');
    const t: SmeTransaction = {
      id: uid(),
      type: 'payout',
      date: new Date().toISOString(),
      partyId: pid,
      amount,
      method,
    };
    const opKey = `txn:${t.id}`;
    const batch: BasicShopMutationEntry[] = [
      ...(newParty ? [buildPartyUpsertMutation(newParty)] : []),
      ...buildTransactionUpsertBatch(t, opKey, makeOpKey),
    ];
    const nextDue = Math.max(0, (newParty ? 0 : balance(pid)) - amount);
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            parties:
              newParty && !prev.db.parties.some((x) => x.id === newParty.id)
                ? [...prev.db.parties, newParty]
                : prev.db.parties,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(`${poss(p.name)} কাছে দেনা ${money(nextDue)}`, {
          txns: [t.id],
          created: newParty ? [{ kind: 'party', id: newParty.id }] : [],
        });
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — পরিশোধ অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `পরিশোধ সেভ হয়নি: ${res.error}` : 'পরিশোধ সেভ হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
  },

  doExpense: (amount: number, note: string, category: string, method: SmePaymentMethod) => {
    const cat = category || guessCat(note);
    const t: SmeTransaction = {
      id: uid(),
      type: 'expense',
      date: new Date().toISOString(),
      amount,
      note: note || cat,
      category: cat,
      method,
    };
    const opKey = `txn:${t.id}`;
    erpSync(getActiveScope(), buildTransactionUpsertBatch(t, opKey, makeOpKey), opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(`${cat} খরচে ${money(amount)} যোগ হলো`, { txns: [t.id], created: [] });
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — খরচ অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `খরচ সেভ হয়নি: ${res.error}` : 'খরচ সেভ হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
  },

  doOwnerDraw: (amount: number, dir: 'in' | 'out', method: SmePaymentMethod) => {
    const t: SmeTransaction = {
      id: uid(),
      type: 'draw',
      date: new Date().toISOString(),
      amount,
      dir,
      method,
    };
    const opKey = `txn:${t.id}`;
    erpSync(getActiveScope(), buildTransactionUpsertBatch(t, opKey, makeOpKey), opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(
          dir === 'out'
            ? `নিজে নিলেন ${money(amount)}। লাভ থেকে কাটা হয়নি।`
            : `দোকানে ${money(amount)} দিলেন`,
          { txns: [t.id], created: [] },
        );
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — লেনদেন অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `লেনদেন সেভ হয়নি: ${res.error}` : 'লেনদেন সেভ হয়নি।',
          null,
        );
      }
    });
  },

  doRecordPurchase: (data) => {
    const validLines = data.lines.filter((l) => l.n.trim());
    if (!validLines.length) return false;

    const { db } = get();
    const created: Array<{ kind: 'party' | 'product'; id: string }> = [];
    const productMutations: BasicShopMutationEntry[] = [];
    const processedLines: any[] = [];
    const updatedProducts = db.products.map((p) => ({ ...p }));

    for (const l of validLines) {
      const q = num(l.q);
      const c = num(l.c);
      const s = num(l.s);
      let existing = updatedProducts.find((p) => norm(p.name) === norm(l.n));

      if (!existing) {
        existing = {
          id: uid(),
          name: l.n.trim(),
          unit: guessUnit(l.n),
          price: s > 0 ? s : Math.round((c || 10) * 1.1),
          cost: c > 0 ? c : null,
          low: 5,
        };
        updatedProducts.push(existing);
        created.push({ kind: 'product', id: existing.id });
      } else {
        if (c > 0) existing.cost = c;
        if (s > 0) existing.price = s;
      }
      productMutations.push(buildProductUpsertMutation(existing));

      processedLines.push({
        pid: existing.id,
        qty: q,
        cost: c > 0 ? c : existing.cost,
      });
    }

    const total = sum(processedLines, (l) => l.qty * (l.cost || 0));
    let paidAmount = data.pay === 'full' ? total : data.pay === 'due' ? 0 : num(data.paid);
    if (isNaN(paidAmount) || paidAmount < 0) paidAmount = 0;
    if (paidAmount > total) paidAmount = total;

    const supPrepared = data.sup.trim() ? prepareParty(db, data.sup.trim(), 'supplier') : null;
    if (supPrepared?.newParty) {
      created.push({ kind: 'party', id: supPrepared.newParty.id });
    }
    const pid = supPrepared ? supPrepared.partyId : null;
    const t: SmeTransaction = {
      id: uid(),
      type: 'purchase',
      date: new Date().toISOString(),
      partyId: pid,
      lines: processedLines,
      total,
      paid: paidAmount,
      method: data.method || 'cash',
    };
    const opKey = `txn:${t.id}`;
    const batch: BasicShopMutationEntry[] = [
      ...productMutations,
      ...(supPrepared?.newParty ? [buildPartyUpsertMutation(supPrepared.newParty)] : []),
      ...buildTransactionUpsertBatch(t, opKey, makeOpKey),
    ];

    const dueAmount = total - paidAmount;
    const supplierName = supPrepared ? supPrepared.party.name : '';
    let msg = `কেনা সেভ হলো: ${money(total)}`;
    if (dueAmount > 0) {
      msg += `, ${supplierName ? poss(supplierName) : ''} কাছে দেনা ${money(dueAmount)}`;
    }

    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            products: updatedProducts,
            parties:
              supPrepared?.newParty && !prev.db.parties.some((x) => x.id === supPrepared.newParty!.id)
                ? [...prev.db.parties, supPrepared.newParty!]
                : prev.db.parties,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(msg, { txns: [t.id], created });
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — কেনা অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `কেনা সেভ হয়নি: ${res.error}` : 'কেনা সেভ হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
    return true;
  },

  doCloseDay: (counted: number, reason: string = '') => {
    const exp = get().wallets().cash;
    const diff = counted - exp;
    const t: SmeTransaction = {
      id: uid(),
      type: 'dayclose',
      date: new Date().toISOString().slice(0, 10),
      expected: exp,
      counted,
      reason,
    };
    const opKey = `txn:${t.id}`;
    erpSync(getActiveScope(), buildTransactionUpsertBatch(t, opKey, makeOpKey), opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(
          Math.round(diff) === 0
            ? 'দিন শেষ। ক্যাশ মিলে গেছে।'
            : `দিন শেষ। ${money(Math.abs(diff))} ${diff < 0 ? 'কম' : 'বেশি'} লিখে রাখলাম।`,
          { txns: [t.id], created: [] },
        );
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — দিন শেষ অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `দিন শেষ সেভ হয়নি: ${res.error}` : 'দিন শেষ সেভ হয়নি।',
          null,
        );
      }
    });
  },

  doDeleteTxn: (id: string) => {
    const txn = get().db.txns.find((x) => x.id === id);
    if (!txn) return;
    erpSync(
      getActiveScope(),
      [{ op: 'DELETE', table: 'transactions', id }],
      `txn-del:${id}`,
      (res) => {
        if (res.accepted) {
          set((prev) => ({
            db: { ...prev.db, txns: prev.db.txns.filter((t) => t.id !== id) },
            activeSheet: null,
          }));
          get().showToast('এন্ট্রি বাতিল হলো', { txns: [], created: [], restore: txn });
        } else if (res.pending) {
          get().showToast('নেটওয়ার্ক নেই — বাতিল অপেক্ষমাণ আছে', null);
        } else {
          get().showToast(
            res.error ? `বাতিল হয়নি: ${res.error}` : 'বাতিল হয়নি। আবার চেষ্টা করুন।',
            null,
          );
        }
      },
    );
  },

  createProduct: (product) => {
    const newP: SmeProduct = {
      id: uid(),
      name: product.name.trim(),
      unit: product.unit.trim() || guessUnit(product.name),
      price: product.price,
      cost: product.cost ?? null,
      low: product.low || 5,
    };
    erpSync(getActiveScope(), [buildProductUpsertMutation(newP)], `prod:${newP.id}`, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            products: prev.db.products.some((p) => p.id === newP.id)
              ? prev.db.products
              : [...prev.db.products, newP],
          },
        }));
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — পণ্য সেভ অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `পণ্য সেভ হয়নি: ${res.error}` : 'পণ্য সেভ হয়নি।',
          null,
        );
      }
    });
    return newP;
  },

  updateProduct: (id: string, updates: Partial<SmeProduct>, countAdjust?: number) => {
    const current = get().db.products.find((p) => p.id === id);
    if (!current) return;
    const updatedProduct = { ...current, ...updates };
    let adjustTxn: SmeTransaction | null = null;
    if (countAdjust !== undefined && !isNaN(countAdjust)) {
      const curStock = get().stockOf(id).qty;
      const delta = countAdjust - curStock;
      if (delta !== 0) {
        adjustTxn = {
          id: uid(),
          type: 'adjust',
          date: new Date().toISOString(),
          lines: [{ pid: id, qty: 0, delta }],
        };
      }
    }
    const opKey = adjustTxn ? `txn:${adjustTxn.id}` : `prod:${id}:${Date.now()}`;
    const batch: BasicShopMutationEntry[] = [
      buildProductUpsertMutation(updatedProduct),
      ...(adjustTxn ? buildTransactionUpsertBatch(adjustTxn, opKey, makeOpKey) : []),
    ];
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            products: prev.db.products.map((p) => (p.id === id ? updatedProduct : p)),
            txns:
              adjustTxn && !prev.db.txns.some((t) => t.id === adjustTxn!.id)
                ? [...prev.db.txns, adjustTxn!]
                : prev.db.txns,
          },
        }));
        if (adjustTxn) {
          get().showToast('স্টক ঠিক করলাম', { txns: [adjustTxn.id], created: [] });
        }
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — পণ্য আপডেট অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `পণ্য আপডেট হয়নি: ${res.error}` : 'পণ্য আপডেট হয়নি।',
          null,
        );
      }
    });
  },

  updateParty: (id: string, name: string, phone: string) => {
    const current = get().db.parties.find((p) => p.id === id);
    if (!current) return;
    const updatedParty: SmeParty = { ...current, name: name.trim(), phone: phone.trim() };
    const opKey = `party-upd:${id}:${updatedParty.name}:${updatedParty.phone}`;
    erpSync(getActiveScope(), [buildPartyUpsertMutation(updatedParty)], opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            parties: prev.db.parties.map((p) => (p.id === id ? updatedParty : p)),
          },
        }));
        get().showToast('সেভ হলো', null);
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — আপডেট অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `আপডেট হয়নি: ${res.error}` : 'আপডেট হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
  },

  smsFill: (kind, p, vars) => {
    const b = get().balance(p.id);
    const tpl = get().db.sms.tpl[kind] || SMS_DEF_TPL[kind];
    return tpl
      .replace(/\{shop\}/g, get().db.settings.shop)
      .replace(/\{name\}/g, p.name)
      .replace(/\{due\}/g, money(Math.max(0, b)))
      .replace(/\{amount\}/g, money(vars?.amount || 0));
  },

  smsCheck: (p, kind, text) => {
    const pr = smsParts(text);
    const { db, balance } = get();
    if (!p || !validPhone(p.phone)) {
      return { ok: false, reason: 'ফোন নম্বর নেই', fix: 'phone', parts: pr.parts };
    }
    if (kind === 'reminder' && db.sms.optout.includes(p.id)) {
      return { ok: false, reason: 'এই কাস্টমারের রিমাইন্ডার বন্ধ', parts: pr.parts };
    }
    if (kind === 'reminder' && balance(p.id) <= 0) {
      return { ok: false, reason: 'বাকি নেই', parts: pr.parts };
    }
    if (kind === 'reminder') {
      const last = db.sms.log
        .filter(
          (e) =>
            e.partyId === p.id &&
            e.kind === 'reminder' &&
            e.status !== 'failed' &&
            e.status !== 'cancelled'
        )
        .map((e) => new Date(e.at).getTime())
        .sort((a, b) => b - a)[0];
      if (last && Date.now() - last < 3 * 864e5) {
        const d = Math.floor((Date.now() - last) / 864e5);
        return {
          ok: false,
          reason: `রিমাইন্ডার গেছে ${d ? bn(d) + ' দিন আগে' : 'আজ'}, ৩ দিনে একবার`,
          parts: pr.parts,
        };
      }
    }
    if (
      db.sms.log.some(
        (e) =>
          e.to === p.phone &&
          e.text === text &&
          e.status !== 'failed' &&
          e.status !== 'cancelled' &&
          Date.now() - new Date(e.at).getTime() < 600000
      )
    ) {
      return { ok: false, reason: 'একই মেসেজ একটু আগে গেছে', parts: pr.parts };
    }
    const bad = smsBadWords(text);
    if (bad.length) {
      return { ok: false, reason: `মেসেজে কড়া কথা আছে (${bad.join(', ')})`, parts: pr.parts };
    }
    if (db.sms.balance < pr.parts) {
      return { ok: false, reason: 'SMS ব্যালেন্স নেই', fix: 'buy', parts: pr.parts };
    }
    return { ok: true, parts: pr.parts, night: kind === 'reminder' && isNight() };
  },

  sendSms: (partyId, kind, text, opts = {}) => {
    const p = get().db.parties.find((x) => x.id === partyId);
    const c = get().smsCheck(p, kind, text);
    if (!c.ok || !p) return c;
    const now = new Date().toISOString();
    const sendAt = c.night
      ? nextMorning()
      : opts.delayMs
      ? new Date(Date.now() + opts.delayMs).toISOString()
      : now;
    const newEntry: SmsLogEntry = {
      id: uid(),
      partyId: p.id,
      to: p.phone,
      kind,
      text,
      parts: c.parts,
      at: now,
      sendAt,
      status: c.night || opts.delayMs ? 'scheduled' : 'queued',
      statusAt: now,
      txnId: opts.txnId || null,
    };
    sqliteInsertSmsLog(newEntry);
    const newBalance = get().db.sms.balance - c.parts;
    sqliteSaveMeta('sms_balance', String(newBalance));

    set((prev) => ({
      db: {
        ...prev.db,
        sms: {
          ...prev.db.sms,
          balance: newBalance,
          log: [newEntry, ...prev.db.sms.log],
        },
      },
    }));
    return c;
  },

  toggleSmsAuto: (key) => {
    const current = get().db.sms[key];
    const nextVal = !current;
    sqliteSaveMeta(`sms_${key}`, nextVal ? '1' : '0');
    set((prev) => ({
      db: { ...prev.db, sms: { ...prev.db.sms, [key]: nextVal } },
    }));
  },

  toggleSmsOptout: (partyId) => {
    const isOptedOut = get().db.sms.optout.includes(partyId);
    const nextList = isOptedOut
      ? get().db.sms.optout.filter((id) => id !== partyId)
      : [...get().db.sms.optout, partyId];
    sqliteSaveMeta('sms_optout', JSON.stringify(nextList));
    set((prev) => ({
      db: { ...prev.db, sms: { ...prev.db.sms, optout: nextList } },
    }));
  },

  saveSmsTemplates: (templates) => {
    sqliteSaveMeta('sms_tpl', JSON.stringify(templates));
    set((prev) => ({
      db: { ...prev.db, sms: { ...prev.db.sms, tpl: templates } },
    }));
    get().showToast('মেসেজের লেখা সেভ হলো', null);
  },

  buySmsPack: (packIndex) => {
    const [q, pr] = SMS_PACKS[packIndex] || [100, 50];
    const buyRecord = { at: new Date().toISOString(), qty: q, price: pr };
    sqliteInsertSmsBuy(buyRecord);
    const newBal = get().db.sms.balance + q;
    sqliteSaveMeta('sms_balance', String(newBal));
    set((prev) => ({
      db: {
        ...prev.db,
        sms: {
          ...prev.db.sms,
          balance: newBal,
          buys: [buyRecord, ...prev.db.sms.buys],
        },
      },
    }));
    get().showToast(`${bn(q)}টি SMS যোগ হলো। ব্যালেন্স ${bn(newBal)}টি`, null);
  },

  retrySms: (smsId) => {
    const entry = get().db.sms.log.find((x) => x.id === smsId);
    if (!entry) return;
    const p = get().db.parties.find((x) => x.id === entry.partyId);
    if (!p) return;
    get().sendSms(p.id, entry.kind, entry.text);
  },

  saveShopName: (name) => {
    const trimmed = name.trim();
    sqliteSaveMeta('shop', trimmed);
    set((prev) => ({
      db: { ...prev.db, settings: { ...prev.db.settings, shop: trimmed } },
    }));
    get().showToast('নাম সেভ হলো', null);
  },

  updateWallets: (walletUpdates) => {
    const current = get().wallets();
    const out: SmeTransaction[] = [];
    const batch: BasicShopMutationEntry[] = [];
    for (const m of ['cash', 'bkash', 'nagad', 'bank'] as SmePaymentMethod[]) {
      const v = walletUpdates[m];
      if (v === undefined || isNaN(v) || v < 0) continue;
      if (Math.round(v) !== Math.round(current[m] || 0)) {
        const t: SmeTransaction = {
          id: uid(),
          type: 'wset',
          date: new Date().toISOString(),
          method: m,
          expected: current[m] || 0,
          counted: v,
        };
        out.push(t);
        batch.push(...buildTransactionUpsertBatch(t, `txn:${t.id}`, makeOpKey));
      }
    }
    if (!out.length) return;
    const opKey = `wset:${out.map((t) => t.id).sort().join(',')}`;
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            txns: [
              ...prev.db.txns,
              ...out.filter((t) => !prev.db.txns.some((x) => x.id === t.id)),
            ],
          },
        }));
        get().showToast('ব্যালেন্স ঠিক করলাম', { txns: out.map((t) => t.id), created: [] });
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — ব্যালেন্স ঠিক করা অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `ব্যালেন্স সেভ হয়নি: ${res.error}` : 'ব্যালেন্স সেভ হয়নি। আবার চেষ্টা করুন।',
          null,
        );
      }
    });
  },

  resetDatabase: async (type) => {
    const fresh = await resetSqlite(type);
    set({
      db: fresh,
      cart: [],
      discount: 0,
      activeSheet: null,
      bakiMode: false,
      bakiFor: null,
      bakiNew: null,
    });
    get().setView('home');
    get().showToast('নতুন দোকান শুরু হলো', null);
  },

  restoreDatabase: (json: string) => {
    try {
      const parsed = JSON.parse(json);
      if (parsed && parsed.v === 1 && Array.isArray(parsed.txns)) {
        resetSqlite('blank').then((fresh) => {
          // Re-populate from parsed
          parsed.products?.forEach(sqliteInsertProduct);
          parsed.parties?.forEach(sqliteInsertParty);
          parsed.txns?.forEach(sqliteInsertTxn);
          if (parsed.settings?.shop) sqliteSaveMeta('shop', parsed.settings.shop);
          if (parsed.settings?.openingCash != null)
            sqliteSaveMeta('openingCash', String(parsed.settings.openingCash));
          persistSqlite();
          const restored: SmeDatabase = {
            ...fresh,
            ...parsed,
            products: parsed.products ?? [],
            parties: parsed.parties ?? [],
            txns: parsed.txns ?? [],
            settings: {
              shop: parsed.settings?.shop ?? fresh.settings.shop,
              openingCash: parsed.settings?.openingCash ?? fresh.settings.openingCash,
            },
          };
          set({ db: restored, cart: [], discount: 0 });
          get().setView('home');
          get().showToast('ব্যাকআপ থেকে সব ফেরত আনলাম', null);
        });
        return true;
      }
    } catch {}
    return false;
  },

  addOpeningBalance: (name, amount, side, since) => {
    const days = { m1: 10, m3: 60, m6: 120, unk: 30 }[since] || 30;
    const dt = new Date(Date.now() - days * 864e5);
    dt.setHours(10, 0, 0, 0);
    const { db } = get();
    const { partyId: pid, newParty, party: p } = prepareParty(db, name, side);
    const t: SmeTransaction = {
      id: uid(),
      type: 'due',
      date: dt.toISOString(),
      partyId: pid,
      amount,
      note: 'কাগজের খাতা থেকে',
      opening: true,
    };
    const opKey = `txn:${t.id}`;
    const batch: BasicShopMutationEntry[] = [
      ...(newParty ? [buildPartyUpsertMutation(newParty)] : []),
      ...buildTransactionUpsertBatch(t, opKey, makeOpKey),
    ];
    erpSync(getActiveScope(), batch, opKey, (res) => {
      if (res.accepted) {
        set((prev) => ({
          db: {
            ...prev.db,
            parties:
              newParty && !prev.db.parties.some((x) => x.id === newParty.id)
                ? [...prev.db.parties, newParty]
                : prev.db.parties,
            txns: prev.db.txns.some((x) => x.id === t.id) ? prev.db.txns : [...prev.db.txns, t],
          },
          activeSheet: null,
        }));
        get().showToast(
          `${poss(p.name)} ${side === 'customer' ? 'পুরনো বাকি' : 'পুরনো দেনা'} ${money(amount)} তোলা হলো`,
          { txns: [t.id], created: newParty ? [{ kind: 'party', id: newParty.id }] : [] },
        );
      } else if (res.pending) {
        get().showToast('নেটওয়ার্ক নেই — পুরনো হিসাব অপেক্ষমাণ আছে', null);
      } else {
        get().showToast(
          res.error ? `পুরনো হিসাব সেভ হয়নি: ${res.error}` : 'পুরনো হিসাব সেভ হয়নি।',
          null,
        );
      }
    });
  },

  // AI Assistant Implementation
  setAiDraft: (draft) => set({ aiDraft: draft }),
  setAiTab: (tab) => set({ aiTab: tab }),

  aiAsk: (textPrompt?: string) => {
    const input = (textPrompt || get().aiDraft).trim();
    if (!input) return;
    // HKA-15: Legacy regex parseAiCommand() is retired; Basic Shop AI uses ERP V2 (V2InvoiceChat).
    const userMsg: AiMessage = { who: 'me', text: input };
    const noticeMsg: AiMessage = {
      who: 'ai',
      r: {
        kind: 'ans',
        text: 'অনুগ্রহ করে ERP AI V2 সহায়ক ব্যবহার করুন — লোকাল regex-ভিত্তিক AI কমান্ড বন্ধ করা হয়েছে।',
      },
      state: null,
    };
    set((prev) => ({
      aiMessages: [...prev.aiMessages, userMsg, noticeMsg],
      aiDraft: '',
      aiTyping: false,
    }));
  },

  aiConfirm: (_idx: number, _phone?: string) => {
    // HKA-15: Local SQL.js/IndexedDB AI mutations are disabled; all AI mutations require ERP V2 confirmation & receipt.
    get().showToast('AI লেনদেন শুধুমাত্র ERP V2 রিসিটের মাধ্যমে অনুমোদিত।');
  },

  aiReject: (idx: number) => {
    set((prev) => {
      const copy = [...prev.aiMessages];
      if (copy[idx]) {
        copy[idx] = { ...copy[idx], state: 'off', no: true };
      }
      return { aiMessages: copy };
    });
  },

  clearAi: () => set({ aiMessages: [] }),
}));

// Bangla Natural Language AI Intent Parser
function parseAiCommand(text: string, db: SmeDatabase): AiParsedCommand {
  const s = norm(text);

  // Undo intent
  if (/বাতিল|ভুল|কেটে দাও/.test(s)) {
    return { kind: 'undo', text: 'শেষ এন্ট্রি বাতিল করব?' };
  }

  // Bulk reminder intent
  if (/সবাইকে মনে|সবাইকে মেসেজ|সবাইকে এসএমএস/.test(s)) {
    return { kind: 'bulk', text: 'সব বাকির কাস্টমারকে রিমাইন্ডার পাঠাবেন?' };
  }

  // Answer Questions
  if (/আজ কত বিক্রি|আজকের বিক্রি|আজ বিক্রি/.test(s)) {
    return { kind: 'ans', rich: { t: 'sales' }, text: 'আজকের বিক্রির হিসাব:' };
  }
  if (/মোট বাকি কত|বাকি পাবো|সব বাকি/.test(s)) {
    return { kind: 'ans', rich: { t: 'dues' }, text: 'মোট বাকি হিসাব:' };
  }
  if (/ক্যাশে কত|ক্যাশ কত|হাতে কত টাকা/.test(s)) {
    return { kind: 'ans', rich: { t: 'cash' }, text: 'ক্যাশ ব্যালেন্স:' };
  }
  if (/কত আছে|স্টক কত/.test(s)) {
    const matchedProd = db.products.find((p) => s.includes(norm(p.name)));
    if (matchedProd) {
      return { kind: 'ans', rich: { t: 'stock', pid: matchedProd.id }, text: `${matchedProd.name} এর স্টক:` };
    }
    return { kind: 'ans', rich: { t: 'stock' }, text: 'দোকানের বর্তমান স্টক:' };
  }

  // Remind party
  if (/মনে করিয়ে দাও|মনে করা|মেসেজ দাও/.test(s)) {
    const p = db.parties.find((x) => x.type === 'customer' && s.includes(norm(x.name)));
    if (p) {
      return { kind: 'remindP', partyId: p.id, name: p.name, text: `${poss(p.name)} বাকি রিমাইন্ডার পাঠাবেন?` };
    }
  }

  // Expense intent
  if (/খরচ|বিল|চা-নাস্তা|ভাড়া/.test(s)) {
    const amt = extractNumber(s);
    if (amt > 0) {
      const cat = guessCat(s);
      return { kind: 'expense', amount: amt, cat, note: text, text: `${cat} খরচ ${money(amt)} লিখবেন?` };
    }
  }

  // Owner Draw intent
  if (/নিলাম|বাসার জন্য|টাকা নিলাম|মালিক/.test(s)) {
    const amt = extractNumber(s);
    if (amt > 0) {
      return { kind: 'draw', amount: amt, dir: 'out', text: `নিজে ক্যাশ থেকে ${money(amt)} নিলেন?` };
    }
  }

  // Payin (customer payment received) intent
  if (/দিয়ে গেছে|জমা দিল|জমা দিয়েছে|পরিশোধ|শোধ/.test(s)) {
    const amt = extractNumber(s);
    const p = db.parties.find((x) => x.type === 'customer' && s.includes(norm(x.name)));
    const custName = p ? p.name : extractName(text) || 'কাস্টমার';
    return {
      kind: 'payin',
      name: custName,
      partyId: p?.id || null,
      amount: amt > 0 ? amt : 500,
      text: `${poss(custName)} থেকে ${money(amt > 0 ? amt : 500)} জমা পেয়েছেন?`,
    };
  }

  // Due sale / Baki sale with products
  if (/বাকি|বাকিতে/.test(s)) {
    const items = extractProducts(s, db.products);
    const p = db.parties.find((x) => x.type === 'customer' && s.includes(norm(x.name)));
    const custName = p ? p.name : extractName(text) || 'কাস্টমার';
    const amt = extractNumber(s);

    if (items.length > 0) {
      return {
        kind: 'dueSale',
        name: custName,
        partyId: p?.id || null,
        items,
        isNew: !p,
        amount: sum(items, (it) => {
          const pr = db.products.find((prod) => prod.id === it.pid);
          return it.qty * (pr?.price || 0);
        }),
      };
    }
    return {
      kind: 'due',
      name: custName,
      partyId: p?.id || null,
      amount: amt > 0 ? amt : 200,
      isNew: !p,
      note: 'ভয়েস থেকে',
    };
  }

  // Product sell / cart
  const detectedItems = extractProducts(s, db.products);
  if (detectedItems.length > 0) {
    return {
      kind: 'cart',
      items: detectedItems,
      amount: sum(detectedItems, (it) => {
        const pr = db.products.find((prod) => prod.id === it.pid);
        return it.qty * (pr?.price || 0);
      }),
    };
  }

  // Quick sale number
  const qNum = extractNumber(s);
  if (qNum > 0) {
    return { kind: 'quick', amount: qNum, text: `${money(qNum)} দ্রুত বিক্রি লিখবেন?` };
  }

  return { kind: 'ans', rich: { t: 'sales' }, text: 'হ্যালো খাতায় আপনাকে স্বাগতম। আপনি বিক্রি, বাকি বা খরচের হিসাব লিখে বা বলে যোগ করতে পারেন।' };
}

function extractNumber(s: string): number {
  const words = s.split(/\s+/);
  for (const w of words) {
    const n = num(w);
    if (!isNaN(n) && n > 0) return n;
    const qnVal = qtyNum(w);
    if (!isNaN(qnVal) && qnVal > 0) return qnVal;
  }
  const match = s.match(/[০-৯0-9]+/);
  return match ? num(match[0]) : 0;
}

function extractName(raw: string): string {
  const parts = raw.split(/\s+/);
  if (parts.length > 0 && parts[0].length >= 2 && !/[০-৯0-9]/.test(parts[0])) {
    return parts[0].replace(/কে|র|ের$/, '');
  }
  return '';
}

function extractProducts(s: string, products: SmeProduct[]): AiParsedItem[] {
  const items: AiParsedItem[] = [];
  for (const p of products) {
    const pn = norm(p.name);
    if (s.includes(pn) || (pn.length >= 3 && s.includes(pn.slice(0, 4)))) {
      const regex = new RegExp(`([০-৯0-9]+|এক|দুই|তিন|চার|পাঁচ|দেড়|আড়াই|আধা)?\\s*(কেজি|লিটার|বোতল|প্যাকেট|হালি|পিস)?\\s*${pn}`);
      const m = s.match(regex);
      let qty = 1;
      if (m && m[1]) {
        const parsedQ = qtyNum(m[1]);
        if (!isNaN(parsedQ) && parsedQ > 0) qty = parsedQ;
      }
      items.push({ pid: p.id, qty });
    }
  }
  return items;
}

// Global Provider component for layout wrapping
export function SmeStoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const businessId = useSessionStore((s) => s.business?.id ?? null);
  const initSqlite = useSmeStore((s) => s.initSqlite);
  const setView = useSmeStore((s) => s.setView);
  const setSelectedPartyId = useSmeStore((s) => s.setSelectedPartyId);

  useEffect(() => {
    setGlobalRouter(router);
    void initSqlite(businessId);
  }, [router, initSqlite, businessId]);

  useEffect(() => {
    if (!pathname) return;
    if (pathname === '/store') {
      setView('home');
    } else if (pathname.startsWith('/store/sell')) {
      setView('sell');
    } else if (pathname.startsWith('/store/khata')) {
      setView('khata');
    } else if (pathname.startsWith('/store/party')) {
      setView('party');
      const parts = pathname.split('/store/party/');
      if (parts[1]) setSelectedPartyId(parts[1]);
    } else if (pathname.startsWith('/store/products')) {
      setView('products');
    } else if (pathname.startsWith('/store/purchase')) {
      setView('purchase');
    } else if (pathname.startsWith('/store/dayclose')) {
      setView('dayclose');
    } else if (pathname.startsWith('/store/reports')) {
      setView('reports');
    } else if (pathname.startsWith('/store/fixit')) {
      setView('fixit');
    } else if (pathname.startsWith('/store/settings')) {
      setView('settings');
    } else if (pathname.startsWith('/store/smslog')) {
      setView('smslog');
    } else if (pathname.startsWith('/store/sms')) {
      setView('sms');
    } else if (pathname.startsWith('/store/more')) {
      setView('more');
    } else if (pathname.startsWith('/store/ai')) {
      setView('ai');
    }
  }, [pathname, setView, setSelectedPartyId]);

  return <>{children}</>;
}
