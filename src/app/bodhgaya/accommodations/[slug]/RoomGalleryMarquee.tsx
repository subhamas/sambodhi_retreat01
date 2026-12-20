'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import styles from './RoomDetailPage.module.css';

export interface GalleryMarqueeItem {
  src: string;
  alt: string;
  orientation?: 'portrait' | 'landscape';
}

export function RoomGalleryMarquee({ items }: { items: GalleryMarqueeItem[] }) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) => (i === null ? 0 : (i - 1 + items.length) % items.length));
      }
      if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => (i === null ? 0 : (i + 1) % items.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, items.length]);

  const activeItem = lightboxIdx !== null ? items[lightboxIdx] : undefined;
  const loopItems = [...items, ...items];

  return (
    <>
      <div className={styles.marqueeOuter}>
        <div className={styles.marqueeTrack}>
          {loopItems.map((item, idx) => {
            const realIdx = idx % items.length;
            const isPortrait = item.orientation === 'portrait';
            return (
              <button
                key={`${item.src}-${idx}`}
                type="button"
                className={[
                  styles.marqueeCard,
                  isPortrait ? styles.marqueeCardPortrait : styles.marqueeCardLandscape,
                ].join(' ')}
                onClick={() => setLightboxIdx(realIdx)}
                aria-label={`View ${item.alt}`}
                data-cursor="view"
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 768px) 60vw, 26vw"
                  className={styles.coverImg}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.marqueeActionWrap}>
        <button
          type="button"
          className={styles.viewPicturesBtn}
          onClick={() => setLightboxIdx(0)}
        >
          <span className={styles.viewPicturesSquare} aria-hidden="true">
            <Images size={16} strokeWidth={1.6} />
          </span>
          <span>View All Pictures</span>
        </button>
      </div>

      {activeItem && lightboxIdx !== null && (
        <div
          className={styles.lightboxBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Room gallery preview"
          onClick={() => setLightboxIdx(null)}
        >
          <div className={styles.lightboxInner} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.lightboxClose}
              aria-label="Close gallery"
              data-cursor="default"
              onClick={() => setLightboxIdx(null)}
            >
              <X size={20} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className={`${styles.lightboxNav} ${styles.lightboxPrev}`}
              aria-label="Previous image"
              data-cursor="default"
              onClick={() =>
                setLightboxIdx((lightboxIdx - 1 + items.length) % items.length)
              }
            >
              <ChevronLeft size={22} strokeWidth={1.8} />
            </button>
            <div className={styles.lightboxFrame}>
              <Image
                src={activeItem.src}
                alt={activeItem.alt}
                fill
                sizes="90vw"
                className={styles.lightboxImg}
              />
            </div>
            <button
              type="button"
              className={`${styles.lightboxNav} ${styles.lightboxNext}`}
              aria-label="Next image"
              data-cursor="default"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % items.length)}
            >
              <ChevronRight size={22} strokeWidth={1.8} />
            </button>
            <p className={styles.lightboxCaption}>
              {lightboxIdx + 1} / {items.length} — {activeItem.alt}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
