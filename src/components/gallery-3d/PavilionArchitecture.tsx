'use client';

import { Text } from '@react-three/drei';
import { EXHIBITION_ZONES, PAVILION_DIMS, PAVILION_PALETTE } from './constants';
import type { PavilionMaterialSet } from './materials';

export function PavilionArchitecture({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const arcSegments = isMobile ? 18 : 28;

  return (
    <group>
      {EXHIBITION_ZONES.map((zone) => {
        const thetaLength = zone.phiEnd - zone.phiStart;
        const thetaStart = Math.PI - zone.phiEnd;
        const rafterCount = isMobile ? 8 : 14;
        const pierAngles = [zone.phiStart, zone.phiEnd];

        // Wall-side bench positioned along the center of each exhibition bay
        const benchR = PAVILION_DIMS.wallRadius - 1.15;
        const benchX = Math.sin(zone.centerAngle) * benchR;
        const benchZ = -Math.cos(zone.centerAngle) * benchR;

        // Hanging gallery zone plaque suspended from the inner pergola beam
        const signR = PAVILION_DIMS.wallRadius - 2.35;
        const signX = Math.sin(zone.centerAngle) * signR;
        const signZ = -Math.cos(zone.centerAngle) * signR;

        return (
          <group key={zone.id}>
            {/* Curved Sandstone Exhibition Wall */}
            <mesh
              position={[0, PAVILION_DIMS.wallHeight / 2, 0]}
              material={materials.sandstoneWall}
            >
              <cylinderGeometry
                args={[
                  PAVILION_DIMS.wallRadius,
                  PAVILION_DIMS.wallRadius,
                  PAVILION_DIMS.wallHeight,
                  arcSegments,
                  1,
                  true,
                  thetaStart,
                  thetaLength,
                ]}
              />
            </mesh>

            {/* Darker Sandstone Stone-Course Plinth */}
            <mesh position={[0, 0.35, 0]} material={materials.sandstoneDark}>
              <cylinderGeometry
                args={[
                  PAVILION_DIMS.wallRadius - 0.08,
                  PAVILION_DIMS.wallRadius - 0.08,
                  0.7,
                  arcSegments,
                  1,
                  true,
                  thetaStart,
                  thetaLength,
                ]}
              />
            </mesh>

            {/* Curved Timber Canopy Beams & Slatted Pergola Roof */}
            <mesh
              position={[0, PAVILION_DIMS.wallHeight + 0.15, 0]}
              material={materials.darkWalnut}
            >
              <cylinderGeometry
                args={[
                  PAVILION_DIMS.wallRadius + 0.15,
                  PAVILION_DIMS.wallRadius + 0.15,
                  0.22,
                  arcSegments,
                  1,
                  true,
                  thetaStart,
                  thetaLength,
                ]}
              />
            </mesh>
            <mesh
              position={[0, PAVILION_DIMS.wallHeight + 0.55, 0]}
              material={materials.darkWalnut}
            >
              <cylinderGeometry
                args={[
                  PAVILION_DIMS.wallRadius - 2.65,
                  PAVILION_DIMS.wallRadius - 2.65,
                  0.2,
                  arcSegments,
                  1,
                  true,
                  thetaStart,
                  thetaLength,
                ]}
              />
            </mesh>

            {/* Sweeping Slatted Timber Canopy Rafters */}
            {Array.from({ length: rafterCount }, (_, rIdx) => {
              const t = rIdx / (rafterCount - 1);
              const angle = zone.phiStart + t * thetaLength;
              const midR = PAVILION_DIMS.wallRadius - 1.25;
              const rx = Math.sin(angle) * midR;
              const rz = -Math.cos(angle) * midR;
              return (
                <mesh
                  key={`${zone.id}-rafter-${rIdx}`}
                  position={[rx, PAVILION_DIMS.wallHeight + 0.42, rz]}
                  rotation={[0.14 * Math.cos(angle), -angle, -0.14 * Math.sin(angle)]}
                  material={materials.teakWood}
                >
                  <boxGeometry args={[0.1, 0.16, 3.25]} />
                </mesh>
              );
            })}

            {/* Stone-and-Timber Piers at each end of the exhibition bay */}
            {pierAngles.map((pAngle, pIdx) => {
              const pr = PAVILION_DIMS.wallRadius - 2.65;
              const px = Math.sin(pAngle) * pr;
              const pz = -Math.cos(pAngle) * pr;
              return (
                <group
                  key={`${zone.id}-pier-${pIdx}`}
                  position={[px, 0, pz]}
                  rotation={[0, -pAngle, 0]}
                >
                  <mesh position={[0, 0.45, 0]} material={materials.sandstoneDark}>
                    <boxGeometry args={[0.56, 0.9, 0.56]} />
                  </mesh>
                  <mesh
                    position={[0, (PAVILION_DIMS.wallHeight + 0.55) / 2, 0]}
                    material={materials.teakWood}
                  >
                    <boxGeometry args={[0.36, PAVILION_DIMS.wallHeight + 0.55, 0.36]} />
                  </mesh>
                  {/* Warm Amber Wall Lantern Sconce */}
                  <mesh position={[0, 2.25, 0.21]} material={materials.amberLed}>
                    <boxGeometry args={[0.14, 0.42, 0.06]} />
                  </mesh>
                </group>
              );
            })}

            {/* Integrated Wall-Side Teak & Cushion Bench */}
            <group
              position={[benchX, 0, benchZ]}
              rotation={[0, -zone.centerAngle, 0]}
            >
              <mesh position={[0, 0.22, 0]} material={materials.darkWalnut}>
                <boxGeometry args={[2.3, 0.44, 0.72]} />
              </mesh>
              <mesh position={[0, 0.47, 0]} material={materials.teakWood}>
                <boxGeometry args={[2.42, 0.08, 0.78]} />
              </mesh>
              <mesh position={[0, 0.54, 0]} material={materials.creamCushion}>
                <boxGeometry args={[2.1, 0.08, 0.62]} />
              </mesh>
              <mesh position={[0, 0.03, 0.38]} material={materials.amberLed}>
                <boxGeometry args={[2.1, 0.04, 0.04]} />
              </mesh>
            </group>

            {/* Hanging 3D Gallery Zone Signage Plaque */}
            <group
              position={[signX, PAVILION_DIMS.wallHeight - 0.12, signZ]}
              rotation={[0, -zone.centerAngle, 0]}
            >
              {/* Suspension rods */}
              {[-0.85, 0.85].map((sx, sIdx) => (
                <mesh
                  key={`rod-${sIdx}`}
                  position={[sx, 0.42, 0]}
                  material={materials.antiqueBronze}
                >
                  <cylinderGeometry args={[0.015, 0.015, 0.6, 6]} />
                </mesh>
              ))}
              {/* Dark walnut plaque with bronze border */}
              <mesh material={materials.antiqueBronze}>
                <boxGeometry args={[2.3, 0.54, 0.08]} />
              </mesh>
              <mesh material={materials.darkWalnut}>
                <boxGeometry args={[2.22, 0.46, 0.095]} />
              </mesh>
              <Text
                position={[0, 0, 0.06]}
                fontSize={0.17}
                letterSpacing={0.12}
                color={PAVILION_PALETTE.champagneGold}
                anchorX="center"
                anchorY="middle"
              >
                {zone.label.toUpperCase()}
              </Text>
            </group>
          </group>
        );
      })}
    </group>
  );
}
