// Hello Khata SME Store - Purchase View
// হ্যালো খাতা কেনাকাটা ভিউ

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/context';
import { money, num, norm } from '@/components/sme/utils';
import { SmePaymentMethod } from '@/components/sme/types';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StorePurchasePage() {
  const { db, setView, doRecordPurchase } = useSmeStore();

  const [supplier, setSupplier] = useState('');
  const [lines, setLines] = useState<Array<{ n: string; q: string; c: string; s: string }>>([
    { n: '', q: '', c: '', s: '' },
  ]);
  const [payType, setPayType] = useState<'full' | 'due' | 'part'>('full');
  const [paid, setPaid] = useState('');
  const [method, setMethod] = useState<SmePaymentMethod>('cash');
  const [error, setError] = useState('');

  const addLine = () => {
    setLines((prev) => [...prev, { n: '', q: '', c: '', s: '' }]);
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateLine = (idx: number, field: 'n' | 'q' | 'c' | 's', val: string) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  // Calculate live total
  let totalCost = 0;
  lines.forEach((l) => {
    const q = num(l.q);
    const c = num(l.c);
    const matched = db.products.find((p) => norm(p.name) === norm(l.n));
    const effectiveCost = !isNaN(c) && c > 0 ? c : matched && matched.cost !== null ? matched.cost : 0;
    if (!isNaN(q) && q > 0 && effectiveCost > 0) {
      totalCost += q * effectiveCost;
    }
  });

  const numPaid = payType === 'full' ? totalCost : payType === 'due' ? 0 : num(paid) || 0;
  const remainingDue = Math.max(0, totalCost - numPaid);

  const handleSave = () => {
    setError('');
    const validLines = lines.filter((l) => l.n.trim());
    if (!validLines.length) {
      setError('অন্তত একটা পণ্যের নাম দিন।');
      return;
    }

    for (const l of validLines) {
      const q = num(l.q);
      if (!(q > 0)) {
        setError(`“${l.n}”-এর পরিমাণ দিন।`);
        return;
      }
    }

    if ((payType === 'due' || payType === 'part') && !supplier.trim()) {
      setError('বাকিতে কিনলে সাপ্লায়ারের নামটা দিন।');
      return;
    }

    const success = doRecordPurchase({
      sup: supplier,
      lines,
      pay: payType,
      paid,
      method,
    });

    if (success) {
      setView('home');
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
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">কেনাকাটা</h1>
      </header>

      {/* Supplier Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-1.5 shadow-xs">
        <label className="text-xs font-bold text-foreground">
          কার কাছ থেকে? <span className="text-muted-foreground font-normal">(নগদে কিনলে না দিলেও চলবে)</span>
        </label>
        <input
          type="text"
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          placeholder="সাপ্লায়ারের নাম লিখুন"
          className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </section>

      {/* Lines List */}
      <div className="flex flex-col gap-2.5">
        {lines.map((line, idx) => {
          const q = num(line.q);
          const c = num(line.c);
          const matched = db.products.find((p) => norm(p.name) === norm(line.n));
          const effectiveCost = !isNaN(c) && c > 0 ? c : matched && matched.cost !== null ? matched.cost : 0;
          const lineTotal = !isNaN(q) && q > 0 && effectiveCost > 0 ? q * effectiveCost : 0;

          return (
            <div key={idx} className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">পণ্য {idx + 1}</span>
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    className="w-7 h-7 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                    aria-label="বাদ দিন"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Name input */}
              <input
                type="text"
                value={line.n}
                onChange={(e) => updateLine(idx, 'n', e.target.value)}
                placeholder="পণ্যের নাম (নতুন হলেও চলবে)"
                className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />

              {/* 3 Columns: Qty, Cost, Price */}
              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground font-medium">পরিমাণ</label>
                  <input
                    type="text"
                    value={line.q}
                    onChange={(e) => updateLine(idx, 'q', e.target.value)}
                    placeholder="যেমন ১০"
                    className="w-full h-10 px-2 text-center rounded-xl bg-background border border-border text-xs text-foreground font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground font-medium">কেনা দাম</label>
                  <input
                    type="text"
                    value={line.c}
                    onChange={(e) => updateLine(idx, 'c', e.target.value)}
                    placeholder="প্রতিটি"
                    className="w-full h-10 px-2 text-center rounded-xl bg-background border border-border text-xs text-foreground font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] text-muted-foreground font-medium">বিক্রি দাম</label>
                  <input
                    type="text"
                    value={line.s}
                    onChange={(e) => updateLine(idx, 's', e.target.value)}
                    placeholder="প্রতিটি"
                    className="w-full h-10 px-2 text-center rounded-xl bg-background border border-border text-xs text-foreground font-mono"
                  />
                </div>
              </div>

              {/* Line total summary */}
              <div className="flex items-center justify-between pt-1 border-t border-border/60 text-xs text-muted-foreground">
                <span>লাইনের মোট</span>
                <b className="font-bold text-foreground text-sm">{money(lineTotal)}</b>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Line Button */}
      <button
        type="button"
        onClick={addLine}
        className="w-full min-h-[44px] rounded-xl border border-dashed border-primary/50 text-primary hover:bg-primary/5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" /> আরো পণ্য যোগ করুন
      </button>

      {/* Payment Mode Section */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <span className="text-xs font-bold text-foreground">টাকা দিয়েছেন?</span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setPayType('full')}
            className={cn(
              'py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
              payType === 'full' ? 'bg-primary text-primary-foreground border-transparent' : 'border-border bg-background'
            )}
          >
            পুরো দিয়েছি
          </button>
          <button
            type="button"
            onClick={() => setPayType('due')}
            className={cn(
              'py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
              payType === 'due' ? 'bg-rose-600 text-white border-transparent' : 'border-border bg-background'
            )}
          >
            পুরো বাকি
          </button>
          <button
            type="button"
            onClick={() => setPayType('part')}
            className={cn(
              'py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
              payType === 'part' ? 'bg-primary text-primary-foreground border-transparent' : 'border-border bg-background'
            )}
          >
            কিছু দিয়েছি
          </button>
        </div>

        {payType === 'part' && (
          <div className="flex flex-col gap-1 pt-1">
            <label className="text-xs font-medium text-muted-foreground">কত টাকা দিলেন?</label>
            <input
              type="text"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
              placeholder="টাকার পরিমাণ লিখুন"
              className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
            />
          </div>
        )}

        {payType !== 'due' && (
          <div className="flex flex-col gap-1.5 pt-1">
            <span className="text-xs font-medium text-muted-foreground">কোথা থেকে দিলেন?</span>
            <div className="grid grid-cols-4 gap-1.5">
              {(['cash', 'bkash', 'nagad', 'bank'] as SmePaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={cn(
                    'py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer',
                    method === m ? 'bg-primary text-primary-foreground border-transparent' : 'border-border bg-background'
                  )}
                >
                  {m === 'cash' ? 'নগদ' : m === 'bkash' ? 'বিকাশ' : m === 'nagad' ? 'Nagad' : 'ব্যাংক'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Calculation */}
        <div className="bg-muted/50 rounded-xl p-3 flex flex-col gap-1.5 text-xs pt-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">মোট দাম</span>
            <b className="font-extrabold text-foreground text-sm sm:text-base">{money(totalCost)}</b>
          </div>
          {payType !== 'full' && (
            <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
              <span>দেনা থাকবে</span>
              <b className="font-bold font-mono">{money(remainingDue)}</b>
            </div>
          )}
        </div>
      </section>

      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

      {/* Save Button */}
      <button
        type="button"
        onClick={handleSave}
        className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-extrabold shadow-md cursor-pointer transition-all active:scale-98"
      >
        {totalCost > 0 ? `${money(totalCost)} কেনা সেভ করুন` : 'কেনা সেভ করুন'}
      </button>
    </div>
  );
}
