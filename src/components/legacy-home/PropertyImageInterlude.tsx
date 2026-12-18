'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { getGsapPlugins, prefersReducedMotion } from '@/lib/gsap';
import styles from './PropertyImageInterlude.module.css';

export interface PropertyImageInterludeProps {
  src: string;
  alt: string;
}

export function PropertyImageInterlude({ src, alt }: PropertyImageInterludeProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const mediaEl = mediaRef.current;
    if (
      !sectionEl ||
      !mediaEl ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      prefersReducedMotion()
    ) {
      return;
    }

    const { gsap } = getGsapPlugins();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        mediaEl,
        { yPercent: -15 },
        {
          yPercent: 15,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className={styles.section}
      aria-label={alt}
      data-no-parallax
    >
      <div ref={mediaRef} className={styles.media}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes="100vw"
          className={styles.image}
        />
      </div>
    </section>
  );
}
