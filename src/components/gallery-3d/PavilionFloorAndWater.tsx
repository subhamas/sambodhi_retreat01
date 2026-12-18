'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { PAVILION_DIMS } from './constants';
import type { PavilionMaterialSet } from './materials';

const WALKWAY_THETA_START = -Math.PI * 0.14;
const WALKWAY_THETA_LENGTH = Math.PI * 1.28;
const CONNECTOR_ANGLES = [-Math.PI * 0.44, 0, Math.PI * 0.44] as const;
const STONE_TILE_METERS = 5.2;

/**
 * Projects world-space XZ coordinates onto UVs so adjacent and overlapping
 * stone geometries (plaza, connectors, curved walkway, promenade) share one
 * continuous, seam-free sandstone paver scale.
 */
function withWorldPlanarUVs(
  geometry: THREE.BufferGeometry,
  metersPerTile = STONE_TILE_METERS,
  transform?: { pos?: [number, number, number]; rotY?: number }
): THREE.BufferGeometry {
  geometry.rotateX(-Math.PI / 2);
  const posAttr = geometry.attributes.position;
  const uvAttr = geometry.attributes.uv;
  if (!posAttr || !uvAttr) return geometry;

  const cosR = transform?.rotY ? Math.cos(transform.rotY) : 1;
  const sinR = transform?.rotY ? Math.sin(transform.rotY) : 0;
  const ox = transform?.pos?.[0] ?? 0;
  const oz = transform?.pos?.[2] ?? 0;

  for (let i = 0; i < posAttr.count; i += 1) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const wx = lx * cosR + lz * sinR + ox;
    const wz = -lx * sinR + lz * cosR + oz;
    uvAttr.setXY(i, wx / metersPerTile, wz / metersPerTile);
  }
  uvAttr.needsUpdate = true;
  return geometry;
}

/**
 * Part 1: Ground and environment foundation only.
 * Continuous natural lawn/earth estate ground stretching to the horizon,
 * natural loamy soil/compacted gravel borders tucked cleanly along paved edges
 * (no floating circular platform), irregular sandstone paving, understated
 * cream & bronze inlays, and subtle recessed warm amber edge lighting.
 */
export function PavilionFloorAndWater({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const segs = isMobile ? 56 : 96;
  const {
    gardenRadius,
    plazaRadius,
    walkwayInnerRadius,
    walkwayOuterRadius,
    promenadeHalfWidth,
    centerPlinthRadius,
  } = PAVILION_DIMS;

  const geometries = useMemo(() => {
    const plaza = withWorldPlanarUVs(new THREE.CircleGeometry(plazaRadius, segs));

    const walkway = withWorldPlanarUVs(
      new THREE.RingGeometry(
        walkwayInnerRadius,
        walkwayOuterRadius,
        segs,
        1,
        WALKWAY_THETA_START,
        WALKWAY_THETA_LENGTH
      )
    );

    const pShape = new THREE.Shape();
    const zStart = 4.5;
    const zEnd = 23.2;
    const hwNear = promenadeHalfWidth + 0.72;
    const hwFar = promenadeHalfWidth;
    pShape.moveTo(-hwNear, -zStart);
    pShape.quadraticCurveTo(-hwFar - 0.12, -(zStart + zEnd) * 0.48, -hwFar, -zEnd);
    pShape.lineTo(hwFar, -zEnd);
    pShape.quadraticCurveTo(hwFar + 0.12, -(zStart + zEnd) * 0.48, hwNear, -zStart);
    pShape.closePath();
    const promenade = withWorldPlanarUVs(new THREE.ShapeGeometry(pShape));

    // Compacted soil/gravel shoulder tucked tightly around the promenade
    const sbShape = new THREE.Shape();
    const sbStart = 4.4;
    const sbEnd = 23.6;
    const sbNear = promenadeHalfWidth + 1.02;
    const sbFar = promenadeHalfWidth + 0.34;
    sbShape.moveTo(-sbNear, -sbStart);
    sbShape.quadraticCurveTo(
      -sbFar - 0.14,
      -(sbStart + sbEnd) * 0.48,
      -sbFar,
      -sbEnd
    );
    sbShape.lineTo(sbFar, -sbEnd);
    sbShape.quadraticCurveTo(
      sbFar + 0.14,
      -(sbStart + sbEnd) * 0.48,
      sbNear,
      -sbStart
    );
    sbShape.closePath();
    const promenadeShoulder = withWorldPlanarUVs(new THREE.ShapeGeometry(sbShape));

    const startR = plazaRadius - 0.28;
    const endR = walkwayInnerRadius + 0.28;
    const midR = (startR + endR) * 0.5;
    const radialLen = endR - startR;

    const connectors = CONNECTOR_ANGLES.map((phi) =>
      withWorldPlanarUVs(
        new THREE.PlaneGeometry(2.35, radialLen),
        STONE_TILE_METERS,
        {
          pos: [Math.sin(phi) * midR, 0, -Math.cos(phi) * midR],
          rotY: -phi,
        }
      )
    );

    return {
      plaza,
      walkway,
      promenade,
      promenadeShoulder,
      connectors,
      midR,
      radialLen,
    };
  }, [
    plazaRadius,
    walkwayInnerRadius,
    walkwayOuterRadius,
    promenadeHalfWidth,
    segs,
  ]);

  useEffect(() => {
    return () => {
      geometries.plaza.dispose();
      geometries.walkway.dispose();
      geometries.promenade.dispose();
      geometries.promenadeShoulder.dispose();
      geometries.connectors.forEach((g) => g.dispose());
    };
  }, [geometries]);

  return (
    <group>
      {/* 1. Continuous Natural Estate Lawn & Horizon Ground (no floating platform) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.015, 0]}
        material={materials.gardenLawn}
      >
        <circleGeometry args={[gardenRadius, segs]} />
      </mesh>

      {/* Organic Loamy Soil Transition Borders hugging paved footprints */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.004, 0]}
        material={materials.gardenGround}
      >
        <ringGeometry args={[plazaRadius - 0.1, plazaRadius + 0.48, segs]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.004, 0]}
        material={materials.gardenGround}
      >
        <ringGeometry
          args={[
            walkwayInnerRadius - 0.44,
            walkwayOuterRadius + 0.52,
            segs,
            1,
            WALKWAY_THETA_START - 0.03,
            WALKWAY_THETA_LENGTH + 0.06,
          ]}
        />
      </mesh>
      <mesh
        position={[0, -0.004, 0]}
        geometry={geometries.promenadeShoulder}
        material={materials.gardenGround}
      />

      {/* Compacted Stone/Gravel Shoulder beneath Paving Edges (zero black seams) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 0]}
        material={materials.subBaseStone}
      >
        <circleGeometry args={[plazaRadius + 0.18, segs]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 0]}
        material={materials.subBaseStone}
      >
        <ringGeometry
          args={[
            walkwayInnerRadius - 0.18,
            walkwayOuterRadius + 0.2,
            segs,
            1,
            WALKWAY_THETA_START - 0.015,
            WALKWAY_THETA_LENGTH + 0.03,
          ]}
        />
      </mesh>

      {/* 2. Central Circular Flagstone Plaza */}
      <mesh
        position={[0, 0.014, 0]}
        geometry={geometries.plaza}
        material={materials.flagstoneFloor}
      />

      {/* Understated Concentric Cream-Sandstone & Hairline Bronze Inlays */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.015, 0]}
        material={materials.sandstoneWall}
      >
        <ringGeometry args={[4.05, 4.18, segs]} />
      </mesh>
      {[2.85, 4.05, 4.18, plazaRadius - 0.09].map((r, idx) => (
        <mesh
          key={`plaza-brass-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.0162, 0]}
          material={materials.antiqueBronze}
        >
          <ringGeometry args={[r, r + 0.022, segs]} />
        </mesh>
      ))}

      {/* Subtle Low Sandstone Perimeter Curb around Central Plaza */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.0165, 0]}
        material={materials.sandstoneDark}
      >
        <ringGeometry args={[plazaRadius - 0.03, plazaRadius + 0.06, segs]} />
      </mesh>

      {/* Refined Low Stepped Sandstone Center Plinth (for Part 4 pavilion/tree) */}
      <mesh position={[0, 0.045, 0]} material={materials.sandstoneWall}>
        <cylinderGeometry
          args={[centerPlinthRadius, centerPlinthRadius + 0.1, 0.07, segs]}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.082, 0]}
        material={materials.antiqueBronze}
      >
        <ringGeometry args={[centerPlinthRadius - 0.035, centerPlinthRadius, segs]} />
      </mesh>

      {/* 3. Curved Outer Exhibition Walkway Loop (-Z and ±X wings) */}
      <mesh
        position={[0, 0.014, 0]}
        geometry={geometries.walkway}
        material={materials.flagstoneFloor}
      />

      {/* Thin Natural Sandstone Curbs along Curved Walkway */}
      {[walkwayInnerRadius - 0.075, walkwayOuterRadius].map((r, idx) => (
        <mesh
          key={`walkway-curb-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.0165, 0]}
          material={materials.sandstoneDark}
        >
          <ringGeometry
            args={[r, r + 0.075, segs, 1, WALKWAY_THETA_START, WALKWAY_THETA_LENGTH]}
          />
        </mesh>
      ))}

      {/* Subtle Recessed Warm Amber LED Hairline Strips along Curved Walkway */}
      {[walkwayInnerRadius + 0.02, walkwayOuterRadius - 0.045].map((r, idx) => (
        <mesh
          key={`walkway-led-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.0175, 0]}
          material={materials.amberLed}
        >
          <ringGeometry
            args={[r, r + 0.026, segs, 1, WALKWAY_THETA_START, WALKWAY_THETA_LENGTH]}
          />
        </mesh>
      ))}

      {/* 4. Radial Flagstone Connector Paths (flush overlap with Plaza and Outer Walkway) */}
      {CONNECTOR_ANGLES.map((phi, idx) => {
        const { midR, radialLen } = geometries;
        return (
          <group
            key={`connector-${idx}`}
            position={[Math.sin(phi) * midR, 0, -Math.cos(phi) * midR]}
            rotation={[0, -phi, 0]}
          >
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, -0.004, 0]}
              material={materials.gardenGround}
            >
              <planeGeometry args={[3.15, radialLen - 0.4]} />
            </mesh>
            <mesh
              position={[0, 0.015, 0]}
              geometry={geometries.connectors[idx]}
              material={materials.flagstoneFloor}
            />
            {[-1.2, 1.2].map((x, sIdx) => (
              <mesh
                key={`connector-curb-${sIdx}`}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[x, 0.017, 0]}
                material={materials.sandstoneDark}
              >
                <planeGeometry args={[0.075, radialLen - 0.35]} />
              </mesh>
            ))}
            {[-1.13, 1.13].map((x, sIdx) => (
              <mesh
                key={`connector-led-${sIdx}`}
                position={[x, 0.0175, 0]}
                material={materials.amberLed}
              >
                <boxGeometry args={[0.026, 0.008, radialLen - 0.45]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* 5. Entrance Approach Flagstone Promenade (+Z, flush with Central Plaza) */}
      <mesh
        position={[0, 0.014, 0]}
        geometry={geometries.promenade}
        material={materials.flagstoneFloor}
      />

      {/* Sandstone Curbs & Subtle Amber Edge Strips along Entrance Promenade */}
      {[-promenadeHalfWidth - 0.04, promenadeHalfWidth + 0.04].map((x, idx) => (
        <mesh
          key={`promenade-curb-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, 0.0165, 14.3]}
          material={materials.sandstoneDark}
        >
          <planeGeometry args={[0.08, 17.6]} />
        </mesh>
      ))}
      {[-promenadeHalfWidth + 0.03, promenadeHalfWidth - 0.03].map((x, idx) => (
        <mesh
          key={`promenade-led-${idx}`}
          position={[x, 0.0175, 14.3]}
          material={materials.amberLed}
        >
          <boxGeometry args={[0.026, 0.008, 17.4]} />
        </mesh>
      ))}
    </group>
  );
}
