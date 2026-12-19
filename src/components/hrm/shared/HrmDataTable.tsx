// Hello Khata OS - HRM Data Table
// হ্যালো খাতা - এইচআরএম ডেটা টেবিল

'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { HrmTableSkeleton } from './HrmSkeleton';
import { HrmEmptyState } from './HrmEmptyState';
import type { LucideIcon } from 'lucide-react';

export interface HrmColumn<T> {
  key: string;
  header: string;
  headerBn?: string;
  className?: string;
  align?: 'left' | 'center' | 'right';
  render: (row: T, index: number) => ReactNode;
}

interface Props<T> {
  columns: HrmColumn<T>[];
  data: T[];
  keyField: (row: T) => string;
  loading?: boolean;
  skeletonRows?: number;
  emptyIcon?: LucideIcon;
  emptyTitle: string;
  emptyTitleBn?: string;
  emptyDescription?: string;
  emptyDescriptionBn?: string;
  emptyAction?: ReactNode;
  rowClassName?: (row: T) => string;
  onRowClick?: (row: T) => void;
  onRowKeyDown?: (row: T) => void;
  renderCard?: (row: T, index: number) => ReactNode;
  footer?: ReactNode;
  isBangla?: boolean;
}

export function HrmDataTable<T>({
  columns,
  data,
  keyField,
  loading = false,
  skeletonRows = 6,
  emptyIcon,
  emptyTitle,
  emptyTitleBn,
  emptyDescription,
  emptyDescriptionBn,
  emptyAction,
  rowClassName,
  onRowClick,
  renderCard,
  footer,
  isBangla,
}: Props<T>) {
  if (loading) {
    return (
      <div className="w-full rounded-2xl border border-border bg-card shadow-sm p-4 sm:p-6">
        <div className="hidden md:block">
          <HrmTableSkeleton rows={skeletonRows} columns={columns.length} />
        </div>
        <div className="md:hidden space-y-2.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-border/50 bg-card/60 space-y-2.5 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-32 bg-muted/70 rounded" />
                <div className="h-5 w-16 bg-muted/70 rounded-full" />
              </div>
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-24 bg-muted/50 rounded" />
                <div className="h-4 w-20 bg-muted/70 rounded" />
              </div>
              <div className="h-3 w-40 bg-muted/40 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="w-full rounded-2xl border border-border bg-card shadow-sm p-6">
        <HrmEmptyState
          icon={emptyIcon}
          title={emptyTitle}
          titleBn={emptyTitleBn}
          description={emptyDescription}
          descriptionBn={emptyDescriptionBn}
          action={emptyAction}
        />
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden transition-all duration-300 hover:border-border/80">
      {/* Desktop Table View (Hidden on mobile: hidden md:block) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-5 py-3.5 whitespace-nowrap',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                    col.className
                  )}
                >
                  {isBangla && col.headerBn ? col.headerBn : col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {data.map((row, index) => (
              <motion.tr
                key={keyField(row)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18, delay: Math.min(index * 0.02, 0.3) }}
                onClick={() => onRowClick?.(row)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onRowClick) onRowClick(row);
                }}
                className={cn(
                  'border-b border-border/60 transition-colors hover:bg-muted/40',
                  onRowClick && 'cursor-pointer',
                  rowClassName?.(row)
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-5 py-3.5 align-middle',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.className
                    )}
                  >
                    {col.render(row, index)}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards View (Hidden on desktop: md:hidden) */}
      <div className="md:hidden p-3 space-y-2.5">
        {data.map((row, index) => (
          <motion.div
            key={keyField(row)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, delay: Math.min(index * 0.02, 0.3) }}
          >
            {renderCard ? (
              renderCard(row, index)
            ) : (
              <div
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'bg-card border border-border/70 rounded-xl p-3 shadow-2xs space-y-2 transition-all',
                  onRowClick && 'cursor-pointer hover:border-border active:bg-muted/10'
                )}
              >
                {columns.map((col) => (
                  <div key={col.key} className="flex items-center justify-between text-xs gap-2">
                    <span className="text-muted-foreground text-[11px]">
                      {isBangla && col.headerBn ? col.headerBn : col.header}
                    </span>
                    <div className="text-right font-medium">{col.render(row, index)}</div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {footer}
    </div>
  );
}
