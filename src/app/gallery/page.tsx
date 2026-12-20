import { EditorialGallery } from '@/components/gallery/EditorialGallery';
import { EditorialPageShell } from '@/components/legacy-home/EditorialPageShell';
import { BODHGAYA_PROPERTY } from '@/data/properties/bodhgaya';
import { DHANBAD_PROPERTY } from '@/data/properties/dhanbad';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Photo Gallery — Sambodhi Retreat',
  description:
    'Curated editorial photography from Sambodhi Retreat Bodhgaya and Dhanbad: architecture, cottages, suites, dining, landscapes, and celebrations.',
  canonicalPath: '/gallery',
  ogImage: '/images/bodhgaya/gallery/gallery-banner.webp',
});

export default function GalleryPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="gallery"
      heroTitle={
        <>
          <em>Gallery</em>
        </>
      }
      heroTagline="Architecture, private cottages, organic dining, sunlit grounds, and celebrations across Sambodhi Retreat."
      heroImage="/images/bodhgaya/gallery/gallery-banner.webp"
      heroImageAlt="Aerial view of Sambodhi Retreat grounds"
      bookingHref="/book"
      homeHref="/"
    >
      <EditorialGallery
        initialProperties={[BODHGAYA_PROPERTY, DHANBAD_PROPERTY]}
        scope="all"
      />
    </EditorialPageShell>
  );
}
