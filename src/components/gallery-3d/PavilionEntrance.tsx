'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { PAVILION_DIMS } from './constants';
import type { PavilionMaterialSet } from './materials';

/**
 * Builds a sleek, uniform-thickness arched canopy shell whose plan-view
 * front and back eaves gently curve (wider at the apex, tapered toward the
 * outer eaves) so the top-down footprint follows a graceful curved silhouette
 * rather than a rectangular slab.
 */
function createCurvedPlanCanopyGeometry(
  outerR: number,
  archHeight: number,
  thickness: number,
  centerHalfDepth: number,
  eaveHalfDepth: number,
  segs = 48
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const x = -outerR + t * outerR * 2;
    const norm = x / outerR;
    const curve = 1 - norm * norm;
    const yBot = curve * archHeight;
    const yTop = yBot + thickness;
    const hz = eaveHalfDepth + curve * (centerHalfDepth - eaveHalfDepth);

    positions.push(
      x, yTop, hz,
      x, yTop, -hz,
      x, yBot, -hz,
      x, yBot, hz
    );
  }

  for (let i = 0; i < segs; i += 1) {
    const a = i * 4;
    const b = (i + 1) * 4;
    indices.push(a + 0, b + 0, b + 1, a + 0, b + 1, a + 1);
    indices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
    indices.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3);
    indices.push(a + 3, b + 3, b + 0, a + 3, b + 0, a + 0);
  }

  indices.push(0, 1, 2, 0, 2, 3);
  const last = segs * 4;
  indices.push(last + 0, last + 3, last + 2, last + 0, last + 2, last + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Part 2: Grand Entrance Architecture.
 * Refined layered teak-and-walnut arched timber gateway with bronze joinery
 * brackets and knee braces, plus honed curved sandstone wing walls with
 * stepped plinths, recessed relief panels, and an integrated Sambodhi Retreat
 * architectural plaque.
 */
export function PavilionEntrance({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const z = PAVILION_DIMS.entranceZ;
  const pierX = 2.98;
  const archSpan = 3.42;
  const archHeight = 1.42;
  const archBaseY = 3.86;
  const centerHalfDepth = 0.88;
  const eaveHalfDepth = 0.56;
  const purlinCount = isMobile ? 7 : 11;

  const geometries = useMemo(() => {
    const segs = isMobile ? 36 : 48;

    const roofDeck = createCurvedPlanCanopyGeometry(
      archSpan + 0.1,
      archHeight,
      0.07,
      centerHalfDepth,
      eaveHalfDepth,
      segs
    );

    const upperFascia = createCurvedPlanCanopyGeometry(
      archSpan + 0.14,
      archHeight + 0.055,
      0.038,
      centerHalfDepth + 0.04,
      eaveHalfDepth + 0.03,
      segs
    );

    // Exposed laminated teak arch rib
    const ribShape = new THREE.Shape();
    const ribSpan = archSpan - 0.02;
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const x = -ribSpan + t * ribSpan * 2;
      const y = (1 - (x / ribSpan) * (x / ribSpan)) * (archHeight - 0.01);
      if (i === 0) ribShape.moveTo(x, y);
      else ribShape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i -= 1) {
      const t = i / segs;
      const x = -ribSpan + t * ribSpan * 2;
      const y = (1 - (x / ribSpan) * (x / ribSpan)) * (archHeight - 0.01) - 0.14;
      ribShape.lineTo(x, y);
    }
    ribShape.closePath();

    const archRib = new THREE.ExtrudeGeometry(ribShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 32,
    });
    archRib.translate(0, 0, -0.0425);

    const createWingWallGeo = (width: number, height: number, crown: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(width, 0);
      shape.lineTo(width, height);
      shape.quadraticCurveTo(width * 0.5, height + crown * 2, 0, height);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.4,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 24,
      });
      geo.translate(0, 0, -0.2);
      return geo;
    };

    const createCopingGeo = (width: number, height: number, crown: number) => {
      const shape = new THREE.Shape();
      for (let i = 0; i <= 24; i += 1) {
        const t = i / 24;
        const x = -0.05 + t * (width + 0.12);
        const norm = (x - width * 0.5) / (width * 0.5);
        const y = height + (1 - norm * norm) * crown;
        if (i === 0) shape.moveTo(x, y + 0.12);
        else shape.lineTo(x, y + 0.12);
      }
      for (let i = 24; i >= 0; i -= 1) {
        const t = i / 24;
        const x = -0.05 + t * (width + 0.12);
        const norm = (x - width * 0.5) / (width * 0.5);
        const y = height + (1 - norm * norm) * crown;
        shape.lineTo(x, y - 0.02);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.5,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
        curveSegments: 24,
      });
      geo.translate(0, 0, -0.25);
      return geo;
    };

    const wallWidth = 3.45;
    const rightWall = createWingWallGeo(wallWidth, 3.2, 0.22);
    const rightCap = createCopingGeo(wallWidth, 3.2, 0.22);
    const leftWall = createWingWallGeo(wallWidth, 2.95, 0.14);
    const leftCap = createCopingGeo(wallWidth, 2.95, 0.14);

    return {
      roofDeck,
      upperFascia,
      archRib,
      rightWall,
      rightCap,
      leftWall,
      leftCap,
      wallWidth,
    };
  }, [archSpan, archHeight, centerHalfDepth, eaveHalfDepth, isMobile]);

  useEffect(() => {
    return () => {
      geometries.roofDeck.dispose();
      geometries.upperFascia.dispose();
      geometries.archRib.dispose();
      geometries.rightWall.dispose();
      geometries.rightCap.dispose();
      geometries.leftWall.dispose();
      geometries.leftCap.dispose();
    };
  }, [geometries]);

  const { wallWidth } = geometries;

  return (
    <group position={[0, 0, z]}>
      {/* 1. Layered Stone-and-Timber Gateway Pier Assembly on Each Side */}
      {[-pierX, pierX].map((x, sideIdx) => {
        const inwardSign = x < 0 ? 1 : -1;
        return (
          <group key={`gate-pier-${sideIdx}`} position={[x, 0, 0]}>
            {/* Stepped sandstone footing flush on ground */}
            <mesh position={[0, 0.07, 0]} material={materials.entranceSandstone}>
              <boxGeometry args={[0.94, 0.14, 1.16]} />
            </mesh>
            {/* Sandstone pier base */}
            <mesh position={[0, 0.78, 0]} material={materials.entranceSandstoneDark}>
              <boxGeometry args={[0.78, 1.28, 0.96]} />
            </mesh>
            {/* Honed sandstone capital collar & bronze base shoe */}
            <mesh position={[0, 1.47, 0]} material={materials.entranceSandstone}>
              <boxGeometry args={[0.88, 0.11, 1.06]} />
            </mesh>
            <mesh position={[0, 1.545, 0]} material={materials.entranceBronze}>
              <boxGeometry args={[0.52, 0.04, 0.72]} />
            </mesh>

            {/* Layered teak structural column with dark walnut corner pilasters */}
            <mesh position={[0, 2.68, 0]} material={materials.entranceTeak}>
              <boxGeometry args={[0.42, 2.24, 0.62]} />
            </mesh>
            {[-0.2, 0.2].map((px, pIdx) => (
              <mesh
                key={`pilaster-${sideIdx}-${pIdx}`}
                position={[px, 2.68, 0]}
                material={materials.entranceWalnut}
              >
                <boxGeometry args={[0.045, 2.24, 0.66]} />
              </mesh>
            ))}

            {/* Bronze upper collar & walnut saddle beam receiving the arch */}
            <mesh position={[0, 3.81, 0]} material={materials.entranceBronze}>
              <boxGeometry args={[0.5, 0.055, 0.74]} />
            </mesh>
            <mesh position={[0, 3.91, 0]} material={materials.entranceWalnut}>
              <boxGeometry args={[0.5, 0.15, 1.36]} />
            </mesh>

            {/* Inward timber knee-brace corbel supporting the arch haunch */}
            <mesh
              position={[inwardSign * 0.38, 3.62, 0]}
              rotation={[0, 0, inwardSign * -0.68]}
              material={materials.entranceWalnut}
            >
              <boxGeometry args={[0.1, 0.68, 0.24]} />
            </mesh>
            <mesh
              position={[inwardSign * 0.23, 3.41, 0]}
              material={materials.entranceBronze}
            >
              <boxGeometry args={[0.07, 0.09, 0.28]} />
            </mesh>
          </group>
        );
      })}

      {/* 2. Layered Curved Timber Arch Canopy with Exposed Teak Ribs & Bronze Accents */}
      <group position={[0, archBaseY, 0]}>
        <mesh geometry={geometries.roofDeck} material={materials.entranceWalnut} />
        <mesh geometry={geometries.upperFascia} material={materials.entranceTeak} />

        {/* 3 exposed laminated teak ribs */}
        {[-0.48, 0, 0.48].map((zOff, i) => (
          <mesh
            key={`arch-rib-${i}`}
            position={[0, 0, zOff]}
            geometry={geometries.archRib}
            material={materials.entranceTeak}
          />
        ))}

        {/* Longitudinal purlins scaled cleanly within curved plan eaves */}
        {Array.from({ length: purlinCount }, (_, i) => {
          const t = (i + 0.5) / purlinCount;
          const px = (t - 0.5) * (archSpan * 1.72);
          const norm = px / archSpan;
          const curve = 1 - norm * norm;
          const py = curve * (archHeight - 0.01) - 0.02;
          const slope = (-2 * px * (archHeight - 0.01)) / (archSpan * archSpan);
          const purlinLen =
            (eaveHalfDepth + curve * (centerHalfDepth - eaveHalfDepth)) * 1.86;
          return (
            <mesh
              key={`purlin-${i}`}
              position={[px, py, 0]}
              rotation={[0, 0, Math.atan(slope)]}
              material={materials.entranceTeak}
            >
              <boxGeometry args={[0.065, 0.055, purlinLen]} />
            </mesh>
          );
        })}

        {/* Bronze tie-plates & subtle warm soffit accent at arch haunches */}
        {[-2.42, 2.42].map((hx, hIdx) => {
          const norm = hx / archSpan;
          const hy = (1 - norm * norm) * (archHeight - 0.01) - 0.07;
          return (
            <mesh
              key={`haunch-plate-${hIdx}`}
              position={[hx, hy, 0]}
              material={materials.entranceBronze}
            >
              <boxGeometry args={[0.14, 0.14, 1.08]} />
            </mesh>
          );
        })}
      </group>

      {/* 3. Curved Right Sandstone Wing Wall with Relief Panel & Sambodhi Signage */}
      <group position={[pierX + 0.28, 0, 0]} rotation={[0, -0.04, 0]}>
        {/* Stepped sandstone base plinth */}
        <mesh position={[wallWidth * 0.5, 0.11, 0]} material={materials.entranceSandstone}>
          <boxGeometry args={[wallWidth + 0.2, 0.22, 0.6]} />
        </mesh>
        <mesh
          position={[0, 0.22, 0]}
          geometry={geometries.rightWall}
          material={materials.entranceSandstoneDark}
        />
        <mesh
          position={[0, 0.22, 0]}
          geometry={geometries.rightCap}
          material={materials.entranceSandstone}
        />
        {/* Horizontal molded dado band & subtle bronze reveal */}
        <mesh position={[wallWidth * 0.5, 1.32, 0]} material={materials.entranceSandstone}>
          <boxGeometry args={[wallWidth + 0.06, 0.08, 0.47]} />
        </mesh>
        <mesh position={[wallWidth * 0.5, 1.37, 0]} material={materials.entranceBronze}>
          <boxGeometry args={[wallWidth + 0.04, 0.018, 0.48]} />
        </mesh>
        {/* Architectural relief panel frame on front & back */}
        <mesh position={[wallWidth * 0.5, 2.15, 0]} material={materials.entranceSandstone}>
          <boxGeometry args={[2.55, 1.15, 0.44]} />
        </mesh>

        {/* Integrated Sambodhi Retreat bronze-framed signage plaque (front-facing +Z) */}
        <group position={[wallWidth * 0.48, 2.15, 0.235]}>
          <mesh material={materials.entranceBronze}>
            <boxGeometry args={[1.76, 0.68, 0.035]} />
          </mesh>
          <mesh position={[0, 0, 0.02]} material={materials.entranceSignPlaque}>
            <planeGeometry args={[1.66, 0.6]} />
          </mesh>
        </group>
      </group>

      {/* 4. Curved Left Sandstone Wing Wall with Matching Architectural Relief */}
      <group position={[-pierX - 0.28, 0, 0]} rotation={[0, Math.PI + 0.04, 0]}>
        <mesh position={[wallWidth * 0.5, 0.11, 0]} material={materials.entranceSandstone}>
          <boxGeometry args={[wallWidth + 0.2, 0.22, 0.6]} />
        </mesh>
        <mesh
          position={[0, 0.22, 0]}
          geometry={geometries.leftWall}
          material={materials.entranceSandstoneDark}
        />
        <mesh
          position={[0, 0.22, 0]}
          geometry={geometries.leftCap}
          material={materials.entranceSandstone}
        />
        <mesh position={[wallWidth * 0.5, 1.32, 0]} material={materials.entranceSandstone}>
          <boxGeometry args={[wallWidth + 0.06, 0.08, 0.47]} />
        </mesh>
        <mesh position={[wallWidth * 0.5, 1.37, 0]} material={materials.entranceBronze}>
          <boxGeometry args={[wallWidth + 0.04, 0.018, 0.48]} />
        </mesh>
        <mesh position={[wallWidth * 0.5, 2.05, 0]} material={materials.entranceSandstone}>
          <boxGeometry args={[2.45, 1.02, 0.44]} />
        </mesh>
      </group>
    </group>
  );
}
