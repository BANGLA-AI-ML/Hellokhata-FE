// Hello Khata SME Store - Mobile Phone Shell Frame
// হ্যালো খাতা মোবাইল ফ্রেম ও লেআউট

'use client';

import React from 'react';
import { SmeTabBar } from './tab-bar';
import { SmeSheetManager } from './sheets';
import { useSmeStore } from './context';

export function SmeMobileFrame({ children }: { children: React.ReactNode }) {
  const { toast, undo } = useSmeStore();

  return (
    <div className="min-h-screen bg-muted/40 text-foreground flex justify-center">
      {/* 480px Fixed Phone Container */}
      <div className="w-full max-w-[480px] min-h-screen bg-background flex flex-col relative shadow-2xl border-x border-border/40">
        {/* Top Toast Banner with Undo */}
        {toast && (
          <div className="fixed left-1/2 -translate-x-1/2 top-[calc(12px+env(safe-area-inset-top,0px))] w-[min(448px,calc(100%-32px))] bg-foreground text-background rounded-2xl py-2.5 px-4 flex items-center justify-between gap-3 z-50 shadow-2xl animate-in fade-in slide-in-from-top-3 duration-200">
            <span className="text-xs sm:text-sm font-medium line-clamp-2">{toast.msg}</span>
            {toast.action && (
              <button
                type="button"
                onClick={undo}
                className="text-xs sm:text-sm font-bold underline shrink-0 cursor-pointer text-primary-foreground hover:opacity-80 py-1"
              >
                {toast.action.restore ? 'ফেরত আনুন' : 'বাতিল'}
              </button>
            )}
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col p-4 pb-28 min-h-screen gap-3.5">
          {children}
        </main>

        {/* Bottom Tab Bar */}
        <SmeTabBar />

        {/* Swipe Up Bottom Sheet Manager */}
        <SmeSheetManager />
      </div>
    </div>
  );
}
