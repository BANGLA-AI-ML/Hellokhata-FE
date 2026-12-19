'use client';

import React from 'react';
import { useSmeStore } from '@/components/sme/store';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { V2InvoiceChat } from '@/components/ai/V2InvoiceChat';

export default function StoreAiPage() {
  const { setView } = useSmeStore();

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-4xl mx-auto bg-background">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('home')}
            className="p-2 rounded-lg hover:bg-muted text-muted-foreground"
            aria-label="Back to shop"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold text-foreground">
                AI সহায়ক (Basic Shop V2)
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full bg-primary/10 text-primary">
                <Sparkles className="w-3 h-3" />
                ERP V2
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              ERP-অনুমোদিত প্রস্তাব, কনফার্মেশন ও রিসিট ভিত্তিক সহায়ক
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <V2InvoiceChat appMode="BASIC_SHOP" />
      </div>
    </div>
  );
}
