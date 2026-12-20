import type { GalleryZoneConfig, MediaAsset } from '@/types/content';

export const DEFAULT_GALLERY_CATEGORIES: GalleryZoneConfig[] = [
  { id: 'resort-architecture', label: 'Resort & Architecture', order: 0 },
  { id: 'rooms-suites', label: 'Rooms & Suites', order: 1 },
  { id: 'dining', label: 'Restaurant & Dining', order: 2 },
  { id: 'nature-landscapes', label: 'Nature & Landscapes', order: 3 },
  { id: 'experiences', label: 'Experiences & Activities', order: 4 },
  { id: 'events', label: 'Events & Celebrations', order: 5 },
];

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  'resort-architecture': 'resort-architecture',
  property: 'resort-architecture',
  architecture: 'resort-architecture',
  'rooms-suites': 'rooms-suites',
  rooms: 'rooms-suites',
  accommodation: 'rooms-suites',
  cottages: 'rooms-suites',
  dining: 'dining',
  restaurant: 'dining',
  'nature-landscapes': 'nature-landscapes',
  grounds: 'nature-landscapes',
  nature: 'nature-landscapes',
  surroundings: 'nature-landscapes',
  experiences: 'experiences',
  wellness: 'experiences',
  pool: 'experiences',
  events: 'events',
  celebrations: 'events',
};

export function normalizeGalleryCategoryId(
  rawCategory?: string,
  availableCategories?: GalleryZoneConfig[]
): string {
  const key = (rawCategory || '').trim().toLowerCase();
  if (availableCategories && availableCategories.some((c) => c.id === key)) {
    return key;
  }
  const mapped = LEGACY_CATEGORY_MAP[key];
  if (mapped) {
    if (!availableCategories || availableCategories.some((c) => c.id === mapped)) {
      return mapped;
    }
  }
  return availableCategories?.[0]?.id ?? 'resort-architecture';
}

export function getGalleryCategoryLabel(
  categoryId: string | undefined,
  categories?: GalleryZoneConfig[]
): string {
  const normalized = normalizeGalleryCategoryId(categoryId, categories);
  const pool = categories && categories.length > 0 ? categories : DEFAULT_GALLERY_CATEGORIES;
  return (
    pool.find((c) => c.id === normalized)?.label ??
    DEFAULT_GALLERY_CATEGORIES.find((c) => c.id === normalized)?.label ??
    'Resort & Architecture'
  );
}

export function getMediaCategoryId(
  item: Pick<MediaAsset, 'category' | 'zone'>,
  availableCategories?: GalleryZoneConfig[]
): string {
  return normalizeGalleryCategoryId(item.category || item.zone, availableCategories);
}
