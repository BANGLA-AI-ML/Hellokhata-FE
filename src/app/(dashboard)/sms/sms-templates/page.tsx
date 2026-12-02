"use client";

import React, { useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Info,
  FileText,
  Loader2,
} from "lucide-react";
import { PageHeader } from "@/components/common";
import { EmptyState } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { calculateSmsSegments } from "@/components/sms/SmsPhonePreview";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useCreatSmsTemplate,
  useDeleteSmsTemplate,
  useGetSmsTemplate,
  useUpdateSmsTemplate,
} from "@/hooks/api/useSMS";

interface SmsTemplate {
  id: string;
  title: string;
  message: string;
  approvedStatus?: string;
  status?: string;
  rejectionReason?: string;
  createdAt?: string;
}

interface TemplateFormData {
  title: string;
  message: string;
}

export default function SmsTemplatesPage() {
  const { isBangla } = useAppTranslation();

  // Local dummy templates list

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: templates, isLoading: isLoadingTemplates } =
    useGetSmsTemplate();

  const { mutate: createSmsTemplate, isPending: isCreatingSmsTemplate } =
    useCreatSmsTemplate();
  const { mutate: updateSmsTemplate, isPending: isUpdatingSmsTemplate } =
    useUpdateSmsTemplate();
  const { mutate: deleteSmsTemplate, isPending: isDeletingSmsTemplate } =
    useDeleteSmsTemplate();

  const isSavingTemplate = isCreatingSmsTemplate || isUpdatingSmsTemplate;

  // Add / Edit Modal & Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<SmsTemplate | null>(null);
  const [formData, setFormData] = useState<TemplateFormData>({
    title: "",
    message: "",
  });

  // Delete Confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingTpl(null);
    setFormData({ title: "", message: "" });
    setModalOpen(true);
  };

  const openEditModal = (tpl: SmsTemplate) => {
    setEditingTpl(tpl);
    setFormData({ title: tpl.title, message: tpl.message });
    setModalOpen(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formData.title.trim();
    const cleanMessage = formData.message.trim();

    if (!cleanTitle || !cleanMessage) {
      toast.error(
        isBangla
          ? "টেমপ্লেটের শিরোনাম এবং মেসেজ আবশ্যক"
          : "Template title and message are required.",
      );
      return;
    }

    const payload = { title: cleanTitle, message: cleanMessage };

    if (editingTpl) {
      updateSmsTemplate(
        { templateId: editingTpl.id, templateData: payload },
        {
          onSuccess: (data) => {
            if (data?.success) {
              toast.success(
                isBangla
                  ? "টেমপ্লেট আপডেট হয়েছে"
                  : "Template updated successfully.",
              );
            }
            setModalOpen(false);
          },
        },
      );
    } else {
      createSmsTemplate(payload, {
        onSuccess: (data) => {
          if (data?.success) {
            toast.success(
              isBangla
                ? "নতুন টেমপ্লেট যুক্ত হয়েছে"
                : "Template added successfully.",
            );
          }
          setModalOpen(false);
        },
      });
    }
  };

  const confirmDelete = () => {
    if (!deletingId) return;
    deleteSmsTemplate(deletingId, {
      onSuccess: (data) => {
        if (data?.success) {
          toast.success(
            isBangla
              ? "টেমপ্লেট সফলভাবে মুছে ফেলা হয়েছে"
              : "Template deleted successfully.",
          );
        }
        setDeletingId(null);
      },
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const insertPlaceholder = (token: string) => {
    setFormData((prev) => ({
      ...prev,
      message: `${prev.message}${prev.message && !prev.message.endsWith(" ") ? " " : ""}${token}`,
    }));
  };

  return (
    <TooltipProvider>
      <div className="space-y-6 pb-8">
        {/* ERP Page Header */}
        <PageHeader
          showBack
          title="SMS Templates"
          titleBn="এসএমএস টেমপ্লেট"
          subtitle="Manage your SMS templates"
          subtitleBn="আপনার এসএমএস টেমপ্লেট পরিচালনা করুন"
          actions={
            <Button
              onClick={openAddModal}
              className="shrink-0 h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center gap-2 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>{isBangla ? "টেমপ্লেট যোগ করুন" : "Add Template"}</span>
            </Button>
          }
        />

        {/* ERP Filters Card */}
        <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 via-card/75 to-card/60 backdrop-blur-md p-3.5 sm:p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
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
                    ? "টেমপ্লেট শিরোনাম বা মেসেজ খুঁজুন..."
                    : "Search template title or message..."
                }
                className="pl-10 h-10 w-full rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm placeholder:text-muted-foreground/60"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[170px] !h-10 rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm cursor-pointer shrink-0">
                <SelectValue
                  placeholder={isBangla ? "স্ট্যাটাস" : "All Status"}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সকল স্ট্যাটাস" : "All Status"}
                </SelectItem>
                <SelectItem value="approved">
                  {isBangla ? "অনুমোদিত" : "Approved"}
                </SelectItem>
                <SelectItem value="pending">
                  {isBangla ? "পেন্ডিং" : "Pending"}
                </SelectItem>
                <SelectItem value="rejected">
                  {isBangla ? "প্রত্যাখ্যাত" : "Rejected"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ERP Table Card */}
        <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden">
          <div className="px-4 md:px-6 py-4 border-b border-border dark:border-[#1f283c] flex items-center justify-between bg-card dark:bg-[#131823]">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-foreground dark:text-slate-100 tracking-tight">
                {isBangla ? "টেমপ্লেট তালিকা" : "Template List"}
              </h2>
              <span className="text-xs text-muted-foreground font-medium bg-muted/60 px-2.5 py-0.5 rounded-full border border-border/40">
                {isLoadingTemplates ? "..." : (templates?.length ?? 0)}{" "}
                {isBangla ? "টি টেমপ্লেট" : "templates"}
              </span>
            </div>
          </div>

          {isLoadingTemplates ? (
            <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary dark:text-emerald-400" />
              <p className="text-sm text-muted-foreground">
                {isBangla
                  ? "টেমপ্লেট লোড হচ্ছে..."
                  : "Loading SMS templates..."}
              </p>
            </div>
          ) : !templates || templates.length === 0 ? (
            <div className="w-full py-8">
              <EmptyState
                icon={<FileText className="h-8 w-8" />}
                title={
                  isBangla
                    ? "কোনো টেমপ্লেট পাওয়া যায়নি"
                    : "No SMS templates found"
                }
                description={
                  isBangla
                    ? "নতুন একটি এসএমএস টেমপ্লেট তৈরি করতে ওপরের বাটনে ক্লিক করুন"
                    : "Create your first reusable SMS template"
                }
                isBangla={isBangla}
                action={
                  <Button
                    onClick={openAddModal}
                    className="rounded-xl cursor-pointer"
                  >
                    <Plus className="h-4 w-4 mr-1.5" />
                    <span>
                      {isBangla ? "টেমপ্লেট যোগ করুন" : "Add Template"}
                    </span>
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold uppercase tracking-wider">
                    <th className="w-[72px] px-5 py-3.5 text-left align-middle whitespace-nowrap">
                      {isBangla ? "ক্রম" : "SL."}
                    </th>
                    <th className="w-[22%] min-w-[180px] px-5 py-3.5 text-left align-middle whitespace-nowrap">
                      {isBangla ? "শিরোনাম" : "Title"}
                    </th>
                    <th className="px-5 py-3.5 text-left align-middle">
                      {isBangla ? "মেসেজ" : "Message"}
                    </th>
                    <th className="w-[160px] px-5 py-3.5 text-left align-middle whitespace-nowrap">
                      {isBangla ? "স্ট্যাটাস" : "Status"}
                    </th>
                    <th className="w-[120px] px-5 py-3.5 text-right align-middle whitespace-nowrap">
                      {isBangla ? "অ্যাকশন" : "Actions"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]">
                  {templates?.length > 0 &&
                    templates?.map((tpl, index) => {
                      const slNumber = String(
                        (page - 1) * pageSize + index + 1,
                      ).padStart(2, "0");
                      const isLong = tpl.message.length > 85;
                      const expanded = !!expandedIds[tpl.id];
                      const shownText =
                        isLong && !expanded
                          ? `${tpl.message.slice(0, 85)}... `
                          : tpl.message;

                      return (
                        <tr
                          key={tpl.id}
                          className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                        >
                          <td className="w-[72px] px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                            {slNumber}
                          </td>
                          <td className="w-[22%] min-w-[180px] px-5 py-4 align-middle font-semibold text-foreground dark:text-slate-100">
                            {tpl.title}
                          </td>
                          <td className="px-5 py-4 align-middle text-muted-foreground dark:text-slate-300 leading-relaxed break-words">
                            <span>{shownText}</span>
                            {isLong && (
                              <button
                                type="button"
                                onClick={() => toggleExpand(tpl.id)}
                                className="ml-1.5 text-xs font-semibold text-primary dark:text-emerald-400 underline underline-offset-2 whitespace-nowrap cursor-pointer"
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
                          <td className="w-[160px] px-5 py-4 align-middle whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold",
                                  tpl.approvedStatus === "Approved" &&
                                    "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                                  tpl.approvedStatus === "Pending" &&
                                    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                                  tpl.approvedStatus === "Rejected" &&
                                    "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    tpl.approvedStatus === "Approved" &&
                                      "bg-emerald-500",
                                    tpl.approvedStatus === "Pending" &&
                                      "bg-amber-500",
                                    tpl.approvedStatus === "Rejected" &&
                                      "bg-rose-500",
                                  )}
                                />
                                {tpl.approvedStatus}
                              </span>

                              {tpl.approvedStatus === "Rejected" &&
                                tpl.rejectionReason && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button
                                        type="button"
                                        aria-label="Rejection reason"
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
                                      >
                                        <Info className="h-3 w-3" />
                                      </button>
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-[280px] text-xs leading-relaxed">
                                      {tpl.rejectionReason}
                                    </TooltipContent>
                                  </Tooltip>
                                )}
                            </div>
                          </td>
                          <td className="w-[120px] px-5 py-4 align-middle text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isSavingTemplate || isDeletingSmsTemplate}
                                onClick={() => openEditModal(tpl)}
                                title={isBangla ? "সম্পাদনা" : "Edit"}
                                className="h-8 w-8 rounded-lg border border-primary/30 bg-primary/10 text-primary dark:text-emerald-400 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isDeletingSmsTemplate || isSavingTemplate}
                                onClick={() => setDeletingId(tpl.id)}
                                title={isBangla ? "মুছুন" : "Delete"}
                                className="h-8 w-8 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer"
                              >
                                {isDeletingSmsTemplate &&
                                deletingId === tpl.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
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

        {/* Wide Add / Edit Template Modal */}
        <Dialog
          open={modalOpen}
          onOpenChange={(open) => {
            if (!isSavingTemplate) setModalOpen(open);
          }}
        >
          <DialogContent className="w-[95vw] sm:max-w-[680px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
            <DialogHeader>
              <DialogTitle>
                {editingTpl
                  ? isBangla
                    ? "টেমপ্লেট সম্পাদনা করুন"
                    : "Edit SMS Template"
                  : isBangla
                    ? "নতুন এসএমএস টেমপ্লেট"
                    : "Add SMS Template"}
              </DialogTitle>
              <DialogDescription>
                {isBangla
                  ? "দ্রুত এসএমএস পাঠানোর জন্য পুনরায় ব্যবহারযোগ্য টেমপ্লেট তৈরি করুন।"
                  : "Create reusable SMS templates for quick send, group campaigns, and due reminders."}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveTemplate} className="space-y-4 py-1">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-title">
                  {isBangla ? "শিরোনাম *" : "Template Title *"}
                </Label>
                <Input
                  id="tpl-title"
                  disabled={isSavingTemplate}
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Monthly Due Reminder"
                  className="h-10 rounded-xl bg-background/80 border-border/60"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="tpl-msg">
                    {isBangla ? "মেসেজ বডি *" : "Message Content *"}
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {formData.message.trim().length} chars ·{" "}
                    {calculateSmsSegments(formData.message)} SMS
                  </span>
                </div>
                <Textarea
                  id="tpl-msg"
                  rows={5}
                  disabled={isSavingTemplate}
                  value={formData.message}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      message: e.target.value,
                    }))
                  }
                  placeholder="Write your template message..."
                  className="rounded-xl bg-background/80 border-border/60 text-sm resize-none"
                />

                {/* Quick Variable Chips */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-muted-foreground mr-1">
                    {isBangla ? "ভেরিয়েবল:" : "Variables:"}
                  </span>
                  {["{customer_name}", "{amount}", "{invoice_no}"].map(
                    (token) => (
                      <button
                        key={token}
                        type="button"
                        disabled={isSavingTemplate}
                        onClick={() => insertPlaceholder(token)}
                        className="rounded-lg border border-border/70 bg-muted/50 px-2.5 py-0.5 text-[11px] font-mono text-foreground hover:bg-primary/10 hover:text-primary dark:hover:text-emerald-400 transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {token}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSavingTemplate}
                  className="rounded-xl cursor-pointer"
                  onClick={() => setModalOpen(false)}
                >
                  {isBangla ? "বাতিল" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingTemplate}
                  className="rounded-xl cursor-pointer"
                >
                  {editingTpl ? (
                    isUpdatingSmsTemplate ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{isBangla ? "আপডেট হচ্ছে..." : "Updating..."}</span>
                      </>
                    ) : isBangla ? (
                      "আপডেট করুন"
                    ) : (
                      "Update Template"
                    )
                  ) : isCreatingSmsTemplate ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{isBangla ? "সংরক্ষণ হচ্ছে..." : "Saving..."}</span>
                    </>
                  ) : isBangla ? (
                    "সংরক্ষণ করুন"
                  ) : (
                    "Save Template"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog
          open={!!deletingId}
          onOpenChange={(open) => {
            if (!open && !isDeletingSmsTemplate) setDeletingId(null);
          }}
        >
          <AlertDialogContent className="w-[95vw] sm:max-w-[460px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {isBangla ? "টেমপ্লেট মুছে ফেলবেন?" : "Delete Template?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {isBangla
                  ? "এই এসএমএস টেমপ্লেটটি স্থায়ীভাবে মুছে ফেলা হবে।"
                  : "This SMS template will be permanently deleted."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                disabled={isDeletingSmsTemplate}
                className="rounded-xl cursor-pointer"
              >
                {isBangla ? "বাতিল" : "Cancel"}
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={isDeletingSmsTemplate}
                onClick={(e) => {
                  e.preventDefault();
                  confirmDelete();
                }}
                className="rounded-xl bg-rose-600 text-white hover:bg-rose-700 cursor-pointer flex items-center gap-2"
              >
                {isDeletingSmsTemplate ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{isBangla ? "মুছে ফেলা হচ্ছে..." : "Deleting..."}</span>
                  </>
                ) : isBangla ? (
                  "মুছে ফেলুন"
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
