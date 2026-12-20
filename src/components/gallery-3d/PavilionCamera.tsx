'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_START, type CameraPreset } from './constants';

export interface CameraOrbitTarget {
  preset: CameraPreset;
  yawOffset: number;
}

function segmentPassesNearCenter(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minRadius: number
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.0001) return false;
  const t = Math.max(0, Math.min(1, -(ax * dx + az * dz) / lenSq));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return cx * cx + cz * cz < minRadius * minRadius;
}

export function PavilionCamera({
  targetRef,
  isMobile,
}: {
  targetRef: { readonly current: CameraOrbitTarget };
  isMobile: boolean;
}) {
  const { camera } = useThree();
  const currentPos = useRef(new THREE.Vector3(...CAMERA_START.position));
  const currentLook = useRef(new THREE.Vector3(...CAMERA_START.lookAt));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const currentYaw = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-(isMobile ? 6.2 : 5.6) * dt);
    const { preset, yawOffset } = targetRef.current;

    currentYaw.current += (yawOffset - currentYaw.current) * smooth;

    desiredPos.current.set(...preset.position);
    desiredLook.current.set(...preset.lookAt);

    // Apply horizontal look-around offset relative to current camera position
    if (Math.abs(currentYaw.current) > 0.0001) {
      const offset = desiredLook.current.clone().sub(desiredPos.current);
      offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, currentYaw.current);
      desiredLook.current.copy(desiredPos.current).add(offset);
    }

    const curR = Math.hypot(currentPos.current.x, currentPos.current.z);
    const desR = Math.hypot(desiredPos.current.x, desiredPos.current.z);

    // Orbit smoothly around the central tree/planter rather than clipping through it
    if (
      currentPos.current.y < 6.0 &&
      desiredPos.current.y < 6.0 &&
      curR > 3.2 &&
      desR > 3.2 &&
      segmentPassesNearCenter(
        currentPos.current.x,
        currentPos.current.z,
        desiredPos.current.x,
        desiredPos.current.z,
        3.15
      )
    ) {
      const curAng = Math.atan2(currentPos.current.x, currentPos.current.z);
      const desAng = Math.atan2(desiredPos.current.x, desiredPos.current.z);
      let diff = desAng - curAng;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      const nextAng = curAng + diff * smooth;
      const nextR = curR + (desR - curR) * smooth;
      currentPos.current.x = Math.sin(nextAng) * nextR;
      currentPos.current.z = Math.cos(nextAng) * nextR;
      currentPos.current.y += (desiredPos.current.y - currentPos.current.y) * smooth;
    } else {
      currentPos.current.lerp(desiredPos.current, smooth);
    }

    currentLook.current.lerp(desiredLook.current, smooth);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}
