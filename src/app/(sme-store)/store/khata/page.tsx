// Hello Khata SME Store - Khata Due Book View
// হ্যালো খাতা বাকি খাতা (কাস্টমার ও সাপ্লায়ার)

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/store';
import { money, bn, norm, sum } from '@/components/sme/utils';
import {
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  Bell,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreKhataPage() {
  const { db, balance, lastPayDays, openSheet, setView, startBakiSell } = useSmeStore();
  const [tab, setTab] = useState<'customer' | 'supplier'>('customer');
  const [search, setSearch] = useState('');

  const q = norm(search);
  const parties = db.parties
    .filter((p) => p.type === tab)
    .map((p) => ({
      p,
      b: balance(p.id),
      l: lastPayDays(p.id),
    }));

  const filteredParties = parties.filter((x) => {
    if (!q) return true;
    return norm(x.p.name).includes(q) || (x.p.phone || '').includes(search.trim());
  });

  filteredParties.sort((a, b) => b.b - a.b);

  const totalDueSum = sum(
    parties.filter((x) => x.b > 0),
    (x) => x.b
  );
  const totalCount = parties.filter((x) => x.b > 0).length;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">খাতা</h1>
      </header>

      {/* Segmented Switch: Customer vs Supplier */}
      <div className="grid grid-cols-2 p-1 bg-muted rounded-xl gap-1">
        <button
          type="button"
          onClick={() => {
            setTab('customer');
            setSearch('');
          }}
          className={cn(
            'py-2 text-xs sm:text-sm rounded-lg font-bold transition-all cursor-pointer text-center',
            tab === 'customer'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          পাবো (কাস্টমার)
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('supplier');
            setSearch('');
          }}
          className={cn(
            'py-2 text-xs sm:text-sm rounded-lg font-bold transition-all cursor-pointer text-center',
            tab === 'supplier'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          দেবো (সাপ্লায়ার)
        </button>
      </div>

      {/* Total Due Summary Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-baseline justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground font-medium">
              {tab === 'customer' ? 'মোট পাবো' : 'মোট দেনা'}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
              {money(totalDueSum)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground font-mono">{bn(totalCount)} জন</span>
        </div>

        {/* Action Buttons */}
        {tab === 'customer' ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => startBakiSell()}
              className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <ArrowDownLeft className="w-4 h-4" /> বাকি দিলাম
            </button>
            <button
              type="button"
              onClick={() => openSheet('payin')}
              className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <ArrowUpRight className="w-4 h-4" /> টাকা পেলাম
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setView('purchase')}
              className="min-h-[42px] rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Package className="w-4 h-4 text-primary" /> কেনাকাটা
            </button>
            <button
              type="button"
              onClick={() => openSheet('payout')}
              className="min-h-[42px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <ArrowUpRight className="w-4 h-4" /> টাকা দিলাম
            </button>
          </div>
        )}
      </section>

      {/* Bulk Reminder SMS Button (Customer tab only) */}
      {tab === 'customer' && (
        <button
          type="button"
          onClick={() => openSheet('bulk')}
          className="w-full min-h-[44px] rounded-xl border border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Bell className="w-4 h-4" /> অনেককে একসাথে মনে করান (SMS)
        </button>
      )}

      {/* Opening Paper Khata Migration Button */}
      <button
        type="button"
        onClick={() => openSheet('opening', { what: tab })}
        className="w-full min-h-[44px] rounded-xl border border-dashed border-border hover:border-primary/60 bg-muted/20 text-primary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" />
        {tab === 'customer' ? 'কাগজের খাতার পুরনো বাকি তুলুন' : 'সাপ্লায়ারের পুরনো দেনা তুলুন'}
      </button>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="নাম বা ফোন নম্বর দিয়ে খুঁজুন..."
          className="w-full h-11 pl-9 pr-3 rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {/* Parties List */}
      <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
        {filteredParties.length > 0 ? (
          filteredParties.map((x) => {
            const hasDue = x.b > 0;
            const hasAdvance = x.b < 0;

            return (
              <button
                key={x.p.id}
                type="button"
                onClick={() => setView('party', x.p.id)}
                className="w-full p-3 flex items-center gap-3 text-left hover:bg-muted/40 transition-colors cursor-pointer"
              >
                {/* Avatar */}
                <div
                  className={cn(
                    'w-10 h-10 rounded-full font-bold text-sm flex items-center justify-center shrink-0',
                    hasDue && x.l.days >= 30
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : hasAdvance
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-primary/10 text-primary'
                  )}
                >
                  {x.p.name.trim().charAt(0)}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 flex flex-col">
                  <span className="text-xs sm:text-sm font-bold text-foreground truncate">{x.p.name}</span>
                  <span className="text-[11px] text-muted-foreground truncate">
                    {x.b === 0
                      ? 'হিসাব পরিষ্কার'
                      : x.l.paid
                      ? `শেষ জমা ${bn(x.l.days)} দিন আগে`
                      : `${bn(x.l.days)} দিন ধরে ${tab === 'customer' ? 'বাকি' : 'দেনা'}`}
                    {tab === 'customer' && !x.p.phone && hasDue ? ' · ফোন নেই' : ''}
                  </span>
                </div>

                {/* Amount */}
                <b
                  className={cn(
                    'text-xs sm:text-sm font-extrabold shrink-0',
                    hasDue ? 'text-rose-600 dark:text-rose-400' : hasAdvance ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                  )}
                >
                  {hasAdvance ? `+${money(-x.b)}` : money(x.b)}
                </b>
              </button>
            );
          })
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground">
            {search.trim() ? 'এই নামে কেউ নেই। বাকি বা জমা লিখলে নতুন যোগ হবে।' : 'এখনো কেউ নেই।'}
          </div>
        )}
      </div>
    </div>
  );
}
