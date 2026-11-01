// Hello Khata SME Store - Store Context & State Management
// হ্যালো খাতা ক্ষুদ্র ব্যবসায়ী স্টেট ও ফাংশনালিটি

"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { useRouter, usePathname } from "next/navigation";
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
  SmsDeliveryStatus,
  SmsLogEntry,
} from "./types";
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
  QWORDS,
} from "./utils";

const STORAGE_KEY = "hk-mudi-demo-v1";

function createSeedData(): SmeDatabase {
  const now = Date.now();
  const D = 864e5;
  const at = (days: number, h: number, m: number = 0) => {
    const x = new Date(now - days * D);
    x.setHours(h, m, 0, 0);
    return x.toISOString();
  };

  const products: SmeProduct[] = [
    {
      id: "p1",
      name: "মিনিকেট চাল",
      unit: "কেজি",
      price: 75,
      cost: 68,
      low: 5,
    },
    {
      id: "p2",
      name: "সয়াবিন তেল ১ লি.",
      unit: "বোতল",
      price: 185,
      cost: 172,
      low: 5,
    },
    {
      id: "p3",
      name: "চিনি ১ কেজি",
      unit: "প্যাকেট",
      price: 130,
      cost: 118,
      low: 5,
    },
    { id: "p4", name: "ডিম", unit: "হালি", price: 50, cost: 44, low: 5 },
    { id: "p5", name: "মসুর ডাল", unit: "কেজি", price: 110, cost: 98, low: 5 },
    {
      id: "p6",
      name: "লবণ ১ কেজি",
      unit: "প্যাকেট",
      price: 42,
      cost: 36,
      low: 5,
    },
    {
      id: "p7",
      name: "গোসলের সাবান",
      unit: "পিস",
      price: 60,
      cost: null,
      low: 5,
    },
    {
      id: "p8",
      name: "প্রাণ দুধ ৫০০ মি.লি.",
      unit: "প্যাক",
      price: 50,
      cost: 44,
      low: 5,
    },
    {
      id: "p9",
      name: "আটা ২ কেজি",
      unit: "প্যাকেট",
      price: 130,
      cost: 115,
      low: 5,
    },
    {
      id: "p10",
      name: "চা পাতা ২০০ গ্রাম",
      unit: "প্যাকেট",
      price: 120,
      cost: null,
      low: 5,
    },
    {
      id: "p11",
      name: "বিস্কুট",
      unit: "প্যাকেট",
      price: 20,
      cost: 16,
      low: 5,
    },
    {
      id: "p12",
      name: "ডিটারজেন্ট ৫০০ গ্রাম",
      unit: "প্যাকেট",
      price: 95,
      cost: 84,
      low: 5,
    },
  ];

  const parties: SmeParty[] = [
    { id: "c1", type: "customer", name: "সালমা আপা", phone: "01711000001" },
    {
      id: "c2",
      type: "customer",
      name: "করিম (মোড়ের দোকান)",
      phone: "01819000002",
    },
    { id: "c3", type: "customer", name: "জসিম (চায়ের দোকান)", phone: "" },
    { id: "c4", type: "customer", name: "রহিম (বাজার)", phone: "01711000004" },
    { id: "c5", type: "customer", name: "নাসরিন", phone: "" },
    { id: "c6", type: "customer", name: "মিতু", phone: "01911000006" },
    {
      id: "s1",
      type: "supplier",
      name: "আল-আমিন ট্রেডার্স",
      phone: "01711000099",
    },
  ];

  const txns: SmeTransaction[] = [];
  const add = (o: Omit<SmeTransaction, "id">) => txns.push({ id: uid(), ...o });

  const buy: [string, number][] = [
    ["p1", 50],
    ["p2", 12],
    ["p3", 20],
    ["p4", 12],
    ["p5", 15],
    ["p6", 20],
    ["p8", 24],
    ["p9", 10],
    ["p11", 40],
    ["p12", 10],
  ];
  const lines = buy.map(([pid, qty]) => ({
    pid,
    qty,
    cost: products.find((p) => p.id === pid)?.cost || 0,
  }));
  const total = sum(lines, (l) => l.qty * (l.cost || 0));
  add({
    type: "purchase",
    date: at(10, 9),
    partyId: "s1",
    lines,
    total,
    paid: total - 8000,
    method: "cash",
  });

  add({
    type: "due",
    date: at(50, 18),
    partyId: "c2",
    amount: 1500,
    note: "কাগজের খাতা থেকে",
    opening: true,
  });
  add({
    type: "due",
    date: at(45, 19),
    partyId: "c1",
    amount: 3200,
    note: "কাগজের খাতা থেকে",
    opening: true,
  });
  add({
    type: "due",
    date: at(45, 20),
    partyId: "c2",
    amount: 1550,
    note: "মাসিক বাজার",
  });
  add({
    type: "due",
    date: at(32, 17),
    partyId: "c3",
    amount: 1850,
    note: "চায়ের দোকানের মাল",
  });
  add({ type: "due", date: at(20, 18), partyId: "c4", amount: 1300, note: "" });
  add({ type: "due", date: at(18, 19), partyId: "c5", amount: 980, note: "" });
  add({
    type: "payin",
    date: at(9, 11),
    partyId: "c2",
    amount: 1000,
    method: "bkash",
  });
  add({
    type: "payin",
    date: at(3, 12),
    partyId: "c6",
    amount: 200,
    method: "cash",
  });
  add({
    type: "expense",
    date: at(4, 10),
    amount: 1200,
    category: "বিদ্যুৎ",
    note: "বিদ্যুৎ বিল",
    method: "cash",
  });

  const pats: [string, number][][] = [
    [
      ["p1", 2],
      ["p2", 1],
    ],
    [
      ["p3", 1],
      ["p4", 1],
    ],
    [
      ["p8", 2],
      ["p11", 3],
    ],
    [
      ["p5", 1],
      ["p6", 1],
    ],
    [["p9", 1]],
    [
      ["p12", 1],
      ["p7", 1],
    ],
    [
      ["p10", 1],
      ["p3", 1],
    ],
    [
      ["p11", 2],
      ["p8", 1],
    ],
  ];

  const mk = (
    cart: [string, number][],
    date: string,
    method?: SmePaymentMethod,
    partyId?: string | null,
    paid?: number,
  ) => {
    const ls = cart.map(([pid, qty]) => ({
      pid,
      qty,
      price: products.find((p) => p.id === pid)?.price || 0,
    }));
    const t = sum(ls, (l) => l.qty * (l.price || 0));
    add({
      type: "sale",
      date,
      lines: ls,
      total: t,
      paid: paid === undefined ? t : paid,
      method: method || "cash",
      partyId: partyId || null,
    });
  };

  let k = 0;
  for (let d = 6; d >= 1; d--) {
    const n = 5 + (d % 3);
    for (let i = 0; i < n; i++) {
      mk(
        pats[k % pats.length],
        at(d, 9 + Math.floor((i * 12) / n), (i * 17) % 60),
        k % 4 === 3 ? "bkash" : "cash",
      );
      k++;
    }
  }

  mk(
    [
      ["p1", 2],
      ["p2", 1],
      ["p4", 1],
    ],
    at(0, 9, 40),
    "cash",
    "c4",
    200,
  );
  add({
    type: "expense",
    date: at(0, 9, 15),
    amount: 150,
    category: "চা-নাস্তা",
    note: "চা-নাস্তা",
    method: "cash",
  });

  return {
    v: 1,
    sample: true,
    settings: { shop: "রহিম স্টোর", openingCash: 8000 },
    products,
    parties,
    txns,
    sms: {
      balance: 150,
      autoDue: false,
      autoPay: false,
      tpl: { ...SMS_DEF_TPL },
      log: [],
      buys: [{ at: new Date(now - 5 * D).toISOString(), qty: 150, price: 75 }],
      optout: [],
    },
  };
}

interface SmeStoreContextValue {
  db: SmeDatabase;
  currentView: SmeView;
  setView: (view: SmeView, partyId?: string | null) => void;
  selectedPartyId: string | null;
  setSelectedPartyId: (id: string | null) => void;
  activeSheet: SmeSheetType | null;
  activeSheetData: any;
  openSheet: (type: SmeSheetType, data?: any) => void;
  closeSheet: () => void;
  cart: SmeCartItem[];
  addToCart: (productId: string) => void;
  updateCartQty: (index: number, delta: number) => void;
  setCartLine: (index: number, qty: number, price: number) => void;
  removeFromCart: (index: number) => void;
  clearCart: () => void;
  discount: number;
  setDiscount: (amount: number) => void;
  cartTotal: () => number;
  cartSub: () => number;
  cartCost: () => number | null;
  stockOf: (pid: string) => { qty: number; known: boolean };
  stockState: (pid: string) => "ok" | "low" | "out" | "unk";
  balance: (partyId: string) => number;
  lastPayDays: (partyId: string) => { days: number; paid: boolean };
  wallets: (before?: number) => Record<string, number>;
  gaps: () => Array<{
    kind: "cost" | "unk" | "neg" | "phone";
    p?: SmeProduct;
    c?: SmeParty;
    qty?: number;
    b?: number;
  }>;
  sanity: (type: string, amount: number, partyId?: string | null) => string;
  toast: SmeToastState | null;
  showToast: (msg: string, action?: ToastAction | null) => void;
  undo: () => void;
  dismissNudge: boolean;
  setDismissNudge: (val: boolean) => void;
  // Transaction helpers
  doCashSale: () => void;
  doCheckout: (
    method: SmePaymentMethod,
    name: string | null,
    paid: number | null,
    sendSms: boolean,
  ) => void;
  doQuickSale: (amount: number, method: SmePaymentMethod) => void;
  doGiveDue: (name: string, amount: number, note?: string) => string;
  doReceivePayment: (
    name: string,
    amount: number,
    method: SmePaymentMethod,
  ) => string;
  doPaySupplier: (
    name: string,
    amount: number,
    method: SmePaymentMethod,
  ) => void;
  doExpense: (
    amount: number,
    note: string,
    category: string,
    method: SmePaymentMethod,
  ) => void;
  doOwnerDraw: (
    amount: number,
    dir: "in" | "out",
    method: SmePaymentMethod,
  ) => void;
  doRecordPurchase: (purchaseData: {
    sup: string;
    lines: Array<{ n: string; q: string; c: string; s: string }>;
    pay: "full" | "due" | "part";
    paid: string;
    method: SmePaymentMethod;
  }) => boolean;
  doCloseDay: (counted: number, reason?: string) => void;
  doDeleteTxn: (id: string) => void;
  // Product & party management
  createProduct: (product: {
    name: string;
    unit: string;
    price: number;
    cost?: number | null;
    low?: number;
  }) => SmeProduct;
  updateProduct: (
    id: string,
    updates: Partial<SmeProduct>,
    countAdjust?: number,
  ) => void;
  updateParty: (id: string, name: string, phone: string) => void;
  findOrCreateParty: (name: string, type: "customer" | "supplier") => string;
  // SMS actions
  sendSms: (
    partyId: string,
    kind: "reminder" | "due" | "payment" | "receipt",
    text: string,
    opts?: any,
  ) => { ok: boolean; reason?: string; parts?: number };
  smsCheck: (
    p: SmeParty | null | undefined,
    kind: "reminder" | "due" | "payment" | "receipt",
    text: string,
  ) => {
    ok: boolean;
    reason?: string;
    fix?: string;
    parts: number;
    night?: boolean;
  };
  smsFill: (
    kind: "reminder" | "due" | "payment" | "receipt",
    p: SmeParty,
    vars?: { amount?: number },
  ) => string;
  toggleSmsAuto: (key: "autoDue" | "autoPay") => void;
  toggleSmsOptout: (partyId: string) => void;
  saveSmsTemplates: (templates: Record<string, string>) => void;
  buySmsPack: (packIndex: number) => void;
  retrySms: (smsId: string) => void;
  // Settings & DB
  saveShopName: (name: string) => void;
  updateWallets: (walletUpdates: Record<string, number>) => void;
  resetDatabase: (type: "sample" | "blank") => void;
  restoreDatabase: (json: string) => boolean;
  addOpeningBalance: (
    name: string,
    amount: number,
    side: "customer" | "supplier",
    since: string,
  ) => void;
}

const SmeStoreContext = createContext<SmeStoreContextValue | null>(null);

export function SmeStoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SmeDatabase>(() => {
    if (typeof window === "undefined") return createSeedData();
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.v === 1) return parsed;
      }
    } catch {}
    return createSeedData();
  });

  const [currentView, setViewRaw] = useState<SmeView>("home");
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<SmeSheetType | null>(null);
  const [activeSheetData, setActiveSheetData] = useState<any>(null);
  const [cart, setCart] = useState<SmeCartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [dismissNudge, setDismissNudge] = useState<boolean>(false);
  const [toast, setToast] = useState<SmeToastState | null>(null);

  const router = useRouter();
  const pathname = usePathname();

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {}
  }, [db]);

  const viewToPath = useCallback(
    (view: SmeView, partyId?: string | null): string => {
      switch (view) {
        case "sell":
          return "/store/sell";
        case "khata":
          return "/store/khata";
        case "party": {
          const pid = partyId || selectedPartyId;
          return pid ? `/store/party/${pid}` : "/store/party";
        }
        case "more":
          return "/store/more";
        case "products":
          return "/store/products";
        case "purchase":
          return "/store/purchase";
        case "dayclose":
          return "/store/dayclose";
        case "reports":
          return "/store/reports";
        case "fixit":
          return "/store/fixit";
        case "settings":
          return "/store/settings";
        case "history":
          return "/store/history";
        case "sms":
          return "/store/sms";
        case "smslog":
          return "/store/smslog";
        case "home":
        default:
          return "/store";
      }
    },
    [selectedPartyId]
  );

  const setView = useCallback(
    (view: SmeView, partyId?: string | null) => {
      setViewRaw(view);
      if (partyId !== undefined) setSelectedPartyId(partyId);
      setActiveSheet(null);
      if (typeof window !== "undefined") window.scrollTo(0, 0);

      const targetPath = viewToPath(view, partyId);
      if (pathname && pathname !== targetPath) {
        router.push(targetPath);
      }
    },
    [router, pathname, viewToPath]
  );

  // Synchronize currentView from Next.js App Router pathname
  useEffect(() => {
    if (!pathname) return;
    if (pathname === "/store") {
      setViewRaw("home");
    } else if (pathname.startsWith("/store/sell")) {
      setViewRaw("sell");
    } else if (pathname.startsWith("/store/khata")) {
      setViewRaw("khata");
    } else if (pathname.startsWith("/store/party")) {
      setViewRaw("party");
      const parts = pathname.split("/store/party/");
      if (parts[1]) {
        setSelectedPartyId(parts[1]);
      }
    } else if (pathname.startsWith("/store/products")) {
      setViewRaw("products");
    } else if (pathname.startsWith("/store/purchase")) {
      setViewRaw("purchase");
    } else if (pathname.startsWith("/store/dayclose")) {
      setViewRaw("dayclose");
    } else if (pathname.startsWith("/store/reports")) {
      setViewRaw("reports");
    } else if (pathname.startsWith("/store/history")) {
      setViewRaw("history");
    } else if (pathname.startsWith("/store/fixit")) {
      setViewRaw("fixit");
    } else if (pathname.startsWith("/store/settings")) {
      setViewRaw("settings");
    } else if (pathname.startsWith("/store/smslog")) {
      setViewRaw("smslog");
    } else if (pathname.startsWith("/store/sms")) {
      setViewRaw("sms");
    } else if (pathname.startsWith("/store/more")) {
      setViewRaw("more");
    }
  }, [pathname]);

  const openSheet = useCallback((type: SmeSheetType, data: any = {}) => {
    setActiveSheet(type);
    setActiveSheetData(data);
  }, []);

  const closeSheet = useCallback(() => {
    setActiveSheet(null);
    setActiveSheetData(null);
  }, []);

  const showToast = useCallback((msg: string, action?: ToastAction | null) => {
    setToast({ msg, action });
  }, []);

  // Stock calculations
  const stockOf = useCallback(
    (pid: string): { qty: number; known: boolean } => {
      let q = 0;
      let known = false;
      for (const t of db.txns) {
        if (t.type === "sale" && t.lines) {
          for (const l of t.lines) if (l.pid === pid) q -= l.qty;
        } else if (t.type === "return") {
          if (t.restock && t.lines)
            for (const l of t.lines) if (l.pid === pid) q += l.qty;
        } else if (t.type === "purchase" && t.lines) {
          for (const l of t.lines)
            if (l.pid === pid) {
              q += l.qty;
              known = true;
            }
        } else if (t.type === "adjust" && t.lines) {
          for (const l of t.lines)
            if (l.pid === pid) {
              q += l.delta || 0;
              known = true;
            }
        }
      }
      return { qty: q, known };
    },
    [db.txns],
  );

  const stockState = useCallback(
    (pid: string): "ok" | "low" | "out" | "unk" => {
      const s = stockOf(pid);
      const p = db.products.find((x) => x.id === pid);
      if (!s.known) return "unk";
      if (s.qty <= 0) return "out";
      if (s.qty <= (p?.low || 5)) return "low";
      return "ok";
    },
    [db.products, stockOf],
  );

  // Balance calculations
  const balance = useCallback(
    (partyId: string): number => {
      let b = 0;
      for (const t of db.txns) {
        if (t.partyId !== partyId) continue;
        if (t.type === "sale" || t.type === "purchase")
          b += (t.total || 0) - (t.paid || 0);
        else if (t.type === "due") b += t.amount || 0;
        else if (t.type === "payin" || t.type === "payout") b -= t.amount || 0;
        else if (t.type === "return" && t.refund === "due") b -= t.total || 0;
      }
      return b;
    },
    [db.txns],
  );

  const lastPayDays = useCallback(
    (partyId: string): { days: number; paid: boolean } => {
      let last: number | null = null;
      let first: number | null = null;
      for (const t of db.txns) {
        if (t.partyId !== partyId) continue;
        const x = new Date(t.date).getTime();
        if (first === null || x < first) first = x;
        if (
          (t.type === "payin" || t.type === "payout") &&
          (last === null || x > last)
        )
          last = x;
      }
      if (first === null) return { days: 0, paid: false };
      return {
        days: daysSince(last !== null ? last : first),
        paid: last !== null,
      };
    },
    [db.txns],
  );

  const wallets = useCallback(
    (before?: number): Record<string, number> => {
      const m: Record<string, number> = {
        cash: db.settings.openingCash || 0,
        bkash: 0,
        nagad: 0,
        bank: 0,
      };
      for (const t of db.txns) {
        if (before !== undefined && new Date(t.date).getTime() >= before)
          continue;
        const f: Record<string, number> = (() => {
          switch (t.type) {
            case "sale":
              return t.paid && t.method ? { [t.method]: t.paid } : {};
            case "return":
              return t.refund === "cash"
                ? { [t.method || "cash"]: -(t.total || 0) }
                : {};
            case "payin":
              return t.method ? { [t.method]: t.amount || 0 } : {};
            case "purchase":
              return t.paid && t.method ? { [t.method]: -t.paid } : {};
            case "payout":
              return t.method ? { [t.method]: -(t.amount || 0) } : {};
            case "expense":
              return t.method ? { [t.method]: -(t.amount || 0) } : {};
            case "draw":
              return t.method
                ? {
                    [t.method]:
                      t.dir === "in" ? t.amount || 0 : -(t.amount || 0),
                  }
                : {};
            case "close":
              return { cash: (t.counted || 0) - (t.expected || 0) };
            case "wset":
              return t.method
                ? { [t.method]: (t.counted || 0) - (t.expected || 0) }
                : {};
            default:
              return {};
          }
        })();
        for (const k in f) m[k] = (m[k] || 0) + f[k];
      }
      return m;
    },
    [db.settings.openingCash, db.txns],
  );

  const gaps = useCallback(() => {
    const g: Array<{
      kind: "cost" | "unk" | "neg" | "phone";
      p?: SmeProduct;
      c?: SmeParty;
      qty?: number;
      b?: number;
    }> = [];
    for (const p of db.products) {
      if (p.cost === null) g.push({ kind: "cost", p });
      const s = stockOf(p.id);
      if (!s.known) g.push({ kind: "unk", p });
      else if (s.qty < 0) g.push({ kind: "neg", p, qty: s.qty });
    }
    for (const c of db.parties.filter((x) => x.type === "customer")) {
      const b = balance(c.id);
      if (!c.phone && b > 0) g.push({ kind: "phone", c, b });
    }
    return g;
  }, [db.parties, db.products, stockOf, balance]);

  const sanity = useCallback(
    (type: string, amount: number, partyId?: string | null): string => {
      const now = Date.now();
      const dup = db.txns.find(
        (t) =>
          t.type === type &&
          (t.partyId || null) === (partyId || null) &&
          Math.round(t.amount !== undefined ? t.amount : t.total || 0) ===
            Math.round(amount) &&
          now - new Date(t.date).getTime() < 120000,
      );
      if (dup) {
        const mins = Math.max(
          1,
          Math.round((now - new Date(dup.date).getTime()) / 60000),
        );
        return `একই এন্ট্রি ${bn(mins)} মিনিট আগে আছে।`;
      }
      const past = db.txns
        .filter((t) => t.type === type)
        .map((t) => (t.amount !== undefined ? t.amount : t.total || 0))
        .filter((v) => v > 0)
        .sort((a, b) => a - b);
      if (past.length >= 5) {
        const med = past[Math.floor(past.length / 2)];
        if (amount > med * 10)
          return `${money(amount)}, ঠিক তো? সাধারণত ${money(med)}-এর মতো হয়।`;
      }
      return "";
    },
    [db.txns],
  );

  // Cart operations
  const addToCart = useCallback(
    (productId: string) => {
      const p = db.products.find((x) => x.id === productId);
      if (!p) return;
      setCart((prev) => {
        const found = prev.find((item) => item.pid === productId);
        if (found) {
          return prev.map((item) =>
            item.pid === productId ? { ...item, qty: item.qty + 1 } : item,
          );
        }
        return [...prev, { pid: productId, qty: 1, price: p.price }];
      });
    },
    [db.products],
  );

  const updateCartQty = useCallback((index: number, delta: number) => {
    setCart((prev) => {
      const copy = [...prev];
      if (!copy[index]) return prev;
      const newQty = Math.round((copy[index].qty + delta) * 1000) / 1000;
      if (newQty <= 0) {
        copy.splice(index, 1);
      } else {
        copy[index] = { ...copy[index], qty: newQty };
      }
      return copy;
    });
  }, []);

  const setCartLine = useCallback(
    (index: number, qty: number, price: number) => {
      setCart((prev) => {
        const copy = [...prev];
        if (!copy[index]) return prev;
        copy[index] = { ...copy[index], qty, price };
        return copy;
      });
    },
    [],
  );

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => {
      const copy = [...prev];
      copy.splice(index, 1);
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setDiscount(0);
  }, []);

  const cartSub = useCallback(() => {
    return Math.round(sum(cart, (l) => l.qty * l.price) * 100) / 100;
  }, [cart]);

  const cartTotal = useCallback(() => {
    return Math.max(0, cartSub() - discount);
  }, [cartSub, discount]);

  const cartCost = useCallback((): number | null => {
    let c = 0;
    let known = true;
    for (const l of cart) {
      const p = db.products.find((x) => x.id === l.pid);
      if (p && p.cost !== null) c += p.cost * l.qty;
      else known = false;
    }
    return known ? c : null;
  }, [cart, db.products]);

  // Party helpers
  const findOrCreateParty = useCallback(
    (name: string, type: "customer" | "supplier"): string => {
      const trimmed = name.trim();
      const n = norm(trimmed);
      const existing = db.parties.find(
        (p) =>
          p.type === type && (norm(p.name) === n || norm(p.name).startsWith(n)),
      );
      if (existing) return existing.id;
      const newId = uid();
      const newParty: SmeParty = { id: newId, type, name: trimmed, phone: "" };
      setDb((prev) => ({ ...prev, parties: [...prev.parties, newParty] }));
      return newId;
    },
    [db.parties],
  );

  // SMS Helpers
  const smsFill = useCallback(
    (
      kind: "reminder" | "due" | "payment" | "receipt",
      p: SmeParty,
      vars?: { amount?: number },
    ): string => {
      const b = balance(p.id);
      const tpl = db.sms.tpl[kind] || SMS_DEF_TPL[kind];
      return tpl
        .replace(/\{shop\}/g, db.settings.shop)
        .replace(/\{name\}/g, p.name)
        .replace(/\{due\}/g, money(Math.max(0, b)))
        .replace(/\{amount\}/g, money(vars?.amount || 0));
    },
    [balance, db.settings.shop, db.sms.tpl],
  );

  const smsCheck = useCallback(
    (
      p: SmeParty | null | undefined,
      kind: "reminder" | "due" | "payment" | "receipt",
      text: string,
    ) => {
      const pr = smsParts(text);
      if (!p || !validPhone(p.phone))
        return {
          ok: false,
          reason: "ফোন নম্বর নেই",
          fix: "phone",
          parts: pr.parts,
        };
      if (kind === "reminder" && db.sms.optout.includes(p.id))
        return {
          ok: false,
          reason: "এই কাস্টমারের রিমাইন্ডার বন্ধ",
          parts: pr.parts,
        };
      if (kind === "reminder" && balance(p.id) <= 0)
        return { ok: false, reason: "বাকি নেই", parts: pr.parts };
      if (kind === "reminder") {
        const last = db.sms.log
          .filter(
            (e) =>
              e.partyId === p.id &&
              e.kind === "reminder" &&
              e.status !== "failed" &&
              e.status !== "cancelled",
          )
          .map((e) => new Date(e.at).getTime())
          .sort((a, b) => b - a)[0];
        if (last && Date.now() - last < 3 * 864e5) {
          const d = Math.floor((Date.now() - last) / 864e5);
          return {
            ok: false,
            reason: `রিমাইন্ডার গেছে ${d ? bn(d) + " দিন আগে" : "আজ"}, ৩ দিনে একবার`,
            parts: pr.parts,
          };
        }
      }
      if (
        db.sms.log.some(
          (e) =>
            e.to === p.phone &&
            e.text === text &&
            e.status !== "failed" &&
            e.status !== "cancelled" &&
            Date.now() - new Date(e.at).getTime() < 600000,
        )
      ) {
        return {
          ok: false,
          reason: "একই মেসেজ একটু আগে গেছে",
          parts: pr.parts,
        };
      }
      const bad = smsBadWords(text);
      if (bad.length)
        return {
          ok: false,
          reason: `মেসেজে কড়া কথা আছে (${bad.join(", ")})`,
          parts: pr.parts,
        };
      if (db.sms.balance < pr.parts)
        return {
          ok: false,
          reason: "SMS ব্যালেন্স নেই",
          fix: "buy",
          parts: pr.parts,
        };
      return {
        ok: true,
        parts: pr.parts,
        night: kind === "reminder" && isNight(),
      };
    },
    [balance, db.sms.balance, db.sms.log, db.sms.optout],
  );

  const sendSms = useCallback(
    (
      partyId: string,
      kind: "reminder" | "due" | "payment" | "receipt",
      text: string,
      opts: any = {},
    ) => {
      const p = db.parties.find((x) => x.id === partyId);
      const c = smsCheck(p, kind, text);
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
        status: c.night || opts.delayMs ? "scheduled" : "queued",
        statusAt: now,
        txnId: opts.txnId || null,
      };
      setDb((prev) => ({
        ...prev,
        sms: {
          ...prev.sms,
          balance: prev.sms.balance - c.parts,
          log: [newEntry, ...prev.sms.log],
        },
      }));
      return c;
    },
    [db.parties, smsCheck],
  );

  // Commit transaction helper
  const commit = useCallback(
    (
      list: SmeTransaction[],
      created: Array<{ kind: "party" | "product"; id: string }>,
      msg: string,
    ) => {
      const withIds = list.map((t) => ({
        ...t,
        id: t.id || uid(),
        date: t.date || new Date().toISOString(),
      }));
      setDb((prev) => ({
        ...prev,
        txns: [...prev.txns, ...withIds],
      }));
      showToast(msg, { txns: withIds.map((t) => t.id), created });
    },
    [showToast],
  );

  // Undo transaction
  const undo = useCallback(() => {
    if (!toast || !toast.action) return;
    const a = toast.action;
    if (a.restore) {
      setDb((prev) => ({ ...prev, txns: [...prev.txns, a.restore!] }));
      showToast("এন্ট্রি ফেরত আনলাম", null);
      return;
    }
    setDb((prev) => {
      let filteredTxns = prev.txns.filter((t) => !a.txns.includes(t.id));
      let filteredParties = prev.parties;
      let filteredProducts = prev.products;
      for (const c of a.created) {
        if (
          c.kind === "party" &&
          !filteredTxns.some((t) => t.partyId === c.id)
        ) {
          filteredParties = filteredParties.filter((p) => p.id !== c.id);
        }
        if (
          c.kind === "product" &&
          !filteredTxns.some((t) => (t.lines || []).some((l) => l.pid === c.id))
        ) {
          filteredProducts = filteredProducts.filter(
            (p: SmeProduct) => p.id !== c.id,
          );
        }
      }
      return {
        ...prev,
        txns: filteredTxns,
        parties: filteredParties,
        products: filteredProducts,
      };
    });
    showToast("শেষ এন্ট্রি বাতিল করলাম", null);
  }, [showToast, toast]);

  // Business transactions
  const doCashSale = useCallback(() => {
    const tot = cartTotal();
    if (!cart.length) return;
    const lines = cart.map((l) => ({ pid: l.pid, qty: l.qty, price: l.price }));
    const t: SmeTransaction = {
      id: uid(),
      type: "sale",
      date: new Date().toISOString(),
      lines,
      total: tot,
      paid: tot,
      method: "cash",
      partyId: null,
      discount,
    };
    commit([t], [], `${money(tot)} বিক্রি হলো`);
    clearCart();
    setActiveSheet(null);
  }, [cart, cartTotal, clearCart, commit, discount]);

  const doCheckout = useCallback(
    (
      method: SmePaymentMethod,
      name: string | null,
      paid: number | null,
      shouldSendSms: boolean,
    ) => {
      const tot = cartTotal();
      if (!cart.length) return;
      const created: Array<{ kind: "party" | "product"; id: string }> = [];
      let partyId: string | null = null;
      if (name && name.trim()) {
        partyId = findOrCreateParty(name.trim(), "customer");
      }
      const actualPaid = paid === null ? tot : paid;
      const lines = cart.map((l) => ({
        pid: l.pid,
        qty: l.qty,
        price: l.price,
      }));
      const t: SmeTransaction = {
        id: uid(),
        type: "sale",
        date: new Date().toISOString(),
        lines,
        total: tot,
        paid: actualPaid,
        method,
        partyId,
        discount,
      };
      const p = partyId ? db.parties.find((x) => x.id === partyId) : null;
      const dueRemaining = tot - actualPaid;
      let msg = `${money(tot)} বিক্রি হলো`;
      if (p && dueRemaining > 0) {
        msg += `। ${poss(p.name)} বাকি এখন ${money(balance(p.id) + dueRemaining)}`;
      }
      commit([t], created, msg);
      if (partyId && shouldSendSms) {
        const text = smsFill(dueRemaining > 0 ? "due" : "receipt", p!, {
          amount: tot,
        });
        sendSms(partyId, dueRemaining > 0 ? "due" : "receipt", text, {
          txnId: t.id,
          delayMs: 8000,
        });
      }
      clearCart();
      setActiveSheet(null);
    },
    [
      balance,
      cart,
      cartTotal,
      clearCart,
      commit,
      db.parties,
      discount,
      findOrCreateParty,
      sendSms,
      smsFill,
    ],
  );

  const doQuickSale = useCallback(
    (amount: number, method: SmePaymentMethod) => {
      const t: SmeTransaction = {
        id: uid(),
        type: "sale",
        date: new Date().toISOString(),
        lines: [],
        total: amount,
        paid: amount,
        method,
        partyId: null,
        quick: true,
      };
      commit([t], [], `${money(amount)} দ্রুত বিক্রি রাখলাম`);
    },
    [commit],
  );

  const doGiveDue = useCallback(
    (name: string, amount: number, note: string = ""): string => {
      const created: Array<{ kind: "party" | "product"; id: string }> = [];
      const pid = findOrCreateParty(name, "customer");
      const t: SmeTransaction = {
        id: uid(),
        type: "due",
        date: new Date().toISOString(),
        partyId: pid,
        amount,
        note: note.trim(),
      };
      const p = db.parties.find((x) => x.id === pid) || { name };
      commit(
        [t],
        created,
        `${poss(p.name)} বাকি এখন ${money(balance(pid) + amount)}`,
      );
      if (db.sms.autoDue && p) {
        const text = smsFill("due", p as SmeParty, { amount });
        sendSms(pid, "due", text, { txnId: t.id, delayMs: 8000 });
      }
      return pid;
    },
    [
      balance,
      commit,
      db.parties,
      db.sms.autoDue,
      findOrCreateParty,
      sendSms,
      smsFill,
    ],
  );

  const doReceivePayment = useCallback(
    (name: string, amount: number, method: SmePaymentMethod): string => {
      const created: Array<{ kind: "party" | "product"; id: string }> = [];
      const pid = findOrCreateParty(name, "customer");
      const t: SmeTransaction = {
        id: uid(),
        type: "payin",
        date: new Date().toISOString(),
        partyId: pid,
        amount,
        method,
      };
      const p = db.parties.find((x) => x.id === pid) || { name };
      const newBal = balance(pid) - amount;
      let msg = "জমা নিলাম। ";
      if (newBal > 0) msg += `বাকি থাকলো ${money(newBal)}`;
      else if (newBal < 0) msg += `${money(-newBal)} অগ্রিম জমা থাকলো`;
      else msg += "বাকি শোধ হয়ে গেছে";
      commit([t], created, msg);
      if (db.sms.autoPay && p) {
        const text = smsFill("payment", p as SmeParty, { amount });
        sendSms(pid, "payment", text, { txnId: t.id, delayMs: 8000 });
      }
      return pid;
    },
    [
      balance,
      commit,
      db.parties,
      db.sms.autoPay,
      findOrCreateParty,
      sendSms,
      smsFill,
    ],
  );

  const doPaySupplier = useCallback(
    (name: string, amount: number, method: SmePaymentMethod) => {
      const created: Array<{ kind: "party" | "product"; id: string }> = [];
      const pid = findOrCreateParty(name, "supplier");
      const t: SmeTransaction = {
        id: uid(),
        type: "payout",
        date: new Date().toISOString(),
        partyId: pid,
        amount,
        method,
      };
      const p = db.parties.find((x) => x.id === pid) || { name };
      commit(
        [t],
        created,
        `${poss(p.name)} কাছে দেনা ${money(Math.max(0, balance(pid) - amount))}`,
      );
    },
    [balance, commit, db.parties, findOrCreateParty],
  );

  const doExpense = useCallback(
    (
      amount: number,
      note: string,
      category: string,
      method: SmePaymentMethod,
    ) => {
      const cat = category || guessCat(note);
      const t: SmeTransaction = {
        id: uid(),
        type: "expense",
        date: new Date().toISOString(),
        amount,
        note: note || cat,
        category: cat,
        method,
      };
      commit([t], [], `${cat} খরচে ${money(amount)} যোগ হলো`);
    },
    [commit],
  );

  const doOwnerDraw = useCallback(
    (amount: number, dir: "in" | "out", method: SmePaymentMethod) => {
      const t: SmeTransaction = {
        id: uid(),
        type: "draw",
        date: new Date().toISOString(),
        amount,
        dir,
        method,
      };
      commit(
        [t],
        [],
        dir === "out"
          ? `নিজে নিলেন ${money(amount)}। লাভ থেকে কাটা হয়নি।`
          : `দোকানে ${money(amount)} দিলেন`,
      );
    },
    [commit],
  );

  const doRecordPurchase = useCallback(
    (data: {
      sup: string;
      lines: Array<{ n: string; q: string; c: string; s: string }>;
      pay: "full" | "due" | "part";
      paid: string;
      method: SmePaymentMethod;
    }): boolean => {
      const validLines = data.lines.filter((l) => l.n.trim());
      if (!validLines.length) return false;

      const created: Array<{ kind: "party" | "product"; id: string }> = [];
      const processedLines: any[] = [];
      const updatedProducts = [...db.products];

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
          created.push({ kind: "product", id: existing.id });
        } else {
          if (c > 0) existing.cost = c;
          if (s > 0) existing.price = s;
        }

        processedLines.push({
          pid: existing.id,
          qty: q,
          cost: c > 0 ? c : existing.cost,
        });
      }

      const total = sum(processedLines, (l) => l.qty * (l.cost || 0));
      let paidAmount =
        data.pay === "full" ? total : data.pay === "due" ? 0 : num(data.paid);
      if (isNaN(paidAmount) || paidAmount < 0) paidAmount = 0;
      if (paidAmount > total) paidAmount = total;

      const pid = data.sup.trim()
        ? findOrCreateParty(data.sup.trim(), "supplier")
        : null;
      const t: SmeTransaction = {
        id: uid(),
        type: "purchase",
        date: new Date().toISOString(),
        partyId: pid,
        lines: processedLines,
        total,
        paid: paidAmount,
        method: data.method || "cash",
      };

      setDb((prev) => ({
        ...prev,
        products: updatedProducts,
        txns: [...prev.txns, t],
      }));

      const dueAmount = total - paidAmount;
      const supplierName = pid
        ? db.parties.find((x) => x.id === pid)?.name
        : "";
      let msg = `কেনা সেভ হলো: ${money(total)}`;
      if (dueAmount > 0)
        msg += `, ${supplierName ? poss(supplierName) : ""} কাছে দেনা ${money(dueAmount)}`;

      showToast(msg, { txns: [t.id], created });
      return true;
    },
    [db.parties, db.products, findOrCreateParty, showToast],
  );

  const doCloseDay = useCallback(
    (counted: number, reason: string = "") => {
      const exp = wallets().cash;
      const diff = counted - exp;
      const t: SmeTransaction = {
        id: uid(),
        type: "close",
        date: new Date().toISOString(),
        expected: exp,
        counted,
        reason,
      };
      commit(
        [t],
        [],
        Math.round(diff) === 0
          ? "দিন শেষ। ক্যাশ মিলে গেছে।"
          : `দিন শেষ। ${money(Math.abs(diff))} ${diff < 0 ? "কম" : "বেশি"} লিখে রাখলাম।`,
      );
    },
    [commit, wallets],
  );

  const doDeleteTxn = useCallback(
    (id: string) => {
      const txn = db.txns.find((x) => x.id === id);
      if (!txn) return;
      setDb((prev) => ({
        ...prev,
        txns: prev.txns.filter((t) => t.id !== id),
      }));
      showToast("এন্ট্রি বাতিল হলো", { txns: [], created: [], restore: txn });
      setActiveSheet(null);
    },
    [db.txns, showToast],
  );

  // Product & party mutation
  const createProduct = useCallback(
    (product: {
      name: string;
      unit: string;
      price: number;
      cost?: number | null;
      low?: number;
    }): SmeProduct => {
      const newP: SmeProduct = {
        id: uid(),
        name: product.name.trim(),
        unit: product.unit.trim() || guessUnit(product.name),
        price: product.price,
        cost: product.cost ?? null,
        low: product.low || 5,
      };
      setDb((prev) => ({ ...prev, products: [...prev.products, newP] }));
      return newP;
    },
    [],
  );

  const updateProduct = useCallback(
    (id: string, updates: Partial<SmeProduct>, countAdjust?: number) => {
      setDb((prev) => {
        const updated = prev.products.map((p) =>
          p.id === id ? { ...p, ...updates } : p,
        );
        return { ...prev, products: updated };
      });
      if (countAdjust !== undefined && !isNaN(countAdjust)) {
        const curStock = stockOf(id).qty;
        const delta = countAdjust - curStock;
        if (delta !== 0) {
          const adjustTxn: SmeTransaction = {
            id: uid(),
            type: "adjust",
            date: new Date().toISOString(),
            lines: [{ pid: id, qty: 0, delta }],
          };
          commit([adjustTxn], [], "স্টক ঠিক করলাম");
        }
      }
    },
    [commit, stockOf],
  );

  const updateParty = useCallback(
    (id: string, name: string, phone: string) => {
      setDb((prev) => ({
        ...prev,
        parties: prev.parties.map((p) =>
          p.id === id ? { ...p, name: name.trim(), phone: phone.trim() } : p,
        ),
      }));
      showToast("সেভ হলো", null);
    },
    [showToast],
  );

  // SMS settings
  const toggleSmsAuto = useCallback((key: "autoDue" | "autoPay") => {
    setDb((prev) => ({
      ...prev,
      sms: { ...prev.sms, [key]: !prev.sms[key] },
    }));
  }, []);

  const toggleSmsOptout = useCallback((partyId: string) => {
    setDb((prev) => {
      const isOptedOut = prev.sms.optout.includes(partyId);
      return {
        ...prev,
        sms: {
          ...prev.sms,
          optout: isOptedOut
            ? prev.sms.optout.filter((id) => id !== partyId)
            : [...prev.sms.optout, partyId],
        },
      };
    });
  }, []);

  const saveSmsTemplates = useCallback(
    (templates: Record<string, string>) => {
      setDb((prev) => ({
        ...prev,
        sms: { ...prev.sms, tpl: templates },
      }));
      showToast("মেসেজের লেখা সেভ হলো", null);
    },
    [showToast],
  );

  const buySmsPack = useCallback(
    (packIndex: number) => {
      const [q, pr] = SMS_PACKS[packIndex] || [100, 50];
      setDb((prev) => ({
        ...prev,
        sms: {
          ...prev.sms,
          balance: prev.sms.balance + q,
          buys: [
            { at: new Date().toISOString(), qty: q, price: pr },
            ...prev.sms.buys,
          ],
        },
      }));
      showToast(
        `${bn(q)}টি SMS যোগ হলো। ব্যালেন্স ${bn(db.sms.balance + q)}টি`,
        null,
      );
    },
    [db.sms.balance, showToast],
  );

  const retrySms = useCallback(
    (smsId: string) => {
      const entry = db.sms.log.find((x) => x.id === smsId);
      if (!entry) return;
      const p = db.parties.find((x) => x.id === entry.partyId);
      if (!p) return;
      sendSms(p.id, entry.kind, entry.text);
    },
    [db.parties, db.sms.log, sendSms],
  );

  // Settings
  const saveShopName = useCallback(
    (name: string) => {
      setDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, shop: name.trim() },
      }));
      showToast("নাম সেভ হলো", null);
    },
    [showToast],
  );

  const updateWallets = useCallback(
    (walletUpdates: Record<string, number>) => {
      const current = wallets();
      const out: SmeTransaction[] = [];
      for (const m of [
        "cash",
        "bkash",
        "nagad",
        "bank",
      ] as SmePaymentMethod[]) {
        const v = walletUpdates[m];
        if (v === undefined || isNaN(v) || v < 0) continue;
        if (Math.round(v) !== Math.round(current[m] || 0)) {
          out.push({
            id: uid(),
            type: "wset",
            date: new Date().toISOString(),
            method: m,
            expected: current[m] || 0,
            counted: v,
          });
        }
      }
      if (out.length) {
        commit([out[0], ...out.slice(1)], [], "ব্যালেন্স ঠিক করলাম");
      }
    },
    [commit, wallets],
  );

  const resetDatabase = useCallback(
    (type: "sample" | "blank") => {
      const fresh =
        type === "sample"
          ? createSeedData()
          : {
              v: 1,
              sample: false,
              settings: { shop: "আমার দোকান", openingCash: 0 },
              products: [],
              parties: [],
              txns: [],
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
      setDb(fresh);
      setCart([]);
      setDiscount(0);
      setView("home");
      showToast(
        type === "sample" ? "উদাহরণ ডেটা আনা হলো" : "নতুন দোকান শুরু হলো",
        null,
      );
    },
    [setView, showToast],
  );

  const restoreDatabase = useCallback(
    (json: string): boolean => {
      try {
        const parsed = JSON.parse(json);
        if (parsed && parsed.v === 1 && Array.isArray(parsed.txns)) {
          setDb(parsed);
          setCart([]);
          setDiscount(0);
          setView("home");
          showToast("ব্যাকআপ থেকে সব ফেরত আনলাম", null);
          return true;
        }
      } catch {}
      return false;
    },
    [setView, showToast],
  );

  const addOpeningBalance = useCallback(
    (
      name: string,
      amount: number,
      side: "customer" | "supplier",
      since: string,
    ) => {
      const days = { m1: 10, m3: 60, m6: 120, unk: 30 }[since] || 30;
      const dt = new Date(Date.now() - days * 864e5);
      dt.setHours(10, 0, 0, 0);
      const pid = findOrCreateParty(name, side);
      const t: SmeTransaction = {
        id: uid(),
        type: "due",
        date: dt.toISOString(),
        partyId: pid,
        amount,
        note: "কাগজের খাতা থেকে",
        opening: true,
      };
      const p = db.parties.find((x) => x.id === pid) || { name };
      commit(
        [t],
        [],
        `${poss(p.name)} ${side === "customer" ? "পুরনো বাকি" : "পুরনো দেনা"} ${money(amount)} তোলা হলো`,
      );
    },
    [commit, db.parties, findOrCreateParty],
  );

  const contextValue = useMemo<SmeStoreContextValue>(
    () => ({
      db,
      currentView,
      setView,
      selectedPartyId,
      setSelectedPartyId,
      activeSheet,
      activeSheetData,
      openSheet,
      closeSheet,
      cart,
      addToCart,
      updateCartQty,
      setCartLine,
      removeFromCart,
      clearCart,
      discount,
      setDiscount,
      cartTotal,
      cartSub,
      cartCost,
      stockOf,
      stockState,
      balance,
      lastPayDays,
      wallets,
      gaps,
      sanity,
      toast,
      showToast,
      undo,
      dismissNudge,
      setDismissNudge,
      doCashSale,
      doCheckout,
      doQuickSale,
      doGiveDue,
      doReceivePayment,
      doPaySupplier,
      doExpense,
      doOwnerDraw,
      doRecordPurchase,
      doCloseDay,
      doDeleteTxn,
      createProduct,
      updateProduct,
      updateParty,
      findOrCreateParty,
      sendSms,
      smsCheck,
      smsFill,
      toggleSmsAuto,
      toggleSmsOptout,
      saveSmsTemplates,
      buySmsPack,
      retrySms,
      saveShopName,
      updateWallets,
      resetDatabase,
      restoreDatabase,
      addOpeningBalance,
    }),
    [
      db,
      currentView,
      setView,
      selectedPartyId,
      activeSheet,
      activeSheetData,
      openSheet,
      closeSheet,
      cart,
      addToCart,
      updateCartQty,
      setCartLine,
      removeFromCart,
      clearCart,
      discount,
      cartTotal,
      cartSub,
      cartCost,
      stockOf,
      stockState,
      balance,
      lastPayDays,
      wallets,
      gaps,
      sanity,
      toast,
      showToast,
      undo,
      dismissNudge,
      doCashSale,
      doCheckout,
      doQuickSale,
      doGiveDue,
      doReceivePayment,
      doPaySupplier,
      doExpense,
      doOwnerDraw,
      doRecordPurchase,
      doCloseDay,
      doDeleteTxn,
      createProduct,
      updateProduct,
      updateParty,
      findOrCreateParty,
      sendSms,
      smsCheck,
      smsFill,
      toggleSmsAuto,
      toggleSmsOptout,
      saveSmsTemplates,
      buySmsPack,
      retrySms,
      saveShopName,
      updateWallets,
      resetDatabase,
      restoreDatabase,
      addOpeningBalance,
    ],
  );

  return (
    <SmeStoreContext.Provider value={contextValue}>
      {children}
    </SmeStoreContext.Provider>
  );
}

export function useSmeStore() {
  const context = useContext(SmeStoreContext);
  if (!context) {
    throw new Error("useSmeStore must be used within a SmeStoreProvider");
  }
  return context;
}
