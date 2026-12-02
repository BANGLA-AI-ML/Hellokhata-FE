"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PenLine,
  Mail,
  CalendarClock,
  ChevronDown,
  X,
  Check,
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
import {
  SmsBalancePill,
  SmsPhonePreview,
  DUMMY_GROUPS,
  DUMMY_TEMPLATES,
  calculateSmsSegments,
  type SmsRecipientMember,
} from "@/components/sms";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function GroupSendPage() {
  const { isBangla } = useAppTranslation();

  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [groupDropdownOpen, setGroupDropdownOpen] = useState(false);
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
        setGroupDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const approvedTemplates = useMemo(
    () => DUMMY_TEMPLATES.filter((t) => t.status === "Approved"),
    [],
  );

  const uniqueRecipients = useMemo<SmsRecipientMember[]>(() => {
    const map = new Map<string, SmsRecipientMember>();
    DUMMY_GROUPS.filter((g) => selectedGroupIds.includes(g.id)).forEach(
      (group) => {
        group.members.forEach((member) => {
          if (!map.has(member.phone)) {
            map.set(member.phone, member);
          }
        });
      },
    );
    return Array.from(map.values());
  }, [selectedGroupIds]);

  const segments = calculateSmsSegments(message);
  const smsCharge = uniqueRecipients.length * segments;
  const canSend = uniqueRecipients.length > 0 && message.trim().length > 0;

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
    );
  };

  const removeGroup = (groupId: string) => {
    setSelectedGroupIds((prev) => prev.filter((id) => id !== groupId));
  };

  const handleTemplateChange = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = approvedTemplates.find((t) => t.id === tplId);
    if (tpl) setMessage(tpl.message);
  };

  const executeGroupSend = (scheduledAt?: string) => {
    if (!canSend) {
      toast.error(
        isBangla
          ? "গ্রুপ এবং টেমপ্লেট নির্বাচন করুন"
          : "Please choose a group and select a template.",
      );
      return;
    }

    const payload = {
      groupIds: selectedGroupIds,
      recipientsCount: uniqueRecipients.length,
      templateId: selectedTemplateId || null,
      message: message.trim(),
      smsCharge,
      scheduledAt: scheduledAt || null,
    };
    console.log("Group Send SMS Payload:", payload);

    toast.success(
      scheduledAt
        ? isBangla
          ? "গ্রুপ এসএমএস শিডিউল করা হয়েছে"
          : `Scheduled group SMS for ${uniqueRecipients.length} recipients (${smsCharge} SMS).`
        : isBangla
          ? `${uniqueRecipients.length} জন গ্রুপ সদস্যকে এসএমএস পাঠানো হয়েছে`
          : `Dispatched SMS to ${uniqueRecipients.length} recipients across ${selectedGroupIds.length} group(s).`,
    );

    setSelectedGroupIds([]);
    setSelectedTemplateId("");
    setMessage("");
    setScheduleOpen(false);
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="Group Send"
        titleBn="গ্রুপ সেন্ড"
        subtitle="Broadcast SMS campaigns to one or multiple contact groups"
        subtitleBn="একাধিক কন্টাক্ট গ্রুপে একসাথে এসএমএস ক্যাম্পেইন পাঠান"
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
            {/* Choose Groups */}
            <div className="space-y-2" ref={dropdownRef}>
              <Label className="text-sm font-medium text-foreground">
                {isBangla ? "গ্রুপ নির্বাচন করুন" : "Choose Groups"}
              </Label>

              <div className="relative">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setGroupDropdownOpen((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setGroupDropdownOpen((prev) => !prev);
                    }
                  }}
                  className={cn(
                    "flex min-h-10 w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/80 hover:bg-background px-3.5 py-2 pr-10 text-sm shadow-xs transition-all cursor-pointer",
                    groupDropdownOpen &&
                      "border-primary ring-2 ring-primary/20",
                  )}
                >
                  {selectedGroupIds.length === 0 ? (
                    <span className="text-muted-foreground">
                      {isBangla ? "গ্রুপ নির্বাচন করুন" : "Choose Groups"}
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedGroupIds.map((id) => {
                        const grp = DUMMY_GROUPS.find((g) => g.id === id);
                        if (!grp) return null;
                        return (
                          <span
                            key={grp.id}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary dark:text-emerald-400"
                          >
                            <span>
                              {grp.name} ({grp.members.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => removeGroup(grp.id)}
                              className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <ChevronDown
                    className={cn(
                      "pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground opacity-60 transition-transform",
                      groupDropdownOpen && "rotate-180",
                    )}
                  />
                </div>

                {groupDropdownOpen && (
                  <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-border dark:border-[#1e2738] bg-popover text-popover-foreground p-2 shadow-xl">
                    <div className="max-h-48 overflow-y-auto space-y-0.5">
                      {DUMMY_GROUPS.length === 0 ? (
                        <p className="w-full py-3 text-center text-xs text-muted-foreground">
                          {isBangla
                            ? "কোনো গ্রুপ পাওয়া যায়নি"
                            : "No SMS groups available."}
                        </p>
                      ) : (
                        DUMMY_GROUPS.map((grp) => {
                          const selected = selectedGroupIds.includes(grp.id);
                          return (
                            <button
                              key={grp.id}
                              type="button"
                              onClick={() => toggleGroup(grp.id)}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition cursor-pointer",
                                selected
                                  ? "bg-primary/10 text-primary dark:text-emerald-400 font-medium"
                                  : "text-foreground hover:bg-accent",
                              )}
                            >
                              <span>
                                {grp.name}{" "}
                                <span className="text-xs text-muted-foreground">
                                  ({grp.members.length}{" "}
                                  {isBangla ? "জন" : "recipients"})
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
                  {approvedTemplates.map((tpl) => (
                    <SelectItem key={tpl.id} value={tpl.id}>
                      {tpl.title}
                    </SelectItem>
                  ))}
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
                disabled={!canSend}
                onClick={() => executeGroupSend()}
                className="h-10 px-5 rounded-xl font-semibold shadow-sm cursor-pointer"
              >
                <Mail className="h-4 w-4" />
                <span>{isBangla ? "এখনই পাঠান" : "Send Now"}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={!canSend}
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
            onQuickSendClick={() => executeGroupSend()}
          />
        </div>
      </div>

      {/* Schedule Send Modal */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[480px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "গ্রুপ এসএমএস শিডিউল করুন" : "Schedule Group SMS"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "নির্বাচিত গ্রুপে এসএমএস পাঠানোর তারিখ ও সময় নির্ধারণ করুন।"
                : "Set the delivery date and time for all recipients in the selected group(s)."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="grp-sched-date">
                {isBangla ? "তারিখ" : "Date"}
              </Label>
              <Input
                id="grp-sched-date"
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grp-sched-time">
                {isBangla ? "সময়" : "Time"}
              </Label>
              <Input
                id="grp-sched-time"
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl cursor-pointer"
              onClick={() => setScheduleOpen(false)}
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              className="rounded-xl cursor-pointer"
              onClick={() => {
                if (!scheduleDate || !scheduleTime) {
                  toast.error(
                    isBangla
                      ? "তারিখ এবং সময় নির্বাচন করুন"
                      : "Please select both date and time.",
                  );
                  return;
                }
                executeGroupSend(`${scheduleDate} ${scheduleTime}`);
              }}
            >
              {isBangla ? "শিডিউল নিশ্চিত করুন" : "Confirm Schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
