'use client';

import { usePathname } from 'next/navigation';
import { HomeNav } from '@/components/home/HomeNav';

export function Header() {
  const pathname = usePathname();

  if (
    pathname === '/admin' ||
    pathname?.startsWith('/admin/') ||
    pathname === '/book' ||
    pathname?.startsWith('/book/')
  ) {
    return null;
  }

  return <HomeNav />;
}
