// Hello Khata SME Store - Settings View
// হ্যালো খাতা সেটিংস ও ডেটা ব্যাকআপ ভিউ

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/context';
import { money, bn } from '@/components/sme/utils';
import { ArrowLeft, Copy, RotateCcw, ChevronRight } from 'lucide-react';

export default function StoreSettingsPage() {
  const { db, setView, openSheet, saveShopName, wallets, stockOf } = useSmeStore();
  const [shopName, setShopName] = useState(db.settings.shop);

  const walletBalances = wallets();
  const openingDueCount = db.txns.filter((t) => t.type === 'due' && t.opening);
  const uncountedStockCount = db.products.filter((p) => !stockOf(p.id).known).length;

  const handleSaveShop = () => {
    if (shopName.trim()) {
      saveShopName(shopName);
    }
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
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">সেটিংস</h1>
      </header>

      {/* Shop Name Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs">
        <label className="text-xs font-bold text-foreground">দোকানের নাম</label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="flex-1 h-11 px-3 rounded-xl bg-background border border-border text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            type="button"
            onClick={handleSaveShop}
            className="h-11 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 cursor-pointer shadow-xs shrink-0"
          >
            সেভ
          </button>
        </div>
      </section>

      {/* Starting Setup Balances Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2 shadow-xs">
        <span className="text-xs font-bold text-foreground">শুরুর হিসাব</span>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          অ্যাপ চালু করার আগের হিসাব। কোনোটিই প্রথম দিনে জরুরি না, যখন সুবিধা মতো সময় পান তখন দিতে পারেন।
        </p>

        <div className="divide-y divide-border/60 pt-1">
          {/* Cash & Wallet balance */}
          <button
            type="button"
            onClick={() => openSheet('wallet')}
            className="w-full py-2.5 flex items-center justify-between text-left hover:bg-muted/40 rounded-lg px-1 cursor-pointer"
          >
            <div className="flex flex-col min-w-0 pr-2">
              <span className="text-xs font-bold text-foreground truncate">ক্যাশ ও মোবাইল ব্যাংকিং ব্যালেন্স</span>
              <span className="text-[11px] text-muted-foreground truncate">
                নগদ {money(walletBalances.cash)} · বিকাশ {money(walletBalances.bkash)} · Nagad {money(walletBalances.nagad)}
              </span>
            </div>
            <span className="text-xs text-primary font-bold shrink-0">ঠিক করুন</span>
          </button>

          {/* Customer opening dues */}
          <button
            type="button"
            onClick={() => openSheet('opening', { what: 'customer' })}
            className="w-full py-2.5 flex items-center justify-between text-left hover:bg-muted/40 rounded-lg px-1 cursor-pointer"
          >
            <div className="flex flex-col min-w-0 pr-2">
              <span className="text-xs font-bold text-foreground truncate">কাস্টমারের পুরনো বাকি</span>
              <span className="text-[11px] text-muted-foreground truncate">
                {bn(openingDueCount.filter((t) => db.parties.find((p) => p.id === t.partyId)?.type === 'customer').length)} জনের তোলা হয়েছে
              </span>
            </div>
            <span className="text-xs text-primary font-bold shrink-0">যোগ করুন</span>
          </button>

          {/* Supplier opening debts */}
          <button
            type="button"
            onClick={() => openSheet('opening', { what: 'supplier' })}
            className="w-full py-2.5 flex items-center justify-between text-left hover:bg-muted/40 rounded-lg px-1 cursor-pointer"
          >
            <div className="flex flex-col min-w-0 pr-2">
              <span className="text-xs font-bold text-foreground truncate">সাপ্লায়ারের পুরনো দেনা</span>
              <span className="text-[11px] text-muted-foreground truncate">
                {bn(openingDueCount.filter((t) => db.parties.find((p) => p.id === t.partyId)?.type === 'supplier').length)} জনের তোলা হয়েছে
              </span>
            </div>
            <span className="text-xs text-primary font-bold shrink-0">যোগ করুন</span>
          </button>

          {/* Stock physical count */}
          <button
            type="button"
            onClick={() => setView('fixit')}
            className="w-full py-2.5 flex items-center justify-between text-left hover:bg-muted/40 rounded-lg px-1 cursor-pointer"
          >
            <div className="flex flex-col min-w-0 pr-2">
              <span className="text-xs font-bold text-foreground truncate">দোকানের স্টক</span>
              <span className="text-[11px] text-muted-foreground truncate">
                {uncountedStockCount ? `${bn(uncountedStockCount)}টা পণ্য এখনো গোনা হয়নি` : 'সব পণ্য গোনা হয়েছে'}
              </span>
            </div>
            <span className="text-xs text-primary font-bold shrink-0">গুনে বসান</span>
          </button>
        </div>
      </section>

      {/* SMS Quick Entry Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between shadow-xs">
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-bold text-foreground">SMS সার্ভিস</span>
          <span className="text-[11px] text-muted-foreground">
            ব্যালেন্স {bn(db.sms.balance)}টি · রসিদ {db.sms.autoDue || db.sms.autoPay ? 'চালু' : 'বন্ধ'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setView('sms')}
          className="px-3 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-bold cursor-pointer"
        >
          SMS সেটিংস
        </button>
      </section>

      {/* Data Backup & Reset Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs">
        <span className="text-xs font-bold text-foreground">ডেটা ও ব্যাকআপ</span>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          সব হিসাব আপনার এই ডিভাইসেই সংরক্ষিত থাকে। ব্যাকআপ কপি করে অন্য ফোনেও নিয়ে যেতে পারবেন।
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => openSheet('backup')}
            className="py-2.5 px-3 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" /> ব্যাকআপ কপি
          </button>
          <button
            type="button"
            onClick={() => openSheet('restore')}
            className="py-2.5 px-3 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            ব্যাকআপ ফেরত
          </button>
        </div>

        <button
          type="button"
          onClick={() => openSheet('confirm', { what: 'blank' })}
          className="w-full py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer mt-1"
        >
          নিজের দোকান খালি থেকে শুরু করুন
        </button>

        <button
          type="button"
          onClick={() => openSheet('confirm', { what: 'sample' })}
          className="w-full py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-muted-foreground cursor-pointer"
        >
          উদাহরণ ডেটা আবার আনুন
        </button>
      </section>
    </div>
  );
}
