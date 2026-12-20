'use client';

import { usePathname } from 'next/navigation';
import { HomeNav } from '@/components/home/HomeNav';

export function Header() {
  const pathname = usePathname();

  if (pathname === '/admin' || pathname?.startsWith('/admin/')) {
    return null;
  }

  return <HomeNav />;
}
