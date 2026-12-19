'use client';

import { Environment, Lightformer } from '@react-three/drei';
import { EXHIBITION_ZONES, PAVILION_DIMS, PAVILION_PALETTE } from './constants';

export function PavilionLighting({ isMobile }: { isMobile: boolean }) {
  return (
    <>
      {/* Procedural Golden-Hour IBL Environment for realistic PBR reflections on stone, teak, bronze & water */}
      <Environment resolution={isMobile ? 128 : 256} frames={1}>
        <Lightformer
          form="ring"
          intensity={2.6}
          color="#fff1d6"
          scale={[24, 24, 1]}
          position={[0, 16, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#b8d8f0"
          scale={[32, 10, 1]}
          position={[0, 10, -18]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#ffd194"
          scale={[24, 6, 1]}
          position={[12, 6, 18]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#8fb6a6"
          scale={[28, 8, 1]}
          position={[-14, 7, -14]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={0.7}
          color="#5c4a35"
          scale={[20, 20, 1]}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <ambientLight intensity={0.54} color={PAVILION_PALETTE.ambientSky} />

      <hemisphereLight
        args={['#dcebf5', '#524e3b', 0.85]}
      />

      {/* Warm golden-hour directional sunlight */}
      <directionalLight
        position={[16, 15, 18]}
        intensity={1.75}
        color="#ffedd1"
      />

      {/* Soft cool sky fill */}
      <directionalLight
        position={[-14, 10, -12]}
        intensity={0.55}
        color="#c2dcd4"
      />

      {/* Warm entrance sign-wall & gateway accent wash */}
      <pointLight
        position={[3.5, 3.2, PAVILION_DIMS.entranceZ + 2.4]}
        intensity={7.5}
        distance={14}
        decay={2}
        color="#ffdca3"
      />

      {/* Warm waterfall & pond rockery uplight */}
      <pointLight
        position={[8.9, 1.35, 13.1]}
        intensity={4.2}
        distance={10}
        decay={2}
        color="#ffd596"
      />

      {/* Warm waterfall & lotus pond rockery uplight */}
      <pointLight
        position={[8.8, 1.05, 13.1]}
        intensity={4.2}
        distance={9}
        decay={2}
        color="#ffd38e"
      />

      {/* Central tree & seating uplight */}
      <pointLight
        position={[0, 2.2, 0]}
        intensity={6.5}
        distance={11}
        decay={2}
        color="#ffd594"
      />

      {/* Warm architectural bay wash lights */}
      {EXHIBITION_ZONES.filter((_, idx) => (isMobile ? idx % 2 === 0 : true)).map(
        (zone) => {
          const r = PAVILION_DIMS.wallRadius - 2.3;
          const x = Math.sin(zone.centerAngle) * r;
          const z = -Math.cos(zone.centerAngle) * r;
          return (
            <pointLight
              key={zone.id}
              position={[x, 3.5, z]}
              intensity={6.0}
              distance={11}
              decay={2}
              color="#ffe0ad"
            />
          );
        }
      )}
    </>
  );
}
