import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import { CustomCursor } from '@/components/legacy-home/CustomCursor';
import { LegacyBtnArrow } from '@/components/legacy-home/LegacyIcons';
import { BODHGAYA_ROOMS } from '@/data/properties/bodhgaya-rooms';
import { SITE_URL } from '@/lib/constants';
import { buildMetadata } from '@/lib/seo';
import { OtherRoomsCarousel, type RelatedRoomCardItem } from './OtherRoomsCarousel';
import { RoomAccordions, type RoomAccordionSection } from './RoomAccordions';
import { RoomGalleryMarquee, type GalleryMarqueeItem } from './RoomGalleryMarquee';
import styles from './RoomDetailPage.module.css';

interface RoomDetailPageProps {
  params: Promise<{ slug: string }>;
}

const SHARED_ROOM_GALLERY: GalleryMarqueeItem[] = [
  {
    src: '/images/bodhgaya/hero-main.webp',
    alt: 'Sambodhi Retreat Bodhgaya courtyard and gardens',
    orientation: 'landscape',
  },
  {
    src: '/images/shared/story-grounds-1.webp',
    alt: 'Tree-lined pathway at Sambodhi Retreat Bodhgaya',
    orientation: 'portrait',
  },
  {
    src: '/images/bodhgaya/destination.webp',
    alt: 'Sambodhi Retreat Bodhgaya illuminated at dusk',
    orientation: 'landscape',
  },
  {
    src: '/images/bodhgaya/gallery/buddha.webp',
    alt: 'Sacred Buddha sculpture in peaceful retreat surroundings',
    orientation: 'portrait',
  },
  {
    src: '/images/bodhgaya/gallery/nature.webp',
    alt: 'Lush green grounds at Sambodhi Retreat Bodhgaya',
    orientation: 'landscape',
  },
];

export function generateStaticParams() {
  return BODHGAYA_ROOMS.map((room) => ({ slug: room.slug }));
}

export async function generateMetadata({ params }: RoomDetailPageProps) {
  const { slug } = await params;
  const room = BODHGAYA_ROOMS.find((r) => r.slug === slug);
  if (!room) {
    return buildMetadata({
      title: 'Room Not Found — Sambodhi Retreat Bodhgaya',
      description: 'The requested accommodation could not be found.',
      canonicalPath: `/bodhgaya/accommodations/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata(room.seo);
}

export default async function BodhgayaRoomDetailPage({ params }: RoomDetailPageProps) {
  const { slug } = await params;
  const room = BODHGAYA_ROOMS.find((r) => r.slug === slug);
  if (!room) {
    notFound();
  }

  const cover = room.images[0] ?? {
    src: '/images/legacy/accommandation.webp',
    alt: room.name,
  };
  const secondaryImage = room.images[1] ?? SHARED_ROOM_GALLERY[0]!;

  const otherRooms: RelatedRoomCardItem[] = BODHGAYA_ROOMS.filter(
    (r) => r.slug !== room.slug
  ).map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    category: item.category,
    capacityLabel: item.capacityLabel,
    summary: item.summary,
    priceDisplay: item.price.displayText,
    imageSrc: item.images[0]?.src,
    imageAlt: item.images[0]?.alt,
  }));

  const accordionSections: RoomAccordionSection[] = [
    {
      id: 'spaces',
      title: 'Spaces & Tariff',
      items: [
        `Starting Tariff: ${room.price.displayText}${room.price.amount ? ' / night' : ''}`,
        `Occupancy: ${room.capacityLabel}`,
        ...(room.bedType ? [`Bed Configuration: ${room.bedType}`] : []),
        'Estate Location: Hathiyar, Bodhgaya',
      ],
    },
    {
      id: 'services',
      title: 'Services & Comforts',
      items: room.amenities,
    },
    {
      id: 'policies',
      title: 'Policies & Reservations',
      items: [
        '24-hour room service and eco-friendly toiletries included',
        'Direct reservation confirmation via +91 74885 35210',
        'Taxes and seasonal availability confirmed at booking',
      ],
    },
  ];

  const galleryItems: GalleryMarqueeItem[] = [
    ...room.images.map((img, i) => ({
      src: img.src,
      alt: img.alt,
      orientation: (i % 2 === 0 ? 'portrait' : 'landscape') as 'portrait' | 'landscape',
    })),
    ...SHARED_ROOM_GALLERY,
  ];

  const roomJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HotelRoom',
    name: room.name,
    description: room.description,
    url: `${SITE_URL}/bodhgaya/accommodations/${room.slug}`,
    ...(room.bedType ? { bed: { '@type': 'BedDetails', typeOfBed: room.bedType } } : {}),
  };

  return (
    <main className={styles.page}>
      <CustomCursor />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(roomJsonLd) }}
      />

      {/* 1. Inset Full-Bleed Hero */}
      <section className={styles.heroSection} aria-label={room.name}>
        <div className={styles.heroFrame}>
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            priority
            sizes="95vw"
            className={styles.heroImg}
          />
          <div className={styles.heroScrim} aria-hidden="true" />

          <div className={styles.heroCenter}>
            <p className={styles.heroEyebrow}>Bodhgaya · {room.category}</p>
            <h1 className={styles.heroTitle}>{room.name}</h1>
          </div>

          <a
            href="#room-intro"
            className={styles.scrollCue}
            aria-label="Scroll down to room details"
          >
            <span className={styles.scrollCircle} aria-hidden="true">
              <ArrowDown size={15} strokeWidth={1.6} />
            </span>
            <span className={styles.scrollLabel}>Scroll Down</span>
          </a>
        </div>
      </section>

      {/* 2. Centered Editorial Intro Quote */}
      <section id="room-intro" className={styles.introSection}>
        <div className={styles.introWrap}>
          <p className={styles.introLead}>{room.summary}</p>
        </div>
      </section>

      {/* 3. Details Split + Accordions & Booking CTA */}
      <section className={styles.detailsSection}>
        <div className={styles.wrap}>
          <div className={styles.detailsGrid}>
            {/* Left Portrait Photo (parallax handled by SiteMotionController) */}
            <div className={styles.portraitCol}>
              <div className={styles.portraitFrame} data-cursor-label={room.name}>
                <Image
                  src={cover.src}
                  alt={cover.alt}
                  fill
                  sizes="(max-width: 900px) 100vw, 42vw"
                  className={styles.coverImg}
                />
              </div>
            </div>

            {/* Right Description + Landscape Photo */}
            <div className={styles.narrativeCol}>
              <div className={styles.narrativeTextWrap}>
                <p className={styles.eyebrow}>
                  <span className={styles.eyebrowDot} aria-hidden="true" />
                  <span>About the Sanctuary</span>
                </p>
                <h2 className={styles.sectionHeading}>
                  Designed for <em>Quiet Rest</em>
                </h2>
                <p className={styles.body}>{room.description}</p>
              </div>

              <div
                className={styles.landscapeFrame}
                data-cursor-label="Bodhgaya Estate"
              >
                <Image
                  src={secondaryImage.src}
                  alt={secondaryImage.alt}
                  fill
                  sizes="(max-width: 900px) 100vw, 40vw"
                  className={styles.coverImg}
                />
              </div>
            </div>
          </div>

          {/* Lower Accordions + Booking CTA Split */}
          <div className={styles.accordionsGrid}>
            <div className={styles.accordionsCol}>
              <RoomAccordions sections={accordionSections} />
            </div>

            <div className={styles.ctaCol}>
              <div className={styles.ctaCard}>
                <p className={styles.ctaPriceLabel}>
                  {room.price.displayText}
                  {room.price.amount ? ' / night' : ''}
                </p>
                <Link className={styles.bookRoomBtn} href="/book?property=bodhgaya">
                  <span className={styles.bookRoomSquare} aria-hidden="true">
                    <LegacyBtnArrow />
                  </span>
                  <span>Book This Room</span>
                </Link>
                <Link className={styles.backLink} href="/bodhgaya/accommodations">
                  <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>All Bodhgaya Rooms</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Continuous Horizontal Gallery Marquee */}
      <section className={styles.gallerySection} aria-label="Room photo gallery">
        <RoomGalleryMarquee items={galleryItems} />
      </section>

      {/* 5. Other Rooms Carousel */}
      <section className={styles.otherRoomsSection} aria-labelledby="other-rooms-heading">
        <div className={styles.wrap}>
          <OtherRoomsCarousel rooms={otherRooms} />
        </div>
      </section>
    </main>
  );
}
