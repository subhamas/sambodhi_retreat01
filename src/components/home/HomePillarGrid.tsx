'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { getGsapPlugins, prefersReducedMotion } from './gsapHome';

interface HomePillarGridProps {
  children: ReactNode;
  className?: string;
  svgClassName?: string;
}

export function HomePillarGrid({
  children,
  className,
  svgClassName,
}: HomePillarGridProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const [paths, setPaths] = useState<string[]>([]);

  // 1. Measure mobile card positions and build golden connector paths
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof window === 'undefined') return;

    const computePaths = () => {
      if (window.innerWidth >= 768) {
        setPaths([]);
        return;
      }

      const items = Array.from(listEl.querySelectorAll<HTMLElement>(':scope > li'));
      if (items.length < 4) {
        setPaths([]);
        return;
      }

      const listRect = listEl.getBoundingClientRect();
      const boxes = items.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left - listRect.left,
          right: r.right - listRect.left,
          top: r.top - listRect.top,
          bottom: r.bottom - listRect.top,
          midY: r.top - listRect.top + r.height / 2,
        };
      });

      const [c1, c2, c3, c4] = boxes as [
        (typeof boxes)[0],
        (typeof boxes)[0],
        (typeof boxes)[0],
        (typeof boxes)[0],
      ];

      const gap12Y = (c1.bottom + c2.top) / 2;
      const loop12 = 18;
      const p1 =
        c1.right + 16 <= c2.left
          ? `M ${c1.right} ${c1.midY} C ${c1.right + 20} ${c1.midY}, ${c2.left - 20} ${c2.midY}, ${c2.left} ${c2.midY}`
          : [
              `M ${c1.right} ${c1.midY}`,
              `C ${c1.right + loop12} ${c1.midY}, ${c1.right + loop12} ${gap12Y}, ${c1.right} ${gap12Y}`,
              `L ${c2.left} ${gap12Y}`,
              `C ${c2.left - loop12} ${gap12Y}, ${c2.left - loop12} ${c2.midY}, ${c2.left} ${c2.midY}`,
            ].join(' ');

      const rightLoopX = c2.right + 18;
      const p2 = `M ${c2.right} ${c2.midY} C ${rightLoopX} ${c2.midY}, ${rightLoopX} ${c3.midY}, ${c3.right} ${c3.midY}`;

      const leftLoopX = c3.left - 18;
      const p3 = `M ${c3.left} ${c3.midY} C ${leftLoopX} ${c3.midY}, ${leftLoopX} ${c4.midY}, ${c4.left} ${c4.midY}`;

      setPaths([p1, p2, p3]);
    };

    computePaths();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(computePaths)
        : undefined;
    ro?.observe(listEl);
    window.addEventListener('resize', computePaths, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', computePaths);
    };
  }, []);

  // 2. Progressive scroll-scrubbed reveal for cards + lines (with subtle golden glow while animating)
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof window === 'undefined') return;

    const items = Array.from(listEl.querySelectorAll<HTMLElement>(':scope > li'));
    if (items.length === 0) return;

    const reduced = prefersReducedMotion();
    const isMobile = window.innerWidth < 768;

    if (reduced) {
      items.forEach((card) => {
        card.style.opacity = '1';
        card.style.transform = '';
        card.style.boxShadow = '';
        card.style.borderColor = '';
      });
      pathRefs.current.forEach((p) => {
        if (!p) return;
        p.style.strokeDasharray = '';
        p.style.strokeDashoffset = '';
        p.style.filter = '';
      });
      return;
    }

    const { gsap, ScrollTrigger } = getGsapPlugins();

    if (!isMobile) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          items,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: listEl,
              start: 'top 86%',
              once: true,
            },
          }
        );
      }, listRef);

      return () => ctx.revert();
    }

    // Mobile uses a one-time, lightweight reveal instead of animating shadows and SVG paths on every scroll frame.
    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: listEl,
            start: 'top 84%',
            once: true,
          },
        }
      );
    }, listRef);

    return () => {
      ctx.revert();
    };
  }, [paths]);

  return (
    <ul ref={listRef} className={className} aria-label="Retreat highlights">
      {paths.length > 0 && (
        <svg className={svgClassName} aria-hidden="true">
          {paths.map((d, idx) => (
            <path
              key={idx}
              ref={(el) => {
                pathRefs.current[idx] = el;
              }}
              d={d}
            />
          ))}
        </svg>
      )}
      {children}
    </ul>
  );
}
