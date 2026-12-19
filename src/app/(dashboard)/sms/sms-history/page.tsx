"use client";

import React, { useState } from "react";
import { Eye, History, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { PageHeader } from "@/components/common";
import { Badge, EmptyState } from "@/components/ui/premium";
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
import { SmsBalancePill } from "@/components/sms/SmsBalancePill";
import { cn } from "@/lib/utils";
import { useGetSmsHistory } from "@/hooks/api/useSMS";

interface SmsHistoryRecord {
  id: string;
  businessId: string;
  recipientPhone: string;
  message: string;
  smsCount: number;
  status: "SENT" | "FAILED" | "PENDING" | "DELIVERED" | "SCHEDULED" | string;
  providerMessageId: string | null;
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
  sender?: {
    id: string;
    senderId: string;
    type: string;
  } | null;
  template?: {
    id: string;
    name: string;
    title: string;
    triggerEvent: string;
    smsType: string;
  } | null;
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return isNaN(date.getTime()) ? "—" : format(date, "dd MMM yyyy, hh:mm a");
};

const getStatusClasses = (status: string) => {
  switch (status) {
    case "SENT":
    case "DELIVERED":
      return {
        pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        dot: "bg-emerald-500",
      };
    case "FAILED":
      return {
        pill: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
        dot: "bg-rose-500",
      };
    default:
      return {
        pill: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        dot: "bg-amber-500",
      };
  }
};

const getStatusLabel = (status: string, isBangla: boolean) => {
  switch (status) {
    case "SENT":
      return isBangla ? "পাঠানো" : "Sent";
    case "DELIVERED":
      return isBangla ? "ডেলিভারড" : "Delivered";
    case "FAILED":
      return isBangla ? "ব্যর্থ" : "Failed";
    case "SCHEDULED":
      return isBangla ? "শিডিউলড" : "Scheduled";
    case "PENDING":
      return isBangla ? "পেন্ডিং" : "Pending";
    default:
      return status;
  }
};

export default function SmsHistoryPage() {
  const { isBangla } = useAppTranslation();

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [selectedRecord, setSelectedRecord] = useState<SmsHistoryRecord | null>(
    null,
  );

  const { data: smsHistory = [], isLoading } = useGetSmsHistory();
  const records: SmsHistoryRecord[] = Array.isArray(smsHistory)
    ? smsHistory
    : [];

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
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

      {/* ERP Table Container */}
      <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-border dark:border-[#1f283c] flex items-center justify-between bg-card dark:bg-[#131823]">
          <h2 className="text-base font-bold text-foreground dark:text-slate-100 tracking-tight">
            {isBangla ? "পাঠানো মেসেজ লগ" : "Dispatched SMS Logs"}
          </h2>
          <span className="text-xs font-medium text-muted-foreground dark:text-[#718296]">
            {records.length} {isBangla ? "টি মেসেজ" : "logs"}
          </span>
        </div>

        {isLoading ? (
          <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-xs font-medium">
              {isBangla ? "এসএমএস ইতিহাস লোড হচ্ছে..." : "Loading SMS history..."}
            </span>
          </div>
        ) : records.length === 0 ? (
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
            <table className="w-full min-w-[960px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold uppercase tracking-wider">
                  <th className="px-5 py-3.5 w-[64px] whitespace-nowrap">
                    {isBangla ? "ক্রম" : "SL."}
                  </th>
                  <th className="px-4 py-3.5 whitespace-nowrap">
                    {isBangla ? "প্রাপক" : "Recipient"}
                  </th>
                  <th className="px-4 py-3.5 whitespace-nowrap">
                    {isBangla ? "টেমপ্লেট" : "Template"}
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
                {records.map((rec, idx) => {
                  const slNumber = String(idx + 1).padStart(2, "0");
                  const message = rec.message || "";
                  const isLong = message.length > 70;
                  const expanded = !!expandedIds[rec.id];
                  const shownMsg =
                    isLong && !expanded
                      ? `${message.slice(0, 70)}... `
                      : message;
                  const statusClasses = getStatusClasses(rec.status);

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                    >
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                        {slNumber}
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <p className="font-semibold text-foreground dark:text-slate-100 text-sm font-mono">
                          {rec.recipientPhone}
                        </p>
                        {rec.sender?.senderId && (
                          <p className="text-[11px] text-muted-foreground dark:text-[#718296]">
                            {isBangla ? "প্রেরক" : "Sender"}:{" "}
                            <span className="font-mono">
                              {rec.sender.senderId}
                            </span>
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        {rec.template ? (
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-foreground dark:text-slate-100">
                              {rec.template.title || rec.template.name}
                            </p>
                            <Badge variant="outline">
                              {rec.template.smsType}
                            </Badge>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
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
                        {rec.status === "FAILED" && rec.errorMessage && (
                          <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                            {rec.errorMessage}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 align-middle font-bold text-foreground dark:text-slate-100 text-sm whitespace-nowrap">
                        {rec.smsCount}
                      </td>
                      <td className="px-4 py-4 align-middle text-xs text-muted-foreground dark:text-[#718296] whitespace-nowrap">
                        {formatDateTime(rec.sentAt || rec.createdAt)}
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold",
                            statusClasses.pill,
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              statusClasses.dot,
                            )}
                          />
                          {getStatusLabel(rec.status, isBangla)}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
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
            <DialogDescription className="font-mono">
              {selectedRecord?.recipientPhone}
            </DialogDescription>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-3 py-1 text-sm">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                {selectedRecord.template ? (
                  <Badge variant="outline">
                    {selectedRecord.template.title ||
                      selectedRecord.template.name}
                  </Badge>
                ) : (
                  <span>—</span>
                )}
                <span>
                  {formatDateTime(
                    selectedRecord.sentAt || selectedRecord.createdAt,
                  )}
                </span>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 text-foreground leading-relaxed whitespace-pre-wrap">
                {selectedRecord.message}
              </div>
              {selectedRecord.errorMessage && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
                  {selectedRecord.errorMessage}
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                <span>
                  {isBangla ? "ব্যবহৃত এসএমএস:" : "SMS Charged:"}{" "}
                  <strong className="text-foreground">
                    {selectedRecord.smsCount}
                  </strong>
                </span>
                <span
                  className={cn(
                    "font-semibold",
                    selectedRecord.status === "FAILED"
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {getStatusLabel(selectedRecord.status, isBangla)}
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
