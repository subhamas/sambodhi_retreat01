import Image from 'next/image';
import Link from 'next/link';
import styles from '@/components/legacy-home/DiningPages.module.css';
import { EditorialPageShell } from '@/components/legacy-home/EditorialPageShell';
import { LegacyBtnArrow } from '@/components/legacy-home/LegacyIcons';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Dining — Sambodhi Retreat Dhanbad',
  description:
    'Dine at the Resort Restaurant and Bit & Bits Café at Sambodhi Retreat Dhanbad, Uttrayan NH-2, Jealgora, Gobindpur.',
  canonicalPath: '/dhanbad/dining',
  ogImage: '/images/dhanbad/dining-restaurant.webp',
});

const CURVE_TOP_PATH = 'M0,150 H1440 V28 C1230,22 1040,16 760,40 C480,64 300,150 0,150 Z';

export default function DhanbadDiningPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="dining"
      heroTitle={
        <>
          A Taste of <em>Sambodhi</em>
        </>
      }
      heroTagline="More than ten years of culinary craft behind our kitchen, paired with the warm modern ambiance of Bit & Bits Café."
      heroImage="/images/dhanbad/dining-restaurant.webp"
      heroImageAlt="The Restaurant at Sambodhi Retreat Dhanbad"
      bookingHref="/book?property=dhanbad"
    >
      {/* Section 1: The Restaurant + Culinary Duo + Bit & Bits Café */}
      <section className={styles.lightSection}>
        <div className={styles.wrap}>
          <div className={styles.split}>
            <div
              className={`${styles.frame} ${styles.framePortrait}`}
              data-cursor-label="The Restaurant"
            >
              <Image
                src="/images/dhanbad/dining-restaurant.webp"
                alt="The Restaurant at Sambodhi Retreat Dhanbad"
                fill
                sizes="(max-width: 960px) 100vw, 48vw"
                className={styles.coverImg}
              />
            </div>

            <div>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowDot} aria-hidden="true" />
                <span>The Restaurant</span>
              </p>
              <h2 className={styles.heading}>
                The freshest ingredients, <em>expertly prepared</em>
              </h2>
              <p className={styles.lede}>An experience for the senses in Gobindpur.</p>
              <p className={styles.body}>
                More than ten years of food and beverage experience sit behind this kitchen,
                focused on organic produce and carefully executed seasonal dishes served in a room
                that stays warm without tipping into formality.
              </p>
              <p className={styles.body}>
                Whether stopping in from NH-2 or staying across the weekend, every service runs
                as a thoughtful sequence of freshly prepared plates &mdash; unhurried, generous,
                and memorable.
              </p>
            </div>
          </div>

          <div className={styles.duoGrid}>
            <div className={styles.frame} data-cursor-label="Dining Room">
              <Image
                src="/images/dhanbad/dining-room.webp"
                alt="Dining room interior at Sambodhi Retreat Dhanbad"
                fill
                sizes="(max-width: 720px) 100vw, 48vw"
                className={styles.coverImg}
              />
            </div>
            <div className={styles.frame} data-cursor-label="Artisanal Café">
              <Image
                src="/images/dhanbad/cafe.webp"
                alt="Bit & Bits Café interior at Sambodhi Retreat Dhanbad"
                fill
                sizes="(max-width: 720px) 100vw, 48vw"
                className={styles.coverImg}
              />
            </div>
          </div>

          <div className={styles.split} style={{ marginTop: 'clamp(3rem, 6vw, 4.5rem)' }}>
            <div>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowDot} aria-hidden="true" />
                <span>Modern Café</span>
              </p>
              <h2 className={styles.heading}>
                Bit &amp; Bits <em>Café</em>
              </h2>
              <p className={styles.lede}>
                Wooden textures, ambient lighting, and freshly brewed coffee.
              </p>
              <p className={styles.body}>
                A warm, modern café featuring wooden textures, indoor plants, and a curated coffee
                and light-bite bar counter &mdash; built for relaxed afternoons, quick catch-ups,
                and unhurried evening conversations in Dhanbad.
              </p>
              <div className={styles.actionsRow}>
                <Link className={styles.btnGold} href="/dhanbad/dining/menu">
                  <span>Explore Café Menu</span>
                  <LegacyBtnArrow />
                </Link>
              </div>
            </div>

            <div
              className={`${styles.frame} ${styles.framePortrait}`}
              data-cursor-label="Bit & Bits Café"
            >
              <Image
                src="/images/dhanbad/cafe.webp"
                alt="Bit & Bits Café at Sambodhi Retreat Dhanbad"
                fill
                sizes="(max-width: 960px) 100vw, 48vw"
                className={styles.coverImg}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Fine Dining Choices */}
      <section className={styles.greenSection}>
        <div className={`${styles.curveTop} ${styles.curveCream}`} aria-hidden="true">
          <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
            <path d={CURVE_TOP_PATH} />
          </svg>
        </div>

        <div className={styles.wrap}>
          <div className={styles.split}>
            <div>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowDot} aria-hidden="true" />
                <span>Fine Dining Choices</span>
              </p>
              <h2 className={styles.heading}>
                Nothing warmer than <em>a long family dinner</em>
              </h2>
              <p className={styles.body}>
                A wide range of dishes, cooked well and served in a room worth sitting in at
                Uttrayan NH-2, Jealgora, Gobindpur. Explore our digital menu or reserve a table
                with our dining desk (+91 72800 23024).
              </p>
              <div className={styles.actionsRow}>
                <Link className={styles.btnGold} href="/dhanbad/dining/menu">
                  <span>View the Live Menu</span>
                  <LegacyBtnArrow />
                </Link>
                <Link className={styles.btnLight} href="/book?property=dhanbad">
                  <span>Book a Stay</span>
                </Link>
              </div>
            </div>

            <div
              className={`${styles.frame} ${styles.framePortrait}`}
              data-cursor-label="Evening Dining"
            >
              <Image
                src="/images/dhanbad/gallery-dinner.webp"
                alt="Evening dining at Sambodhi Retreat Dhanbad"
                fill
                sizes="(max-width: 960px) 100vw, 48vw"
                className={styles.coverImg}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Dining Panorama */}
      <section className={styles.sageSection}>
        <div className={`${styles.curveTop} ${styles.curveGreen}`} aria-hidden="true">
          <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
            <path d={CURVE_TOP_PATH} />
          </svg>
        </div>

        <div className={styles.wrap}>
          <div
            className={`${styles.frame} ${styles.framePano}`}
            data-cursor-label="Dhanbad Dining"
          >
            <Image
              src="/images/dhanbad/dining-room.webp"
              alt="Sambodhi Retreat Dhanbad dining room"
              fill
              sizes="(max-width: 1200px) 100vw, 1120px"
              className={styles.coverImg}
            />
          </div>
        </div>
      </section>
    </EditorialPageShell>
  );
}
