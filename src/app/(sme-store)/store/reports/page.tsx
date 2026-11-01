// Hello Khata SME Store - Reports View
// হ্যালো খাতা রিপোর্ট ভিউ (বিক্রি, লাভ-ক্ষতি, চার্ট ও শীর্ষ পণ্য)

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/context';
import { money, bn, startOfDay, sum, fmtDate } from '@/components/sme/utils';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreReportsPage() {
  const { db, setView, balance } = useSmeStore();
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');

  const now = Date.now();
  const s0 = startOfDay(now);
  const periodStart =
    period === 'today'
      ? s0
      : period === 'week'
      ? s0 - 6 * 864e5
      : (() => {
          const x = new Date();
          x.setDate(1);
          x.setHours(0, 0, 0, 0);
          return x.getTime();
        })();

  const periodTxns = db.txns.filter((t) => new Date(t.date).getTime() >= periodStart);

  const sales = periodTxns.filter((t) => t.type === 'sale');
  const returns = periodTxns.filter((t) => t.type === 'return');
  const returnTotal = sum(returns, (t) => t.total || 0);
  const netSalesTotal = sum(sales, (t) => t.total || 0) - returnTotal;

  // Payment methods breakdown
  const byMethod: Record<string, number> = { cash: 0, bkash: 0, nagad: 0, bank: 0 };
  let dueTotalInPeriod = 0;

  sales.forEach((t) => {
    if (t.paid) byMethod[t.method || 'cash'] = (byMethod[t.method || 'cash'] || 0) + t.paid;
    dueTotalInPeriod += (t.total || 0) - (t.paid || 0);
  });

  // Profit calculation
  let grossProfit = 0;
  let hasPartialCost = false;
  const productRevenue: Record<string, number> = {};

  sales.forEach((t) => {
    if (!t.lines?.length) hasPartialCost = true;
    t.lines?.forEach((l) => {
      const p = db.products.find((x) => x.id === l.pid);
      productRevenue[l.pid] = (productRevenue[l.pid] || 0) + l.qty * (l.price || 0);
      if (p && p.cost !== null) {
        grossProfit += ((l.price || 0) - p.cost) * l.qty;
      } else {
        hasPartialCost = true;
      }
    });
  });

  grossProfit -= sum(sales, (t) => t.discount || 0);

  const totalExpense = sum(
    periodTxns.filter((t) => t.type === 'expense'),
    (t) => t.amount || 0
  );
  const netProfit = grossProfit - totalExpense;

  const ownerDrawOut = sum(
    periodTxns.filter((t) => t.type === 'draw' && t.dir !== 'in'),
    (t) => t.amount || 0
  );

  // Top selling products
  const topProducts = Object.keys(productRevenue)
    .map((k) => ({ p: db.products.find((x) => x.id === k), v: productRevenue[k] }))
    .filter((x) => x.p)
    .sort((a, b) => b.v - a.v)
    .slice(0, 5);

  // Chart calculation
  const buckets: number[] = [];
  let labels: string[] = [];

  if (period === 'today') {
    for (let h = 8; h <= 22; h++) {
      buckets.push(
        sum(
          sales.filter((t) => new Date(t.date).getHours() === h),
          (t) => t.total || 0
        )
      );
    }
    labels = ['সকাল ৮টা', 'দুপুর ২টা', 'রাত ১০টা'];
  } else {
    const days = Math.round((s0 - periodStart) / 864e5) + 1;
    for (let i = 0; i < days; i++) {
      const a = periodStart + i * 864e5;
      buckets.push(
        sum(
          sales.filter((t) => {
            const tm = new Date(t.date).getTime();
            return tm >= a && tm < a + 864e5;
          }),
          (t) => t.total || 0
        )
      );
    }
    labels = [fmtDate(periodStart), '', fmtDate(now)];
  }

  const maxVal = Math.max(1, ...buckets);
  const highestVal = Math.max(...buckets);

  // Percentages for split bar
  const grossSalesSum = sum(sales, (t) => t.total || 0) || 1;
  const pct = (v: number) => `${Math.max(0, (v / grossSalesSum) * 100).toFixed(1)}%`;

  const totalOutstandingDue = sum(
    db.parties.filter((p) => p.type === 'customer'),
    (c) => Math.max(0, balance(c.id))
  );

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
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">রিপোর্ট</h1>
      </header>

      {/* Period Chips */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPeriod('today')}
          className={cn(
            'px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer',
            period === 'today'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          আজ
        </button>
        <button
          type="button"
          onClick={() => setPeriod('week')}
          className={cn(
            'px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer',
            period === 'week'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          ৭ দিন
        </button>
        <button
          type="button"
          onClick={() => setPeriod('month')}
          className={cn(
            'px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer',
            period === 'month'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          এই মাস
        </button>
      </div>

      {/* Sales Overview & Chart Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3.5 shadow-xs">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground font-medium">
            মোট বিক্রি · {bn(sales.length)}টি {returnTotal > 0 ? '· ফেরত বাদে' : ''}
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-foreground">{money(netSalesTotal)}</span>
          {returnTotal > 0 && (
            <span className="text-xs text-rose-600 font-medium">ফেরত: {money(returnTotal)}</span>
          )}
        </div>

        {/* Visual Bar Chart */}
        <div className="flex flex-col gap-1.5 pt-2">
          <div className="flex items-end gap-1 h-28 border-b border-border/80 pb-1">
            {buckets.map((v, i) => (
              <div
                key={i}
                className={cn(
                  'flex-1 rounded-t-sm transition-all',
                  v === highestVal && v > 0 ? 'bg-primary' : 'bg-primary/25'
                )}
                style={{ height: `${Math.max(4, (v / maxVal) * 100)}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground font-medium">
            {labels.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Payment Split Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <span className="text-xs font-bold text-foreground">কীভাবে টাকা এলো</span>

        {/* Split progress bar */}
        <div className="flex h-3 rounded-full overflow-hidden bg-muted">
          <div style={{ width: pct(byMethod.cash) }} className="bg-primary" />
          <div style={{ width: pct(byMethod.bkash) }} className="bg-teal-600" />
          <div style={{ width: pct(byMethod.nagad) }} className="bg-amber-600" />
          <div style={{ width: pct(dueTotalInPeriod) }} className="bg-rose-600" />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" /> নগদ
            </span>
            <b className="font-bold text-foreground font-mono">{money(byMethod.cash)}</b>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-600" /> বিকাশ
            </span>
            <b className="font-bold text-foreground font-mono">{money(byMethod.bkash)}</b>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Nagad
            </span>
            <b className="font-bold text-foreground font-mono">{money(byMethod.nagad)}</b>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> বাকি
            </span>
            <b className="font-bold text-rose-600 dark:text-rose-400 font-mono">{money(dueTotalInPeriod)}</b>
          </div>
        </div>
      </section>

      {/* Profit Analysis Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2 shadow-xs text-xs">
        <span className="text-xs font-bold text-foreground mb-1">লাভ-ক্ষতি</span>

        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">বিক্রি থেকে লাভ</span>
          <b className="font-bold text-foreground font-mono">{money(grossProfit)}</b>
        </div>

        <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
          <span>দোকান খরচ</span>
          <b className="font-bold font-mono">−{money(totalExpense)}</b>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border font-bold text-sm sm:text-base">
          <span className="text-foreground">নিট লাভ</span>
          <span className={cn('font-extrabold font-mono', netProfit < 0 ? 'text-rose-600' : 'text-emerald-600')}>
            {money(netProfit)}
          </span>
        </div>

        {ownerDrawOut > 0 && (
          <div className="flex items-center justify-between text-muted-foreground pt-1 border-t border-border/60">
            <span>মালিক নিজে নিলেন (লাভ থেকে কাটা হয়নি)</span>
            <span className="font-mono">{money(ownerDrawOut)}</span>
          </div>
        )}

        {hasPartialCost && (
          <button
            type="button"
            onClick={() => setView('fixit')}
            className="mt-1 text-left p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] leading-snug cursor-pointer"
          >
            আংশিক হিসাব: কিছু পণ্যের কেনা দাম নেই বা দ্রুত বিক্রিতে পণ্য নেই। ঠিক করতে চাপুন।
          </button>
        )}
      </section>

      {/* Top Products Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs">
        <span className="text-xs font-bold text-foreground">সবচেয়ে বেশি বিক্রি</span>
        {topProducts.length > 0 ? (
          <div className="divide-y divide-border/60">
            {topProducts.map((x, idx) => (
              <div key={x.p?.id} className="py-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground truncate flex-1 pr-2">
                  {bn(idx + 1)}. {x.p?.name}
                </span>
                <b className="font-bold text-foreground shrink-0 font-mono">{money(x.v)}</b>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2">এই সময়ে কোনো পণ্য বিক্রি হয়নি।</p>
        )}
      </section>

      {/* Remaining Due Banner */}
      <section className="bg-card border border-border rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
        <span className="text-xs font-medium text-muted-foreground">এখন মোট বাকি পাবো</span>
        <button
          type="button"
          onClick={() => setView('khata')}
          className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
        >
          {money(totalOutstandingDue)} (খাতা দেখুন)
        </button>
      </section>
    </div>
  );
}
