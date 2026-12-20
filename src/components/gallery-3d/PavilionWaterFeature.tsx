'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PAVILION_PALETTE } from './constants';
import type { PavilionMaterialSet } from './materials';

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createOrganicBoulderGeometry(seed = 1): THREE.BufferGeometry {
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
      const n =
        Math.sin(x * 3.1 + seed * 1.7) * 0.12 +
        Math.cos(y * 2.7 + seed * 2.3) * 0.09 +
        Math.sin(z * 3.5 + seed * 0.9) * 0.12 +
        Math.sin((x - z) * 6.2 + seed * 1.3) * 0.045;
      const s = 1 + n;
      const flatY = y < -0.25 ? -0.25 + (y + 0.25) * 0.35 : y;
      pos.setXYZ(i, x * s, flatY * s * 0.68, z * s);
      const mossPatch =
        Math.max(0, y - 0.16) * 1.38 +
        Math.sin(x * 4.5 + z * 4.1 + seed * 1.9) * 0.22;
      const mix = Math.max(0, Math.min(0.86, mossPatch));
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

function createWaterfallSheetGeometry(width: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 14, 18);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      const t = (height * 0.5 - y) / height;
      const zCurve = Math.sin(t * Math.PI * 0.68) * 0.42;
      pos.setZ(i, zCurve);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

function createLotusPetalGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([
    0, 0, 0,
    -0.024, 0.045, 0.012,
    0, 0.095, 0.004,
    0.024, 0.045, 0.012,
  ]);
  const indices = [0, 1, 2, 0, 2, 3];
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Part 3: Multi-tier natural cascading stone waterfall, shimmering reflective
 * pond with animated normal ripples, river-pebble shoreline border, mossy
 * sculpted boulders, notched lily pads, 2-tier lotus blossoms, and lanterns.
 */
export function PavilionWaterFeature({
  materials,
  isMobile,
}: {
  materials: PavilionMaterialSet;
  isMobile: boolean;
}) {
  const waterRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const rippleARef = useRef<THREE.Mesh>(null);
  const rippleBRef = useRef<THREE.Mesh>(null);
  const dropletsRef = useRef<THREE.Points>(null);
  const pebbleMeshRef = useRef<THREE.InstancedMesh>(null);

  const dropletSeeds = useMemo(() => {
    const count = isMobile ? 20 : 36;
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      seeds[i * 3] = seeded(i * 11 + 1.3);     // x offset [0..1]
      seeds[i * 3 + 1] = seeded(i * 17 + 4.7); // phase [0..1]
      seeds[i * 3 + 2] = seeded(i * 23 + 9.1); // z offset [0..1]
    }
    return { count, seeds };
  }, [isMobile]);

  const dropletGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(dropletSeeds.count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [dropletSeeds]);

  const geometries = useMemo(() => {
    const boulderA = createOrganicBoulderGeometry(1.2);
    const boulderB = createOrganicBoulderGeometry(3.8);
    const upperCascade = createWaterfallSheetGeometry(1.15, 0.98);
    const lowerCascade = createWaterfallSheetGeometry(1.62, 1.36);
    const sideCascade = createWaterfallSheetGeometry(0.62, 1.08);
    const pebbleGeo = new THREE.SphereGeometry(0.085, 8, 6);
    const lotusPetal = createLotusPetalGeometry();
    return {
      boulderA,
      boulderB,
      upperCascade,
      lowerCascade,
      sideCascade,
      pebbleGeo,
      lotusPetal,
    };
  }, []);

  const pebbleInstances = useMemo(() => {
    const count = isMobile ? 110 : 185;
    const items: Array<{
      pos: [number, number, number];
      scale: [number, number, number];
      rotY: number;
      tint: string;
    }> = [];
    const tints = ['#ede6d8', '#ddd4c3', '#cbc1ae', '#f3ede2', '#d4cbb8'];

    for (let i = 0; i < count; i += 1) {
      const t = i / count;
      const ang = -Math.PI * 0.25 + t * Math.PI * 1.45 + (seeded(i * 7) - 0.5) * 0.08;
      const ringOffset = (seeded(i * 13 + 3) - 0.5) * 0.34;
      const rx = 2.65 + ringOffset;
      const rz = 2.25 + ringOffset * 0.85;
      const px = Math.cos(ang) * rx;
      const pz = 0.2 + Math.sin(ang) * rz;
      const s = 0.72 + seeded(i * 19 + 5) * 0.58;
      items.push({
        pos: [px, 0.025, pz],
        scale: [s * 1.15, s * 0.46, s * 0.92],
        rotY: seeded(i * 29) * Math.PI * 2,
        tint: tints[i % tints.length]!,
      });
    }
    return items;
  }, [isMobile]);

  useEffect(() => {
    if (!pebbleMeshRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    pebbleInstances.forEach((p, idx) => {
      dummy.position.set(...p.pos);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(...p.scale);
      dummy.updateMatrix();
      pebbleMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      pebbleMeshRef.current!.setColorAt(idx, color.set(p.tint));
    });
    pebbleMeshRef.current.instanceMatrix.needsUpdate = true;
    if (pebbleMeshRef.current.instanceColor) {
      pebbleMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [pebbleInstances]);

  useEffect(() => {
    return () => {
      dropletGeo.dispose();
      geometries.boulderA.dispose();
      geometries.boulderB.dispose();
      geometries.upperCascade.dispose();
      geometries.lowerCascade.dispose();
      geometries.sideCascade.dispose();
      geometries.pebbleGeo.dispose();
      geometries.lotusPetal.dispose();
    };
  }, [dropletGeo, geometries]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (waterRef.current) {
      waterRef.current.position.y = 0.048 + Math.sin(t * 1.6) * 0.004;
    }
    if (materials.waterSurface.normalMap) {
      materials.waterSurface.normalMap.offset.x =
        (materials.waterSurface.normalMap.offset.x + delta * 0.032) % 1;
      materials.waterSurface.normalMap.offset.y =
        (materials.waterSurface.normalMap.offset.y - delta * 0.022 + 1) % 1;
    }
    // Positive offset.y scrolls PlaneGeometry UVs (v=1 top -> v=0 bottom) downward
    if (materials.waterfallSheet.map) {
      materials.waterfallSheet.map.offset.y =
        (materials.waterfallSheet.map.offset.y + delta * 0.95) % 1;
    }
    if (materials.waterfallSheet.alphaMap) {
      materials.waterfallSheet.alphaMap.offset.y =
        (materials.waterfallSheet.alphaMap.offset.y + delta * 0.95) % 1;
    }
    if (materials.waterfallFoamLayer.map) {
      materials.waterfallFoamLayer.map.offset.y =
        (materials.waterfallFoamLayer.map.offset.y + delta * 1.25) % 1;
    }
    if (materials.waterfallFoamLayer.alphaMap) {
      materials.waterfallFoamLayer.alphaMap.offset.y =
        (materials.waterfallFoamLayer.alphaMap.offset.y + delta * 1.25) % 1;
    }
    if (dropletsRef.current) {
      const posAttr = dropletGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dropletSeeds.count; i += 1) {
        const rx = dropletSeeds.seeds[i * 3]!;
        const phase = dropletSeeds.seeds[i * 3 + 1]!;
        const rz = dropletSeeds.seeds[i * 3 + 2]!;
        const life = (t * 0.98 + phase) % 1;
        const x = 0.15 + rx * 1.18;
        const y = 1.98 - 0.36 * life - 1.56 * life * life;
        const z = -1.72 + life * 0.78 + (rz - 0.5) * 0.28;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }
    if (foamRef.current) {
      const s = 1 + Math.sin(t * 4.4) * 0.08;
      foamRef.current.scale.set(s, 1, s);
    }
    if (rippleARef.current) {
      const phase = (t * 0.45) % 1;
      rippleARef.current.scale.setScalar(0.62 + phase * 1.28);
      (rippleARef.current.material as THREE.MeshBasicMaterial).opacity =
        (1 - phase) * 0.34;
    }
    if (rippleBRef.current) {
      const phase = (t * 0.45 + 0.5) % 1;
      rippleBRef.current.scale.setScalar(0.62 + phase * 1.28);
      (rippleBRef.current.material as THREE.MeshBasicMaterial).opacity =
        (1 - phase) * 0.28;
    }
  });

  const pondBoulders: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    alt?: boolean;
  }> = [
    { pos: [-2.2, 0.1, 1.25], scale: [0.64, 0.42, 0.54], rotY: 0.4 },
    { pos: [-1.45, 0.08, 2.22], scale: [0.52, 0.34, 0.46], rotY: 1.1, alt: true },
    { pos: [0.15, 0.09, 2.48], scale: [0.66, 0.38, 0.54], rotY: 2.2 },
    { pos: [1.65, 0.11, 1.95], scale: [0.72, 0.46, 0.6], rotY: 0.8, alt: true },
    { pos: [2.42, 0.13, 0.55], scale: [0.82, 0.56, 0.72], rotY: 1.7 },
    { pos: [2.25, 0.17, -0.92], scale: [0.9, 0.74, 0.78], rotY: 2.5, alt: true },
    { pos: [-2.0, 0.1, -0.5], scale: [0.62, 0.42, 0.52], rotY: 0.2, alt: true },
    { pos: [-1.2, 0.13, -1.75], scale: [0.76, 0.56, 0.66], rotY: 1.9 },
  ];

  // Two-flank rocky gorge + back spillway weir with an open central channel
  // so the waterfall cascades cleanly over the back ledge without intersecting boulders.
  const rockeryMound: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    alt?: boolean;
  }> = [
    // Left flank (base -> mid -> upper framing)
    { pos: [-0.85, 0.22, -1.85], scale: [0.92, 0.88, 0.85], rotY: 0.5 },
    { pos: [-0.55, 0.72, -2.05], scale: [0.82, 0.82, 0.78], rotY: 2.1, alt: true },
    { pos: [-0.35, 1.28, -2.22], scale: [0.74, 0.68, 0.72], rotY: 1.2 },
    // Right flank (base -> mid -> upper framing)
    { pos: [2.05, 0.24, -1.45], scale: [0.98, 0.96, 0.88], rotY: 1.4, alt: true },
    { pos: [1.85, 0.82, -1.78], scale: [0.86, 0.86, 0.82], rotY: 2.7 },
    { pos: [1.58, 1.38, -2.05], scale: [0.78, 0.72, 0.75], rotY: 0.9, alt: true },
    // Back spillway weir & crest (seated behind the water sheets)
    { pos: [0.65, 0.28, -2.55], scale: [1.45, 1.15, 0.62], rotY: 0.3, alt: true },
    { pos: [0.58, 1.28, -2.44], scale: [1.22, 0.82, 0.56], rotY: 1.6 },
    { pos: [0.55, 1.84, -2.54], scale: [0.95, 0.48, 0.5], rotY: 2.4, alt: true },
  ];

  const lilyPads: Array<{ pos: [number, number]; scale: number; hasLotus?: boolean }> = [
    { pos: [-0.92, 0.85], scale: 0.34, hasLotus: true },
    { pos: [-0.28, 1.32], scale: 0.27 },
    { pos: [0.58, 1.02], scale: 0.36, hasLotus: true },
    { pos: [1.12, 0.38], scale: 0.29 },
    { pos: [-0.58, -0.18], scale: 0.31, hasLotus: true },
    { pos: [0.22, -0.58], scale: 0.25 },
    { pos: [-1.25, 0.15], scale: 0.26 },
  ];

  const lanternPositions: Array<[number, number]> = [
    [-2.94, 16.0],
    [2.94, 16.0],
    [-2.74, 10.6],
    [2.74, 10.6],
  ];

  return (
    <group>
      {/* 1. Multi-Tier Natural-Stone Pond & Cascading Waterfall */}
      <group position={[9.55, 0, 14.45]}>
        {/* Natural soil/pebble shoreline transition */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.004, 0.2]}
          scale={[1.24, 1.04, 1]}
          material={materials.gardenGround}
        >
          <circleGeometry args={[2.88, isMobile ? 28 : 44]} />
        </mesh>

        {/* Recessed natural stone pond bed */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0.2]}
          scale={[1.18, 0.98, 1]}
          material={materials.darkWalnut}
        >
          <circleGeometry args={[2.48, isMobile ? 28 : 44]} />
        </mesh>

        {/* Shimmering reflective water surface with animated normal ripples */}
        <mesh
          ref={waterRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.048, 0.2]}
          scale={[1.16, 0.96, 1]}
          material={materials.waterSurface}
        >
          <circleGeometry args={[2.42, isMobile ? 28 : 44]} />
        </mesh>

        {/* Smooth Cream River Pebble Border (1 InstancedMesh draw call) */}
        <instancedMesh
          ref={pebbleMeshRef}
          args={[geometries.pebbleGeo, materials.riverPebble, pebbleInstances.length]}
        />

        {pondBoulders.map((b, idx) => (
          <mesh
            key={`pond-boulder-${idx}`}
            position={b.pos}
            scale={b.scale}
            rotation={[0, b.rotY, 0]}
            geometry={b.alt ? geometries.boulderB : geometries.boulderA}
            material={materials.mossRock}
          />
        ))}

        {rockeryMound.map((b, idx) => (
          <mesh
            key={`rockery-${idx}`}
            position={b.pos}
            scale={b.scale}
            rotation={[0, b.rotY, 0]}
            geometry={b.alt ? geometries.boulderB : geometries.boulderA}
            material={materials.mossRock}
          />
        ))}

        {/* Multi-Layer Cascading Water Sheets flowing through the open central rock channel */}
        <mesh
          position={[0.62, 1.56, -1.76]}
          rotation={[0.1, -0.48, 0]}
          geometry={geometries.upperCascade}
          material={materials.waterfallSheet}
        />
        <mesh
          position={[0.56, 0.68, -1.38]}
          rotation={[0.08, -0.48, 0]}
          geometry={geometries.lowerCascade}
          material={materials.waterfallSheet}
        />
        <mesh
          position={[0.58, 0.7, -1.34]}
          rotation={[0.08, -0.48, 0]}
          geometry={geometries.lowerCascade}
          material={materials.waterfallFoamLayer}
        />
        <mesh
          position={[1.18, 0.62, -1.28]}
          rotation={[0.08, -0.52, 0]}
          geometry={geometries.sideCascade}
          material={materials.waterfallSheet}
        />

        {/* Downward Gravity-Driven Water Droplets */}
        <points ref={dropletsRef} geometry={dropletGeo}>
          <pointsMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            size={0.082}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </points>

        {/* Frothy Splash Foam & Expanding Ripple Rings */}
        <mesh
          ref={foamRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.5, 0.058, -0.96]}
        >
          <circleGeometry args={[0.82, 24]} />
          <meshBasicMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            transparent
            opacity={0.54}
          />
        </mesh>
        <mesh
          ref={rippleARef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.5, 0.055, -0.88]}
        >
          <ringGeometry args={[0.72, 0.8, 28]} />
          <meshBasicMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            transparent
            opacity={0.32}
          />
        </mesh>
        <mesh
          ref={rippleBRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.5, 0.055, -0.88]}
        >
          <ringGeometry args={[0.72, 0.8, 28]} />
          <meshBasicMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            transparent
            opacity={0.26}
          />
        </mesh>

        {/* Notched Lily Pads & 2-Tier Sculpted Lotus Flowers */}
        {lilyPads.map((lp, idx) => (
          <group key={`lily-${idx}`} position={[lp.pos[0], 0.056, lp.pos[1]]}>
            <mesh rotation={[-Math.PI / 2, 0, idx * 1.1]} material={materials.lilyPad}>
              <circleGeometry args={[lp.scale, 18, 0, Math.PI * 1.82]} />
            </mesh>
            {lp.hasLotus ? (
              <group position={[0, 0.022, 0]}>
                {[0, 1, 2, 3, 4, 5].map((pIdx) => {
                  const ang = (pIdx / 6) * Math.PI * 2;
                  return (
                    <mesh
                      key={`petal-outer-${pIdx}`}
                      position={[Math.sin(ang) * 0.036, 0.008, Math.cos(ang) * 0.036]}
                      rotation={[0.78, ang, 0]}
                      geometry={geometries.lotusPetal}
                      material={materials.lotusPink}
                    />
                  );
                })}
                {[0, 1, 2, 3, 4].map((pIdx) => {
                  const ang = (pIdx / 5) * Math.PI * 2 + 0.3;
                  return (
                    <mesh
                      key={`petal-inner-${pIdx}`}
                      position={[Math.sin(ang) * 0.02, 0.015, Math.cos(ang) * 0.02]}
                      scale={0.78}
                      rotation={[0.38, ang, 0]}
                      geometry={geometries.lotusPetal}
                      material={materials.lotusPink}
                    />
                  );
                })}
                <mesh position={[0, 0.032, 0]} material={materials.amberLed}>
                  <sphereGeometry args={[0.024, 8, 8]} />
                </mesh>
              </group>
            ) : null}
          </group>
        ))}
      </group>

      {/* 2. Warm Pathway Bollard Lanterns */}
      {lanternPositions.map(([lx, lz], idx) => (
        <group key={`pathway-lantern-${idx}`} position={[lx, 0, lz]}>
          {/* Stepped sandstone plinth & bronze collar */}
          <mesh position={[0, 0.035, 0]} material={materials.entranceSandstone}>
            <boxGeometry args={[0.32, 0.07, 0.32]} />
          </mesh>
          <mesh position={[0, 0.085, 0]} material={materials.entranceBronze}>
            <boxGeometry args={[0.25, 0.03, 0.25]} />
          </mesh>
          {/* Warm frosted amber diffuser */}
          <mesh position={[0, 0.29, 0]} material={materials.entranceLanternGlow}>
            <boxGeometry args={[0.15, 0.36, 0.15]} />
          </mesh>
          {/* Stepped walnut & bronze lantern roof */}
          <mesh position={[0, 0.49, 0]} material={materials.entranceWalnut}>
            <boxGeometry args={[0.26, 0.045, 0.26]} />
          </mesh>
          <mesh position={[0, 0.525, 0]} material={materials.entranceBronze}>
            <boxGeometry args={[0.18, 0.025, 0.18]} />
          </mesh>
          {[
            [-0.095, -0.095],
            [0.095, -0.095],
            [-0.095, 0.095],
            [0.095, 0.095],
          ].map(([px, pz], pIdx) => (
            <mesh
              key={`post-${pIdx}`}
              position={[px!, 0.29, pz!]}
              material={materials.entranceBronze}
            >
              <boxGeometry args={[0.026, 0.38, 0.026]} />
            </mesh>
          ))}
          {!isMobile && idx < 2 ? (
            <pointLight
              position={[0, 0.35, 0]}
              intensity={1.55}
              distance={5.2}
              decay={2}
              color="#ffd08a"
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}
