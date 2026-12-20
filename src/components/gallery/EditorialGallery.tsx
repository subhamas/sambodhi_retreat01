'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { getGsapPlugins, prefersReducedMotion } from '@/lib/gsap';
import { useLiveContent } from '@/lib/use-live-content';
import type {
  GalleryPlacement,
  MediaAsset,
  Property,
  PropertySlug,
} from '@/types/content';
import styles from './EditorialGallery.module.css';

const CURVE_TOP_PATH = 'M0,150 H1440 V28 C1230,22 1040,16 760,40 C480,64 300,150 0,150 Z';
const DOME_COUNT = 9;
const MIN_SECTION_IMAGES = 5;

interface EditorialGalleryProps {
  initialProperties: Property[];
  scope?: PropertySlug | 'all';
}

interface GalleryDisplayItem {
  id: string;
  src: string;
  title: string;
  description?: string;
  alt: string;
  placement?: GalleryPlacement;
  propertySlug: PropertySlug;
  propertyName: string;
}

/**
 * Calculates coordinates along an inverted-U pointed temple-dome arch:
 * starts bottom-left (10%, 82%), curves inward to a pointed apex at (50%, 12%),
 * and descends symmetrically to bottom-right (90%, 82%).
 */
function getPointedDomePosition(index: number, total: number): { left: string; top: string } {
  const u = total <= 1 ? 0.5 : index / (total - 1);
  const d = Math.abs(u - 0.5) * 2;
  const side = u < 0.5 ? -1 : 1;
  const x = 50 + side * 40 * Math.pow(d, 0.72);
  const y = 12 + 70 * Math.pow(d, 1.32);
  return {
    left: `${x.toFixed(2)}%`,
    top: `${y.toFixed(2)}%`,
  };
}

function toDisplayItems(prop: Property): GalleryDisplayItem[] {
  return prop.gallery
    .filter((item) => item.published !== false)
    .map((item: MediaAsset, idx: number) => ({
      id: item.id || `${prop.slug}-${idx}-${item.src}`,
      src: item.src,
      title: item.title || item.alt,
      description: item.description,
      alt: item.alt,
      placement: item.placement,
      propertySlug: prop.slug,
      propertyName: prop.slug === 'bodhgaya' ? 'Bodhgaya' : 'Dhanbad',
    }));
}

/**
 * Collects additional unique verified images from the SAME property
 * (rooms, dining, venues, experiences, hero) when the property's gallery
 * has fewer than 9 published items. Never pulls from the other property.
 */
function collectSamePropertyExtras(
  prop: Property,
  existingSrcs: Set<string>
): GalleryDisplayItem[] {
  const extras: GalleryDisplayItem[] = [];
  const propertyName = prop.slug === 'bodhgaya' ? 'Bodhgaya' : 'Dhanbad';

  const tryPush = (asset: MediaAsset | undefined, idSuffix: string) => {
    if (!asset?.src || existingSrcs.has(asset.src)) return;
    existingSrcs.add(asset.src);
    extras.push({
      id: `${prop.slug}-extra-${idSuffix}`,
      src: asset.src,
      title: asset.title || asset.alt,
      description: asset.description,
      alt: asset.alt,
      propertySlug: prop.slug,
      propertyName,
    });
  };

  prop.rooms.forEach((r, i) => tryPush(r.images[0], `room-${i}`));
  prop.dining.forEach((d, i) => tryPush(d.images[0], `dining-${i}`));
  prop.eventVenues.forEach((v, i) => tryPush(v.image, `venue-${i}`));
  prop.experiences.forEach((e, i) => tryPush(e.image, `exp-${i}`));
  prop.heroImages.forEach((h, i) => tryPush(h, `hero-${i}`));

  return extras;
}

function buildDomeNine(prop: Property | undefined): GalleryDisplayItem[] {
  if (!prop) return [];
  const published = toDisplayItems(prop);
  const explicitDome = published.filter((i) => i.placement === 'dome');
  const unassigned = published.filter((i) => !i.placement);
  const explicitLower = published.filter((i) => i.placement === 'serpentine');

  const picked: GalleryDisplayItem[] = [];
  const seenIds = new Set<string>();
  const seenSrcs = new Set<string>();

  const addBatch = (items: GalleryDisplayItem[]) => {
    for (const item of items) {
      if (picked.length >= DOME_COUNT) break;
      if (seenIds.has(item.id) || seenSrcs.has(item.src)) continue;
      seenIds.add(item.id);
      seenSrcs.add(item.src);
      picked.push(item);
    }
  };

  addBatch(explicitDome);
  addBatch(unassigned);
  addBatch(explicitLower);

  if (picked.length < DOME_COUNT) {
    addBatch(collectSamePropertyExtras(prop, seenSrcs));
  }

  // Last-resort graceful pad from the same property's published pool if < 9 unique assets exist
  if (picked.length > 0 && picked.length < DOME_COUNT) {
    const base = [...picked];
    let idx = 0;
    while (picked.length < DOME_COUNT) {
      const srcItem = base[idx % base.length]!;
      picked.push({
        ...srcItem,
        id: `${srcItem.id}-pad-${idx}`,
      });
      idx += 1;
    }
  }

  return picked.slice(0, DOME_COUNT);
}

function buildSectionItems(
  pool: GalleryDisplayItem[],
  fallbackPool: GalleryDisplayItem[],
  minCount: number
): GalleryDisplayItem[] {
  if (pool.length >= minCount) return pool;
  const source = pool.length > 0 ? pool : fallbackPool;
  if (source.length === 0) return [];
  const result = [...pool];
  let idx = 0;
  while (result.length < minCount) {
    result.push(source[idx % source.length]!);
    idx += 1;
  }
  return result;
}

export function EditorialGallery({
  initialProperties,
  scope = 'all',
}: EditorialGalleryProps) {
  const liveContent = useLiveContent();
  const properties = liveContent?.properties ?? initialProperties;

  const [activeProperty, setActiveProperty] = useState<PropertySlug>(
    scope === 'dhanbad' ? 'dhanbad' : 'bodhgaya'
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scope === 'bodhgaya' || scope === 'dhanbad') {
      setActiveProperty(scope);
    }
  }, [scope]);

  // Coordinated GSAP full-page reveal animation (apex-outward dome, toggle, hero, marquee rows)
  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const { gsap } = getGsapPlugins();
    const ctx = gsap.context(() => {
      const heroTargets = document.querySelectorAll('h1, header + section p');
      if (heroTargets.length > 0) {
        gsap.from(heroTargets, {
          y: 16,
          opacity: 0.85,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      const domeNodes = rootEl.querySelectorAll('[data-dome-node]');
      if (domeNodes.length > 0) {
        gsap.from(domeNodes, {
          y: 14,
          scale: 0.96,
          opacity: 0.25,
          duration: 0.65,
          stagger: { each: 0.055, from: 'center' },
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      const centerEl = rootEl.querySelector('[data-dome-center]');
      if (centerEl) {
        gsap.from(centerEl, {
          y: 10,
          opacity: 0.2,
          duration: 0.6,
          delay: 0.22,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      const marqueeRows = rootEl.querySelectorAll('[data-marquee-row]');
      marqueeRows.forEach((row, idx) => {
        gsap.from(row, {
          y: 20,
          opacity: 0.15,
          duration: 0.75,
          delay: idx * 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: row,
            start: 'top 92%',
            once: true,
          },
        });
      });
    }, rootEl);

    return () => ctx.revert();
  }, []);

  const { activeDomeItems, lowerSections, orderedForLightbox } = useMemo(() => {
    const selectedProp =
      properties.find((p) => p.slug === activeProperty) ?? properties[0];

    const dome = buildDomeNine(selectedProp);
    const domeSrcSet = new Set(dome.map((d) => d.src));

    // Lower 3 horizontal marquee sections populated dynamically from published CMS content
    const allPublished = properties.flatMap((p) => toDisplayItems(p));
    const explicitStrip1 = allPublished.filter((i) => i.placement === 'strip-1');
    const explicitStrip2 = allPublished.filter((i) => i.placement === 'strip-2');
    const explicitStrip3 = allPublished.filter((i) => i.placement === 'strip-3');
    const unassignedPool = allPublished.filter(
      (i) =>
        (!i.placement || i.placement === 'serpentine') &&
        !domeSrcSet.has(i.src)
    );
    const fallbackPool = allPublished.length > 0 ? allPublished : dome;

    const buckets: [GalleryDisplayItem[], GalleryDisplayItem[], GalleryDisplayItem[]] = [
      [...explicitStrip1],
      [...explicitStrip2],
      [...explicitStrip3],
    ];
    unassignedPool.forEach((item, idx) => {
      buckets[idx % 3]!.push(item);
    });

    const sec1 = buildSectionItems(buckets[0], fallbackPool, MIN_SECTION_IMAGES);
    const sec2 = buildSectionItems(buckets[1], fallbackPool, MIN_SECTION_IMAGES);
    const sec3 = buildSectionItems(buckets[2], fallbackPool, MIN_SECTION_IMAGES);

    const sections = [
      { id: 'section-1', direction: 'rtl' as const, duration: '44s', items: sec1 },
      { id: 'section-2', direction: 'ltr' as const, duration: '52s', items: sec2 },
      { id: 'section-3', direction: 'rtl' as const, duration: '38s', items: sec3 },
    ];

    const uniqueForLightbox: GalleryDisplayItem[] = [...dome];
    const seen = new Set(dome.map((d) => d.id));
    for (const sec of sections) {
      for (const item of sec.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          uniqueForLightbox.push(item);
        }
      }
    }

    return {
      activeDomeItems: dome,
      lowerSections: sections,
      orderedForLightbox: uniqueForLightbox,
    };
  }, [properties, activeProperty]);

  const lightboxIndexById = useMemo(() => {
    const map = new Map<string, number>();
    orderedForLightbox.forEach((item, idx) => {
      map.set(item.id, idx);
    });
    return map;
  }, [orderedForLightbox]);

  const closeLightbox = useCallback(() => setActiveIndex(null), []);
  const prevImage = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null || orderedForLightbox.length === 0
        ? null
        : (idx - 1 + orderedForLightbox.length) % orderedForLightbox.length
    );
  }, [orderedForLightbox.length]);
  const nextImage = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null || orderedForLightbox.length === 0
        ? null
        : (idx + 1) % orderedForLightbox.length
    );
  }, [orderedForLightbox.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, closeLightbox, prevImage, nextImage]);

  const activeItem = activeIndex !== null ? orderedForLightbox[activeIndex] : undefined;

  const locationLabel =
    activeProperty === 'bodhgaya'
      ? 'Hathiyar, Bodhgaya · Bihar'
      : 'Gobindpur, Dhanbad · Jharkhand';

  const apexIdx = Math.floor(activeDomeItems.length / 2);
  const mobileCrown = activeDomeItems[apexIdx];
  const mobileRest = activeDomeItems.filter((_, i) => i !== apexIdx);

  return (
    <div ref={rootRef} className={styles.root}>
      {/* SECTION TWO: Pointed Dome-Shaped Photography Arrangement (Exactly 9 Images) */}
      <section className={styles.domeSection} aria-label="Sanctuary dome gallery">
        {activeDomeItems.length === 0 && lowerSections.every((s) => s.items.length === 0) ? (
          <div className={styles.emptyWrap}>
            <div className={styles.emptyState}>
              <h2 className={styles.emptyTitle}>No photographs published yet</h2>
              <p className={styles.emptyText}>
                Published resort photographs will appear here once added in the admin gallery.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Pointed Arch Composition */}
            <div className={styles.domeStage}>
              {activeDomeItems.map((item, idx) => {
                const pos = getPointedDomePosition(idx, activeDomeItems.length);
                const isBroken = brokenImages[item.id];
                return (
                  <div
                    key={`${activeProperty}-${item.id}`}
                    className={styles.domeNode}
                    data-dome-node
                    style={{ left: pos.left, top: pos.top }}
                  >
                    <button
                      type="button"
                      className={styles.domeCardBtn}
                      data-cursor="view"
                      aria-label={`Open photograph: ${item.alt}`}
                      onClick={() => setActiveIndex(lightboxIndexById.get(item.id) ?? 0)}
                    >
                      <Image
                        src={
                          isBroken
                            ? '/images/bodhgaya/gallery/gallery-banner.webp'
                            : item.src
                        }
                        alt={item.alt}
                        fill
                        sizes="(max-width: 1024px) 130px, 160px"
                        className={styles.domeImg}
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                      />
                    </button>
                  </div>
                );
              })}

              {/* Minimal Central Property Switcher */}
              <div className={styles.domeCenter} data-dome-center>
                <p className={styles.domeLocation}>{locationLabel}</p>
                <div
                  className={styles.propertyToggle}
                  role="tablist"
                  aria-label="Select resort gallery"
                >
                  {(
                    [
                      { slug: 'bodhgaya', label: 'BODHGAYA' },
                      { slug: 'dhanbad', label: 'DHANBAD' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = activeProperty === opt.slug;
                    return (
                      <button
                        key={opt.slug}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => {
                          setActiveProperty(opt.slug);
                          setActiveIndex(null);
                        }}
                        className={`${styles.propertyToggleBtn} ${
                          isSelected ? styles.propertyToggleBtnActive : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Mobile Compact Pointed-Arch Adaptation */}
            <div className={styles.domeMobile}>
              <div className={styles.domeMobileCenter} data-dome-center>
                <p className={styles.domeLocation}>{locationLabel}</p>
                <div
                  className={styles.propertyToggle}
                  role="tablist"
                  aria-label="Select resort gallery"
                >
                  {(
                    [
                      { slug: 'bodhgaya', label: 'BODHGAYA' },
                      { slug: 'dhanbad', label: 'DHANBAD' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = activeProperty === opt.slug;
                    return (
                      <button
                        key={opt.slug}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => {
                          setActiveProperty(opt.slug);
                          setActiveIndex(null);
                        }}
                        className={`${styles.propertyToggleBtn} ${
                          isSelected ? styles.propertyToggleBtnActive : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {mobileCrown ? (
                <div className={styles.domeMobileCrown}>
                  <button
                    type="button"
                    className={styles.domeCardBtn}
                    data-cursor="view"
                    aria-label={`Open photograph: ${mobileCrown.alt}`}
                    onClick={() =>
                      setActiveIndex(lightboxIndexById.get(mobileCrown.id) ?? 0)
                    }
                  >
                    <Image
                      src={
                        brokenImages[mobileCrown.id]
                          ? '/images/bodhgaya/gallery/gallery-banner.webp'
                          : mobileCrown.src
                      }
                      alt={mobileCrown.alt}
                      fill
                      sizes="75vw"
                      className={styles.domeImg}
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [mobileCrown.id]: true }))
                      }
                    />
                  </button>
                </div>
              ) : null}

              {mobileRest.length > 0 ? (
                <div className={styles.domeMobileGrid}>
                  {mobileRest.map((item) => (
                    <button
                      key={`${activeProperty}-mob-${item.id}`}
                      type="button"
                      className={styles.domeCardBtn}
                      data-cursor="view"
                      aria-label={`Open photograph: ${item.alt}`}
                      onClick={() => setActiveIndex(lightboxIndexById.get(item.id) ?? 0)}
                    >
                      <Image
                        src={
                          brokenImages[item.id]
                            ? '/images/bodhgaya/gallery/gallery-banner.webp'
                            : item.src
                        }
                        alt={item.alt}
                        fill
                        sizes="46vw"
                        className={styles.domeImg}
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </>
        )}
      </section>

      {/* SECTION THREE: Exactly Three Horizontal Infinite Marquee Sections with Faded Edges */}
      {lowerSections.some((s) => s.items.length > 0) ? (
        <section className={styles.marqueeGallery} aria-label="Resort photography showcase">
          {lowerSections.map((sec) => {
            if (sec.items.length === 0) return null;
            const duplicated = [...sec.items, ...sec.items];
            const isRtl = sec.direction === 'rtl';
            return (
              <div
                key={sec.id}
                className={styles.marqueeRow}
                data-marquee-row
                data-direction={sec.direction}
                style={{ '--marquee-duration': sec.duration } as CSSProperties}
              >
                <div
                  className={`${styles.marqueeTrack} ${
                    isRtl ? styles.marqueeTrackRtl : styles.marqueeTrackLtr
                  }`}
                >
                  {duplicated.map((item, idx) => {
                    const isClone = idx >= sec.items.length;
                    const isBroken = brokenImages[item.id];
                    return (
                      <button
                        key={`${sec.id}-${item.id}-${idx}`}
                        type="button"
                        className={styles.marqueeCard}
                        data-cursor="view"
                        aria-hidden={isClone ? true : undefined}
                        tabIndex={isClone ? -1 : undefined}
                        aria-label={isClone ? undefined : `Open photograph: ${item.alt}`}
                        onClick={() =>
                          setActiveIndex(lightboxIndexById.get(item.id) ?? 0)
                        }
                      >
                        <Image
                          src={
                            isBroken
                              ? '/images/bodhgaya/gallery/gallery-banner.webp'
                              : item.src
                          }
                          alt={isClone ? '' : item.alt}
                          fill
                          loading="lazy"
                          sizes="(max-width: 719px) 240px, 330px"
                          className={styles.marqueeImg}
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      {/* Curved Deep-Green CTA Band */}
      <section className={styles.ctaBand}>
        <div className={styles.curveTop} aria-hidden="true">
          <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
            <path d={CURVE_TOP_PATH} />
          </svg>
        </div>
        <div className={styles.ctaInner}>
          <div>
            <p className={styles.ctaEyebrow}>Plan Your Stay</p>
            <h2 className={styles.ctaTitle}>
              Experience the sanctuary <em>in person</em>
            </h2>
          </div>
          <div className={styles.ctaActions}>
            <Link href={`/book?property=${activeProperty}`} className={styles.ctaPrimary}>
              <span>Reserve Your Stay</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={
                activeProperty === 'dhanbad'
                  ? '/dhanbad/accommodations'
                  : '/bodhgaya/accommodations'
              }
              className={styles.ctaSecondary}
            >
              <span>Explore Suites &amp; Cottages</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {activeItem && activeIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery image viewer"
          className={styles.lightbox}
          onClick={closeLightbox}
        >
          <div className={styles.lbTop} onClick={(e) => e.stopPropagation()}>
            <span className={styles.lbCounter}>
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(orderedForLightbox.length).padStart(2, '0')} · {activeItem.propertyName}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeLightbox}
              aria-label="Close image viewer"
              className={styles.lbIconBtn}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.lbStageWrap} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className={`${styles.lbIconBtn} ${styles.lbSideNav}`}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>

            <div className={styles.lbStage}>
              <Image
                src={
                  brokenImages[activeItem.id]
                    ? '/images/bodhgaya/gallery/gallery-banner.webp'
                    : activeItem.src
                }
                alt={activeItem.alt}
                fill
                sizes="92vw"
                className={styles.lbImg}
              />
            </div>

            <button
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className={`${styles.lbIconBtn} ${styles.lbSideNav}`}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.lbBottom} onClick={(e) => e.stopPropagation()}>
            <div className={styles.lbMeta}>
              <p className={styles.lbTitle}>{activeItem.title}</p>
              {activeItem.description ? (
                <p className={styles.lbDesc}>{activeItem.description}</p>
              ) : null}
            </div>

            <div className={styles.lbMobileNav}>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous image"
                className={styles.lbIconBtn}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next image"
                className={styles.lbIconBtn}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
