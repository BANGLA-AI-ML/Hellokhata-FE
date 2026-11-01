// Hello Khata SME Store - Products & Stock View
// হ্যালো খাতা পণ্য ও স্টক ভিউ

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/context';
import { money, qn, bn, sum } from '@/components/sme/utils';
import { ArrowLeft, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreProductsPage() {
  const { db, setView, openSheet, stockOf, stockState } = useSmeStore();
  const [filter, setFilter] = useState<'all' | 'low' | 'out' | 'unk'>('all');

  const products = [...db.products].sort((a, b) => a.name.localeCompare(b.name, 'bn'));

  const filteredProducts = products.filter((p) => {
    if (filter === 'all') return true;
    return stockState(p.id) === filter;
  });

  const stockValuation = sum(db.products, (p) => {
    const s = stockOf(p.id);
    return s.known && s.qty > 0 && p.cost !== null ? s.qty * p.cost : 0;
  });

  const hasMissingCost = db.products.some((p) => p.cost === null || !stockOf(p.id).known);

  const countState = (state: 'low' | 'out' | 'unk') =>
    db.products.filter((p) => stockState(p.id) === state).length;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView('more')}
            className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0"
            aria-label="পেছনে"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">পণ্য ও স্টক</h1>
        </div>

        <button
          type="button"
          onClick={() => openSheet('newProduct', { from: 'products' })}
          className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> পণ্য যোগ
        </button>
      </header>

      {/* Stock Valuation Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between shadow-xs">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground font-medium">স্টকের মূল্য (কেনা দামে)</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-foreground">{money(stockValuation)}</span>
        </div>
        {hasMissingCost && (
          <button
            type="button"
            onClick={() => setView('fixit')}
            className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold hover:bg-amber-500/20 cursor-pointer"
          >
            আংশিক হিসাব
          </button>
        )}
      </section>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0',
            filter === 'all'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          সব {bn(db.products.length)}
        </button>
        <button
          type="button"
          onClick={() => setFilter('low')}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0',
            filter === 'low'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          কম {bn(countState('low'))}
        </button>
        <button
          type="button"
          onClick={() => setFilter('out')}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0',
            filter === 'out'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          শেষ {bn(countState('out'))}
        </button>
        <button
          type="button"
          onClick={() => setFilter('unk')}
          className={cn(
            'px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0',
            filter === 'unk'
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'bg-card text-foreground border-border hover:bg-muted'
          )}
        >
          অজানা {bn(countState('unk'))}
        </button>
      </div>

      {/* Products List */}
      <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((p) => {
            const s = stockOf(p.id);
            const st = stockState(p.id);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => openSheet('product', { id: p.id })}
                className="w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-muted/40 transition-colors cursor-pointer"
              >
                <div className="flex-1 min-w-0 flex flex-col">
                  <span className="text-xs sm:text-sm font-bold text-foreground truncate">{p.name}</span>
                  <span className="text-[11px] text-muted-foreground truncate">
                    বিক্রি {money(p.price)}
                    {p.cost !== null ? ` · কেনা ${money(p.cost)}` : ' · কেনা দাম নেই'}
                  </span>
                </div>

                <div className="flex flex-col items-end shrink-0 gap-0.5">
                  {s.known && (
                    <b
                      className={cn(
                        'text-xs sm:text-sm font-mono',
                        s.qty < 0 ? 'text-rose-600' : 'text-foreground'
                      )}
                    >
                      {qn(s.qty)} {p.unit}
                    </b>
                  )}
                  {st === 'out' && (
                    <span className="text-[10px] bg-rose-500/10 text-rose-600 font-bold px-1.5 py-0.5 rounded">
                      শেষ
                    </span>
                  )}
                  {st === 'low' && (
                    <span className="text-[10px] bg-amber-500/10 text-amber-600 font-bold px-1.5 py-0.5 rounded">
                      কম
                    </span>
                  )}
                  {st === 'unk' && (
                    <span className="text-[10px] bg-muted text-muted-foreground font-bold px-1.5 py-0.5 rounded">
                      অজানা
                    </span>
                  )}
                </div>
              </button>
            );
          })
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground">এই তালিকায় কোনো পণ্য নেই।</div>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground text-center">
        পণ্যে চাপ দিয়ে দাম বদলান বা গুনে ফিজিক্যাল স্টক মেলান।
      </p>
    </div>
  );
}
