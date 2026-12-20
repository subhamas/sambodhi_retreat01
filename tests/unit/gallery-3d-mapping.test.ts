import { describe, expect, it } from 'vitest';
import {
  computeContainedPhotoSize,
  mapAssetToExhibitionZone,
  partitionGalleryByZone,
  resolveFrameDimensions,
} from '@/components/gallery-3d/gallery-mapping';
import { BODHGAYA_GALLERY } from '@/data/properties/bodhgaya';
import type { MediaAsset } from '@/types/content';

function makeAsset(overrides: Partial<MediaAsset> & { src: string }): MediaAsset {
  return {
    alt: 'Test gallery image',
    property: 'bodhgaya',
    verificationStatus: 'verified',
    ...overrides,
  };
}

describe('Gallery 3D CMS Zone Mapping & Display Settings', () => {
  it('maps default Bodhgaya gallery strictly by recognized category without backfilling or including property/surroundings', () => {
    const partitioned = partitionGalleryByZone(BODHGAYA_GALLERY, 3);

    expect(partitioned.grounds).toHaveLength(2);
    expect(partitioned.cottages).toHaveLength(3);
    expect(partitioned.dining).toHaveLength(2);
    expect(partitioned.events).toHaveLength(2);

    const allMappedSrcs = [
      ...partitioned.grounds,
      ...partitioned.cottages,
      ...partitioned.dining,
      ...partitioned.events,
    ].map((a) => a.src);

    // Unrecognized categories must not be routed into Grounds & Gardens
    expect(allMappedSrcs).not.toContain('/images/bodhgaya/gallery/reception.webp');
    expect(allMappedSrcs).not.toContain('/images/bodhgaya/gallery/buddha.webp');
    expect(allMappedSrcs).not.toContain('/images/bodhgaya/gallery/iconic-places.webp');

    // No duplicates across zones
    expect(new Set(allMappedSrcs).size).toBe(allMappedSrcs.length);
  });

  it('returns null for unrecognized categories and supports established CMS aliases', () => {
    expect(mapAssetToExhibitionZone({ category: 'property' })).toBeNull();
    expect(mapAssetToExhibitionZone({ category: 'surroundings' })).toBeNull();
    expect(mapAssetToExhibitionZone({ category: 'unrecognized-cat' })).toBeNull();

    expect(mapAssetToExhibitionZone({ category: 'rooms' })).toBe('cottages');
    expect(mapAssetToExhibitionZone({ zone: 'Cottages & Stays' })).toBe('cottages');
    expect(mapAssetToExhibitionZone({ category: 'dining' })).toBe('dining');
    expect(mapAssetToExhibitionZone({ category: 'events' })).toBe('events');
    expect(mapAssetToExhibitionZone({ category: 'grounds' })).toBe('grounds');
  });

  it('excludes unpublished images and preserves admin-defined ordering', () => {
    const assets: MediaAsset[] = [
      makeAsset({ src: '/b.webp', category: 'dining', order: 2, published: true }),
      makeAsset({ src: '/hidden.webp', category: 'dining', order: 0, published: false }),
      makeAsset({ src: '/a.webp', category: 'dining', order: 1, published: true }),
    ];

    const partitioned = partitionGalleryByZone(assets, 3);
    expect(partitioned.dining.map((a) => a.src)).toEqual(['/a.webp', '/b.webp']);
  });

  it('resolves display3d frameStyle, frameFinish, orientation, featured, and defaults', () => {
    const defaults = resolveFrameDimensions(undefined);
    expect(defaults.finish).toBe('bronze');
    expect(defaults.orientation).toBe('landscape');
    expect(defaults.featured).toBe(false);
    expect(defaults.outerWidth).toBeGreaterThan(defaults.outerHeight);

    const small = resolveFrameDimensions({ frameStyle: 'small', frameFinish: 'matteBlack' });
    const large = resolveFrameDimensions({ frameStyle: 'large', frameFinish: 'walnut', featured: true });
    expect(small.finish).toBe('matteBlack');
    expect(large.finish).toBe('walnut');
    expect(large.featured).toBe(true);
    expect(large.outerWidth).toBeGreaterThan(defaults.outerWidth);
    expect(defaults.outerWidth).toBeGreaterThan(small.outerWidth);

    const portrait = resolveFrameDimensions({ orientation: 'portrait', frameStyle: 'medium' });
    expect(portrait.orientation).toBe('portrait');
    expect(portrait.outerHeight).toBeGreaterThan(portrait.outerWidth);
  });

  it('preserves original aspect ratios inside frame openings without stretching', () => {
    const wide = computeContainedPhotoSize(1600, 900, 1.5, 1.0);
    expect(wide.width).toBeCloseTo(1.5, 4);
    expect(wide.height).toBeCloseTo(1.5 / (16 / 9), 4);

    const tall = computeContainedPhotoSize(800, 1200, 1.5, 1.0);
    expect(tall.height).toBeCloseTo(1.0, 4);
    expect(tall.width).toBeCloseTo(1.0 * (800 / 1200), 4);
  });
});
