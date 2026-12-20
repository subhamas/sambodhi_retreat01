import type { Gallery3DSettings, MediaAsset } from '@/types/content';
import { EXHIBITION_ZONES } from './constants';

export type ExhibitionZoneId = 'grounds' | 'cottages' | 'dining' | 'events';

const CATEGORY_TO_ZONE: Record<string, ExhibitionZoneId> = {
  grounds: 'grounds',
  garden: 'grounds',
  gardens: 'grounds',
  'grounds & gardens': 'grounds',
  cottages: 'cottages',
  cottage: 'cottages',
  rooms: 'cottages',
  room: 'cottages',
  stays: 'cottages',
  'cottages & stays': 'cottages',
  'stay collection': 'cottages',
  dining: 'dining',
  lounge: 'dining',
  cuisine: 'dining',
  'dining & lounge': 'dining',
  'dining & cuisine': 'dining',
  events: 'events',
  event: 'events',
  venues: 'events',
  venue: 'events',
  gatherings: 'events',
  banquet: 'events',
  banquets: 'events',
  celebrations: 'events',
  'venues & gatherings': 'events',
};

/**
 * Explicitly maps an asset's zone or category to one of the 4 exhibition zones.
 * Unrecognized categories (such as "property" or "surroundings") return null
 * rather than falling back to Grounds & Gardens.
 */
export function mapAssetToExhibitionZone(
  asset: Pick<MediaAsset, 'zone' | 'category'>
): ExhibitionZoneId | null {
  const candidates = [asset.zone, asset.category];
  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = raw.trim().toLowerCase();
    if (normalized in CATEGORY_TO_ZONE) {
      return CATEGORY_TO_ZONE[normalized]!;
    }
  }
  return null;
}

/**
 * Maps a GalleryZoneConfig id/label to an exhibition zone ID when recognized.
 */
export function mapZoneConfigToExhibitionZone(idOrLabel: string): ExhibitionZoneId | null {
  const normalized = idOrLabel.trim().toLowerCase();
  return CATEGORY_TO_ZONE[normalized] ?? null;
}

/**
 * Partitions published, admin-ordered gallery assets into the 4 exhibition
 * zones (up to `maxPerZone` slots per zone). Never duplicates images across
 * zones or backfills empty slots with unrelated categories.
 */
export function partitionGalleryByZone(
  galleryImages: readonly MediaAsset[],
  maxPerZone = 3
): Record<ExhibitionZoneId, MediaAsset[]> {
  const result: Record<ExhibitionZoneId, MediaAsset[]> = {
    grounds: [],
    cottages: [],
    dining: [],
    events: [],
  };

  const published = galleryImages
    .filter((img) => img.published !== false && Boolean(img.src))
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  for (const asset of published) {
    const zoneId = mapAssetToExhibitionZone(asset);
    if (!zoneId) continue;
    const bucket = result[zoneId];
    if (bucket.length < maxPerZone) {
      bucket.push(asset);
    }
  }

  // Ensure every EXHIBITION_ZONES key exists
  for (const zone of EXHIBITION_ZONES) {
    const key = zone.id as ExhibitionZoneId;
    if (!result[key]) result[key] = [];
  }

  return result;
}

export interface FrameDimensions {
  outerWidth: number;
  outerHeight: number;
  linerWidth: number;
  linerHeight: number;
  matWidth: number;
  matHeight: number;
  openingWidth: number;
  openingHeight: number;
  finish: NonNullable<Gallery3DSettings['frameFinish']>;
  orientation: NonNullable<Gallery3DSettings['orientation']>;
  featured: boolean;
}

const STYLE_BASE_SIZE: Record<
  NonNullable<Gallery3DSettings['frameStyle']>,
  { w: number; h: number }
> = {
  small: { w: 1.52, h: 1.02 },
  medium: { w: 1.82, h: 1.22 },
  large: { w: 2.02, h: 1.36 },
};

/**
 * Resolves frame geometry dimensions and finish from CMS `display3d` settings
 * with sensible defaults for legacy assets lacking `display3d`.
 */
export function resolveFrameDimensions(display3d?: Gallery3DSettings): FrameDimensions {
  const style = display3d?.frameStyle ?? 'medium';
  const finish = display3d?.frameFinish ?? 'bronze';
  const orientation = display3d?.orientation ?? 'landscape';
  const featured = display3d?.featured === true;

  const base = STYLE_BASE_SIZE[style] ?? STYLE_BASE_SIZE.medium;
  const scale = featured ? 1.06 : 1.0;

  const rawW = (orientation === 'portrait' ? base.h * 0.96 : base.w) * scale;
  const rawH = (orientation === 'portrait' ? base.w * 0.92 : base.h) * scale;

  const outerWidth = Math.min(2.14, rawW);
  const outerHeight = Math.min(1.78, rawH);

  return {
    outerWidth,
    outerHeight,
    linerWidth: outerWidth - 0.12,
    linerHeight: outerHeight - 0.12,
    matWidth: outerWidth - 0.2,
    matHeight: outerHeight - 0.2,
    openingWidth: outerWidth - 0.3,
    openingHeight: outerHeight - 0.3,
    finish,
    orientation,
    featured,
  };
}

/**
 * Fits an image with natural aspect ratio (natW / natH) inside a frame opening
 * (maxW x maxH) without stretching or distortion.
 */
export function computeContainedPhotoSize(
  natW: number,
  natH: number,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  if (natW <= 0 || natH <= 0 || maxW <= 0 || maxH <= 0) {
    return { width: maxW, height: maxH };
  }
  const imgAspect = natW / natH;
  const boxAspect = maxW / maxH;
  if (imgAspect > boxAspect) {
    return { width: maxW, height: maxW / imgAspect };
  }
  return { width: maxH * imgAspect, height: maxH };
}
