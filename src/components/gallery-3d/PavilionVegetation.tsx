'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { PavilionMaterialSet } from './materials';

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Full-bodied 5-column arched palm frond blade with realistic V-fold droop
 * and UV mapping for the pinnate palm frond alpha-cutout texture.
 */
function createLushPalmFrondGeometry(): THREE.BufferGeometry {
  const segs = 16;
  const length = 2.65;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.65) * 0.52 - t * t * 1.05;
    const halfW = 0.48 * (0.28 + Math.sin(Math.pow(t, 0.56) * Math.PI) * 0.72);
    const midDrop = -0.05 * (0.3 + t * 0.7);
    const edgeDrop = -0.14 * (0.3 + t * 0.7);
    positions.push(
      -halfW, y + edgeDrop, z,
      -halfW * 0.48, y + midDrop, z,
      0, y + 0.025, z,
      halfW * 0.48, y + midDrop, z,
      halfW, y + edgeDrop, z
    );
    uvs.push(0, t, 0.26, t, 0.5, t, 0.74, t, 1, t);
  }

  for (let i = 0; i < segs; i += 1) {
    const a = i * 5;
    const b = (i + 1) * 5;
    for (let c = 0; c < 4; c += 1) {
      indices.push(a + c, a + c + 1, b + c, a + c + 1, b + c + 1, b + c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createFernFrondGeometry(): THREE.BufferGeometry {
  const segs = 10;
  const length = 1.05;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.62) * 0.28 - t * t * 0.34;
    const halfW = 0.22 * (0.2 + Math.sin(Math.pow(t, 0.5) * Math.PI) * 0.8);
    positions.push(-halfW, y - 0.03, z, 0, y + 0.01, z, halfW, y - 0.03, z);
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

function createPalmTrunkGeometry(
  height: number,
  leanX: number,
  leanZ: number,
  radiusBottom: number,
  radiusTop: number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.22, height * 0.34, leanZ * 0.22),
    new THREE.Vector3(leanX * 0.64, height * 0.7, leanZ * 0.64),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, radiusBottom, 10, false);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, y / height));
      // Natural palm trunk taper + subtle horizontal leaf-scar rings
      const ring = 1 + Math.sin(t * 95) * 0.055;
      const baseFlare = t < 0.12 ? 1 + (0.12 - t) * 1.4 : 1;
      const taper = (1 - t * (1 - radiusTop / radiusBottom)) * ring * baseFlare;
      const pt = curve.getPoint(t);
      pos.setX(i, pt.x + (pos.getX(i) - pt.x) * taper);
      pos.setZ(i, pt.z + (pos.getZ(i) - pt.z) * taper);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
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
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const pos = geo.attributes.position;
  if (pos) {
    const colors = new Float32Array(pos.count * 3);
    const stone = new THREE.Color('#a8a18e');
    const moss = new THREE.Color('#5b7c3e');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ridge =
        Math.sin(x * 3.1 + seed) * 0.12 +
        Math.cos(y * 2.6 + seed * 1.7) * 0.09 +
        Math.sin(z * 3.4 + seed * 2.3) * 0.11 +
        Math.sin((x + z) * 5.8 + seed * 3.1) * 0.045;
      const flatBottom = y < -0.25 ? -0.25 + (y + 0.25) * 0.35 : y;
      pos.setXYZ(
        i,
        x * (1 + ridge),
        flatBottom * (0.68 + ridge * 0.38),
        z * (1 + ridge)
      );
      const mossPatch =
        Math.max(0, y - 0.18) * 1.35 +
        Math.sin(x * 4.7 + z * 3.9 + seed * 2.1) * 0.22;
      const mix = Math.max(0, Math.min(0.85, mossPatch));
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

/**
 * Part 3: Photorealistic tropical landscaping with 3-tier alpha-feathered
 * palm crowns, multi-stemmed Areca palms, ferns, burgundy cordyline accents,
 * instanced tree canopies & mondo grasses, layered planting beds, and mossy boulders.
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
    const fernFrond = createFernFrondGeometry();
    const broadLeaf = createBroadLeafGeometry();
    const grassBlade = createGrassBladeGeometry();
    const canopySpray = createCanopySprayGeometry();
    const palmTrunkA = createPalmTrunkGeometry(5.8, 0.62, 0.26, 0.21, 0.095);
    const palmTrunkB = createPalmTrunkGeometry(4.9, -0.5, 0.22, 0.18, 0.085);
    const arecaTrunk = createPalmTrunkGeometry(2.7, 0.24, 0.12, 0.085, 0.045);
    const treeTrunk = createCurvedTrunkGeometry(5.5, 0.95, -0.35, 0.34, 0.13);
    const branchLimb = createCurvedTrunkGeometry(2.6, 1.35, 0.25, 0.14, 0.06);
    const rockA = createOrganicRockGeometry(1.4);
    const rockB = createOrganicRockGeometry(4.1);
    return {
      frond,
      fernFrond,
      broadLeaf,
      grassBlade,
      canopySpray,
      palmTrunkA,
      palmTrunkB,
      arecaTrunk,
      treeTrunk,
      branchLimb,
      rockA,
      rockB,
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.frond.dispose();
      geometries.fernFrond.dispose();
      geometries.broadLeaf.dispose();
      geometries.grassBlade.dispose();
      geometries.canopySpray.dispose();
      geometries.palmTrunkA.dispose();
      geometries.palmTrunkB.dispose();
      geometries.arecaTrunk.dispose();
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
    { pos: [6.4, 0, 11.1], scale: 1.08, rotY: 0.35, tip: [0.62, 5.78, 0.26] },
    { pos: [-7.1, 0, 10.6], scale: 0.94, rotY: 2.35, alt: true, tip: [-0.5, 4.88, 0.22] },
    { pos: [13.2, 0, 4.2], scale: 1.18, rotY: 1.15, tip: [0.62, 5.78, 0.26] },
    { pos: [-13.8, 0, 2.9], scale: 1.06, rotY: 3.9, alt: true, tip: [-0.5, 4.88, 0.22] },
    { pos: [8.8, 0, -14.8], scale: 1.24, rotY: 0.75, tip: [0.62, 5.78, 0.26] },
    { pos: [-10.9, 0, -13.2], scale: 1.12, rotY: 4.5, alt: true, tip: [-0.5, 4.88, 0.22] },
  ];

  const arecaClusters: Array<{ pos: [number, number, number]; scale: number; rotY: number }> = [
    { pos: [-5.85, 0, 15.1], scale: 0.95, rotY: 0.4 },
    { pos: [11.6, 0, 12.1], scale: 1.05, rotY: 2.1 },
    { pos: [12.0, 0, 14.3], scale: 0.9, rotY: 1.2 },
    { pos: [-10.2, 0, 12.1], scale: 0.98, rotY: 3.1 },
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
        scale: 0.85 + seeded(i * 23 + 5) * 0.65,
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
    { pos: [-4.95, 0.01, 15.35], r: 1.52 },
    { pos: [4.95, 0.01, 15.35], r: 1.48 },
  ];

  const canopyInstances = useMemo(() => {
    const items: Array<{
      pos: [number, number, number];
      scale: number;
      rot: [number, number, number];
      tint: string;
    }> = [];
    const tints = ['#8aa86e', '#9eb878', '#78965d', '#a8be82'];

    // Foreground left framing tree canopy sprays
    const fgSprays = isMobile ? 18 : 26;
    for (let i = 0; i < fgSprays; i += 1) {
      const ang = seeded(i * 7 + 1) * Math.PI * 2;
      const rad = 0.35 + seeded(i * 13 + 2) * 2.2;
      items.push({
        pos: [
          -8.55 + Math.cos(ang) * rad,
          5.05 + seeded(i * 19 + 4) * 2.0,
          16.3 + Math.sin(ang) * rad,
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
      { pos: [-3.75, 0, 15.85], scale: 1.05 },
      { pos: [-4.4, 0, 15.4], scale: 1.1 },
      { pos: [-5.55, 0, 15.7], scale: 1.18 },
      { pos: [-6.4, 0, 14.9], scale: 1.0 },
      { pos: [3.75, 0, 15.85], scale: 1.05 },
      { pos: [4.45, 0, 15.45], scale: 1.08 },
      { pos: [5.55, 0, 15.65], scale: 1.0 },
      { pos: [6.4, 0, 16.3], scale: 0.96 },
      { pos: [7.2, 0, 16.5], scale: 1.02 },
      { pos: [9.8, 0, 16.2], scale: 1.05 },
      { pos: [10.6, 0, 14.8], scale: 1.08 },
      { pos: [10.4, 0, 12.8], scale: 1.04 },
      { pos: [7.4, 0, 12.4], scale: 0.95 },
      { pos: [-6.1, 0, 3.2], scale: 0.98 },
      { pos: [6.1, 0, 3.2], scale: 0.98 },
      { pos: [-5.3, 0, -4.3], scale: 0.94 },
      { pos: [5.3, 0, -4.3], scale: 0.94 },
    ];
    const bladesPerTuft = isMobile ? 12 : 18;
    const items: Array<{
      pos: [number, number, number];
      scale: number;
      rot: [number, number, number];
      tint: string;
    }> = [];
    const tints = ['#6f8c4e', '#829c59', '#5a7844', '#8ea35f'];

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
    { pos: [-4.65, 0, 15.25], scale: 1.04 },
    { pos: [-6.05, 0, 15.05], scale: 0.9 },
    { pos: [4.7, 0, 15.25], scale: 1.02 },
    { pos: [5.95, 0, 15.1], scale: 0.86 },
    { pos: [10.45, 0, 12.2], scale: 0.96 },
    { pos: [10.85, 0, 15.35], scale: 0.85 },
    { pos: [-6.7, 0, 3.8], scale: 0.92 },
    { pos: [6.7, 0, 3.8], scale: 0.92 },
    { pos: [-5.7, 0, -4.8], scale: 0.86 },
    { pos: [5.7, 0, -4.8], scale: 0.86 },
  ];

  const fernClusters: Array<{ pos: [number, number, number]; scale: number }> = [
    { pos: [-4.2, 0, 15.55], scale: 0.95 },
    { pos: [-5.4, 0, 15.1], scale: 1.05 },
    { pos: [4.2, 0, 15.55], scale: 0.95 },
    { pos: [5.8, 0, 15.15], scale: 0.92 },
    { pos: [6.75, 0, 15.85], scale: 0.88 },
    { pos: [10.2, 0, 13.4], scale: 1.02 },
    { pos: [9.6, 0, 11.7], scale: 0.94 },
    { pos: [-6.4, 0, 3.4], scale: 0.95 },
    { pos: [6.4, 0, 3.4], scale: 0.95 },
  ];

  const cordylineClusters: Array<{ pos: [number, number, number]; scale: number }> = [
    { pos: [-5.15, 0, 15.65], scale: 0.86 },
    { pos: [5.15, 0, 15.65], scale: 0.86 },
    { pos: [7.45, 0, 12.15], scale: 0.95 },
    { pos: [10.55, 0, 12.45], scale: 0.92 },
    { pos: [-6.95, 0, 4.1], scale: 0.82 },
    { pos: [6.95, 0, 4.1], scale: 0.82 },
  ];

  const foregroundRocks: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    alt?: boolean;
  }> = [
    { pos: [-4.45, 0.085, 15.95], scale: [0.58, 0.36, 0.48], rotY: 0.5 },
    { pos: [4.55, 0.08, 15.9], scale: [0.56, 0.34, 0.46], rotY: 1.8, alt: true },
    { pos: [-6.15, 0.075, 15.4], scale: [0.48, 0.3, 0.42], rotY: 2.4 },
    { pos: [6.05, 0.07, 15.45], scale: [0.44, 0.28, 0.38], rotY: 1.2 },
    { pos: [-6.3, 0.075, 3.1], scale: [0.46, 0.32, 0.42], rotY: 1.1, alt: true },
    { pos: [6.3, 0.075, 3.1], scale: [0.46, 0.32, 0.42], rotY: 2.9 },
  ];

  const terrainBerms: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
  }> = [
    { pos: [-26.5, -0.02, 4], scale: [11.5, 0.85, 10] },
    { pos: [27.5, -0.02, 2], scale: [12.5, 0.95, 11] },
    { pos: [-18, -0.02, -26], scale: [14, 1.1, 11] },
    { pos: [18, -0.02, -26], scale: [14, 1.1, 11] },
    { pos: [0, -0.02, -31], scale: [16, 1.2, 12] },
  ];

  const outerFronds = isMobile ? 7 : 10;
  const midFronds = isMobile ? 4 : 6;
  const innerFronds = isMobile ? 3 : 5;
  const broadLeafCount = isMobile ? 8 : 11;
  const fernLeafCount = isMobile ? 7 : 10;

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
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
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
      <group position={[-8.6, 0, 16.6]} rotation={[0, 0.35, 0]}>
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

      {/* 4. Lush 3-Tier Tropical Palm Crowns with Ringed Trunks & Crownshafts */}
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
            <mesh position={[0, -0.22, 0]} material={materials.palmCrownshaft}>
              <cylinderGeometry args={[0.105, 0.125, 0.52, 10]} />
            </mesh>
            {Array.from({ length: outerFronds }, (_, fIdx) => {
              const ang = (fIdx / outerFronds) * Math.PI * 2 + pIdx * 0.3;
              return (
                <mesh
                  key={`frond-outer-${fIdx}`}
                  rotation={[0.22 + (fIdx % 2) * 0.12, ang, 0]}
                  geometry={geometries.frond}
                  material={materials.palmFrond}
                />
              );
            })}
            {Array.from({ length: midFronds }, (_, fIdx) => {
              const ang = (fIdx / midFronds) * Math.PI * 2 + pIdx * 0.45 + 0.25;
              return (
                <mesh
                  key={`frond-mid-${fIdx}`}
                  position={[0, 0.06, 0]}
                  scale={[0.9, 0.9, 0.9]}
                  rotation={[-0.12, ang, 0]}
                  geometry={geometries.frond}
                  material={materials.palmFrond}
                />
              );
            })}
            {Array.from({ length: innerFronds }, (_, fIdx) => {
              const ang = (fIdx / innerFronds) * Math.PI * 2 + pIdx * 0.6 + 0.4;
              return (
                <mesh
                  key={`frond-inner-${fIdx}`}
                  position={[0, 0.12, 0]}
                  scale={[0.74, 0.78, 0.74]}
                  rotation={[-0.52, ang, 0]}
                  geometry={geometries.frond}
                  material={materials.palmFrond}
                />
              );
            })}
          </group>
        </group>
      ))}

      {/* 4B. Multi-Stemmed Areca Palm Clumps */}
      {arecaClusters.map((cluster, cIdx) => (
        <group
          key={`areca-${cIdx}`}
          position={cluster.pos}
          scale={cluster.scale}
          rotation={[0, cluster.rotY, 0]}
        >
          {[0, 1, 2].map((stemIdx) => {
            const sAng = (stemIdx / 3) * Math.PI * 2 + 0.3;
            const sScale = 0.8 + stemIdx * 0.14;
            return (
              <group
                key={`areca-stem-${stemIdx}`}
                position={[Math.cos(sAng) * 0.18, 0, Math.sin(sAng) * 0.18]}
                rotation={[0, sAng, 0]}
                scale={sScale}
              >
                <mesh geometry={geometries.arecaTrunk} material={materials.palmCrownshaft} />
                <group position={[0.24, 2.7, 0.12]}>
                  {Array.from({ length: isMobile ? 5 : 7 }, (_, fIdx) => {
                    const ang = (fIdx / (isMobile ? 5 : 7)) * Math.PI * 2;
                    return (
                      <mesh
                        key={`areca-frond-${fIdx}`}
                        scale={[0.62, 0.65, 0.62]}
                        rotation={[-0.25 + (fIdx % 2) * 0.22, ang, 0]}
                        geometry={geometries.frond}
                        material={materials.palmFrond}
                      />
                    );
                  })}
                </group>
              </group>
            );
          })}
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

      {/* 5B. Feathered Tropical Ferns (Ground Cover Layer) */}
      {fernClusters.map((fern, idx) => (
        <group key={`fern-${idx}`} position={fern.pos} scale={fern.scale}>
          {Array.from({ length: fernLeafCount }, (_, fIdx) => {
            const ang = (fIdx / fernLeafCount) * Math.PI * 2 + idx * 0.35;
            const tilt = 0.1 + (fIdx % 3) * 0.16;
            return (
              <mesh
                key={`fern-leaf-${fIdx}`}
                position={[0, 0.08, 0]}
                rotation={[-tilt, ang, 0]}
                geometry={geometries.fernFrond}
                material={materials.fernFrond}
              />
            );
          })}
        </group>
      ))}

      {/* 5C. Burgundy Cordyline / Heliconia Tropical Color Accents */}
      {cordylineClusters.map((plant, idx) => (
        <group key={`cordyline-${idx}`} position={plant.pos} scale={plant.scale}>
          {Array.from({ length: isMobile ? 6 : 9 }, (_, lIdx) => {
            const ang = (lIdx / (isMobile ? 6 : 9)) * Math.PI * 2 + idx * 0.5;
            const tilt = 0.42 + (lIdx % 3) * 0.18;
            return (
              <mesh
                key={`cord-leaf-${lIdx}`}
                position={[0, 0.18, 0]}
                scale={[0.72, 0.85, 0.78]}
                rotation={[-tilt, ang, 0]}
                geometry={geometries.broadLeaf}
                material={materials.foliageBurgundy}
              />
            );
          })}
        </group>
      ))}

      {/* 6. Natural River Boulders with Integrated Moss */}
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
