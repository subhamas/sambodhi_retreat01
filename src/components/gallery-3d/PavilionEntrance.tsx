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
  segs = 36
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  // 4 vertices per X slice: [topFront, topBack, botBack, botFront]
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const x = -outerR + t * outerR * 2;
    const norm = x / outerR;
    const curve = 1 - norm * norm;
    const yBot = curve * archHeight;
    const yTop = yBot + thickness;
    const hz = eaveHalfDepth + curve * (centerHalfDepth - eaveHalfDepth);

    positions.push(
      x, yTop, hz,   // 0: top front
      x, yTop, -hz,  // 1: top back
      x, yBot, -hz,  // 2: bottom back
      x, yBot, hz    // 3: bottom front
    );
  }

  for (let i = 0; i < segs; i += 1) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Top face (0, 1)
    indices.push(a + 0, b + 0, b + 1, a + 0, b + 1, a + 1);
    // Back face (1, 2)
    indices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
    // Bottom face (2, 3)
    indices.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3);
    // Front face (3, 0)
    indices.push(a + 3, b + 3, b + 0, a + 3, b + 0, a + 0);
  }

  // Left end-cap (i = 0) and right end-cap (i = segs)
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
 * Part 2: Grand Entrance Architecture only.
 * Single clean stone-and-timber gateway pier assembly on each side of the
 * Part 1 promenade, sleek curved canopy with bowed top-down plan silhouette
 * and exposed laminated teak ribs, and balanced sandstone side walls anchored
 * cleanly into the piers. (No landscaping, plants, signage, lighting, or frames.)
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
  const archSpan = 3.38;
  const archHeight = 1.38;
  const archBaseY = 3.86;
  const centerHalfDepth = 0.84;
  const eaveHalfDepth = 0.56;
  const purlinCount = isMobile ? 7 : 9;

  const geometries = useMemo(() => {
    const segs = 36;

    const roofDeck = createCurvedPlanCanopyGeometry(
      archSpan + 0.08,
      archHeight,
      0.065,
      centerHalfDepth,
      eaveHalfDepth,
      segs
    );

    // Exposed laminated teak rib (0.14m deep, 0.08m wide)
    const ribShape = new THREE.Shape();
    const ribSpan = archSpan - 0.04;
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
      depth: 0.08,
      bevelEnabled: false,
      curveSegments: 24,
    });
    archRib.translate(0, 0, -0.04);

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
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 18,
      });
      geo.translate(0, 0, -0.2);
      return geo;
    };

    const createCopingGeo = (width: number, height: number, crown: number) => {
      const shape = new THREE.Shape();
      for (let i = 0; i <= 18; i += 1) {
        const t = i / 18;
        const x = -0.04 + t * (width + 0.1);
        const norm = (x - width * 0.5) / (width * 0.5);
        const y = height + (1 - norm * norm) * crown;
        if (i === 0) shape.moveTo(x, y + 0.11);
        else shape.lineTo(x, y + 0.11);
      }
      for (let i = 18; i >= 0; i -= 1) {
        const t = i / 18;
        const x = -0.04 + t * (width + 0.1);
        const norm = (x - width * 0.5) / (width * 0.5);
        const y = height + (1 - norm * norm) * crown;
        shape.lineTo(x, y - 0.015);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.48,
        bevelEnabled: false,
        curveSegments: 18,
      });
      geo.translate(0, 0, -0.24);
      return geo;
    };

    const wallWidth = 3.45;
    const rightWall = createWingWallGeo(wallWidth, 3.2, 0.22);
    const rightCap = createCopingGeo(wallWidth, 3.2, 0.22);
    const leftWall = createWingWallGeo(wallWidth, 2.95, 0.14);
    const leftCap = createCopingGeo(wallWidth, 2.95, 0.14);

    return { roofDeck, archRib, rightWall, rightCap, leftWall, leftCap, wallWidth };
  }, [archSpan, archHeight, centerHalfDepth, eaveHalfDepth]);

  useEffect(() => {
    return () => {
      geometries.roofDeck.dispose();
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
      {/* 1. Single Intentional Stone-and-Timber Pier Assembly on Each Side */}
      {[-pierX, pierX].map((x, sideIdx) => (
        <group key={`gate-pier-${sideIdx}`} position={[x, 0, 0]}>
          {/* Stepped sandstone footing flush on ground (inner edge at ±2.53m, clear of 5.1m path) */}
          <mesh position={[0, 0.07, 0]} material={materials.sandstoneWall}>
            <boxGeometry args={[0.9, 0.14, 1.12]} />
          </mesh>
          {/* Sandstone pier base */}
          <mesh position={[0, 0.78, 0]} material={materials.sandstoneDark}>
            <boxGeometry args={[0.76, 1.28, 0.94]} />
          </mesh>
          {/* Sandstone capital collar */}
          <mesh position={[0, 1.47, 0]} material={materials.sandstoneWall}>
            <boxGeometry args={[0.86, 0.1, 1.04]} />
          </mesh>
          {/* Single clean teak structural column */}
          <mesh position={[0, 2.67, 0]} material={materials.teakWood}>
            <boxGeometry args={[0.42, 2.3, 0.62]} />
          </mesh>
          {/* Clean longitudinal teak saddle beam receiving the arch */}
          <mesh position={[0, 3.9, 0]} material={materials.darkWalnut}>
            <boxGeometry args={[0.48, 0.16, 1.32]} />
          </mesh>
        </group>
      ))}

      {/* 2. Sleek Curved Timber Arch Canopy with Tapered Curved Plan Footprint */}
      <group position={[0, archBaseY, 0]}>
        <mesh geometry={geometries.roofDeck} material={materials.darkWalnut} />

        {/* 3 crisp exposed laminated teak ribs */}
        {[-0.48, 0, 0.48].map((zOff, i) => (
          <mesh
            key={`arch-rib-${i}`}
            position={[0, 0, zOff]}
            geometry={geometries.archRib}
            material={materials.teakWood}
          />
        ))}

        {/* Longitudinal purlins scaled to stay cleanly within the curved plan eaves */}
        {Array.from({ length: purlinCount }, (_, i) => {
          const t = (i + 0.5) / purlinCount;
          const px = (t - 0.5) * (archSpan * 1.72);
          const norm = px / archSpan;
          const curve = 1 - norm * norm;
          const py = curve * (archHeight - 0.01) - 0.025;
          const slope = (-2 * px * (archHeight - 0.01)) / (archSpan * archSpan);
          const purlinLen =
            (eaveHalfDepth + curve * (centerHalfDepth - eaveHalfDepth)) * 1.88;
          return (
            <mesh
              key={`purlin-${i}`}
              position={[px, py, 0]}
              rotation={[0, 0, Math.atan(slope)]}
              material={materials.teakWood}
            >
              <boxGeometry args={[0.065, 0.05, purlinLen]} />
            </mesh>
          );
        })}
      </group>

      {/* 3. Balanced Right Sandstone Wall keyed cleanly into Right Pier */}
      <group position={[pierX + 0.28, 0, 0]} rotation={[0, -0.04, 0]}>
        <mesh position={[wallWidth * 0.5, 0.08, 0]} material={materials.sandstoneWall}>
          <boxGeometry args={[wallWidth + 0.16, 0.16, 0.56]} />
        </mesh>
        <mesh
          position={[0, 0.16, 0]}
          geometry={geometries.rightWall}
          material={materials.sandstoneDark}
        />
        <mesh
          position={[0, 0.16, 0]}
          geometry={geometries.rightCap}
          material={materials.sandstoneWall}
        />
      </group>

      {/* 4. Balanced Left Sandstone Wall keyed cleanly into Left Pier */}
      <group
        position={[-pierX - 0.28, 0, 0]}
        rotation={[0, Math.PI + 0.04, 0]}
      >
        <mesh position={[wallWidth * 0.5, 0.08, 0]} material={materials.sandstoneWall}>
          <boxGeometry args={[wallWidth + 0.16, 0.16, 0.56]} />
        </mesh>
        <mesh
          position={[0, 0.16, 0]}
          geometry={geometries.leftWall}
          material={materials.sandstoneDark}
        />
        <mesh
          position={[0, 0.16, 0]}
          geometry={geometries.leftCap}
          material={materials.sandstoneWall}
        />
      </group>
    </group>
  );
}
