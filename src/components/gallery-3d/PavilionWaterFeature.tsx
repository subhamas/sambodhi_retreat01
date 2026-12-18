'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PAVILION_PALETTE } from './constants';
import type { PavilionMaterialSet } from './materials';

function createOrganicBoulderGeometry(seed = 1): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        Math.sin(x * 3.1 + seed * 1.7) * 0.14 +
        Math.cos(y * 2.7 + seed * 2.3) * 0.1 +
        Math.sin(z * 3.5 + seed * 0.9) * 0.14;
      const s = 1 + n;
      pos.setXYZ(i, x * s, y * s * 0.7, z * s);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

function createWaterfallSheetGeometry(width: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 10, 14);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      const t = (height * 0.5 - y) / height;
      const zCurve = Math.sin(t * Math.PI * 0.68) * 0.36;
      pos.setZ(i, zCurve);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

/**
 * Part 3B: Multi-tier natural cascading stone waterfall, shallow reflective
 * pond with expanding subtle ripple rings, river-stone shoreline transition,
 * notched lily pads, multi-petal lotus blossoms, and warm pathway lanterns.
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

  const dropletSeeds = useMemo(() => {
    const count = isMobile ? 16 : 28;
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const s1 = Math.sin(i * 12.9898 + 1.3) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 4.7) * 43758.5453;
      const s3 = Math.sin(i * 39.425 + 9.1) * 43758.5453;
      seeds[i * 3] = s1 - Math.floor(s1);     // x offset [0..1]
      seeds[i * 3 + 1] = s2 - Math.floor(s2); // phase [0..1]
      seeds[i * 3 + 2] = s3 - Math.floor(s3); // z offset [0..1]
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
    const upperCascade = createWaterfallSheetGeometry(0.95, 0.95);
    const lowerCascade = createWaterfallSheetGeometry(1.42, 1.32);
    const sideCascade = createWaterfallSheetGeometry(0.55, 1.05);
    return { boulderA, boulderB, upperCascade, lowerCascade, sideCascade };
  }, []);

  useEffect(() => {
    return () => {
      dropletGeo.dispose();
      geometries.boulderA.dispose();
      geometries.boulderB.dispose();
      geometries.upperCascade.dispose();
      geometries.lowerCascade.dispose();
      geometries.sideCascade.dispose();
    };
  }, [dropletGeo, geometries]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (waterRef.current) {
      waterRef.current.position.y = 0.048 + Math.sin(t * 1.6) * 0.004;
    }
    // Positive offset.y scrolls PlaneGeometry UVs (v=1 top -> v=0 bottom) downward
    if (materials.waterfallSheet.map) {
      materials.waterfallSheet.map.offset.y =
        (materials.waterfallSheet.map.offset.y + delta * 0.9) % 1;
    }
    if (materials.waterfallSheet.alphaMap) {
      materials.waterfallSheet.alphaMap.offset.y =
        (materials.waterfallSheet.alphaMap.offset.y + delta * 0.9) % 1;
    }
    if (dropletsRef.current) {
      const posAttr = dropletGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dropletSeeds.count; i += 1) {
        const rx = dropletSeeds.seeds[i * 3]!;
        const phase = dropletSeeds.seeds[i * 3 + 1]!;
        const rz = dropletSeeds.seeds[i * 3 + 2]!;
        const life = (t * 0.95 + phase) % 1;
        // Parabolic downward gravity trajectory from upper cascade (y=1.95) to pond (y=0.06)
        const x = 0.4 + rx * 0.95;
        const y = 1.95 - 0.35 * life - 1.54 * life * life;
        const z = -1.75 + life * 0.72 + (rz - 0.5) * 0.25;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }
    if (foamRef.current) {
      const s = 1 + Math.sin(t * 4.2) * 0.07;
      foamRef.current.scale.set(s, 1, s);
    }
    if (rippleARef.current) {
      const phase = (t * 0.45) % 1;
      rippleARef.current.scale.setScalar(0.6 + phase * 1.15);
      (rippleARef.current.material as THREE.MeshBasicMaterial).opacity =
        (1 - phase) * 0.32;
    }
    if (rippleBRef.current) {
      const phase = (t * 0.45 + 0.5) % 1;
      rippleBRef.current.scale.setScalar(0.6 + phase * 1.15);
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
    { pos: [-2.1, 0.2, 1.3], scale: [0.68, 0.48, 0.56], rotY: 0.4 },
    { pos: [-1.4, 0.17, 2.2], scale: [0.55, 0.4, 0.48], rotY: 1.1, alt: true },
    { pos: [0.1, 0.18, 2.45], scale: [0.72, 0.45, 0.58], rotY: 2.2 },
    { pos: [1.55, 0.22, 1.9], scale: [0.78, 0.54, 0.65], rotY: 0.8, alt: true },
    { pos: [2.35, 0.34, 0.55], scale: [0.88, 0.7, 0.76], rotY: 1.7 },
    { pos: [2.15, 0.48, -0.95], scale: [0.95, 0.82, 0.82], rotY: 2.5, alt: true },
    { pos: [-1.95, 0.18, -0.45], scale: [0.62, 0.44, 0.52], rotY: 0.2, alt: true },
    { pos: [-1.15, 0.26, -1.75], scale: [0.75, 0.56, 0.64], rotY: 1.9 },
  ];

  const rockeryMound: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rotY: number;
    alt?: boolean;
  }> = [
    { pos: [0.75, 0.55, -2.15], scale: [1.15, 0.92, 0.92], rotY: 0.5 },
    { pos: [1.75, 0.72, -1.85], scale: [1.05, 1.08, 0.95], rotY: 1.4, alt: true },
    { pos: [0.15, 0.98, -2.35], scale: [0.92, 0.86, 0.85], rotY: 2.1, alt: true },
    { pos: [1.25, 1.42, -2.15], scale: [1.18, 0.95, 0.98], rotY: 0.9 },
    { pos: [0.55, 1.82, -2.25], scale: [0.88, 0.62, 0.82], rotY: 1.8, alt: true },
    { pos: [1.95, 1.12, -1.45], scale: [0.85, 0.8, 0.78], rotY: 2.7 },
  ];

  const lilyPads: Array<{ pos: [number, number]; scale: number; hasLotus?: boolean }> = [
    { pos: [-0.82, 0.85], scale: 0.32, hasLotus: true },
    { pos: [-0.25, 1.25], scale: 0.26 },
    { pos: [0.55, 0.95], scale: 0.35, hasLotus: true },
    { pos: [1.05, 0.35], scale: 0.28 },
    { pos: [-0.55, -0.15], scale: 0.3, hasLotus: true },
    { pos: [0.25, -0.55], scale: 0.24 },
  ];

  const lanternPositions: Array<[number, number]> = [
    [-2.82, 16.0],
    [2.82, 16.0],
    [-2.74, 10.6],
    [2.74, 10.6],
  ];

  return (
    <group>
      {/* 1. Multi-Tier Natural-Stone Pond & Cascading Waterfall */}
      <group position={[8.65, 0, 14.25]}>
        {/* Natural soil/pebble shoreline transition */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.004, 0.2]}
          scale={[1.22, 1.02, 1]}
          material={materials.gardenGround}
        >
          <circleGeometry args={[2.75, isMobile ? 28 : 44]} />
        </mesh>

        {/* Recessed natural stone pond bed */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0.2]}
          scale={[1.15, 0.95, 1]}
          material={materials.darkWalnut}
        >
          <circleGeometry args={[2.35, isMobile ? 28 : 44]} />
        </mesh>

        {/* Reflective water surface */}
        <mesh
          ref={waterRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.048, 0.2]}
          scale={[1.12, 0.92, 1]}
          material={materials.waterSurface}
        >
          <circleGeometry args={[2.25, isMobile ? 28 : 44]} />
        </mesh>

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

        {/* 3-Ribbon Cascading Water Sheets */}
        <mesh
          position={[0.92, 1.56, -1.78]}
          rotation={[0.1, -0.35, 0]}
          geometry={geometries.upperCascade}
          material={materials.waterfallSheet}
        />
        <mesh
          position={[0.8, 0.68, -1.42]}
          rotation={[0.08, -0.35, 0]}
          geometry={geometries.lowerCascade}
          material={materials.waterfallSheet}
        />
        <mesh
          position={[1.45, 0.62, -1.25]}
          rotation={[0.08, -0.45, 0]}
          geometry={geometries.sideCascade}
          material={materials.waterfallSheet}
        />

        {/* Downward Gravity-Driven Water Droplets */}
        <points ref={dropletsRef} geometry={dropletGeo}>
          <pointsMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            size={0.075}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </points>

        {/* Frothy Splash Foam & Expanding Ripple Rings */}
        <mesh
          ref={foamRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.68, 0.056, -1.02]}
        >
          <circleGeometry args={[0.72, 20]} />
          <meshBasicMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            transparent
            opacity={0.48}
          />
        </mesh>
        <mesh
          ref={rippleARef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.68, 0.054, -0.95]}
        >
          <ringGeometry args={[0.7, 0.78, 24]} />
          <meshBasicMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            transparent
            opacity={0.28}
          />
        </mesh>
        <mesh
          ref={rippleBRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.68, 0.054, -0.95]}
        >
          <ringGeometry args={[0.7, 0.78, 24]} />
          <meshBasicMaterial
            color={PAVILION_PALETTE.waterfallFoam}
            transparent
            opacity={0.24}
          />
        </mesh>

        {/* Notched Lily Pads & Multi-Petal Lotus Flowers */}
        {lilyPads.map((lp, idx) => (
          <group key={`lily-${idx}`} position={[lp.pos[0], 0.055, lp.pos[1]]}>
            <mesh rotation={[-Math.PI / 2, 0, idx * 1.1]} material={materials.lilyPad}>
              <circleGeometry args={[lp.scale, 16, 0, Math.PI * 1.82]} />
            </mesh>
            {lp.hasLotus ? (
              <group position={[0, 0.025, 0]}>
                {[0, 1, 2, 3, 4, 5].map((pIdx) => {
                  const ang = (pIdx / 6) * Math.PI * 2;
                  return (
                    <mesh
                      key={`petal-${pIdx}`}
                      position={[Math.sin(ang) * 0.045, 0.02, Math.cos(ang) * 0.045]}
                      rotation={[0.55, ang, 0]}
                      material={materials.lotusPink}
                    >
                      <boxGeometry args={[0.045, 0.085, 0.014]} />
                    </mesh>
                  );
                })}
                <mesh position={[0, 0.035, 0]} material={materials.amberLed}>
                  <sphereGeometry args={[0.025, 8, 8]} />
                </mesh>
              </group>
            ) : null}
          </group>
        ))}
      </group>

      {/* 2. Warm Pathway Bollard Lanterns */}
      {lanternPositions.map(([lx, lz], idx) => (
        <group key={`pathway-lantern-${idx}`} position={[lx, 0, lz]}>
          <mesh position={[0, 0.04, 0]} material={materials.darkWalnut}>
            <boxGeometry args={[0.3, 0.08, 0.3]} />
          </mesh>
          <mesh position={[0, 0.28, 0]} material={materials.amberLed}>
            <boxGeometry args={[0.17, 0.38, 0.17]} />
          </mesh>
          <mesh position={[0, 0.49, 0]} material={materials.darkWalnut}>
            <boxGeometry args={[0.26, 0.06, 0.26]} />
          </mesh>
          {[
            [-0.095, -0.095],
            [0.095, -0.095],
            [-0.095, 0.095],
            [0.095, 0.095],
          ].map(([px, pz], pIdx) => (
            <mesh
              key={`post-${pIdx}`}
              position={[px!, 0.28, pz!]}
              material={materials.darkWalnut}
            >
              <boxGeometry args={[0.03, 0.4, 0.03]} />
            </mesh>
          ))}
          {!isMobile && idx < 2 ? (
            <pointLight
              position={[0, 0.35, 0]}
              intensity={1.8}
              distance={5.5}
              decay={2}
              color="#ffd28a"
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}
