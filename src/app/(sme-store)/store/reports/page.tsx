// Hello Khata SME Store - Reports View
// হ্যালো খাতা পূর্ণাঙ্গ রিপোর্ট ভিউ (চার্ট, লাভ-ক্ষতি, টাকা কোথায় গেল, ডোনাট ও বাকি অ্যানালাইসিস)

'use client';

import React, { useState } from 'react';
import { useSmeStore } from '@/components/sme/store';
import {
  money,
  bn,
  startOfDay,
  sum,
  fmtDate,
  MONTHS,
  poss,
  obj,
} from '@/components/sme/utils';
import {
  ArrowLeft,
  Share2,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Package,
  Bell,
  Zap,
  Tag,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const WDAY = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

function hourWord(h: number) {
  const w =
    h < 6
      ? 'ভোর'
      : h < 12
      ? 'সকাল'
      : h < 15
      ? 'দুপুর'
      : h < 18
      ? 'বিকাল'
      : h < 20
      ? 'সন্ধ্যা'
      : 'রাত';
  const x = h % 12 || 12;
  return `${w} ${bn(x)}টা`;
}

function smoothCurve(pts: [number, number][], lo: number, hi: number): string {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const c = (v: number) => Math.max(lo, Math.min(hi, v));
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${c(
      p1[1] + (p2[1] - p0[1]) / 6
    ).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${c(
      p2[1] - (p3[1] - p1[1]) / 6
    ).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export default function StoreReportsPage() {
  const { db, setView, openSheet, balance, lastPayDays, showToast } = useSmeStore();
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [activeTooltip, setActiveTooltip] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

  const now = Date.now();
  const s0 = startOfDay(now);

  // Period ranges
  const range = (() => {
    if (period === 'today') {
      return {
        a: s0,
        b: now,
        pa: s0 - 864e5,
        pb: now - 864e5,
        cmp: 'গতকাল এই সময়ের',
        cap: `আজ, ${fmtDate(now)}`,
      };
    }
    if (period === 'week') {
      return {
        a: s0 - 6 * 864e5,
        b: now,
        pa: s0 - 13 * 864e5,
        pb: s0 - 6 * 864e5,
        cmp: 'আগের ৭ দিনের',
        cap: `${fmtDate(s0 - 6 * 864e5)} – ${fmtDate(now)}`,
      };
    }
    const x = new Date(s0);
    x.setDate(1);
    x.setHours(0, 0, 0, 0);
    const sMonth = x.getTime();
    const prevMonthDate = new Date(sMonth);
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    const pa = prevMonthDate.getTime();
    return {
      a: sMonth,
      b: now,
      pa,
      pb: Math.min(sMonth, pa + (now - sMonth)),
      cmp: 'গত মাসের এই সময়ের',
      cap: `${MONTHS[new Date(now).getMonth()]} মাস`,
    };
  })();

  const calcPeriod = (from: number, to: number) => {
    const T = db.txns.filter((t) => {
      const tm = new Date(t.date).getTime();
      return tm >= from && tm <= to;
    });

    const sales = T.filter((t) => t.type === 'sale');
    const rets = T.filter((t) => t.type === 'return');
    const S = sum(sales, (t) => t.total || 0);
    const retTotal = sum(rets, (t) => t.total || 0);
    const total = S - retTotal;

    const by: Record<string, number> = { cash: 0, bkash: 0, nagad: 0, bank: 0 };
    sales.forEach((t) => {
      if (t.paid) by[t.method || 'cash'] = (by[t.method || 'cash'] || 0) + t.paid;
    });

    const dueS = sum(sales, (t) => (t.total || 0) - (t.paid || 0));

    let gross = 0;
    let partial = false;
    const rev: Record<string, number> = {};
    const qty: Record<string, number> = {};

    sales.forEach((t) => {
      if (!t.lines?.length) partial = true;
      t.lines?.forEach((l) => {
        const p = db.products.find((x) => x.id === l.pid);
        rev[l.pid] = (rev[l.pid] || 0) + l.qty * (l.price || 0);
        qty[l.pid] = (qty[l.pid] || 0) + l.qty;
        if (p && p.cost != null) {
          gross += ((l.price || 0) - p.cost) * l.qty;
        } else {
          partial = true;
        }
      });
    });

    gross -= sum(sales, (t) => t.discount || 0);

    rets.forEach((t) => {
      t.lines?.forEach((l) => {
        const p = db.products.find((x) => x.id === l.pid);
        if (!t.restock) {
          gross -= (l.price || 0) * l.qty;
        } else if (p && p.cost != null) {
          gross -= ((l.price || 0) - p.cost) * l.qty;
        } else {
          partial = true;
        }
      });
    });

    const exps = T.filter((t) => t.type === 'expense');
    const exp = sum(exps, (t) => t.amount || 0);
    const expCat: Record<string, number> = {};
    exps.forEach((t) => {
      const c = t.category || 'অন্যান্য';
      expCat[c] = (expCat[c] || 0) + (t.amount || 0);
    });

    const drawOut = sum(
      T.filter((t) => t.type === 'draw' && t.dir !== 'in'),
      (t) => t.amount || 0
    );

    return {
      T,
      sales,
      rets,
      S,
      retTotal,
      total,
      by,
      dueS,
      gross,
      partial,
      exp,
      expCat,
      net: gross - exp,
      drawOut,
      rev,
      qty,
    };
  };

  const current = calcPeriod(range.a, range.b);
  const previous = calcPeriod(range.pa, range.pb);

  // Growth comparison
  const diffPercent =
    previous.total > 0
      ? Math.round(((current.total - previous.total) / previous.total) * 100)
      : null;

  // Chart buckets
  interface ChartBucket {
    k: number;
    lab: string;
    short?: string;
    v: number;
    prevV: number;
    future: boolean;
  }

  const chartBuckets: ChartBucket[] = [];
  const nowH = new Date().getHours();

  if (period === 'today') {
    for (let h = 8; h <= 22; h++) {
      const v = sum(
        current.sales.filter((t) => {
          const x = new Date(t.date).getHours();
          return x === h || (h === 8 && x < 8) || (h === 22 && x > 22);
        }),
        (t) => t.total || 0
      );
      const prevV = sum(
        previous.sales.filter((t) => {
          const x = new Date(t.date).getHours();
          return x === h || (h === 8 && x < 8) || (h === 22 && x > 22);
        }),
        (t) => t.total || 0
      );
      chartBuckets.push({
        k: h,
        lab: hourWord(h),
        v,
        prevV,
        future: h > Math.max(nowH, 8),
      });
    }
  } else {
    const days = period === 'week' ? 7 : new Date(new Date(range.a).getFullYear(), new Date(range.a).getMonth() + 1, 0).getDate();
    for (let i = 0; i < days; i++) {
      const a0 = range.a + i * 864e5;
      const d = new Date(a0);
      const v = sum(
        current.sales.filter((t) => {
          const tm = new Date(t.date).getTime();
          return tm >= a0 && tm < a0 + 864e5;
        }),
        (t) => t.total || 0
      );
      const prevA0 = range.pa + i * 864e5;
      const prevV = sum(
        previous.sales.filter((t) => {
          const tm = new Date(t.date).getTime();
          return tm >= prevA0 && tm < prevA0 + 864e5;
        }),
        (t) => t.total || 0
      );
      chartBuckets.push({
        k: i,
        lab: period === 'week' ? `${WDAY[d.getDay()]}, ${fmtDate(a0)}` : fmtDate(a0),
        short: period === 'week' ? WDAY[d.getDay()] : bn(d.getDate()),
        v,
        prevV,
        future: a0 > Date.now(),
      });
    }
  }

  // Peak computation
  let peakIndex = -1;
  chartBuckets.forEach((b, idx) => {
    if (!b.future && b.v > 0 && (peakIndex < 0 || b.v > chartBuckets[peakIndex].v)) {
      peakIndex = idx;
    }
  });

  const peakText =
    peakIndex >= 0
      ? period === 'today'
        ? `সবচেয়ে বেশি: ${hourWord(chartBuckets[peakIndex].k)}`
        : `সবচেয়ে বেশি: ${chartBuckets[peakIndex].lab}`
      : '';

  // SVG Chart Geometry
  const W = 320;
  const H = 90;
  const topPad = 8;
  const maxVal = Math.max(1, ...chartBuckets.map((b) => Math.max(b.v, b.prevV))) * 1.1;
  const liveCount = chartBuckets.filter((b) => !b.future).length;
  const X = (i: number) => (chartBuckets.length < 2 ? W / 2 : (i * W) / (chartBuckets.length - 1));
  const Y = (val: number) => topPad + (H - topPad) * (1 - val / maxVal);

  const pts: [number, number][] = chartBuckets
    .slice(0, liveCount)
    .map((b, i) => [X(i), Y(b.v)]);
  const prevPts: [number, number][] = chartBuckets.map((b, i) => [X(i), Y(b.prevV)]);

  const curveD = pts.length > 1 ? smoothCurve(pts, topPad, H) : '';
  const areaD =
    curveD && pts.length > 1
      ? `${curveD}L${pts[pts.length - 1][0].toFixed(1)},${H}L0,${H}Z`
      : '';
  const prevCurveD = prevPts.length > 1 ? smoothCurve(prevPts, topPad, H) : '';

  // AI Watch-outs calculation
  const watchouts: Array<{ icon: any; colorClass: string; text: string; action?: React.ReactNode }> = [];
  const topProductIds = Object.keys(current.qty).filter((k) => db.products.find((p) => p.id === k));
  if (topProductIds.length > 0) {
    const bestId = topProductIds.sort((a, b) => (current.rev[b] || 0) - (current.rev[a] || 0))[0];
    const bestP = db.products.find((p) => p.id === bestId);
    if (bestP) {
      watchouts.push({
        icon: Tag,
        colorClass: 'text-primary bg-primary/10',
        text: `“${bestP.name}” সবচেয়ে বেশি চলেছে: ${bn(current.qty[bestId])} ${bestP.unit}, ${money(current.rev[bestId])}।`,
      });
    }
  }

  const oldestDebtor = db.parties
    .filter((p) => p.type === 'customer' && balance(p.id) > 0)
    .map((c) => ({ c, b: balance(c.id), d: lastPayDays(c.id).days }))
    .sort((a, b) => b.d - a.d)[0];

  if (oldestDebtor && oldestDebtor.d >= 15) {
    watchouts.push({
      icon: Bell,
      colorClass: 'text-rose-600 bg-rose-500/10',
      text: `${poss(oldestDebtor.c.name)} ${money(oldestDebtor.b)} বাকি, ${bn(oldestDebtor.d)} দিন কোনো জমা আসেনি।`,
      action: (
        <button
          type="button"
          onClick={() => openSheet('remind', { id: oldestDebtor.c.id })}
          className="text-xs font-bold text-primary hover:underline cursor-pointer"
        >
          মনে করান →
        </button>
      ),
    });
  }

  // Expense categories sorting
  const sortedExpCats = Object.keys(current.expCat).sort(
    (a, b) => current.expCat[b] - current.expCat[a]
  );
  const maxExpCatVal = sortedExpCats.length ? current.expCat[sortedExpCats[0]] : 1;

  // Top products list
  const topList = Object.keys(current.rev)
    .map((id) => ({
      p: db.products.find((x) => x.id === id),
      v: current.rev[id] || 0,
      q: current.qty[id] || 0,
    }))
    .filter((x) => x.p)
    .sort((a, b) => b.v - a.v)
    .slice(0, 5);
  const maxTopRev = topList.length ? topList[0].v : 1;

  // Baki Aging calculation
  const aging = [
    { label: '১৫ দিনের কম', v: 0, n: 0 },
    { label: '১৫–৩০ দিন', v: 0, n: 0 },
    { label: '৩১–৬০ দিন', v: 0, n: 0 },
    { label: '৬০ দিনের বেশি', v: 0, n: 0 },
  ];
  db.parties.forEach((c) => {
    if (c.type !== 'customer') return;
    const b = balance(c.id);
    if (b <= 0) return;
    const d = lastPayDays(c.id).days;
    const idx = d < 15 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : 3;
    aging[idx].v += b;
    aging[idx].n++;
  });
  const totalAgingDue = sum(aging, (x) => x.v);

  // Donut chart calculations
  const paymentSources = [
    { id: 'cash', label: 'নগদ', val: current.by.cash || 0, color: 'text-primary' },
    { id: 'bkash', label: 'বিকাশ', val: current.by.bkash || 0, color: 'text-teal-500' },
    { id: 'nagad', label: 'Nagad/ব্যাংক', val: (current.by.nagad || 0) + (current.by.bank || 0), color: 'text-amber-500' },
    { id: 'baki', label: 'বাকিতে', val: current.dueS || 0, color: 'text-rose-500' },
  ];
  const totalPaySources = sum(paymentSources, (x) => x.val) || 1;

  const handleShareReport = () => {
    const text = `${db.settings.shop} · ${range.cap}\nবিক্রি: ${money(current.total)} (${bn(current.sales.length)}টি বিল)\nনগদ: ${money(current.by.cash)} · বিকাশ: ${money(current.by.bkash)} · বাকি: ${money(current.dueS)}\nখরচ: ${money(current.exp)}\nনিট লাভ: ${money(current.net)}${current.partial ? ' (আংশিক)' : ''}\n— হ্যালো খাতা`;
    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text).then(() => {
        showToast('রিপোর্ট কপি হয়েছে, যেকোনো মেসেঞ্জারে পেস্ট করুন');
      });
    }
  };

  return (
    <div className="flex flex-col gap-3.5 pb-24 text-foreground">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setView('more')}
            className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0"
            aria-label="পেছনে"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
          </button>
          <h1 className="text-xl sm:text-2xl font-extrabold truncate text-foreground">
            রিপোর্ট
          </h1>
        </div>

        <button
          type="button"
          onClick={handleShareReport}
          className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted cursor-pointer shrink-0 shadow-2xs"
          title="রিপোর্ট শেয়ার করুন"
          aria-label="রিপোর্ট শেয়ার করুন"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </header>

      {/* Period Selector Tabs */}
      <div className="grid grid-cols-3 bg-muted/60 p-1 rounded-2xl gap-1 border border-border/50">
        {(['today', 'week', 'month'] as const).map((pKey) => {
          const isActive = period === pKey;
          const label = pKey === 'today' ? 'আজ' : pKey === 'week' ? '৭ দিন' : 'এই মাস';
          return (
            <button
              key={pKey}
              type="button"
              onClick={() => {
                setPeriod(pKey);
                setActiveTooltip(null);
              }}
              className={cn(
                'min-h-[38px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center',
                isActive
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Hero Sales Card with Interactive Sparkline Chart */}
      <section className="bg-gradient-to-br from-[#063527] via-[#0E5B43] to-[#0A4734] text-white rounded-2xl p-4 shadow-xl shadow-primary/20 flex flex-col gap-2 relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-white/80 font-medium">
            মোট বিক্রি · {range.cap}
          </span>
          {diffPercent !== null && (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full',
                diffPercent >= 0
                  ? 'bg-emerald-500/25 text-emerald-100'
                  : 'bg-rose-500/25 text-rose-100'
              )}
            >
              {diffPercent >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {bn(Math.abs(diffPercent))}% {diffPercent >= 0 ? 'বেশি' : 'কম'}
            </span>
          )}
        </div>

        <div className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono">
          {money(current.total)}
        </div>

        <span className="text-xs text-white/75">
          {bn(current.sales.length)}টি বিল · গড়{' '}
          {money(current.sales.length ? current.total / current.sales.length : 0)}
          {current.retTotal > 0 ? ' · ফেরত বাদে' : ''}
        </span>

        {/* Interactive SVG Chart */}
        <div className="relative h-24 mt-2 select-none">
          {/* Tooltip Box */}
          {activeTooltip && (
            <div
              className="absolute -top-7 -translate-x-1/2 bg-white text-slate-900 font-bold text-[11px] px-2 py-1 rounded-md shadow-xl pointer-events-none z-10 whitespace-nowrap animate-in fade-in zoom-in-95 duration-150"
              style={{ left: `${activeTooltip.x}px` }}
            >
              {activeTooltip.text}
            </div>
          )}

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-full overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="smeChartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Guides */}
            <line
              x1="0"
              y1={Y(maxVal * 0.5)}
              x2={W}
              y2={Y(maxVal * 0.5)}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />

            {/* Previous Period Dashed Ghost Curve */}
            {prevCurveD && (
              <path
                d={prevCurveD}
                fill="none"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}

            {/* Current Curve Area & Stroke */}
            {areaD && <path d={areaD} fill="url(#smeChartGrad)" />}
            {curveD && (
              <path
                d={curveD}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Interactive Touch/Hover Column Hitboxes */}
          <div className="absolute inset-0 flex items-stretch">
            {chartBuckets.map((b, i) => {
              const tip = `${b.lab}: ${b.future ? 'এখনো সময় হয়নি' : money(b.v)}${
                previous.total > 0 ? ` · আগে ${money(b.prevV)}` : ''
              }`;
              return (
                <div
                  key={i}
                  onPointerEnter={(e) => {
                    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
                    if (rect) {
                      const curRect = e.currentTarget.getBoundingClientRect();
                      setActiveTooltip({
                        text: tip,
                        x: curRect.left + curRect.width / 2 - rect.left,
                        y: 0,
                      });
                    }
                  }}
                  onPointerLeave={() => setActiveTooltip(null)}
                  className="flex-1 cursor-crosshair hover:bg-white/10 transition-colors"
                />
              );
            })}
          </div>
        </div>

        {/* Axis Labels & Peak Note */}
        <div className="flex items-center justify-between text-[11px] text-white/70 pt-1 border-t border-white/15">
          <span>{period === 'today' ? 'সকাল ৮টা' : chartBuckets[0]?.short || ''}</span>
          <span className="font-semibold text-white/90 truncate px-2">
            {peakText}
          </span>
          <span>
            {period === 'today' ? 'রাত ১০টা' : chartBuckets[chartBuckets.length - 1]?.short || ''}
          </span>
        </div>

        {/* Collapsible Numbers Table */}
        <details className="mt-1 pt-1 text-xs text-white/80">
          <summary className="cursor-pointer font-bold hover:text-white flex items-center gap-1 select-none">
            <ChevronDown className="w-3.5 h-3.5" />
            সংখ্যায় দেখুন
          </summary>
          <div className="mt-2 max-h-36 overflow-y-auto divide-y divide-white/10 text-[11px] font-mono">
            {chartBuckets.map((b, i) => (
              <div key={i} className="py-1 flex justify-between">
                <span className="text-white/80">{b.lab}</span>
                <span className="font-bold text-white">{money(b.v)}</span>
              </div>
            ))}
          </div>
        </details>
      </section>

      {/* 2x2 KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Net Profit */}
        <div className="bg-card border border-border rounded-2xl p-3 flex flex-col gap-1 shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold">
            {current.net >= 0 ? 'নিট লাভ' : 'নিট লোকসান'}
          </span>
          <b
            className={cn(
              'text-lg sm:text-xl font-extrabold',
              current.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            )}
          >
            {money(Math.abs(current.net))}
          </b>
          <span className="text-[10px] text-muted-foreground">
            {current.partial ? 'আংশিক হিসাব' : 'খরচ বাদ দিয়ে'}
          </span>
        </div>

        {/* Gross Profit */}
        <div className="bg-card border border-border rounded-2xl p-3 flex flex-col gap-1 shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold">
            বিক্রিতে লাভ
          </span>
          <b className="text-lg sm:text-xl font-extrabold text-foreground">
            {money(current.gross)}
          </b>
          <span className="text-[10px] text-muted-foreground">
            মালের দাম বাদে
          </span>
        </div>

        {/* Expense */}
        <div className="bg-card border border-border rounded-2xl p-3 flex flex-col gap-1 shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold">খরচ</span>
          <b className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400">
            {money(current.exp)}
          </b>
          <span className="text-[10px] text-muted-foreground">
            {sortedExpCats.length ? `${bn(sortedExpCats.length)} রকম খাত` : 'কোনো খরচ নেই'}
          </span>
        </div>

        {/* Baki Sales */}
        <div className="bg-card border border-border rounded-2xl p-3 flex flex-col gap-1 shadow-xs">
          <span className="text-xs text-muted-foreground font-semibold">
            বাকিতে বিক্রি
          </span>
          <b className="text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400">
            {money(current.dueS)}
          </b>
          <span className="text-[10px] text-muted-foreground">এই সময়ে</span>
        </div>
      </div>

      {/* Where the Money Went (বিক্রির টাকা কোথায় গেল) */}
      {current.total > 0 && (
        <section className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-3 shadow-xs">
          <span className="text-xs sm:text-sm font-bold text-foreground">
            বিক্রির টাকা কোথায় গেল
          </span>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {current.net >= 0 ? (
              <>
                প্রতি ৳১০০ বিক্রিতে আপনার লাভ{' '}
                <b className="text-emerald-600 dark:text-emerald-400 font-bold">
                  {money((current.net / current.total) * 100)}
                </b>
                ।
              </>
            ) : (
              <>
                খরচ বিক্রির লাভের চেয়ে বেশি, তাই{' '}
                <b className="text-rose-600 dark:text-rose-400 font-bold">
                  {money(-current.net)} লোকসান
                </b>
                ।
              </>
            )}
          </p>

          {/* Segmented Progress Bar */}
          <div className="h-3.5 rounded-full overflow-hidden bg-muted flex gap-0.5">
            <span
              style={{ flex: Math.max(0, current.total - current.gross) }}
              className="bg-slate-400 dark:bg-slate-600"
              title="মালের কেনা দাম"
            />
            <span
              style={{ flex: current.exp }}
              className="bg-amber-500"
              title="দোকানের খরচ"
            />
            <span
              style={{ flex: Math.max(0, current.net) }}
              className="bg-emerald-600 dark:bg-emerald-500"
              title="লাভ"
            />
          </div>

          {/* Breakdown Legend */}
          <div className="divide-y divide-border/60 text-xs">
            <div className="py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-slate-400 dark:bg-slate-600 shrink-0" />
                <span>মালের কেনা দাম</span>
              </div>
              <div className="flex items-center gap-3">
                <b className="font-mono">{money(Math.max(0, current.total - current.gross))}</b>
                <span className="text-muted-foreground w-10 text-right">
                  {bn(Math.round((Math.max(0, current.total - current.gross) / current.total) * 100))}%
                </span>
              </div>
            </div>

            <div className="py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-amber-500 shrink-0" />
                <span>দোকানের খরচ</span>
              </div>
              <div className="flex items-center gap-3">
                <b className="font-mono">{money(current.exp)}</b>
                <span className="text-muted-foreground w-10 text-right">
                  {bn(Math.round((current.exp / current.total) * 100))}%
                </span>
              </div>
            </div>

            <div className="py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-emerald-600 dark:bg-emerald-500 shrink-0" />
                <span>নিট লাভ</span>
              </div>
              <div className="flex items-center gap-3">
                <b className="text-emerald-600 dark:text-emerald-400 font-mono">
                  {money(Math.max(0, current.net))}
                </b>
                <span className="text-muted-foreground w-10 text-right">
                  {bn(Math.round((Math.max(0, current.net) / current.total) * 100))}%
                </span>
              </div>
            </div>
          </div>

          {current.drawOut > 0 && (
            <div className="pt-1 text-xs text-muted-foreground flex justify-between border-t border-border/60">
              <span>মালিক নিজে নিলেন (লাভ থেকে কাটা হয়নি)</span>
              <b className="text-foreground">{money(current.drawOut)}</b>
            </div>
          )}
        </section>
      )}

      {/* Watch-outs (খেয়াল রাখুন) */}
      {watchouts.length > 0 && (
        <section className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-foreground">
              খেয়াল রাখুন
            </span>
            <span className="text-[11px] text-muted-foreground">
              হ্যালো খাতার পরামর্শ
            </span>
          </div>

          <div className="divide-y divide-border/60">
            {watchouts.map((w, i) => (
              <div key={i} className="py-2 flex items-start gap-2.5 text-xs">
                <div
                  className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                    w.colorClass
                  )}
                >
                  <w.icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-foreground leading-snug">{w.text}</p>
                  {w.action && <div className="mt-1">{w.action}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Payment Sources Donut Ring (টাকা কীভাবে এলো) */}
      <section className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-3 shadow-xs">
        <span className="text-xs sm:text-sm font-bold text-foreground">
          টাকা কীভাবে এলো
        </span>

        <div className="grid grid-cols-[100px_1fr] items-center gap-4">
          {/* SVG Donut Ring */}
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="currentColor"
                className="text-muted/40"
                strokeWidth="12"
              />
              {(() => {
                const r = 38;
                const circ = 2 * Math.PI * r;
                let offset = 0;
                return paymentSources
                  .filter((p) => p.val > 0)
                  .map((p, pIdx) => {
                    const strokeLen = (p.val / totalPaySources) * circ;
                    const strokeColor =
                      p.id === 'cash'
                        ? 'var(--color-primary)'
                        : p.id === 'bkash'
                        ? '#008B80'
                        : p.id === 'nagad'
                        ? '#D97706'
                        : '#E11D48';
                    const elem = (
                      <circle
                        key={pIdx}
                        cx="50"
                        cy="50"
                        r={r}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="12"
                        strokeDasharray={`${strokeLen.toFixed(1)} ${circ.toFixed(1)}`}
                        strokeDashoffset={(-offset).toFixed(1)}
                      />
                    );
                    offset += strokeLen;
                    return elem;
                  });
              })()}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight pointer-events-none">
              <span className="text-[9px] text-muted-foreground">হাতে এলো</span>
              <b className="text-xs font-bold text-foreground">
                {money(current.total - current.dueS)}
              </b>
            </div>
          </div>

          {/* Sources Breakdown Legend */}
          <div className="flex flex-col gap-1.5 text-xs">
            {paymentSources.map((s) => (
              <div key={s.id} className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0',
                      s.id === 'cash'
                        ? 'bg-primary'
                        : s.id === 'bkash'
                        ? 'bg-teal-500'
                        : s.id === 'nagad'
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    )}
                  />
                  {s.label}
                </span>
                <div className="flex items-center gap-2">
                  <b className="font-mono text-foreground">{money(s.val)}</b>
                  <span className="text-[11px] text-muted-foreground w-8 text-right">
                    {bn(Math.round((s.val / totalPaySources) * 100))}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top 5 Selling Products (সবচেয়ে বেশি বিক্রি) */}
      <section className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold text-foreground">
            সবচেয়ে বেশি বিক্রি
          </span>
          <span className="text-[11px] text-muted-foreground">
            {bn(topList.length)}টি পণ্য
          </span>
        </div>

        {topList.length > 0 ? (
          <div className="divide-y divide-border/60">
            {topList.map((x, i) => {
              const p = x.p!;
              const margin =
                p.cost != null && p.price
                  ? Math.round(((p.price - p.cost) / p.price) * 100)
                  : null;
              return (
                <div key={p.id} className="py-2 flex flex-col gap-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-muted flex items-center justify-center font-bold text-[11px] shrink-0 text-muted-foreground">
                        {bn(i + 1)}
                      </span>
                      <span className="font-semibold text-foreground truncate">
                        {p.name}
                      </span>
                    </div>
                    <b className="font-mono text-foreground">{money(x.v)}</b>
                  </div>

                  <div className="flex items-center gap-2 pl-7 text-[11px] text-muted-foreground">
                    <span>
                      {bn(x.q)} {p.unit}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.round((x.v / maxTopRev) * 100)}%` }}
                      />
                    </div>
                    {margin !== null ? (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        লাভ {bn(margin)}%
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">দাম নেই</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">এই সময়ে কোনো পণ্য বিক্রি হয়নি।</p>
        )}
      </section>

      {/* Baki Aging Analysis (পাওনা বাকি কতদিনের) */}
      <section className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold text-foreground">
            পাওনা বাকি কতদিনের
          </span>
          <button
            type="button"
            onClick={() => setView('khata')}
            className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            {money(totalAgingDue)} →
          </button>
        </div>

        {totalAgingDue > 0 ? (
          <>
            <div className="h-2.5 rounded-full overflow-hidden bg-muted flex gap-0.5">
              {aging.map((ag, i) => (
                <span
                  key={i}
                  style={{ flex: ag.v }}
                  className={cn(
                    i === 0
                      ? 'bg-emerald-500'
                      : i === 1
                      ? 'bg-amber-500'
                      : i === 2
                      ? 'bg-rose-500'
                      : 'bg-red-700'
                  )}
                  title={ag.label}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              {aging.map((ag, i) => (
                <div key={i} className="p-2 rounded-xl bg-muted/40 border border-border/60 flex flex-col gap-0.5">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full shrink-0',
                        i === 0
                          ? 'bg-emerald-500'
                          : i === 1
                          ? 'bg-amber-500'
                          : i === 2
                          ? 'bg-rose-500'
                          : 'bg-red-700'
                      )}
                    />
                    {ag.label}
                  </span>
                  <div className="flex items-baseline justify-between mt-0.5">
                    <b className="text-foreground font-mono">{money(ag.v)}</b>
                    <span className="text-[10px] text-muted-foreground">{bn(ag.n)} জন</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">কারো কাছে কোনো বাকি নেই।</p>
        )}
      </section>

      {/* Expense Categories Breakdown (খরচ কোথায়) */}
      {sortedExpCats.length > 0 && (
        <section className="bg-card border border-border rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-foreground">খরচ কোথায়</span>
            <b className="text-xs text-foreground font-mono">{money(current.exp)}</b>
          </div>

          <div className="divide-y divide-border/60 text-xs">
            {sortedExpCats.map((cat) => {
              const val = current.expCat[cat];
              return (
                <div key={cat} className="py-2 flex items-center gap-3">
                  <span className="w-20 text-muted-foreground truncate">{cat}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${Math.round((val / maxExpCatVal) * 100)}%` }}
                    />
                  </div>
                  <b className="font-mono text-foreground shrink-0">{money(val)}</b>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
