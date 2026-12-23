// Hello Khata SME Store - Bottom Sheet Manager
// হ্যালো খাতা বটম শিট মডাল ও ড্রয়ার ম্যানেজার

'use client';

import React, { useState } from 'react';
import { useSmeStore } from './store';
import {
  money,
  bn,
  num,
  qtyNum,
  norm,
  poss,
  obj,
  guessUnit,
  guessCat,
  smsParts,
  METHOD_LABELS,
  SMS_PACKS,
  EXPENSE_CATEGORIES,
} from './utils';
import { SmePaymentMethod } from './types';
import { X, Plus, Bell, Copy, Sparkles, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SmeSheetManager() {
  const {
    db,
    activeSheet,
    activeSheetData,
    closeSheet,
    cart,
    cartTotal,
    cartSub,
    cartCost,
    setCartLine,
    removeFromCart,
    discount,
    setDiscount,
    balance,
    doCheckout,
    doQuickSale,
    createProduct,
    addToCart,
    doGiveDue,
    doReceivePayment,
    doPaySupplier,
    doExpense,
    doOwnerDraw,
    updateProduct,
    updateParty,
    doDeleteTxn,
    addOpeningBalance,
    updateWallets,
    wallets,
    sendSms,
    smsFill,
    smsCheck,
    buySmsPack,
    resetDatabase,
    restoreDatabase,
    showToast,
    setView,
  } = useSmeStore();

  const [formState, setFormState] = useState<Record<string, any>>({});
  const [error, setError] = useState('');
  const sheetTransitionKey = activeSheet
    ? `${activeSheet}:${activeSheetData?.id ?? ''}:${activeSheetData?.index ?? ''}:${activeSheetData?.name ?? ''}:${activeSheetData?.what ?? ''}`
    : '';
  const [prevSheetKey, setPrevSheetKey] = useState('');

  // Reset local state synchronously when a new sheet opens (avoids cascading useEffect render)
  if (prevSheetKey !== sheetTransitionKey) {
    setPrevSheetKey(sheetTransitionKey);
    setError('');
    if (activeSheet === 'checkout') {
      setFormState({ mode: 'part', name: '', paid: '', rcpt: false });
    } else if (activeSheet === 'quick') {
      setFormState({ amount: '', method: 'cash' });
    } else if (activeSheet === 'newProduct') {
      setFormState({
        name: activeSheetData?.name || '',
        price: '',
        cost: '',
        unit: guessUnit(activeSheetData?.name || ''),
      });
    } else if (activeSheet === 'due') {
      const p = activeSheetData?.id ? db.parties.find((x) => x.id === activeSheetData.id) : null;
      setFormState({ name: p?.name || '', amount: '', note: '' });
    } else if (activeSheet === 'payin') {
      const p = activeSheetData?.id ? db.parties.find((x) => x.id === activeSheetData.id) : null;
      setFormState({ name: p?.name || '', amount: '', method: 'cash' });
    } else if (activeSheet === 'payout') {
      const p = activeSheetData?.id ? db.parties.find((x) => x.id === activeSheetData.id) : null;
      setFormState({ name: p?.name || '', amount: '', method: 'cash' });
    } else if (activeSheet === 'expense') {
      setFormState({ amount: '', note: '', category: 'অন্যান্য', method: 'cash' });
    } else if (activeSheet === 'draw') {
      setFormState({ amount: '', dir: 'out', method: 'cash' });
    } else if (activeSheet === 'cartLine') {
      const line = cart[activeSheetData?.index];
      setFormState({
        qty: line ? String(line.qty) : '1',
        price: line ? String(line.price) : '',
        budgetTaka: '',
      });
    } else if (activeSheet === 'discount') {
      setFormState({ isPercent: false, val: discount ? String(discount) : '' });
    } else if (activeSheet === 'product') {
      const p = db.products.find((x) => x.id === activeSheetData?.id);
      setFormState({
        name: p?.name || '',
        price: p ? String(p.price) : '',
        cost: p?.cost !== null && p?.cost !== undefined ? String(p.cost) : '',
        unit: p?.unit || 'পিস',
        low: p?.low !== undefined ? String(p.low) : '5',
        count: '',
      });
    } else if (activeSheet === 'partyEdit') {
      const p = db.parties.find((x) => x.id === activeSheetData?.id);
      setFormState({ name: p?.name || '', phone: p?.phone || '' });
    } else if (activeSheet === 'opening') {
      setFormState({ what: activeSheetData?.what || 'customer', name: '', amount: '', since: 'm1' });
    } else if (activeSheet === 'wallet') {
      const w = wallets();
      setFormState({ cash: String(w.cash), bkash: String(w.bkash), nagad: String(w.nagad), bank: String(w.bank) });
    } else if (activeSheet === 'buySms') {
      setFormState({ pack: 1 });
    } else if (activeSheet === 'bulk') {
      setFormState({ age: 30, selected: {} });
    } else if (activeSheet === 'bhai') {
      setFormState({ query: '', result: null });
    }
  }

  if (!activeSheet) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-end justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSheet();
      }}
    >
      <div className="w-full max-w-[480px] max-h-[90vh] bg-card border-t border-border rounded-t-3xl p-4 sm:p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] flex flex-col gap-3.5 shadow-2xl overflow-y-auto animate-in slide-in-from-bottom duration-200">
        {/* Grab Handle */}
        <div className="w-12 h-1.5 rounded-full bg-border self-center -mt-1 shrink-0" />

        {/* ================= CHECKOUT SHEET ================= */}
        {activeSheet === 'checkout' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground font-medium">
                  মোট ({bn(cart.length)}টি পণ্য)
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-foreground">
                  {money(cartTotal())}
                </span>
              </div>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Payment Mode */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">কীভাবে দিলেন?</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  ['part', 'কিছু নগদ, বাকি'],
                  ['due', 'পুরো বাকি'],
                  ['cash', 'পুরো নগদ'],
                  ['bkash', 'বিকাশ'],
                  ['nagad', 'Nagad'],
                ].map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFormState({ ...formState, mode: m })}
                    className={cn(
                      'py-2 px-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer text-center',
                      formState.mode === m
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Customer Name */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">
                {formState.mode === 'due' || formState.mode === 'part' ? 'কার নামে বাকি?' : 'কাস্টমারের নাম (ঐচ্ছিক)'}
              </label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="নাম লিখুন..."
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Part Paid Input */}
            {formState.mode === 'part' && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">এখন কত দিলেন? (নগদে)</label>
                <input
                  type="text"
                  value={formState.paid || ''}
                  onChange={(e) => setFormState({ ...formState, paid: e.target.value })}
                  placeholder="যেমন ২০০"
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            )}

            {/* SMS Receipt Toggle */}
            <button
              type="button"
              onClick={() => setFormState({ ...formState, rcpt: !formState.rcpt })}
              className={cn(
                'py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors',
                formState.rcpt
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'border-border bg-background text-muted-foreground'
              )}
            >
              <Bell className="w-3.5 h-3.5" /> কাস্টমারকে SMS রসিদ পাঠান
            </button>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                setError('');
                const tot = cartTotal();
                const mode = formState.mode || 'part';
                const name = (formState.name || '').trim();

                if ((mode === 'due' || mode === 'part') && !name) {
                  setError('বাকির জন্য কাস্টমারের নাম দিন।');
                  return;
                }

                let paid = tot;
                let method: SmePaymentMethod = 'cash';

                if (mode === 'due') {
                  paid = 0;
                } else if (mode === 'part') {
                  const p = num(formState.paid);
                  if (isNaN(p) || p < 0) {
                    setError('এখন কত দিলেন তা লিখুন।');
                    return;
                  }
                  if (p > tot) {
                    setError('মোটের চেয়ে বেশি দেওয়া যাবে না।');
                    return;
                  }
                  paid = p;
                } else if (['cash', 'bkash', 'nagad', 'bank'].includes(mode)) {
                  method = mode as SmePaymentMethod;
                }

                doCheckout(method, name || null, paid, !!formState.rcpt);
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              বিক্রি সেভ করুন
            </button>
          </div>
        )}

        {/* ================= QUICK SALE SHEET ================= */}
        {activeSheet === 'quick' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">শুধু টাকার বিক্রি</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              কোনো পণ্যের নাম ছাড়া দ্রুত ক্যাশ বা ডিজিটাল বিক্রি লিখে রাখার জন্য।
            </p>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="যেমন ৫০০"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">কীভাবে পেলেন?</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['cash', 'bkash', 'nagad', 'bank'] as SmePaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFormState({ ...formState, method: m })}
                    className={cn(
                      'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                      formState.method === m
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const a = num(formState.amount);
                if (!(a > 0)) {
                  setError('টাকার পরিমাণ লিখুন।');
                  return;
                }
                doQuickSale(a, formState.method || 'cash');
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              বিক্রি সেভ করুন
            </button>
          </div>
        )}

        {/* ================= GIVE DUE SHEET ================= */}
        {activeSheet === 'due' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">বাকি দিলাম</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কাকে দিলেন? (কাস্টমার)</label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="কাস্টমারের নাম লিখুন"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="যেমন ৫০০"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কী বাবদ? (ঐচ্ছিক)</label>
              <input
                type="text"
                value={formState.note || ''}
                onChange={(e) => setFormState({ ...formState, note: e.target.value })}
                placeholder="যেমন মাসিক বাজার"
                className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const a = num(formState.amount);
                if (!name) {
                  setError('কাকে দিলেন, নামটা লিখুন।');
                  return;
                }
                if (!(a > 0)) {
                  setError('টাকার পরিমাণ লিখুন।');
                  return;
                }
                doGiveDue(name, a, formState.note);
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              বাকিতে লিখুন
            </button>
          </div>
        )}

        {/* ================= RECEIVE PAYMENT SHEET ================= */}
        {activeSheet === 'payin' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">টাকা পেলাম</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কার কাছ থেকে? (কাস্টমার)</label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="কাস্টমারের নাম লিখুন"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="যেমন ৫০০"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">কীভাবে দিলেন?</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['cash', 'bkash', 'nagad', 'bank'] as SmePaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFormState({ ...formState, method: m })}
                    className={cn(
                      'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                      formState.method === m
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const a = num(formState.amount);
                if (!name) {
                  setError('কার কাছ থেকে পেলেন, নাম লিখুন।');
                  return;
                }
                if (!(a > 0)) {
                  setError('টাকার পরিমাণ লিখুন।');
                  return;
                }
                doReceivePayment(name, a, formState.method || 'cash');
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              জমা নিন
            </button>
          </div>
        )}

        {/* ================= PAY SUPPLIER SHEET ================= */}
        {activeSheet === 'payout' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">সাপ্লায়ারকে টাকা দিলাম</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কাকে দিলেন? (সাপ্লায়ার)</label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="সাপ্লায়ারের নাম লিখুন"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="যেমন ২০০০"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">কোথা থেকে দিলেন?</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['cash', 'bkash', 'nagad', 'bank'] as SmePaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFormState({ ...formState, method: m })}
                    className={cn(
                      'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                      formState.method === m
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const a = num(formState.amount);
                if (!name) {
                  setError('কাকে দিলেন, নাম লিখুন।');
                  return;
                }
                if (!(a > 0)) {
                  setError('টাকার পরিমাণ লিখুন।');
                  return;
                }
                doPaySupplier(name, a, formState.method || 'cash');
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              টাকা দেওয়া সেভ করুন
            </button>
          </div>
        )}

        {/* ================= EXPENSE SHEET ================= */}
        {activeSheet === 'expense' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">খরচ</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="যেমন ১৫০"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কী বাবদ?</label>
              <input
                type="text"
                value={formState.note || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const autoCat = guessCat(val);
                  setFormState({ ...formState, note: val, category: autoCat });
                }}
                placeholder="যেমন চা-নাস্তা, বিদ্যুৎ বিল, যাতায়াত"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">ক্যাটাগরি</span>
              <div className="flex flex-wrap gap-1.5">
                {EXPENSE_CATEGORIES.map(([c]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFormState({ ...formState, category: c })}
                    className={cn(
                      'py-1 px-2.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                      formState.category === c
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">কোথা থেকে দিলেন?</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['cash', 'bkash', 'nagad', 'bank'] as SmePaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFormState({ ...formState, method: m })}
                    className={cn(
                      'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                      formState.method === m
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const a = num(formState.amount);
                if (!(a > 0)) {
                  setError('খরচের টাকা লিখুন।');
                  return;
                }
                doExpense(a, formState.note || formState.category, formState.category, formState.method || 'cash');
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              খরচ সেভ করুন
            </button>
          </div>
        )}

        {/* ================= OWNER DRAW / DEPOSIT SHEET ================= */}
        {activeSheet === 'draw' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">মালিকের টাকা</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormState({ ...formState, dir: 'out' })}
                className={cn(
                  'py-2 px-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
                  formState.dir === 'out'
                    ? 'bg-primary text-primary-foreground border-transparent'
                    : 'border-border bg-background'
                )}
              >
                দোকান থেকে নিজে নিলাম
              </button>
              <button
                type="button"
                onClick={() => setFormState({ ...formState, dir: 'in' })}
                className={cn(
                  'py-2 px-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
                  formState.dir === 'in'
                    ? 'bg-primary text-primary-foreground border-transparent'
                    : 'border-border bg-background'
                )}
              >
                দোকানে টাকা দিলাম
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="টাকার পরিমাণ লিখুন"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <p className="text-[11px] text-muted-foreground">
              মালিকের ব্যক্তিগত টাকা নেওয়া বা দেওয়া সাধারণ খরচ নয়, তাই এটি দোকানের লাভ কমায় না।
            </p>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const a = num(formState.amount);
                if (!(a > 0)) {
                  setError('টাকার পরিমাণ লিখুন।');
                  return;
                }
                doOwnerDraw(a, formState.dir || 'out', 'cash');
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              সেভ করুন
            </button>
          </div>
        )}

        {/* ================= NEW PRODUCT SHEET ================= */}
        {activeSheet === 'newProduct' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {activeSheetData?.from === 'products' ? 'নতুন পণ্য যোগ' : 'নতুন পণ্য বিক্রি'}
              </h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">পণ্যের নাম</label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="যেমন: রাঁধুনী হলুদ ১০০ গ্রাম"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">বিক্রি দাম (টাকা)</label>
                <input
                  type="text"
                  value={formState.price || ''}
                  onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                  placeholder="৳"
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">একক</label>
                <input
                  type="text"
                  value={formState.unit || ''}
                  onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                  placeholder="পিস / কেজি"
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">
                কেনা দাম <span className="text-muted-foreground font-normal">(জানা না থাকলে ফাঁকা)</span>
              </label>
              <input
                type="text"
                value={formState.cost || ''}
                onChange={(e) => setFormState({ ...formState, cost: e.target.value })}
                placeholder="৳"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const price = num(formState.price);
                const cost = num(formState.cost);
                if (!name) {
                  setError('পণ্যের নাম দিন।');
                  return;
                }
                if (!(price > 0)) {
                  setError('বিক্রি দাম দিন।');
                  return;
                }
                const newP = createProduct({
                  name,
                  unit: formState.unit || 'পিস',
                  price,
                  cost: isNaN(cost) ? null : cost,
                });
                if (activeSheetData?.from === 'sell') {
                  addToCart(newP.id);
                }
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              {activeSheetData?.from === 'products' ? 'পণ্য সেভ করুন' : 'যোগ করে কার্টে দিন'}
            </button>
          </div>
        )}

        {/* ================= VOICE / NLP ASSISTANT SHEET ================= */}
        {activeSheet === 'bhai' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 font-bold">
                <Sparkles className="w-5 h-5" />
                <h2 className="text-base sm:text-lg font-bold text-foreground">হ্যালো খাতা</h2>
              </div>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              মাইকে কথা বলে বা লিখে হিসাব রাখুন। যেমন: “রহিম ৫০০ টাকা বাকি নিল”
            </p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={formState.query || ''}
                onChange={(e) => setFormState({ ...formState, query: e.target.value })}
                placeholder="কী করতে চান লিখুন..."
                className="flex-1 h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
              <button
                type="button"
                onClick={() => {
                  const q = (formState.query || '').trim();
                  if (!q) return;
                  if (q.includes('বাকি')) {
                    const words = q.split(' ');
                    const name = words[0];
                    const a = num(q) || 500;
                    doGiveDue(name, a);
                    closeSheet();
                  } else if (q.includes('বিক্রি')) {
                    const a = num(q) || 200;
                    doQuickSale(a, 'cash');
                    closeSheet();
                  } else if (q.includes('টাকা পেলাম') || q.includes('জমা')) {
                    const words = q.split(' ');
                    const name = words[0];
                    const a = num(q) || 500;
                    doReceivePayment(name, a, 'cash');
                    closeSheet();
                  } else {
                    showToast(`বুঝেছি: “${q}”`, null);
                    closeSheet();
                  }
                }}
                className="h-11 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs cursor-pointer shadow-xs shrink-0"
              >
                বুঝে নাও
              </button>
            </div>

            {/* Pre-canned examples */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                'রহিম ৫০০ টাকা বাকি নিল',
                'করিম ১০০০ টাকা জমা দিল',
                '৩০০ টাকার বিক্রি',
                'চা-নাস্তা ১২০ টাকা খরচ',
                'আজ কত বিক্রি?',
              ].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setFormState({ ...formState, query: ex })}
                  className="py-1 px-2.5 rounded-full bg-muted hover:bg-muted/80 text-[11px] font-medium text-foreground cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= EDIT CART LINE SHEET ================= */}
        {activeSheet === 'cartLine' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">পরিমাণ ও দাম বদলান</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">পরিমাণ</label>
                <input
                  type="text"
                  value={formState.qty || ''}
                  onChange={(e) => setFormState({ ...formState, qty: e.target.value })}
                  placeholder="যেমন ১.৫ বা ২"
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">দাম (প্রতি একক)</label>
                <input
                  type="text"
                  value={formState.price || ''}
                  onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  removeFromCart(activeSheetData?.index);
                  closeSheet();
                }}
                className="py-2.5 rounded-xl border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 text-xs font-bold cursor-pointer"
              >
                কার্ট থেকে বাদ
              </button>
              <button
                type="button"
                onClick={() => {
                  const q = qtyNum(formState.qty);
                  const p = num(formState.price);
                  if (!(q > 0) || !(p > 0)) {
                    setError('পরিমাণ এবং দাম ঠিকভাবে লিখুন।');
                    return;
                  }
                  setCartLine(activeSheetData?.index, q, p);
                  closeSheet();
                }}
                className="py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 cursor-pointer shadow-xs"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        )}

        {/* ================= DISCOUNT SHEET ================= */}
        {activeSheet === 'discount' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">ছাড় দিন</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormState({ ...formState, isPercent: false })}
                className={cn(
                  'py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
                  !formState.isPercent ? 'bg-primary text-primary-foreground border-transparent' : 'border-border'
                )}
              >
                ৳ ফিক্সড টাকা
              </button>
              <button
                type="button"
                onClick={() => setFormState({ ...formState, isPercent: true })}
                className={cn(
                  'py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer',
                  formState.isPercent ? 'bg-primary text-primary-foreground border-transparent' : 'border-border'
                )}
              >
                % শতাংশ
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">
                {formState.isPercent ? 'কত শতাংশ ছাড়?' : 'কত টাকা ছাড়?'}
              </label>
              <input
                type="text"
                value={formState.val || ''}
                onChange={(e) => setFormState({ ...formState, val: e.target.value })}
                placeholder={formState.isPercent ? 'যেমন ১০' : 'যেমন ৫০'}
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDiscount(0);
                  closeSheet();
                }}
                className="py-2.5 rounded-xl border border-border text-xs font-bold hover:bg-muted cursor-pointer"
              >
                ছাড় নেই
              </button>
              <button
                type="button"
                onClick={() => {
                  const v = num(formState.val);
                  if (isNaN(v) || v < 0) {
                    setError('সঠিক ছাড়ের পরিমাণ লিখুন।');
                    return;
                  }
                  const sub = cartSub();
                  const calcDisc = formState.isPercent ? Math.round((sub * v) / 100) : v;
                  if (calcDisc > sub) {
                    setError('মোট দামের চেয়ে বেশি ছাড় দেওয়া যাবে না।');
                    return;
                  }
                  setDiscount(calcDisc);
                  closeSheet();
                }}
                className="py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 cursor-pointer shadow-xs"
              >
                ছাড় দিন
              </button>
            </div>
          </div>
        )}

        {/* ================= EDIT PRODUCT SHEET ================= */}
        {activeSheet === 'product' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">পণ্য এডিট ও স্টক</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">পণ্যের নাম</label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">বিক্রি দাম</label>
                <input
                  type="text"
                  value={formState.price || ''}
                  onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">কেনা দাম</label>
                <input
                  type="text"
                  value={formState.cost || ''}
                  onChange={(e) => setFormState({ ...formState, cost: e.target.value })}
                  placeholder="জানা না থাকলে ফাঁকা"
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">গুনে এখন কত আছে? (স্টক মেলানো)</label>
              <input
                type="text"
                value={formState.count || ''}
                onChange={(e) => setFormState({ ...formState, count: e.target.value })}
                placeholder="যেমন ২৪"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
              />
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const price = num(formState.price);
                const cost = num(formState.cost);
                const count = num(formState.count);

                if (!name) {
                  setError('নাম খালি রাখা যাবে না।');
                  return;
                }
                if (!(price > 0)) {
                  setError('বিক্রি দাম দিন।');
                  return;
                }

                updateProduct(
                  activeSheetData?.id,
                  {
                    name,
                    price,
                    cost: isNaN(cost) ? null : cost,
                    unit: formState.unit || 'পিস',
                  },
                  isNaN(count) ? undefined : count
                );
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              সেভ করুন
            </button>
          </div>
        )}

        {/* ================= EDIT PARTY SHEET ================= */}
        {activeSheet === 'partyEdit' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">তথ্য পরিবর্তন</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">নাম</label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">ফোন নম্বর</label>
              <input
                type="tel"
                value={formState.phone || ''}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                placeholder="০১XXXXXXXXX"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const phone = (formState.phone || '').trim();
                if (!name) {
                  setError('নাম দিন।');
                  return;
                }
                updateParty(activeSheetData?.id, name, phone);
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              সেভ করুন
            </button>
          </div>
        )}

        {/* ================= REMIND SMS SHEET ================= */}
        {activeSheet === 'remind' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">বাকির রিমাইন্ডার</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const p = db.parties.find((x) => x.id === activeSheetData?.id);
              if (!p) return null;
              const text = smsFill('reminder', p);
              const check = smsCheck(p, 'reminder', text);

              return (
                <>
                  <div className="bg-muted/50 rounded-xl p-3 flex flex-col gap-1 text-xs">
                    <span className="text-muted-foreground font-semibold">{p.name} ({p.phone || 'ফোন নেই'})</span>
                    <p className="text-foreground text-sm font-medium leading-relaxed">{text}</p>
                  </div>

                  {!check.ok && (
                    <p className="text-xs text-rose-600 font-medium">SMS যাবে না: {check.reason}</p>
                  )}

                  <button
                    type="button"
                    disabled={!check.ok}
                    onClick={() => {
                      sendSms(p.id, 'reminder', text);
                      showToast(`${p.name}কে SMS পাঠানো হচ্ছে`, null);
                      closeSheet();
                    }}
                    className="w-full min-h-[46px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs sm:text-sm shadow-md cursor-pointer disabled:opacity-40"
                  >
                    SMS পাঠান
                  </button>

                  {/* Copy for WhatsApp */}
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined') {
                        navigator.clipboard.writeText(text);
                        showToast('মেসেজ কপি হয়েছে', null);
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" /> বিনা খরচে: WhatsApp-এর জন্য কপি
                  </button>
                </>
              );
            })()}
          </div>
        )}

        {/* ================= BUY SMS PACK SHEET ================= */}
        {activeSheet === 'buySms' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">SMS কিনুন</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {SMS_PACKS.map(([q, pr], idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFormState({ ...formState, pack: idx })}
                  className={cn(
                    'p-3 rounded-xl border flex items-center justify-between text-left cursor-pointer transition-colors',
                    formState.pack === idx ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border bg-card'
                  )}
                >
                  <div className="flex flex-col">
                    <b className="text-sm font-bold text-foreground">{bn(q)}টি SMS</b>
                    <span className="text-[11px] text-muted-foreground">
                      প্রতি SMS {bn(Math.round((pr / q) * 100))} পয়সা
                    </span>
                  </div>
                  <b className="text-base font-extrabold text-foreground">{money(pr)}</b>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                buySmsPack(formState.pack || 0);
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              বিকাশে {money(SMS_PACKS[formState.pack || 0][1])} দিন (ডেমো)
            </button>
          </div>
        )}

        {/* ================= DELETE TXN CONFIRM SHEET ================= */}
        {activeSheet === 'delTxn' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">এন্ট্রি বাতিল করবেন?</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              বাতিল করলে এই এন্ট্রির বাকি, স্টক আর ক্যাশ নিজে থেকে আগের মতো হয়ে যাবে।
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={closeSheet}
                className="py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold cursor-pointer"
              >
                না, থাক
              </button>
              <button
                type="button"
                onClick={() => doDeleteTxn(activeSheetData?.id)}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                হ্যাঁ, বাতিল
              </button>
            </div>
          </div>
        )}

        {/* ================= OPENING BALANCES SHEET ================= */}
        {activeSheet === 'opening' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {formState.what === 'supplier' ? 'সাপ্লায়ারের পুরনো দেনা' : 'কাস্টমারের পুরনো বাকি'}
              </h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">
                {formState.what === 'supplier' ? 'সাপ্লায়ারের নাম' : 'কাস্টমারের নাম'}
              </label>
              <input
                type="text"
                value={formState.name || ''}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="নাম লিখুন..."
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-foreground">কত টাকা?</label>
              <input
                type="text"
                value={formState.amount || ''}
                onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                placeholder="যেমন ১৫০০"
                className="w-full h-11 px-3 rounded-xl bg-background border border-border text-base font-bold font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-foreground">কবে থেকে বাকি?</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  ['m1', 'এই মাসের'],
                  ['m3', '১-৩ মাস'],
                  ['m6', '৩+ মাস'],
                  ['unk', 'মনে নেই'],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFormState({ ...formState, since: k })}
                    className={cn(
                      'py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer',
                      formState.since === k
                        ? 'bg-primary text-primary-foreground border-transparent'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const name = (formState.name || '').trim();
                const a = num(formState.amount);
                if (!name) {
                  setError('নাম দিন।');
                  return;
                }
                if (!(a > 0)) {
                  setError('টাকার পরিমাণ লিখুন।');
                  return;
                }
                addOpeningBalance(name, a, formState.what || 'customer', formState.since || 'm1');
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98"
            >
              সেভ করুন
            </button>
          </div>
        )}

        {/* ================= WALLET SETTINGS SHEET ================= */}
        {activeSheet === 'wallet' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">ক্যাশ ও ব্যালেন্স</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              হাতে বা অ্যাকাউন্টে আসলে এখন কত আছে লিখুন।
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">ক্যাশ বাক্স (নগদ)</label>
                <input
                  type="text"
                  value={formState.cash || ''}
                  onChange={(e) => setFormState({ ...formState, cash: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">বিকাশ</label>
                <input
                  type="text"
                  value={formState.bkash || ''}
                  onChange={(e) => setFormState({ ...formState, bkash: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">Nagad</label>
                <input
                  type="text"
                  value={formState.nagad || ''}
                  onChange={(e) => setFormState({ ...formState, nagad: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-foreground">ব্যাংক</label>
                <input
                  type="text"
                  value={formState.bank || ''}
                  onChange={(e) => setFormState({ ...formState, bank: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs sm:text-sm font-mono text-foreground"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                updateWallets({
                  cash: num(formState.cash) || 0,
                  bkash: num(formState.bkash) || 0,
                  nagad: num(formState.nagad) || 0,
                  bank: num(formState.bank) || 0,
                });
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md cursor-pointer transition-all active:scale-98 mt-1"
            >
              ব্যালেন্স সেভ করুন
            </button>
          </div>
        )}

        {/* ================= BACKUP SHEET ================= */}
        {activeSheet === 'backup' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">ব্যাকআপ কপি</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              এই লেখাটি কপি করে নিজের কাছে (যেমন WhatsApp-এ নিজেকে) রেখে দিন।
            </p>

            <textarea
              readOnly
              rows={5}
              value={JSON.stringify(db)}
              className="w-full p-2.5 rounded-xl bg-background border border-border text-[11px] font-mono text-muted-foreground resize-none"
            />

            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined') {
                  navigator.clipboard.writeText(JSON.stringify(db));
                  showToast('ব্যাকআপ কপি হয়েছে', null);
                  closeSheet();
                }
              }}
              className="w-full min-h-[48px] rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-4 h-4" /> ব্যাকআপ কপি করুন
            </button>
          </div>
        )}

        {/* ================= RESTORE SHEET ================= */}
        {activeSheet === 'restore' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">ব্যাকআপ ফেরত</h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              আগে কপি করা ব্যাকআপ লেখাটি এখানে পেস্ট করুন।
            </p>

            <textarea
              rows={5}
              value={formState.text || ''}
              onChange={(e) => setFormState({ ...formState, text: e.target.value })}
              placeholder="এখানে পেস্ট করুন..."
              className="w-full p-2.5 rounded-xl bg-background border border-border text-[11px] font-mono text-foreground resize-none"
            />

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button
              type="button"
              onClick={() => {
                const ok = restoreDatabase(formState.text || '');
                if (!ok) {
                  setError('এটি সঠিক ব্যাকআপ ফাইল নয়। পুরো লেখাটি পেস্ট করুন।');
                  return;
                }
                closeSheet();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow-md cursor-pointer"
            >
              ফেরত আনুন
            </button>
          </div>
        )}

        {/* ================= RESET CONFIRM SHEET ================= */}
        {activeSheet === 'confirm' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {activeSheetData?.what === 'blank' ? 'নতুন দোকান শুরু?' : 'উদাহরণ ডেটা আনবেন?'}
              </h2>
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              এখনকার সব হিসাব মুছে একদম খালি নতুন দোকান শুরু হবে।
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={closeSheet}
                className="py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold cursor-pointer"
              >
                না, থাক
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDatabase('blank');
                  closeSheet();
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                হ্যাঁ, নিশ্চিত
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
