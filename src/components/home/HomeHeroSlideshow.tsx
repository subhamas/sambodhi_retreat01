'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { getGsapPlugins, prefersReducedMotion } from './gsapHome';
import styles from './HomeHeroSlideshow.module.css';

interface HeroSlide {
  src: string;
  alt: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/bodhgaya/hero-main.webp',
    alt: 'Sambodhi Retreat architecture and lush gardens surrounded by trees',
  },
  {
    src: '/images/bodhgaya/destination.webp',
    alt: 'Sambodhi Retreat Bodhgaya courtyard illuminated at dusk',
  },
  {
    src: '/images/shared/story-grounds-1.webp',
    alt: 'Tree-lined pathway and manicured lawns at Sambodhi Retreat',
  },
  {
    src: '/images/bodhgaya/gallery/nature.webp',
    alt: 'Peaceful natural greenery and open grounds at Sambodhi Retreat',
  },
];

const HERO_WORDMARK = 'SAMBODHI RETREAT';
const SLIDE_INTERVAL_MS = 6500;

// Deterministic per-character fall physics matching cafetroebel.estrela.studio letter-fall.
const CHAR_FALL_PARAMS = HERO_WORDMARK.split('').map((_, i) => ({
  y: 130 + ((i * 53) % 140),
  x: ((i * 37) % 36) - 18,
  rotation: ((i * 29) % 44) - 22,
  delayWeight: ((i * 17) % 10) * 0.03,
}));

export function HomeHeroSlideshow() {
  const pinRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const midRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<HTMLParagraphElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scrollCueRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const heroEl = heroRef.current;
    const pinEl = pinRef.current;
    if (!heroEl || !pinEl || prefersReducedMotion()) return;

    const { gsap } = getGsapPlugins();
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    let currentIndex = 0;
    let intervalId: number | undefined;
    let playIntro: (() => void) | undefined;
    let cleanupSlideshow = () => {};
    let heroIsVisible = false;

    const ctx = gsap.context(() => {
      const slides = slideRefs.current.filter(
        (node): node is HTMLDivElement => node !== null
      );
      const chars = charRefs.current.filter(
        (node): node is HTMLSpanElement => node !== null
      );

      slides.forEach((slide, index) => {
        gsap.set(slide, {
          opacity: index === 0 ? 1 : 0,
          scale: index === 0 && !isMobile ? 1.05 : 1.0,
          zIndex: index === 0 ? 1 : 0,
        });
      });

      if (stageRef.current) {
        gsap.from(stageRef.current, {
          opacity: 0.72,
          duration: isMobile ? 0.55 : 1.4,
          ease: 'power2.out',
          clearProps: 'opacity',
        });
      }

      if (slides[0] && !isMobile) {
        gsap.to(slides[0], {
          scale: 1.0,
          duration: 7.2,
          ease: 'none',
        });
      }

      // Entrance animation (waits for LoadingCurtain to finish and unmount)
      const introTl = gsap.timeline({ paused: true });

      if (isMobile && titleRef.current) {
        introTl.from(titleRef.current, {
          y: 12,
          opacity: 0,
          duration: 0.72,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      } else if (chars.length > 0) {
        introTl.from(chars, {
          yPercent: 110,
          opacity: 0,
          duration: 0.9,
          stagger: 0.028,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      const midTargets = [metaRef.current, descRef.current, ctaRef.current].filter(
        (node): node is HTMLParagraphElement | HTMLDivElement => node !== null
      );
      if (midTargets.length > 0) {
        introTl.from(
          midTargets,
          {
            opacity: 0,
            y: 16,
            duration: isMobile ? 0.52 : 0.8,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          '-=0.55'
        );
      }

      playIntro = () => {
        introTl.play();
      };

      if (document.documentElement.dataset.curtainDone === 'true') {
        playIntro();
      } else {
        window.addEventListener('sambodhi:curtain-done', playIntro, { once: true });
      }

      // Scroll-driven letter-fall + background soften (cafetroebel.estrela.studio reference)
      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: pinEl,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.55,
        },
      });

      if (isMobile && titleRef.current) {
        scrollTl.to(titleRef.current, {
          opacity: 0,
          y: -16,
          ease: 'power1.out',
          duration: 0.45,
        });
      } else {
        chars.forEach((charEl, idx) => {
          const params = CHAR_FALL_PARAMS[idx] ?? { y: 160, x: 0, rotation: 10, delayWeight: 0 };
          scrollTl.to(
            charEl,
            {
              y: params.y,
              x: params.x,
              rotation: params.rotation,
              opacity: 0,
              ease: 'power2.in',
              duration: 0.65,
            },
            params.delayWeight
          );
        });
      }

      if (midRef.current) {
        scrollTl.to(
          midRef.current,
          {
            opacity: 0,
            y: -24,
            duration: 0.45,
            ease: 'power1.out',
          },
          0
        );
      }

      if (scrollCueRef.current) {
        scrollTl.to(
          scrollCueRef.current,
          {
            opacity: 0,
            y: 12,
            duration: 0.25,
            ease: 'power1.out',
          },
          0
        );
      }

      if (stageRef.current && !isMobile) {
        scrollTl.to(
          stageRef.current,
          {
            scale: 1.08,
            filter: 'blur(5px)',
            duration: 1,
            ease: 'none',
          },
          0
        );
      }

      if (slides.length > 1) {
        const advanceSlide = () => {
          const prevIndex = currentIndex;
          const nextIndex = (currentIndex + 1) % slides.length;
          currentIndex = nextIndex;

          const prevSlide = slides[prevIndex];
          const nextSlide = slides[nextIndex];
          if (!prevSlide || !nextSlide) return;

          gsap.set(nextSlide, { zIndex: 2, opacity: 0, scale: 1.0 });
          gsap.set(prevSlide, { zIndex: 1 });

          gsap.to(nextSlide, {
            opacity: 1,
            duration: isMobile ? 0.55 : 1.4,
            ease: 'power2.inOut',
          });

          if (!isMobile) {
            gsap.to(nextSlide, {
              scale: 1.055,
              duration: 7.2,
              ease: 'none',
            });
          }

          gsap.to(prevSlide, {
            opacity: 0,
            duration: isMobile ? 0.55 : 1.4,
            ease: 'power2.inOut',
            onComplete: () => {
              gsap.set(prevSlide, { zIndex: 0, scale: 1.0 });
              gsap.set(nextSlide, { zIndex: 1 });
            },
          });
        };

        const startSlideshow = () => {
          if (intervalId !== undefined || document.hidden || !heroIsVisible) return;
          intervalId = window.setInterval(
            advanceSlide,
            isMobile ? SLIDE_INTERVAL_MS + 2500 : SLIDE_INTERVAL_MS
          );
        };
        const stopSlideshow = () => {
          if (intervalId === undefined) return;
          window.clearInterval(intervalId);
          intervalId = undefined;
        };
        const observer =
          typeof IntersectionObserver !== 'undefined'
            ? new IntersectionObserver(([entry]) => {
                heroIsVisible = Boolean(entry?.isIntersecting);
                if (heroIsVisible) startSlideshow();
                else stopSlideshow();
              }, { threshold: 0.05 })
            : undefined;
        const onVisibilityChange = () => {
          if (document.hidden) stopSlideshow();
          else startSlideshow();
        };

        observer?.observe(heroEl);
        document.addEventListener('visibilitychange', onVisibilityChange);
        if (!observer) {
          heroIsVisible = true;
          startSlideshow();
        }
        cleanupSlideshow = () => {
          stopSlideshow();
          observer?.disconnect();
          document.removeEventListener('visibilitychange', onVisibilityChange);
        };
      }
    }, pinRef);

    return () => {
      cleanupSlideshow();
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
      if (playIntro) {
        window.removeEventListener('sambodhi:curtain-done', playIntro);
      }
      ctx.revert();
    };
  }, []);

  return (
    <div ref={pinRef} className={styles.heroPin}>
      <section ref={heroRef} className={styles.hero} aria-label="Sambodhi Retreat">
        <div ref={stageRef} className={styles.stage} aria-hidden="true">
          {HERO_SLIDES.map((slide, index) => (
            <div
              key={slide.src}
              ref={(el) => {
                slideRefs.current[index] = el;
              }}
              className={styles.slide}
              style={{ opacity: index === 0 ? 1 : 0 }}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className={styles.image}
              />
            </div>
          ))}
        </div>

        <div className={styles.scrim} aria-hidden="true" />

        <div className={styles.contentWrap}>
          {/* Editorial mid-hero strip matching cafetroebel.estrela.studio */}
          <div ref={midRef} className={styles.heroMid}>
            <p ref={metaRef} className={styles.metaNote}>
              <span>Sanctuary stays</span>
              <span>Bodhgaya &amp; Dhanbad</span>
            </p>

            <p ref={descRef} className={styles.description}>
              Discover a peaceful retreat where nature, comfort and meaningful
              experiences come together.
            </p>

            <div ref={ctaRef} className={styles.actions}>
              <Link href="#discover" className={styles.editorialLink}>
                <span>Explore the Retreat</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Monumental bottom wordmark with per-character scroll-fall spans */}
          <h1 ref={titleRef} className={styles.title} aria-label="Sambodhi Retreat">
            {(() => {
              let globalIdx = 0;
              return HERO_WORDMARK.split(' ').map((word, wordIdx, words) => {
                const wordChars = word.split('').map((char) => {
                  const idx = globalIdx;
                  globalIdx += 1;
                  return (
                    <span
                      key={`${char}-${idx}`}
                      ref={(el) => {
                        charRefs.current[idx] = el;
                      }}
                      className={styles.titleChar}
                      aria-hidden="true"
                    >
                      {char}
                    </span>
                  );
                });

                let spaceNode = null;
                if (wordIdx < words.length - 1) {
                  const spaceIdx = globalIdx;
                  globalIdx += 1;
                  spaceNode = (
                    <span
                      key={`space-${spaceIdx}`}
                      ref={(el) => {
                        charRefs.current[spaceIdx] = el;
                      }}
                      className={styles.titleSpace}
                      aria-hidden="true"
                    >
                      {'\u00A0'}
                    </span>
                  );
                }

                return (
                  <span key={`${word}-${wordIdx}`} className={styles.titleWordWrap}>
                    <span className={styles.titleWord}>{wordChars}</span>
                    {spaceNode}
                  </span>
                );
              });
            })()}
          </h1>
        </div>

        <a
          ref={scrollCueRef}
          href="#discover"
          className={styles.scrollCue}
          aria-label="Scroll to discover"
        >
          <span>Scroll</span>
          <ArrowDown size={15} strokeWidth={1.6} aria-hidden="true" />
        </a>
      </section>
    </div>
  );
}
