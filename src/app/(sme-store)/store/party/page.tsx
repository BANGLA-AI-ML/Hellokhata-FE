// Hello Khata SME Store - Party Ledger Detail View
// হ্যালো খাতা নির্দিষ্ট কাস্টমার বা সাপ্লায়ারের খাতা খতিয়ান

'use client';

import React from 'react';
import { useSmeStore } from '@/components/sme/store';
import { money, bn, fmtDate } from '@/components/sme/utils';
import {
  ArrowLeft,
  Edit2,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  Bell,
  Phone,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StorePartyPage({ partyId }: { partyId?: string } = {}) {
  const { db, selectedPartyId, setSelectedPartyId, setView, openSheet, balance, lastPayDays, toggleSmsOptout, startBakiSell } = useSmeStore();

  const activeId = partyId || selectedPartyId;

  React.useEffect(() => {
    if (partyId && partyId !== selectedPartyId) {
      setSelectedPartyId(partyId);
    }
  }, [partyId, selectedPartyId, setSelectedPartyId]);

  const party = db.parties.find((p) => p.id === activeId);
  if (!party) {
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setView('khata')}
          className="self-start text-xs font-bold text-primary flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> খাতার তালিকায় ফিরে যান
        </button>
        <p className="text-xs text-muted-foreground p-8 text-center">কাউকে পাওয়া যায়নি।</p>
      </div>
    );
  }

  const isCustomer = party.type === 'customer';
  const currentBalance = balance(party.id);
  const lastPayment = lastPayDays(party.id);

  // Compute timeline transactions with running balance
  const partyTxns = db.txns
    .filter((t) => t.partyId === party.id)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const historyRows = partyTxns
    .reduce<{
      running: number;
      rows: Array<{
        t: (typeof partyTxns)[number];
        eff: number;
        label: string;
        sub: string;
        running: number;
      }>;
    }>(
      (acc, t) => {
        let eff = 0;
        let label = '';
        let sub = fmtDate(t.date);

        if (t.type === 'sale') {
          eff = (t.total || 0) - (t.paid || 0);
          label = eff > 0 ? 'বিক্রি (বাকিতে)' : 'বিক্রি (নগদ)';
          const itemsText = t.lines?.length
            ? t.lines
                .map((x) => db.products.find((p) => p.id === x.pid)?.name || '')
                .slice(0, 3)
                .join(', ')
            : 'দ্রুত বিক্রি';
          sub += ` · ${itemsText}`;
          if (t.paid) sub += ` · ${money(t.paid)} নগদ`;
        } else if (t.type === 'due') {
          eff = t.amount || 0;
          label = t.opening ? (isCustomer ? 'পুরনো বাকি' : 'পুরনো দেনা') : 'বাকি দিলাম';
          if (t.note) sub += ` · ${t.note}`;
        } else if (t.type === 'payin') {
          eff = -(t.amount || 0);
          label = 'জমা দিলেন';
          sub += ` · ${t.method || 'cash'}`;
        } else if (t.type === 'purchase') {
          eff = (t.total || 0) - (t.paid || 0);
          label = 'কেনাকাটা';
          sub += ` · মোট ${money(t.total || 0)}`;
          if (t.paid) sub += `, দিলাম ${money(t.paid)}`;
        } else if (t.type === 'payout') {
          eff = -(t.amount || 0);
          label = 'টাকা দিলাম';
          sub += ` · ${t.method || 'cash'}`;
        } else if (t.type === 'return') {
          eff = t.refund === 'due' ? -(t.total || 0) : 0;
          label = 'ফেরত দিলেন';
          if (t.refund === 'cash') sub += ` · ${money(t.total || 0)} নগদ ফেরত`;
          else sub += ' · বাকি থেকে কাটা';
        }

        const nextRunning = acc.running + eff;
        acc.rows.push({ t, eff, label, sub, running: nextRunning });
        return { running: nextRunning, rows: acc.rows };
      },
      { running: 0, rows: [] },
    )
    .rows.reverse();

  // SMS status
  const lastSms = db.sms.log
    .filter((e) => e.partyId === party.id)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())[0];
  const isOptedOut = db.sms.optout.includes(party.id);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setView('khata')}
            className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0"
            aria-label="পেছনে"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs sm:text-sm font-bold text-foreground truncate">
            {isCustomer ? 'কাস্টমারের খাতা' : 'সাপ্লায়ারের খাতা'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => openSheet('partyEdit', { id: party.id })}
          className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0"
          aria-label="নাম বা ফোন বদলান"
        >
          <Edit2 className="w-4 h-4 text-muted-foreground" />
        </button>
      </header>

      {/* Profile & Balance Card */}
      <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3.5 shadow-xs">
        {/* Profile Info */}
        <div className="flex items-center gap-3">
          <div className="w-13 h-13 rounded-full bg-primary/10 text-primary font-bold text-xl flex items-center justify-center shrink-0">
            {party.name.trim().charAt(0)}
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-base sm:text-lg font-bold text-foreground truncate">{party.name}</span>
            {party.phone ? (
              <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                <Phone className="w-3 h-3" /> {bn(party.phone)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openSheet('partyEdit', { id: party.id })}
                className="text-xs text-primary font-bold hover:underline self-start cursor-pointer"
              >
                + ফোন নম্বর যোগ করুন
              </button>
            )}

            {/* SMS Status Tag */}
            {isCustomer && party.phone && (
              <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                <span>{lastSms ? `শেষ SMS ${fmtDate(lastSms.at)}` : 'এখনো SMS যায়নি'}</span>
                <button
                  type="button"
                  onClick={() => toggleSmsOptout(party.id)}
                  className="text-primary font-bold hover:underline cursor-pointer"
                >
                  {isOptedOut ? 'রিমাইন্ডার চালু করুন' : 'রিমাইন্ডার বন্ধ রাখুন'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Big Balance Amount */}
        <div className="flex flex-col pt-1 border-t border-border/80">
          <span className="text-xs text-muted-foreground font-medium">
            {currentBalance < 0 ? 'অগ্রিম জমা' : isCustomer ? 'মোট বাকি' : 'মোট দেনা'}
          </span>
          <span
            className={cn(
              'text-3xl sm:text-4xl font-extrabold tracking-tight',
              currentBalance > 0
                ? 'text-rose-600 dark:text-rose-400'
                : currentBalance < 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-foreground'
            )}
          >
            {money(Math.abs(currentBalance))}
          </span>
          {partyTxns.length > 0 && (
            <span className="text-[11px] text-muted-foreground mt-0.5">
              {lastPayment.paid ? `শেষ জমা ${bn(lastPayment.days)} দিন আগে` : 'এখনো কোনো জমা নেই'}
            </span>
          )}
        </div>

        {/* Action Buttons */}
        {isCustomer ? (
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => startBakiSell(party.id, party.name)}
              className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shadow-xs"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" /> বাকি দিলাম
            </button>
            <button
              type="button"
              onClick={() => openSheet('payin', { id: party.id })}
              className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shadow-xs"
            >
              <ArrowUpRight className="w-3.5 h-3.5" /> টাকা পেলাম
            </button>
            <button
              type="button"
              disabled={currentBalance <= 0}
              onClick={() => openSheet('remind', { id: party.id })}
              className="py-2.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Bell className="w-3.5 h-3.5 text-primary" /> মনে করান
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setView('purchase')}
              className="py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Package className="w-4 h-4 text-primary" /> কেনাকাটা
            </button>
            <button
              type="button"
              onClick={() => openSheet('payout', { id: party.id })}
              className="py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shadow-xs"
            >
              <ArrowUpRight className="w-4 h-4" /> টাকা দিলাম
            </button>
          </div>
        )}
      </section>

      {/* Transaction History Section */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm sm:text-base font-bold text-foreground">লেনদেনের ইতিহাস</h2>
        <span className="text-xs text-muted-foreground">{bn(historyRows.length)}টি</span>
      </div>

      <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
        {historyRows.length > 0 ? (
          historyRows.map((r) => (
            <div key={r.t.id} className="p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="font-bold text-foreground truncate">{r.label}</span>
                <span className="text-[11px] text-muted-foreground truncate">{r.sub}</span>
              </div>
              <div className="flex flex-col items-end shrink-0">
                <b
                  className={cn(
                    'font-bold text-xs sm:text-sm',
                    r.eff > 0 ? 'text-rose-600 dark:text-rose-400' : r.eff < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                  )}
                >
                  {r.eff > 0 ? '+' : r.eff < 0 ? '−' : ''}
                  {money(Math.abs(r.eff))}
                </b>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {r.running < 0 ? `অগ্রিম ${money(-r.running)}` : `${isCustomer ? 'বাকি' : 'দেনা'} ${money(r.running)}`}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground">এখনো কোনো লেনদেন নেই।</div>
        )}
      </div>
    </div>
  );
}
