// Hello Khata SME Store - SMS Log View
// হ্যালো খাতা এসএমএস লগ ও রিট্রাই ভিউ

'use client';

import React from 'react';
import { useSmeStore } from '@/components/sme/context';
import { bn, money, fmtDate, SMS_KIND } from '@/components/sme/utils';
import { SmsDeliveryStatus } from '@/components/sme/types';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<SmsDeliveryStatus, { label: string; badgeClass: string }> = {
  scheduled: { label: 'অপেক্ষায়', badgeClass: 'bg-muted text-muted-foreground' },
  queued: { label: 'লাইনে আছে', badgeClass: 'bg-muted text-muted-foreground' },
  sent: { label: 'পাঠানো হয়েছে', badgeClass: 'bg-primary/10 text-primary' },
  delivered: { label: 'পৌঁছেছে', badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  failed: { label: 'যায়নি (টাকা ফেরত)', badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400' },
  cancelled: { label: 'বাতিল (টাকা ফেরত)', badgeClass: 'bg-muted text-muted-foreground' },
};

export default function StoreSmsLogPage() {
  const { db, setView, retrySms } = useSmeStore();

  const combinedItems: Array<
    | { type: 'sms'; data: (typeof db.sms.log)[0]; at: string }
    | { type: 'buy'; data: (typeof db.sms.buys)[0]; at: string }
  > = [
    ...db.sms.log.map((e) => ({ type: 'sms' as const, data: e, at: e.at })),
    ...db.sms.buys.map((b) => ({ type: 'buy' as const, data: b, at: b.at })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView('sms')}
            className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0"
            aria-label="পেছনে"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">SMS লগ</h1>
        </div>

        <span className="text-xs text-muted-foreground font-mono font-bold">
          ব্যালেন্স {bn(db.sms.balance)}টি
        </span>
      </header>

      {/* Logs List */}
      <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
        {combinedItems.length > 0 ? (
          combinedItems.map((item, idx) => {
            if (item.type === 'buy') {
              const b = item.data;
              return (
                <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-foreground">SMS প্যাক কেনা</span>
                    <span className="text-[11px] text-muted-foreground">
                      {fmtDate(b.at)} · {money(b.price)}
                    </span>
                  </div>
                  <b className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                    +{bn(b.qty)}টি
                  </b>
                </div>
              );
            }

            const e = item.data;
            const p = db.parties.find((x) => x.id === e.partyId);
            const tm = new Date(e.status === 'scheduled' && e.sendAt ? e.sendAt : e.at);
            const timeStr = `${fmtDate(tm)} ${bn(tm.getHours())}:${bn(String(tm.getMinutes()).padStart(2, '0'))}`;
            const conf = STATUS_CONFIG[e.status] || { label: e.status, badgeClass: '' };

            return (
              <div key={e.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="font-bold text-foreground">
                    {SMS_KIND[e.kind]} · {p?.name || e.to}
                  </span>
                  <span className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {e.text}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {timeStr} · {bn(e.parts)}টি SMS
                  </span>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full', conf.badgeClass)}>
                    {conf.label}
                  </span>
                  {e.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => retrySms(e.id)}
                      className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> আবার পাঠান
                    </button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground">এখনো কোনো SMS পাঠানো হয়নি।</div>
        )}
      </div>
    </div>
  );
}
