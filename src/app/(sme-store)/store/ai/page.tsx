// Hello Khata SME Store - Voice & Natural Language AI Assistant
// হ্যালো খাতা ভয়েস ও ন্যাচারাল ল্যাঙ্গুয়েজ অ্যাসিস্ট্যান্ট

'use client';

import React, { useRef, useEffect } from 'react';
import { useSmeStore } from '@/components/sme/store';
import {
  money,
  bn,
  qn,
  fmtDate,
  greetTime,
  startOfDay,
  sum,
  poss,
  obj,
} from '@/components/sme/utils';
import {
  ArrowLeft,
  Mic,
  Send,
  Sparkles,
  Pencil,
  BarChart2,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AiMessage } from '@/components/sme/types';

const AI_INTENTS: Array<['write' | 'ask' | 'more', any, string, string[]]> = [
  [
    'write',
    Pencil,
    'হিসাব লিখুন',
    [
      'রহিম ২ কেজি চাল বাকিতে নিল',
      'করিম ১০০০ টাকা দিয়ে গেছে',
      '২ কেজি চিনি আর ১ লিটার তেল বিক্রি',
      'চা-নাস্তা ১২০ টাকা খরচ',
    ],
  ],
  [
    'ask',
    BarChart2,
    'জানতে চান',
    ['আজ কত বিক্রি?', 'মোট বাকি কত?', 'চাল কত আছে?', 'ক্যাশে কত আছে?'],
  ],
  [
    'more',
    Bell,
    'মনে করান ও আরো',
    [
      'সালমা আপাকে মনে করিয়ে দাও',
      'সবাইকে মনে করিয়ে দাও',
      'বাসার জন্য ২০০০ টাকা নিলাম',
      'বাতিল',
    ],
  ],
];

const AI_KIND: Record<string, [string, string]> = {
  dueSale: ['বাকিতে বিক্রি', 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'],
  due: ['বাকি', 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'],
  payin: ['জমা', 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'],
  quick: ['দ্রুত বিক্রি', 'bg-primary/10 text-primary border-primary/20'],
  cart: ['বিক্রির মেমো', 'bg-primary/10 text-primary border-primary/20'],
  expense: ['খরচ', 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'],
  draw: ['মালিকের টাকা', 'bg-muted text-muted-foreground border-border'],
  remindP: ['রিমাইন্ডার', 'bg-primary/10 text-primary border-primary/20'],
  bulk: ['অনেককে রিমাইন্ডার', 'bg-primary/10 text-primary border-primary/20'],
};

export default function StoreAiPage() {
  const {
    db,
    setView,
    openSheet,
    wallets,
    balance,
    lastPayDays,
    aiMessages,
    aiDraft,
    setAiDraft,
    aiTyping,
    aiTab,
    setAiTab,
    aiAsk,
    aiConfirm,
    aiReject,
    clearAi,
    showToast,
  } = useSmeStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages, aiTyping]);

  // Today Stats Calculations
  const s0 = startOfDay(Date.now());
  const todayTxns = db.txns.filter((t) => new Date(t.date).getTime() >= s0);
  const todaySales = todayTxns.filter((t) => t.type === 'sale');
  const todaySalesTotal = sum(todaySales, (t) => t.total || 0);
  const todayDueGiven =
    sum(todaySales, (t) => (t.total || 0) - (t.paid || 0)) +
    sum(
      todayTxns.filter(
        (t) =>
          t.type === 'due' &&
          !t.opening &&
          db.parties.find((p) => p.id === t.partyId)?.type === 'customer'
      ),
      (t) => t.amount || 0
    );
  const todayCollection = sum(
    todayTxns.filter((t) => t.type === 'payin'),
    (t) => t.amount || 0
  );
  const cashInHand = wallets().cash;

  const currentIntent = AI_INTENTS.find((x) => x[0] === aiTab) || AI_INTENTS[0];
  const lastMsg = aiMessages[aiMessages.length - 1];
  const quickPills =
    lastMsg && lastMsg.state === 'done'
      ? ['বাতিল', 'আজ কত বিক্রি?', 'মোট বাকি কত?']
      : ['আজ কত বিক্রি?', 'মোট বাকি কত?', 'ক্যাশে কত আছে?'];

  const handleSend = () => {
    const text = aiDraft.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    aiAsk(text);
  };

  const handleMic = () => {
    showToast('এই ডেমোতে লিখে হিসাব বলুন। আসল ফোনে মাইক চাপলে সরাসরি কথা রেকর্ড হবে।');
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col min-h-screen -mx-4 -mt-4 pb-36 text-foreground bg-background">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b border-border px-4 py-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setView('home')}
              className="w-9 h-9 rounded-xl hover:bg-muted/70 flex items-center justify-center text-foreground transition-colors cursor-pointer shrink-0"
              aria-label="হোমে ফিরুন"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
            </button>
            <div className="flex flex-col min-w-0 leading-tight">
              <span className="font-extrabold text-base sm:text-lg flex items-center gap-1.5 text-foreground">
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                হ্যালো খাতা
              </span>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                {db.settings.shop}-এর খাতা খোলা আছে
              </span>
            </div>
          </div>

          {aiMessages.length > 0 && (
            <button
              type="button"
              onClick={clearAi}
              className="text-xs font-semibold text-primary hover:underline px-2 py-1 rounded-lg hover:bg-primary/5 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              নতুন করে
            </button>
          )}
        </div>

        {/* Horizontal Scrolling Today Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          <span className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-xs text-muted-foreground">
            আজ বিক্রি <b className="text-foreground font-bold">{money(todaySalesTotal)}</b>
          </span>
          <span className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-xs text-muted-foreground">
            বাকি দিলাম <b className="text-rose-600 dark:text-rose-400 font-bold">{money(todayDueGiven)}</b>
          </span>
          <span className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-xs text-muted-foreground">
            আদায় <b className="text-emerald-600 dark:text-emerald-400 font-bold">{money(todayCollection)}</b>
          </span>
          <span className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-xs text-muted-foreground">
            ক্যাশে <b className="text-foreground font-bold">{money(cashInHand)}</b>
          </span>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex flex-col p-4 gap-3.5">
        {aiMessages.length === 0 ? (
          /* Welcome State with Pulsing Orb & Intent Cards */
          <div className="flex flex-col items-center text-center gap-4 pt-6">
            {/* Pulsating Voice Orb */}
            <div className="relative my-2">
              <button
                type="button"
                onClick={handleMic}
                className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#063527] via-[#0E5B43] to-[#14B8A6] text-white flex items-center justify-center shadow-xl shadow-teal-700/25 cursor-pointer active:scale-95 transition-transform"
                aria-label="কথা বলুন"
              >
                <Mic className="w-10 h-10 stroke-[2]" />
              </button>
              <div className="absolute -inset-3 rounded-full border-2 border-teal-500/30 animate-ping pointer-events-none" />
              <div className="absolute -inset-6 rounded-full border border-teal-500/15 pointer-events-none" />
            </div>

            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
                {greetTime()}! বলুন, আমি খাতায় লিখে রাখি।
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
                যেভাবে মুখে বলেন সেভাবেই বলুন। লেখার আগে আপনাকে দেখিয়ে নেবো।
              </p>
            </div>

            {/* 3 Intent Cards */}
            <div className="grid grid-cols-3 gap-2 w-full mt-2">
              {AI_INTENTS.map(([key, Icon, label]) => {
                const isActive = aiTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAiTab(key)}
                    className={cn(
                      'flex flex-col items-start gap-1.5 p-3 rounded-2xl border text-left cursor-pointer transition-all',
                      isActive
                        ? 'bg-card border-primary ring-2 ring-primary/20 shadow-xs'
                        : 'bg-card/60 border-border hover:bg-card'
                    )}
                  >
                    <div
                      className={cn(
                        'w-8 h-8 rounded-xl flex items-center justify-center transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-primary/10 text-primary'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-foreground leading-tight">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clickable Sample Speech Bubbles */}
            <div className="flex flex-col gap-2 w-full mt-1">
              {currentIntent[3].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => aiAsk(sample)}
                  className="w-full text-left p-3 rounded-2xl rounded-tl-sm bg-card border border-border hover:border-primary/50 text-xs sm:text-sm text-foreground flex items-center gap-2 cursor-pointer transition-colors shadow-2xs"
                >
                  <span className="text-primary font-bold text-base leading-none">“</span>
                  <span className="flex-1">{sample}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Chat History Transcript */
          <div className="flex flex-col gap-3">
            {aiMessages.map((msg, idx) => {
              if (msg.who === 'me') {
                return (
                  <div key={idx} className="flex justify-end">
                    <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-xs bg-primary text-primary-foreground text-xs sm:text-sm font-medium shadow-xs whitespace-pre-line leading-relaxed">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const r = msg.r;
              if (!r) return null;

              // Check if it's a ledger slip
              const isSlip = Boolean(r.kind && AI_KIND[r.kind]);
              if (isSlip) {
                const k = AI_KIND[r.kind];
                const amt =
                  r.kind === 'cart' || r.kind === 'dueSale'
                    ? sum(r.items || [], (it) => {
                        const p = db.products.find((x) => x.id === it.pid);
                        return it.qty * (p?.price || 0);
                      })
                    : r.amount;

                const cust = r.name
                  ? db.parties.find(
                      (p) =>
                        p.type === 'customer' &&
                        p.name.toLowerCase() === r.name?.toLowerCase()
                    )
                  : null;
                const who = cust ? cust.name : r.name;

                return (
                  <div key={idx} className="flex items-start gap-2 max-w-[94%]">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#063527] to-[#14B8A6] text-white flex items-center justify-center shrink-0 shadow-xs mt-1">
                      <Mic className="w-4 h-4 stroke-[2]" />
                    </div>

                    <div
                      className={cn(
                        'relative flex-1 flex flex-col rounded-2xl rounded-tl-xs p-3.5 shadow-sm border transition-all',
                        msg.state === 'off'
                          ? 'opacity-60 bg-card border-border'
                          : 'bg-[#FAF7EE] dark:bg-[#131A29] border-[#E3DAC3] dark:border-border/70 text-foreground'
                      )}
                    >
                      {/* Visual Stamp when completed */}
                      {msg.state === 'done' && (
                        <div className="absolute right-3 top-3 -rotate-7 px-2.5 py-0.5 rounded-lg border-2 border-emerald-600 dark:border-emerald-400 text-emerald-600 dark:text-emerald-400 font-extrabold text-xs uppercase tracking-wide bg-[#FAF7EE] dark:bg-[#131A29] shadow-2xs select-none animate-in zoom-in-75 duration-200">
                          {r.kind === 'cart'
                            ? 'কার্টে গেল'
                            : r.kind === 'remindP' || r.kind === 'bulk'
                            ? 'খোলা হলো'
                            : 'লেখা হলো'}
                        </div>
                      )}

                      {msg.state === 'off' && (
                        <div className="absolute right-3 top-3 -rotate-7 px-2 py-0.5 rounded border border-muted-foreground text-muted-foreground font-bold text-xs select-none">
                          {msg.undone ? 'কেটে দেওয়া' : msg.no ? 'লিখিনি' : 'বাতিল'}
                        </div>
                      )}

                      {/* Header badge & time */}
                      <div className="flex items-center gap-2 pr-20">
                        <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-md border', k[1])}>
                          {k[0]}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {fmtDate(Date.now())} · খাতা
                        </span>
                      </div>

                      {/* Large Money Amount */}
                      {amt != null && r.kind !== 'remindP' && r.kind !== 'bulk' && (
                        <div className="text-2xl sm:text-3xl font-extrabold my-2 text-foreground font-mono">
                          {money(amt)}
                        </div>
                      )}

                      {/* Breakdown Lines */}
                      <div className="divide-y divide-dashed divide-[#E3DAC3] dark:divide-border/60 text-xs sm:text-sm">
                        {r.kind === 'dueSale' && r.items && (
                          <>
                            {r.items.map((it, iIdx) => {
                              const p = db.products.find((x) => x.id === it.pid);
                              return (
                                <div key={iIdx} className="py-1.5 flex justify-between items-baseline gap-2">
                                  <span className="text-muted-foreground">
                                    {p?.name} <span className="text-[11px]">× {qn(it.qty)} {p?.unit}</span>
                                  </span>
                                  <b className="font-bold text-foreground">
                                    {money(it.qty * (p?.price || 0))}
                                  </b>
                                </div>
                              );
                            })}
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কার খাতায়</span>
                              <span className="font-semibold text-foreground">
                                {who} {r.isNew && msg.state !== 'done' && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded ml-1">নতুন</span>}
                              </span>
                            </div>
                            {r.isNew && msg.state === 'pending' && (
                              <div className="py-1.5 flex justify-between items-center gap-2">
                                <label className="text-muted-foreground text-xs">ফোন নম্বর</label>
                                <input
                                  type="tel"
                                  placeholder="০১XXXXXXXXX"
                                  defaultValue={msg.phone || ''}
                                  onChange={(e) => {
                                    msg.phone = e.target.value;
                                  }}
                                  className="h-8 px-2.5 rounded-lg border border-border bg-background text-right text-xs text-foreground max-w-[140px]"
                                />
                              </div>
                            )}
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">
                                {msg.state === 'done' ? 'এখন মোট বাকি' : 'লেখার পরে মোট বাকি'}
                              </span>
                              <b className="text-rose-600 dark:text-rose-400 font-bold">
                                {money((cust ? balance(cust.id) : 0) + (msg.state === 'done' ? 0 : amt || 0))}
                              </b>
                            </div>
                          </>
                        )}

                        {r.kind === 'due' && (
                          <>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কার খাতায়</span>
                              <span className="font-semibold text-foreground">
                                {who} {r.isNew && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded ml-1">নতুন</span>}
                              </span>
                            </div>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">
                                {msg.state === 'done' ? 'এখন মোট বাকি' : 'লেখার পরে মোট'}
                              </span>
                              <b className="text-rose-600 dark:text-rose-400 font-bold">
                                {money((cust ? balance(cust.id) : 0) + (msg.state === 'done' ? 0 : r.amount || 0))}
                              </b>
                            </div>
                          </>
                        )}

                        {r.kind === 'payin' && (
                          <>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কে দিলেন</span>
                              <span className="font-semibold text-foreground">
                                {who} {r.isNew && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded ml-1">নতুন</span>}
                              </span>
                            </div>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কীভাবে</span>
                              <span className="text-foreground">নগদ</span>
                            </div>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">বাকি থাকবে</span>
                              <b className="font-bold text-foreground">
                                {money(Math.abs((cust ? balance(cust.id) : 0) - (msg.state === 'done' ? 0 : r.amount || 0)))}
                              </b>
                            </div>
                          </>
                        )}

                        {r.kind === 'quick' && (
                          <>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কীভাবে</span>
                              <span className="text-foreground">নগদ</span>
                            </div>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">পণ্য</span>
                              <span className="text-muted-foreground">বলা হয়নি, দ্রুত বিক্রি</span>
                            </div>
                          </>
                        )}

                        {r.kind === 'expense' && (
                          <>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">খাত</span>
                              <span className="text-foreground">{r.cat || 'অন্যান্য'}</span>
                            </div>
                            {r.note && r.note !== r.cat && (
                              <div className="py-1.5 flex justify-between items-baseline gap-2">
                                <span className="text-muted-foreground">বাবদ</span>
                                <span className="text-foreground">{r.note}</span>
                              </div>
                            )}
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কোথা থেকে</span>
                              <span className="text-foreground">ক্যাশ</span>
                            </div>
                          </>
                        )}

                        {r.kind === 'draw' && (
                          <>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">কী</span>
                              <span className="text-foreground">
                                {r.dir === 'out' ? 'দোকান থেকে নিজে নিলেন' : 'দোকানে টাকা দিলেন'}
                              </span>
                            </div>
                            <div className="py-1.5 flex justify-between items-baseline gap-2">
                              <span className="text-muted-foreground">লাভে প্রভাব</span>
                              <span className="text-muted-foreground">কমবে না, এটা খরচ না</span>
                            </div>
                          </>
                        )}

                        {r.kind === 'cart' && r.items && (
                          <>
                            {r.items.map((it, cIdx) => {
                              const p = db.products.find((x) => x.id === it.pid);
                              return (
                                <div key={cIdx} className="py-1.5 flex justify-between items-baseline gap-2">
                                  <span className="text-muted-foreground">
                                    {p?.name} <span className="text-[11px]">× {qn(it.qty)} {p?.unit}</span>
                                  </span>
                                  <b className="font-bold text-foreground">
                                    {money(it.qty * (p?.price || 0))}
                                  </b>
                                </div>
                              );
                            })}
                          </>
                        )}
                      </div>

                      {/* Error or validation notice */}
                      {msg.err && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold mt-2">
                          {msg.err}
                        </p>
                      )}

                      {/* Action buttons when pending */}
                      {msg.state === 'pending' && (
                        <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-[#E3DAC3] dark:border-border/60">
                          <button
                            type="button"
                            onClick={() => aiReject(idx)}
                            className="h-10 rounded-xl border border-border bg-card/60 hover:bg-card text-foreground font-semibold text-xs cursor-pointer"
                          >
                            না, ভুল
                          </button>
                          <button
                            type="button"
                            onClick={() => aiConfirm(idx, msg.phone)}
                            className="h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs shadow-xs cursor-pointer"
                          >
                            {r.kind === 'remindP' || r.kind === 'bulk' || r.kind === 'cart'
                              ? 'হ্যাঁ, এগিয়ে যান'
                              : 'হ্যাঁ, লিখে রাখুন'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              // Rich Answer Cards (sales, dues, stock, cash)
              if (r.kind === 'ans' && r.rich) {
                const rich = r.rich;
                return (
                  <div key={idx} className="flex items-start gap-2 max-w-[94%]">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#063527] to-[#14B8A6] text-white flex items-center justify-center shrink-0 shadow-xs mt-1">
                      <Mic className="w-4 h-4 stroke-[2]" />
                    </div>

                    <div className="flex-1 rounded-2xl rounded-tl-xs p-3.5 bg-card border border-border flex flex-col gap-2.5 shadow-xs">
                      {rich.t === 'sales' && (
                        <>
                          <span className="text-xs text-muted-foreground font-semibold">আজকের বিক্রি</span>
                          <span className="text-2xl font-extrabold text-foreground">{money(todaySalesTotal)}</span>
                          <span className="text-xs text-muted-foreground">
                            {bn(todaySales.length)}টা বিক্রি · নগদ {money(sum(todaySales, (t) => (t.method === 'cash' ? t.paid || 0 : 0)))} · বাকি {money(todayDueGiven)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setView('reports')}
                            className="text-xs font-bold text-primary hover:underline text-left mt-1 cursor-pointer"
                          >
                            পুরো রিপোর্ট দেখুন →
                          </button>
                        </>
                      )}

                      {rich.t === 'dues' && (
                        <>
                          <span className="text-xs text-muted-foreground font-semibold">মোট বাকি পাবো</span>
                          <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                            {money(sum(db.parties.filter((p) => p.type === 'customer'), (c) => Math.max(0, balance(c.id))))}
                          </span>
                          <div className="divide-y divide-border/60">
                            {db.parties
                              .filter((p) => p.type === 'customer' && balance(p.id) > 0)
                              .slice(0, 3)
                              .map((c) => (
                                <div key={c.id} className="py-1.5 flex justify-between items-center text-xs">
                                  <span>{c.name}</span>
                                  <div className="flex items-center gap-2">
                                    <b className="text-rose-600 dark:text-rose-400">{money(balance(c.id))}</b>
                                    <button
                                      type="button"
                                      onClick={() => openSheet('remind', { id: c.id })}
                                      className="px-2 py-0.5 rounded bg-muted hover:bg-muted/80 text-[11px] font-semibold cursor-pointer"
                                    >
                                      মনে করান
                                    </button>
                                  </div>
                                </div>
                              ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setView('khata')}
                            className="text-xs font-bold text-primary hover:underline text-left mt-1 cursor-pointer"
                          >
                            খাতা দেখুন →
                          </button>
                        </>
                      )}

                      {rich.t === 'cash' && (
                        <>
                          <span className="text-xs text-muted-foreground font-semibold">এখন হাতে ক্যাশ</span>
                          <span className="text-2xl font-extrabold text-foreground">{money(cashInHand)}</span>
                          <div className="grid grid-cols-3 gap-2 mt-1">
                            <div className="p-2 rounded-xl bg-muted/40 border border-border/60 text-xs">
                              <span className="text-muted-foreground block text-[10px]">বিকাশ</span>
                              <b className="font-bold">{money(wallets().bkash)}</b>
                            </div>
                            <div className="p-2 rounded-xl bg-muted/40 border border-border/60 text-xs">
                              <span className="text-muted-foreground block text-[10px]">Nagad</span>
                              <b className="font-bold">{money(wallets().nagad)}</b>
                            </div>
                            <div className="p-2 rounded-xl bg-muted/40 border border-border/60 text-xs">
                              <span className="text-muted-foreground block text-[10px]">ব্যাংক</span>
                              <b className="font-bold">{money(wallets().bank)}</b>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setView('dayclose')}
                            className="text-xs font-bold text-primary hover:underline text-left mt-1 cursor-pointer"
                          >
                            দিন শেষ ক্যাশ মেলান →
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              }

              // Simple Answer / Text Message
              return (
                <div key={idx} className="flex items-start gap-2 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#063527] to-[#14B8A6] text-white flex items-center justify-center shrink-0 shadow-xs mt-1">
                    <Mic className="w-4 h-4 stroke-[2]" />
                  </div>
                  <div className="rounded-2xl rounded-tl-xs p-3.5 bg-card border border-border text-xs sm:text-sm text-foreground shadow-xs leading-relaxed whitespace-pre-line">
                    {r.kind === 'ans' || r.kind === 'done' ? (
                      r.text
                    ) : r.kind === 'needItems' ? (
                      <div className="flex flex-col gap-2">
                        <span>
                          বাকিতে লিখতে পণ্যের নাম লাগবে। {r.name} কী কী নিলেন?
                          <br />
                          এভাবে বলুন: “{r.name} ২ কেজি চাল আর ১ লিটার তেল বাকিতে নিল”
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const pObj = r.partyId ? db.parties.find((p) => p.id === r.partyId) : null;
                            setView('sell', r.partyId || null);
                          }}
                          className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-semibold text-xs self-start mt-1 cursor-pointer"
                        >
                          বিক্রির পাতায় পণ্য বেছে নিন
                        </button>
                      </div>
                    ) : (
                      r.msg || 'এটা বুঝতে পারিনি। নাম, টাকা আর কী হলো এক লাইনে বলুন।'
                    )}

                    {r.go && (
                      <button
                        type="button"
                        onClick={() => setView(r.go!)}
                        className="text-xs font-bold text-primary hover:underline block mt-2 cursor-pointer"
                      >
                        বিস্তারিত দেখুন →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {aiTyping && (
              <div className="flex items-start gap-2 max-w-[85%]">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#063527] to-[#14B8A6] text-white flex items-center justify-center shrink-0 shadow-xs mt-1">
                  <Mic className="w-4 h-4 stroke-[2]" />
                </div>
                <div className="rounded-2xl rounded-tl-xs px-4 py-3 bg-card border border-border flex items-center gap-1.5 shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>
        )}
      </div>

      {/* Fixed Bottom Composer Bar */}
      <div className="fixed left-1/2 -translate-x-1/2 bottom-0 w-full max-w-[480px] bg-gradient-to-t from-background via-background/95 to-transparent px-4 pb-[calc(10px+env(safe-area-inset-bottom,0px))] pt-3 z-30 flex flex-col gap-2">
        {/* Quick Suggestion Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {quickPills.map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => aiAsk(pill)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-card border border-border hover:border-primary/50 text-xs font-medium text-foreground cursor-pointer shadow-xs active:scale-95 transition-all"
            >
              {pill}
            </button>
          ))}
        </div>

        {/* Input Pill Container */}
        <div className="flex items-center gap-2 bg-card border border-border rounded-full p-1 pl-4 shadow-xl focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary transition-all">
          <input
            ref={inputRef}
            type="text"
            value={aiDraft}
            onChange={(e) => setAiDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="লিখুন বা মাইকে বলুন…"
            className="flex-1 min-w-0 h-10 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm focus:outline-none"
          />

          {aiDraft.trim() ? (
            <button
              type="button"
              onClick={handleSend}
              className="w-10 h-10 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center shrink-0 cursor-pointer shadow-md transition-all active:scale-95"
              aria-label="পাঠান"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleMic}
              className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#063527] to-[#14B8A6] text-white flex items-center justify-center shrink-0 cursor-pointer shadow-md shadow-teal-700/25 transition-all active:scale-95"
              aria-label="মাইকে বলুন"
            >
              <Mic className="w-5 h-5 stroke-[2.2]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
