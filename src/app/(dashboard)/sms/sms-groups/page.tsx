"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  UserPlus,
  Users,
  X,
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

interface SmsRecipientMember {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

interface SmsGroup {
  id: string;
  name: string;
  members: SmsRecipientMember[];
  createdAt: string;
}

const MOCK_GROUPS: SmsGroup[] = [
  {
    id: "grp-1",
    name: "VIP Regular Customers",
    members: [
      {
        id: "m-1",
        name: "Rahim Uddin",
        phone: "+8801711223344",
        email: "rahim@example.com",
      },
      {
        id: "m-2",
        name: "Karim Traders",
        phone: "+8801812334455",
        email: "karim@traders.bd",
      },
      {
        id: "m-3",
        name: "Nusrat Jahan",
        phone: "+8801915667788",
        email: "nusrat@gmail.com",
      },
    ],
    createdAt: "15, November 2026 11:20 AM",
  },
  {
    id: "grp-2",
    name: "Wholesale Buyers",
    members: [
      {
        id: "m-4",
        name: "Bismillah Store",
        phone: "+8801610998877",
        email: "bismillah@shop.bd",
      },
      {
        id: "m-5",
        name: "Mayer Doa Enterprise",
        phone: "+8801719445566",
        email: "mayerdoa@gmail.com",
      },
    ],
    createdAt: "20, November 2026 04:05 PM",
  },
  {
    id: "grp-3",
    name: "Monthly Credit Accounts",
    members: [
      {
        id: "m-6",
        name: "Tanvir Hasan",
        phone: "+8801521443322",
        email: "tanvir.h@outlook.com",
      },
    ],
    createdAt: "26, November 2026 09:40 AM",
  },
];

export default function SmsGroupsPage() {
  const { isBangla } = useAppTranslation();

  const [groups, setGroups] = useState<SmsGroup[]>(MOCK_GROUPS);

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // View Modal
  const [viewingGroup, setViewingGroup] = useState<SmsGroup | null>(null);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<SmsGroup | null>(null);
  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState<SmsRecipientMember[]>([]);
  const [memberName, setMemberName] = useState("");
  const [memberPhone, setMemberPhone] = useState("");

  // Delete Confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    const q = searchQuery.toLowerCase();
    return groups.filter((g) => g.name.toLowerCase().includes(q));
  }, [groups, searchQuery]);

  const paginatedGroups = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredGroups.slice(start, start + pageSize);
  }, [filteredGroups, page, pageSize]);

  const openCreateModal = () => {
    setEditingGroup(null);
    setGroupName("");
    setMembers([]);
    setMemberName("");
    setMemberPhone("");
    setFormOpen(true);
  };

  const openEditModal = (group: SmsGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setMembers([...group.members]);
    setMemberName("");
    setMemberPhone("");
    setFormOpen(true);
  };

  const handleAddMember = () => {
    const cleanPhone = memberPhone.trim();
    if (!cleanPhone) {
      toast.error(
        isBangla ? "মোবাইল নম্বর প্রদান করুন" : "Please enter a phone number.",
      );
      return;
    }
    if (members.some((m) => m.phone === cleanPhone)) {
      toast.error(
        isBangla
          ? "এই নম্বরটি ইতিমধ্যে যুক্ত আছে"
          : "This phone number is already in the group.",
      );
      return;
    }
    setMembers((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        name: memberName.trim() || cleanPhone,
        phone: cleanPhone,
      },
    ]);
    setMemberName("");
    setMemberPhone("");
  };

  const handleRemoveMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error(isBangla ? "গ্রুপের নাম আবশ্যক" : "Group name is required.");
      return;
    }
    if (members.length === 0) {
      toast.error(
        isBangla
          ? "কমপক্ষে ১ জন প্রাপক যুক্ত করুন"
          : "Please add at least one recipient to the group.",
      );
      return;
    }

    const payload = editingGroup
      ? { id: editingGroup.id, name: groupName.trim(), members }
      : { name: groupName.trim(), members };
    console.log("SMS Group Form Submitted:", payload);

    if (editingGroup) {
      setGroups((prev) =>
        prev.map((g) =>
          g.id === editingGroup.id
            ? { ...g, name: groupName.trim(), members }
            : g,
        ),
      );
      toast.success(
        isBangla ? "গ্রুপ আপডেট করা হয়েছে" : "Group updated successfully.",
      );
    } else {
      setGroups((prev) => [
        {
          id: `grp-${Date.now()}`,
          name: groupName.trim(),
          members,
          createdAt: new Date().toLocaleString(),
        },
        ...prev,
      ]);
      toast.success(
        isBangla ? "নতুন গ্রুপ তৈরি হয়েছে" : "Group created successfully.",
      );
    }
    setFormOpen(false);
  };

  const confirmDelete = () => {
    if (!deletingId) return;
    console.log("Delete SMS Group ID:", deletingId);
    setGroups((prev) => prev.filter((g) => g.id !== deletingId));
    setDeletingId(null);
    toast.success(
      isBangla ? "গ্রুপ মুছে ফেলা হয়েছে" : "Group deleted successfully.",
    );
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
            {filteredGroups.length} {isBangla ? "টি গ্রুপ" : "groups"}
          </span>
        </div>

        {paginatedGroups.length === 0 ? (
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
                {paginatedGroups.map((group, idx) => {
                  const slNumber = String(
                    (page - 1) * pageSize + idx + 1,
                  ).padStart(2, "0");
                  return (
                    <tr
                      key={group.id}
                      className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors"
                    >
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                        {slNumber}
                      </td>
                      <td className="px-5 py-4 align-middle text-foreground dark:text-slate-100 font-semibold text-sm whitespace-nowrap">
                        {group.name}
                      </td>
                      <td className="px-5 py-4 align-middle whitespace-nowrap">
                        <Badge variant="default">
                          {group.members.length}{" "}
                          {isBangla ? "জন" : "recipients"}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 align-middle text-muted-foreground dark:text-[#718296] text-xs whitespace-nowrap">
                        {group.createdAt}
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
                            onClick={() => setDeletingId(group.id)}
                            title={isBangla ? "মুছুন" : "Delete"}
                            className="h-8 w-8 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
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
        <DialogContent className="w-[95vw] sm:max-w-[500px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>{viewingGroup?.name}</DialogTitle>
            <DialogDescription>
              {viewingGroup?.members.length}{" "}
              {isBangla ? "জন প্রাপক" : "recipient(s)"} ·{" "}
              {viewingGroup?.createdAt}
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-64 overflow-y-auto divide-y divide-border/60 rounded-xl border border-border/70 bg-background/60 px-3.5">
            {viewingGroup?.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <span className="font-medium text-foreground">{m.name}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {m.phone}
                </span>
              </div>
            ))}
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
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[620px] rounded-2xl bg-card dark:bg-[#131823] border-border dark:border-[#1e2738]">
          <DialogHeader>
            <DialogTitle>
              {editingGroup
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

          <form onSubmit={handleSaveGroup} className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="group-name">
                {isBangla ? "গ্রুপের নাম *" : "Group Name *"}
              </Label>
              <Input
                id="group-name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Loyal VIP Customers"
                className="h-10 rounded-xl bg-background/80 border-border/60"
              />
            </div>

            <div className="space-y-2">
              <Label>{isBangla ? "প্রাপক যুক্ত করুন" : "Add Recipients"}</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder={isBangla ? "নাম (ঐচ্ছিক)" : "Name (Optional)"}
                  className="sm:flex-1 h-10 rounded-xl bg-background/80 border-border/60"
                />
                <Input
                  value={memberPhone}
                  onChange={(e) => setMemberPhone(e.target.value)}
                  placeholder="+88017..."
                  className="sm:flex-1 h-10 rounded-xl bg-background/80 border-border/60"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAddMember}
                  className="shrink-0 h-10 rounded-xl cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  {isBangla ? "যুক্ত করুন" : "Add"}
                </Button>
              </div>
            </div>

            {members.length > 0 && (
              <div className="max-h-44 overflow-y-auto rounded-xl border border-border/70 bg-background/50 p-2.5 space-y-1.5">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-lg bg-card dark:bg-[#0d131f] px-3 py-1.5 text-xs border border-border/60"
                  >
                    <div>
                      <span className="font-medium text-foreground">
                        {m.name}
                      </span>
                      {m.name !== m.phone && (
                        <span className="ml-2 font-mono text-muted-foreground">
                          {m.phone}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="text-muted-foreground hover:text-rose-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl cursor-pointer"
                onClick={() => setFormOpen(false)}
              >
                {isBangla ? "বাতিল" : "Cancel"}
              </Button>
              <Button type="submit" className="rounded-xl cursor-pointer">
                {editingGroup
                  ? isBangla
                    ? "আপডেট করুন"
                    : "Update Group"
                  : isBangla
                    ? "গ্রুপ সংরক্ষণ করুন"
                    : "Create Group"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingId}
        onOpenChange={(open) => {
          if (!open) setDeletingId(null);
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
            <AlertDialogCancel className="rounded-xl cursor-pointer">
              {isBangla ? "বাতিল" : "Cancel"}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="rounded-xl bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
            >
              {isBangla ? "মুছে ফেলুন" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
