// Hello Khata SME Store - Route Layout
// হ্যালো খাতা ক্ষুদ্র ব্যবসায়ী স্টোর লেআউট

import type { Metadata, Viewport } from 'next';
import { SmeStoreProvider } from '@/components/sme/context';
import { SmeMobileFrame } from '@/components/sme/mobile-frame';

export const metadata: Metadata = {
  title: 'HelloKhata Mudi - ক্ষুদ্র ব্যবসায়ী খাতা',
  description: 'ছোট দোকান ও মুদির জন্য সহজ হিসাব খাতা ও পিওএস',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function SmeStoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SmeStoreProvider>
      <SmeMobileFrame>{children}</SmeMobileFrame>
    </SmeStoreProvider>
  );
}
