'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getGsapPlugins } from '@/lib/gsap';
import styles from './LoadingCurtain.module.css';

const RING_TEXT = 'SAMBODHI RETREAT • SAMBODHI RETREAT • ';

const LEFT_PALM_LEAVES = [
  { id: 'left-1', src: '/images/loader-logo/frond-1.webp', width: 420, height: 195, className: styles.leftLeaf1 },
  { id: 'left-2', src: '/images/loader-logo/frond-2.webp', width: 420, height: 237, className: styles.leftLeaf2 },
  { id: 'left-3', src: '/images/loader-logo/frond-3.webp', width: 420, height: 310, className: styles.leftLeaf3 },
  { id: 'left-4', src: '/images/loader-logo/frond-4.webp', width: 420, height: 274, className: styles.leftLeaf4 },
  { id: 'left-5', src: '/images/loader-logo/frond-6.webp', width: 420, height: 377, className: styles.leftLeaf5 },
  { id: 'left-6', src: '/images/loader-logo/frond-5.webp', width: 420, height: 305, className: styles.leftLeaf6 },
] as const;

const RIGHT_PALM_LEAVES = [
  { id: 'right-1', src: '/images/loader-logo/frond-1.webp', width: 420, height: 195, className: styles.rightLeaf1 },
  { id: 'right-2', src: '/images/loader-logo/frond-2.webp', width: 420, height: 237, className: styles.rightLeaf2 },
  { id: 'right-3', src: '/images/loader-logo/frond-3.webp', width: 420, height: 310, className: styles.rightLeaf3 },
  { id: 'right-4', src: '/images/loader-logo/frond-4.webp', width: 420, height: 274, className: styles.rightLeaf4 },
  { id: 'right-5', src: '/images/loader-logo/frond-6.webp', width: 420, height: 377, className: styles.rightLeaf5 },
  { id: 'right-6', src: '/images/loader-logo/frond-5.webp', width: 420, height: 305, className: styles.rightLeaf6 },
] as const;

export function LoadingCurtain() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>('visible');
  const curtainRef = useRef<HTMLDivElement>(null);
  const fabricRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setPhase('done');
      document.documentElement.dataset.curtainDone = 'true';
      window.dispatchEvent(new CustomEvent('sambodhi:curtain-done'));
      return;
    }

    delete document.documentElement.dataset.curtainDone;
    setPhase('visible');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const exitTimer = setTimeout(() => {
      setPhase('exiting');
      document.body.style.overflow = previousOverflow;
    }, 2550);

    const doneTimer = setTimeout(() => {
      setPhase('done');
      document.documentElement.dataset.curtainDone = 'true';
      window.dispatchEvent(new CustomEvent('sambodhi:curtain-done'));
    }, 3350);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [pathname]);

  // Fabric sway & realistic pull-up curtain physics
  useEffect(() => {
    if (phase === 'done') return;
    const fabricEl = fabricRef.current;
    const innerEl = innerRef.current;
    if (!fabricEl) return;

    const { gsap } = getGsapPlugins();
    const isMobile = window.matchMedia('(max-width: 767px)').matches;

    if (phase === 'visible') {
      const ctx = gsap.context(() => {
        gsap.set(fabricEl, {
          y: '0%',
          scaleX: 1.02,
          scaleY: 1,
          skewX: 0,
          rotateX: 0,
          transformOrigin: 'top center',
          transformPerspective: 1200,
        });
        if (isMobile) return;
        gsap.to(fabricEl, {
          skewX: 0.55,
          scaleX: 1.03,
          duration: 2.4,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
        });
      }, curtainRef);
      return () => ctx.revert();
    }

    if (phase === 'exiting') {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline();

        if (innerEl) {
          tl.to(
            innerEl,
            {
              y: -36,
              opacity: 0,
              duration: 0.38,
              ease: 'power2.in',
            },
            0
          );
        }

        // 1. Initial rigging tug: fabric bunches slightly and catches air
        tl.to(
          fabricEl,
          {
            y: '-3%',
            scaleY: 0.965,
            scaleX: 1.04,
            skewX: 0.9,
            rotateX: 4,
            duration: 0.14,
            ease: 'power2.in',
          },
          0
        );

        // 2. Upward pull: fabric stretches slightly under inertia and billows as it clears
        tl.to(fabricEl, {
          y: '-116%',
          scaleY: isMobile ? 1 : 1.08,
          scaleX: isMobile ? 1 : 0.97,
          skewX: isMobile ? 0 : -1.3,
          rotateX: isMobile ? 0 : 9,
          duration: isMobile ? 0.52 : 0.66,
          ease: 'power3.inOut',
        });
      }, curtainRef);

      return () => ctx.revert();
    }
  }, [phase]);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      key={pathname}
      ref={curtainRef}
      className={[styles.curtain, phase === 'exiting' ? styles.curtainExiting : '']
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      {/* Draped forest-green curtain backdrop */}
      <div ref={fabricRef} className={styles.curtainBg} aria-hidden="true">
        <Image
          src="/images/loader-curtain-bg.png"
          alt=""
          fill
          priority
          unoptimized
          quality={100}
          sizes="100vw"
          className={styles.curtainBgImg}
        />
        <div className={styles.curtainSheen} aria-hidden="true" />
      </div>

      <div ref={innerRef} className={styles.inner}>
        <div className={styles.emblemWrap}>
          {/* Circular rotating text ring around the logo */}
          <svg
            className={styles.ringTextSvg}
            viewBox="0 0 360 360"
            aria-hidden="true"
          >
            <defs>
              <path
                id="sambodhi-circle-path"
                d="M 180,180 m -148,0 a 148,148 0 1,1 296,0 a 148,148 0 1,1 -296,0"
              />
            </defs>
            <text className={styles.ringText}>
              <textPath
                href="#sambodhi-circle-path"
                startOffset="0%"
                textLength="912"
                lengthAdjust="spacing"
              >
                {RING_TEXT.split('').map((char, idx) => (
                  <tspan
                    key={`ring-ch-${idx}`}
                    className={styles.ringChar}
                    style={{ animationDelay: `${0.2 + idx * 0.028}s` }}
                  >
                    {char}
                  </tspan>
                ))}
              </textPath>
            </text>
          </svg>

          <div className={styles.logoStage}>
            <div className={styles.palmGroup}>
              {/* Twin crossed palm trunks */}
              <Image
                src="/images/loader-logo/trunk-left.webp"
                alt=""
                width={138}
                height={420}
                priority
                className={`${styles.part} ${styles.trunkLeft}`}
              />
              <Image
                src="/images/loader-logo/trunk-right.webp"
                alt=""
                width={187}
                height={420}
                priority
                className={`${styles.part} ${styles.trunkRight}`}
              />

              {/* 6 individually targeted leaves for the left palm trunk (start after trunks finish at 1.07s) */}
              {LEFT_PALM_LEAVES.map((leaf, idx) => (
                <Image
                  key={leaf.id}
                  src={leaf.src}
                  alt=""
                  width={leaf.width}
                  height={leaf.height}
                  priority
                  className={`${styles.part} ${styles.leaf} ${leaf.className}`}
                  style={{ animationDelay: `${1.1 + idx * 0.07}s` }}
                />
              ))}

              {/* 6 individually targeted leaves for the right palm trunk */}
              {RIGHT_PALM_LEAVES.map((leaf, idx) => (
                <Image
                  key={leaf.id}
                  src={leaf.src}
                  alt=""
                  width={leaf.width}
                  height={leaf.height}
                  priority
                  className={`${styles.part} ${styles.leaf} ${leaf.className}`}
                  style={{ animationDelay: `${1.25 + idx * 0.07}s` }}
                />
              ))}
            </div>

            {/* Cottage & arched doorway */}
            <Image
              src="/images/loader-logo/hut.webp"
              alt=""
              width={420}
              height={364}
              priority
              className={`${styles.part} ${styles.hut}`}
            />
            <Image
              src="/images/loader-logo/door.webp"
              alt=""
              width={297}
              height={420}
              priority
              className={`${styles.part} ${styles.door}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
