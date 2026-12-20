'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { LegacyPropertyHomeConfig } from '@/data/properties/legacy-home';
import { getGsapPlugins, isMobileViewport, prefersReducedMotion } from '@/lib/gsap';
import styles from './StorySection.module.css';

export interface StorySectionProps {
  storyRow1: LegacyPropertyHomeConfig['storyRow1'];
  storyRow2: LegacyPropertyHomeConfig['storyRow2'];
  propertyTitle: string;
}

function ScrubWords({ text }: { text: string }) {
  const tokens = text.split(/(\s+)/);
  return (
    <>
      {tokens.map((token, idx) =>
        /^\s+$/.test(token) ? (
          <span key={`sp-${idx}`}>{token}</span>
        ) : (
          <span key={`w-${idx}`} data-scrub-word className={styles.scrubWord}>
            {token}
          </span>
        ),
      )}
    </>
  );
}

export function StorySection({
  storyRow1,
  storyRow2,
  propertyTitle,
}: StorySectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bandOneCopyRef = useRef<HTMLDivElement | null>(null);
  const recessStageRef = useRef<HTMLDivElement | null>(null);
  const landscapeRef = useRef<HTMLElement | null>(null);
  const tallShowcaseRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (
      !root ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      prefersReducedMotion()
    ) {
      return;
    }

    const { gsap, ScrollTrigger } = getGsapPlugins();
    const isMobile = isMobileViewport();
    const ctx = gsap.context(() => {
      // Smooth heading & CTA reveals
      const revealEls = gsap.utils.toArray<HTMLElement>('[data-story-reveal]');
      revealEls.forEach((el) => {
        gsap.fromTo(
          el,
          { y: isMobile ? 12 : 24, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: isMobile ? 0.45 : 0.85,
            ease: isMobile ? 'power2.out' : 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          },
        );
      });

      // Prinsengracht 158 · Jordaan style word-by-word scroll-scrubbed opacity reveal (desktop); clean single reveal on mobile
      const scrubBlocks = gsap.utils.toArray<HTMLElement>('[data-scrub-block]');
      scrubBlocks.forEach((block) => {
        if (isMobile) {
          gsap.fromTo(
            block,
            { opacity: 0.25 },
            {
              opacity: 1,
              duration: 0.5,
              ease: 'power2.out',
              clearProps: 'opacity',
              scrollTrigger: {
                trigger: block,
                start: 'top 88%',
                once: true,
              },
            },
          );
          return;
        }

        const words = Array.from(block.querySelectorAll<HTMLElement>('[data-scrub-word]'));
        if (words.length === 0) return;

        const overlap = 3;
        const applyProgress = (progress: number) => {
          const total = words.length;
          const cursor = progress * (total + overlap);
          words.forEach((word, idx) => {
            const local = Math.max(0, Math.min(1, (cursor - idx) / overlap));
            word.style.opacity = (0.14 + 0.86 * local).toFixed(3);
          });
        };

        applyProgress(0);

        ScrollTrigger.create({
          trigger: block,
          start: 'top 84%',
          end: 'bottom 46%',
          scrub: true,
          onUpdate: (self) => applyProgress(self.progress),
        });
      });

      // Scroll-linked parallax matching hoteldutassosorrento.com (desktop only)
      if (!isMobile && bandOneCopyRef.current) {
        gsap.fromTo(
          bandOneCopyRef.current,
          { y: 20 },
          {
            y: -22,
            ease: 'none',
            scrollTrigger: {
              trigger: bandOneCopyRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );
      }

      if (!isMobile && recessStageRef.current) {
        gsap.fromTo(
          recessStageRef.current,
          { y: 14 },
          {
            y: -16,
            ease: 'none',
            scrollTrigger: {
              trigger: recessStageRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );
      }

      if (!isMobile && landscapeRef.current) {
        gsap.fromTo(
          landscapeRef.current,
          { y: 16 },
          {
            y: -16,
            ease: 'none',
            scrollTrigger: {
              trigger: landscapeRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );
      }

      if (!isMobile && tallShowcaseRef.current) {
        gsap.fromTo(
          tallShowcaseRef.current,
          { y: -22 },
          {
            y: 24,
            ease: 'none',
            scrollTrigger: {
              trigger: tallShowcaseRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        );
      }
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="our-story"
      ref={sectionRef}
      className={styles.wrapper}
      aria-labelledby="our-story-heading"
    >
      {/* Band 1: "WHERE time STOPS" inspired centered recessed-frame band */}
      <div className={styles.bandOne}>
        <div className={styles.bandOneInner}>
          <p className={styles.topStamp} data-story-reveal>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            <span>Our Story &middot; {propertyTitle}</span>
          </p>

          <h2 id="our-story-heading" className={styles.centeredHeading} data-story-reveal>
            <span className={styles.headingRoman}>{storyRow1.headingLead}</span>{' '}
            <em className={styles.headingAccent}>{storyRow1.headingEm}</em>
          </h2>

          <div className={styles.bandOneGrid}>
            <div ref={bandOneCopyRef} className={styles.bandOneCopy} data-scrub-block>
              <p className={styles.lede} data-no-parallax>
                <ScrubWords text={storyRow1.lede} />
              </p>
              {storyRow1.paragraphs.length > 0 ? (
                <div className={styles.bodyGroup}>
                  {storyRow1.paragraphs.map((paragraph, idx) => (
                    <p key={idx} className={styles.body} data-no-parallax>
                      <ScrubWords text={paragraph} />
                    </p>
                  ))}
                </div>
              ) : null}
            </div>

            {/* 4-layer sculpted architectural recessed frame */}
            <div ref={recessStageRef} className={styles.recessStage}>
              <div className={styles.recessOuter}>
                <div className={styles.recessMolding}>
                  <div className={styles.recessMat}>
                    <figure className={styles.recessWindow}>
                      <Image
                        src={storyRow1.image}
                        alt={storyRow1.imageAlt}
                        fill
                        sizes="(max-width: 768px) 84vw, 22vw"
                        className={styles.coverImg}
                      />
                    </figure>
                  </div>
                </div>
              </div>
            </div>

            {/* Intentional negative space balancing the left copy column */}
            <div className={styles.bandOneSpacer} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Band 2: "A SANCTUARY OF quiet EASE" inspired 60/40 asymmetric split */}
      <div className={styles.bandTwo}>
        <div className={styles.bandTwoLeft}>
          <h2 className={styles.sanctuaryHeading} data-story-reveal>
            <span className={styles.headingRoman}>{storyRow2.headingLead}</span>{' '}
            <em className={styles.headingAccent}>{storyRow2.headingEm}</em>
          </h2>

          <figure ref={landscapeRef} className={styles.landscapePhoto}>
            <Image
              src={storyRow2.image}
              alt={storyRow2.imageAlt}
              fill
              sizes="(max-width: 768px) 92vw, 40vw"
              className={styles.coverImg}
            />
          </figure>

          <p className={styles.sanctuaryLede} data-scrub-block data-no-parallax>
            <ScrubWords text={storyRow2.lede} />
          </p>

          {storyRow2.body ? (
            <p className={styles.sanctuaryBody} data-scrub-block data-no-parallax>
              <ScrubWords text={storyRow2.body} />
            </p>
          ) : null}

          <Link href={storyRow2.ctaHref} className={styles.emblemCta} data-story-reveal>
            <svg
              className={styles.emblemSvg}
              viewBox="0 0 94 117"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path d="M0 3H94" stroke="#c6a667" strokeWidth="4" />
              <path d="M0 114H94" stroke="#c6a667" strokeWidth="4" />
              <rect
                x="15"
                y="26"
                width="64"
                height="65"
                stroke="#17291e"
                strokeWidth="3.5"
              />
              <path d="M47 26V44M47 73V91M15 58.5H33M61 58.5H79" stroke="#17291e" strokeWidth="3.5" />
              <rect
                x="33"
                y="44.5"
                width="28"
                height="28"
                stroke="#17291e"
                strokeWidth="3.5"
              />
              <rect
                x="41"
                y="52.5"
                width="12"
                height="12"
                stroke="#c6a667"
                strokeWidth="3"
              />
            </svg>
            <span className={styles.emblemLabel}>{storyRow2.ctaLabel}</span>
          </Link>
        </div>

        <div className={styles.bandTwoRight} aria-hidden="true">
          <div ref={tallShowcaseRef} className={styles.tallShowcase}>
            <Image
              src={storyRow1.image}
              alt=""
              fill
              sizes="40vw"
              className={styles.coverImg}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
