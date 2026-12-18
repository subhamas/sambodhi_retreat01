import { PavilionEnvironmentWrapper } from '@/components/gallery-3d/PavilionEnvironmentWrapper';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: '3D Pavilion Preview — Sambodhi Retreat',
  description: 'Open-air 3D resort pavilion foundation preview for Sambodhi Retreat.',
  canonicalPath: '/gallery-3d-preview',
  noIndex: true,
});

export default function Gallery3DPreviewPage() {
  return (
    <main>
      <PavilionEnvironmentWrapper />
    </main>
  );
}
