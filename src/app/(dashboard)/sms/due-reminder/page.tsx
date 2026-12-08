"use client";

import React, { useMemo, useState } from "react";
import { Search, Mail, Bell, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/common";
import { EmptyState } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { calculateSmsSegments } from "@/components/sms/SmsPhonePreview";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useParties } from "@/hooks/api/useParties";
import { useSendDueReminder } from "@/hooks/api/useSMS";

interface DueReminderItem {
  id: string;
  invoiceNo?: string;
  customerName: string;
  email: string;
  phone: string;
  totalDueAmount: number;
  dueDate?: string;
  status: "Pending" | "Reminded" | "Overdue";
}

export default function DueReminderPage() {
  const { isBangla } = useAppTranslation();

  const [remindedIds, setRemindedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // api hooks
  const { data: duesCustomers, isLoading: isDueCustomersLoading } = useParties({
    type: "customer",
    balanceType: "receivable",
    search: searchQuery,
  });

  const { mutate: sendRemider, isPending: isSendRemiderLoading } =
    useSendDueReminder();

  const customerDueItems = useMemo<DueReminderItem[]>(() => {
    const rawList = Array.isArray(duesCustomers)
      ? duesCustomers
      : Array.isArray((duesCustomers as any)?.data)
        ? (duesCustomers as any).data
        : [];

    return rawList.map((party: any) => {
      const dueAmount = Math.abs(
        Number(
          party.currentBalance ?? party.totalDue ?? party.openingBalance ?? 0,
        ),
      );
      const isReminded = remindedIds.includes(party.id);
      const status: DueReminderItem["status"] = isReminded
        ? "Reminded"
        : party.status === "critical" || party.status === "Overdue"
          ? "Overdue"
          : "Pending";

      return {
        id: party.id,
        customerName:
          (isBangla ? party.nameBn || party.name : party.name) || "—",
        email: party.email || "—",
        phone: party.phone || "—",
        totalDueAmount: dueAmount,
        status,
      };
    });
  }, [duesCustomers, remindedIds, isBangla]);

  // View & Send Modal
  const [previewItem, setPreviewItem] = useState<DueReminderItem | null>(null);
  const [previewMessage, setPreviewMessage] = useState("");

  const buildDefaultReminderMessage = (item: DueReminderItem) =>
    isBangla
      ? `(HelloKhata) প্রিয় ${item.customerName}, আপনার বকেয়া বিল ৳${item.totalDueAmount.toLocaleString()} দ্রুত পরিশোধ করার জন্য বিনীত অনুরোধ করা হলো। ধন্যবাদ।`
      : `(HelloKhata) Dear ${item.customerName}, you have an outstanding due of BDT ${item.totalDueAmount.toLocaleString()}${item.invoiceNo ? ` (${item.invoiceNo})` : ""}. Kindly clear your balance at your convenience.`;

  const filteredItems = useMemo(() => {
    return customerDueItems.filter((item) => {
      if (statusFilter !== "all" && item.status.toLowerCase() !== statusFilter)
        return false;
      return true;
    });
  }, [customerDueItems, statusFilter]);

  const paginatedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, page, pageSize]);

  const allVisibleSelected =
    paginatedItems.length > 0 &&
    paginatedItems.every((item) => selectedIds.includes(item.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(paginatedItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const combined = new Set([
        ...selectedIds,
        ...paginatedItems.map((i) => i.id),
      ]);
      setSelectedIds(Array.from(combined));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const openViewAndSend = (item: DueReminderItem) => {
    setPreviewItem(item);
    setPreviewMessage(buildDefaultReminderMessage(item));
  };

  const handleSingleSend = () => {
    if (!previewItem) return;
    const mobileNumber = previewItem.phone?.trim();
    if (!mobileNumber || mobileNumber === "—") {
      toast.error(
        isBangla
          ? "এই গ্রাহকের বৈধ ফোন নম্বর নেই"
          : "This customer does not have a valid phone number.",
      );
      return;
    }

    const payload = {
      recipients: [
        {
          mobileNumber,
          dueAmount: previewItem.totalDueAmount,
        },
      ],
    };

    sendRemider(payload, {
      onSuccess: () => {
        setRemindedIds((prev) =>
          prev.includes(previewItem.id) ? prev : [...prev, previewItem.id],
        );
        toast.success(
          isBangla
            ? `${previewItem.customerName}-কে বকেয়া রিমাইন্ডার পাঠানো হয়েছে`
            : `Due reminder sent to ${previewItem.customerName}.`,
        );
        setPreviewItem(null);
      },
      onError: (err: any) => {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            (isBangla
              ? "বকেয়া রিমাইন্ডার পাঠানো ব্যর্থ হয়েছে"
              : "Failed to send due reminder."),
        );
      },
    });
  };

  const handleBulkSend = () => {
    const targets = filteredItems.filter((i) => selectedIds.includes(i.id));
    if (targets.length === 0) return;

    const validTargets = targets.filter(
      (t) => t.phone && t.phone.trim() !== "" && t.phone.trim() !== "—",
    );
    if (validTargets.length === 0) {
      toast.error(
        isBangla
          ? "নির্বাচিত গ্রাহকদের কারো বৈধ ফোন নম্বর নেই"
          : "None of the selected customers have a valid phone number.",
      );
      return;
    }

    const payload = {
      recipients: validTargets.map((t) => ({
        mobileNumber: t.phone.trim(),
        dueAmount: t.totalDueAmount,
      })),
    };

    sendRemider(payload, {
      onSuccess: () => {
        const sentSet = new Set(validTargets.map((t) => t.id));
        setRemindedIds((prev) => Array.from(new Set([...prev, ...sentSet])));
        setSelectedIds([]);
        toast.success(
          isBangla
            ? `${validTargets.length} জন গ্রাহককে রিমাইন্ডার পাঠানো হয়েছে`
            : `Sent due reminders to ${validTargets.length} customer(s).`,
        );
      },
      onError: (err: any) => {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            (isBangla
              ? "বকেয়া রিমাইন্ডার পাঠানো ব্যর্থ হয়েছে"
              : "Failed to send due reminders."),
        );
      },
    });
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="Due Reminder"
        titleBn="বকেয়া রিমাইন্ডার"
        subtitle="Manage sales due reminder"
        subtitleBn="বিক্রয়ের বকেয়া রিমাইন্ডার পরিচালনা করুন"
        actions={<SmsBalancePill />}
      />

      {/* ERP Filter Toolbar Card */}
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
                  ? "গ্রাহকের নাম, ইমেইল বা ফোন খুঁজুন..."
                  : "Search customer, email or phone..."
              }
              className="pl-10 h-10 w-full rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              disabled={selectedIds.length === 0 || isSendRemiderLoading}
              onClick={handleBulkSend}
              className="h-10 px-4 rounded-xl font-semibold shadow-sm cursor-pointer"
            >
              {isSendRemiderLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              <span>
                {isSendRemiderLoading
                  ? isBangla
                    ? "পাঠানো হচ্ছে..."
                    : "Sending..."
                  : isBangla
                    ? "এসএমএস পাঠান"
                    : "Send SMS Now"}
                {!isSendRemiderLoading && selectedIds.length > 0
                  ? ` (${selectedIds.length})`
                  : ""}
              </span>
            </Button>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[150px] !h-10 rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm cursor-pointer">
                <SelectValue
                  placeholder={isBangla ? "স্ট্যাটাস" : "All Status"}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সকল স্ট্যাটাস" : "All Status"}
                </SelectItem>
                <SelectItem value="pending">
                  {isBangla ? "পেন্ডিং" : "Pending"}
                </SelectItem>
                <SelectItem value="overdue">
                  {isBangla ? "মেয়াদোত্তীর্ণ" : "Overdue"}
                </SelectItem>
                <SelectItem value="reminded">
                  {isBangla ? "রিমাইন্ডার পাঠানো" : "Reminded"}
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
            {isBangla ? "বকেয়া গ্রাহকদের তালিকা" : "Due Customers"}
          </h2>
          <span className="text-xs font-medium text-muted-foreground dark:text-[#718296]">
            {filteredItems.length} {isBangla ? "টি রেকর্ড" : "records"}
          </span>
        </div>

        {isDueCustomersLoading && paginatedItems.length === 0 ? (
          <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-xs font-medium">
              {isBangla
                ? "বকেয়া গ্রাহকদের তথ্য লোড হচ্ছে..."
                : "Loading due customers..."}
            </span>
          </div>
        ) : paginatedItems.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-8 w-8" />}
            title={
              isBangla
                ? "কোনো বকেয়া তথ্য পাওয়া যায়নি"
                : "No due reminder records found"
            }
            description={
              isBangla
                ? "বকেয়া ইনভয়েস বা কাস্টম বকেয়া এখানে প্রদর্শিত হবে"
                : "Unpaid invoices and custom due entries will appear here"
            }
            isBangla={isBangla}
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold uppercase tracking-wider">
                  <th className="px-5 py-3.5 w-[64px] whitespace-nowrap">
                    {isBangla ? "ক্রম" : "SL."}
                  </th>
                  <th className="px-3 py-3.5 w-[44px]">
                    <Checkbox
                      checked={allVisibleSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all rows"
                    />
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "গ্রাহকের নাম" : "Customer Name"}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "ইমেইল" : "Email"}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "ফোন" : "Phone"}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "স্ট্যাটাস" : "Status"}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "মোট বকেয়া" : "Total Due"}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {isBangla ? "অ্যাকশন" : "Action"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]">
                {paginatedItems.map((item, index) => {
                  const slNumber = String(
                    (page - 1) * pageSize + index + 1,
                  ).padStart(2, "0");
                  const checked = selectedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                    >
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                        {slNumber}
                      </td>
                      <td className="px-3 py-4 align-middle">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleRow(item.id)}
                          aria-label={`Select ${item.customerName}`}
                        />
                      </td>
                      <td className="px-5 py-4 align-middle text-foreground dark:text-slate-100 font-semibold text-sm whitespace-nowrap">
                        <div>
                          <span>{item.customerName}</span>
                          {item.invoiceNo && (
                            <p className="text-[11px] font-mono font-normal text-muted-foreground">
                              {item.invoiceNo}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] text-xs whitespace-nowrap">
                        {item.email}
                      </td>
                      <td className="px-5 py-4 align-middle text-foreground/80 dark:text-slate-300 font-mono text-xs whitespace-nowrap">
                        {item.phone}
                      </td>
                      <td className="px-5 py-4 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold",
                            item.status === "Reminded" &&
                              "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                            item.status === "Pending" &&
                              "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                            item.status === "Overdue" &&
                              "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              item.status === "Reminded" && "bg-emerald-500",
                              item.status === "Pending" && "bg-amber-500",
                              item.status === "Overdue" && "bg-rose-500",
                            )}
                          />
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle font-bold text-rose-600 dark:text-rose-400 text-sm whitespace-nowrap">
                        ৳{item.totalDueAmount.toLocaleString()}
                      </td>
                      <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openViewAndSend(item)}
                          className="h-8 px-3.5 rounded-lg border-border/80 hover:bg-primary/10 hover:text-primary hover:border-primary/40 text-xs font-semibold cursor-pointer"
                        >
                          {isBangla ? "দেখুন ও পাঠান" : "View & Send"}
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

      {/* View & Send Modal */}
      <Dialog
        open={!!previewItem}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[560px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "বকেয়া রিমাইন্ডার প্রিভিউ" : "Due Reminder Preview"}
            </DialogTitle>
            <DialogDescription>
              {previewItem?.customerName} ({previewItem?.phone}) —{" "}
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                ৳{previewItem?.totalDueAmount.toLocaleString()}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{isBangla ? "রিমাইন্ডার মেসেজ" : "Reminder Message"}</span>
              <span>{calculateSmsSegments(previewMessage)} SMS</span>
            </div>
            <Textarea
              rows={4}
              value={previewMessage}
              onChange={(e) => setPreviewMessage(e.target.value)}
              className="rounded-xl bg-background/80 border-border/60 text-sm resize-none"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl cursor-pointer"
              onClick={() => setPreviewItem(null)}
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              className="rounded-xl cursor-pointer"
              disabled={isSendRemiderLoading}
              onClick={handleSingleSend}
            >
              {isSendRemiderLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              {isSendRemiderLoading
                ? isBangla
                  ? "পাঠানো হচ্ছে..."
                  : "Sending..."
                : isBangla
                  ? "এখনই পাঠান"
                  : "Send Reminder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
