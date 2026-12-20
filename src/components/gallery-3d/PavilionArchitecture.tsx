'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import type { GalleryZoneConfig, MediaAsset } from '@/types/content';
import { EXHIBITION_ZONES, PAVILION_DIMS, PAVILION_PALETTE } from './constants';
import {
  computeContainedPhotoSize,
  mapZoneConfigToExhibitionZone,
  partitionGalleryByZone,
  resolveFrameDimensions,
  type ExhibitionZoneId,
} from './gallery-mapping';
import type { PavilionMaterialSet } from './materials';

/**
 * Builds a solid curved annular arc extruded along +Y, matching the scene's
 * angular convention: x = sin(angle) * R, z = -cos(angle) * R.
 */
function createAnnularArcGeometry(
  innerR: number,
  outerR: number,
  phiStart: number,
  phiEnd: number,
  height: number,
  bevel = 0.02,
  curveSegs = 28
): THREE.BufferGeometry {
  const aStart = Math.PI / 2 - phiEnd;
  const aEnd = Math.PI / 2 - phiStart;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, aStart, aEnd, false);
  shape.lineTo(Math.cos(aEnd) * innerR, Math.sin(aEnd) * innerR);
  shape.absarc(0, 0, innerR, aEnd, aStart, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: curveSegs,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createPauseFernGeometry(): THREE.BufferGeometry {
  const segs = 8;
  const length = 0.68;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.65) * 0.22 - t * t * 0.14;
    const halfW = 0.15 * (0.2 + Math.sin(Math.pow(t, 0.5) * Math.PI) * 0.8);
    positions.push(-halfW, y - 0.02, z, 0, y + 0.01, z, halfW, y - 0.02, z);
    uvs.push(0, t, 0.5, t, 1, t);
  }

  for (let i = 0; i < segs; i += 1) {
    const a = i * 3;
    const b = (i + 1) * 3;
    indices.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
    indices.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPauseRockGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  if (pos) {
    const colors = new Float32Array(pos.count * 3);
    const stone = new THREE.Color('#978f7e');
    const moss = new THREE.Color('#5a7840');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        Math.sin(x * 3.1 + seed) * 0.12 +
        Math.cos(y * 2.7 + seed * 1.7) * 0.09 +
        Math.sin(z * 3.4 + seed * 2.2) * 0.11;
      const flatY = y < -0.25 ? -0.25 + (y + 0.25) * 0.35 : y;
      pos.setXYZ(i, x * (1 + n), flatY * (0.65 + n * 0.35), z * (1 + n));
      const mix = Math.max(0, Math.min(0.85, Math.max(0, y - 0.15) * 1.35));
      tmp.copy(stone).lerp(moss, mix);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
  }
  return geo;
}

function downscaleTextureForGpu(
  sourceTex: THREE.Texture,
  maxDim: number,
  anisotropy: number
): THREE.Texture {
  const img = sourceTex.image as
    | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
    | undefined;
  const natW = img?.naturalWidth || img?.width || 0;
  const natH = img?.naturalHeight || img?.height || 0;

  if (
    typeof document === 'undefined' ||
    !img ||
    natW <= 0 ||
    natH <= 0 ||
    Math.max(natW, natH) <= maxDim
  ) {
    sourceTex.colorSpace = THREE.SRGBColorSpace;
    sourceTex.anisotropy = anisotropy;
    sourceTex.needsUpdate = true;
    return sourceTex;
  }

  const scale = maxDim / Math.max(natW, natH);
  const targetW = Math.max(1, Math.round(natW * scale));
  const targetH = Math.max(1, Math.round(natH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    sourceTex.colorSpace = THREE.SRGBColorSpace;
    sourceTex.anisotropy = anisotropy;
    sourceTex.needsUpdate = true;
    return sourceTex;
  }

  ctx.drawImage(sourceTex.image as CanvasImageSource, 0, 0, targetW, targetH);
  sourceTex.dispose();

  const scaledTex = new THREE.CanvasTexture(canvas);
  scaledTex.colorSpace = THREE.SRGBColorSpace;
  scaledTex.anisotropy = anisotropy;
  scaledTex.minFilter = THREE.LinearMipmapLinearFilter;
  scaledTex.generateMipmaps = true;
  scaledTex.needsUpdate = true;
  return scaledTex;
}

/**
 * Loads an admin-managed photograph onto a 3D gallery canvas plane with
 * aspect-ratio preservation, mobile texture downscaling, and graceful fallback
 * if the image is missing or fails to load.
 */
function ExhibitionPhotoPlane({
  src,
  maxWidth,
  maxHeight,
  isMobile,
  fallbackMaterial,
}: {
  src?: string;
  maxWidth: number;
  maxHeight: number;
  isMobile: boolean;
  fallbackMaterial: THREE.MeshStandardMaterial;
}) {
  const [state, setState] = useState<{
    mat: THREE.MeshStandardMaterial | null;
    width: number;
    height: number;
  }>({ mat: null, width: maxWidth, height: maxHeight });

  useEffect(() => {
    if (!src) {
      setState({ mat: null, width: maxWidth, height: maxHeight });
      return;
    }
    let cancelled = false;
    let createdMat: THREE.MeshStandardMaterial | null = null;
    let activeTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      src,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        const rawImg = loaded.image as
          | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
          | undefined;
        const natW = rawImg?.naturalWidth || rawImg?.width || maxWidth;
        const natH = rawImg?.naturalHeight || rawImg?.height || maxHeight;
        const fitted = computeContainedPhotoSize(natW, natH, maxWidth, maxHeight);

        const maxDim = isMobile ? 512 : 1024;
        const anisotropy = isMobile ? 1 : 4;
        activeTex = downscaleTextureForGpu(loaded, maxDim, anisotropy);
        createdMat = new THREE.MeshStandardMaterial({
          map: activeTex,
          roughness: 0.6,
          metalness: 0.02,
        });
        setState({ mat: createdMat, width: fitted.width, height: fitted.height });
      },
      undefined,
      () => {
        if (!cancelled) {
          setState({ mat: null, width: maxWidth, height: maxHeight });
        }
      }
    );

    return () => {
      cancelled = true;
      createdMat?.dispose();
      activeTex?.dispose();
      setState({ mat: null, width: maxWidth, height: maxHeight });
    };
  }, [src, maxWidth, maxHeight, isMobile]);

  return (
    <mesh position={[0, 0, 0.048]} material={state.mat ?? fallbackMaterial}>
      <planeGeometry args={[state.width, state.height]} />
    </mesh>
  );
}

/**
 * Part 5: Immersive Gallery Exhibition Walkway.
 * Features solid curved sandstone exhibition walls with stepped plinths,
 * large-format timber-and-bronze frames powered by admin-managed gallery
 * photography, selective open-air timber pergolas alternating with open-sky
 * bays, and landscaped pause zones with curved teak seating and stone planters.
 */
export function PavilionArchitecture({
  materials,
  isMobile,
  galleryImages = [],
  galleryZones = [],
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
  galleryImages?: readonly MediaAsset[];
  galleryZones?: readonly GalleryZoneConfig[];
}) {
  const segs = isMobile ? 20 : 32;
  const wallHeight = 3.55;
  const wallInnerR = PAVILION_DIMS.wallRadius - 0.18; // 12.02m
  const wallOuterR = PAVILION_DIMS.wallRadius + 0.22; // 12.42m

  // Partition published admin-managed gallery photos strictly by recognized
  // zone/category without backfilling or duplicating across zones.
  const zonePhotos = useMemo(() => partitionGalleryByZone(galleryImages, 3), [galleryImages]);

  const zoneLabels = useMemo(() => {
    const map: Partial<Record<ExhibitionZoneId, string>> = {};
    galleryZones.forEach((z) => {
      const mapped = mapZoneConfigToExhibitionZone(z.id) ?? mapZoneConfigToExhibitionZone(z.label);
      if (mapped && !map[mapped]) map[mapped] = z.label;
    });
    return map;
  }, [galleryZones]);

  const zoneGeometries = useMemo(() => {
    return EXHIBITION_ZONES.map((zone, idx) => {
      const isPergolaBay = idx === 0 || idx === 3;
      const span = zone.phiEnd - zone.phiStart;
      const pergolaStart = zone.phiStart + span * 0.14;
      const pergolaEnd = zone.phiEnd - span * 0.14;

      return {
        id: zone.id,
        isPergolaBay,
        wall: createAnnularArcGeometry(wallInnerR, wallOuterR, zone.phiStart, zone.phiEnd, wallHeight, 0.02, segs),
        plinth: createAnnularArcGeometry(wallInnerR - 0.06, wallOuterR + 0.06, zone.phiStart - 0.008, zone.phiEnd + 0.008, 0.56, 0.018, segs),
        coping: createAnnularArcGeometry(wallInnerR - 0.05, wallOuterR + 0.05, zone.phiStart - 0.008, zone.phiEnd + 0.008, 0.14, 0.02, segs),
        dado: createAnnularArcGeometry(wallInnerR - 0.025, wallOuterR + 0.025, zone.phiStart, zone.phiEnd, 0.08, 0.01, segs),
        outerBeam: isPergolaBay
          ? createAnnularArcGeometry(wallInnerR - 0.05, wallOuterR + 0.12, pergolaStart, pergolaEnd, 0.18, 0.015, segs)
          : null,
        innerBeam: isPergolaBay
          ? createAnnularArcGeometry(9.38, 9.62, pergolaStart, pergolaEnd, 0.18, 0.015, segs)
          : null,
        eyebrow: !isPergolaBay
          ? createAnnularArcGeometry(11.15, wallOuterR + 0.06, pergolaStart, pergolaEnd, 0.1, 0.01, segs)
          : null,
        pergolaStart,
        pergolaEnd,
      };
    });
  }, [segs, wallInnerR, wallOuterR]);

  const sharedGeos = useMemo(() => {
    const fernFrond = createPauseFernGeometry();
    const rock = createPauseRockGeometry(4.1);
    return { fernFrond, rock };
  }, []);

  useEffect(() => {
    return () => {
      zoneGeometries.forEach((g) => {
        g.wall.dispose();
        g.plinth.dispose();
        g.coping.dispose();
        g.dado.dispose();
        g.outerBeam?.dispose();
        g.innerBeam?.dispose();
        g.eyebrow?.dispose();
      });
      sharedGeos.fernFrond.dispose();
      sharedGeos.rock.dispose();
    };
  }, [zoneGeometries, sharedGeos]);

  // Landscaped pause zones between bays (-0.25*PI and +0.25*PI)
  const pauseZones = useMemo(
    () => [
      { angle: -Math.PI * 0.25, hasBench: true },
      { angle: Math.PI * 0.25, hasBench: true },
    ],
    []
  );

  // Framing planters flanking the open axial garden vista at angle = 0
  const vistaPlanterAngles = useMemo(() => [-0.024 * Math.PI, 0.024 * Math.PI], []);

  const fernLeaves = isMobile ? 6 : 8;

  return (
    <group>
      {/* 1. Curved Sandstone Exhibition Bays, Dynamic Frames & Selective Pergolas */}
      {EXHIBITION_ZONES.map((zone, zIdx) => {
        const geo = zoneGeometries[zIdx]!;
        const span = zone.phiEnd - zone.phiStart;
        const photos = zonePhotos[zone.id as ExhibitionZoneId] ?? [];
        const displayLabel = (zoneLabels[zone.id as ExhibitionZoneId] || zone.label).toUpperCase();

        // 3 large-format frames evenly spaced along the concave interior face
        const frameAngles = [
          zone.centerAngle - span * 0.3,
          zone.centerAngle,
          zone.centerAngle + span * 0.3,
        ];
        const frameR = wallInnerR - 0.05;

        const rafterCount = isMobile ? 7 : 11;
        const pergolaSpan = geo.pergolaEnd - geo.pergolaStart;

        return (
          <group key={zone.id}>
            {/* Solid curved sandstone wall, stepped plinth, dado band & coping cap */}
            <mesh position={[0, 0.01, 0]} geometry={geo.plinth} material={materials.pavilionPlanterStone} />
            <mesh position={[0, 0.02, 0]} geometry={geo.wall} material={materials.pavilionSandstone} />
            <mesh position={[0, 0.92, 0]} geometry={geo.dado} material={materials.pavilionPlanterStone} />
            <mesh position={[0, wallHeight, 0]} geometry={geo.coping} material={materials.pavilionPlanterStone} />

            {/* End pilasters with bronze collars */}
            {[zone.phiStart, zone.phiEnd].map((pAng, pIdx) => {
              const px = Math.sin(pAng) * PAVILION_DIMS.wallRadius;
              const pz = -Math.cos(pAng) * PAVILION_DIMS.wallRadius;
              return (
                <group key={`${zone.id}-end-pilaster-${pIdx}`} position={[px, 0, pz]} rotation={[0, -pAng, 0]}>
                  <mesh position={[0, 0.32, 0]} material={materials.pavilionPlanterStone}>
                    <boxGeometry args={[0.56, 0.64, 0.56]} />
                  </mesh>
                  <mesh position={[0, wallHeight / 2, 0]} material={materials.pavilionSandstone}>
                    <boxGeometry args={[0.46, wallHeight, 0.48]} />
                  </mesh>
                  <mesh position={[0, wallHeight + 0.07, 0]} material={materials.pavilionBronze}>
                    <boxGeometry args={[0.52, 0.05, 0.54]} />
                  </mesh>
                </group>
              );
            })}

            {/* Large-format timber-and-bronze framed photographs + integrated picture lights */}
            {frameAngles.map((fAng, fIdx) => {
              const fx = Math.sin(fAng) * frameR;
              const fz = -Math.cos(fAng) * frameR;
              const asset = photos[fIdx];
              const dims = resolveFrameDimensions(asset?.display3d);
              const outerMat =
                dims.finish === 'matteBlack'
                  ? materials.galleryMatteBlack
                  : dims.finish === 'bronze'
                    ? materials.pavilionBronze
                    : materials.pavilionWalnut;
              const innerMat =
                dims.finish === 'bronze' ? materials.pavilionWalnut : materials.pavilionBronze;
              const lightBarW = dims.featured ? 0.96 : 0.74;
              const lightY = dims.outerHeight / 2 + 0.1;

              return (
                <group
                  key={`${zone.id}-frame-${fIdx}`}
                  position={[fx, 2.04, fz]}
                  rotation={[0, -fAng, 0]}
                >
                  {/* Outer frame respecting frameFinish & frameStyle */}
                  <mesh material={outerMat}>
                    <boxGeometry args={[dims.outerWidth, dims.outerHeight, 0.05]} />
                  </mesh>
                  {/* Inner architectural slip/liner */}
                  <mesh position={[0, 0, 0.012]} material={innerMat}>
                    <boxGeometry args={[dims.linerWidth, dims.linerHeight, 0.04]} />
                  </mesh>
                  {/* Museum mat board */}
                  <mesh position={[0, 0, 0.022]} material={materials.galleryMatBoard}>
                    <boxGeometry args={[dims.matWidth, dims.matHeight, 0.025]} />
                  </mesh>
                  {/* Dynamic admin-managed photograph or architectural fallback */}
                  <ExhibitionPhotoPlane
                    src={asset?.src}
                    maxWidth={dims.openingWidth}
                    maxHeight={dims.openingHeight}
                    isMobile={isMobile}
                    fallbackMaterial={materials.galleryPhotoFallback}
                  />
                  {/* Integrated bronze picture-light bar (subtle emphasis for featured works) */}
                  {asset ? (
                    <group position={[0, lightY, 0.14]}>
                      <mesh position={[0, -0.02, -0.08]} material={materials.pavilionBronze}>
                        <boxGeometry args={[0.04, 0.03, 0.16]} />
                      </mesh>
                      <mesh material={materials.pavilionBronze}>
                        <boxGeometry args={[lightBarW, 0.038, 0.06]} />
                      </mesh>
                      <mesh
                        position={[0, -0.02, 0]}
                        material={dims.featured ? materials.amberLed : materials.pavilionOculusGlow}
                      >
                        <boxGeometry args={[lightBarW - 0.06, 0.012, 0.035]} />
                      </mesh>
                    </group>
                  ) : null}
                </group>
              );
            })}

            {/* Selective Timber Overhead Structure: Pergola Bays (Zones 1 & 4) vs Open-Sky Eyebrow Bays (Zones 2 & 3) */}
            {geo.isPergolaBay && geo.outerBeam && geo.innerBeam ? (
              <group>
                <mesh position={[0, wallHeight + 0.16, 0]} geometry={geo.outerBeam} material={materials.pavilionWalnut} />
                <mesh position={[0, wallHeight + 0.34, 0]} geometry={geo.innerBeam} material={materials.pavilionWalnut} />

                {/* Curved pergola rafters */}
                {Array.from({ length: rafterCount }, (_, rIdx) => {
                  const t = rIdx / (rafterCount - 1);
                  const ang = geo.pergolaStart + t * pergolaSpan;
                  const midR = 10.98;
                  return (
                    <mesh
                      key={`${zone.id}-rafter-${rIdx}`}
                      position={[Math.sin(ang) * midR, wallHeight + 0.32, -Math.cos(ang) * midR]}
                      rotation={[0.06 * Math.cos(ang), -ang, -0.06 * Math.sin(ang)]}
                      material={materials.pavilionTeak}
                    >
                      <boxGeometry args={[0.08, 0.14, 3.25]} />
                    </mesh>
                  );
                })}

                {/* 2 slender stone-and-teak piers supporting inner pergola beam */}
                {[geo.pergolaStart + 0.03, geo.pergolaEnd - 0.03].map((pAng, pIdx) => {
                  const pr = 9.5;
                  return (
                    <group
                      key={`${zone.id}-pergola-pier-${pIdx}`}
                      position={[Math.sin(pAng) * pr, 0, -Math.cos(pAng) * pr]}
                      rotation={[0, -pAng, 0]}
                    >
                      <mesh position={[0, 0.28, 0]} material={materials.pavilionPlanterStone}>
                        <cylinderGeometry args={[0.2, 0.23, 0.56, 12]} />
                      </mesh>
                      <mesh position={[0, 0.58, 0]} material={materials.pavilionBronze}>
                        <cylinderGeometry args={[0.16, 0.17, 0.05, 12]} />
                      </mesh>
                      <mesh position={[0, 2.25, 0]} material={materials.pavilionTeak}>
                        <cylinderGeometry args={[0.11, 0.13, 3.35, 12]} />
                      </mesh>
                      <mesh position={[0, 3.86, 0]} material={materials.pavilionBronze}>
                        <cylinderGeometry args={[0.15, 0.12, 0.12, 12]} />
                      </mesh>
                    </group>
                  );
                })}

                {/* Suspended zone signage plaque */}
                <group
                  position={[
                    Math.sin(zone.centerAngle) * 9.52,
                    wallHeight - 0.08,
                    -Math.cos(zone.centerAngle) * 9.52,
                  ]}
                  rotation={[0, -zone.centerAngle, 0]}
                >
                  {[-0.8, 0.8].map((sx, sIdx) => (
                    <mesh key={`rod-${sIdx}`} position={[sx, 0.34, 0]} material={materials.pavilionBronze}>
                      <cylinderGeometry args={[0.012, 0.012, 0.48, 6]} />
                    </mesh>
                  ))}
                  <mesh material={materials.pavilionBronze}>
                    <boxGeometry args={[2.38, 0.46, 0.06]} />
                  </mesh>
                  <mesh material={materials.pavilionWalnut}>
                    <boxGeometry args={[2.3, 0.38, 0.075]} />
                  </mesh>
                  <Text
                    position={[0, 0, 0.05]}
                    fontSize={0.112}
                    letterSpacing={0.08}
                    color={PAVILION_PALETTE.champagneGold}
                    anchorX="center"
                    anchorY="middle"
                  >
                    {displayLabel}
                  </Text>
                </group>
              </group>
            ) : (
              /* Open-sky bay with cantilevered timber eyebrow & wall-mounted zone plaque */
              <group>
                {geo.eyebrow ? (
                  <mesh position={[0, wallHeight + 0.08, 0]} geometry={geo.eyebrow} material={materials.pavilionWalnut} />
                ) : null}
                {Array.from({ length: isMobile ? 5 : 7 }, (_, sIdx) => {
                  const t = sIdx / ((isMobile ? 5 : 7) - 1);
                  const ang = geo.pergolaStart + t * pergolaSpan;
                  const midR = 11.72;
                  return (
                    <mesh
                      key={`${zone.id}-eyebrow-slat-${sIdx}`}
                      position={[Math.sin(ang) * midR, wallHeight + 0.06, -Math.cos(ang) * midR]}
                      rotation={[0, -ang, 0]}
                      material={materials.pavilionTeak}
                    >
                      <boxGeometry args={[0.065, 0.09, 1.32]} />
                    </mesh>
                  );
                })}
                <group
                  position={[
                    Math.sin(zone.centerAngle) * (wallInnerR - 0.06),
                    3.18,
                    -Math.cos(zone.centerAngle) * (wallInnerR - 0.06),
                  ]}
                  rotation={[0, -zone.centerAngle, 0]}
                >
                  <mesh material={materials.pavilionBronze}>
                    <boxGeometry args={[1.9, 0.38, 0.05]} />
                  </mesh>
                  <mesh material={materials.pavilionWalnut}>
                    <boxGeometry args={[1.82, 0.31, 0.065]} />
                  </mesh>
                  <Text
                    position={[0, 0, 0.04]}
                    fontSize={0.12}
                    letterSpacing={0.12}
                    color={PAVILION_PALETTE.champagneGold}
                    anchorX="center"
                    anchorY="middle"
                  >
                    {displayLabel}
                  </Text>
                </group>
              </group>
            )}
          </group>
        );
      })}

      {/* 2. Landscaped Pause Zones between Selected Exhibition Bays */}
      {pauseZones.map((pz, idx) => {
        const benchR = 11.32;
        const bx = Math.sin(pz.angle) * benchR;
        const bz = -Math.cos(pz.angle) * benchR;
        return (
          <group
            key={`pause-zone-${idx}`}
            position={[bx, 0, bz]}
            rotation={[0, -pz.angle, 0]}
          >
            {/* Curved-feel teak & sandstone resting bench */}
            <mesh position={[0, 0.2, 0]} material={materials.pavilionSandstone}>
              <boxGeometry args={[1.82, 0.4, 0.6]} />
            </mesh>
            <mesh position={[0, 0.43, 0]} material={materials.pavilionTeak}>
              <boxGeometry args={[1.92, 0.06, 0.68]} />
            </mesh>
            <mesh position={[0, 0.49, 0]} material={materials.pavilionCushion}>
              <boxGeometry args={[1.7, 0.065, 0.54]} />
            </mesh>
            <mesh position={[0, 0.02, 0.31]} material={materials.pavilionOculusGlow}>
              <boxGeometry args={[1.68, 0.024, 0.024]} />
            </mesh>

            {/* Flanking stone planters with ferns & mossy boulders */}
            {[-1.16, 1.16].map((ox, pIdx) => (
              <group key={`pause-planter-${idx}-${pIdx}`} position={[ox, 0, 0.04]}>
                <mesh position={[0, 0.24, 0]} material={materials.pavilionSandstone}>
                  <cylinderGeometry args={[0.4, 0.44, 0.48, 16]} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.49, 0]} material={materials.pavilionPlanterStone}>
                  <torusGeometry args={[0.39, 0.035, 8, 16]} />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.44, 0]} material={materials.pavilionSoil}>
                  <circleGeometry args={[0.38, 14]} />
                </mesh>
                {Array.from({ length: fernLeaves }, (_, fIdx) => {
                  const ang = (fIdx / fernLeaves) * Math.PI * 2;
                  const tilt = 0.4 + (fIdx % 3) * 0.16;
                  return (
                    <mesh
                      key={`pause-fern-${fIdx}`}
                      position={[0, 0.46, 0]}
                      rotation={[-tilt, ang, 0]}
                      scale={0.72}
                      geometry={sharedGeos.fernFrond}
                      material={materials.fernFrond}
                    />
                  );
                })}
                <mesh
                  position={[0.14, 0.5, 0.12]}
                  scale={[0.16, 0.12, 0.14]}
                  geometry={sharedGeos.rock}
                  material={materials.mossRock}
                />
              </group>
            ))}
          </group>
        );
      })}

      {/* 3. Axial Vista Planters flanking angle = 0 (preserving open central sightline) */}
      {vistaPlanterAngles.map((ang, idx) => {
        const vr = 11.32;
        return (
          <group
            key={`vista-planter-${idx}`}
            position={[Math.sin(ang) * vr, 0, -Math.cos(ang) * vr]}
          >
            <mesh position={[0, 0.22, 0]} material={materials.pavilionSandstone}>
              <cylinderGeometry args={[0.46, 0.5, 0.44, 16]} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.42, 0]} material={materials.pavilionSoil}>
              <circleGeometry args={[0.44, 14]} />
            </mesh>
            {Array.from({ length: fernLeaves }, (_, fIdx) => {
              const fAng = (fIdx / fernLeaves) * Math.PI * 2;
              return (
                <mesh
                  key={`vista-fern-${fIdx}`}
                  position={[0, 0.44, 0]}
                  rotation={[-(0.44 + (fIdx % 3) * 0.14), fAng, 0]}
                  scale={0.78}
                  geometry={sharedGeos.fernFrond}
                  material={materials.fernFrond}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
