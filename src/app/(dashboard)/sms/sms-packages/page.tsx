"use client";

import React, { useMemo, useState } from "react";
import {
  Box,
  History,
  MessageSquare,
  ShieldAlert,
  CreditCard,
} from "lucide-react";
import { PageHeader } from "@/components/common";
import { EmptyState } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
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

interface SmsPackageTier {
  id: string;
  name: string;
  smsCount: number;
  price: number;
  category: "standard" | "masking";
  validityDays: number;
}

interface SmsPaymentRecord {
  id: string;
  dateTime: string;
  packageName: string;
  smsCount: number;
  amount: number;
  paymentMethod: string;
  status: "Paid" | "Pending" | "Failed";
}

const INITIAL_SMS_BALANCE = 380;
const PAYMENT_METHODS = ["bKash", "Nagad", "Rocket", "Visa / Mastercard"];

const STANDARD_PACKAGES: SmsPackageTier[] = [
  { id: "std-nano", name: "Nano", smsCount: 25, price: 15, category: "standard", validityDays: 30 },
  { id: "std-micro", name: "Micro", smsCount: 50, price: 29, category: "standard", validityDays: 30 },
  { id: "std-starter", name: "Starter", smsCount: 100, price: 55, category: "standard", validityDays: 60 },
  { id: "std-mini", name: "Mini", smsCount: 200, price: 105, category: "standard", validityDays: 90 },
  { id: "std-basic", name: "Basic", smsCount: 500, price: 245, category: "standard", validityDays: 180 },
  { id: "std-growth", name: "Growth", smsCount: 1000, price: 460, category: "standard", validityDays: 180 },
  { id: "std-business", name: "Business", smsCount: 2000, price: 880, category: "standard", validityDays: 365 },
  { id: "std-premium-plus", name: "Premium Plus", smsCount: 3500, price: 1330, category: "standard", validityDays: 365 },
  { id: "std-corporate", name: "Corporate", smsCount: 4000, price: 1480, category: "standard", validityDays: 365 },
  { id: "std-corporate-plus", name: "Corporate Plus", smsCount: 4500, price: 1620, category: "standard", validityDays: 365 },
  { id: "std-enterprise", name: "Enterprise", smsCount: 5000, price: 1750, category: "standard", validityDays: 365 },
];

const MASKING_PACKAGES: SmsPackageTier[] = [
  { id: "msk-starter", name: "Masking Starter", smsCount: 500, price: 375, category: "masking", validityDays: 90 },
  { id: "msk-growth", name: "Masking Growth", smsCount: 1000, price: 720, category: "masking", validityDays: 180 },
  { id: "msk-business", name: "Masking Business", smsCount: 2500, price: 1700, category: "masking", validityDays: 365 },
  { id: "msk-corporate", name: "Masking Corporate", smsCount: 5000, price: 3250, category: "masking", validityDays: 365 },
  { id: "msk-enterprise", name: "Masking Enterprise", smsCount: 10000, price: 6200, category: "masking", validityDays: 365 },
];

const MOCK_PAYMENT_HISTORY: SmsPaymentRecord[] = [
  {
    id: "pay-1",
    dateTime: "10, November 2026 02:30 PM",
    packageName: "Basic",
    smsCount: 500,
    amount: 245,
    paymentMethod: "bKash",
    status: "Paid",
  },
];

export default function SmsPackagesPage() {
  const { isBangla } = useAppTranslation();

  const [availableBalance, setAvailableBalance] =
    useState<number>(INITIAL_SMS_BALANCE);
  const [paymentHistory, setPaymentHistory] = useState<SmsPaymentRecord[]>(
    MOCK_PAYMENT_HISTORY,
  );

  const [activeTab, setActiveTab] = useState<"standard" | "masking">(
    "standard",
  );
  const [selectedPkg, setSelectedPkg] = useState<SmsPackageTier | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("bKash");

  const page = 1;
  const pageSize = 10;

  const displayedPackages =
    activeTab === "standard" ? STANDARD_PACKAGES : MASKING_PACKAGES;

  const paginatedHistory = useMemo(() => {
    const start = (page - 1) * pageSize;
    return paymentHistory.slice(start, start + pageSize);
  }, [paymentHistory, page, pageSize]);

  const handleConfirmPurchase = () => {
    if (!selectedPkg) return;
    const payload = {
      packageId: selectedPkg.id,
      packageName: selectedPkg.name,
      smsCount: selectedPkg.smsCount,
      amount: selectedPkg.price,
      paymentMethod,
    };
    console.log("SMS Package Purchase Submitted:", payload);

    setAvailableBalance((prev) => prev + selectedPkg.smsCount);
    setPaymentHistory((prev) => [
      {
        id: `pay-${Date.now()}`,
        dateTime: new Date().toLocaleString(),
        packageName: selectedPkg.name,
        smsCount: selectedPkg.smsCount,
        amount: selectedPkg.price,
        paymentMethod,
        status: "Paid",
      },
      ...prev,
    ]);

    toast.success(
      isBangla
        ? `${selectedPkg.name} (${selectedPkg.smsCount} SMS) সফলভাবে ক্রয় করা হয়েছে!`
        : `Purchased ${selectedPkg.name} (${selectedPkg.smsCount} SMS) via ${paymentMethod}!`,
    );
    setSelectedPkg(null);
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="SMS Packages"
        titleBn="এসএমএস প্যাকেজ"
        subtitle="Top up your SMS balance and track payment history"
        subtitleBn="এসএমএস ব্যালেন্স রিফিল করুন এবং পেমেন্ট ইতিহাস দেখুন"
      />

      {/* Segmented Tab Switcher Card (inline-flex w-fit — zero max-w-md!) */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 via-card/75 to-card/60 backdrop-blur-md p-3 shadow-sm">
        <div className="inline-flex flex-wrap sm:flex-nowrap w-full sm:w-fit gap-1 rounded-xl bg-muted/60 dark:bg-[#0d131f] p-1 border border-border/40">
          <button
            type="button"
            onClick={() => setActiveTab("standard")}
            className={cn(
              "flex-1 sm:flex-initial rounded-lg py-2 px-4 text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer",
              activeTab === "standard"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {isBangla
              ? "প্ল্যাটফর্ম স্ট্যান্ডার্ড এসএমএস"
              : "Platform Standard SMS"}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("masking")}
            className={cn(
              "flex-1 sm:flex-initial rounded-lg py-2 px-4 text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer",
              activeTab === "masking"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {isBangla ? "মাস্কিং এসএমএস" : "Masking SMS"}
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout: Packages (Left) + Payment History (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Card: Packages */}
        <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] p-5 sm:p-6 shadow-sm dark:shadow-xl lg:col-span-6">
          <div className="flex items-center gap-3 border-b border-border dark:border-[#1f283c] pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400">
              <Box className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <h2 className="text-base font-bold text-foreground tracking-tight">
              {isBangla ? "প্যাকেজসমূহ" : "Packages"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-5 border-b border-border dark:border-[#1f283c]">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-foreground">
                {isBangla ? "বর্তমান ব্যালেন্স" : "Current Balance"}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                {isBangla
                  ? "আপনার বর্তমান এসএমএস ব্যালেন্সের বিস্তারিত তথ্য।"
                  : "Details about your current SMS balance information."}
              </p>
            </div>

            <div className="rounded-xl border border-primary/25 bg-primary/10 px-5 py-3 text-center shrink-0">
              <span className="text-lg font-extrabold text-primary dark:text-emerald-400">
                {availableBalance.toLocaleString()}
              </span>
              <span className="ml-1 text-xs font-semibold text-muted-foreground">
                /SMS
              </span>
            </div>
          </div>

          {activeTab === "masking" && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                {isBangla
                  ? "মাস্কিং এসএমএস পাঠানোর জন্য অনুমোদিত সেন্ডার আইডি প্রয়োজন। আপনি এখনই প্যাকেজ কিনে রাখতে পারেন।"
                  : "Masking SMS requires an approved BTRC Sender ID. You can purchase packages now and use them once approved."}
              </span>
            </div>
          )}

          <div className="flex items-center gap-3 pt-5 pb-4 border-b border-border dark:border-[#1f283c]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary dark:text-emerald-400">
              <Box className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              {isBangla ? "এসএমএস কিনুন" : "Buy SMS"}
            </h3>
          </div>

          <div className="mt-4 max-h-[480px] overflow-y-auto pr-1.5 space-y-3">
            {displayedPackages.map((pkg) => (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPkg(pkg)}
                className="group flex w-full items-center justify-between rounded-xl border border-border/70 dark:border-[#1e2738] bg-background/60 dark:bg-[#0d131f]/80 px-5 py-4 text-left transition-all hover:border-primary/50 hover:bg-muted/40 dark:hover:bg-[#1a2130]/80 hover:shadow-xs cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400 transition-transform group-hover:scale-105">
                    <MessageSquare className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm sm:text-base font-bold text-foreground dark:text-slate-100">
                      {pkg.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {pkg.smsCount.toLocaleString()} SMS · {pkg.validityDays}{" "}
                      {isBangla ? "দিন" : "days"}
                    </p>
                  </div>
                </div>

                <span className="text-lg sm:text-xl font-extrabold text-primary dark:text-emerald-400">
                  ৳{pkg.price.toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Card: Payment History */}
        <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden lg:col-span-6">
          <div className="px-5 sm:px-6 py-5 border-b border-border dark:border-[#1f283c] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400">
                <History className="h-4 w-4" strokeWidth={2.2} />
              </div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isBangla ? "পেমেন্ট ইতিহাস" : "Payment History"}
              </h2>
            </div>
            <span className="text-xs text-muted-foreground font-medium bg-muted/60 px-2.5 py-0.5 rounded-full border border-border/40">
              {paymentHistory.length} {isBangla ? "টি লেনদেন" : "entries"}
            </span>
          </div>

          {paginatedHistory.length === 0 ? (
            <div className="w-full py-10">
              <EmptyState
                icon={<CreditCard className="h-8 w-8" />}
                title={isBangla ? "কোনো তথ্য পাওয়া যায়নি!" : "No data found!"}
                description={
                  isBangla
                    ? "প্যাকেজ ক্রয় করলে পেমেন্ট ইতিহাস এখানে দেখা যাবে"
                    : "Your SMS package purchases will appear here"
                }
                isBangla={isBangla}
              />
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold uppercase tracking-wider">
                    <th className="px-5 py-3.5 whitespace-nowrap">
                      {isBangla ? "তারিখ ও সময়" : "Date & Time"}
                    </th>
                    <th className="px-4 py-3.5 whitespace-nowrap">
                      {isBangla ? "প্যাকেজ" : "Package"}
                    </th>
                    <th className="px-4 py-3.5 whitespace-nowrap">SMS</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">
                      {isBangla ? "পরিমাণ" : "Amount"}
                    </th>
                    <th className="px-5 py-3.5 whitespace-nowrap">
                      {isBangla ? "স্ট্যাটাস" : "Payment Status"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]">
                  {paginatedHistory.map((record) => (
                    <tr
                      key={record.id}
                      className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                    >
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] text-xs whitespace-nowrap">
                        {record.dateTime}
                      </td>
                      <td className="px-4 py-4 align-middle font-semibold text-foreground dark:text-slate-100 whitespace-nowrap">
                        {record.packageName}
                      </td>
                      <td className="px-4 py-4 align-middle text-foreground/80 dark:text-slate-200 font-medium text-xs whitespace-nowrap">
                        {record.smsCount.toLocaleString()}
                      </td>
                      <td className="px-4 py-4 align-middle font-bold text-foreground dark:text-slate-100 whitespace-nowrap">
                        ৳{record.amount.toLocaleString()}
                      </td>
                      <td className="px-5 py-4 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {record.status} ({record.paymentMethod})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Purchase Confirmation Modal */}
      <Dialog
        open={!!selectedPkg}
        onOpenChange={(open) => {
          if (!open) setSelectedPkg(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[480px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "এসএমএস প্যাকেজ ক্রয়" : "Confirm Package Purchase"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "পেমেন্ট মাধ্যম নির্বাচন করে তাৎক্ষণিক এসএমএস ব্যালেন্স যুক্ত করুন।"
                : "Select your preferred payment gateway to instantly top up your SMS balance."}
            </DialogDescription>
          </DialogHeader>

          {selectedPkg && (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/10 p-4">
                <div>
                  <p className="text-base font-bold text-foreground">
                    {selectedPkg.name} Package
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedPkg.smsCount.toLocaleString()} SMS ·{" "}
                    {selectedPkg.validityDays}{" "}
                    {isBangla ? "দিন মেয়াদ" : "days validity"}
                  </p>
                </div>
                <span className="text-2xl font-extrabold text-primary dark:text-emerald-400">
                  ৳{selectedPkg.price.toLocaleString()}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={cn(
                        "rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition cursor-pointer",
                        paymentMethod === method
                          ? "border-primary bg-primary/10 text-primary dark:text-emerald-400 font-semibold"
                          : "border-border/70 bg-background/60 text-foreground hover:bg-muted/60",
                      )}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl cursor-pointer"
              onClick={() => setSelectedPkg(null)}
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              className="rounded-xl cursor-pointer"
              onClick={handleConfirmPurchase}
            >
              {isBangla
                ? `৳${selectedPkg?.price ?? 0} পরিশোধ করুন`
                : `Pay ৳${selectedPkg?.price.toLocaleString() ?? 0}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
