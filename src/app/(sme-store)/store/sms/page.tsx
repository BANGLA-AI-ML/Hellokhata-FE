// Hello Khata SME Store - SMS Configuration View
// হ্যালো খাতা এসএমএস ব্যালেন্স, অটো-মেসেজ ও টেমপ্লেট সেটিংস

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/context';
import { bn, smsParts, smsBadWords, SMS_KIND, SMS_DEF_TPL } from '@/components/sme/utils';
import { ArrowLeft, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StoreSmsPage() {
  const { db, setView, openSheet, toggleSmsAuto, toggleSmsOptout, saveSmsTemplates, showToast } = useSmeStore();
  const S = db.sms;

  const [templates, setTemplates] = useState<Record<string, string>>({
    reminder: S.tpl.reminder || SMS_DEF_TPL.reminder,
    due: S.tpl.due || SMS_DEF_TPL.due,
    payment: S.tpl.payment || SMS_DEF_TPL.payment,
    receipt: S.tpl.receipt || SMS_DEF_TPL.receipt,
  });
  const [error, setError] = useState('');

  const sentLogs = S.log.filter((e) => e.status !== 'cancelled');
  const thisMonthCount = sentLogs
    .filter((e) => new Date(e.at).getMonth() === new Date().getMonth())
    .reduce((acc, e) => acc + e.parts, 0);

  const optedOutParties = db.parties.filter((p) => S.optout.includes(p.id));

  const handleTemplateChange = (key: string, val: string) => {
    setTemplates((prev) => ({ ...prev, [key]: val }));
  };

  const handleSaveTemplates = () => {
    setError('');
    for (const k of Object.keys(SMS_DEF_TPL)) {
      const v = (templates[k] || '').trim();
      if (!v) {
        setError(`${SMS_KIND[k]}-এর লেখা খালি রাখা যাবে না।`);
        return;
      }
      const bad = smsBadWords(v);
      if (bad.length) {
        setError(`${SMS_KIND[k]}-এ কড়া কথা আছে (${bad.join(', ')})। ভদ্র ভাষায় লিখুন।`);
        return;
      }
    }
    saveSmsTemplates(templates);
  };

  const handleResetTemplates = () => {
    setTemplates({ ...SMS_DEF_TPL });
    saveSmsTemplates({ ...SMS_DEF_TPL });
    showToast('আগের লেখায় ফেরত গেল', null);
  };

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
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">SMS</h1>
        </div>

        <button
          type="button"
          onClick={() => setView('smslog')}
          className="px-3 py-1.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted text-xs font-bold cursor-pointer"
        >
          SMS লগ
        </button>
      </header>

      {/* Hero SMS Card */}
      <section className="bg-primary text-primary-foreground rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 shadow-md">
        <div className="flex flex-col">
          <span className="text-xs text-primary-foreground/80 font-medium">SMS ব্যালেন্স</span>
          <span className="text-3xl font-extrabold tracking-tight">{bn(S.balance)}টি</span>
          <span className="text-[11px] text-primary-foreground/75 mt-0.5">
            এই মাসে খরচ {bn(thisMonthCount)}টি · প্রেরক: “HelloKhata”
          </span>
        </div>

        <button
          type="button"
          onClick={() => openSheet('buySms')}
          className="w-full min-h-[44px] rounded-xl bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer transition-colors"
        >
          SMS প্যাক কিনুন
        </button>
      </section>

      {/* Auto SMS Toggles */}
      <div className="flex flex-col gap-2">
        <h2 className="text-xs sm:text-sm font-bold text-foreground">নিজে থেকে SMS পাঠানো</h2>
        <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
          {/* Due Toggle */}
          <div className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-bold text-foreground">বাকি দিলে কাস্টমারকে SMS</span>
              <span className="text-[11px] text-muted-foreground truncate">
                “আজ ৳৪৫০ বাকি যোগ হলো, মোট বাকি ৳২,৫০০”
              </span>
            </div>
            <button
              type="button"
              onClick={() => toggleSmsAuto('autoDue')}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0',
                S.autoDue
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {S.autoDue ? 'চালু' : 'বন্ধ'}
            </button>
          </div>

          {/* Payment Toggle */}
          <div className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-bold text-foreground">জমা পেলে কাস্টমারকে SMS</span>
              <span className="text-[11px] text-muted-foreground truncate">
                “৳১,০০০ জমা পেয়েছি, বাকি ৳১,৫০০”
              </span>
            </div>
            <button
              type="button"
              onClick={() => toggleSmsAuto('autoPay')}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0',
                S.autoPay
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {S.autoPay ? 'চালু' : 'বন্ধ'}
            </button>
          </div>
        </div>
      </div>

      {/* SMS Rules Card */}
      <div className="flex flex-col gap-2">
        <h2 className="text-xs sm:text-sm font-bold text-foreground">নিয়মাবলী</h2>
        <div className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-2 text-xs shadow-xs">
          <div className="flex justify-between items-center py-1 border-b border-border/60">
            <span className="font-medium text-foreground">রাত ৯টা থেকে সকাল ৯টা</span>
            <span className="text-muted-foreground">রিমাইন্ডার যাবে না, সকাল ৯টায় যাবে</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-border/60">
            <span className="font-medium text-foreground">একই কাস্টমার</span>
            <span className="text-muted-foreground">৩ দিনে একবার রিমাইন্ডার যাবে</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-border/60">
            <span className="font-medium text-foreground">কড়া বা হুমকির কথা</span>
            <span className="text-muted-foreground">মেসেজ আটকানো হবে</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="font-medium text-foreground">অপৌঁছানো SMS</span>
            <span className="text-muted-foreground">ব্যালেন্সে ফেরত পাবেন</span>
          </div>
        </div>
      </div>

      {/* SMS Template Customizers */}
      <div className="flex flex-col gap-2">
        <h2 className="text-xs sm:text-sm font-bold text-foreground">মেসেজের লেখা ও টেমপ্লেট</h2>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          বাংলায় ৭০ অক্ষর পর্যন্ত ১টি SMS। {'{shop}'} দোকানের নাম, {'{due}'} মোট বাকি, {'{amount}'} টাকার পরিমাণ।
        </p>

        <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3.5 shadow-xs">
          {(['reminder', 'due', 'payment', 'receipt'] as const).map((k) => {
            const raw = templates[k] || '';
            const previewText = raw
              .replace(/\{shop\}/g, db.settings.shop)
              .replace(/\{due\}/g, '৳১০,০০০')
              .replace(/\{amount\}/g, '৳১০,০০০');
            const pr = smsParts(previewText);

            return (
              <div key={k} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-foreground">{SMS_KIND[k]}</label>
                  <span
                    className={cn(
                      'text-[11px] font-mono',
                      pr.parts > 1 ? 'text-rose-600 font-bold' : 'text-muted-foreground'
                    )}
                  >
                    {bn(pr.n)}/{bn(pr.single)} অক্ষর · {bn(pr.parts)}টি SMS
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={templates[k] || ''}
                  onChange={(e) => handleTemplateChange(k, e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
                />
              </div>
            );
          })}

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetTemplates}
              className="py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold cursor-pointer"
            >
              আগের লেখায় ফেরত
            </button>
            <button
              type="button"
              onClick={handleSaveTemplates}
              className="py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold cursor-pointer shadow-xs"
            >
              লেখা সেভ করুন
            </button>
          </div>
        </div>
      </div>

      {/* Opted out customers */}
      {optedOutParties.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-xs sm:text-sm font-bold text-foreground">রিমাইন্ডার বন্ধ যাদের</h2>
          <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
            {optedOutParties.map((p) => (
              <div key={p.id} className="p-3 flex items-center justify-between text-xs">
                <span className="font-bold text-foreground">{p.name}</span>
                <button
                  type="button"
                  onClick={() => toggleSmsOptout(p.id)}
                  className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
                >
                  আবার চালু
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
