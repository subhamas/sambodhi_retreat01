import {
  Armchair,
  Bath,
  BedDouble,
  Check,
  Coffee,
  ConciergeBell,
  DoorClosed,
  GlassWater,
  Leaf,
  Shirt,
  Tv,
  type LucideIcon,
} from 'lucide-react';

const AMENITY_ICON_RULES: Array<[RegExp, LucideIcon]> = [
  [/bed|blanket/, BedDouble],
  [/wardrobe|closet/, DoorClosed],
  [/\btv\b|channel/, Tv],
  [/desk|chair/, Armchair],
  [/water/, GlassWater],
  [/eco|toiletries/, Leaf],
  [/tea|coffee/, Coffee],
  [/bathrobe|slipper/, Bath],
  [/room service/, ConciergeBell],
  [/laundry|dry-cleaning/, Shirt],
];

/** Returns a Lucide icon component matching an accommodation amenity label. */
export function getAmenityIcon(amenity: string): LucideIcon {
  const lower = amenity.toLowerCase();
  const match = AMENITY_ICON_RULES.find(([pattern]) => pattern.test(lower));
  return match ? match[1] : Check;
}
