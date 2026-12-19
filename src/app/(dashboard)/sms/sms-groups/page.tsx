"use client";

import React, { useState } from "react";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Users,
  X,
  ChevronDown,
  Check,
  Loader2,
} from "lucide-react";
import { PageHeader } from "@/components/common";
import { Badge, EmptyState } from "@/components/ui/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { toast } from "sonner";
import {
  useCreateSmsGroup,
  useDeleteSmsGroup,
  useGetSmsGroups,
  useGetSmsGroupsById,
  useUpdateSmsGroup,
} from "@/hooks/api/useSMS";
import { useParties } from "@/hooks/api/useParties";
import { cn } from "@/lib/utils";

interface SmsRecipientMember {
  id: string;
  name: string;
  phone: string;
  email?: string;
  partyType?: string;
}

interface SmsGroupRecipientApi {
  id: string;
  recipientNumber: string;
  recipientName: string;
}

interface SmsGroup {
  id: string;
  groupName: string;
  name?: string;
  recipientsCount?: number;
  recipients?: SmsGroupRecipientApi[];
  createdAt?: string;
  updatedAt?: string;
}

export default function SmsGroupsPage() {
  const { isBangla } = useAppTranslation();

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState<SmsRecipientMember[] | null>(null);

  // Recipient Dropdown State
  const [recipientDropdownOpen, setRecipientDropdownOpen] = useState(false);
  const [partySearch, setPartySearch] = useState("");

  // API hooks
  const { data: customers = [], isLoading: isLoadingParties } = useParties({
    type: "customer",
    search: partySearch.trim() || undefined,
  });

  const { data: groups = [], isLoading: isLoadingGroups } = useGetSmsGroups();

  const { data: groupByid, isLoading: isLoadingGroupById } =
    useGetSmsGroupsById(editingGroupId as string, {
      enabled: !!editingGroupId,
    });

  const { mutate: createGroup, isPending: isCreatingGroup } =
    useCreateSmsGroup();
  const { mutate: updateGroup, isPending: isUpdatingGroup } =
    useUpdateSmsGroup();
  const { mutate: deleteGroup, isPending: isDeletingGroup } =
    useDeleteSmsGroup();

  const isSavingGroup = isCreatingGroup || isUpdatingGroup;

  // View Modal
  const [viewingGroup, setViewingGroup] = useState<SmsGroup | null>(null);
  const { data: viewingGroupData, isLoading: isLoadingViewingGroup } =
    useGetSmsGroupsById(viewingGroup?.id as string, {
      enabled: !!viewingGroup?.id,
    });

  // Delete Confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Direct default recipients from groupByid when editing (until user modifies state)
  const defaultEditMembers: SmsRecipientMember[] = editingGroupId
    ? (groupByid?.recipients || []).map((r: SmsGroupRecipientApi) => ({
        id: r.id,
        name: r.recipientName || r.recipientNumber,
        phone: r.recipientNumber,
      }))
    : [];

  const activeMembers: SmsRecipientMember[] = members ?? defaultEditMembers;

  const openCreateModal = () => {
    setEditingGroupId(null);
    setGroupName("");
    setMembers([]);
    setPartySearch("");
    setRecipientDropdownOpen(false);
    setFormOpen(true);
  };

  const openEditModal = (group: SmsGroup) => {
    setEditingGroupId(group.id);
    setGroupName(group.groupName || "");
    setMembers(null);
    setPartySearch("");
    setRecipientDropdownOpen(false);
    setFormOpen(true);
  };

  const toggleRecipientMember = (party: any) => {
    const current = members ?? defaultEditMembers;
    const partyPhone = String(party.phone || party.mobile || "");
    const exists = current.some(
      (m) => m.id === party.id || m.phone === partyPhone,
    );

    if (exists) {
      setMembers(
        current.filter((m) => m.id !== party.id && m.phone !== partyPhone),
      );
    } else {
      setMembers([
        ...current,
        {
          id: String(party.id),
          name: party.name || partyPhone,
          phone: partyPhone,
          email: party.email,
          partyType: party.type || party.partyType,
        },
      ]);
    }
  };

  const handleRemoveMember = (id: string) => {
    const current = members ?? defaultEditMembers;
    setMembers(current.filter((m) => m.id !== id));
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanGroupName = (groupName || groupByid?.groupName || "").trim();

    if (!cleanGroupName) {
      toast.error(isBangla ? "গ্রুপের নাম আবশ্যক" : "Group name is required.");
      return;
    }
    if (activeMembers.length === 0) {
      toast.error(
        isBangla
          ? "কমপক্ষে ১ জন প্রাপক যুক্ত করুন"
          : "Please add at least one recipient to the group.",
      );
      return;
    }

    const payload = {
      groupName: cleanGroupName,
      phoneNumbers: activeMembers.map((m) => m.phone),
    };

    if (editingGroupId) {
      updateGroup(
        { groupId: editingGroupId, groupData: payload },
        {
          onSuccess: (data) => {
            if (data?.success) {
              toast.success(
                isBangla
                  ? "গ্রুপ আপডেট করা হয়েছে"
                  : "Group updated successfully.",
              );
            }
            setFormOpen(false);
            setEditingGroupId(null);
          },
        },
      );
    } else {
      createGroup(payload, {
        onSuccess: (data) => {
          if (data?.success) {
            toast.success(
              isBangla
                ? "নতুন গ্রুপ তৈরি হয়েছে"
                : "Group created successfully.",
            );
          }
          setFormOpen(false);
        },
      });
    }
  };

  const confirmDelete = () => {
    if (!deletingId) return;
    deleteGroup(deletingId, {
      onSuccess: (data) => {
        if (data?.success) {
          toast.success(
            isBangla ? "গ্রুপ মুছে ফেলা হয়েছে" : "Group deleted successfully.",
          );
        }
        setDeletingId(null);
      },
    });
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        showBack
        title="Group Lists"
        titleBn="গ্রুপ তালিকা"
        subtitle="Manage your SMS contact groups"
        subtitleBn="আপনার এসএমএস গ্রুপ পরিচালনা করুন"
        actions={
          <Button
            type="button"
            onClick={openCreateModal}
            className="shrink-0 h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center gap-2 text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>{isBangla ? "গ্রুপ তৈরি করুন" : "Create Group"}</span>
          </Button>
        }
      />

      {/* ERP Filter Toolbar */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 via-card/75 to-card/60 backdrop-blur-md p-3.5 sm:p-4 shadow-sm">
        <div className="relative flex-1 min-w-0 w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={isBangla ? "গ্রুপ খুঁজুন..." : "Search groups..."}
            className="pl-10 h-10 w-full rounded-xl bg-background/80 hover:bg-background border-border/60 text-xs sm:text-sm"
          />
        </div>
      </div>

      {/* ERP Table Container */}
      <div className="rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-border dark:border-[#1f283c] flex items-center justify-between bg-card dark:bg-[#131823]">
          <h2 className="text-base font-bold text-foreground dark:text-slate-100 tracking-tight">
            {isBangla ? "সকল এসএমএস গ্রুপ" : "SMS Groups"}
          </h2>
          <span className="text-xs font-medium text-muted-foreground dark:text-[#718296]">
            {isLoadingGroups ? "..." : groups?.length}{" "}
            {isBangla ? "টি গ্রুপ" : "groups"}
          </span>
        </div>

        {isLoadingGroups ? (
          <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary dark:text-emerald-400" />
            <p className="text-sm text-muted-foreground">
              {isBangla ? "গ্রুপ লোড হচ্ছে..." : "Loading SMS groups..."}
            </p>
          </div>
        ) : groups?.length === 0 ? (
          <EmptyState
            icon={<Users className="h-8 w-8" />}
            title={isBangla ? "কোনো গ্রুপ পাওয়া যায়নি" : "No groups found"}
            description={
              isBangla
                ? "নতুন এসএমএস গ্রুপ তৈরি করতে উপরের বাটনে ক্লিক করুন"
                : "Create your first SMS group to start broadcasting messages"
            }
            isBangla={isBangla}
            action={
              <Button onClick={openCreateModal} className="rounded-xl">
                <Plus className="h-4 w-4 mr-1.5" />
                {isBangla ? "গ্রুপ তৈরি করুন" : "Create Group"}
              </Button>
            }
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold uppercase tracking-wider">
                  <th className="px-5 py-3.5 w-[72px] whitespace-nowrap">
                    {isBangla ? "ক্রম" : "SL."}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "গ্রুপের নাম" : "Group Name"}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "প্রাপক সংখ্যা" : "Recipients"}
                  </th>
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {isBangla ? "তারিখ ও সময়" : "Date & Time"}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {isBangla ? "অ্যাকশন" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]">
                {groups?.map((group, idx) => {
                  const slNumber = String(
                    (page - 1) * pageSize + idx + 1,
                  ).padStart(2, "0");
                  const displayTitle = group.groupName || group.name || "—";
                  return (
                    <tr
                      key={group.id}
                      className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                    >
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                        {slNumber}
                      </td>
                      <td className="px-5 py-4 align-middle text-foreground dark:text-slate-100 font-semibold text-sm whitespace-nowrap">
                        {displayTitle}
                      </td>
                      <td className="px-5 py-4 align-middle whitespace-nowrap">
                        <Badge variant="default">
                          {group?.recipientsCount}{" "}
                          {isBangla ? "জন" : "recipients"}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] text-xs whitespace-nowrap">
                        {group.createdAt
                          ? new Date(group.createdAt).toString() !==
                            "Invalid Date"
                            ? new Date(group.createdAt).toLocaleString()
                            : group.createdAt
                          : "—"}
                      </td>
                      <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewingGroup(group)}
                            title={isBangla ? "দেখুন" : "View"}
                            className="h-8 w-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isSavingGroup || isDeletingGroup}
                            onClick={() => openEditModal(group)}
                            title={isBangla ? "সম্পাদনা" : "Edit"}
                            className="h-8 w-8 rounded-lg border border-primary/30 bg-primary/10 text-primary dark:text-emerald-400 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isDeletingGroup || isSavingGroup}
                            onClick={() => setDeletingId(group.id)}
                            title={isBangla ? "মুছুন" : "Delete"}
                            className="h-8 w-8 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            {isDeletingGroup && deletingId === group.id ? (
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

      {/* View Group Members Modal */}
      <Dialog
        open={!!viewingGroup}
        onOpenChange={(open) => {
          if (!open) setViewingGroup(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[560px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {viewingGroupData?.groupName ||
                viewingGroup?.groupName ||
                viewingGroup?.name}
            </DialogTitle>
            <DialogDescription>
              {viewingGroupData?.recipientsCount ??
                viewingGroup?.recipientsCount ??
                0}{" "}
              {isBangla ? "জন প্রাপক" : "participant(s)"}
              {viewingGroup?.createdAt
                ? ` · ${
                    new Date(viewingGroup.createdAt).toString() !==
                    "Invalid Date"
                      ? new Date(viewingGroup.createdAt).toLocaleString()
                      : viewingGroup.createdAt
                  }`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#0d131f]/80 overflow-hidden">
            <div className="px-4 py-3 border-b border-border dark:border-[#1f283c] flex items-center justify-between bg-muted/30 dark:bg-[#131823]">
              <h3 className="text-xs sm:text-sm font-bold text-foreground dark:text-slate-100 tracking-tight">
                {isBangla ? "অংশগ্রহণকারী তালিকা" : "Participants List"}
              </h3>
              <span className="text-xs font-medium text-muted-foreground">
                {isLoadingViewingGroup
                  ? "..."
                  : (viewingGroupData?.recipients || []).length}{" "}
                {isBangla ? "জন" : "total"}
              </span>
            </div>

            {isLoadingViewingGroup ? (
              <div className="w-full flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span>
                  {isBangla
                    ? "অংশগ্রহণকারী লোড হচ্ছে..."
                    : "Loading participants..."}
                </span>
              </div>
            ) : (viewingGroupData?.recipients || []).length === 0 ? (
              <p className="w-full py-8 text-center text-xs text-muted-foreground">
                {isBangla
                  ? "কোনো অংশগ্রহণকারী পাওয়া যায়নি"
                  : "No participants found."}
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="sticky top-0 z-10 border-b border-border dark:border-b-[#1f283c] bg-muted/60 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[11px] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 w-[56px] whitespace-nowrap">
                        {isBangla ? "ক্রম" : "SL."}
                      </th>
                      <th className="px-4 py-2.5 whitespace-nowrap">
                        {isBangla ? "নাম" : "Participant Name"}
                      </th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">
                        {isBangla ? "মোবাইল নম্বর" : "Phone Number"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border dark:divide-[#1b2231]">
                    {(viewingGroupData?.recipients || []).map(
                      (r: SmsGroupRecipientApi, idx: number) => (
                        <tr
                          key={r.id}
                          className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                        >
                          <td className="px-4 py-2.5 align-middle font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {String(idx + 1).padStart(2, "0")}
                          </td>
                          <td className="px-4 py-2.5 align-middle font-medium text-foreground dark:text-slate-100 text-sm">
                            {r.recipientName || "—"}
                          </td>
                          <td className="px-4 py-2.5 align-middle text-right font-mono text-xs text-muted-foreground dark:text-slate-300 whitespace-nowrap">
                            {r.recipientNumber}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl cursor-pointer"
              onClick={() => setViewingGroup(null)}
            >
              {isBangla ? "বন্ধ করুন" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Group Modal */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!isSavingGroup) {
            setFormOpen(open);
            if (!open) setEditingGroupId(null);
          }
        }}
      >
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[760px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {editingGroupId
                ? isBangla
                  ? "গ্রুপ সম্পাদনা করুন"
                  : "Edit Group"
                : isBangla
                  ? "নতুন গ্রুপ তৈরি করুন"
                  : "Create SMS Group"}
            </DialogTitle>
            <DialogDescription>
              {isBangla
                ? "গ্রুপের নাম দিন এবং প্রাপকদের মোবাইল নম্বর যুক্ত করুন।"
                : "Set a group name and add recipient contacts."}
            </DialogDescription>
          </DialogHeader>

          {editingGroupId && isLoadingGroupById ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-primary dark:text-emerald-400" />
              <p className="text-xs text-muted-foreground">
                {isBangla
                  ? "গ্রুপের তথ্য লোড হচ্ছে..."
                  : "Loading group details..."}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveGroup} className="space-y-4 py-1">
              <div className="space-y-1.5">
                <Label htmlFor="group-name">
                  {isBangla ? "গ্রুপের নাম *" : "Group Name *"}
                </Label>
                <Input
                  id="group-name"
                  disabled={isSavingGroup}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Eid Offer Customers"
                  className="h-10 rounded-xl bg-background/80 border-border/60"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>
                    {isBangla ? "প্রাপক নির্বাচন করুন *" : "Add Recipients *"}
                  </Label>
                  {activeMembers.length > 0 && (
                    <span className="text-xs font-medium text-primary dark:text-emerald-400">
                      {activeMembers.length}{" "}
                      {isBangla ? "জন নির্বাচিত" : "selected"}
                    </span>
                  )}
                </div>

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
                      "flex min-h-10 w-full flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border/60 bg-background/80 hover:bg-background px-3.5 py-2 pr-10 text-sm shadow-xs transition-all cursor-pointer",
                      recipientDropdownOpen &&
                        "border-primary ring-2 ring-primary/20",
                    )}
                  >
                    {activeMembers.length === 0 ? (
                      <span className="text-muted-foreground">
                        {isBangla
                          ? "গ্রাহক নির্বাচন করুন বা পার্টি খুঁজুন..."
                          : "Select customers or search parties..."}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto">
                        {activeMembers.map((m) => (
                          <span
                            key={m.id}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary dark:text-emerald-400"
                          >
                            <span>
                              {m.name !== m.phone
                                ? `${m.name} (${m.phone})`
                                : m.phone}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id)}
                              className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}

                        {editingGroupId && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRecipientDropdownOpen((prev) => !prev);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-primary/50 bg-primary/5 hover:bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary dark:text-emerald-400 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            <span>{isBangla ? "যুক্ত করুন" : "Add"}</span>
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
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
                    <div className="mt-1.5 w-full rounded-xl border border-border dark:border-[#1e2738] bg-popover dark:bg-[#0d131f] text-popover-foreground p-2.5 shadow-lg">
                      <div className="relative mb-2">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          type="text"
                          value={partySearch}
                          onChange={(e) => setPartySearch(e.target.value)}
                          placeholder={
                            isBangla
                              ? "গ্রাহক বা পার্টি খুঁজুন (নাম / ফোন)..."
                              : "Search customers or parties by name or phone..."
                          }
                          className="h-9 pl-9 rounded-lg bg-background/80 border-border/60 text-xs"
                        />
                      </div>

                      <div className="max-h-52 overflow-y-auto space-y-0.5">
                        {isLoadingParties ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span>
                              {isBangla ? "লোড হচ্ছে..." : "Loading parties..."}
                            </span>
                          </div>
                        ) : customers.length === 0 ? (
                          <p className="w-full py-4 text-center text-xs text-muted-foreground">
                            {isBangla
                              ? "কোনো গ্রাহক বা পার্টি পাওয়া যায়নি"
                              : "No customers or parties found."}
                          </p>
                        ) : (
                          customers.map((party: any) => {
                            const partyPhone = String(
                              party.phone || party.mobile || "",
                            );
                            const selected = activeMembers.some(
                              (m) =>
                                m.id === party.id || m.phone === partyPhone,
                            );
                            return (
                              <button
                                key={party.id}
                                type="button"
                                onClick={() => toggleRecipientMember(party)}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition cursor-pointer",
                                  selected
                                    ? "bg-primary/10 text-primary dark:text-emerald-400 font-medium"
                                    : "text-foreground hover:bg-accent",
                                )}
                              >
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                  <span className="truncate font-medium">
                                    {party.name}
                                  </span>
                                  <span className="text-xs text-muted-foreground font-mono">
                                    ({partyPhone})
                                  </span>
                                  {party.type && party.type !== "customer" && (
                                    <span className="rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 text-[10px] capitalize text-muted-foreground">
                                      {party.type}
                                    </span>
                                  )}
                                </div>
                                {selected && (
                                  <Check className="h-4 w-4 shrink-0 text-primary dark:text-emerald-400" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSavingGroup}
                  className="rounded-xl cursor-pointer"
                  onClick={() => setFormOpen(false)}
                >
                  {isBangla ? "বাতিল" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingGroup}
                  className="rounded-xl cursor-pointer"
                >
                  {editingGroupId ? (
                    isUpdatingGroup ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>
                          {isBangla ? "আপডেট হচ্ছে..." : "Updating..."}
                        </span>
                      </>
                    ) : isBangla ? (
                      "আপডেট করুন"
                    ) : (
                      "Update Group"
                    )
                  ) : isCreatingGroup ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{isBangla ? "তৈরি হচ্ছে..." : "Creating..."}</span>
                    </>
                  ) : isBangla ? (
                    "গ্রুপ সংরক্ষণ করুন"
                  ) : (
                    "Create Group"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingId}
        onOpenChange={(open) => {
          if (!open && !isDeletingGroup) setDeletingId(null);
        }}
      >
        <AlertDialogContent className="w-[95vw] sm:max-w-[460px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isBangla ? "গ্রুপ মুছে ফেলবেন?" : "Delete SMS Group?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBangla
                ? "এই গ্রুপটি স্থায়ীভাবে মুছে যাবে। আপনি কি নিশ্চিত?"
                : "This group will be permanently removed from your SMS groups list."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeletingGroup}
              className="rounded-xl cursor-pointer"
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeletingGroup}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              className="rounded-xl bg-rose-600 text-white hover:bg-rose-700 cursor-pointer flex items-center gap-2"
            >
              {isDeletingGroup ? (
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
  );
}
