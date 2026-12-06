"use client";

import React, { useState } from "react";
import { PenLine, Mail, CalendarClock, Loader2 } from "lucide-react";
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
import { SmsBalancePill } from "@/components/sms/SmsBalancePill";
import {
  SmsPhonePreview,
  calculateSmsSegments,
} from "@/components/sms/SmsPhonePreview";
import { toast } from "sonner";
import {
  useGetSmsGroups,
  useGetSmsTemplate,
  useSendGroupSms,
} from "@/hooks/api/useSMS";

interface SmsGroup {
  id: string;
  groupName?: string;
  name?: string;
  recipientsCount?: number;
  createdAt?: string;
}

interface SmsTemplate {
  id: string;
  title: string;
  message: string;
  approvedStatus?: string;
  status?: string;
  createdAt?: string;
}

export default function GroupSendPage() {
  const { isBangla } = useAppTranslation();

  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [message, setMessage] = useState<string>("");

  // Schedule Modal State
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");

  // API hooks
  const { mutate: sendGroupSms, isPending: isSendingGroupSms } =
    useSendGroupSms();
  const { data: smsGroups = [], isLoading: isLoadingGroups } =
    useGetSmsGroups();
  const { data: smsTemplates = [], isLoading: isLoadingTemplates } =
    useGetSmsTemplate();

  const availableGroups: SmsGroup[] = Array.isArray(smsGroups) ? smsGroups : [];
  const availableTemplates: SmsTemplate[] = Array.isArray(smsTemplates)
    ? smsTemplates
    : [];

  const selectedGroup = availableGroups.find((g) => g.id === selectedGroupId);
  const recipientsCount = selectedGroup?.recipientsCount ?? 0;

  const segments = calculateSmsSegments(message);
  const smsCharge = recipientsCount * segments;
  const canSend = !!selectedGroupId && !!selectedTemplateId;

  const handleTemplateChange = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = availableTemplates.find((t) => t.id === tplId);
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

    const payload: {
      groupId: string;
      templateId: string;
      scheduledAt?: string;
    } = {
      groupId: selectedGroupId,
      templateId: selectedTemplateId,
      ...(scheduledAt ? { scheduledAt } : {}),
    };

    sendGroupSms(payload, {
      onSuccess: (data) => {
        if (data?.success) {
          toast.success(
            scheduledAt
              ? isBangla
                ? "গ্রুপ এসএমএস সফলভাবে শিডিউল করা হয়েছে"
                : `Scheduled group SMS for ${recipientsCount} recipient(s) (${smsCharge} SMS).`
              : isBangla
                ? `${recipientsCount} জন গ্রুপ সদস্যকে এসএমএস পাঠানো হয়েছে`
                : `Dispatched SMS to ${recipientsCount} recipient(s) (${smsCharge} SMS).`,
          );
        }
        setSelectedGroupId("");
        setSelectedTemplateId("");
        setMessage("");
        setScheduleDate("");
        setScheduleTime("");
        setScheduleOpen(false);
      },
    });
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="Group Send"
        titleBn="গ্রুপ সেন্ড"
        subtitle="Broadcast SMS campaigns to your contact groups"
        subtitleBn="আপনার কন্টাক্ট গ্রুপে একসাথে এসএমএস ক্যাম্পেইন পাঠান"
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
            {/* Choose Group */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">
                {isBangla ? "গ্রুপ নির্বাচন করুন" : "Choose Group"}
              </Label>
              <Select
                value={selectedGroupId || undefined}
                onValueChange={setSelectedGroupId}
              >
                <SelectTrigger className="w-full !h-10 rounded-xl bg-background/80 hover:bg-background border-border/60 text-sm cursor-pointer">
                  <SelectValue
                    placeholder={
                      isBangla ? "গ্রুপ নির্বাচন করুন" : "Choose Group"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingGroups ? (
                    <div className="py-3 text-center text-xs text-muted-foreground">
                      {isBangla ? "গ্রুপ লোড হচ্ছে..." : "Loading groups..."}
                    </div>
                  ) : availableGroups.length === 0 ? (
                    <div className="py-3 text-center text-xs text-muted-foreground">
                      {isBangla
                        ? "কোনো গ্রুপ পাওয়া যায়নি"
                        : "No SMS groups available."}
                    </div>
                  ) : (
                    availableGroups.map((grp) => (
                      <SelectItem key={grp.id} value={grp.id}>
                        {grp.groupName || grp.name || "—"}{" "}
                        <span className="text-xs text-muted-foreground">
                          ({grp.recipientsCount ?? 0}{" "}
                          {isBangla ? "জন" : "recipients"})
                        </span>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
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
                disabled={!canSend || isSendingGroupSms}
                onClick={() => executeGroupSend()}
                className="h-10 px-5 rounded-xl font-semibold shadow-sm cursor-pointer"
              >
                {isSendingGroupSms ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                <span>
                  {isSendingGroupSms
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
                disabled={!canSend || isSendingGroupSms}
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
      <Dialog
        open={scheduleOpen}
        onOpenChange={(open) => {
          if (!isSendingGroupSms) setScheduleOpen(open);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[480px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {isBangla ? "গ্রুপ এসএমএস শিডিউল করুন" : "Schedule Group SMS"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "নির্বাচিত গ্রুপে এসএমএস পাঠানোর তারিখ ও সময় নির্ধারণ করুন।"
                : "Set the delivery date and time for all recipients in the selected group."}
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
                disabled={isSendingGroupSms}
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
                disabled={isSendingGroupSms}
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={isSendingGroupSms}
              className="rounded-xl cursor-pointer"
              onClick={() => setScheduleOpen(false)}
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              disabled={isSendingGroupSms}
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
                const isoScheduledAt = new Date(
                  `${scheduleDate}T${scheduleTime}`,
                ).toISOString();
                executeGroupSend(isoScheduledAt);
              }}
            >
              {isSendingGroupSms ? (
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
