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
  const angles = [0, Math.PI * 0.34, Math.PI * 0.68];
  let vOff = 0;

  for (const ang of angles) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const w = 1.15;
    const h = 0.88;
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

function createFernFrondGeometry(): THREE.BufferGeometry {
  const segs = 9;
  const length = 0.92;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.62) * 0.25 - t * t * 0.3;
    const halfW = 0.2 * (0.2 + Math.sin(Math.pow(t, 0.5) * Math.PI) * 0.8);
    positions.push(-halfW, y - 0.025, z, 0, y + 0.01, z, halfW, y - 0.025, z);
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
    const stone = new THREE.Color('#a8a18e');
    const moss = new THREE.Color('#5b7c3e');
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
 * Part 4: Central Garden Pavilion.
 * Features a 2.4m circular sandstone-and-teak seating plinth with recessed
 * warm LED ring, a sculpted multi-limb Banyan/Peepal focal tree with
 * instanced botanical foliage, an open-center circular timber skylight
 * canopy (3.1m..6.2m, 0.8m overhang beyond the 5.4m plaza), 6 walkway-clear
 * timber columns, and woven rattan pendant lanterns.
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

  // 6 woven rattan pendants centered between the columns
  const pendantAngles = useMemo(
    () => [
      -Math.PI * 0.73,
      -Math.PI * 0.42,
      0,
      Math.PI * 0.42,
      Math.PI * 0.73,
      Math.PI,
    ],
    []
  );

  const rafters = useMemo(
    () => Array.from({ length: rafterCount }, (_, i) => (i / rafterCount) * Math.PI * 2),
    [rafterCount]
  );

  const branchSpecs = useMemo(() => {
    const primaryAngles = [0.2, 1.35, 2.55, 3.7, 4.95, 5.75];
    return primaryAngles.map((ang, idx) => {
      const reach = 2.55 + (idx % 2) * 0.55;
      const topY = 4.95 + (idx % 3) * 0.45;
      const midX = Math.sin(ang) * (reach * 0.45);
      const midZ = -Math.cos(ang) * (reach * 0.45);
      const endX = Math.sin(ang) * reach;
      const endZ = -Math.cos(ang) * reach;
      const subAngA = ang + 0.38;
      const subAngB = ang - 0.35;
      return {
        ang,
        end: [endX, topY, endZ] as [number, number, number],
        primaryPts: [
          new THREE.Vector3(Math.sin(ang) * 0.14, 2.65 + (idx % 2) * 0.25, -Math.cos(ang) * 0.14),
          new THREE.Vector3(midX, 3.75 + (idx % 2) * 0.2, midZ),
          new THREE.Vector3(endX, topY, endZ),
        ],
        subAPts: [
          new THREE.Vector3(endX * 0.85, topY - 0.15, endZ * 0.85),
          new THREE.Vector3(
            Math.sin(subAngA) * (reach + 0.9),
            topY + 0.75,
            -Math.cos(subAngA) * (reach + 0.9)
          ),
        ],
        subBPts: [
          new THREE.Vector3(endX * 0.82, topY - 0.2, endZ * 0.82),
          new THREE.Vector3(
            Math.sin(subAngB) * (reach + 0.75),
            topY + 0.95,
            -Math.cos(subAngB) * (reach + 0.75)
          ),
        ],
      };
    });
  }, []);

  const geometries = useMemo(() => {
    const mainTrunk = createTaperedLimbGeometry(
      [
        new THREE.Vector3(0, 0.55, 0),
        new THREE.Vector3(0.12, 1.55, -0.06),
        new THREE.Vector3(-0.08, 2.55, 0.08),
        new THREE.Vector3(0.04, 3.45, -0.02),
      ],
      0.46,
      0.24,
      18,
      12
    );
    const buttressRoots = [0.4, 1.9, 3.5, 5.0].map((ang) =>
      createTaperedLimbGeometry(
        [
          new THREE.Vector3(Math.sin(ang) * 0.25, 1.75, -Math.cos(ang) * 0.25),
          new THREE.Vector3(Math.sin(ang) * 0.52, 1.15, -Math.cos(ang) * 0.52),
          new THREE.Vector3(Math.sin(ang) * 0.82, 0.68, -Math.cos(ang) * 0.82),
        ],
        0.14,
        0.07,
        10,
        7
      )
    );
    const primaryLimbs = branchSpecs.map((b) =>
      createTaperedLimbGeometry(b.primaryPts, 0.19, 0.09, 12, 8)
    );
    const secondaryLimbs = branchSpecs.flatMap((b) => [
      createTaperedLimbGeometry(b.subAPts, 0.09, 0.04, 8, 6),
      createTaperedLimbGeometry(b.subBPts, 0.085, 0.035, 8, 6),
    ]);
    const canopySpray = createCanopySprayGeometry();
    const fernFrond = createFernFrondGeometry();
    const rock = createPlanterRockGeometry(2.7);
    return {
      mainTrunk,
      buttressRoots,
      primaryLimbs,
      secondaryLimbs,
      canopySpray,
      fernFrond,
      rock,
    };
  }, [branchSpecs]);

  useEffect(() => {
    return () => {
      geometries.mainTrunk.dispose();
      geometries.buttressRoots.forEach((g) => g.dispose());
      geometries.primaryLimbs.forEach((g) => g.dispose());
      geometries.secondaryLimbs.forEach((g) => g.dispose());
      geometries.canopySpray.dispose();
      geometries.fernFrond.dispose();
      geometries.rock.dispose();
    };
  }, [geometries]);

  const canopyInstances = useMemo(() => {
    const items: Array<{
      pos: [number, number, number];
      scale: number;
      rot: [number, number, number];
      tint: string;
    }> = [];
    const tints = ['#8cab6e', '#9eb878', '#78985c', '#a9c082'];
    const spraysPerBranch = isMobile ? 9 : 15;

    branchSpecs.forEach((branch, bIdx) => {
      for (let s = 0; s < spraysPerBranch; s += 1) {
        const seed = bIdx * 43 + s * 17;
        const ang = seeded(seed + 1) * Math.PI * 2;
        const rad = 0.25 + seeded(seed + 2) * 1.45;
        items.push({
          pos: [
            branch.end[0] + Math.cos(ang) * rad,
            branch.end[1] + 0.35 + seeded(seed + 3) * 1.65,
            branch.end[2] + Math.sin(ang) * rad,
          ],
          scale: 0.92 + seeded(seed + 4) * 0.58,
          rot: [
            (seeded(seed + 5) - 0.5) * 0.45,
            seeded(seed + 6) * Math.PI * 2,
            (seeded(seed + 7) - 0.5) * 0.45,
          ],
          tint: tints[(bIdx + s) % tints.length]!,
        });
      }
    });

    // Central upper crown sprays filling the skylight center naturally
    const centerCount = isMobile ? 12 : 20;
    for (let i = 0; i < centerCount; i += 1) {
      const seed = 900 + i * 23;
      const ang = seeded(seed + 1) * Math.PI * 2;
      const rad = seeded(seed + 2) * 1.65;
      items.push({
        pos: [
          Math.cos(ang) * rad,
          5.75 + seeded(seed + 3) * 1.55,
          Math.sin(ang) * rad,
        ],
        scale: 1.0 + seeded(seed + 4) * 0.55,
        rot: [
          (seeded(seed + 5) - 0.5) * 0.4,
          seeded(seed + 6) * Math.PI * 2,
          (seeded(seed + 7) - 0.5) * 0.4,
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

  const cushionAngles = useMemo(
    () => [
      -0.32, -0.05, 0.22,
      Math.PI * 0.52, Math.PI * 0.78, Math.PI * 1.05,
      Math.PI * 1.38, Math.PI * 1.62, Math.PI * 1.88,
    ],
    []
  );

  const planterFerns = useMemo(
    () =>
      Array.from({ length: isMobile ? 6 : 9 }, (_, i) => {
        const ang = (i / (isMobile ? 6 : 9)) * Math.PI * 2 + 0.25;
        const r = 1.08 + (i % 2) * 0.14;
        return {
          pos: [Math.sin(ang) * r, 0.74, -Math.cos(ang) * r] as [number, number, number],
          rotY: ang,
          scale: 0.78 + (i % 3) * 0.12,
        };
      }),
    [isMobile]
  );

  const fernLeafCount = isMobile ? 6 : 8;

  return (
    <group>
      {/* 1. Circular Sandstone Planter & Teak Seating Plinth (r = 2.4m) */}
      <group>
        {/* Lower sandstone stone-clad plinth base */}
        <mesh position={[0, 0.22, 0]} material={materials.sandstoneDark}>
          <cylinderGeometry
            args={[centerPlinthRadius - 0.04, centerPlinthRadius + 0.04, 0.44, segs]}
          />
        </mesh>

        {/* Warm recessed under-bench amber LED halo */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.025, 0]}
          material={materials.amberLed}
        >
          <ringGeometry args={[centerPlinthRadius + 0.04, centerPlinthRadius + 0.14, segs]} />
        </mesh>

        {/* Teak slatted bench seat surface */}
        <mesh position={[0, 0.47, 0]} material={materials.teakWood}>
          <cylinderGeometry
            args={[centerPlinthRadius + 0.06, centerPlinthRadius + 0.04, 0.07, segs]}
          />
        </mesh>

        {/* Inner circular sandstone planter wall */}
        <mesh position={[0, 0.56, 0]} material={materials.sandstoneWall}>
          <cylinderGeometry args={[1.64, 1.7, 0.56, segs]} />
        </mesh>

        {/* Sandstone planter rim cap */}
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0.84, 0]}
          material={materials.sandstoneDark}
        >
          <torusGeometry args={[1.64, 0.055, 8, segs]} />
        </mesh>

        {/* Recessed loamy soil bed inside planter */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.74, 0]}
          material={materials.gardenGround}
        >
          <circleGeometry args={[1.58, segs]} />
        </mesh>

        {/* Cream backrest cushions grouped around the circular bench */}
        {cushionAngles.map((angle, idx) => {
          const r = 1.84;
          return (
            <mesh
              key={`center-cushion-${idx}`}
              position={[Math.sin(angle) * r, 0.68, -Math.cos(angle) * r]}
              rotation={[-0.2, -angle, 0]}
              material={materials.creamCushion}
            >
              <boxGeometry args={[0.48, 0.34, 0.14]} />
            </mesh>
          );
        })}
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

        {/* Feathered ferns & mossy stones nestled in the planter bed */}
        {planterFerns.map((fern, idx) => (
          <group
            key={`planter-fern-${idx}`}
            position={fern.pos}
            rotation={[0, fern.rotY, 0]}
            scale={fern.scale}
          >
            {Array.from({ length: fernLeafCount }, (_, fIdx) => {
              const ang = (fIdx / fernLeafCount) * Math.PI * 2;
              const tilt = 0.15 + (fIdx % 3) * 0.16;
              return (
                <mesh
                  key={`p-fern-leaf-${fIdx}`}
                  position={[0, 0.06, 0]}
                  rotation={[-tilt, ang, 0]}
                  geometry={geometries.fernFrond}
                  material={materials.fernFrond}
                />
              );
            })}
          </group>
        ))}

        {[0.8, 2.4, 4.1, 5.5].map((ang, idx) => (
          <mesh
            key={`planter-rock-${idx}`}
            position={[Math.sin(ang) * 1.18, 0.78, -Math.cos(ang) * 1.18]}
            scale={[0.28, 0.2, 0.24]}
            rotation={[0, ang, 0]}
            geometry={geometries.rock}
            material={materials.mossRock}
          />
        ))}
      </group>

      {/* 3. Circular Skylight Timber Canopy, 6 Walkway-Clear Columns & Rattan Pendants */}
      <group position={[0, centerCanopyHeight, 0]}>
        {/* Inner & outer dark walnut ring beams + mid purlin */}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.darkWalnut}>
          <torusGeometry args={[centerCanopyInnerRadius, 0.13, 10, segs]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} material={materials.darkWalnut}>
          <torusGeometry args={[canopyMidR, 0.09, 8, segs]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.darkWalnut}>
          <torusGeometry args={[centerCanopyOuterRadius, 0.15, 10, segs]} />
        </mesh>

        {/* Warm recessed amber LED skylight halo */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.09, 0]} material={materials.amberLed}>
          <torusGeometry args={[centerCanopyInnerRadius + 0.09, 0.028, 6, segs]} />
        </mesh>

        {/* Radial teak rafters spanning 3.1m..6.2m (0.8m overhang beyond 5.4m plaza) */}
        {rafters.map((angle, idx) => (
          <mesh
            key={`center-rafter-${idx}`}
            position={[Math.sin(angle) * canopyMidR, 0.07, -Math.cos(angle) * canopyMidR]}
            rotation={[0, -angle, 0]}
            material={materials.teakWood}
          >
            <boxGeometry args={[0.075, 0.13, canopySpan + 0.18]} />
          </mesh>
        ))}

        {/* 6 Supporting timber columns at r=5.65m (clear of radial connectors & entrance) */}
        {columnAngles.map((angle, idx) => {
          const colR = 5.65;
          return (
            <group
              key={`center-col-${idx}`}
              position={[Math.sin(angle) * colR, -centerCanopyHeight / 2, -Math.cos(angle) * colR]}
            >
              <mesh material={materials.teakWood}>
                <cylinderGeometry args={[0.13, 0.155, centerCanopyHeight, 12]} />
              </mesh>
              <mesh
                position={[0, -centerCanopyHeight / 2 + 0.26, 0]}
                material={materials.sandstoneDark}
              >
                <cylinderGeometry args={[0.22, 0.25, 0.52, 12]} />
              </mesh>
              <mesh
                position={[0, -centerCanopyHeight / 2 + 0.54, 0]}
                material={materials.antiqueBronze}
              >
                <cylinderGeometry args={[0.18, 0.19, 0.05, 12]} />
              </mesh>
            </group>
          );
        })}

        {/* 6 Woven Rattan Pendant Lanterns */}
        {pendantAngles.map((angle, idx) => (
          <group
            key={`pendant-${idx}`}
            position={[Math.sin(angle) * canopyMidR, -0.72, -Math.cos(angle) * canopyMidR]}
          >
            <mesh position={[0, 0.38, 0]} material={materials.darkWalnut}>
              <cylinderGeometry args={[0.014, 0.014, 0.74, 6]} />
            </mesh>
            <mesh material={materials.rattan}>
              <sphereGeometry args={[0.25, 14, 10]} />
            </mesh>
            <mesh material={materials.amberLed}>
              <sphereGeometry args={[0.11, 10, 8]} />
            </mesh>
            {!isMobile && idx % 2 === 0 ? (
              <pointLight
                position={[0, -0.1, 0]}
                intensity={2.4}
                distance={7.5}
                decay={2}
                color="#ffd28a"
              />
            ) : null}
          </group>
        ))}
      </group>
    </group>
  );
}
