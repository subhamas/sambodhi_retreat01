'use client';

import { useMemo } from 'react';
import { PAVILION_DIMS } from './constants';
import type { PavilionMaterialSet } from './materials';

export function PavilionCenterpiece({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const segs = isMobile ? 28 : 48;
  const rafterCount = isMobile ? 28 : 48;
  const cushionCount = 10;
  const pendantCount = 6;

  const rafters = useMemo(
    () => Array.from({ length: rafterCount }, (_, i) => (i / rafterCount) * Math.PI * 2),
    [rafterCount]
  );

  const canopyMidR =
    (PAVILION_DIMS.centerCanopyInnerRadius + PAVILION_DIMS.centerCanopyOuterRadius) / 2;
  const canopySpan =
    PAVILION_DIMS.centerCanopyOuterRadius - PAVILION_DIMS.centerCanopyInnerRadius;

  return (
    <group>
      {/* 1. Circular Stone-and-Teak Integrated Seating Bench */}
      <mesh position={[0, 0.24, 0]} material={materials.sandstoneDark}>
        <cylinderGeometry
          args={[
            PAVILION_DIMS.centerPlinthRadius,
            PAVILION_DIMS.centerPlinthRadius + 0.1,
            0.48,
            segs,
          ]}
        />
      </mesh>

      {/* Teak slatted seat ring */}
      <mesh position={[0, 0.51, 0]} material={materials.teakWood}>
        <cylinderGeometry
          args={[
            PAVILION_DIMS.centerPlinthRadius + 0.06,
            PAVILION_DIMS.centerPlinthRadius + 0.06,
            0.08,
            segs,
          ]}
        />
      </mesh>

      {/* Under-bench warm amber LED ring */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
        material={materials.amberLed}
      >
        <ringGeometry
          args={[
            PAVILION_DIMS.centerPlinthRadius + 0.08,
            PAVILION_DIMS.centerPlinthRadius + 0.18,
            segs,
          ]}
        />
      </mesh>

      {/* Inner sandstone planter wall around the signature tree */}
      <mesh position={[0, 0.55, 0]} material={materials.sandstoneWall}>
        <cylinderGeometry args={[1.65, 1.72, 0.62, segs]} />
      </mesh>

      {/* Cream backrest cushions arranged around the circular bench */}
      {Array.from({ length: cushionCount }, (_, idx) => {
        const angle = (idx / cushionCount) * Math.PI * 2;
        const r = 1.92;
        return (
          <mesh
            key={`cushion-${idx}`}
            position={[Math.sin(angle) * r, 0.72, -Math.cos(angle) * r]}
            rotation={[-0.22, -angle, 0]}
            material={materials.creamCushion}
          >
            <boxGeometry args={[0.52, 0.36, 0.14]} />
          </mesh>
        );
      })}

      {/* 2. Signature Mature Tree rising from the center */}
      <group position={[0, 0.85, 0]}>
        {/* Main sculpted trunk */}
        <mesh position={[0, 1.55, 0]} material={materials.barkBrown}>
          <cylinderGeometry args={[0.36, 0.58, 3.1, 12]} />
        </mesh>

        {/* Spreading main branches */}
        {[0, 1, 2, 3, 4].map((bIdx) => {
          const angle = (bIdx / 5) * Math.PI * 2 + 0.3;
          return (
            <mesh
              key={`branch-${bIdx}`}
              position={[Math.sin(angle) * 0.95, 3.35, -Math.cos(angle) * 0.95]}
              rotation={[0.58 * Math.cos(angle), 0, 0.58 * Math.sin(angle)]}
              material={materials.barkBrown}
            >
              <cylinderGeometry args={[0.14, 0.24, 2.35, 8]} />
            </mesh>
          );
        })}

        {/* Multi-layered lush foliage crown */}
        <mesh position={[0, 4.75, 0]} material={materials.foliageDeep}>
          <dodecahedronGeometry args={[2.35, 1]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((cIdx) => {
          const angle = (cIdx / 6) * Math.PI * 2;
          const r = 2.05;
          return (
            <mesh
              key={`crown-${cIdx}`}
              position={[
                Math.sin(angle) * r,
                4.35 + (cIdx % 2) * 0.35,
                -Math.cos(angle) * r,
              ]}
              material={cIdx % 2 === 0 ? materials.foliageMid : materials.foliageLight}
            >
              <dodecahedronGeometry args={[1.55, 1]} />
            </mesh>
          );
        })}

        {/* Fern & lush groundcover bed at base of tree */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((fIdx) => {
          const angle = (fIdx / 8) * Math.PI * 2;
          const r = 1.05;
          return (
            <mesh
              key={`fern-${fIdx}`}
              position={[Math.sin(angle) * r, 0.22, -Math.cos(angle) * r]}
              rotation={[0.4, -angle, 0]}
              material={fIdx % 2 === 0 ? materials.foliageMid : materials.foliageLight}
            >
              <coneGeometry args={[0.42, 0.72, 5]} />
            </mesh>
          );
        })}
      </group>

      {/* 3. Circular Skylight Timber Canopy & Woven Rattan Pendant Lanterns */}
      <group position={[0, PAVILION_DIMS.centerCanopyHeight, 0]}>
        {/* Inner & Outer dark walnut ring beams */}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.darkWalnut}>
          <torusGeometry args={[PAVILION_DIMS.centerCanopyInnerRadius, 0.14, 8, segs]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.darkWalnut}>
          <torusGeometry args={[PAVILION_DIMS.centerCanopyOuterRadius, 0.16, 8, segs]} />
        </mesh>
        {/* Warm LED skylight ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} material={materials.amberLed}>
          <torusGeometry args={[PAVILION_DIMS.centerCanopyInnerRadius + 0.08, 0.03, 6, segs]} />
        </mesh>

        {/* Radial timber slats */}
        {rafters.map((angle, idx) => (
          <mesh
            key={`center-rafter-${idx}`}
            position={[Math.sin(angle) * canopyMidR, 0.06, -Math.cos(angle) * canopyMidR]}
            rotation={[0, -angle, 0]}
            material={materials.teakWood}
          >
            <boxGeometry args={[0.08, 0.14, canopySpan + 0.2]} />
          </mesh>
        ))}

        {/* 6 Supporting timber columns around the canopy outer ring */}
        {[0, 1, 2, 3, 4, 5].map((pIdx) => {
          const angle = (pIdx / 6) * Math.PI * 2 + Math.PI / 6;
          const r = PAVILION_DIMS.centerCanopyOuterRadius - 0.15;
          return (
            <group
              key={`center-col-${pIdx}`}
              position={[
                Math.sin(angle) * r,
                -PAVILION_DIMS.centerCanopyHeight / 2,
                -Math.cos(angle) * r,
              ]}
            >
              <mesh material={materials.teakWood}>
                <cylinderGeometry args={[0.14, 0.16, PAVILION_DIMS.centerCanopyHeight, 10]} />
              </mesh>
              <mesh
                position={[0, -PAVILION_DIMS.centerCanopyHeight / 2 + 0.25, 0]}
                material={materials.sandstoneDark}
              >
                <cylinderGeometry args={[0.24, 0.26, 0.5, 10]} />
              </mesh>
            </group>
          );
        })}

        {/* Woven Rattan Pendant Lanterns */}
        {Array.from({ length: pendantCount }, (_, idx) => {
          const angle = (idx / pendantCount) * Math.PI * 2;
          const r = canopyMidR;
          return (
            <group
              key={`pendant-${idx}`}
              position={[Math.sin(angle) * r, -0.65, -Math.cos(angle) * r]}
            >
              {/* Cord */}
              <mesh position={[0, 0.35, 0]} material={materials.darkWalnut}>
                <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
              </mesh>
              {/* Woven rattan globe */}
              <mesh material={materials.rattan}>
                <sphereGeometry args={[0.26, 12, 10]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
