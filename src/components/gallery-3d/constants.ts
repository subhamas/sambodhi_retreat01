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
    label: 'Stay Collection',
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
    label: 'Experiences',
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
    label: 'Dining & Cuisine',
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
    label: 'Celebrations',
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

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'front',
    label: 'Front View',
    position: [0, 2.45, 24.8],
    lookAt: [0, 2.2, 13.8],
  },
  {
    id: 'left34',
    label: 'Left 3/4 View',
    position: [-7.6, 2.9, 22.8],
    lookAt: [0, 2.2, 13.6],
  },
  {
    id: 'right34',
    label: 'Right 3/4 View',
    position: [7.6, 2.9, 22.8],
    lookAt: [0, 2.2, 13.6],
  },
  {
    id: 'side',
    label: 'Side Elevation',
    position: [-12.2, 2.45, 13.8],
    lookAt: [0, 2.35, 13.8],
  },
  {
    id: 'aerial',
    label: 'Top-Down Aerial',
    position: [0, 20.5, 15.2],
    lookAt: [0, 0.5, 12.2],
  },
  {
    id: 'interior',
    label: 'Central Pavilion',
    position: [0, 2.15, 8.2],
    lookAt: [0, 2.45, 0],
  },
];

export const CAMERA_START: CameraPreset = CAMERA_PRESETS[0]!;

export type PavilionLocation = PropertySlug;
