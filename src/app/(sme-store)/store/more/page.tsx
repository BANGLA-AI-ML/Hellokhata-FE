// Hello Khata SME Store - More Menu View
// হ্যালো খাতা আরো মেনু ভিউ

'use client';

import React from 'react';
import { useSmeStore } from '@/components/sme/context';
import { bn } from '@/components/sme/utils';
import {
  Tag,
  Package,
  Wallet,
  Coins,
  Moon,
  BarChart3,
  Clock,
  Wrench,
  Bell,
  Settings,
  ChevronRight,
} from 'lucide-react';

export default function StoreMorePage() {
  const { db, setView, openSheet, gaps } = useSmeStore();
  const gapCount = gaps().length;

  const menuItems: Array<{
    id: string;
    icon: any;
    title: string;
    subtitle: string;
    badge?: string;
    badgeColor?: string;
    action: () => void;
  }> = [
    {
      id: 'products',
      icon: Tag,
      title: 'পণ্য ও স্টক',
      subtitle: `${bn(db.products.length)}টি পণ্য · স্টক গণনা`,
      action: () => setView('products'),
    },
    {
      id: 'purchase',
      icon: Package,
      title: 'কেনাকাটা',
      subtitle: 'সাপ্লায়ার ছাড়াও নগদ বা বাকিতে কেনা',
      action: () => setView('purchase'),
    },
    {
      id: 'expense',
      icon: Wallet,
      title: 'খরচ',
      subtitle: 'দোকান ভাড়া, বিদ্যুৎ বিল, চা-নাস্তা ইত্যাদি',
      action: () => openSheet('expense'),
    },
    {
      id: 'draw',
      icon: Coins,
      title: 'মালিকের টাকা',
      subtitle: 'দোকান থেকে নিজে নিলাম বা দোকানে টাকা দিলাম',
      action: () => openSheet('draw'),
    },
    {
      id: 'dayclose',
      icon: Moon,
      title: 'দিন শেষ',
      subtitle: 'ক্যাশ বাক্স গুনে হিসাব মেলান',
      action: () => setView('dayclose'),
    },
    {
      id: 'reports',
      icon: BarChart3,
      title: 'রিপোর্ট',
      subtitle: 'আজকের বিক্রি, লাভ-ক্ষতি ও সেরা পণ্য',
      action: () => setView('reports'),
    },
    {
      id: 'history',
      icon: Clock,
      title: 'সব লেনদেন',
      subtitle: 'ভুল এন্ট্রি খুঁজে বাতিল বা পরিবর্তন করুন',
      action: () => setView('history'),
    },
    {
      id: 'fixit',
      icon: Wrench,
      title: 'হিসাব ঠিক করুন',
      subtitle: gapCount ? `${bn(gapCount)}টা জিনিস পূরণ করা বাকি` : 'সব হিসাব ঠিক আছে',
      badge: gapCount ? `${bn(gapCount)}` : undefined,
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      action: () => setView('fixit'),
    },
    {
      id: 'sms',
      icon: Bell,
      title: 'SMS',
      subtitle: `ব্যালেন্স ${bn(db.sms.balance)}টি · রিমাইন্ডার ও রসিদ`,
      action: () => setView('sms'),
    },
    {
      id: 'settings',
      icon: Settings,
      title: 'সেটিংস',
      subtitle: 'দোকানের নাম, শুরুর ব্যালেন্স ও ব্যাকআপ',
      action: () => setView('settings'),
    },
  ];

  return (
    <div className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">আরো মেনু</h1>
      </header>

      <div className="bg-card border border-border rounded-2xl divide-y divide-border/60 overflow-hidden shadow-xs">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className="w-full p-3.5 flex items-center gap-3 text-left hover:bg-muted/40 transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-foreground">{item.title}</span>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground truncate">{item.subtitle}</span>
              </div>

              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
