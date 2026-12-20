'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ContactShadows, Sky } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { ChevronDown, ChevronUp, Compass, Images, Landmark } from 'lucide-react';
import { BODHGAYA_PROPERTY } from '@/data/properties/bodhgaya';
import { useLiveContent } from '@/lib/use-live-content';
import type { GalleryZoneConfig, MediaAsset } from '@/types/content';
import {
  CAMERA_START,
  GALLERY_CAMERA_PRESETS,
  PAVILION_CAMERA_PRESETS,
  type CameraPreset,
} from './constants';
import { createPavilionMaterials, type PavilionMaterialSet } from './materials';
import { PavilionArchitecture } from './PavilionArchitecture';
import { PavilionCamera, type CameraOrbitTarget } from './PavilionCamera';
import { PavilionCenterpiece } from './PavilionCenterpiece';
import { PavilionEntrance } from './PavilionEntrance';
import { PavilionFallback } from './PavilionFallback';
import { PavilionFloorAndWater } from './PavilionFloorAndWater';
import { PavilionLighting } from './PavilionLighting';
import { PavilionVegetation } from './PavilionVegetation';
import { PavilionWaterFeature } from './PavilionWaterFeature';
import styles from './PavilionEnvironment.module.css';

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

const PavilionScene = React.memo(function PavilionScene({
  materials,
  targetRef,
  isMobile,
  galleryImages,
  galleryZones,
}: {
  materials: PavilionMaterialSet;
  targetRef: { readonly current: CameraOrbitTarget };
  isMobile: boolean;
  galleryImages: readonly MediaAsset[];
  galleryZones: readonly GalleryZoneConfig[];
}) {
  return (
    <>
      <color attach="background" args={['#b8d0dc']} />
      <fog attach="fog" args={['#c2d6c4', 44, 145]} />
      <Sky
        distance={4500}
        sunPosition={[18, 12, 16]}
        turbidity={5.5}
        rayleigh={1.4}
        mieCoefficient={0.005}
        mieDirectionalG={0.82}
      />
      <PavilionLighting isMobile={isMobile} />
      <PavilionFloorAndWater materials={materials} isMobile={isMobile} />
      <PavilionEntrance materials={materials} isMobile={isMobile} />
      <PavilionArchitecture
        materials={materials}
        isMobile={isMobile}
        galleryImages={galleryImages}
        galleryZones={galleryZones}
      />
      <PavilionCenterpiece materials={materials} isMobile={isMobile} />
      <PavilionWaterFeature materials={materials} isMobile={isMobile} />
      <PavilionVegetation materials={materials} isMobile={isMobile} />
      <ContactShadows
        position={[0, 0.015, 0]}
        opacity={0.42}
        scale={42}
        blur={2.2}
        far={6}
        resolution={isMobile ? 256 : 512}
        frames={1}
        color="#121e16"
      />
      <PavilionCamera targetRef={targetRef} isMobile={isMobile} />
    </>
  );
});

export function PavilionEnvironment({ isMobile = false }: { isMobile?: boolean }) {
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>(CAMERA_START.id);
  const [explorerOpen, setExplorerOpen] = useState<boolean>(() => !isMobile);
  const liveContent = useLiveContent();
  const activeProperty = useMemo(
    () =>
      liveContent?.properties.find((p) => p.slug === 'bodhgaya') ??
      BODHGAYA_PROPERTY,
    [liveContent]
  );
  const galleryImages = activeProperty.gallery;
  const galleryZones = activeProperty.galleryZones ?? [];
  const targetRef = useRef<CameraOrbitTarget>({
    preset: CAMERA_START,
    yawOffset: 0,
  });
  const dragRef = useRef<{ x: number; startYaw: number } | null>(null);

  const materials = useMemo(() => createPavilionMaterials(), []);

  useEffect(() => {
    setWebglReady(checkWebGLSupport());
    return () => {
      materials.dispose();
    };
  }, [materials]);

  useEffect(() => {
    if (!explorerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExplorerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [explorerOpen]);

  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePresetId(preset.id);
    targetRef.current = { preset, yawOffset: 0 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { x: e.clientX, startYaw: targetRef.current.yawOffset };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const sensitivity = isMobile ? 0.0065 : 0.0045;
    targetRef.current.yawOffset = dragRef.current.startYaw - dx * sensitivity;
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  if (webglReady === null) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.skeleton}>Preparing Open-Air Pavilion…</div>
      </div>
    );
  }

  if (!webglReady) {
    return (
      <div className={styles.wrapper}>
        <PavilionFallback />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.canvasHost}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <Canvas
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          shadows={false}
          camera={{
            fov: isMobile ? 58 : 48,
            near: 0.2,
            far: 120,
            position: CAMERA_START.position,
          }}
          gl={{
            antialias: !isMobile,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.16,
          }}
        >
          <PavilionScene
            materials={materials}
            targetRef={targetRef}
            isMobile={isMobile}
            galleryImages={galleryImages}
            galleryZones={galleryZones}
          />
        </Canvas>
      </div>

      <div className={styles.hudOverlay}>
        <div className={styles.hudTop}>
          <p className={styles.hudEyebrow}>Sambodhi Retreat · Open-Air Gallery</p>
          <h1 className={styles.hudTitle}>Sambodhi Retreat 3D Pavilion</h1>
        </div>

        <aside
          className={[
            styles.explorerPanel,
            explorerOpen ? styles.explorerOpen : styles.explorerCollapsed,
          ].join(' ')}
          aria-label="Architecture Explorer"
        >
          <button
            type="button"
            className={styles.explorerToggle}
            aria-expanded={explorerOpen}
            onClick={() => setExplorerOpen((prev) => !prev)}
          >
            <span className={styles.explorerTitleWrap}>
              <Compass size={15} className={styles.explorerIcon} aria-hidden="true" />
              <span className={styles.explorerTitle}>Architecture Explorer</span>
            </span>
            {explorerOpen ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>

          {explorerOpen ? (
            <div className={styles.explorerBody}>
              <div className={styles.explorerSection} role="group" aria-label="Gallery Exhibition">
                <div className={styles.sectionHeader}>
                  <Images size={13} className={styles.sectionIcon} aria-hidden="true" />
                  <span>Gallery Exhibition</span>
                </div>
                <div className={styles.presetGrid}>
                  {GALLERY_CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={[
                        styles.presetBtn,
                        activePresetId === preset.id ? styles.presetBtnActive : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => handleSelectPreset(preset)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.explorerDivider} />

              <div className={styles.explorerSection} role="group" aria-label="Central Pavilion">
                <div className={styles.sectionHeader}>
                  <Landmark size={13} className={styles.sectionIcon} aria-hidden="true" />
                  <span>Central Pavilion</span>
                </div>
                <div className={styles.presetGrid}>
                  {PAVILION_CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={[
                        styles.presetBtn,
                        activePresetId === preset.id ? styles.presetBtnActive : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => handleSelectPreset(preset)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </aside>

        <div className={styles.hudBottom}>
          <p className={styles.hintText}>Drag horizontally to look around</p>
        </div>
      </div>
    </div>
  );
}

export default PavilionEnvironment;
