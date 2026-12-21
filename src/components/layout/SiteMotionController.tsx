'use client';

import Lenis from 'lenis';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { getGsapPlugins, isMobileViewport, prefersReducedMotion } from '@/lib/gsap';

export function SiteMotionController() {
  const pathname = usePathname();

  // 1. Global Lenis smooth scroll synced with GSAP ScrollTrigger + anchor links (desktop only; native touch scroll on mobile)
  useEffect(() => {
    if (pathname?.startsWith('/admin') || prefersReducedMotion()) return;

    const isMobile = isMobileViewport();
    if (isMobile) {
      const onAnchorClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
        if (!anchor) return;
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#') return;
        const dest = document.querySelector(hash) as HTMLElement | null;
        if (!dest) return;

        event.preventDefault();
        dest.scrollIntoView({ behavior: 'smooth' });
      };

      document.addEventListener('click', onAnchorClick);
      return () => {
        document.removeEventListener('click', onAnchorClick);
      };
    }

    const { gsap, ScrollTrigger } = getGsapPlugins();
    const lenis = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.querySelector(hash) as HTMLElement | null;
      if (!dest) return;

      event.preventDefault();
      lenis.scrollTo(dest, { duration: 1.3 });
    };

    document.addEventListener('click', onAnchorClick);

    return () => {
      document.removeEventListener('click', onAnchorClick);
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
    };
  }, [pathname]);

  // 2. Site-wide GSAP + ScrollTrigger text reveals & image/text parallax (hoteldutassosorrento.com style)
  useEffect(() => {
    if (pathname?.startsWith('/admin') || prefersReducedMotion()) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const mainEl = document.getElementById('main');
    if (!mainEl) return;

    const isMobile = isMobileViewport();
    // The landing page has its own lightweight mobile reveal choreography.
    // Avoid adding a second set of heading reveals and scrubbed image parallax
    // on top of those effects while the user is scrolling.
    if (pathname === '/' && isMobile) return;

    const { gsap, ScrollTrigger, SplitText } = getGsapPlugins();
    const vh = window.innerHeight || 900;
    const splits: Array<ReturnType<typeof SplitText.create>> = [];

    let playH1Reveal: (() => void) | undefined;

    const ctx = gsap.context(() => {
      // A. Hero / page H1 reveal on internal routes (`/` runs its own hero choreography)
      if (pathname !== '/') {
        const h1 = mainEl.querySelector('h1');
        if (h1 && h1.textContent?.trim()) {
          let h1Tween: gsap.core.Tween;
          if (isMobile) {
            h1Tween = gsap.from(h1, {
              opacity: 0,
              y: 12,
              duration: 0.45,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
              paused: true,
            });
          } else {
            const split = SplitText.create(h1, {
              type: 'lines,words',
              mask: 'lines',
              tag: 'span',
              aria: 'none',
            });
            splits.push(split);

            h1Tween = gsap.from(split.words, {
              yPercent: 105,
              duration: 0.85,
              stagger: 0.05,
              ease: 'power3.out',
              clearProps: 'transform',
              paused: true,
              onComplete: () => split.revert(),
            });
          }

          playH1Reveal = () => {
            h1Tween.play();
          };

          if (document.documentElement.dataset.curtainDone === 'true') {
            playH1Reveal();
          } else {
            window.addEventListener('sambodhi:curtain-done', playH1Reveal, { once: true });
          }
        }
      }

      // B. Section H2 reveals on scroll
      const headings = Array.from(mainEl.querySelectorAll('h2')).filter(
        (h2) => Boolean(h2.textContent?.trim()) && !h2.closest('[data-no-parallax]')
      );
      headings.forEach((h2) => {
        if (isMobile) {
          gsap.from(h2, {
            opacity: 0,
            y: 12,
            duration: 0.42,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: h2,
              start: 'top 92%',
              once: true,
            },
          });
          return;
        }

        const split = SplitText.create(h2, {
          type: 'lines,words',
          mask: 'lines',
          tag: 'span',
          aria: 'none',
        });
        splits.push(split);

        gsap.from(split.words, {
          yPercent: 105,
          duration: 0.85,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform',
          onComplete: () => split.revert(),
          scrollTrigger: {
            trigger: h2,
            start: 'top 90%',
            once: true,
          },
        });
      });

      // C. Scrubbed image parallax inside cropped containers (all pages & viewports except hero/carousel/tiny icons)
      const images = Array.from(mainEl.querySelectorAll('img')).filter((img) => {
        if (img.closest('[data-no-parallax], [aria-roledescription="carousel"]')) {
          return false;
        }
        // Skip hero backgrounds (first section) & small inline icons/logos
        const firstSection = mainEl.querySelector('section');
        if (firstSection && firstSection.contains(img) && img.closest('[class*="hero"]')) {
          return false;
        }
        const parent = img.parentElement;
        if (!parent) return false;
        const rect = parent.getBoundingClientRect();
        if (rect.height < 110 || rect.width < 110) return false;

        // Skip non-cover images (e.g. logos/diagrams with object-fit: contain)
        const imgStyle = window.getComputedStyle(img);
        if (imgStyle.objectFit === 'contain') return false;

        return true;
      });

      const parallaxScale = isMobile ? 1.16 : 1.22;
      const parallaxTravel = isMobile ? 4 : 6;

      images.forEach((img) => {
        const triggerEl = img.parentElement;
        if (!triggerEl) return;

        // Ensure cropped container never reveals background color during parallax travel
        const parentStyle = window.getComputedStyle(triggerEl);
        if (parentStyle.overflow !== 'hidden' && parentStyle.overflow !== 'clip') {
          triggerEl.style.overflow = 'hidden';
        }

        gsap.fromTo(
          img,
          {
            yPercent: -parallaxTravel,
            scale: parallaxScale,
            transformOrigin: 'center center',
          },
          {
            yPercent: parallaxTravel,
            scale: parallaxScale,
            transformOrigin: 'center center',
            ease: 'none',
            scrollTrigger: {
              trigger: triggerEl,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      });

      // D. Scrubbed subtle vertical parallax on editorial text blocks (desktop, non-hero)
      if (!isMobile) {
        const textBlocks = Array.from(
          mainEl.querySelectorAll('section p[class*="lede"], section p[class*="body"], section p[class*="storyBody"]')
        ).filter((el) => {
          if (el.closest('[data-story-reveal], [data-no-parallax], [class*="hero"]')) {
            return false;
          }
          return true;
        });

        textBlocks.forEach((el) => {
          gsap.fromTo(
            el,
            { y: 14 },
            {
              y: -14,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            }
          );
        });
      }

      // E. Below-the-fold card & section entrance reveals on scroll
      if (pathname !== '/') {
        const blocks = Array.from(
          mainEl.querySelectorAll('main > section, main > article')
        ).slice(1, 24);
        blocks.forEach((block) => {
          if (block.closest('[aria-roledescription="carousel"]')) return;
          const rect = block.getBoundingClientRect();
          if (rect.top <= vh * 0.95) return;

          gsap.from(block, {
            opacity: 0,
            y: isMobile ? 12 : 20,
            duration: isMobile ? 0.6 : 0.78,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: block,
              start: 'top 90%',
              once: true,
            },
          });
        });
      }

      ScrollTrigger.refresh();
    }, mainEl);

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 350);

    return () => {
      window.clearTimeout(refreshTimer);
      if (playH1Reveal) {
        window.removeEventListener('sambodhi:curtain-done', playH1Reveal);
      }
      splits.forEach((s) => s.revert());
      ctx.revert();
    };
  }, [pathname]);

  return null;
}
