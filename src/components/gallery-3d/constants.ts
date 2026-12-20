import type { PropertySlug } from '@/types/content';

export const PAVILION_DIMS = {
  wallRadius: 12.2,
  frameMountRadius: 11.96,
  wallHeight: 4.3,
  courtyardRadius: 16.5,
  gardenRadius: 180,
  terraceRadius: 14.4,
  plazaRadius: 5.4,
  walkwayInnerRadius: 8.6,
  walkwayOuterRadius: 12.8,
  promenadeHalfWidth: 2.55,
  centerPlinthRadius: 2.4,
  centerCanopyInnerRadius: 3.1,
  centerCanopyOuterRadius: 6.2,
  centerCanopyHeight: 4.75,
  entranceZ: 13.8,
  pondCenter: [7.4, 8.2] as const,
} as const;

export const PAVILION_PALETTE = {
  skyBackground: '#5b7361',
  fogColor: '#667d6b',
  sandstone: '#dfc299',
  sandstoneDark: '#b6976e',
  flagstone: '#c4b195',
  teakWood: '#965b2d',
  darkWalnut: '#633c1e',
  antiqueBronze: '#b8944c',
  champagneGold: '#e0bc6f',
  amberLed: '#ffbe66',
  creamCushion: '#ede4d5',
  rattan: '#c99758',
  waterTint: '#1b473b',
  waterfallFoam: '#eaf4f1',
  mossRock: '#5c694a',
  pebble: '#9e9788',
  lotusPink: '#eb90a8',
  lilyPad: '#427d45',
  barkBrown: '#543c26',
  foliageDeep: '#244c2f',
  foliageMid: '#376c42',
  foliageLight: '#588c50',
  warmSun: '#ffe5b8',
  ambientSky: '#e4efe7',
} as const;

export interface ExhibitionZoneSpec {
  id: string;
  label: string;
  centerAngle: number;
  phiStart: number;
  phiEnd: number;
  cameraAngle: number;
  anchorPosition: [number, number, number];
}

export const EXHIBITION_ZONES: readonly ExhibitionZoneSpec[] = [
  {
    id: 'grounds',
    label: 'Grounds & Gardens',
    centerAngle: -Math.PI * 0.44,
    phiStart: -Math.PI * 0.62,
    phiEnd: -Math.PI * 0.26,
    cameraAngle: -Math.PI * 0.44,
    anchorPosition: [
      Math.sin(-Math.PI * 0.44) * PAVILION_DIMS.frameMountRadius,
      2.2,
      -Math.cos(-Math.PI * 0.44) * PAVILION_DIMS.frameMountRadius,
    ],
  },
  {
    id: 'cottages',
    label: 'Cottages & Stays',
    centerAngle: -Math.PI * 0.14,
    phiStart: -Math.PI * 0.24,
    phiEnd: -Math.PI * 0.04,
    cameraAngle: -Math.PI * 0.14,
    anchorPosition: [
      Math.sin(-Math.PI * 0.14) * PAVILION_DIMS.frameMountRadius,
      2.2,
      -Math.cos(-Math.PI * 0.14) * PAVILION_DIMS.frameMountRadius,
    ],
  },
  {
    id: 'dining',
    label: 'Dining & Lounge',
    centerAngle: Math.PI * 0.14,
    phiStart: Math.PI * 0.04,
    phiEnd: Math.PI * 0.24,
    cameraAngle: Math.PI * 0.14,
    anchorPosition: [
      Math.sin(Math.PI * 0.14) * PAVILION_DIMS.frameMountRadius,
      2.2,
      -Math.cos(Math.PI * 0.14) * PAVILION_DIMS.frameMountRadius,
    ],
  },
  {
    id: 'events',
    label: 'Venues & Gatherings',
    centerAngle: Math.PI * 0.44,
    phiStart: Math.PI * 0.26,
    phiEnd: Math.PI * 0.62,
    cameraAngle: Math.PI * 0.44,
    anchorPosition: [
      Math.sin(Math.PI * 0.44) * PAVILION_DIMS.frameMountRadius,
      2.2,
      -Math.cos(Math.PI * 0.44) * PAVILION_DIMS.frameMountRadius,
    ],
  },
];

export type CameraSection = 'gallery' | 'pavilion';

export interface CameraPreset {
  id: string;
  label: string;
  section: CameraSection;
  position: [number, number, number];
  lookAt: [number, number, number];
}

function polarPoint(angle: number, radius: number, y: number): [number, number, number] {
  return [
    Number((Math.sin(angle) * radius).toFixed(2)),
    y,
    Number((-Math.cos(angle) * radius).toFixed(2)),
  ];
}

export const GALLERY_CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'gallery-overview',
    label: 'Gallery Overview',
    section: 'gallery',
    position: [0, 10.6, 14.5],
    lookAt: [0, 1.45, -3.2],
  },
  {
    id: 'gallery-top',
    label: 'Gallery Top-Down',
    section: 'gallery',
    position: [0, 33.0, -1.5],
    lookAt: [0, 0.2, -2.5],
  },
  {
    id: 'zone-grounds',
    label: 'Grounds & Gardens',
    section: 'gallery',
    position: polarPoint(-Math.PI * 0.44, 3.35, 2.05),
    lookAt: polarPoint(-Math.PI * 0.44, 12.0, 2.15),
  },
  {
    id: 'zone-cottages',
    label: 'Cottages & Stays',
    section: 'gallery',
    position: polarPoint(-Math.PI * 0.14, 4.4, 2.05),
    lookAt: polarPoint(-Math.PI * 0.14, 12.0, 2.15),
  },
  {
    id: 'zone-dining',
    label: 'Dining & Lounge',
    section: 'gallery',
    position: polarPoint(Math.PI * 0.14, 4.4, 2.05),
    lookAt: polarPoint(Math.PI * 0.14, 12.0, 2.15),
  },
  {
    id: 'zone-events',
    label: 'Venues & Gatherings',
    section: 'gallery',
    position: polarPoint(Math.PI * 0.44, 3.35, 2.05),
    lookAt: polarPoint(Math.PI * 0.44, 12.0, 2.15),
  },
];

const PAVILION_SIDE_R = 10.8;
const PAVILION_SIDE_Y = 2.05;
const PAVILION_LOOK_Y = 2.65;

export const PAVILION_CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'pavilion-front',
    label: 'Front View',
    section: 'pavilion',
    position: [0, PAVILION_SIDE_Y, PAVILION_SIDE_R],
    lookAt: [0, PAVILION_LOOK_Y, 0],
  },
  {
    id: 'pavilion-right',
    label: 'Right View',
    section: 'pavilion',
    position: [PAVILION_SIDE_R, PAVILION_SIDE_Y, 0],
    lookAt: [0, PAVILION_LOOK_Y, 0],
  },
  {
    id: 'pavilion-back',
    label: 'Back View',
    section: 'pavilion',
    position: [0, PAVILION_SIDE_Y, -PAVILION_SIDE_R],
    lookAt: [0, PAVILION_LOOK_Y, 0],
  },
  {
    id: 'pavilion-left',
    label: 'Left View',
    section: 'pavilion',
    position: [-PAVILION_SIDE_R, PAVILION_SIDE_Y, 0],
    lookAt: [0, PAVILION_LOOK_Y, 0],
  },
  {
    id: 'pavilion-top',
    label: 'Top-Down View',
    section: 'pavilion',
    position: [0, 22.5, 0.4],
    lookAt: [0, 0.4, 0],
  },
];

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  ...GALLERY_CAMERA_PRESETS,
  ...PAVILION_CAMERA_PRESETS,
];

export const CAMERA_START: CameraPreset = GALLERY_CAMERA_PRESETS[0]!;

export type PavilionLocation = PropertySlug;
