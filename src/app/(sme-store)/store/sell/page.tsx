// Hello Khata SME Store - Sell POS View
// হ্যালো খাতা দ্রুত বিক্রি ও কার্ট ভিউ

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/store';
import { norm, money, qn, bn } from '@/components/sme/utils';
import { Search, Plus, Minus, RotateCcw, Banknote, Trash2, X, ArrowDownLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreSellPage() {
  const {
    db,
    cart,
    addToCart,
    updateCartQty,
    clearCart,
    discount,
    cartTotal,
    cartSub,
    doCashSale,
    openSheet,
    stockState,
    bakiMode,
    bakiFor,
    bakiNew,
    exitBakiMode,
  } = useSmeStore();

  const [search, setSearch] = useState('');

  const q = norm(search);
  const filteredProducts = db.products.filter((p) => {
    if (!q) return true;
    return norm(p.name).includes(q);
  });

  const exactMatch = db.products.find((p) => norm(p.name) === q);

  const getCartQty = (pid: string) => {
    const item = cart.find((x) => x.pid === pid);
    return item ? item.qty : 0;
  };

  const getStockBadge = (pid: string) => {
    const st = stockState(pid);
    if (st === 'out') return <span className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold px-1.5 py-0.5 rounded">শেষ</span>;
    if (st === 'low') return <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold px-1.5 py-0.5 rounded">কম</span>;
    if (st === 'unk') return <span className="text-[10px] bg-muted text-muted-foreground font-bold px-1.5 py-0.5 rounded">অজানা</span>;
    return null;
  };

  return (
    <div className={cn('flex flex-col gap-3', cart.length > 0 && 'pb-72')}>
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">বিক্রি</h1>
        <div className="flex items-center gap-1.5 flex-wrap">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground text-xs font-semibold cursor-pointer"
            >
              খালি করুন
            </button>
          )}
          <button
            type="button"
            onClick={() => openSheet('return')}
            className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> ফেরত
          </button>
          <button
            type="button"
            onClick={() => openSheet('quick')}
            className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-primary font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Banknote className="w-3.5 h-3.5" /> ৳ শুধু টাকা
          </button>
        </div>
      </header>

      {/* Baki Mode Banner */}
      {bakiMode && (
        <section className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400 font-bold min-w-0">
            <ArrowDownLeft className="w-5 h-5 shrink-0" />
            <div className="flex flex-col min-w-0">
              <span className="font-extrabold text-foreground truncate">
                বাকিতে বিক্রি {bakiFor ? `· ${db.parties.find((p) => p.id === bakiFor)?.name || ''}` : bakiNew ? `· ${bakiNew}` : ''}
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">
                পণ্য বেছে নিন, তারপর “বাকিতে লিখুন” চাপুন
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={exitBakiMode}
            className="w-8 h-8 rounded-full bg-card hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
            aria-label="বাকি মোড বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Product Search Box */}
      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="পণ্য খুঁজুন বা নতুন নাম লিখুন..."
          className="w-full h-11 pl-9 pr-3 rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {/* Product Grid (3 Columns) */}
      <div className="grid grid-cols-3 gap-2.5">
        {filteredProducts.map((p) => {
          const qtyInCart = getCartQty(p.id);
          const hasInCart = qtyInCart > 0;

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => addToCart(p.id)}
              className={cn(
                'relative min-h-[96px] rounded-xl border bg-card p-2.5 flex flex-col justify-between items-start text-left cursor-pointer transition-all active:scale-97 select-none',
                hasInCart
                  ? 'border-primary ring-2 ring-primary/20 shadow-xs'
                  : 'border-border hover:border-primary/40'
              )}
            >
              {hasInCart && (
                <span className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center shadow-xs">
                  {qn(qtyInCart)}
                </span>
              )}
              <span className="text-xs sm:text-sm font-semibold text-foreground line-clamp-2 leading-tight">
                {p.name}
              </span>
              <div className="w-full flex items-center justify-between gap-1 pt-1 mt-auto">
                <span className="text-xs sm:text-sm font-bold text-foreground">{money(p.price)}</span>
                {getStockBadge(p.id)}
              </div>
            </button>
          );
        })}

        {/* Dynamic New Product Tile */}
        {search.trim() && !exactMatch ? (
          <button
            type="button"
            onClick={() => openSheet('newProduct', { name: search.trim(), from: 'sell' })}
            className="min-h-[96px] rounded-xl border border-dashed border-primary/60 bg-primary/5 hover:bg-primary/10 p-2.5 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-5 h-5 text-primary stroke-[2.5]" />
            <span className="text-xs font-bold text-primary line-clamp-2">
              “{search.trim()}” নতুন হিসেবে বিক্রি
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openSheet('newProduct', { from: 'sell' })}
            className="min-h-[96px] rounded-xl border border-dashed border-border hover:border-primary/60 bg-muted/20 p-2.5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer"
          >
            <Plus className="w-5 h-5 text-muted-foreground stroke-[2]" />
            <span className="text-xs font-semibold text-muted-foreground">নতুন পণ্য</span>
          </button>
        )}
      </div>

      {/* Floating Cart Bar */}
      {cart.length > 0 && (
        <section
          className="fixed left-1/2 -translate-x-1/2 bottom-[calc(70px+env(safe-area-inset-bottom,0px))] w-[min(448px,calc(100%-24px))] bg-card/95 backdrop-blur-md border border-border rounded-2xl p-3 shadow-2xl flex flex-col gap-2.5 z-20 max-h-[46vh] overflow-y-auto"
          aria-label="কার্ট"
        >
          {/* Cart Line Items */}
          <div className="divide-y divide-border/60 max-h-36 overflow-y-auto pr-1">
            {cart.map((line, idx) => {
              const p = db.products.find((x) => x.id === line.pid);
              if (!p) return null;

              return (
                <div key={line.pid} className="py-1.5 flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => openSheet('cartLine', { index: idx })}
                    className="flex-1 min-w-0 text-left cursor-pointer hover:opacity-80"
                  >
                    <span className="font-semibold text-foreground truncate block">{p.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {money(line.price)} × {qn(line.qty)} {p.unit} · <u className="text-primary">বদলান</u>
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(idx, -1)}
                      className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center text-foreground hover:bg-muted/80 cursor-pointer text-sm font-bold"
                      aria-label="কমান"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-12 text-right font-bold text-foreground font-mono">
                      {money(line.qty * line.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(idx, 1)}
                      className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center text-foreground hover:bg-muted/80 cursor-pointer text-sm font-bold"
                      aria-label="বাড়ান"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtotal & Discount Row */}
          <div className="flex items-center justify-between pt-1 border-t border-border/80">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{bn(cart.length)}টি পণ্য</span>
              {discount > 0 && <span className="text-emerald-600 font-bold">· ছাড় {money(discount)}</span>}
              <button
                type="button"
                onClick={() => openSheet('discount')}
                className="text-primary font-bold hover:underline cursor-pointer ml-1"
              >
                {discount > 0 ? 'বদলান' : 'ছাড় দিন'}
              </button>
            </div>
            <span className="text-lg sm:text-xl font-extrabold text-foreground">{money(cartTotal())}</span>
          </div>

          {/* Bottom Action Buttons */}
          {bakiMode ? (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={doCashSale}
                className="min-h-[46px] rounded-xl border-2 border-primary text-primary hover:bg-primary/5 text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer transition-colors"
              >
                নগদ
              </button>
              <button
                type="button"
                onClick={() => openSheet('checkout')}
                className="min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center shadow-md shadow-rose-600/20 cursor-pointer transition-colors"
              >
                বাকিতে লিখুন {money(cartTotal())}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => openSheet('checkout')}
                className="min-h-[46px] rounded-xl border-2 border-primary text-primary hover:bg-primary/5 text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer transition-colors"
              >
                বাকি / অন্যভাবে
              </button>
              <button
                type="button"
                onClick={doCashSale}
                className="min-h-[46px] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-extrabold flex items-center justify-center shadow-md shadow-primary/20 cursor-pointer transition-colors"
              >
                নগদ {money(cartTotal())}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
