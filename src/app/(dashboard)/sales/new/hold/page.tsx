"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, AlertTriangle, Clock, Package, X } from "lucide-react";
import { PageHeader } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppTranslation, useCurrency } from "@/hooks/useAppTranslation";
import { formatNumber } from "@/utils/formatters";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface HeldBillItem {
  id: string;
  nameEn: string;
  nameBn: string;
  qty: number;
  amount: number;
}

interface HeldBill {
  id: string;
  billNumber: string;
  billNumberBn: string;
  titleEn: string;
  titleBn: string;
  counterEn: string;
  counterBn: string;
  cashierEn: string;
  cashierBn: string;
  isMine: boolean;
  isOver24h: boolean;
  timeLabelEn: string;
  timeLabelBn: string;
  items: HeldBillItem[];
}

const INITIAL_HELD_BILLS: HeldBill[] = [
  {
    id: "hold-1039",
    billNumber: "#1,039",
    billNumberBn: "#১,০৩৯",
    titleEn: "Rahim Bhai — Shop Goods",
    titleBn: "রহিম ভাই — দোকানের মাল",
    counterEn: "Counter 1",
    counterBn: "কাউন্টার ১",
    cashierEn: "Sumi",
    cashierBn: "সুমি",
    isMine: true,
    isOver24h: true,
    timeLabelEn: "Yesterday 4:10 PM",
    timeLabelBn: "গতকাল ৪:১০",
    items: [
      {
        id: "i1",
        nameEn: "Miniket Rice 5kg ×4",
        nameBn: "মিনিকেট চাল ৫ কেজি ×৪",
        qty: 4,
        amount: 1560,
      },
      {
        id: "i2",
        nameEn: "Soybean Oil 5L ×2",
        nameBn: "সয়াবিন তেল ৫ লি ×২",
        qty: 2,
        amount: 1760,
      },
      {
        id: "i3",
        nameEn: "Sugar (Loose) 5kg",
        nameBn: "চিনি (খোলা) ৫ কেজি",
        qty: 1,
        amount: 650,
      },
    ],
  },
  {
    id: "hold-1046",
    billNumber: "#1,046",
    billNumberBn: "#১,০৪৬",
    titleEn: "Selim Bhai — Afternoon Pickup",
    titleBn: "সেলিম ভাই — বিকেলে নেবে",
    counterEn: "Counter 1",
    counterBn: "কাউন্টার ১",
    cashierEn: "Rakib",
    cashierBn: "রাকিব",
    isMine: false,
    isOver24h: false,
    timeLabelEn: "3 hours ago",
    timeLabelBn: "৩ ঘণ্টা আগে",
    items: [
      {
        id: "i4",
        nameEn: "Flour 2kg ×2",
        nameBn: "আটা ২ কেজি ×২",
        qty: 2,
        amount: 240,
      },
      {
        id: "i5",
        nameEn: "Sugar (Loose) 1kg",
        nameBn: "চিনি (খোলা) ১ কেজি",
        qty: 1,
        amount: 130,
      },
      {
        id: "i6",
        nameEn: "Tea Leaves 400g",
        nameBn: "চা পাতা ৪০০ গ্রাম",
        qty: 1,
        amount: 220,
      },
    ],
  },
  {
    id: "hold-1047",
    billNumber: "#1,047",
    billNumberBn: "#১,০৪৭",
    titleEn: "Phone Order — Delivery",
    titleBn: "ফোন অর্ডার — ডেলিভারি",
    counterEn: "Counter 1",
    counterBn: "কাউন্টার ১",
    cashierEn: "Anamul",
    cashierBn: "আনামুল",
    isMine: false,
    isOver24h: false,
    timeLabelEn: "45 mins ago",
    timeLabelBn: "৪৫ মিনিট আগে",
    items: [
      {
        id: "i7",
        nameEn: "Powder Milk 500g",
        nameBn: "গুঁড়া দুধ ৫০০ গ্রাম",
        qty: 1,
        amount: 430,
      },
      {
        id: "i8",
        nameEn: "Bath Soap ×3",
        nameBn: "গোসলের সাবান ×৩",
        qty: 3,
        amount: 180,
      },
    ],
  },
  {
    id: "hold-2012",
    billNumber: "#2,012",
    billNumberBn: "#২,০১২",
    titleEn: "Went to Bring Cash",
    titleBn: "টাকা আনতে গেছেন",
    counterEn: "Counter 2",
    counterBn: "কাউন্টার ২",
    cashierEn: "Sumi",
    cashierBn: "সুমি",
    isMine: true,
    isOver24h: false,
    timeLabelEn: "10 mins ago",
    timeLabelBn: "১০ মিনিট আগে",
    items: [
      {
        id: "i9",
        nameEn: "Biscuit ×6",
        nameBn: "বিস্কুট ×৬",
        qty: 6,
        amount: 180,
      },
      {
        id: "i10",
        nameEn: "Bread",
        nameBn: "পাউরুটি",
        qty: 1,
        amount: 60,
      },
      {
        id: "i11",
        nameEn: "Farm Eggs 1 Dozen",
        nameBn: "ফার্মের ডিম ১ ডজন",
        qty: 1,
        amount: 150,
      },
    ],
  },
];

type HoldFilter = "all" | "mine" | "over24";

export default function HoldSalesPage() {
  const router = useRouter();
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();

  const [heldBills, setHeldBills] = useState<HeldBill[]>(INITIAL_HELD_BILLS);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<HoldFilter>("all");
  const [billToCancel, setBillToCancel] = useState<HeldBill | null>(null);

  const getBillTotal = (bill: HeldBill) =>
    bill.items.reduce((sum, item) => sum + item.amount, 0);

  const over24Count = useMemo(
    () => heldBills.filter((b) => b.isOver24h).length,
    [heldBills],
  );

  const filteredBills = useMemo(() => {
    return heldBills.filter((bill) => {
      if (activeFilter === "mine" && !bill.isMine) return false;
      if (activeFilter === "over24" && !bill.isOver24h) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesMeta =
          bill.titleEn.toLowerCase().includes(q) ||
          bill.titleBn.toLowerCase().includes(q) ||
          bill.billNumber.toLowerCase().includes(q) ||
          bill.billNumberBn.toLowerCase().includes(q) ||
          bill.cashierEn.toLowerCase().includes(q) ||
          bill.cashierBn.toLowerCase().includes(q) ||
          bill.items.some(
            (item) =>
              item.nameEn.toLowerCase().includes(q) ||
              item.nameBn.toLowerCase().includes(q),
          );
        if (!matchesMeta) return false;
      }

      return true;
    });
  }, [heldBills, activeFilter, searchQuery]);

  const totalFilteredAmount = useMemo(
    () => filteredBills.reduce((sum, b) => sum + getBillTotal(b), 0),
    [filteredBills],
  );

  const handleOpenAndSell = (bill: HeldBill) => {
    toast.success(
      isBangla
        ? `${bill.titleBn} বিলটি POS-এ খোলা হচ্ছে...`
        : `Opening "${bill.titleEn}" in POS...`,
    );
    router.push("/sales/new");
  };

  const handleConfirmCancelBill = () => {
    if (!billToCancel) return;
    setHeldBills((prev) => prev.filter((b) => b.id !== billToCancel.id));
    toast.success(
      isBangla
        ? "হোল্ড বাতিল — আটকে রাখা স্টক ছেড়ে দেওয়া হলো"
        : "Hold cancelled — reserved stock has been released",
    );
    setBillToCancel(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-12">
      {/* Page Header */}
      <PageHeader
        title={isBangla ? "হোল্ডে থাকা বিল" : "Held Bills"}
        subtitle={
          isBangla
            ? "হোল্ড করা বিলগুলো পরিচালনা করুন, বিক্রি সম্পন্ন করুন বা বাতিল করুন"
            : "Manage held bills, resume checkout, or release reserved stock"
        }
        showBack
        fallbackHref="/sales/new"
      />

      {/* Top Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          {/* Search Input */}
          <div className="relative w-full sm:w-80 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBangla
                  ? "নোট, ক্রেতা বা বিল নম্বর খুঁজুন"
                  : "Search note, customer or bill number"
              }
              className="pl-10 pr-8 h-10 w-full rounded-xl bg-card border-border text-xs sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            {[
              { id: "all" as const, labelEn: "All", labelBn: "সব" },
              {
                id: "mine" as const,
                labelEn: "My Holds",
                labelBn: "আমার হোল্ড",
              },
              {
                id: "over24" as const,
                labelEn: "Over 24 Hours",
                labelBn: "২৪ ঘণ্টার বেশি",
              },
            ].map((pill) => {
              const isActive = activeFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActiveFilter(pill.id)}
                  className={cn(
                    "px-4 py-2 rounded-full text-xs font-semibold transition-all border shrink-0 whitespace-nowrap cursor-pointer",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card text-foreground/80 border-border hover:text-foreground hover:border-primary/40",
                  )}
                >
                  {isBangla ? pill.labelBn : pill.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Summary Count & Amount */}
        <div className="text-xs sm:text-sm font-semibold text-muted-foreground shrink-0 whitespace-nowrap">
          {isBangla
            ? `মোট ${formatNumber(filteredBills.length, true)}টি বিল · ${formatCurrency(totalFilteredAmount)}`
            : `Total ${filteredBills.length} bills · ${formatCurrency(totalFilteredAmount)}`}
        </div>
      </div>

      {/* Over-24-Hours Warning Banner */}
      {over24Count > 0 && (
        <div className="w-full rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            {isBangla
              ? `${over24Count === 1 ? "একটি" : `${formatNumber(over24Count, true)}টি`} বিল ২৪ ঘণ্টার বেশি হোল্ডে আছে — এতে আটকে থাকা স্টক অন্য ক্রেতা কিনতে পারছেন না। বিক্রি করুন বা বাতিল করুন।`
              : `${over24Count} ${over24Count === 1 ? "bill has" : "bills have"} been on hold for over 24 hours — reserved stock cannot be purchased by other customers. Complete sale or cancel.`}
          </span>
        </div>
      )}

      {/* Held Bills Cards Grid */}
      {filteredBills.length === 0 ? (
        <div className="w-full rounded-2xl border border-border bg-card py-16 px-6 flex flex-col items-center justify-center text-center">
          <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
            <Package className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            {isBangla ? "কোনো হোল্ড বিল পাওয়া যায়নি" : "No held bills found"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {isBangla
              ? "অন্য ফিল্টার নির্বাচন করুন বা নতুন বিক্রি শুরু করুন।"
              : "Try changing your filter or start a new sale from POS."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBills.map((bill) => {
            const billTotal = getBillTotal(bill);
            const itemCount = bill.items.length;

            return (
              <div
                key={bill.id}
                className="rounded-2xl border border-border bg-card shadow-xs hover:border-primary/40 transition-colors overflow-hidden flex flex-col"
              >
                {/* Card Header */}
                <div className="px-4 pt-4 pb-3 border-b border-border/70 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
                      {isBangla ? bill.titleBn : bill.titleEn}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {isBangla
                        ? `বিল ${bill.billNumberBn} · ${bill.counterBn} · ${bill.cashierBn}`
                        : `Bill ${bill.billNumber} · ${bill.counterEn} · ${bill.cashierEn}`}
                    </p>
                  </div>

                  {/* Time Badge */}
                  <span
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 whitespace-nowrap inline-flex items-center gap-1",
                      bill.isOver24h
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                        : "bg-muted/60 text-muted-foreground border-border",
                    )}
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>{isBangla ? bill.timeLabelBn : bill.timeLabelEn}</span>
                  </span>
                </div>

                {/* Items List */}
                <div className="px-4 py-3.5 space-y-2 flex-1">
                  {bill.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span className="text-foreground/90 truncate">
                        {isBangla ? item.nameBn : item.nameEn}
                      </span>
                      <span className="font-mono font-semibold text-foreground shrink-0">
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Card Footer: Stock Notice + Total + Actions */}
                <div className="px-4 pt-3 pb-4 border-t border-border/70 space-y-3 mt-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {isBangla
                        ? `${formatNumber(itemCount, true)}টি পণ্যের স্টক আটকে আছে`
                        : `${itemCount} ${itemCount === 1 ? "item" : "items"} stock reserved`}
                    </span>
                    <span className="text-lg sm:text-xl font-extrabold text-foreground font-mono">
                      {formatCurrency(billTotal)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Button
                      type="button"
                      onClick={() => handleOpenAndSell(bill)}
                      className="flex-1 h-11 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                    >
                      {isBangla ? "খুলুন ও বিক্রি করুন" : "Open & Sell"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setBillToCancel(bill)}
                      className="h-11 px-4 rounded-xl border-rose-500/30 bg-card hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 text-xs sm:text-sm font-semibold shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      {isBangla ? "বাতিল" : "Cancel"}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Informational Footer Note */}
      <div className="pt-6 border-t border-border/60 text-xs text-muted-foreground leading-relaxed">
        {isBangla
          ? "হোল্ড করা বিলে স্টক কাটা হয় না, শুধু আটকে রাখা হয় · শিফট বন্ধের সময় খোলা বিলের কথা মনে করিয়ে দেওয়া হয় · অন্য কাউন্টারের বিলও এখান থেকে খোলা যায়"
          : "Held bills reserve stock without deducting inventory · Open bills are reminded when closing a shift · Bills from other counters can also be opened here"}
      </div>

      {/* Cancel Hold Confirmation Dialog */}
      <Dialog
        open={!!billToCancel}
        onOpenChange={(open) => !open && setBillToCancel(null)}
      >
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[440px] rounded-2xl bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              {isBangla
                ? "হোল্ড বিল বাতিল করবেন?"
                : "Cancel Held Bill?"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-muted-foreground py-1">
            {isBangla
              ? `"${billToCancel?.titleBn}" (${billToCancel?.billNumberBn}) বিলটি বাতিল করলে আটকে রাখা স্টক পুনরায় বিক্রির জন্য উন্মুক্ত হয়ে যাবে।`
              : `Cancelling "${billToCancel?.titleEn}" (${billToCancel?.billNumber}) will release the reserved stock back to available inventory.`}
          </p>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBillToCancel(null)}
              className="h-10 rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              {isBangla ? "না, রাখুন" : "Keep Hold"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmCancelBill}
              className="h-10 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {isBangla ? "হ্যাঁ, বাতিল করুন" : "Yes, Cancel Hold"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
