// Hello Khata SME Store - Fixit View
// হ্যালো খাতা হিসাব ঠিক করুন ভিউ

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/context';
import { money, qn, bn, num } from '@/components/sme/utils';
import { ArrowLeft, Check } from 'lucide-react';

export default function StoreFixitPage() {
  const { db, setView, gaps, updateProduct, updateParty, showToast } = useSmeStore();
  const gapList = gaps();

  const missingCosts = gapList.filter((x) => x.kind === 'cost');
  const stockDiscrepancies = gapList.filter((x) => x.kind === 'unk' || x.kind === 'neg');
  const missingPhones = gapList.filter((x) => x.kind === 'phone');

  // Input states
  const [costInputs, setCostInputs] = useState<Record<string, string>>({});
  const [stockInputs, setStockInputs] = useState<Record<string, string>>({});
  const [phoneInputs, setPhoneInputs] = useState<Record<string, string>>({});

  const handleSaveCost = (productId: string) => {
    const val = num(costInputs[productId]);
    if (!(val > 0)) return;
    updateProduct(productId, { cost: val });
    showToast('কেনা দাম সেভ হলো', null);
  };

  const handleSaveStock = (productId: string) => {
    const val = num(stockInputs[productId]);
    if (isNaN(val) || val < 0) return;
    updateProduct(productId, {}, val);
  };

  const handleSavePhone = (partyId: string) => {
    const ph = (phoneInputs[partyId] || '').trim();
    if (!/^01[3-9]\d{8}$/.test(ph)) {
      showToast('১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: ০১৭১১XXXXXX)', null);
      return;
    }
    const p = db.parties.find((x) => x.id === partyId);
    if (!p) return;
    updateParty(partyId, p.name, ph);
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
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">হিসাব ঠিক করুন</h1>
      </header>

      <p className="text-xs text-muted-foreground leading-relaxed">
        কাজ থামাইনি, পরে ঠিক করার জন্য এগুলো রেখে দিয়েছি। যখন সময় পান তখন গুনে বা ঠিক করে দিন।
      </p>

      {gapList.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-8 text-center text-xs text-muted-foreground">
          মাশাল্লাহ! সব হিসাব নিখুঁত ও ঠিক আছে।
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Missing Costs */}
          {missingCosts.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">
                কেনা দাম নেই <span className="text-muted-foreground font-normal">({bn(missingCosts.length)})</span>
              </h2>
              <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
                {missingCosts.map((x) => {
                  if (!x.p) return null;
                  return (
                    <div key={x.p.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className="font-bold text-foreground truncate">{x.p.name}</span>
                        <span className="text-[11px] text-muted-foreground">বিক্রি দাম {money(x.p.price)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="text"
                          value={costInputs[x.p.id] || ''}
                          onChange={(e) => setCostInputs({ ...costInputs, [x.p!.id]: e.target.value })}
                          placeholder="কেনা দাম"
                          className="w-20 h-9 px-2 text-center rounded-lg bg-background border border-border text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveCost(x.p!.id)}
                          className="h-9 px-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
                        >
                          সেভ
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unknown / Negative Stock */}
          {stockDiscrepancies.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">
                স্টক গুনে দেখুন <span className="text-muted-foreground font-normal">({bn(stockDiscrepancies.length)})</span>
              </h2>
              <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
                {stockDiscrepancies.map((x) => {
                  if (!x.p) return null;
                  return (
                    <div key={x.p.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className="font-bold text-foreground truncate">{x.p.name}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {x.kind === 'neg' ? `হিসাবে ${qn(x.qty || 0)} ${x.p.unit}, স্টকের চেয়ে বেশি বিক্রি` : 'কখনো গোনা হয়নি'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="text"
                          value={stockInputs[x.p.id] || ''}
                          onChange={(e) => setStockInputs({ ...stockInputs, [x.p!.id]: e.target.value })}
                          placeholder="এখন কত আছে"
                          className="w-20 h-9 px-2 text-center rounded-lg bg-background border border-border text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveStock(x.p!.id)}
                          className="h-9 px-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
                        >
                          সেভ
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Missing Customer Phones */}
          {missingPhones.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">
                ফোন নম্বর নেই <span className="text-muted-foreground font-normal">({bn(missingPhones.length)})</span>
              </h2>
              <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
                {missingPhones.map((x) => {
                  if (!x.c) return null;
                  return (
                    <div key={x.c.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className="font-bold text-foreground truncate">{x.c.name}</span>
                        <span className="text-[11px] text-rose-600 font-bold">বাকি {money(x.b || 0)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="tel"
                          value={phoneInputs[x.c.id] || ''}
                          onChange={(e) => setPhoneInputs({ ...phoneInputs, [x.c!.id]: e.target.value })}
                          placeholder="০১XXXXXXXXX"
                          className="w-28 h-9 px-2 rounded-lg bg-background border border-border text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleSavePhone(x.c!.id)}
                          className="h-9 px-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
                        >
                          সেভ
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
