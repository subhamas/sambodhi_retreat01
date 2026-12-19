'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_START, type CameraPreset } from './constants';

export interface CameraOrbitTarget {
  preset: CameraPreset;
  yawOffset: number;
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
    const smooth = 1 - Math.exp(-(isMobile ? 5.2 : 4.0) * dt);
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

    currentPos.current.lerp(desiredPos.current, smooth);
    currentLook.current.lerp(desiredLook.current, smooth);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}
