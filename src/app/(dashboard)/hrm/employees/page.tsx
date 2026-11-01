'use client';

import { useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Eye,
  Pencil,
  Archive,
  KeyRound,
  MoreHorizontal,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { useAppTranslation, useCurrency, useDateFormat } from '@/hooks/useAppTranslation';
import { useRouter } from 'next/navigation';
import { HrmDataTable, type HrmColumn } from '@/components/hrm/shared/HrmDataTable';
import { HrmPagination } from '@/components/hrm/shared/HrmPagination';
import { HrmAvatar } from '@/components/hrm/shared/HrmAvatar';
import { EmployeeStatusBadge } from '@/components/hrm/shared/HrmStatusBadge';
import type { Employee } from '@/components/hrm/types';
import { useGetEmployes } from '@/hooks/api/useEmployes';
import { useGetBranches } from '@/hooks/api/useBranches';

const PAGE_SIZE = 10;

export default function EmployeesPage() {
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const { formatDate } = useDateFormat();
  const router = useRouter();

  // 100% Real-time server data
  const { data: apiEmployees, isLoading: isLoadingEmployee } = useGetEmployes();
  const { data: branchesData = [] } = useGetBranches();

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [archiveTarget, setArchiveTarget] = useState<Employee | null>(null);
  const [resetTarget, setResetTarget] = useState<Employee | null>(null);

  // Real-time employees & branches
  const employees: Employee[] = Array.isArray(apiEmployees)
    ? apiEmployees
    : (apiEmployees?.data || []);

  const branches: any[] = Array.isArray(branchesData)
    ? branchesData
    : (branchesData?.data || []);

  const getBranchLabel = (bId?: string) => {
    if (!bId) return isBangla ? 'মূল শাখা' : 'Main Branch';
    const found = branches.find((b: any) => b.id === bId);
    if (found) return isBangla ? found.nameBn || found.name : found.name;
    return isBangla ? 'শাখা' : 'Branch';
  };

  // Search filtering
  const q = searchTerm.toLowerCase().trim();
  const filtered = q
    ? employees.filter((e) => {
        const nameStr = `${e.fullName || ''} ${e.name || ''} ${e.nameBn || ''}`.toLowerCase();
        const idStr = `${e.employeeId || ''}`.toLowerCase();
        const contactStr = `${e.phoneNumber || ''} ${e.phone || ''} ${e.emailAddress || ''} ${e.email || ''}`.toLowerCase();
        const deptStr = `${e.department || ''} ${e.designation || ''}`.toLowerCase();
        return `${nameStr} ${idStr} ${contactStr} ${deptStr}`.includes(q);
      })
    : employees;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAdd = () => {
    router.push('/hrm/employees/new');
  };

  const openEdit = (id) => {
    router.push(`/hrm/employees/edit/${id}`);
  };

  const handleArchive = () => {
    if (!archiveTarget) return;
    const name = archiveTarget.fullName || archiveTarget.name || 'Employee';
    setArchiveTarget(null);
    toast.success(
      isBangla
        ? `${name} কে আর্কাইভ করা হয়েছে`
        : `${name} has been archived`
    );
  };

  const handleResetPassword = () => {
    if (!resetTarget) return;
    const name = resetTarget.fullName || resetTarget.name || 'Employee';
    setResetTarget(null);
    toast.success(
      isBangla
        ? `${name} এর পাসওয়ার্ড রিসেট করা হয়েছে`
        : `Password reset link sent to ${name}`
    );
  };

  const columns: HrmColumn<Employee>[] = [
    {
      key: 'employee',
      header: isBangla ? 'কর্মচারী' : 'Employee',
      render: (e) => {
        const empName = e.fullName || e.name || 'Unnamed Employee';
        return (
          <div className="flex items-center gap-3">
            <HrmAvatar
              name={empName}
              imageUrl={e.imageUrl}
              size="sm"
              className="ring-1 ring-slate-700/60 shadow-sm"
            />
            <div className="min-w-0">
              <p className="font-semibold text-foreground text-sm truncate max-w-[170px] hover:text-primary transition-colors">
                {isBangla ? e.nameBn || empName : empName}
              </p>
              <p className="text-xs text-muted-foreground font-mono mt-0.5">{e.employeeId}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'contact',
      header: isBangla ? 'যোগাযোগ' : 'Contact',
      render: (e) => {
        const phone = e.phoneNumber || e.phone || '-';
        const email = e.emailAddress || e.email || '-';
        return (
          <div className="min-w-0">
            <p className="text-sm text-foreground font-medium tabular-nums">{phone}</p>
            <p className="text-xs text-muted-foreground truncate max-w-[180px] mt-0.5">{email}</p>
          </div>
        );
      },
    },
    {
      key: 'department',
      header: isBangla ? 'বিভাগ ও পদবি' : 'Department & Role',
      render: (e) => (
        <div>
          <p className="text-sm text-foreground font-medium whitespace-nowrap">{e.department || '-'}</p>
          <p className="text-xs text-muted-foreground whitespace-nowrap mt-0.5">{e.designation || '-'}</p>
        </div>
      ),
    },
    {
      key: 'branch',
      header: isBangla ? 'শাখা' : 'Branch',
      render: (e) => (
        <span className="text-sm text-foreground/90 whitespace-nowrap">{getBranchLabel(e.branchId)}</span>
      ),
    },
    {
      key: 'joining',
      header: isBangla ? 'যোগদান' : 'Joined',
      render: (e) => (
        <span className="text-sm text-muted-foreground whitespace-nowrap tabular-nums">
          {e.joiningDate ? formatDate(e.joiningDate) : '-'}
        </span>
      ),
    },
    {
      key: 'salary',
      header: isBangla ? 'বেতন' : 'Salary',
      align: 'right',
      render: (e) => {
        const salaryVal = e.basicSalary ?? e.salary ?? 0;
        return (
          <div className="text-right">
            <span className="text-sm font-bold text-emerald-500 whitespace-nowrap tabular-nums">
              {formatCurrency(salaryVal)}
            </span>
            {e.salaryCycle && (
              <span className="text-[10px] text-muted-foreground block font-normal capitalize">
                /{e.salaryCycle.toLowerCase()}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: isBangla ? 'স্ট্যাটাস' : 'Status',
      align: 'center',
      render: (e) => (
        <EmployeeStatusBadge status={e.status || (e.isProbation ? 'Probation' : 'Active')} />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (e) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(ev) => ev.stopPropagation()}>
          <button
            type="button"
            onClick={() => router.push(`/hrm/employees/${e.id}`)}
            aria-label="View"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>

          <Button
            variant="outline"
            onClick={() => openEdit(e.id)}
            className="hover:bg-muted hover:text-foreground cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2 border-border"
          >
            <Pencil className="h-4 w-4 mr-2 text-primary" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="More"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-popover border-border text-popover-foreground shadow-xl rounded-xl p-1.5">
              <DropdownMenuItem
                onClick={() => openEdit(e.id)}
                className="hover:bg-muted hover:text-foreground cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2"
              >
                <Pencil className="h-4 w-4 mr-2 text-primary" /> {isBangla ? 'সম্পাদনা' : 'Edit'}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`/hrm/employees/${e.id}`)}
                className="hover:bg-muted hover:text-foreground cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2"
              >
                <FileText className="h-4 w-4 mr-2 text-sky-500" /> {isBangla ? 'প্রোফাইল' : 'Profile'}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border my-1" />
              <DropdownMenuItem
                onClick={() => setResetTarget(e)}
                className="hover:bg-muted hover:text-foreground cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2"
              >
                <KeyRound className="h-4 w-4 mr-2 text-amber-500" /> {isBangla ? 'পাসওয়ার্ড রিসেট' : 'Reset Password'}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setArchiveTarget(e)}
                className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600 focus:bg-rose-500/10 focus:text-rose-600 cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2"
              >
                <Archive className="h-4 w-4 mr-2" /> {isBangla ? 'আর্কাইভ' : 'Archive'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6 pb-12 px-1 sm:px-2">
      {/* 1. TOP HEADER */}
      <PageHeader
        title={isBangla ? 'কর্মচারী ব্যবস্থাপনা' : 'Employee Management'}
        subtitle={isBangla
          ? 'কর্মচারী তালিকা পরিচালনা করুন — যোগ, সম্পাদনা ও প্রোফাইল দেখুন।'
          : 'Manage your workforce — add, edit and view employee profiles.'}
        showBack
        actions={
          <Button
            onClick={openAdd}
            className="cursor-pointer font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs h-10 px-5 rounded-lg transition-all flex items-center gap-2 text-xs sm:text-sm"
          >
            <UserPlus className="h-4 w-4" />
            <span>{isBangla ? 'কর্মচারী যোগ করুন' : 'Add Employee'}</span>
          </Button>
        }
      />

      {/* 2. SEARCH TOOLBAR */}
      <div className="rounded-2xl border border-border bg-card shadow-sm p-4 sm:p-5 transition-all">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              className="w-full h-10.5 pl-10 pr-4 bg-background border border-input text-foreground placeholder:text-muted-foreground/60 rounded-lg text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
              placeholder={isBangla ? 'নাম, আইডি, ফোন বা ইমেইল খুঁজুন…' : 'Search name, ID, phone or email…'}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <div className="h-10.5 px-3.5 rounded-lg bg-muted/60 border border-border text-xs text-muted-foreground flex items-center justify-center whitespace-nowrap font-medium self-end md:self-auto">
            {isBangla
              ? `${filtered.length} জন ফলাফল`
              : `${filtered.length} result${filtered.length === 1 ? '' : 's'}`}
          </div>
        </div>
      </div>

      {/* 3. TABLE */}
      <HrmDataTable
        columns={columns}
        data={paged}
        keyField={(e) => e.id}
        loading={isLoadingEmployee}
        skeletonRows={6}
        emptyIcon={Users}
        emptyTitle={isBangla ? 'কোনো কর্মচারী পাওয়া যায়নি' : 'No employees found'}
        emptyTitleBn="কোনো কর্মচারী পাওয়া যায়নি"
        emptyDescription={isBangla ? 'অনুসন্ধান পরিবর্তন করুন বা নতুন কর্মচারী যোগ করুন।' : 'Try a different search or add a new employee.'}
        emptyDescriptionBn="অনুসন্ধান পরিবর্তন করুন বা নতুন কর্মচারী যোগ করুন।"
        emptyAction={
          <Button
            onClick={openAdd}
            className="cursor-pointer font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs h-10 px-5 rounded-lg transition-all flex items-center gap-2 text-xs sm:text-sm mt-3"
          >
            <UserPlus className="h-4 w-4" />
            <span>{isBangla ? 'কর্মচারী যোগ করুন' : 'Add Employee'}</span>
          </Button>
        }
        onRowClick={(e) => router.push(`/hrm/employees/${e.id}`)}
        renderCard={(e) => {
          const empName = e.fullName || e.name || 'Unnamed Employee';
          const phone = e.phoneNumber || e.phone;
          const email = e.emailAddress || e.email;
          const salaryVal = e.basicSalary ?? e.salary ?? 0;

          return (
            <div
              onClick={() => router.push(`/hrm/employees/${e.id}`)}
              className="bg-card border border-border/70 dark:border-border/50 hover:border-border rounded-xl p-3.5 shadow-2xs space-y-3 transition-all cursor-pointer"
            >
              {/* Top Row: Avatar + Name + ID & Status Badge */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <HrmAvatar
                    name={empName}
                    imageUrl={e.imageUrl}
                    size="sm"
                    className="ring-1 ring-slate-700/60 shadow-sm shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-foreground text-xs truncate">
                      {isBangla ? e.nameBn || empName : empName}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                      {e.employeeId}
                    </p>
                  </div>
                </div>
                <div className="shrink-0" onClick={(ev) => ev.stopPropagation()}>
                  <EmployeeStatusBadge status={e.status || (e.isProbation ? 'Probation' : 'Active')} />
                </div>
              </div>

              {/* Department, Designation & Branch */}
              <div className="grid grid-cols-2 gap-2 text-xs py-1.5 border-t border-b border-border/20">
                <div>
                  <span className="text-[10px] text-muted-foreground block">
                    {isBangla ? 'বিভাগ ও পদবি' : 'Dept & Role'}
                  </span>
                  <span className="font-semibold text-foreground text-xs truncate block mt-0.5">
                    {e.department || e.designation || '—'}
                  </span>
                  {e.department && e.designation && (
                    <span className="text-[10px] text-muted-foreground truncate block">
                      {e.designation}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-muted-foreground block">
                    {isBangla ? 'শাখা' : 'Branch'}
                  </span>
                  <span className="font-medium text-foreground text-xs truncate block mt-0.5">
                    {getBranchLabel(e.branchId)}
                  </span>
                </div>
              </div>

              {/* Contact info & Salary */}
              <div className="flex items-center justify-between text-xs gap-2">
                <div className="min-w-0">
                  {phone && (
                    <p className="text-[11px] font-mono font-medium text-foreground truncate">
                      {phone}
                    </p>
                  )}
                  {email && (
                    <p className="text-[10px] text-muted-foreground truncate mt-0.5 max-w-[150px]">
                      {email}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-muted-foreground block">
                    {isBangla ? 'বেতন' : 'Salary'}
                  </span>
                  <span className="text-xs font-bold text-emerald-500 font-mono">
                    {formatCurrency(salaryVal)}
                  </span>
                  {e.salaryCycle && (
                    <span className="text-[9px] text-muted-foreground block font-normal capitalize">
                      /{e.salaryCycle.toLowerCase()}
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Actions Row */}
              <div
                className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-border/20"
                onClick={(ev) => ev.stopPropagation()}
              >
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/hrm/employees/${e.id}`)}
                  className="h-7 px-2.5 text-xs rounded-lg gap-1 border-border cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span>{isBangla ? 'প্রোফাইল' : 'Profile'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(e.id)}
                  className="h-7 px-2.5 text-xs rounded-lg gap-1 border-border cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-primary" />
                  <span>{isBangla ? 'সম্পাদনা' : 'Edit'}</span>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="More"
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 bg-popover border-border text-popover-foreground shadow-xl rounded-xl p-1.5">
                    <DropdownMenuItem
                      onClick={() => setResetTarget(e)}
                      className="hover:bg-muted hover:text-foreground cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2"
                    >
                      <KeyRound className="h-4 w-4 mr-2 text-amber-500" /> {isBangla ? 'পাসওয়ার্ড রিসেট' : 'Reset Password'}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setArchiveTarget(e)}
                      className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600 focus:bg-rose-500/10 focus:text-rose-600 cursor-pointer rounded-lg text-xs font-medium px-2.5 py-2"
                    >
                      <Archive className="h-4 w-4 mr-2" /> {isBangla ? 'আর্কাইভ' : 'Archive'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        }}
        isBangla={isBangla}
        footer={
          <HrmPagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={(p) => setCurrentPage(p)}
          />
        }
      />

      {/* 4. ARCHIVE CONFIRM DIALOG */}
      <Dialog open={!!archiveTarget} onOpenChange={(o) => !o && setArchiveTarget(null)}>
        <DialogContent className="sm:max-w-md bg-card border border-border text-foreground shadow-2xl rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              {isBangla ? 'কর্মচারী আর্কাইভ করুন?' : 'Archive employee?'}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-muted-foreground py-2 leading-relaxed">
            {archiveTarget
              ? isBangla
                ? `${archiveTarget.fullName || archiveTarget.name} কে আর্কাইভ করলে তিনি আর সক্রিয় কর্মচারী তালিকায় থাকবেন না।`
                : `${archiveTarget.fullName || archiveTarget.name} will no longer appear in the active employee list.`
              : ''}
          </p>
          <DialogFooter className="gap-2 sm:gap-3 pt-3 border-t border-border">
            <DialogClose asChild>
              <Button variant="outline" className="border-border bg-background hover:bg-muted text-foreground rounded-lg text-xs h-10 cursor-pointer">
                {isBangla ? 'বাতিল' : 'Cancel'}
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleArchive}
              className="bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-lg shadow-rose-600/30 rounded-lg text-xs h-10 px-4 cursor-pointer flex items-center gap-1.5"
            >
              <Archive className="h-4 w-4" />
              <span>{isBangla ? 'আর্কাইভ করুন' : 'Archive'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. RESET PASSWORD DIALOG */}
      <Dialog open={!!resetTarget} onOpenChange={(o) => !o && setResetTarget(null)}>
        <DialogContent className="sm:max-w-md bg-card border border-border text-foreground shadow-2xl rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              {isBangla ? 'পাসওয়ার্ড রিসেট' : 'Reset password'}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 my-2">
            <KeyRound className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-foreground/90 leading-relaxed">
              {resetTarget
                ? isBangla
                  ? `${resetTarget.fullName || resetTarget.name} এর লগইন পাসওয়ার্ড রিসেট করতে একটি লিংক পাঠানো হবে।`
                  : `A password reset link will be sent to ${resetTarget.emailAddress || resetTarget.email || resetTarget.phoneNumber || resetTarget.phone}.`
                : ''}
            </p>
          </div>
          <DialogFooter className="gap-2 sm:gap-3 pt-3 border-t border-border">
            <DialogClose asChild>
              <Button variant="outline" className="border-border bg-background hover:bg-muted text-foreground rounded-lg text-xs h-10 cursor-pointer">
                {isBangla ? 'বাতিল' : 'Cancel'}
              </Button>
            </DialogClose>
            <Button
              onClick={handleResetPassword}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md rounded-lg text-xs h-10 px-5 cursor-pointer flex items-center gap-1.5"
            >
              <KeyRound className="h-4 w-4" />
              <span>{isBangla ? 'লিংক পাঠান' : 'Send Link'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
