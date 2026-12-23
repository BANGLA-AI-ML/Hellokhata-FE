// Hello Khata SME Store - History View
// হ্যালো খাতা সব লেনদেনের ইতিহাস ও বাতিল ভিউ

'use client';

import React from 'react';
import { useSmeStore } from '@/components/sme/store';
import { money, bn, fmtDate, startOfDay, METHOD_LABELS } from '@/components/sme/utils';
import { SmeTransaction } from '@/components/sme/types';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreHistoryPage() {
  const { db, setView, openSheet } = useSmeStore();

  const sortedTxns = [...db.txns].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const getTxnDescription = (t: SmeTransaction) => {
    const p = t.partyId ? db.parties.find((x) => x.id === t.partyId) : null;
    const items = t.lines?.length
      ? t.lines
          .map((l) => db.products.find((prod) => prod.id === l.pid)?.name || '')
          .slice(0, 3)
          .join(', ')
      : '';

    switch (t.type) {
      case 'sale': {
        const hasDue = (t.total || 0) > (t.paid || 0);
        return {
          label: hasDue ? `বিক্রি (বাকি ${money((t.total || 0) - (t.paid || 0))})` : `বিক্রি · ${METHOD_LABELS[t.method || 'cash']}`,
          sub: p ? `${p.name} · ${items || 'দ্রুত বিক্রি'}` : items || 'দ্রুত বিক্রি',
          amt: t.total,
          cls: '',
        };
      }
      case 'return':
        return {
          label: `ফেরত${p ? ` · ${p.name}` : ''}`,
          sub: `${items}${t.restock ? ' · স্টকে ফেরত' : ' · নষ্ট'}`,
          amt: -(t.total || 0),
          cls: 'text-rose-600 dark:text-rose-400',
        };
      case 'due':
        return {
          label: `${t.opening ? 'পুরনো বাকি · ' : 'বাকি দিলাম · '}${p?.name || ''}`,
          sub: t.note || '',
          amt: t.amount,
          cls: 'text-rose-600 dark:text-rose-400',
        };
      case 'payin':
        return {
          label: `জমা পেলাম · ${p?.name || ''}`,
          sub: METHOD_LABELS[t.method || 'cash'],
          amt: t.amount,
          cls: 'text-emerald-600 dark:text-emerald-400',
        };
      case 'purchase':
        return {
          label: `কেনাকাটা${p ? ` · ${p.name}` : ''}`,
          sub: items,
          amt: -(t.total || 0),
          cls: '',
        };
      case 'payout':
        return {
          label: `সাপ্লায়ারকে দিলাম · ${p?.name || ''}`,
          sub: METHOD_LABELS[t.method || 'cash'],
          amt: -(t.amount || 0),
          cls: '',
        };
      case 'expense':
        return {
          label: `খরচ · ${t.category || ''}`,
          sub: t.note && t.note !== t.category ? t.note : '',
          amt: -(t.amount || 0),
          cls: 'text-rose-600 dark:text-rose-400',
        };
      case 'draw':
        return {
          label: t.dir === 'in' ? 'দোকানে টাকা দিলাম' : 'নিজে নিলাম',
          sub: METHOD_LABELS[t.method || 'cash'],
          amt: t.dir === 'in' ? t.amount : -(t.amount || 0),
          cls: '',
        };
      case 'dayclose':
      case 'close': {
        const diff = (t.counted || 0) - (t.expected || 0);
        return {
          label: 'দিন শেষ',
          sub: Math.round(diff) === 0 ? 'ক্যাশ মিলে গেছে' : `${money(Math.abs(diff))} ${diff < 0 ? 'কম' : 'বেশি'}`,
          amt: null,
          cls: '',
        };
      }
      case 'wset':
        return {
          label: `${METHOD_LABELS[t.method || 'cash']} ব্যালেন্স ঠিক করা`,
          sub: `${money(t.expected || 0)} → ${money(t.counted || 0)}`,
          amt: null,
          cls: '',
        };
      default:
        return { label: t.type, sub: '', amt: null, cls: '' };
    }
  };

  // Group by formatted date
  let lastDay = '';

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
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">সব লেনদেন</h1>
      </header>

      <p className="text-xs text-muted-foreground leading-relaxed">
        ভুল এন্ট্রি বাতিল করলে বাকি, স্টক আর ক্যাশ নিজে থেকে আগের মতো ঠিক হয়ে যাবে।
      </p>

      {sortedTxns.length > 0 ? (
        <div className="flex flex-col gap-3">
          {sortedTxns.map((t) => {
            const dateStr = fmtDate(t.date);
            const isNewDay = dateStr !== lastDay;
            if (isNewDay) lastDay = dateStr;

            const isToday = startOfDay(t.date) === startOfDay(Date.now());
            const d = getTxnDescription(t);
            const tm = new Date(t.date);
            const hh = tm.getHours();
            const mm = String(tm.getMinutes()).padStart(2, '0');
            const timeStr = `${bn((hh % 12 || 12) + ':' + mm)}${hh < 12 ? ' সকাল' : hh < 17 ? ' দুপুর' : hh < 20 ? ' সন্ধ্যা' : ' রাত'}`;

            return (
              <React.Fragment key={t.id}>
                {isNewDay && (
                  <h2 className="text-xs sm:text-sm font-bold text-foreground mt-2">
                    {isToday ? 'আজ' : dateStr}
                  </h2>
                )}
                <div className="bg-card border border-border rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs text-xs">
                  <div className="flex-1 min-w-0 flex flex-col">
                    <span className="font-bold text-foreground truncate">{d.label}</span>
                    <span className="text-[11px] text-muted-foreground truncate">
                      {timeStr} {d.sub ? `· ${d.sub}` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {d.amt !== null && (
                      <b className={cn('text-xs sm:text-sm font-mono', d.cls)}>
                        {money(d.amt)}
                      </b>
                    )}
                    <button
                      type="button"
                      onClick={() => openSheet('delTxn', { id: t.id })}
                      className="text-xs font-bold text-rose-600 hover:bg-rose-500/10 px-2 py-1 rounded cursor-pointer"
                    >
                      বাতিল
                    </button>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl p-8 text-center text-xs text-muted-foreground">
          এখনো কোনো লেনদেন রেকর্ড করা হয়নি।
        </div>
      )}
    </div>
  );
}
