'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { HomeFooter } from '@/components/home/HomeFooter';
import { FooterSection } from '@/components/legacy-home/FooterSection';
import {
  BODHGAYA_LEGACY_HOME,
  DHANBAD_LEGACY_HOME,
} from '@/data/properties/legacy-home';

export function FooterGate({ children }: { children?: ReactNode }) {
  void children;
  const pathname = usePathname();
  if (pathname === '/') {
    return <HomeFooter />;
  }
  if (
    pathname === '/admin' ||
    pathname?.startsWith('/admin/') ||
    pathname === '/book' ||
    pathname?.startsWith('/book/')
  ) {
    return null;
  }
  const config = pathname?.startsWith('/dhanbad')
    ? DHANBAD_LEGACY_HOME
    : BODHGAYA_LEGACY_HOME;
  return <FooterSection config={config} />;
}
