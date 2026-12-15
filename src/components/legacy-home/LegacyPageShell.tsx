'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BODHGAYA_LEGACY_HOME } from '@/data/properties/legacy-home';
import {
  LegacyBtnArrow,
  LegacyFabCalendarIcon,
  LegacyMapPinSmall,
} from './LegacyIcons';
import styles from './LegacyPropertyHome.module.css';
import inner from './LegacyInnerPages.module.css';

const CURVE_TOP_PATH = 'M0,150 H1440 V28 C1230,22 1040,16 760,40 C480,64 300,150 0,150 Z';

interface LegacyPageShellProps {
  breadcrumbLabel: string;
  titleLine1: string;
  titleLine2: string;
  heroTagline: string;
  heroImage: string;
  heroImageAlt: string;
  ctaBandTitle1?: string;
  ctaBandTitle2?: string;
  ctaBandBgImage?: string;
  showLocalePlace?: boolean;
  children: ReactNode;
}

export function LegacyPageShell({
  breadcrumbLabel,
  titleLine1,
  titleLine2,
  heroTagline,
  heroImage,
  heroImageAlt,
  ctaBandTitle1 = 'Your',
  ctaBandTitle2 = 'Escape',
  ctaBandBgImage,
  showLocalePlace = false,
  children,
}: LegacyPageShellProps) {
  const config = BODHGAYA_LEGACY_HOME;

  return (
    <div className={styles.legacyRoot}>
      <Link
        className={styles.fab}
        href="/book?property=bodhgaya"
        aria-label="Book your stay"
      >
        <LegacyFabCalendarIcon />
        <span>Book</span>
      </Link>

      <main id="main">
        <section className={inner.heroPage} aria-label={`${titleLine1} ${titleLine2}`}>
          <div className={inner.heroPageMedia}>
            <div className={inner.heroPageSlide}>
              <Image
                src={heroImage}
                alt={heroImageAlt}
                fill
                priority
                sizes="100vw"
              />
            </div>
            <div className={inner.heroPageScrim} aria-hidden="true" />
            <div className={inner.heroPageCenter}>
              <nav className={inner.crumbs} aria-label="Breadcrumb">
                <Link href="/bodhgaya">Home</Link>
                <span>/</span>
                <span>{breadcrumbLabel}</span>
              </nav>
              <h1 className={`${styles.outline} ${inner.heroPageTitle}`}>
                <b>{titleLine1}</b>
                <b>
                  <em>{titleLine2}</em>
                </b>
              </h1>
              <p className={styles.heroTag}>{heroTagline}</p>
              {config.heroMapHref && (
                <a
                  className={styles.heroMap}
                  href={config.heroMapHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <LegacyMapPinSmall />
                  <span>map</span>
                </a>
              )}
            </div>
            <div className={styles.heroWave} aria-hidden="true">
              <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
                <path d={CURVE_TOP_PATH} />
              </svg>
            </div>
          </div>
        </section>

        {children}

        {/* Shared Locale Strip (on-green) */}
        <section className={`${styles.section} ${styles.onGreen} ${inner.sectionTight}`}>
          <span className={`${styles.wm} ${styles.wmLeafbig} ${styles.wmBl}`} aria-hidden="true" />
          <div className={`${styles.curve} ${styles.curveTop} ${styles.curveMirror}`} aria-hidden="true">
            <svg viewBox="0 0 1440 150" preserveAspectRatio="none" className={`${styles.curveSvg} ${styles.curveGreen}`}>
              <path d={CURVE_TOP_PATH} />
            </svg>
          </div>

          <div className={`${styles.wrap} ${inner.locale}`}>
            {showLocalePlace && (
              <div>
                <p className={inner.localePlace}>
                  Resort
                  <br />
                  Bodhgaya
                  <br />
                  Gaya
                  <br />
                  Bihar
                </p>
              </div>
            )}
            <div>
              <h2>get in touch</h2>
              <p>Sambodhi Retreat</p>
              <p>Hathiyar, Bodhgaya, Gaya, Bihar &mdash; 824231, India</p>
            </div>
            <div>
              <h2>contact us</h2>
              <ul>
                <li>
                  <a href="tel:+917488535210">+91 74885 35210</a>
                </li>
                <li>
                  <a href="tel:+917488535208">+91 74885 35208</a>
                </li>
                <li>
                  <a href="mailto:info@sambodhiretreat.com">info@sambodhiretreat.com</a>
                </li>
              </ul>
            </div>
            <div>
              <h2>discover</h2>
              <ul>
                <li>
                  <Link href="/bodhgaya/gallery">photo gallery</Link>
                </li>
                <li>
                  <Link href="/blog">stories from sambodhi</Link>
                </li>
                <li>
                  <Link href="/bodhgaya/dining">dining</Link>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Shared CTA Band */}
        {ctaBandBgImage && (
          <section className={inner.ctaBand}>
            <div className={inner.ctaBandBg} aria-hidden="true">
              <Image src={ctaBandBgImage} alt="" fill sizes="100vw" />
            </div>
            <div className={inner.ctaBandIn}>
              <p className={styles.outline}>
                <b>{ctaBandTitle1}</b>
                <b>
                  <em>{ctaBandTitle2}</em>
                </b>
              </p>
              <p className={`${styles.lede} ${inner.ctaBandLead}`}>
                Rooms from &#8377;3,000 per night. Discover Sambodhi Retreat.
              </p>
              <div className={`${inner.btnRow} ${inner.btnRowCenter}`}>
                <Link className={`${styles.btn} ${styles.btnGold}`} href="/book?property=bodhgaya">
                  <span>book your stay</span>
                  <LegacyBtnArrow className={styles.btnArrow} />
                </Link>
                <Link className={`${styles.btn} ${inner.btnOnDark}`} href="/contact">
                  make an enquiry
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
