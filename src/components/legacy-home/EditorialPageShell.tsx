'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { CustomCursor } from './CustomCursor';
import styles from './EditorialPageShell.module.css';

export interface EditorialPageShellProps {
  breadcrumbLabel: string;
  heroTitle: ReactNode;
  heroTagline: string;
  heroImage: string;
  heroImageAlt: string;
  bookingHref?: string;
  homeHref?: string;
  children: ReactNode;
}

export function EditorialPageShell({
  breadcrumbLabel,
  heroTitle,
  heroTagline,
  heroImage,
  heroImageAlt,
  homeHref,
  children,
}: EditorialPageShellProps) {
  const pathname = usePathname();
  const resolvedHomeHref =
    homeHref ??
    (pathname?.startsWith('/dhanbad')
      ? '/dhanbad'
      : pathname?.startsWith('/bodhgaya')
        ? '/bodhgaya'
        : '/');

  return (
    <div className={styles.shell}>
      <CustomCursor />

      <section className={styles.hero}>
        <div className={styles.heroBg} aria-hidden="true">
          <Image
            src={heroImage}
            alt={heroImageAlt}
            fill
            sizes="100vw"
            className={styles.heroImg}
            priority
          />
        </div>
        <div className={styles.heroScrim} aria-hidden="true" />

        <div className={styles.heroContent}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <Link href={resolvedHomeHref}>Home</Link>
            <span aria-hidden="true">/</span>
            <span>{breadcrumbLabel}</span>
          </nav>
          <h1 className={styles.heroTitle}>{heroTitle}</h1>
          <p className={styles.heroTag}>{heroTagline}</p>
        </div>

        <div className={styles.heroWave} aria-hidden="true">
          <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
            <path d="M0,150 H1440 V28 C1230,22 1040,16 760,40 C480,64 300,150 0,150 Z" />
          </svg>
        </div>
      </section>

      <main>{children}</main>
    </div>
  );
}
