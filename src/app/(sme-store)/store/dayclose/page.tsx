// Hello Khata SME Store - Day Close Reconciliation View
// হ্যালো খাতা দিন শেষ ক্যাশ মেলানো ভিউ

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/store';
import { money, bn, num, fmtDate, startOfDay, sum } from '@/components/sme/utils';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreDayClosePage() {
  const { db, setView, openSheet, wallets, doCloseDay } = useSmeStore();

  const todayStart = startOfDay(Date.now());
  const openingCash = wallets(todayStart).cash;

  const todayTxns = db.txns.filter((t) => new Date(t.date).getTime() >= todayStart);

  // Breakdown of today's cash flows
  let cashSales = 0;
  let cashCollections = 0;
  let cashExpenses = 0;
  let cashPurchases = 0;
  let cashDraw = 0;
  let cashAdjustments = 0;

  for (const t of todayTxns) {
    if (t.type === 'sale') {
      if (t.paid && (t.method === 'cash' || !t.method)) cashSales += t.paid;
    } else if (t.type === 'return') {
      if (t.refund === 'cash') cashSales -= t.total || 0;
    } else if (t.type === 'payin') {
      if (t.method === 'cash') cashCollections += t.amount || 0;
    } else if (t.type === 'expense') {
      if (t.method === 'cash') cashExpenses += t.amount || 0;
    } else if (t.type === 'purchase') {
      if (t.paid && t.method === 'cash') cashPurchases += t.paid;
    } else if (t.type === 'payout') {
      if (t.method === 'cash') cashPurchases += t.amount || 0;
    } else if (t.type === 'draw') {
      if (t.method === 'cash') {
        cashDraw += t.dir === 'in' ? t.amount || 0 : -(t.amount || 0);
      }
    } else if (t.type === 'dayclose' || t.type === 'close') {
      cashAdjustments += (t.counted || 0) - (t.expected || 0);
    }
  }

  const expectedCash = wallets().cash;
  const walletBalances = wallets();

  const [counted, setCounted] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const numCounted = num(counted);
  const diff = isNaN(numCounted) ? null : numCounted - expectedCash;

  const handleMatch = () => {
    setCounted(bn(Math.round(expectedCash)));
  };

  const handleSave = () => {
    setError('');
    if (isNaN(numCounted) || numCounted < 0) {
      setError('গুনে কত পেলেন সেটা লিখুন, বা “মিলে গেছে” চাপুন।');
      return;
    }
    doCloseDay(numCounted, reason.trim());
    setView('home');
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header */}
      <header className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setView('more')}
          className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0"
          aria-label="পেছনে"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex flex-col min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">দিন শেষ</h1>
          <span className="text-[11px] text-muted-foreground">{fmtDate(Date.now())}</span>
        </div>
      </header>

      {/* Cash Flow Breakdown Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs text-xs">
        <div className="flex items-center justify-between pb-1 border-b border-border/60">
          <span className="text-muted-foreground">সকালে ক্যাশ ছিল</span>
          <b className="font-bold text-foreground font-mono">{money(openingCash)}</b>
        </div>

        {cashSales > 0 && (
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
            <span>নগদ বিক্রি</span>
            <span className="font-bold font-mono">+{money(cashSales)}</span>
          </div>
        )}

        {cashCollections > 0 && (
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
            <span>বাকি আদায় (নগদ)</span>
            <span className="font-bold font-mono">+{money(cashCollections)}</span>
          </div>
        )}

        {cashExpenses > 0 && (
          <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
            <span>খরচ</span>
            <span className="font-bold font-mono">−{money(cashExpenses)}</span>
          </div>
        )}

        {cashPurchases > 0 && (
          <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
            <span>কেনাকাটা / সাপ্লায়ারকে দিলাম</span>
            <span className="font-bold font-mono">−{money(cashPurchases)}</span>
          </div>
        )}

        {cashDraw !== 0 && (
          <div className="flex items-center justify-between text-muted-foreground">
            <span>নিজে নিলাম / দিলাম</span>
            <span className="font-bold font-mono">{money(cashDraw)}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-muted-foreground">আজকের সব লেনদেন</span>
          <button
            type="button"
            onClick={() => setView('history')}
            className="text-primary font-bold hover:underline cursor-pointer"
          >
            ইতিহাস দেখুন
          </button>
        </div>

        {/* Expected Total */}
        <div className="flex items-center justify-between pt-2 border-t border-border font-bold text-sm sm:text-base">
          <span className="text-foreground">ক্যাশে থাকার কথা</span>
          <span className="font-extrabold text-primary font-mono">{money(expectedCash)}</span>
        </div>

        <span className="text-[11px] text-muted-foreground pt-0.5">
          বিকাশে {money(walletBalances.bkash)}, Nagad-এ {money(walletBalances.nagad)} আলাদা আছে।
        </span>
      </section>

      {/* Cash Count Input Section */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <label className="text-xs font-bold text-foreground">গুনে কত পেলেন?</label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={counted}
            onChange={(e) => setCounted(e.target.value)}
            placeholder={`যেমন ${bn(Math.round(expectedCash))}`}
            className="flex-1 h-11 px-3 rounded-xl bg-background border border-border text-sm font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            type="button"
            onClick={handleMatch}
            className="h-11 px-3.5 rounded-xl border border-primary/40 text-primary hover:bg-primary/5 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" /> মিলে গেছে
          </button>
        </div>

        {/* Discrepancy indicator */}
        {diff !== null && (
          <div
            className={cn(
              'p-2.5 rounded-xl text-xs font-bold flex items-center justify-center',
              Math.round(diff) === 0
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : diff < 0
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
            )}
          >
            {Math.round(diff) === 0
              ? 'ক্যাশ মিলে গেছে!'
              : `${money(Math.abs(diff))} ${diff < 0 ? 'কম আছে' : 'বেশি আছে'}`}
          </div>
        )}

        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="কম বা বেশি হলে কারণ (ইচ্ছা হলে)"
          className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </section>

      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

      {/* Actions */}
      <button
        type="button"
        onClick={handleSave}
        className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-extrabold shadow-md cursor-pointer transition-all active:scale-98"
      >
        দিন শেষ করুন
      </button>

      <button
        type="button"
        onClick={() => openSheet('draw')}
        className="w-full min-h-[42px] rounded-xl border border-border bg-card text-foreground hover:bg-muted text-xs font-bold cursor-pointer transition-colors"
      >
        নিজে নিলাম / দোকানে দিলাম
      </button>
    </div>
  );
}
