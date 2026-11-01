// Hello Khata SME Store - Mobile Bottom Tab Bar
// হ্যালো খাতা ফিক্সড বটম ট্যাব বার ও ভয়েস বাটন

'use client';

import React from 'react';
import { useSmeStore } from './context';
import { usePathname } from 'next/navigation';
import { SmeView } from './types';
import { Home, ShoppingCart, Mic, BookOpen, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SmeTabBar() {
  const { currentView, setView, openSheet } = useSmeStore();
  const pathname = usePathname();

  const getActiveTab = (): 'home' | 'sell' | 'khata' | 'more' => {
    if (pathname) {
      if (pathname === '/store/sell' || pathname.startsWith('/store/sell/')) return 'sell';
      if (pathname.startsWith('/store/khata') || pathname.startsWith('/store/party')) return 'khata';
      if (
        pathname.startsWith('/store/more') ||
        pathname.startsWith('/store/products') ||
        pathname.startsWith('/store/purchase') ||
        pathname.startsWith('/store/dayclose') ||
        pathname.startsWith('/store/reports') ||
        pathname.startsWith('/store/fixit') ||
        pathname.startsWith('/store/settings') ||
        pathname.startsWith('/store/history') ||
        pathname.startsWith('/store/sms')
      ) {
        return 'more';
      }
    }
    if (currentView === 'sell') return 'sell';
    if (currentView === 'khata' || currentView === 'party') return 'khata';
    if (['more', 'products', 'purchase', 'dayclose', 'reports', 'fixit', 'settings', 'history', 'sms', 'smslog'].includes(currentView)) {
      return 'more';
    }
    return 'home';
  };

  const activeTab = getActiveTab();

  return (
    <nav
      className="fixed left-1/2 -translate-x-1/2 bottom-0 w-full max-w-[480px] bg-card border-t border-border flex justify-around items-center px-2 py-1 pb-[calc(4px+env(safe-area-inset-bottom,0px))] z-30 shadow-lg select-none"
      aria-label="প্রধান মেনু"
    >
      {/* Home Tab */}
      <button
        type="button"
        onClick={() => setView('home')}
        className={cn(
          'flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[52px] text-xs transition-colors cursor-pointer',
          activeTab === 'home' ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Home className={cn('w-5 h-5', activeTab === 'home' && 'stroke-[2.4]')} />
        <span>হোম</span>
      </button>

      {/* Sell Tab */}
      <button
        type="button"
        onClick={() => setView('sell')}
        className={cn(
          'flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[52px] text-xs transition-colors cursor-pointer',
          activeTab === 'sell' ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <ShoppingCart className={cn('w-5 h-5', activeTab === 'sell' && 'stroke-[2.4]')} />
        <span>বিক্রি</span>
      </button>

      {/* Center Voice Mic Button */}
      <button
        type="button"
        onClick={() => openSheet('bhai')}
        className="w-[58px] h-[58px] -mt-6 rounded-full bg-teal-600 hover:bg-teal-500 text-white border-4 border-background flex items-center justify-center shadow-lg shadow-teal-600/30 active:scale-95 transition-transform cursor-pointer"
        aria-label="হ্যালো খাতাকে বলুন"
      >
        <Mic className="w-6 h-6 stroke-[2.2]" />
      </button>

      {/* Khata Tab */}
      <button
        type="button"
        onClick={() => setView('khata')}
        className={cn(
          'flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[52px] text-xs transition-colors cursor-pointer',
          activeTab === 'khata' ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <BookOpen className={cn('w-5 h-5', activeTab === 'khata' && 'stroke-[2.4]')} />
        <span>খাতা</span>
      </button>

      {/* More Tab */}
      <button
        type="button"
        onClick={() => setView('more')}
        className={cn(
          'flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[52px] text-xs transition-colors cursor-pointer',
          activeTab === 'more' ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <LayoutGrid className={cn('w-5 h-5', activeTab === 'more' && 'stroke-[2.4]')} />
        <span>আরো</span>
      </button>
    </nav>
  );
}
