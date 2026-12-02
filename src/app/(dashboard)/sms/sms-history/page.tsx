"use client";

import React, { useMemo, useState } from "react";
import { Search, Eye, RotateCcw, History } from "lucide-react";
import { PageHeader } from "@/components/common";
import { Badge, EmptyState } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { SmsBalancePill } from "@/components/sms/SmsBalancePill";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface SmsHistoryRecord {
  id: string;
  recipientName: string;
  recipientPhone: string;
  category: "Quick Send" | "Group Send" | "Due Reminder" | "Scheduled";
  message: string;
  smsCount: number;
  dateTime: string;
  status: "Delivered" | "Sent" | "Scheduled" | "Failed";
}

const MOCK_SMS_HISTORY: SmsHistoryRecord[] = [
  {
    id: "hist-1",
    recipientName: "Rahim Uddin",
    recipientPhone: "+8801711223344",
    category: "Due Reminder",
    message:
      "(HelloKhata Store) প্রিয় গ্রাহক, আপনার বকেয়া বিল ৳2,450 পরিশোধ করার জন্য বিনীত অনুরোধ করা হলো। ধন্যবাদ।",
    smsCount: 2,
    dateTime: "29, November 2026 04:12 PM",
    status: "Delivered",
  },
  {
    id: "hist-2",
    recipientName: "VIP Regular Customers (3)",
    recipientPhone: "3 Recipients",
    category: "Group Send",
    message:
      "(HelloKhata Store) নতুন কালেকশনে পাচ্ছেন সর্বোচ্চ ২০% পর্যন্ত বিশেষ ছাড়! আজই আমাদের শোরুমে ভিজিট করুন।",
    smsCount: 6,
    dateTime: "27, November 2026 11:05 AM",
    status: "Delivered",
  },
  {
    id: "hist-3",
    recipientName: "Karim Traders",
    recipientPhone: "+8801812334455",
    category: "Quick Send",
    message:
      "Your order #INV-2026-094 has been dispatched via courier. Thank you!",
    smsCount: 1,
    dateTime: "25, November 2026 06:40 PM",
    status: "Delivered",
  },
];

export default function SmsHistoryPage() {
  const { isBangla } = useAppTranslation();
  const [smsHistory] = useState<SmsHistoryRecord[]>(MOCK_SMS_HISTORY);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [selectedRecord, setSelectedRecord] = useState<SmsHistoryRecord | null>(
    null,
  );

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredRecords = useMemo(() => {
    return smsHistory.filter((rec) => {
      if (
        categoryFilter !== "all" &&
        rec.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        statusFilter !== "all" &&
        rec.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          rec.recipientName.toLowerCase().includes(q) ||
          rec.recipientPhone.toLowerCase().includes(q) ||
          rec.message.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [smsHistory, categoryFilter, statusFilter, searchQuery]);

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, page, pageSize]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleResend = (record: SmsHistoryRecord) => {
    console.log("Resend SMS Record:", record);
    toast.success(
      isBangla
        ? `${record.recipientName}-কে পুনরায় এসএমএস পাঠানো হয়েছে`
        : `Resent SMS to ${record.recipientName}.`,
    );
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="SMS History"
        titleBn="এসএমএস ইতিহাস"
        subtitle="Track all your sent, delivered, scheduled, and failed messages"
        subtitleBn="আপনার সকল পাঠানো, ডেলিভারি এবং শিডিউল করা এসএমএস দেখুন"
        actions={<SmsBalancePill />}
      />

      {/* ERP Filter Toolbar */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 via-card/75 to-card/60 backdrop-blur-md p-3.5 sm:p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0 w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                isBangla
                  ? "প্রাপক, নম্বর বা মেসেজ খুঁজুন..."
                  : "Search recipient, phone or message..."
              }
              className="pl-10 h-10 w-full rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[155px] !h-10 rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm cursor-pointer">
                <SelectValue
                  placeholder={isBangla ? "ক্যাটাগরি" : "All Categories"}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সকল ক্যাটাগরি" : "All Categories"}
                </SelectItem>
                <SelectItem value="quick send">Quick Send</SelectItem>
                <SelectItem value="group send">Group Send</SelectItem>
                <SelectItem value="due reminder">Due Reminder</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[145px] !h-10 rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm cursor-pointer">
                <SelectValue
                  placeholder={isBangla ? "স্ট্যাটাস" : "All Status"}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সকল স্ট্যাটাস" : "All Status"}
                </SelectItem>
                <SelectItem value="delivered">
                  {isBangla ? "ডেলিভারড" : "Delivered"}
                </SelectItem>
                <SelectItem value="sent">
                  {isBangla ? "পাঠানো" : "Sent"}
                </SelectItem>
                <SelectItem value="scheduled">
                  {isBangla ? "শিডিউলড" : "Scheduled"}
                </SelectItem>
                <SelectItem value="failed">
                  {isBangla ? "ব্যর্থ" : "Failed"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* ERP Table Container */}
      <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-border dark:border-[#1f283c] flex items-center justify-between bg-card dark:bg-[#131823]">
          <h2 className="text-base font-bold text-foreground dark:text-slate-100 tracking-tight">
            {isBangla ? "পাঠানো মেসেজ লগ" : "Dispatched SMS Logs"}
          </h2>
          <span className="text-xs font-medium text-muted-foreground dark:text-[#718296]">
            {filteredRecords.length} {isBangla ? "টি মেসেজ" : "logs"}
          </span>
        </div>

        {paginatedRecords.length === 0 ? (
          <EmptyState
            icon={<History className="h-8 w-8" />}
            title={
              isBangla
                ? "কোনো এসএমএস ইতিহাস পাওয়া যায়নি"
                : "No SMS history logs found"
            }
            description={
              isBangla
                ? "পাঠানো এসএমএসের রেকর্ড এখানে জমা হবে"
                : "All dispatched and scheduled SMS logs will be listed here"
            }
            isBangla={isBangla}
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[840px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold uppercase tracking-wider">
                  <th className="px-5 py-3.5 w-[64px] whitespace-nowrap">
                    {isBangla ? "ক্রম" : "SL."}
                  </th>
                  <th className="px-4 py-3.5 whitespace-nowrap">
                    {isBangla ? "প্রাপক" : "Recipient"}
                  </th>
                  <th className="px-4 py-3.5 whitespace-nowrap">
                    {isBangla ? "ক্যাটাগরি" : "Category"}
                  </th>
                  <th className="px-4 py-3.5">
                    {isBangla ? "মেসেজ" : "Message"}
                  </th>
                  <th className="px-4 py-3.5 whitespace-nowrap">SMS</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">
                    {isBangla ? "তারিখ ও সময়" : "Date & Time"}
                  </th>
                  <th className="px-4 py-3.5 whitespace-nowrap">
                    {isBangla ? "স্ট্যাটাস" : "Status"}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {isBangla ? "অ্যাকশন" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]">
                {paginatedRecords.map((rec, idx) => {
                  const slNumber = String(
                    (page - 1) * pageSize + idx + 1,
                  ).padStart(2, "0");
                  const isLong = rec.message.length > 70;
                  const expanded = !!expandedIds[rec.id];
                  const shownMsg =
                    isLong && !expanded
                      ? `${rec.message.slice(0, 70)}... `
                      : rec.message;

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                    >
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                        {slNumber}
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <p className="font-semibold text-foreground dark:text-slate-100 text-sm">
                          {rec.recipientName}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground dark:text-[#718296]">
                          {rec.recipientPhone}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <Badge variant="outline">{rec.category}</Badge>
                      </td>
                      <td className="px-4 py-4 align-middle text-muted-foreground dark:text-slate-300 leading-relaxed break-words">
                        <span>{shownMsg}</span>
                        {isLong && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(rec.id)}
                            className="ml-1.5 text-xs font-semibold text-primary dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                          >
                            {expanded
                              ? isBangla
                                ? "কম দেখুন"
                                : "See less"
                              : isBangla
                                ? "আরও দেখুন"
                                : "See more"}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-4 align-middle font-bold text-foreground dark:text-slate-100 text-sm whitespace-nowrap">
                        {rec.smsCount}
                      </td>
                      <td className="px-4 py-4 align-middle text-xs text-muted-foreground dark:text-[#718296] whitespace-nowrap">
                        {rec.dateTime}
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold",
                            rec.status === "Delivered" &&
                              "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                            rec.status === "Sent" &&
                              "border-primary/30 bg-primary/10 text-primary dark:text-emerald-400",
                            rec.status === "Scheduled" &&
                              "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                            rec.status === "Failed" &&
                              "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              rec.status === "Delivered" && "bg-emerald-500",
                              rec.status === "Sent" && "bg-primary",
                              rec.status === "Scheduled" && "bg-amber-500",
                              rec.status === "Failed" && "bg-rose-500",
                            )}
                          />
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedRecord(rec)}
                            title={isBangla ? "বিস্তারিত" : "View Details"}
                            className="h-8 w-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleResend(rec)}
                            title={isBangla ? "পুনরায় পাঠান" : "Resend"}
                            className="h-8 w-8 rounded-lg border border-primary/30 bg-primary/10 text-primary dark:text-emerald-400 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View SMS Log Modal */}
      <Dialog
        open={!!selectedRecord}
        onOpenChange={(open) => {
          if (!open) setSelectedRecord(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[500px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "এসএমএস বিস্তারিত" : "SMS Log Details"}
            </DialogTitle>
            <DialogDescription>
              {selectedRecord?.recipientName} ({selectedRecord?.recipientPhone})
            </DialogDescription>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-3 py-1 text-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <Badge variant="outline">{selectedRecord.category}</Badge>
                <span>{selectedRecord.dateTime}</span>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 text-foreground leading-relaxed whitespace-pre-wrap">
                {selectedRecord.message}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                <span>
                  {isBangla ? "ব্যবহৃত এসএমএস:" : "SMS Charged:"}{" "}
                  <strong className="text-foreground">
                    {selectedRecord.smsCount}
                  </strong>
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {selectedRecord.status}
                </span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl cursor-pointer"
              onClick={() => setSelectedRecord(null)}
            >
              {isBangla ? "বন্ধ করুন" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
