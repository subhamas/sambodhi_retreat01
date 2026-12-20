import { EditorialGallery } from '@/components/gallery/EditorialGallery';
import { EditorialPageShell } from '@/components/legacy-home/EditorialPageShell';
import { BODHGAYA_PROPERTY } from '@/data/properties/bodhgaya';
import { DHANBAD_PROPERTY } from '@/data/properties/dhanbad';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Gallery — Sambodhi Retreat Dhanbad',
  description:
    'Photographs of Sambodhi Retreat Dhanbad — cottages, Bit & Bits Café, banquet halls, swimming pool, and landscaped grounds.',
  canonicalPath: '/dhanbad/gallery',
  ogImage: '/images/dhanbad/destination.webp',
});

export default function DhanbadGalleryPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="gallery"
      heroTitle={
        <>
          Sambodhi Retreat <em>Dhanbad</em>
        </>
      }
      heroTagline="Tree cottages, Bit & Bits Café, international convention halls, and sunlit lawns in Gobindpur, Dhanbad."
      heroImage="/images/dhanbad/destination.webp"
      heroImageAlt="Photo gallery of Sambodhi Retreat Dhanbad"
      bookingHref="/book?property=dhanbad"
      homeHref="/dhanbad"
    >
      <EditorialGallery
        initialProperties={[BODHGAYA_PROPERTY, DHANBAD_PROPERTY]}
        scope="dhanbad"
      />
    </EditorialPageShell>
  );
}
