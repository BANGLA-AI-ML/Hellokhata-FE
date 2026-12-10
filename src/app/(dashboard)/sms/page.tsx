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
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useGetSmsStats } from "@/hooks/api/useSMS";

interface MonthlySmsStat {
  month: string;
  quickSend: number;
  dueReminder: number;
  emiReminder: number;
  groupSend: number;
}

const MOCK_SMS_OVERVIEW = {
  availableBalance: 380,
  totalPurchases: 500,
  usedSms: 120,
  maskingStatus: "None" as "None" | "Pending" | "Approved",
  maskingSenderId: "",
};

const MOCK_STATS_BY_YEAR: Record<number, MonthlySmsStat[]> = {
  2026: [
    {
      month: "Jan",
      quickSend: 18,
      dueReminder: 12,
      emiReminder: 4,
      groupSend: 25,
    },
    {
      month: "Feb",
      quickSend: 24,
      dueReminder: 19,
      emiReminder: 6,
      groupSend: 30,
    },
    {
      month: "Mar",
      quickSend: 32,
      dueReminder: 22,
      emiReminder: 8,
      groupSend: 45,
    },
    {
      month: "Apr",
      quickSend: 28,
      dueReminder: 26,
      emiReminder: 10,
      groupSend: 38,
    },
    {
      month: "May",
      quickSend: 40,
      dueReminder: 31,
      emiReminder: 12,
      groupSend: 52,
    },
    {
      month: "Jun",
      quickSend: 35,
      dueReminder: 28,
      emiReminder: 9,
      groupSend: 48,
    },
    {
      month: "Jul",
      quickSend: 46,
      dueReminder: 34,
      emiReminder: 14,
      groupSend: 64,
    },
    {
      month: "Aug",
      quickSend: 42,
      dueReminder: 30,
      emiReminder: 11,
      groupSend: 58,
    },
    {
      month: "Sep",
      quickSend: 54,
      dueReminder: 39,
      emiReminder: 15,
      groupSend: 72,
    },
    {
      month: "Oct",
      quickSend: 62,
      dueReminder: 44,
      emiReminder: 18,
      groupSend: 85,
    },
    {
      month: "Nov",
      quickSend: 74,
      dueReminder: 52,
      emiReminder: 20,
      groupSend: 96,
    },
    {
      month: "Dec",
      quickSend: 38,
      dueReminder: 29,
      emiReminder: 12,
      groupSend: 55,
    },
  ],
  2025: [
    {
      month: "Jan",
      quickSend: 12,
      dueReminder: 9,
      emiReminder: 3,
      groupSend: 16,
    },
    {
      month: "Feb",
      quickSend: 17,
      dueReminder: 14,
      emiReminder: 4,
      groupSend: 20,
    },
    {
      month: "Mar",
      quickSend: 22,
      dueReminder: 16,
      emiReminder: 5,
      groupSend: 29,
    },
    {
      month: "Apr",
      quickSend: 20,
      dueReminder: 19,
      emiReminder: 6,
      groupSend: 25,
    },
    {
      month: "May",
      quickSend: 28,
      dueReminder: 23,
      emiReminder: 7,
      groupSend: 34,
    },
    {
      month: "Jun",
      quickSend: 25,
      dueReminder: 21,
      emiReminder: 5,
      groupSend: 31,
    },
    {
      month: "Jul",
      quickSend: 32,
      dueReminder: 25,
      emiReminder: 8,
      groupSend: 42,
    },
    {
      month: "Aug",
      quickSend: 29,
      dueReminder: 22,
      emiReminder: 7,
      groupSend: 38,
    },
    {
      month: "Sep",
      quickSend: 38,
      dueReminder: 29,
      emiReminder: 9,
      groupSend: 47,
    },
    {
      month: "Oct",
      quickSend: 43,
      dueReminder: 33,
      emiReminder: 11,
      groupSend: 55,
    },
    {
      month: "Nov",
      quickSend: 52,
      dueReminder: 39,
      emiReminder: 12,
      groupSend: 62,
    },
    {
      month: "Dec",
      quickSend: 27,
      dueReminder: 22,
      emiReminder: 7,
      groupSend: 36,
    },
  ],
  2024: [
    {
      month: "Jan",
      quickSend: 8,
      dueReminder: 6,
      emiReminder: 2,
      groupSend: 10,
    },
    {
      month: "Feb",
      quickSend: 11,
      dueReminder: 9,
      emiReminder: 2,
      groupSend: 12,
    },
    {
      month: "Mar",
      quickSend: 14,
      dueReminder: 11,
      emiReminder: 3,
      groupSend: 18,
    },
    {
      month: "Apr",
      quickSend: 13,
      dueReminder: 13,
      emiReminder: 4,
      groupSend: 15,
    },
    {
      month: "May",
      quickSend: 18,
      dueReminder: 15,
      emiReminder: 5,
      groupSend: 21,
    },
    {
      month: "Jun",
      quickSend: 16,
      dueReminder: 14,
      emiReminder: 4,
      groupSend: 19,
    },
    {
      month: "Jul",
      quickSend: 21,
      dueReminder: 17,
      emiReminder: 6,
      groupSend: 26,
    },
    {
      month: "Aug",
      quickSend: 19,
      dueReminder: 15,
      emiReminder: 4,
      groupSend: 23,
    },
    {
      month: "Sep",
      quickSend: 24,
      dueReminder: 19,
      emiReminder: 6,
      groupSend: 29,
    },
    {
      month: "Oct",
      quickSend: 28,
      dueReminder: 22,
      emiReminder: 7,
      groupSend: 34,
    },
    {
      month: "Nov",
      quickSend: 33,
      dueReminder: 26,
      emiReminder: 8,
      groupSend: 38,
    },
    {
      month: "Dec",
      quickSend: 17,
      dueReminder: 14,
      emiReminder: 5,
      groupSend: 22,
    },
  ],
};

type SeriesKey = "quickSend" | "dueReminder" | "emiReminder" | "groupSend";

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
    key: "emiReminder",
    label: "EMI Reminder",
    labelBn: "ইএমআই রিমাইন্ডার",
    dotClass: "border-amber-500 bg-amber-500/20",
    strokeColor: "var(--chart-3)",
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

  const [overview] = useState(MOCK_SMS_OVERVIEW);
  const [maskingStatus, setMaskingStatus] = useState(
    MOCK_SMS_OVERVIEW.maskingStatus,
  );
  const [maskingSenderId, setMaskingSenderId] = useState(
    MOCK_SMS_OVERVIEW.maskingSenderId,
  );
  const [selectedYear, setSelectedYear] = useState<number>(2026);

  const [maskingModalOpen, setMaskingModalOpen] = useState(false);
  const [maskingForm, setMaskingForm] = useState({
    senderId: "",
    companyRegNo: "",
  });

  const [visibleSeries, setVisibleSeries] = useState<
    Record<SeriesKey, boolean>
  >({
    quickSend: true,
    dueReminder: true,
    emiReminder: true,
    groupSend: true,
  });

  const { data: smsStats, isLoading: isLoadingStats } = useGetSmsStats();
  console.log(smsStats);
  const stats: MonthlySmsStat[] =
    MOCK_STATS_BY_YEAR[selectedYear] || MOCK_STATS_BY_YEAR[2026];

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Package Donut Chart Geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const remainingRatio =
    overview.totalPurchases > 0
      ? Math.min(
          Math.max(overview.availableBalance / overview.totalPurchases, 0),
          1,
        )
      : 0;
  const strokeDashoffset = circumference * (1 - remainingRatio);

  // Statistics Line Chart Geometry
  const yTicks = [120, 100, 80, 60, 40, 20, 0];
  const maxVal = Math.max(
    120,
    ...stats.flatMap((s) => [
      s.quickSend,
      s.dueReminder,
      s.emiReminder,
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

  const handleMaskingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = maskingForm.senderId.trim().replace(/[^a-zA-Z0-9 ]/g, "");
    if (cleaned.length < 3 || cleaned.length > 11) {
      toast.error(
        isBangla
          ? "সেন্ডার আইডি ৩ থেকে ১১ অক্ষরের মধ্যে হতে হবে"
          : "Sender ID must be between 3 and 11 alphanumeric characters.",
      );
      return;
    }

    const payload = {
      senderId: cleaned.toUpperCase(),
      companyRegNo: maskingForm.companyRegNo.trim(),
    };
    console.log("Masking Request Submitted:", payload);

    setMaskingSenderId(payload.senderId);
    setMaskingStatus("Pending");
    setMaskingModalOpen(false);
    toast.success(
      isBangla
        ? "মাস্কিং আবেদন সফলভাবে জমা হয়েছে"
        : `Masking request for "${payload.senderId}" submitted for review.`,
    );
  };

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
            <div className="flex items-center gap-3 border-b border-border dark:border-[#1f283c] pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400">
                <Box className="h-4 w-4" strokeWidth={2.2} />
              </div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isBangla ? "প্যাকেজ" : "Package"}
              </h2>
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
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-foreground">
                    {overview.totalPurchases.toLocaleString()}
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
                  {overview.availableBalance.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isBangla ? "অবশিষ্ট এসএমএস" : "Remaining SMS"}
                </p>
              </div>

              <div className="rounded-xl border border-border/70 dark:border-[#1f283c] bg-background/60 dark:bg-[#0d131f]/80 px-4 py-3">
                <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                  {overview.usedSms.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isBangla ? "মোট ব্যবহৃত এসএমএস" : "Total Used SMS"}
                </p>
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
