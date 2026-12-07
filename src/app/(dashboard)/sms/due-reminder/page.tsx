"use client";

import React, { useMemo, useState } from "react";
import { Search, Mail, Plus, Bell } from "lucide-react";
import { PageHeader } from "@/components/common";
import { EmptyState } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface DueReminderItem {
  id: string;
  tab: "invoice" | "custom";
  invoiceNo?: string;
  customerName: string;
  email: string;
  phone: string;
  totalDueAmount: number;
  dueDate?: string;
  status: "Pending" | "Reminded" | "Overdue";
}

const MOCK_DUE_REMINDERS: DueReminderItem[] = [
  {
    id: "due-1",
    tab: "invoice",
    invoiceNo: "INV-2026-089",
    customerName: "Rahim Uddin",
    email: "rahim.uddin@gmail.com",
    phone: "+8801711223344",
    totalDueAmount: 2450,
    dueDate: "25 Nov 2026",
    status: "Overdue",
  },
  {
    id: "due-2",
    tab: "invoice",
    invoiceNo: "INV-2026-094",
    customerName: "Karim Traders",
    email: "billing@karimtraders.bd",
    phone: "+8801812334455",
    totalDueAmount: 8500,
    dueDate: "29 Nov 2026",
    status: "Pending",
  },
  {
    id: "due-3",
    tab: "invoice",
    invoiceNo: "INV-2026-102",
    customerName: "Salma Begum",
    email: "salma.b@yahoo.com",
    phone: "+8801914556677",
    totalDueAmount: 1200,
    dueDate: "02 Dec 2026",
    status: "Reminded",
  },
  {
    id: "due-4",
    tab: "custom",
    customerName: "Bismillah Store",
    email: "bismillah@shop.bd",
    phone: "+8801610998877",
    totalDueAmount: 4300,
    dueDate: "05 Dec 2026",
    status: "Pending",
  },
  {
    id: "due-5",
    tab: "custom",
    customerName: "Tanvir Hasan",
    email: "tanvir.h@outlook.com",
    phone: "+8801521443322",
    totalDueAmount: 950,
    dueDate: "30 Nov 2026",
    status: "Overdue",
  },
];

export default function DueReminderPage() {
  const { isBangla } = useAppTranslation();

  const [dueReminders, setDueReminders] =
    useState<DueReminderItem[]>(MOCK_DUE_REMINDERS);

  const [activeTab, setActiveTab] = useState<"invoice" | "custom">("invoice");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data: duesCustomers, isLoading: isDueCustomersLoading } = useParties({
    type: "customer",
    search: "",
  });

  console.log("duesCustomers", duesCustomers);
  // View & Send Modal
  const [previewItem, setPreviewItem] = useState<DueReminderItem | null>(null);
  const [previewMessage, setPreviewMessage] = useState("");

  // Add Custom Due Modal
  const [customDueOpen, setCustomDueOpen] = useState(false);
  const [customDueForm, setCustomDueForm] = useState({
    customerName: "",
    email: "",
    phone: "",
    totalDueAmount: "",
  });

  const buildDefaultReminderMessage = (item: DueReminderItem) =>
    isBangla
      ? `(HelloKhata) প্রিয় ${item.customerName}, আপনার বকেয়া বিল ৳${item.totalDueAmount.toLocaleString()} দ্রুত পরিশোধ করার জন্য বিনীত অনুরোধ করা হলো। ধন্যবাদ।`
      : `(HelloKhata) Dear ${item.customerName}, you have an outstanding due of BDT ${item.totalDueAmount.toLocaleString()}${item.invoiceNo ? ` (${item.invoiceNo})` : ""}. Kindly clear your balance at your convenience.`;

  const filteredItems = useMemo(() => {
    return dueReminders.filter((item) => {
      if (item.tab !== activeTab) return false;
      if (statusFilter !== "all" && item.status.toLowerCase() !== statusFilter)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.customerName.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q) ||
          (item.invoiceNo && item.invoiceNo.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [dueReminders, activeTab, statusFilter, searchQuery]);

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
    if (!previewItem || !previewMessage.trim()) return;
    const payload = {
      dueId: previewItem.id,
      customerName: previewItem.customerName,
      phone: previewItem.phone,
      message: previewMessage.trim(),
      smsCount: calculateSmsSegments(previewMessage),
    };
    console.log("Single Due Reminder Sent:", payload);

    setDueReminders((prev) =>
      prev.map((d) =>
        d.id === previewItem.id ? { ...d, status: "Reminded" } : d,
      ),
    );
    toast.success(
      isBangla
        ? `${previewItem.customerName}-কে বকেয়া রিমাইন্ডার পাঠানো হয়েছে`
        : `Due reminder sent to ${previewItem.customerName}.`,
    );
    setPreviewItem(null);
  };

  const handleBulkSend = () => {
    const targets = filteredItems.filter((i) => selectedIds.includes(i.id));
    if (targets.length === 0) return;

    console.log("Bulk Due Reminders Sent:", targets);

    const sentSet = new Set(targets.map((t) => t.id));
    setDueReminders((prev) =>
      prev.map((d) => (sentSet.has(d.id) ? { ...d, status: "Reminded" } : d)),
    );
    setSelectedIds([]);
    toast.success(
      isBangla
        ? `${targets.length} জন গ্রাহককে রিমাইন্ডার পাঠানো হয়েছে`
        : `Sent due reminders to ${targets.length} customer(s).`,
    );
  };

  const handleCreateCustomDue = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !customDueForm.customerName.trim() ||
      !customDueForm.phone.trim() ||
      !customDueForm.totalDueAmount
    ) {
      toast.error(
        isBangla
          ? "গ্রাহকের নাম, ফোন এবং বকেয়া পরিমাণ আবশ্যক"
          : "Customer name, phone, and due amount are required.",
      );
      return;
    }

    const newEntry: DueReminderItem = {
      id: `due-${Date.now()}`,
      tab: "custom",
      customerName: customDueForm.customerName.trim(),
      email: customDueForm.email.trim() || "—",
      phone: customDueForm.phone.trim(),
      totalDueAmount: Number(customDueForm.totalDueAmount),
      status: "Pending",
    };

    console.log("New Custom Due Created:", newEntry);
    setDueReminders((prev) => [newEntry, ...prev]);
    setCustomDueForm({
      customerName: "",
      email: "",
      phone: "",
      totalDueAmount: "",
    });
    setCustomDueOpen(false);
    toast.success(
      isBangla ? "কাস্টম বকেয়া যুক্ত হয়েছে" : "Custom due entry added.",
    );
  };

  const invoiceCount = dueReminders.filter((d) => d.tab === "invoice").length;
  const customCount = dueReminders.filter((d) => d.tab === "custom").length;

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

      {/* ERP Tab Switcher Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60">
        <div className="flex gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab("invoice");
              setSelectedIds([]);
              setPage(1);
            }}
            className={cn(
              "pb-3 text-sm font-medium relative transition-colors cursor-pointer",
              activeTab === "invoice"
                ? "text-primary dark:text-emerald-400 font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {isBangla
              ? `ইনভয়েস বকেয়া (${invoiceCount})`
              : `Invoice Dues (${invoiceCount})`}
            {activeTab === "invoice" && (
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("custom");
              setSelectedIds([]);
              setPage(1);
            }}
            className={cn(
              "pb-3 text-sm font-medium relative transition-colors cursor-pointer",
              activeTab === "custom"
                ? "text-primary dark:text-emerald-400 font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {isBangla
              ? `কাস্টম বকেয়া (${customCount})`
              : `Custom Dues (${customCount})`}
            {activeTab === "custom" && (
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-full" />
            )}
          </button>
        </div>

        {activeTab === "custom" && (
          <Button
            type="button"
            size="sm"
            onClick={() => setCustomDueOpen(true)}
            className="mb-2 h-9 px-3.5 rounded-xl font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>
              {isBangla ? "কাস্টম বকেয়া যোগ করুন" : "Add Custom Due"}
            </span>
          </Button>
        )}
      </div>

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
              disabled={selectedIds.length === 0}
              onClick={handleBulkSend}
              className="h-10 px-4 rounded-xl font-semibold shadow-sm cursor-pointer"
            >
              <Mail className="h-4 w-4" />
              <span>
                {isBangla ? "এসএমএস পাঠান" : "Send SMS Now"}
                {selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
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
            {activeTab === "invoice"
              ? isBangla
                ? "ইনভয়েস বকেয়া তালিকা"
                : "Invoice Dues"
              : isBangla
                ? "কাস্টম বকেয়া তালিকা"
                : "Custom Dues"}
          </h2>
          <span className="text-xs font-medium text-muted-foreground dark:text-[#718296]">
            {filteredItems.length} {isBangla ? "টি রেকর্ড" : "records"}
          </span>
        </div>

        {paginatedItems.length === 0 ? (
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
              onClick={handleSingleSend}
            >
              <Mail className="h-4 w-4" />
              {isBangla ? "এখনই পাঠান" : "Send Reminder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Custom Due Modal */}
      <Dialog open={customDueOpen} onOpenChange={setCustomDueOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[500px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "নতুন কাস্টম বকেয়া" : "Add Custom Due"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "গ্রাহকের তথ্য এবং বকেয়া টাকার পরিমাণ লিখুন।"
                : "Create a custom due reminder entry outside of standard invoices."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateCustomDue} className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>{isBangla ? "গ্রাহকের নাম *" : "Customer Name *"}</Label>
              <Input
                value={customDueForm.customerName}
                onChange={(e) =>
                  setCustomDueForm((prev) => ({
                    ...prev,
                    customerName: e.target.value,
                  }))
                }
                placeholder="e.g. Rahim Store"
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{isBangla ? "ফোন নম্বর *" : "Phone *"}</Label>
                <Input
                  value={customDueForm.phone}
                  onChange={(e) =>
                    setCustomDueForm((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }))
                  }
                  placeholder="+88017..."
                  className="h-10 rounded-xl bg-background/80 border-border/60"
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  {isBangla ? "বকেয়া পরিমাণ (৳) *" : "Due Amount (৳) *"}
                </Label>
                <Input
                  type="number"
                  min="1"
                  value={customDueForm.totalDueAmount}
                  onChange={(e) =>
                    setCustomDueForm((prev) => ({
                      ...prev,
                      totalDueAmount: e.target.value,
                    }))
                  }
                  placeholder="1500"
                  className="h-10 rounded-xl bg-background/80 border-border/60"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{isBangla ? "ইমেইল (ঐচ্ছিক)" : "Email (Optional)"}</Label>
              <Input
                type="email"
                value={customDueForm.email}
                onChange={(e) =>
                  setCustomDueForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                placeholder="customer@example.com"
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl cursor-pointer"
                onClick={() => setCustomDueOpen(false)}
              >
                {isBangla ? "বাতিল" : "Cancel"}
              </Button>
              <Button type="submit" className="rounded-xl cursor-pointer">
                {isBangla ? "সংরক্ষণ করুন" : "Save Due"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
