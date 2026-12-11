"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MessageSquareText,
  ShoppingBag,
  Send,
  TrendingUp,
  Box,
  ShieldCheck,
  Clock,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/common";
import { KPICard } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppTranslation, useDateFormat } from "@/hooks/useAppTranslation";
import { cn } from "@/lib/utils";
import { useGetSmsStats } from "@/hooks/api/useSMS";

interface MonthlySmsStat {
  month: string;
  quickSend: number;
  dueReminder: number;
  groupSend: number;
}

const EMPTY_MONTHLY_STATS: MonthlySmsStat[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
].map((month) => ({
  month,
  quickSend: 0,
  dueReminder: 0,
  groupSend: 0,
}));

type SeriesKey = "quickSend" | "dueReminder" | "groupSend";

const SERIES_CONFIG: {
  key: SeriesKey;
  label: string;
  labelBn: string;
  dotClass: string;
  strokeColor: string;
}[] = [
  {
    key: "quickSend",
    label: "Quick Send",
    labelBn: "কুইক সেন্ড",
    dotClass: "border-primary bg-primary/20",
    strokeColor: "var(--chart-1)",
  },
  {
    key: "dueReminder",
    label: "Due Reminder",
    labelBn: "বকেয়া রিমাইন্ডার",
    dotClass: "border-emerald-500 bg-emerald-500/20",
    strokeColor: "var(--chart-2)",
  },
  {
    key: "groupSend",
    label: "Group Send",
    labelBn: "গ্রুপ সেন্ড",
    dotClass: "border-rose-500 bg-rose-500/20",
    strokeColor: "var(--chart-4)",
  },
];

const AVAILABLE_YEARS = [2026, 2025, 2024];

export default function SmsOverviewPage() {
  const { isBangla } = useAppTranslation();
  const { formatDate } = useDateFormat();

  const [selectedYear, setSelectedYear] = useState<number>(2026);

  const [visibleSeries, setVisibleSeries] = useState<
    Record<SeriesKey, boolean>
  >({
    quickSend: true,
    dueReminder: true,
    groupSend: true,
  });

  const { data: smsStats } = useGetSmsStats();
  const remainingSms = Number(smsStats?.remainingSms ?? 0);
  const totalUsedSms = Number(smsStats?.totalUsedSms ?? 0);
  const totalPurchasedSms = Number(smsStats?.totalPurchasedSms ?? 0);
  const isActive = Boolean(smsStats?.active);
  const isExpired = Boolean(smsStats?.isExpired);
  const activePackageName = smsStats?.activePackageName || null;
  const senderId = smsStats?.senderId || null;
  const senderType = smsStats?.senderType || null;
  const packageExpiresAt = smsStats?.packageExpiresAt || null;

  const stats: MonthlySmsStat[] = EMPTY_MONTHLY_STATS;

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Package Donut Chart Geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const remainingRatio =
    totalPurchasedSms > 0
      ? Math.min(Math.max(remainingSms / totalPurchasedSms, 0), 1)
      : 0;
  const strokeDashoffset = circumference * (1 - remainingRatio);

  // Statistics Line Chart Geometry
  const yTicks = [120, 100, 80, 60, 40, 20, 0];
  const maxVal = Math.max(
    120,
    ...stats.flatMap((s) => [
      s.quickSend,
      s.dueReminder,
      s.groupSend,
    ]),
  );
  const chartWidth = 760;
  const chartHeight = 320;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 16;
  const padBottom = 34;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const getChartPoints = (key: SeriesKey) =>
    stats
      .map((point, idx) => {
        const x = padLeft + (idx / Math.max(stats.length - 1, 1)) * plotW;
        const y = padTop + plotH - (point[key] / maxVal) * plotH;
        return `${x},${y}`;
      })
      .join(" ");

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="SMS Overview"
        titleBn="এসএমএস ওভারভিউ"
        subtitle="View your SMS balance, sent, delivered, and unsuccessful SMS all in one location."
        subtitleBn="আপনার এসএমএস ব্যালেন্স, পাঠানো, ডেলিভারি এবং অসফল এসএমএস এক জায়গায় দেখুন।"
        /* actions={
          <div className="flex items-center gap-2.5">
            {maskingStatus === "Pending" ? (
              <button
                type="button"
                onClick={() => setMaskingModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-600 dark:text-amber-400 cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {isBangla
                    ? `মাস্কিং পেন্ডিং (${maskingSenderId})`
                    : `Masking Pending (${maskingSenderId})`}
                </span>
              </button>
            ) : maskingStatus === "Approved" ? (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{maskingSenderId}</span>
              </span>
            ) : (
              <Button
                onClick={() => setMaskingModalOpen(true)}
                className="shrink-0 h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center gap-2 text-xs sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {isBangla ? "মাস্কিংয়ের জন্য আবেদন" : "Apply for Masking"}
                </span>
              </Button>
            )}
          </div>
        } */
      />

      {/* 3 ERP KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Available Balance"
          titleBn="বর্তমান ব্যালেন্স"
          value={smsStats?.remainingSms || 0}
          suffix="SMS"
          subtext="Ready to dispatch"
          subtextBn="পাঠানোর জন্য প্রস্তুত"
          icon={<MessageSquareText className="h-5 w-5" />}
          iconColor="indigo"
          isBangla={isBangla}
        />
        <KPICard
          title="Total Purchases"
          titleBn="মোট ক্রয়কৃত এসএমএস"
          value={smsStats?.totalPurchasedSms || 0}
          suffix="SMS"
          subtext="Lifetime SMS credits"
          subtextBn="সর্বমোট ক্রয়কৃত ক্রেডিট"
          icon={<ShoppingBag className="h-5 w-5" />}
          iconColor="emerald"
          isBangla={isBangla}
        />
        <KPICard
          title="Used SMS"
          titleBn="ব্যবহৃত এসএমএস"
          value={smsStats?.totalUsedSms || 0}
          suffix="SMS"
          subtext="Total sent messages"
          subtextBn="মোট পাঠানো মেসেজ"
          icon={<Send className="h-5 w-5" />}
          iconColor="warning"
          isBangla={isBangla}
        />
      </div>

      {/* Bottom Grid: Statistics (Left) + Package (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Statistics Card */}
        <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] p-5 sm:p-6 shadow-sm dark:shadow-xl lg:col-span-8">
          <div className="flex items-center justify-between border-b border-border dark:border-[#1f283c] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400">
                <TrendingUp className="h-4 w-4" strokeWidth={2.2} />
              </div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isBangla ? "পরিসংখ্যান" : "Statistics"}
              </h2>
            </div>

            <Select
              value={String(selectedYear)}
              onValueChange={(val) => setSelectedYear(Number(val))}
            >
              <SelectTrigger className="w-[110px] h-9 rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm font-medium cursor-pointer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_YEARS.map((year) => (
                  <SelectItem key={year} value={String(year)}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-5 mb-4 flex flex-wrap items-center justify-end gap-4 text-xs text-muted-foreground">
            {SERIES_CONFIG.map((item) => {
              const active = visibleSeries[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleSeries(item.key)}
                  className={cn(
                    "flex items-center gap-2 transition cursor-pointer",
                    active
                      ? "opacity-100 text-foreground font-medium"
                      : "opacity-40",
                  )}
                >
                  <span
                    className={cn(
                      "h-3.5 w-3.5 rounded-[4px] border-2",
                      item.dotClass,
                    )}
                  />
                  <span>{isBangla ? item.labelBn : item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-[320px] w-full min-w-[540px]"
            >
              {yTicks.map((tick) => {
                const y = padTop + plotH - (tick / maxVal) * plotH;
                return (
                  <g key={tick}>
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-muted-foreground text-[11px]"
                    >
                      {tick}
                    </text>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      className="stroke-border/60 dark:stroke-[#1f283c]"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              <line
                x1={padLeft}
                y1={padTop}
                x2={padLeft}
                y2={padTop + plotH}
                className="stroke-border dark:stroke-[#1f283c]"
                strokeWidth="1"
              />

              {stats.map((point, idx) => {
                const x =
                  padLeft + (idx / Math.max(stats.length - 1, 1)) * plotW;
                return (
                  <text
                    key={point.month}
                    x={x}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {point.month}
                  </text>
                );
              })}

              {SERIES_CONFIG.map((series) => {
                if (!visibleSeries[series.key]) return null;
                return (
                  <g key={series.key}>
                    <polyline
                      fill="none"
                      stroke={series.strokeColor}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={getChartPoints(series.key)}
                    />
                    {stats.map((point, idx) => {
                      const x =
                        padLeft + (idx / Math.max(stats.length - 1, 1)) * plotW;
                      const y =
                        padTop + plotH - (point[series.key] / maxVal) * plotH;
                      return (
                        <circle
                          key={`${series.key}-${point.month}`}
                          cx={x}
                          cy={y}
                          r="3"
                          fill={series.strokeColor}
                          className="opacity-90"
                        >
                          <title>{`${series.label} (${point.month}): ${point[series.key]}`}</title>
                        </circle>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Package Donut Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] p-5 sm:p-6 shadow-sm dark:shadow-xl lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-border dark:border-[#1f283c] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400">
                  <Box className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <h2 className="text-base font-bold text-foreground tracking-tight">
                  {isBangla ? "প্যাকেজ" : "Package"}
                </h2>
              </div>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                  isActive && !isExpired
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : isExpired
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      : "border-border bg-muted/60 text-muted-foreground",
                )}
              >
                {isActive && !isExpired
                  ? isBangla
                    ? "সক্রিয়"
                    : "Active"
                  : isExpired
                    ? isBangla
                      ? "মেয়াদোত্তীর্ণ"
                      : "Expired"
                    : isBangla
                      ? "নিষ্ক্রিয়"
                      : "Inactive"}
              </span>
            </div>

            <div className="my-7 flex items-center justify-center">
              <div className="relative flex h-48 w-48 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180">
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="transparent"
                    className="stroke-muted dark:stroke-[#1e2738]"
                    strokeWidth="22"
                  />
                  {remainingRatio > 0 && (
                    <circle
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="transparent"
                      className="stroke-primary dark:stroke-emerald-500 transition-all duration-500"
                      strokeWidth="22"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-foreground">
                    {totalPurchasedSms.toLocaleString()}
                  </span>
                  <span className="mt-1 text-xs text-muted-foreground">
                    {isBangla ? "মোট ক্রয়" : "Total Purchases"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/70 dark:border-[#1f283c] bg-background/60 dark:bg-[#0d131f]/80 px-4 py-3">
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  {remainingSms.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isBangla ? "অবশিষ্ট এসএমএস" : "Remaining SMS"}
                </p>
              </div>

              <div className="rounded-xl border border-border/70 dark:border-[#1f283c] bg-background/60 dark:bg-[#0d131f]/80 px-4 py-3">
                <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                  {totalUsedSms.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isBangla ? "মোট ব্যবহৃত এসএমএস" : "Total Used SMS"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border/70 dark:border-[#1f283c] bg-background/60 dark:bg-[#0d131f]/80 px-4 py-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {isBangla ? "সক্রিয় প্যাকেজ" : "Active Package"}
                </span>
                <span className="font-semibold text-foreground truncate">
                  {activePackageName || (isBangla ? "নেই" : "None")}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {isBangla ? "সেন্ডার আইডি" : "Sender ID"}
                </span>
                <span className="font-semibold text-foreground font-mono truncate">
                  {senderId
                    ? `${senderId}${senderType ? ` (${senderType})` : ""}`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {isBangla ? "মেয়াদ শেষ" : "Expires At"}
                </span>
                <span className="font-semibold text-foreground">
                  {packageExpiresAt ? formatDate(packageExpiresAt) : "—"}
                </span>
              </div>
            </div>

            <div className="flex justify-center pt-1">
              <Button
                asChild
                variant="outline"
                className="w-full h-10 rounded-xl font-semibold border-primary/50 text-primary dark:text-emerald-400 hover:bg-primary/10 hover:border-primary transition-all cursor-pointer"
              >
                <Link href="/sms/sms-packages">
                  {isBangla ? "টপ আপ করুন" : "Top Up Now"}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Apply for Masking Modal */}
      {/* <Dialog open={maskingModalOpen} onOpenChange={setMaskingModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[480px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla
                ? "মাস্কিং সেন্ডার আইডি আবেদন"
                : "Apply for Masking Sender ID"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "আপনার প্রতিষ্ঠানের নামে (সর্বোচ্চ ১১ অক্ষর) এসএমএস পাঠাতে বিটিআরসি অনুমোদনের জন্য আবেদন করুন।"
                : "Register your brand name (up to 11 alphanumeric characters) for BTRC-approved masking SMS."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleMaskingSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="sender-id">
                {isBangla
                  ? "সেন্ডার আইডি (Brand Name)"
                  : "Sender ID (Max 11 Characters)"}
              </Label>
              <Input
                id="sender-id"
                maxLength={11}
                value={maskingForm.senderId}
                onChange={(e) =>
                  setMaskingForm((prev) => ({
                    ...prev,
                    senderId: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="e.g. HELLOKHATA"
                className="h-10 rounded-xl bg-background/80 border-border/60 uppercase tracking-wider font-semibold"
              />
              <p className="text-[11px] text-muted-foreground">
                {maskingForm.senderId.length}/11 characters
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="trade-license">
                {isBangla
                  ? "ট্রেড লাইসেন্স নম্বর (ঐচ্ছিক)"
                  : "Trade License / BIN Number"}
              </Label>
              <Input
                id="trade-license"
                value={maskingForm.companyRegNo}
                onChange={(e) =>
                  setMaskingForm((prev) => ({
                    ...prev,
                    companyRegNo: e.target.value,
                  }))
                }
                placeholder="e.g. TRAD/DSCC/012345/2026"
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl cursor-pointer"
                onClick={() => setMaskingModalOpen(false)}
              >
                {isBangla ? "বাতিল" : "Cancel"}
              </Button>
              <Button type="submit" className="rounded-xl cursor-pointer">
                {isBangla ? "আবেদন জমা দিন" : "Submit Request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog> */}
    </div>
  );
}
