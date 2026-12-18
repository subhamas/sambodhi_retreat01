'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { PavilionMaterialSet } from './materials';

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Full-bodied arched palm frond blade with central V-fold and UV mapping
 * for the pinnate palm frond alpha-cutout texture (solid, lush, zero wireframe).
 */
function createLushPalmFrondGeometry(): THREE.BufferGeometry {
  const segs = 12;
  const length = 2.45;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.68) * 0.46 - t * t * 0.92;
    const halfW = 0.44 * (0.35 + Math.sin(Math.pow(t, 0.58) * Math.PI) * 0.65);
    positions.push(
      -halfW, y - 0.08, z,
      0, y + 0.02, z,
      halfW, y - 0.08, z
    );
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

function createBroadLeafGeometry(): THREE.BufferGeometry {
  const segs = 8;
  const length = 1.48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.65) * 0.38 - t * t * 0.26;
    const halfW = Math.sin(Math.pow(t, 0.58) * Math.PI) * 0.26;
    positions.push(-halfW, y + 0.025, z, 0, y - 0.015, z, halfW, y + 0.025, z);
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

function createGrassBladeGeometry(): THREE.BufferGeometry {
  const segs = 5;
  const length = 0.86;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = t * 0.62 - t * t * 0.52;
    const halfW = (1 - t) * 0.044;
    positions.push(-halfW, y, z, halfW, y, z);
    uvs.push(0, t, 1, t);
  }

  for (let i = 0; i < segs; i += 1) {
    const a = i * 2;
    const b = (i + 1) * 2;
    indices.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCanopySprayGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const angles = [0, Math.PI * 0.34, Math.PI * 0.68];
  let vOff = 0;

  for (const ang of angles) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const w = 1.28;
    const h = 0.96;
    const pts: Array<[number, number, number, number, number]> = [
      [-w * c, -h * 0.4, -w * s, 0, 0],
      [w * c, -h * 0.4, w * s, 1, 0],
      [w * 0.85 * c, h * 0.78, w * 0.85 * s, 1, 1],
      [-w * 0.85 * c, h * 0.78, -w * 0.85 * s, 0, 1],
    ];
    for (const [x, y, z, u, v] of pts) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    indices.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
    vOff += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedTrunkGeometry(
  height: number,
  leanX: number,
  leanZ: number,
  radiusBottom: number,
  radiusTop: number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.28, height * 0.35, leanZ * 0.28),
    new THREE.Vector3(leanX * 0.68, height * 0.72, leanZ * 0.68),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const geo = new THREE.TubeGeometry(curve, 12, radiusBottom, 8, false);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, y / height));
      const taper = 1 - t * (1 - radiusTop / radiusBottom);
      const pt = curve.getPoint(t);
      pos.setX(i, pt.x + (pos.getX(i) - pt.x) * taper);
      pos.setZ(i, pt.z + (pos.getZ(i) - pt.z) * taper);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

function createOrganicRockGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        Math.sin(x * 3.2 + seed) * 0.14 +
        Math.cos(y * 2.8 + seed * 1.7) * 0.11 +
        Math.sin(z * 3.5 + seed * 2.3) * 0.13;
      pos.setXYZ(i, x * (1 + n), y * (0.7 + n * 0.45), z * (1 + n));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

/**
 * Part 3B: Photorealistic tropical landscaping with lush alpha-feathered
 * palm crowns, instanced organic tree canopies & shrubs, layered planting
 * beds along entrance walls and courtyard pockets, and natural rockery.
 */
export function PavilionVegetation({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const canopyMeshRef = useRef<THREE.InstancedMesh>(null);
  const grassMeshRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(() => {
    const frond = createLushPalmFrondGeometry();
    const broadLeaf = createBroadLeafGeometry();
    const grassBlade = createGrassBladeGeometry();
    const canopySpray = createCanopySprayGeometry();
    const palmTrunkA = createCurvedTrunkGeometry(5.8, 0.58, 0.25, 0.22, 0.1);
    const palmTrunkB = createCurvedTrunkGeometry(4.9, -0.46, 0.2, 0.19, 0.09);
    const treeTrunk = createCurvedTrunkGeometry(5.5, 0.95, -0.35, 0.34, 0.13);
    const branchLimb = createCurvedTrunkGeometry(2.6, 1.35, 0.25, 0.14, 0.06);
    const rockA = createOrganicRockGeometry(1.4);
    const rockB = createOrganicRockGeometry(4.1);
    return {
      frond,
      broadLeaf,
      grassBlade,
      canopySpray,
      palmTrunkA,
      palmTrunkB,
      treeTrunk,
      branchLimb,
      rockA,
      rockB,
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.frond.dispose();
      geometries.broadLeaf.dispose();
      geometries.grassBlade.dispose();
      geometries.canopySpray.dispose();
      geometries.palmTrunkA.dispose();
      geometries.palmTrunkB.dispose();
      geometries.treeTrunk.dispose();
      geometries.branchLimb.dispose();
      geometries.rockA.dispose();
      geometries.rockB.dispose();
    };
  }, [geometries]);

  const palms: Array<{
    pos: [number, number, number];
    scale: number;
    rotY: number;
    alt?: boolean;
    tip: [number, number, number];
  }> = [
    { pos: [6.4, 0, 11.1], scale: 1.08, rotY: 0.35, tip: [0.58, 5.75, 0.25] },
    { pos: [-7.1, 0, 10.6], scale: 0.94, rotY: 2.35, alt: true, tip: [-0.46, 4.85, 0.2] },
    { pos: [13.2, 0, 4.2], scale: 1.18, rotY: 1.15, tip: [0.58, 5.75, 0.25] },
    { pos: [-13.8, 0, 2.9], scale: 1.06, rotY: 3.9, alt: true, tip: [-0.46, 4.85, 0.2] },
    { pos: [8.8, 0, -14.8], scale: 1.24, rotY: 0.75, tip: [0.58, 5.75, 0.25] },
    { pos: [-10.9, 0, -13.2], scale: 1.12, rotY: 4.5, alt: true, tip: [-0.46, 4.85, 0.2] },
  ];

  const horizonTrees = useMemo(() => {
    const list: Array<{ pos: [number, number, number]; scale: number; rotY: number }> = [];
    const count = isMobile ? 16 : 26;
    for (let i = 0; i < count; i += 1) {
      const jitter = (seeded(i * 11 + 3) - 0.5) * 0.08;
      const angle = -Math.PI * 0.14 + (i / (count - 1)) * Math.PI * 1.28 + jitter;
      const radius = 23 + seeded(i * 17 + 7) * 15;
      list.push({
        pos: [Math.cos(angle) * radius, 0, -Math.sin(angle) * radius],
        scale: 0.85 + seeded(i * 23 + 5) * 0.6,
        rotY: seeded(i * 31) * Math.PI * 2,
      });
    }
    return list;
  }, [isMobile]);

  // Planting bed positions (soil mulch beds + layered shrubs/ferns/broadleaf)
  // Carefully placed outside the r=5.4m central plaza and 5.1m promenade
  const courtyardBeds: Array<{ pos: [number, number, number]; r: number }> = [
    { pos: [-6.6, 0.01, 3.6], r: 1.35 },
    { pos: [-5.6, 0.01, -4.6], r: 1.25 },
    { pos: [5.6, 0.01, -4.6], r: 1.25 },
    { pos: [6.6, 0.01, 3.6], r: 1.35 },
    { pos: [-4.9, 0.01, 15.3], r: 1.75 },
    { pos: [4.9, 0.01, 15.3], r: 1.75 },
  ];

  const canopyInstances = useMemo(() => {
    const items: Array<{
      pos: [number, number, number];
      scale: number;
      rot: [number, number, number];
      tint: string;
    }> = [];
    const tints = ['#7d9666', '#91a874', '#6d8759', '#9eb27e'];

    // Foreground left framing tree canopy sprays
    const fgSprays = isMobile ? 18 : 26;
    for (let i = 0; i < fgSprays; i += 1) {
      const ang = seeded(i * 7 + 1) * Math.PI * 2;
      const rad = 0.35 + seeded(i * 13 + 2) * 2.2;
      items.push({
        pos: [
          -7.0 + Math.cos(ang) * rad,
          4.9 + seeded(i * 19 + 4) * 2.0,
          16.1 + Math.sin(ang) * rad,
        ],
        scale: 0.95 + seeded(i * 29) * 0.6,
        rot: [
          (seeded(i * 3) - 0.5) * 0.4,
          seeded(i * 5) * Math.PI * 2,
          (seeded(i * 9) - 0.5) * 0.4,
        ],
        tint: tints[i % tints.length]!,
      });
    }

    // Horizon tree crowns (wrapped densely around trunk tops so no bare trunks show)
    const spraysPerTree = isMobile ? 7 : 10;
    horizonTrees.forEach((tree, tIdx) => {
      for (let s = 0; s < spraysPerTree; s += 1) {
        const seed = tIdx * 37 + s * 13;
        const ang = seeded(seed + 1) * Math.PI * 2;
        const rad = seeded(seed + 2) * 1.45 * tree.scale;
        items.push({
          pos: [
            tree.pos[0] + Math.cos(ang) * rad,
            (3.4 + seeded(seed + 3) * 2.1) * tree.scale,
            tree.pos[2] + Math.sin(ang) * rad,
          ],
          scale: (1.15 + seeded(seed + 4) * 0.65) * tree.scale,
          rot: [
            (seeded(seed + 5) - 0.5) * 0.45,
            seeded(seed + 6) * Math.PI * 2,
            (seeded(seed + 7) - 0.5) * 0.45,
          ],
          tint: tints[(tIdx + s) % tints.length]!,
        });
      }
    });

    // Low lush tropical shrubs in entrance & courtyard planting beds
    const shrubSites: Array<[number, number, number]> = [
      [-4.9, 0.42, 15.2],
      [-5.9, 0.38, 15.5],
      [4.9, 0.42, 15.2],
      [5.9, 0.38, 15.5],
      [10.2, 0.44, 12.6],
      [10.6, 0.4, 15.1],
      [-6.5, 0.4, 3.6],
      [-7.1, 0.36, 4.4],
      [-5.6, 0.38, -4.6],
      [5.6, 0.38, -4.6],
      [6.5, 0.4, 3.6],
      [7.1, 0.36, 4.4],
    ];
    shrubSites.forEach(([sx, sy, sz], idx) => {
      const subCount = isMobile ? 2 : 3;
      for (let k = 0; k < subCount; k += 1) {
        const seed = idx * 19 + k * 7;
        items.push({
          pos: [
            sx + (seeded(seed) - 0.5) * 0.7,
            sy + seeded(seed + 1) * 0.14,
            sz + (seeded(seed + 2) - 0.5) * 0.7,
          ],
          scale: 0.42 + seeded(seed + 3) * 0.24,
          rot: [0.1, seeded(seed + 4) * Math.PI * 2, 0.1],
          tint: tints[(idx + k) % tints.length]!,
        });
      }
    });

    return items;
  }, [horizonTrees, isMobile]);

  const grassInstances = useMemo(() => {
    const tufts: Array<{ pos: [number, number, number]; scale: number }> = [
      { pos: [-3.75, 0, 15.85], scale: 1.0 },
      { pos: [-5.55, 0, 15.7], scale: 1.15 },
      { pos: [3.75, 0, 15.85], scale: 1.02 },
      { pos: [5.55, 0, 15.65], scale: 0.94 },
      { pos: [7.1, 0, 15.7], scale: 0.95 },
      { pos: [10.6, 0, 14.8], scale: 1.05 },
      { pos: [-6.1, 0, 3.2], scale: 0.95 },
      { pos: [6.1, 0, 3.2], scale: 0.95 },
      { pos: [-5.3, 0, -4.3], scale: 0.9 },
      { pos: [5.3, 0, -4.3], scale: 0.9 },
    ];
    const bladesPerTuft = isMobile ? 10 : 15;
    const items: Array<{
      pos: [number, number, number];
      scale: number;
      rot: [number, number, number];
      tint: string;
    }> = [];
    const tints = ['#647e49', '#758b52', '#4f6b3f', '#829457'];

    tufts.forEach((tuft, tIdx) => {
      for (let b = 0; b < bladesPerTuft; b += 1) {
        const seed = tIdx * 41 + b * 17;
        const ang = (b / bladesPerTuft) * Math.PI * 2 + seeded(seed) * 0.4;
        const rOff = seeded(seed + 1) * 0.25 * tuft.scale;
        items.push({
          pos: [
            tuft.pos[0] + Math.sin(ang) * rOff,
            0,
            tuft.pos[2] + Math.cos(ang) * rOff,
          ],
          scale: (0.75 + seeded(seed + 2) * 0.5) * tuft.scale,
          rot: [0.16 - seeded(seed + 3) * 0.28, ang, 0],
          tint: tints[(tIdx + b) % tints.length]!,
        });
      }
    });
    return items;
  }, [isMobile]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (canopyMeshRef.current) {
      canopyInstances.forEach((inst, i) => {
        dummy.position.set(...inst.pos);
        dummy.rotation.set(...inst.rot);
        dummy.scale.setScalar(inst.scale);
        dummy.updateMatrix();
        canopyMeshRef.current!.setMatrixAt(i, dummy.matrix);
        canopyMeshRef.current!.setColorAt(i, color.set(inst.tint));
      });
      canopyMeshRef.current.instanceMatrix.needsUpdate = true;
      if (canopyMeshRef.current.instanceColor) {
        canopyMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (grassMeshRef.current) {
      grassInstances.forEach((inst, i) => {
        dummy.position.set(...inst.pos);
        dummy.rotation.set(...inst.rot);
        dummy.scale.setScalar(inst.scale);
        dummy.updateMatrix();
        grassMeshRef.current!.setMatrixAt(i, dummy.matrix);
        grassMeshRef.current!.setColorAt(i, color.set(inst.tint));
      });
      grassMeshRef.current.instanceMatrix.needsUpdate = true;
      if (grassMeshRef.current.instanceColor) {
        grassMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [canopyInstances, grassInstances]);

  const broadLeafClusters: Array<{ pos: [number, number, number]; scale: number }> = [
    { pos: [-4.68, 0, 15.1], scale: 1.08 },
    { pos: [-6.18, 0, 14.9], scale: 0.88 },
    { pos: [4.68, 0, 15.1], scale: 1.05 },
    { pos: [10.45, 0, 12.2], scale: 0.96 },
    { pos: [10.85, 0, 15.35], scale: 0.85 },
    { pos: [-6.7, 0, 3.8], scale: 0.92 },
    { pos: [6.7, 0, 3.8], scale: 0.92 },
    { pos: [-5.7, 0, -4.8], scale: 0.86 },
    { pos: [5.7, 0, -4.8], scale: 0.86 },
  ];

  const foregroundRocks: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    alt?: boolean;
  }> = [
    { pos: [-4.55, 0.2, 16.0], scale: [0.68, 0.42, 0.56], rotY: 0.5 },
    { pos: [4.65, 0.19, 15.95], scale: [0.65, 0.4, 0.52], rotY: 1.8, alt: true },
    { pos: [-6.35, 0.17, 15.35], scale: [0.52, 0.35, 0.46], rotY: 2.4 },
    { pos: [-6.3, 0.16, 3.1], scale: [0.46, 0.32, 0.42], rotY: 1.1, alt: true },
    { pos: [6.3, 0.16, 3.1], scale: [0.46, 0.32, 0.42], rotY: 2.9 },
  ];

  const terrainBerms: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
  }> = [
    { pos: [-22, -0.02, 4], scale: [12, 0.9, 10] },
    { pos: [23, -0.02, 2], scale: [13, 1.0, 11] },
    { pos: [-16, -0.02, -22], scale: [14, 1.15, 11] },
    { pos: [16, -0.02, -22], scale: [14, 1.15, 11] },
    { pos: [0, -0.02, -28], scale: [16, 1.25, 12] },
  ];

  const outerFronds = isMobile ? 7 : 10;
  const innerFronds = isMobile ? 4 : 5;
  const broadLeafCount = isMobile ? 8 : 11;

  return (
    <group>
      {/* 1. Gentle Rolling Terrain Berms */}
      {terrainBerms.map((berm, idx) => (
        <mesh
          key={`berm-${idx}`}
          position={berm.pos}
          scale={berm.scale}
          material={materials.gardenLawn}
        >
          <sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        </mesh>
      ))}

      {/* 2. Organic Soil/Mulch Planting Beds */}
      {courtyardBeds.map((bed, idx) => (
        <mesh
          key={`planting-bed-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={bed.pos}
          material={materials.gardenGround}
        >
          <circleGeometry args={[bed.r, 20]} />
        </mesh>
      ))}

      {/* 3. Framing Foreground Tree Trunk & Branching Limbs (-X approach) */}
      <group position={[-7.8, 0, 16.4]} rotation={[0, 0.35, 0]}>
        <mesh geometry={geometries.treeTrunk} material={materials.barkBrown} />
        <mesh
          position={[0.6, 4.1, -0.2]}
          rotation={[0.2, 0.5, -0.35]}
          geometry={geometries.branchLimb}
          material={materials.barkBrown}
        />
        <mesh
          position={[0.5, 4.3, -0.25]}
          rotation={[-0.25, -0.8, 0.3]}
          geometry={geometries.branchLimb}
          material={materials.barkBrown}
        />
      </group>

      {/* 4. Lush 2-Tier Tropical Palm Crowns */}
      {palms.map((palm, pIdx) => (
        <group
          key={`palm-${pIdx}`}
          position={palm.pos}
          scale={palm.scale}
          rotation={[0, palm.rotY, 0]}
        >
          <mesh
            geometry={palm.alt ? geometries.palmTrunkB : geometries.palmTrunkA}
            material={materials.barkBrown}
          />
          <group position={palm.tip}>
            {Array.from({ length: outerFronds }, (_, fIdx) => {
              const ang = (fIdx / outerFronds) * Math.PI * 2 + pIdx * 0.3;
              return (
                <mesh
                  key={`frond-outer-${fIdx}`}
                  rotation={[0.14 + (fIdx % 2) * 0.1, ang, 0]}
                  geometry={geometries.frond}
                  material={materials.palmFrond}
                />
              );
            })}
            {Array.from({ length: innerFronds }, (_, fIdx) => {
              const ang = (fIdx / innerFronds) * Math.PI * 2 + pIdx * 0.6 + 0.35;
              return (
                <mesh
                  key={`frond-inner-${fIdx}`}
                  position={[0, 0.08, 0]}
                  scale={[0.82, 0.85, 0.82]}
                  rotation={[-0.36, ang, 0]}
                  geometry={geometries.frond}
                  material={materials.palmFrond}
                />
              );
            })}
          </group>
        </group>
      ))}

      {/* 5. Broad-Leaf Tropical Plants */}
      {broadLeafClusters.map((plant, idx) => (
        <group key={`broadleaf-${idx}`} position={plant.pos} scale={plant.scale}>
          {Array.from({ length: broadLeafCount }, (_, lIdx) => {
            const ang = (lIdx / broadLeafCount) * Math.PI * 2 + idx * 0.45;
            const tilt = 0.22 + (lIdx % 3) * 0.19;
            return (
              <mesh
                key={`leaf-${lIdx}`}
                position={[0, 0.14, 0]}
                rotation={[-tilt, ang, 0]}
                geometry={geometries.broadLeaf}
                material={
                  lIdx % 2 === 0 ? materials.foliageMid : materials.foliageDeep
                }
              />
            );
          })}
        </group>
      ))}

      {/* 6. Natural River Boulders */}
      {foregroundRocks.map((rk, idx) => (
        <mesh
          key={`fg-rock-${idx}`}
          position={rk.pos}
          scale={rk.scale}
          rotation={[0, rk.rotY, 0]}
          geometry={rk.alt ? geometries.rockB : geometries.rockA}
          material={materials.mossRock}
        />
      ))}

      {/* 7. Horizon Tree Trunks (covered cleanly by dense instanced canopies) */}
      {horizonTrees.map((tree, idx) => (
        <mesh
          key={`ht-trunk-${idx}`}
          position={[tree.pos[0], 1.85 * tree.scale, tree.pos[2]]}
          rotation={[0, tree.rotY, 0]}
          scale={tree.scale}
          material={materials.barkBrown}
        >
          <cylinderGeometry args={[0.16, 0.32, 3.7, 6]} />
        </mesh>
      ))}

      {/* 8. Instanced Alpha-Cutout Tree Canopies & Shrubs (1 draw call) */}
      <instancedMesh
        ref={canopyMeshRef}
        args={[
          geometries.canopySpray,
          materials.canopyFoliage,
          canopyInstances.length,
        ]}
      />

      {/* 9. Instanced Ornamental Grasses & Ferns (1 draw call) */}
      <instancedMesh
        ref={grassMeshRef}
        args={[geometries.grassBlade, materials.foliageLight, grassInstances.length]}
      />
    </group>
  );
}
