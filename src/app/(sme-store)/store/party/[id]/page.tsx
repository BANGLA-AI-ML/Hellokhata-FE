// Hello Khata SME Store - Specific Party Ledger Detail Page
// হ্যালো খাতা নির্দিষ্ট কাস্টমার বা সাপ্লায়ার খতিয়ান ডাইনামিক পেজ

'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import StorePartyPage from '../page';

export default function StorePartyDetailPage() {
  const params = useParams();
  const id = typeof params?.id === 'string' ? params.id : Array.isArray(params?.id) ? params.id[0] : undefined;

  return <StorePartyPage partyId={id} />;
}
