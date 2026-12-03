"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PenLine,
  Mail,
  CalendarClock,
  ChevronDown,
  X,
  Check,
  Search,
  Loader2,
} from "lucide-react";
import { PageHeader } from "@/components/common";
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
import { useParties } from "@/hooks/api/useParties";
import { useGetSmsTemplate, useQuickSendSms } from "@/hooks/api/useSMS";
import { SmsBalancePill } from "@/components/sms/SmsBalancePill";
import {
  SmsPhonePreview,
  calculateSmsSegments,
} from "@/components/sms/SmsPhonePreview";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface SmsRecipientMember {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

interface SmsTemplate {
  id: string;
  title: string;
  message: string;
  approvedStatus?: string;
  status?: string;
  createdAt?: string;
}

const MOCK_CUSTOMERS: SmsRecipientMember[] = [
  { id: "c-1", name: "Rahim Uddin", phone: "+8801711223344" },
  { id: "c-2", name: "Karim Traders", phone: "+8801812334455" },
  { id: "c-3", name: "Nusrat Jahan", phone: "+8801915667788" },
  { id: "c-4", name: "Bismillah Store", phone: "+8801610998877" },
  { id: "c-5", name: "Salma Begum", phone: "+8801914556677" },
];

export default function QuickSendPage() {
  const { isBangla } = useAppTranslation();
  const { data: partiesData } = useParties({ type: "customer", limit: 50 });
  const { data: templates = [], isLoading: isLoadingTemplates } =
    useGetSmsTemplate();
  const { mutate: sendQuickSms, isPending: isSendingSms } = useQuickSendSms();

  const [selectedRecipients, setSelectedRecipients] = useState<
    SmsRecipientMember[]
  >([]);
  const [recipientDropdownOpen, setRecipientDropdownOpen] = useState(false);
  const [recipientSearch, setRecipientSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [message, setMessage] = useState<string>("");

  // Schedule Modal State
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setRecipientDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const availableCustomers = useMemo<SmsRecipientMember[]>(() => {
    const apiItems: any[] = Array.isArray(partiesData)
      ? partiesData
      : (partiesData as any)?.items || (partiesData as any)?.parties || [];

    if (apiItems.length > 0) {
      const mapped = apiItems
        .filter((p) => p.phone || p.mobile)
        .map((p) => ({
          id: String(p.id || p._id),
          name: p.name || "Customer",
          phone: p.phone || p.mobile,
        }));
      if (mapped.length > 0) return mapped;
    }
    return MOCK_CUSTOMERS;
  }, [partiesData]);

  const filteredCustomers = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return availableCustomers;
    return availableCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q),
    );
  }, [availableCustomers, recipientSearch]);

  const availableTemplates: SmsTemplate[] = Array.isArray(templates)
    ? templates
    : [];

  const segments = calculateSmsSegments(message);
  const smsCharge = selectedRecipients.length * segments;
  const canSend = selectedRecipients.length > 0 && !!selectedTemplateId;

  const toggleRecipient = (customer: SmsRecipientMember) => {
    setSelectedRecipients((prev) =>
      prev.some((r) => r.phone === customer.phone)
        ? prev.filter((r) => r.phone !== customer.phone)
        : [...prev, customer],
    );
  };

  const handleAddTypedPhone = () => {
    const cleaned = recipientSearch.trim();
    if (!/^[+0-9]{10,15}$/.test(cleaned.replace(/[\s-]/g, ""))) return;
    if (!selectedRecipients.some((r) => r.phone === cleaned)) {
      setSelectedRecipients((prev) => [
        ...prev,
        { id: `custom-${Date.now()}`, name: cleaned, phone: cleaned },
      ]);
    }
    setRecipientSearch("");
  };

  const removeRecipient = (phone: string) => {
    setSelectedRecipients((prev) => prev.filter((r) => r.phone !== phone));
  };

  const handleTemplateChange = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = availableTemplates.find((t) => t.id === tplId);
    if (tpl) {
      setMessage(tpl.message);
    }
  };

  const executeSend = (scheduledAt?: string) => {
    if (!canSend) {
      toast.error(
        isBangla
          ? "প্রাপক এবং টেমপ্লেট নির্বাচন করুন"
          : "Please choose a recipient and select a template.",
      );
      return;
    }

    const payload: {
      phoneNumbers: string[];
      templateId: string;
      scheduledAt?: string;
    } = {
      phoneNumbers: selectedRecipients.map((r) => r.phone),
      templateId: selectedTemplateId,
      ...(scheduledAt ? { scheduledAt } : {}),
    };

    sendQuickSms(payload, {
      onSuccess: (data) => {
        if (data?.success) {
          toast.success(
            scheduledAt
              ? isBangla
                ? "এসএমএস সফলভাবে শিডিউল করা হয়েছে"
                : `Scheduled ${smsCharge} SMS successfully.`
              : isBangla
                ? `${selectedRecipients.length} জন প্রাপককে এসএমএস পাঠানো হয়েছে`
                : `Sent SMS to ${selectedRecipients.length} recipient(s) (${smsCharge} SMS).`,
          );
        }
        setSelectedRecipients([]);
        setSelectedTemplateId("");
        setMessage("");
        setScheduleDate("");
        setScheduleTime("");
        setScheduleOpen(false);
      },
    });
  };

  const canAddCustomNumber =
    /^[+0-9]{10,15}$/.test(recipientSearch.trim().replace(/[\s-]/g, "")) &&
    !availableCustomers.some((c) => c.phone === recipientSearch.trim());

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="Quick Send"
        titleBn="কুইক সেন্ড"
        subtitle="Send instant or scheduled SMS to individual customers"
        subtitleBn="যেকোনো গ্রাহককে তাৎক্ষণিক বা শিডিউল এসএমএস পাঠান"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Card: Compose New Message */}
        <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] p-6 shadow-sm dark:shadow-xl lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border dark:border-[#1f283c] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-emerald-400">
                <PenLine className="h-4 w-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                {isBangla ? "নতুন মেসেজ লিখুন" : "Compose New Message"}
              </h2>
            </div>

            <SmsBalancePill />
          </div>

          <div className="mt-6 space-y-5">
            {/* Choose Recipient */}
            <div className="space-y-2" ref={dropdownRef}>
              <Label className="text-sm font-medium text-foreground">
                {isBangla ? "প্রাপক নির্বাচন করুন" : "Choose Recipient"}
              </Label>

              <div className="relative">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setRecipientDropdownOpen((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setRecipientDropdownOpen((prev) => !prev);
                    }
                  }}
                  className={cn(
                    "flex min-h-10 w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/80 hover:bg-background px-3.5 py-2 pr-10 text-sm shadow-xs transition-all cursor-pointer",
                    recipientDropdownOpen &&
                      "border-primary ring-2 ring-primary/20",
                  )}
                >
                  {selectedRecipients.length === 0 ? (
                    <span className="text-muted-foreground">
                      {isBangla ? "প্রাপক নির্বাচন করুন" : "Choose Recipient"}
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRecipients.map((r) => (
                        <span
                          key={r.phone}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary dark:text-emerald-400"
                        >
                          <span>
                            {r.name !== r.phone
                              ? `${r.name} (${r.phone})`
                              : r.phone}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeRecipient(r.phone)}
                            className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <ChevronDown
                    className={cn(
                      "pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground opacity-60 transition-transform",
                      recipientDropdownOpen && "rotate-180",
                    )}
                  />
                </div>

                {recipientDropdownOpen && (
                  <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-border dark:border-[#1e2738] bg-popover text-popover-foreground p-2 shadow-xl">
                    <div className="relative mb-2">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        type="text"
                        value={recipientSearch}
                        onChange={(e) => setRecipientSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && canAddCustomNumber) {
                            e.preventDefault();
                            handleAddTypedPhone();
                          }
                        }}
                        placeholder={
                          isBangla
                            ? "নাম বা মোবাইল নম্বর খুঁজুন..."
                            : "Search name or type phone number..."
                        }
                        className="h-9 pl-9 rounded-lg bg-background/80 border-border/60 text-xs"
                      />
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-0.5">
                      {canAddCustomNumber && (
                        <button
                          type="button"
                          onClick={handleAddTypedPhone}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-primary dark:text-emerald-400 hover:bg-primary/10 cursor-pointer"
                        >
                          <span>
                            {isBangla ? "নম্বর যোগ করুন:" : "Add phone:"}{" "}
                            {recipientSearch.trim()}
                          </span>
                        </button>
                      )}

                      {filteredCustomers.length === 0 && !canAddCustomNumber ? (
                        <p className="w-full py-3 text-center text-xs text-muted-foreground">
                          {isBangla
                            ? "কোনো প্রাপক পাওয়া যায়নি"
                            : "No recipients found."}
                        </p>
                      ) : (
                        filteredCustomers.map((customer) => {
                          const selected = selectedRecipients.some(
                            (r) => r.phone === customer.phone,
                          );
                          return (
                            <button
                              key={customer.id}
                              type="button"
                              onClick={() => toggleRecipient(customer)}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition cursor-pointer",
                                selected
                                  ? "bg-primary/10 text-primary dark:text-emerald-400 font-medium"
                                  : "text-foreground hover:bg-accent",
                              )}
                            >
                              <span>
                                {customer.name}{" "}
                                <span className="text-xs text-muted-foreground font-mono">
                                  ({customer.phone})
                                </span>
                              </span>
                              {selected && <Check className="h-3.5 w-3.5" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Select Template */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">
                {isBangla ? "টেমপ্লেট নির্বাচন করুন" : "Select Template"}
              </Label>
              <Select
                value={selectedTemplateId || undefined}
                onValueChange={handleTemplateChange}
              >
                <SelectTrigger className="w-full !h-10 rounded-xl bg-background/80 hover:bg-background border-border/60 text-sm cursor-pointer">
                  <SelectValue
                    placeholder={
                      isBangla ? "টেমপ্লেট নির্বাচন করুন" : "Select Template"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingTemplates ? (
                    <div className="py-3 text-center text-xs text-muted-foreground">
                      {isBangla
                        ? "টেমপ্লেট লোড হচ্ছে..."
                        : "Loading templates..."}
                    </div>
                  ) : availableTemplates.length === 0 ? (
                    <div className="py-3 text-center text-xs text-muted-foreground">
                      {isBangla
                        ? "কোনো টেমপ্লেট পাওয়া যায়নি"
                        : "No templates found."}
                    </div>
                  ) : (
                    availableTemplates.map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {tpl.title}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* SMS Charge Now */}
            <div className="pt-1">
              <p className="text-sm font-semibold text-foreground">
                {isBangla ? "এসএমএস চার্জ:" : "SMS Charge Now:"}{" "}
                <span className="text-primary dark:text-emerald-400 font-bold">
                  {smsCharge} SMS
                </span>
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="button"
                disabled={!canSend || isSendingSms}
                onClick={() => executeSend()}
                className="h-10 px-5 rounded-xl font-semibold shadow-sm cursor-pointer"
              >
                {isSendingSms ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                <span>
                  {isSendingSms
                    ? isBangla
                      ? "পাঠানো হচ্ছে..."
                      : "Sending..."
                    : isBangla
                      ? "এখনই পাঠান"
                      : "Send Now"}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={!canSend || isSendingSms}
                onClick={() => setScheduleOpen(true)}
                className="h-10 px-5 rounded-xl font-semibold border-border/80 hover:bg-muted/80 hover:border-primary/40 cursor-pointer"
              >
                <CalendarClock className="h-4 w-4 text-primary dark:text-emerald-400" />
                <span>{isBangla ? "শিডিউল পাঠান" : "Schedule Send"}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Mobile Mockup */}
        <div className="lg:col-span-5 flex justify-center">
          <SmsPhonePreview
            message={message}
            onMessageChange={setMessage}
            onQuickSendClick={() => executeSend()}
          />
        </div>
      </div>

      {/* Schedule Send Modal */}
      <Dialog
        open={scheduleOpen}
        onOpenChange={(open) => {
          if (!isSendingSms) setScheduleOpen(open);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[480px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "এসএমএস শিডিউল করুন" : "Schedule SMS Delivery"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "নির্দিষ্ট তারিখ ও সময়ে স্বয়ংক্রিয়ভাবে এসএমএস পাঠানোর সময় নির্ধারণ করুন।"
                : "Choose the date and time when this SMS should be dispatched."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="sched-date">{isBangla ? "তারিখ" : "Date"}</Label>
              <Input
                id="sched-date"
                type="date"
                disabled={isSendingSms}
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sched-time">{isBangla ? "সময়" : "Time"}</Label>
              <Input
                id="sched-time"
                type="time"
                disabled={isSendingSms}
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={isSendingSms}
              className="rounded-xl cursor-pointer"
              onClick={() => setScheduleOpen(false)}
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              disabled={isSendingSms}
              className="rounded-xl cursor-pointer"
              onClick={() => {
                if (!scheduleDate || !scheduleTime) {
                  toast.error(
                    isBangla
                      ? "তারিখ এবং সময় নির্বাচন করুন"
                      : "Please pick both date and time.",
                  );
                  return;
                }
                const isoScheduledAt = new Date(
                  `${scheduleDate}T${scheduleTime}`,
                ).toISOString();
                executeSend(isoScheduledAt);
              }}
            >
              {isSendingSms ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {isBangla ? "শিডিউল হচ্ছে..." : "Scheduling..."}
                  </span>
                </>
              ) : isBangla ? (
                "শিডিউল নিশ্চিত করুন"
              ) : (
                "Confirm Schedule"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
