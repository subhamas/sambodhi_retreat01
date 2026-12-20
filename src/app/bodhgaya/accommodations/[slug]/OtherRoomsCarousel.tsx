'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { LegacyBtnArrow } from '@/components/legacy-home/LegacyIcons';
import styles from './RoomDetailPage.module.css';

export interface RelatedRoomCardItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  capacityLabel: string;
  summary: string;
  priceDisplay: string;
  imageSrc?: string;
  imageAlt?: string;
}

interface OtherRoomsCarouselProps {
  rooms: RelatedRoomCardItem[];
}

const AUTO_ADVANCE_MS = 3500;
const SLIDE_TRANSITION = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)';

export function OtherRoomsCarousel({ rooms }: OtherRoomsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const domIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const count = rooms.length;
  const loopedRooms = useMemo(() => {
    if (count <= 1) {
      return rooms.map((room, idx) => ({ room, key: room.id, realIndex: idx }));
    }
    return [
      ...rooms.map((room, idx) => ({ room, key: `a-${room.id}`, realIndex: idx })),
      ...rooms.map((room, idx) => ({ room, key: `b-${room.id}`, realIndex: idx })),
    ];
  }, [rooms, count]);

  const getCardStep = useCallback(() => {
    const track = trackRef.current;
    if (!track || count <= 1) return 0;
    return track.scrollWidth / (count * 2);
  }, [count]);

  const setTrackTransform = useCallback(
    (index: number, animate: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      const step = getCardStep();
      if (!step) return;

      domIndexRef.current = index;
      track.style.transition = animate ? SLIDE_TRANSITION : 'none';
      track.style.transform = `translate3d(-${index * step}px, 0, 0)`;
      setActiveIndex(((index % count) + count) % count);
    },
    [count, getCardStep]
  );

  const handleTransitionEnd = () => {
    isAnimatingRef.current = false;
    if (count > 1 && domIndexRef.current >= count) {
      // Silently reset from the clone zone back to the identical real index without scrolling back.
      setTrackTransform(domIndexRef.current % count, false);
    }
  };

  const advanceOne = useCallback(() => {
    if (count <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setTrackTransform(domIndexRef.current + 1, true);
  }, [count, setTrackTransform]);

  const retreatOne = useCallback(() => {
    if (count <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    if (domIndexRef.current <= 0) {
      setTrackTransform(count, false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTrackTransform(count - 1, true);
        });
      });
    } else {
      setTrackTransform(domIndexRef.current - 1, true);
    }
  }, [count, setTrackTransform]);

  const jumpToRoom = (index: number) => {
    if (count <= 1 || isAnimatingRef.current) return;
    if (index === activeIndex) return;
    isAnimatingRef.current = true;
    setTrackTransform(index, true);
  };

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = setInterval(advanceOne, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [count, isPaused, advanceOne]);

  useEffect(() => {
    const handleResize = () => {
      setTrackTransform(domIndexRef.current % Math.max(1, count), false);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [count, setTrackTransform]);

  return (
    <div
      className={styles.carouselWrapper}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className={styles.carouselHeader}>
        <h2 id="other-rooms-heading" className={styles.otherRoomsTitle}>
          View <em>other</em> Rooms
        </h2>

        {count > 1 ? (
          <div
            className={styles.carouselControls}
            aria-label="Carousel navigation"
            data-cursor="default"
          >
            <button
              type="button"
              className={styles.carouselBtn}
              onClick={retreatOne}
              aria-label="Previous accommodation"
            >
              <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.carouselBtn}
              onClick={advanceOne}
              aria-label="Next accommodation"
            >
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <div
        className={styles.carouselViewport}
        role="region"
        aria-roledescription="carousel"
        aria-label="Other accommodations"
      >
        <div
          ref={trackRef}
          className={styles.carouselTrack}
          onTransitionEnd={handleTransitionEnd}
        >
          {loopedRooms.map(({ room: item, key }) => (
            <Link
              key={key}
              href={`/bodhgaya/accommodations/${item.slug}`}
              className={`${styles.otherRoomCard} ${styles.carouselSlide}`}
            >
              {item.imageSrc ? (
                <Image
                  src={item.imageSrc}
                  alt={item.imageAlt ?? item.name}
                  fill
                  sizes="(max-width: 720px) 84vw, (max-width: 1080px) 46vw, 31vw"
                  className={styles.otherRoomBgImg}
                />
              ) : null}
              <div className={styles.otherRoomScrim} aria-hidden="true" />

              <div className={styles.otherRoomContent}>
                <div className={styles.otherRoomTop}>
                  <span className={styles.otherRoomCategory}>{item.category}</span>
                  <span className={styles.otherRoomOccupancy}>
                    <Users size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.capacityLabel}</span>
                  </span>
                </div>
                <h3 className={styles.otherRoomName}>{item.name}</h3>
                <div className={styles.otherRoomFoot}>
                  <span className={styles.otherRoomPrice}>{item.priceDisplay}</span>
                  <span className={styles.otherRoomArrow} aria-hidden="true">
                    <span>Explore</span>
                    <LegacyBtnArrow />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {count > 1 ? (
        <div
          className={styles.carouselDots}
          role="tablist"
          aria-label="Select accommodation slide"
          data-cursor="default"
        >
          {rooms.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              aria-label={`View ${item.name} (${idx + 1} of ${count})`}
              className={[
                styles.carouselDot,
                activeIndex === idx ? styles.carouselDotActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => jumpToRoom(idx)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
