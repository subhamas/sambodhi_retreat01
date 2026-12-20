'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PAVILION_DIMS } from './constants';
import type { PavilionMaterialSet } from './materials';

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createTaperedLimbGeometry(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  tubularSegs = 16,
  radialSegs = 10
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radiusStart, radialSegs, false);
  const pos = geo.attributes.position;
  if (pos) {
    const ringSize = radialSegs + 1;
    for (let s = 0; s <= tubularSegs; s += 1) {
      const t = s / tubularSegs;
      const pt = curve.getPoint(t);
      const scale = 1 - t * (1 - radiusEnd / radiusStart);
      for (let r = 0; r < ringSize; r += 1) {
        const idx = s * ringSize + r;
        if (idx < pos.count) {
          pos.setXYZ(
            idx,
            pt.x + (pos.getX(idx) - pt.x) * scale,
            pt.y + (pos.getY(idx) - pt.y) * scale,
            pt.z + (pos.getZ(idx) - pt.z) * scale
          );
        }
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

function createCanopySprayGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const configs: Array<{ yaw: number; pitch: number; w: number; h: number }> = [
    { yaw: 0, pitch: 0.14, w: 1.08, h: 0.86 },
    { yaw: Math.PI * 0.28, pitch: -0.18, w: 1.02, h: 0.82 },
    { yaw: Math.PI * 0.58, pitch: 0.22, w: 0.98, h: 0.8 },
    { yaw: Math.PI * 0.84, pitch: -0.12, w: 0.95, h: 0.78 },
  ];
  let vOff = 0;

  for (const cfg of configs) {
    const cy = Math.cos(cfg.yaw);
    const sy = Math.sin(cfg.yaw);
    const cp = Math.cos(cfg.pitch);
    const sp = Math.sin(cfg.pitch);
    const { w, h } = cfg;
    const rawPts: Array<[number, number, number, number, number]> = [
      [-w, -h * 0.35, 0, 0, 0],
      [w, -h * 0.35, 0, 1, 0],
      [w * 0.84, h * 0.76, 0, 1, 1],
      [-w * 0.84, h * 0.76, 0, 0, 1],
    ];
    for (const [lx, ly, lz, u, v] of rawPts) {
      // Tilt in pitch around X, then rotate by yaw around Y
      const py = ly * cp - lz * sp;
      const pz = ly * sp + lz * cp;
      const wx = lx * cy + pz * sy;
      const wz = -lx * sy + pz * cy;
      positions.push(wx, py, wz);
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

function createFernFrondGeometry(): THREE.BufferGeometry {
  const segs = 9;
  const length = 0.76;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.65) * 0.24 - t * t * 0.16;
    const halfW = 0.17 * (0.2 + Math.sin(Math.pow(t, 0.5) * Math.PI) * 0.8);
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

function createPlanterRockGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  if (pos) {
    const colors = new Float32Array(pos.count * 3);
    const stone = new THREE.Color('#968d7b');
    const moss = new THREE.Color('#56733b');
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

/**
 * Creates a curved, softly beveled cushion arc extruded along Y so it hugs
 * the circular planter and bench without boxy rectangular edges.
 */
function createCurvedArcGeometry(
  innerR: number,
  outerR: number,
  arcSpan: number,
  height: number,
  bevel = 0.022,
  curveSegs = 24
): THREE.BufferGeometry {
  const half = arcSpan / 2;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, -half, half, false);
  shape.lineTo(Math.cos(half) * innerR, Math.sin(half) * innerR);
  shape.absarc(0, 0, innerR, half, -half, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: curveSegs,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an open-bottom woven bell lantern shade using LatheGeometry.
 */
function createPendantShadeGeometry(radialSegs = 20): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.055, 0.21),
    new THREE.Vector2(0.115, 0.175),
    new THREE.Vector2(0.168, 0.1),
    new THREE.Vector2(0.195, 0.01),
    new THREE.Vector2(0.188, -0.09),
    new THREE.Vector2(0.155, -0.165),
  ];
  const geo = new THREE.LatheGeometry(profile, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Part 4: Central Garden Pavilion.
 * Features a 2.4m circular sandstone-and-teak slatted seating plinth with
 * contoured curved resort cushions, an organic multi-tier Banyan/Peepal
 * focal tree with layered instanced foliage, an open-center circular timber
 * skylight canopy with bronze joinery brackets, and woven rattan pendant lanterns.
 */
export function PavilionCenterpiece({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const canopyMeshRef = useRef<THREE.InstancedMesh>(null);

  const segs = isMobile ? 32 : 56;
  const rafterCount = isMobile ? 30 : 48;
  const benchSlatCount = isMobile ? 32 : 48;
  const { centerPlinthRadius, centerCanopyInnerRadius, centerCanopyOuterRadius, centerCanopyHeight } =
    PAVILION_DIMS;

  const canopyMidR = (centerCanopyInnerRadius + centerCanopyOuterRadius) / 2;
  const canopySpan = centerCanopyOuterRadius - centerCanopyInnerRadius;

  // 6 columns placed at r=5.65m (just outside the 5.4m plaza) at angles clear
  // of all 3 radial connectors (0, +-0.44*PI) and the entrance promenade (PI).
  const columnAngles = useMemo(
    () => [
      -Math.PI * 0.84,
      -Math.PI * 0.62,
      -Math.PI * 0.22,
      Math.PI * 0.22,
      Math.PI * 0.62,
      Math.PI * 0.84,
    ],
    []
  );

  // 6 woven rattan pendants balanced around the ring while keeping the front-center
  // entrance sightline (PI) clear of foreground occlusion.
  const pendantAngles = useMemo(
    () => [
      -Math.PI * 0.73,
      -Math.PI * 0.42,
      -Math.PI * 0.12,
      Math.PI * 0.12,
      Math.PI * 0.42,
      Math.PI * 0.73,
    ],
    []
  );

  const rafters = useMemo(
    () => Array.from({ length: rafterCount }, (_, i) => (i / rafterCount) * Math.PI * 2),
    [rafterCount]
  );

  const benchSlats = useMemo(
    () => Array.from({ length: benchSlatCount }, (_, i) => (i / benchSlatCount) * Math.PI * 2),
    [benchSlatCount]
  );

  // Organic asymmetric branching structure that forks naturally above y=2.6m
  // and passes cleanly through the 3.1m open skylight oculus without colliding
  // with the 3.1m..6.2m timber pergola rafters.
  const branchSpecs = useMemo(() => {
    const specs = [
      { ang: 0.22, forkY: 2.75, reach: 1.95, topY: 5.55, lean: 0.16 },
      { ang: 1.28, forkY: 3.05, reach: 2.12, topY: 5.85, lean: -0.14 },
      { ang: 2.38, forkY: 2.62, reach: 1.88, topY: 5.42, lean: 0.18 },
      { ang: 3.45, forkY: 3.18, reach: 2.1, topY: 5.95, lean: -0.15 },
      { ang: 4.52, forkY: 2.85, reach: 2.0, topY: 5.65, lean: 0.13 },
      { ang: 5.55, forkY: 3.25, reach: 1.82, topY: 6.02, lean: -0.12 },
    ];

    return specs.map((s, idx) => {
      const midR = s.reach * 0.48;
      const midAng = s.ang + s.lean * 0.5;
      const midX = Math.sin(midAng) * midR;
      const midZ = -Math.cos(midAng) * midR;
      const endX = Math.sin(s.ang) * s.reach;
      const endZ = -Math.cos(s.ang) * s.reach;

      const subAngA = s.ang + 0.34;
      const subAngB = s.ang - 0.38;
      const subReachA = s.reach + 0.68 + (idx % 2) * 0.14;
      const subReachB = s.reach + 0.55 + ((idx + 1) % 2) * 0.16;

      return {
        ang: s.ang,
        end: [endX, s.topY, endZ] as [number, number, number],
        subAEnd: [
          Math.sin(subAngA) * subReachA,
          s.topY + 0.85,
          -Math.cos(subAngA) * subReachA,
        ] as [number, number, number],
        subBEnd: [
          Math.sin(subAngB) * subReachB,
          s.topY + 1.05,
          -Math.cos(subAngB) * subReachB,
        ] as [number, number, number],
        primaryPts: [
          new THREE.Vector3(Math.sin(s.ang) * 0.08, s.forkY - 0.25, -Math.cos(s.ang) * 0.08),
          new THREE.Vector3(Math.sin(s.ang) * 0.42, s.forkY + 0.45, -Math.cos(s.ang) * 0.42),
          new THREE.Vector3(midX, (s.forkY + s.topY) * 0.52, midZ),
          new THREE.Vector3(endX, s.topY, endZ),
        ],
        subAPts: [
          new THREE.Vector3(endX * 0.78, s.topY - 0.28, endZ * 0.78),
          new THREE.Vector3(
            Math.sin(subAngA) * (s.reach + 0.42),
            s.topY + 0.42,
            -Math.cos(subAngA) * (s.reach + 0.42)
          ),
          new THREE.Vector3(
            Math.sin(subAngA) * subReachA,
            s.topY + 0.85,
            -Math.cos(subAngA) * subReachA
          ),
        ],
        subBPts: [
          new THREE.Vector3(endX * 0.84, s.topY - 0.16, endZ * 0.84),
          new THREE.Vector3(
            Math.sin(subAngB) * (s.reach + 0.35),
            s.topY + 0.55,
            -Math.cos(subAngB) * (s.reach + 0.35)
          ),
          new THREE.Vector3(
            Math.sin(subAngB) * subReachB,
            s.topY + 1.05,
            -Math.cos(subAngB) * subReachB
          ),
        ],
        twigPts: [
          new THREE.Vector3(endX * 0.92, s.topY - 0.05, endZ * 0.92),
          new THREE.Vector3(
            Math.sin(s.ang + 0.08) * (s.reach + 0.55),
            s.topY + 0.65,
            -Math.cos(s.ang + 0.08) * (s.reach + 0.55)
          ),
        ],
      };
    });
  }, []);

  const geometries = useMemo(() => {
    // Organic trunk that continues smoothly into a central upper leader (no flat stump cap)
    const mainTrunk = createTaperedLimbGeometry(
      [
        new THREE.Vector3(0, 0.52, 0),
        new THREE.Vector3(0.09, 1.35, -0.05),
        new THREE.Vector3(-0.07, 2.25, 0.07),
        new THREE.Vector3(0.04, 3.15, -0.02),
        new THREE.Vector3(-0.05, 4.15, 0.04),
        new THREE.Vector3(0.06, 5.25, -0.03),
      ],
      0.42,
      0.055,
      24,
      12
    );

    const buttressRoots = [0.35, 1.55, 2.85, 4.15, 5.45].map((ang, idx) =>
      createTaperedLimbGeometry(
        [
          new THREE.Vector3(Math.sin(ang) * 0.2, 1.65 + (idx % 2) * 0.15, -Math.cos(ang) * 0.2),
          new THREE.Vector3(Math.sin(ang) * 0.44, 1.12, -Math.cos(ang) * 0.44),
          new THREE.Vector3(
            Math.sin(ang + 0.08) * (0.76 + (idx % 2) * 0.1),
            0.66,
            -Math.cos(ang + 0.08) * (0.76 + (idx % 2) * 0.1)
          ),
        ],
        0.13,
        0.045,
        12,
        7
      )
    );

    const primaryLimbs = branchSpecs.map((b) =>
      createTaperedLimbGeometry(b.primaryPts, 0.145, 0.052, 16, 9)
    );
    const secondaryLimbs = branchSpecs.flatMap((b) => [
      createTaperedLimbGeometry(b.subAPts, 0.065, 0.018, 10, 7),
      createTaperedLimbGeometry(b.subBPts, 0.06, 0.016, 10, 7),
      createTaperedLimbGeometry(b.twigPts, 0.045, 0.014, 8, 6),
    ]);

    const canopySpray = createCanopySprayGeometry();
    const fernFrond = createFernFrondGeometry();
    const rock = createPlanterRockGeometry(2.7);
    const seatCushionArc = createCurvedArcGeometry(1.72, 2.26, Math.PI * 0.42, 0.075, 0.02, 24);
    const backCushionArc = createCurvedArcGeometry(1.66, 1.81, Math.PI * 0.4, 0.28, 0.028, 24);
    const pendantShade = createPendantShadeGeometry(isMobile ? 16 : 22);

    return {
      mainTrunk,
      buttressRoots,
      primaryLimbs,
      secondaryLimbs,
      canopySpray,
      fernFrond,
      rock,
      seatCushionArc,
      backCushionArc,
      pendantShade,
    };
  }, [branchSpecs, isMobile]);

  useEffect(() => {
    return () => {
      geometries.mainTrunk.dispose();
      geometries.buttressRoots.forEach((g) => g.dispose());
      geometries.primaryLimbs.forEach((g) => g.dispose());
      geometries.secondaryLimbs.forEach((g) => g.dispose());
      geometries.canopySpray.dispose();
      geometries.fernFrond.dispose();
      geometries.rock.dispose();
      geometries.seatCushionArc.dispose();
      geometries.backCushionArc.dispose();
      geometries.pendantShade.dispose();
    };
  }, [geometries]);

  const canopyInstances = useMemo(() => {
    const items: Array<{
      pos: [number, number, number];
      scale: number;
      rot: [number, number, number];
      tint: string;
    }> = [];
    const tints = ['#7c9b5d', '#8dab6b', '#6b8b4f', '#9cb878', '#5e7f46'];
    const spraysPerBranch = isMobile ? 12 : 18;

    branchSpecs.forEach((branch, bIdx) => {
      const anchors = [branch.end, branch.subAEnd, branch.subBEnd];
      for (let s = 0; s < spraysPerBranch; s += 1) {
        const seed = bIdx * 53 + s * 19;
        const anchor = anchors[s % anchors.length]!;
        const ang = seeded(seed + 1) * Math.PI * 2;
        const rad = 0.12 + seeded(seed + 2) * 0.82;
        items.push({
          pos: [
            anchor[0] + Math.cos(ang) * rad,
            Math.max(5.55, anchor[1] + 0.25) + seeded(seed + 3) * 1.05,
            anchor[2] + Math.sin(ang) * rad,
          ],
          scale: 0.68 + seeded(seed + 4) * 0.42,
          rot: [
            (seeded(seed + 5) - 0.5) * 0.55,
            seeded(seed + 6) * Math.PI * 2,
            (seeded(seed + 7) - 0.5) * 0.55,
          ],
          tint: tints[(bIdx + s) % tints.length]!,
        });
      }
    });

    // Upper central crown sprays filling the skylight oculus organically
    const centerCount = isMobile ? 12 : 20;
    for (let i = 0; i < centerCount; i += 1) {
      const seed = 900 + i * 23;
      const ang = seeded(seed + 1) * Math.PI * 2;
      const rad = seeded(seed + 2) * 1.35;
      items.push({
        pos: [
          Math.cos(ang) * rad,
          5.75 + seeded(seed + 3) * 1.75,
          Math.sin(ang) * rad,
        ],
        scale: 0.74 + seeded(seed + 4) * 0.44,
        rot: [
          (seeded(seed + 5) - 0.5) * 0.45,
          seeded(seed + 6) * Math.PI * 2,
          (seeded(seed + 7) - 0.5) * 0.45,
        ],
        tint: tints[i % tints.length]!,
      });
    }

    return items;
  }, [branchSpecs, isMobile]);

  useEffect(() => {
    if (!canopyMeshRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    canopyInstances.forEach((inst, idx) => {
      dummy.position.set(...inst.pos);
      dummy.rotation.set(...inst.rot);
      dummy.scale.setScalar(inst.scale);
      dummy.updateMatrix();
      canopyMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      canopyMeshRef.current!.setColorAt(idx, color.set(inst.tint));
    });
    canopyMeshRef.current.instanceMatrix.needsUpdate = true;
    if (canopyMeshRef.current.instanceColor) {
      canopyMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [canopyInstances]);

  // 3 balanced curved resort lounge bays around the circular bench
  const seatingBayAngles = useMemo(
    () => [Math.PI * 0.5, Math.PI * 1.16, Math.PI * 1.84],
    []
  );

  // Planter ferns kept compact & tucked well inside the 1.61m planter rim
  const planterFerns = useMemo(
    () =>
      Array.from({ length: isMobile ? 6 : 8 }, (_, i) => {
        const ang = (i / (isMobile ? 6 : 8)) * Math.PI * 2 + 0.3;
        const r = 0.84 + (i % 2) * 0.14;
        return {
          pos: [Math.sin(ang) * r, 0.77, -Math.cos(ang) * r] as [number, number, number],
          rotY: ang,
          scale: 0.54 + (i % 3) * 0.06,
        };
      }),
    [isMobile]
  );

  const fernLeafCount = isMobile ? 6 : 8;
  const pendantRibs = useMemo(
    () => Array.from({ length: isMobile ? 8 : 10 }, (_, i) => (i / (isMobile ? 8 : 10)) * Math.PI * 2),
    [isMobile]
  );

  return (
    <group>
      {/* 1. Circular Sandstone Planter & Curved Teak Slatted Seating Plinth (r = 2.4m) */}
      <group>
        {/* Lower sandstone plinth base */}
        <mesh position={[0, 0.21, 0]} material={materials.pavilionPlanterStone}>
          <cylinderGeometry
            args={[centerPlinthRadius - 0.05, centerPlinthRadius + 0.03, 0.42, segs]}
          />
        </mesh>

        {/* Recessed bronze shadow reveal & soft warm under-bench LED wash */}
        <mesh position={[0, 0.02, 0]} material={materials.pavilionBronze}>
          <cylinderGeometry
            args={[centerPlinthRadius - 0.03, centerPlinthRadius - 0.03, 0.04, segs]}
          />
        </mesh>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.018, 0]}
          material={materials.pavilionOculusGlow}
        >
          <ringGeometry args={[centerPlinthRadius + 0.02, centerPlinthRadius + 0.08, segs]} />
        </mesh>

        {/* Teak circular bench deck with bullnose rim & radial joinery slats */}
        <mesh position={[0, 0.448, 0]} material={materials.pavilionTeak}>
          <cylinderGeometry
            args={[centerPlinthRadius + 0.03, centerPlinthRadius + 0.01, 0.056, segs]}
          />
        </mesh>
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0.452, 0]}
          material={materials.pavilionTeak}
        >
          <torusGeometry args={[centerPlinthRadius + 0.035, 0.032, 10, segs]} />
        </mesh>
        {benchSlats.map((angle, idx) => (
          <mesh
            key={`bench-slat-${idx}`}
            position={[Math.sin(angle) * 2.04, 0.478, -Math.cos(angle) * 2.04]}
            rotation={[0, -angle, 0]}
            material={materials.pavilionWalnut}
          >
            <boxGeometry args={[0.016, 0.008, 0.72]} />
          </mesh>
        ))}

        {/* Inner circular sandstone planter wall & stepped coping rim */}
        <mesh position={[0, 0.64, 0]} material={materials.pavilionSandstone}>
          <cylinderGeometry args={[1.6, 1.66, 0.44, segs]} />
        </mesh>
        <mesh position={[0, 0.82, 0]} material={materials.pavilionBronze}>
          <cylinderGeometry args={[1.62, 1.62, 0.022, segs]} />
        </mesh>
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0.88, 0]}
          material={materials.pavilionPlanterStone}
        >
          <torusGeometry args={[1.6, 0.052, 10, segs]} />
        </mesh>

        {/* Recessed rich loamy soil bed inside planter */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.77, 0]}
          material={materials.pavilionSoil}
        >
          <circleGeometry args={[1.55, segs]} />
        </mesh>

        {/* Curved contoured resort lounge cushions & bolsters */}
        {seatingBayAngles.map((bayAngle, idx) => (
          <group key={`seating-bay-${idx}`} rotation={[0, bayAngle, 0]}>
            <mesh
              position={[0, 0.495, 0]}
              geometry={geometries.seatCushionArc}
              material={materials.pavilionCushion}
            />
            <mesh
              position={[0, 0.56, 0]}
              geometry={geometries.backCushionArc}
              material={materials.pavilionCushion}
            />
            {[-0.24, 0.24].map((offsetAng, bIdx) => {
              const bolsterR = 1.9;
              return (
                <mesh
                  key={`bolster-${idx}-${bIdx}`}
                  position={[
                    Math.cos(offsetAng) * bolsterR,
                    0.59,
                    -Math.sin(offsetAng) * bolsterR,
                  ]}
                  rotation={[Math.PI / 2, 0, offsetAng]}
                  material={materials.pavilionWalnut}
                >
                  <capsuleGeometry args={[0.065, 0.16, 6, 10]} />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>

      {/* 2. Signature Banyan / Peepal Focal Tree & Planter Ferns */}
      <group>
        <mesh geometry={geometries.mainTrunk} material={materials.barkBrown} />
        {geometries.buttressRoots.map((geo, idx) => (
          <mesh key={`buttress-${idx}`} geometry={geo} material={materials.barkBrown} />
        ))}
        {geometries.primaryLimbs.map((geo, idx) => (
          <mesh key={`primary-limb-${idx}`} geometry={geo} material={materials.barkBrown} />
        ))}
        {geometries.secondaryLimbs.map((geo, idx) => (
          <mesh key={`secondary-limb-${idx}`} geometry={geo} material={materials.barkBrown} />
        ))}

        {/* Instanced botanical leaf-cluster canopy (1 draw call) */}
        <instancedMesh
          ref={canopyMeshRef}
          args={[geometries.canopySpray, materials.canopyFoliage, canopyInstances.length]}
        />

        {/* Compact ferns & mossy stones nestled inside the planter bed */}
        {planterFerns.map((fern, idx) => (
          <group
            key={`planter-fern-${idx}`}
            position={fern.pos}
            rotation={[0, fern.rotY, 0]}
            scale={fern.scale}
          >
            {Array.from({ length: fernLeafCount }, (_, fIdx) => {
              const ang = (fIdx / fernLeafCount) * Math.PI * 2;
              const tilt = 0.42 + (fIdx % 3) * 0.16;
              return (
                <mesh
                  key={`p-fern-leaf-${fIdx}`}
                  position={[0, 0.04, 0]}
                  rotation={[-tilt, ang, 0]}
                  geometry={geometries.fernFrond}
                  material={materials.fernFrond}
                />
              );
            })}
          </group>
        ))}

        {[0.8, 2.35, 3.9, 5.2].map((ang, idx) => (
          <mesh
            key={`planter-rock-${idx}`}
            position={[Math.sin(ang) * 1.06, 0.8, -Math.cos(ang) * 1.06]}
            scale={[0.24, 0.17, 0.21]}
            rotation={[0, ang, 0]}
            geometry={geometries.rock}
            material={materials.mossRock}
          />
        ))}
      </group>

      {/* 3. Circular Skylight Timber Canopy, 6 Walkway-Clear Columns & Woven Rattan Pendants */}
      <group position={[0, centerCanopyHeight, 0]}>
        {/* Inner & outer dark walnut ring beams + mid purlin */}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.pavilionWalnut}>
          <torusGeometry args={[centerCanopyInnerRadius, 0.125, 12, segs]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.045, 0]} material={materials.pavilionWalnut}>
          <torusGeometry args={[canopyMidR, 0.085, 10, segs]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.pavilionWalnut}>
          <torusGeometry args={[centerCanopyOuterRadius, 0.145, 12, segs]} />
        </mesh>

        {/* Subtle recessed warm LED skylight halo tucked inside inner ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.095, 0]} material={materials.pavilionOculusGlow}>
          <torusGeometry args={[centerCanopyInnerRadius + 0.05, 0.018, 6, segs]} />
        </mesh>

        {/* Radial teak rafters spanning 3.1m..6.2m */}
        {rafters.map((angle, idx) => (
          <mesh
            key={`center-rafter-${idx}`}
            position={[Math.sin(angle) * canopyMidR, 0.08, -Math.cos(angle) * canopyMidR]}
            rotation={[0, -angle, 0]}
            material={materials.pavilionTeak}
          >
            <boxGeometry args={[0.072, 0.125, canopySpan + 0.22]} />
          </mesh>
        ))}

        {/* 6 Supporting timber columns at r=5.65m with bronze joinery brackets */}
        {columnAngles.map((angle, idx) => {
          const colR = 5.65;
          return (
            <group
              key={`center-col-${idx}`}
              position={[Math.sin(angle) * colR, -centerCanopyHeight / 2, -Math.cos(angle) * colR]}
            >
              <mesh material={materials.pavilionTeak}>
                <cylinderGeometry args={[0.125, 0.15, centerCanopyHeight, 14]} />
              </mesh>
              {/* Top capital & bronze collar bracket connecting to outer ring beam */}
              <mesh
                position={[0, centerCanopyHeight / 2 - 0.12, 0]}
                material={materials.pavilionBronze}
              >
                <cylinderGeometry args={[0.155, 0.135, 0.14, 14]} />
              </mesh>
              <mesh
                position={[0, centerCanopyHeight / 2 - 0.02, 0]}
                material={materials.pavilionWalnut}
              >
                <cylinderGeometry args={[0.18, 0.16, 0.08, 14]} />
              </mesh>
              {/* Sandstone column plinth & bronze base shoe */}
              <mesh
                position={[0, -centerCanopyHeight / 2 + 0.26, 0]}
                material={materials.pavilionPlanterStone}
              >
                <cylinderGeometry args={[0.21, 0.24, 0.52, 14]} />
              </mesh>
              <mesh
                position={[0, -centerCanopyHeight / 2 + 0.54, 0]}
                material={materials.pavilionBronze}
              >
                <cylinderGeometry args={[0.175, 0.185, 0.05, 14]} />
              </mesh>
            </group>
          );
        })}

        {/* 6 Architectural Woven Rattan / Bamboo Pendant Lanterns */}
        {pendantAngles.map((angle, idx) => (
          <group
            key={`pendant-${idx}`}
            position={[Math.sin(angle) * canopyMidR, -0.58, -Math.cos(angle) * canopyMidR]}
          >
            {/* Bronze ceiling canopy rose & suspension cord */}
            <mesh position={[0, 0.61, 0]} material={materials.pavilionBronze}>
              <cylinderGeometry args={[0.045, 0.055, 0.035, 12]} />
            </mesh>
            <mesh position={[0, 0.4, 0]} material={materials.pavilionBronze}>
              <cylinderGeometry args={[0.009, 0.009, 0.42, 6]} />
            </mesh>
            {/* Top bronze socket cap */}
            <mesh position={[0, 0.215, 0]} material={materials.pavilionBronze}>
              <cylinderGeometry args={[0.058, 0.068, 0.045, 12]} />
            </mesh>
            {/* Woven rattan bell shade */}
            <mesh geometry={geometries.pendantShade} material={materials.pavilionRattan} />
            {/* Bottom woven rim ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.165, 0]} material={materials.pavilionWalnut}>
              <torusGeometry args={[0.155, 0.012, 6, 18]} />
            </mesh>
            {/* Exterior vertical bamboo ribs for artisanal silhouette */}
            {pendantRibs.map((ribAng, rIdx) => (
              <mesh
                key={`rib-${idx}-${rIdx}`}
                position={[Math.sin(ribAng) * 0.182, 0.02, -Math.cos(ribAng) * 0.182]}
                rotation={[0, -ribAng, 0]}
                material={materials.pavilionWalnut}
              >
                <boxGeometry args={[0.01, 0.34, 0.012]} />
              </mesh>
            ))}
            {/* Warm frosted inner diffuser core */}
            <mesh position={[0, 0.01, 0]} material={materials.pavilionLanternGlow}>
              <cylinderGeometry args={[0.058, 0.072, 0.16, 12]} />
            </mesh>
            {!isMobile && idx % 2 === 0 ? (
              <pointLight
                position={[0, -0.08, 0]}
                intensity={1.55}
                distance={6.5}
                decay={2}
                color="#ffd08a"
              />
            ) : null}
          </group>
        ))}
      </group>
    </group>
  );
}
