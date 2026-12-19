// Hello Khata SME Store - Home Page
// হ্যালো খাতা ক্ষুদ্র ব্যবসায়ী মুদি ও রিটেইল স্টোর হোম পেজ

"use client";

import { useSmeStore } from "@/components/sme/store";
import {
  money,
  bn,
  startOfDay,
  sum,
  greetTime,
  poss,
} from "@/components/sme/utils";
import {
  Settings,
  ShoppingCart,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  Wallet,
  Mic,
  ChevronRight,
} from "lucide-react";

export default function StoreHomePage() {
  const {
    db,
    setView,
    openSheet,
    wallets,
    balance,
    lastPayDays,
    dismissNudge,
    setDismissNudge,
    gaps,
    stockState,
    startBakiSell,
  } = useSmeStore();

  const todayStart = startOfDay(Date.now());
  const todayTxns = db.txns.filter(
    (t) => new Date(t.date).getTime() >= todayStart,
  );

  const todaySales = todayTxns.filter((t) => t.type === "sale");
  const todaySalesTotal = sum(todaySales, (t) => t.total || 0);

  const todayDueGiven =
    sum(todaySales, (t) => (t.total || 0) - (t.paid || 0)) +
    sum(
      todayTxns.filter(
        (t) =>
          t.type === "due" &&
          !t.opening &&
          db.parties.find((p) => p.id === t.partyId)?.type === "customer",
      ),
      (t) => t.amount || 0,
    );

  const todayCollection = sum(
    todayTxns.filter((t) => t.type === "payin"),
    (t) => t.amount || 0,
  );

  const cashInHand = wallets().cash;

  const customers = db.parties.filter((p) => p.type === "customer");
  const owingCustomers = customers
    .map((c) => ({
      c,
      b: balance(c.id),
      d: lastPayDays(c.id).days,
    }))
    .filter((x) => x.b > 0);

  const totalDue = sum(owingCustomers, (x) => x.b);
  const topOverdue = [...owingCustomers].sort((a, b) => b.d - a.d).slice(0, 3);

  // Smart Nudge calculation
  const oldestOverdue = owingCustomers
    .filter((x) => x.d >= 15)
    .sort((a, b) => b.b * b.d - a.b * a.d)[0];
  const lowStockProducts = db.products.filter((p) =>
    ["low", "out"].includes(stockState(p.id)),
  );
  const existingGaps = gaps();

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <span className="text-xs text-muted-foreground">{greetTime()}</span>
          <h1 className="text-xl sm:text-2xl font-bold truncate text-foreground">
            {db.settings.shop}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setView("settings")}
          className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
          aria-label="সেটিংস"
        >
          <Settings className="w-5 h-5 text-muted-foreground" />
        </button>
      </header>

      {/* Hero Card */}
      <section className="bg-primary text-primary-foreground rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 shadow-md">
        <div className="flex flex-col">
          <span className="text-xs text-primary-foreground/80 font-medium">
            আজকের বিক্রি · {bn(todaySales.length)}টি
          </span>
          <span className="text-3xl font-extrabold tracking-tight">
            {money(todaySalesTotal)}
          </span>
        </div>

        {/* Stat Row */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setView("dayclose")}
            className="bg-white/15 dark:bg-white/10 hover:bg-white/20 active:scale-98 transition-all rounded-xl p-2.5 flex flex-col items-start text-left text-white cursor-pointer"
          >
            <span className="text-[11px] opacity-80 leading-tight">
              ক্যাশে আছে
            </span>
            <b className="text-sm sm:text-base font-bold mt-0.5 truncate w-full">
              {money(cashInHand)}
            </b>
          </button>

          <button
            type="button"
            onClick={() => setView("khata")}
            className="bg-white/15 dark:bg-white/10 hover:bg-white/20 active:scale-98 transition-all rounded-xl p-2.5 flex flex-col items-start text-left text-white cursor-pointer"
          >
            <span className="text-[11px] opacity-80 leading-tight">
              বাকি দিলাম
            </span>
            <b className="text-sm sm:text-base font-bold mt-0.5 truncate w-full">
              {money(todayDueGiven)}
            </b>
          </button>

          <button
            type="button"
            onClick={() => setView("khata")}
            className="bg-white/15 dark:bg-white/10 hover:bg-white/20 active:scale-98 transition-all rounded-xl p-2.5 flex flex-col items-start text-left text-white cursor-pointer"
          >
            <span className="text-[11px] opacity-80 leading-tight">
              বাকি আদায়
            </span>
            <b className="text-sm sm:text-base font-bold mt-0.5 truncate w-full">
              {money(todayCollection)}
            </b>
          </button>
        </div>
      </section>

      {/* Quick Action Buttons */}
      <nav className="grid grid-cols-5 gap-1.5" aria-label="দ্রুত কাজ">
        {/* Sell */}
        <button
          type="button"
          onClick={() => setView("sell")}
          className="flex flex-col items-center gap-1.5 p-1 text-center cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center text-primary group-hover:bg-primary/5 transition-all shadow-2xs">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <span className="text-xs font-semibold text-foreground">বিক্রি</span>
        </button>

        {/* Give Due */}
        <button
          type="button"
          onClick={() => startBakiSell()}
          className="flex flex-col items-center gap-1.5 p-1 text-center cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center text-rose-600 dark:text-rose-400 group-hover:bg-rose-500/5 transition-all shadow-2xs">
            <ArrowDownLeft className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span className="text-xs font-semibold text-foreground">
            বাকি দিলাম
          </span>
        </button>

        {/* Receive Payin */}
        <button
          type="button"
          onClick={() => openSheet("payin")}
          className="flex flex-col items-center gap-1.5 p-1 text-center cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500/5 transition-all shadow-2xs">
            <ArrowUpRight className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span className="text-xs font-semibold text-foreground">
            টাকা পেলাম
          </span>
        </button>

        {/* Purchase */}
        <button
          type="button"
          onClick={() => setView("purchase")}
          className="flex flex-col items-center gap-1.5 p-1 text-center cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-500/5 transition-all shadow-2xs">
            <Package className="w-5 h-5" />
          </div>
          <span className="text-xs font-semibold text-foreground">
            কেনাকাটা
          </span>
        </button>

        {/* Expense */}
        <button
          type="button"
          onClick={() => openSheet("expense")}
          className="flex flex-col items-center gap-1.5 p-1 text-center cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/5 transition-all shadow-2xs">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="text-xs font-semibold text-foreground">খরচ</span>
        </button>
      </nav>

      {/* Smart Nudge Card */}
      {!dismissNudge && (
        <>
          {oldestOverdue ? (
            <section className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 flex flex-col gap-2.5">
              <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                {poss(oldestOverdue.c.name)} {money(oldestOverdue.b)} বাকি{" "}
                {bn(oldestOverdue.d)} দিন হয়ে গেছে।
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openSheet("remind", { id: oldestOverdue.c.id })
                  }
                  className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer shadow-2xs"
                >
                  মনে করিয়ে দিন
                </button>
                <button
                  type="button"
                  onClick={() => setDismissNudge(true)}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  এখন না
                </button>
              </div>
            </section>
          ) : lowStockProducts.length ? (
            <section className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 flex flex-col gap-2.5">
              <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                {bn(lowStockProducts.length)}টা জিনিস কম বা শেষ:{" "}
                {lowStockProducts
                  .slice(0, 3)
                  .map((p) => p.name)
                  .join(", ")}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setView("purchase")}
                  className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer shadow-2xs"
                >
                  এগুলো কেনার লিস্ট
                </button>
                <button
                  type="button"
                  onClick={() => setDismissNudge(true)}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  এখন না
                </button>
              </div>
            </section>
          ) : existingGaps.length ? (
            <section className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 flex flex-col gap-2.5">
              <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                হিসাবে {bn(existingGaps.length)}টা জিনিস ঠিক করা বাকি আছে।
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setView("fixit")}
                  className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer shadow-2xs"
                >
                  দেখুন
                </button>
                <button
                  type="button"
                  onClick={() => setDismissNudge(true)}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  এখন না
                </button>
              </div>
            </section>
          ) : null}
        </>
      )}

      {/* Total Due Summary Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground font-medium">
            মোট বাকি পাবো
          </span>
          <button
            type="button"
            onClick={() => setView("khata")}
            className="text-xs font-bold text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
          >
            সব দেখুন <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            {money(totalDue)}
          </span>
          <span className="text-xs text-muted-foreground font-mono">
            ({bn(owingCustomers.length)} জনের কাছে)
          </span>
        </div>

        {/* Top 3 Overdue */}
        {topOverdue.length > 0 ? (
          <div className="divide-y divide-border/60 pt-1">
            {topOverdue.map((x) => (
              <button
                key={x.c.id}
                type="button"
                onClick={() => setView("party", x.c.id)}
                className="w-full py-2.5 flex items-center justify-between text-left hover:bg-muted/40 transition-colors px-1 rounded-lg cursor-pointer"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                    {x.c.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {bn(x.d)} দিন ধরে বাকি
                  </span>
                </div>
                <b className="text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 shrink-0">
                  {money(x.b)}
                </b>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground pt-1">
            কারো কাছে কোনো বাকি নেই।
          </p>
        )}
      </section>

      {/* Voice Assistant Launcher Banner */}
      <button
        type="button"
        onClick={() => setView("ai")}
        className="w-full bg-card border border-border hover:border-primary/50 rounded-2xl p-3.5 flex items-center gap-3 text-left transition-all shadow-xs cursor-pointer active:scale-98"
      >
        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Mic className="w-5 h-5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-foreground">
            হ্যালো খাতাকে বলুন
          </span>
          <span className="text-[11px] text-muted-foreground truncate">
            যেমন: “রহিম ৫০০ টাকা বাকি নিল” বা “আজ কত বিক্রি?”
          </span>
        </div>
      </button>
    </div>
  );
}
