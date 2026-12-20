import { EditorialGallery } from '@/components/gallery/EditorialGallery';
import { EditorialPageShell } from '@/components/legacy-home/EditorialPageShell';
import { BODHGAYA_PROPERTY } from '@/data/properties/bodhgaya';
import { DHANBAD_PROPERTY } from '@/data/properties/dhanbad';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Photo Gallery — Sambodhi Retreat Bodhgaya',
  description:
    'Editorial photography of Sambodhi Retreat Bodhgaya: cottages, suites, organic restaurant, landscaped grounds, and celebrations near Hathiyar.',
  canonicalPath: '/bodhgaya/gallery',
  ogImage: '/images/bodhgaya/gallery/gallery-banner.webp',
});

export default function BodhgayaGalleryPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="gallery"
      heroTitle={
        <>
          Sambodhi Retreat <em>Bodhgaya</em>
        </>
      }
      heroTagline="Cottages, organic dining, sunlit lawns, and serene pathways near the Mahabodhi Temple."
      heroImage="/images/bodhgaya/gallery/gallery-banner.webp"
      heroImageAlt="Photo gallery of Sambodhi Retreat Bodhgaya"
      bookingHref="/book?property=bodhgaya"
      homeHref="/bodhgaya"
    >
      <EditorialGallery
        initialProperties={[BODHGAYA_PROPERTY, DHANBAD_PROPERTY]}
        scope="bodhgaya"
      />
    </EditorialPageShell>
  );
}
