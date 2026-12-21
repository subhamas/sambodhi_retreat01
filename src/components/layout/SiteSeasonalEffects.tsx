'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SITE_EFFECTS,
  type SiteEffectIntensity,
  type SiteEffectsConfig,
  type SiteSeason,
} from '@/lib/site-effects-config';
import styles from './SiteSeasonalEffects.module.css';

type DepthLayer = 0 | 1 | 2;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  angle: number;
  spin: number;
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  tiltPhase: number;
  tiltSpeed: number;
  opacity: number;
  layer: DepthLayer;
  assetPath: string;
  isRay?: boolean;
}

interface RainSplash {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxScale: number;
  opacity: number;
  assetPath: string;
}

const SEASON_ASSETS: Record<SiteSeason, string[]> = {
  spring: [
    '/images/seasonal/spring/petal-1.svg',
    '/images/seasonal/spring/petal-2.svg',
    '/images/seasonal/spring/petal-3.svg',
    '/images/seasonal/spring/petal-4.svg',
    '/images/seasonal/spring/blossom-1.svg',
    '/images/seasonal/spring/blossom-2.svg',
  ],
  summer: [
    '/images/seasonal/summer/sun-ray-1.svg',
    '/images/seasonal/summer/sun-mote-1.svg',
    '/images/seasonal/summer/sun-mote-2.svg',
    '/images/seasonal/summer/leaf-1.svg',
    '/images/seasonal/summer/leaf-2.svg',
  ],
  autumn: [
    '/images/seasonal/autumn/maple-orange.svg',
    '/images/seasonal/autumn/maple-red.svg',
    '/images/seasonal/autumn/maple-yellow.svg',
    '/images/seasonal/autumn/oak-amber.svg',
    '/images/seasonal/autumn/birch-brown.svg',
  ],
  rain: [
    '/images/seasonal/rain/streak-thin.svg',
    '/images/seasonal/rain/streak-thick.svg',
    '/images/seasonal/rain/droplet-1.svg',
    '/images/seasonal/rain/droplet-2.svg',
    '/images/seasonal/rain/splash-1.svg',
    '/images/seasonal/rain/ripple-1.svg',
  ],
  winter: [
    '/images/seasonal/winter/snowflake-1.svg',
    '/images/seasonal/winter/snowflake-2.svg',
    '/images/seasonal/winter/snowflake-3.svg',
    '/images/seasonal/winter/snow-soft-1.svg',
    '/images/seasonal/winter/snow-blur-1.svg',
  ],
};

const BASE_COUNTS: Record<SiteSeason, Record<SiteEffectIntensity, number>> = {
  spring: { subtle: 16, balanced: 26, rich: 40 },
  summer: { subtle: 18, balanced: 28, rich: 42 },
  autumn: { subtle: 14, balanced: 24, rich: 36 },
  rain: { subtle: 55, balanced: 95, rich: 145 },
  winter: { subtle: 36, balanced: 60, rich: 90 },
};

const RAIN_SLANT_RATIO = -0.2; // Diagonal top-right to bottom-left (~11.3 deg)

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function getDepthLayer(index: number): DepthLayer {
  const mod = index % 20;
  if (mod < 9) return 0; // 45% distant
  if (mod < 16) return 1; // 35% mid
  return 2; // 20% foreground
}

function createParticle(
  width: number,
  height: number,
  season: SiteSeason,
  index: number,
  randomY: boolean
): Particle {
  const layer = getDepthLayer(index);

  if (season === 'rain') {
    const isDistant = layer === 0;
    const isMid = layer === 1;
    const vy = isDistant
      ? 540 + Math.random() * 140
      : isMid
        ? 780 + Math.random() * 180
        : 1080 + Math.random() * 240;
    const vx = vy * RAIN_SLANT_RATIO * (0.94 + Math.random() * 0.12);
    const streakHeight = isDistant
      ? 24 + Math.random() * 14
      : isMid
        ? 42 + Math.random() * 20
        : 66 + Math.random() * 30;
    const useDroplet = !isDistant && Math.random() < 0.1;
    const assetPath = useDroplet
      ? isMid
        ? '/images/seasonal/rain/droplet-2.svg'
        : '/images/seasonal/rain/droplet-1.svg'
      : layer === 2
        ? '/images/seasonal/rain/streak-thick.svg'
        : '/images/seasonal/rain/streak-thin.svg';

    return {
      x: Math.random() * (width * 1.3) - width * 0.05,
      y: randomY ? Math.random() * height : -streakHeight - Math.random() * 60,
      vx,
      vy,
      width: useDroplet ? (isMid ? 8 : 11) : isDistant ? 3 : isMid ? 4.5 : 6.5,
      height: useDroplet ? (isMid ? 13 : 20) : streakHeight,
      // Lock rotation strictly to the velocity vector (0 rad = straight down)
      angle: Math.atan2(-vx, vy),
      spin: 0,
      swayPhase: 0,
      swayFreq: 0,
      swayAmp: 0,
      tiltPhase: 0,
      tiltSpeed: 0,
      opacity: isDistant
        ? 0.18 + Math.random() * 0.12
        : isMid
          ? 0.32 + Math.random() * 0.16
          : 0.48 + Math.random() * 0.22,
      layer,
      assetPath,
    };
  }

  if (season === 'winter') {
    const isDistant = layer === 0;
    const isMid = layer === 1;
    const size = isDistant
      ? 7 + Math.random() * 6
      : isMid
        ? 11 + Math.random() * 7
        : 16 + Math.random() * 12;
    const vy = isDistant
      ? 22 + Math.random() * 14
      : isMid
        ? 38 + Math.random() * 20
        : 58 + Math.random() * 26;
    const assetPath = isDistant
      ? Math.random() < 0.55
        ? '/images/seasonal/winter/snow-blur-1.svg'
        : '/images/seasonal/winter/snow-soft-1.svg'
      : isMid
        ? Math.random() < 0.6
          ? '/images/seasonal/winter/snow-soft-1.svg'
          : '/images/seasonal/winter/snowflake-3.svg'
        : pickRandom([
            '/images/seasonal/winter/snowflake-1.svg',
            '/images/seasonal/winter/snowflake-2.svg',
            '/images/seasonal/winter/snowflake-3.svg',
          ]);

    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -size - Math.random() * 40,
      vx: -6 + Math.random() * 12,
      vy,
      width: size,
      height: size,
      angle: Math.random() * Math.PI * 2,
      spin: isDistant ? 0 : (Math.random() - 0.5) * 0.75,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.6 + Math.random() * 0.7,
      swayAmp: isDistant ? 10 : isMid ? 18 : 26,
      tiltPhase: Math.random() * Math.PI * 2,
      tiltSpeed: 0,
      opacity: isDistant
        ? 0.25 + Math.random() * 0.2
        : isMid
          ? 0.45 + Math.random() * 0.22
          : 0.58 + Math.random() * 0.24,
      layer,
      assetPath,
    };
  }

  if (season === 'spring') {
    const isBlossom = index % 7 === 0;
    const size = isBlossom ? 20 + Math.random() * 10 : 14 + Math.random() * 12;
    const assetPath = isBlossom
      ? pickRandom([
          '/images/seasonal/spring/blossom-1.svg',
          '/images/seasonal/spring/blossom-2.svg',
        ])
      : pickRandom([
          '/images/seasonal/spring/petal-1.svg',
          '/images/seasonal/spring/petal-2.svg',
          '/images/seasonal/spring/petal-3.svg',
          '/images/seasonal/spring/petal-4.svg',
        ]);

    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -size - Math.random() * 50,
      vx: 8 + Math.random() * 14,
      vy: 32 + Math.random() * 28 + layer * 8,
      width: size,
      height: size,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.1,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.9 + Math.random() * 0.8,
      swayAmp: 20 + Math.random() * 18,
      tiltPhase: Math.random() * Math.PI * 2,
      tiltSpeed: 1.2 + Math.random() * 1.4,
      opacity: 0.48 + Math.random() * 0.34,
      layer,
      assetPath,
    };
  }

  if (season === 'autumn') {
    const size = 16 + Math.random() * 14 + layer * 2;
    const assetPath = pickRandom(SEASON_ASSETS.autumn);

    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -size - Math.random() * 60,
      vx: -10 + Math.random() * 20,
      vy: 38 + Math.random() * 34 + layer * 10,
      width: size,
      height: size,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.35,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.8 + Math.random() * 0.9,
      swayAmp: 24 + Math.random() * 24,
      tiltPhase: Math.random() * Math.PI * 2,
      tiltSpeed: 1.4 + Math.random() * 1.6,
      opacity: 0.56 + Math.random() * 0.32,
      layer,
      assetPath,
    };
  }

  // Summer: subtle sun rays + warm floating dust motes + occasional gentle green leaves
  if (index < 2) {
    const rayWidth = Math.min(width * 0.38, 340);
    const rayHeight = Math.min(height * 0.65, 520);
    return {
      x: width * (0.62 + index * 0.18),
      y: rayHeight * 0.42,
      vx: 0,
      vy: 0,
      width: rayWidth,
      height: rayHeight,
      angle: -0.06 + index * 0.08,
      spin: 0,
      swayPhase: index * 1.8,
      swayFreq: 0.25,
      swayAmp: 12,
      tiltPhase: index * 1.4,
      tiltSpeed: 0.35,
      opacity: 0.28 + index * 0.08,
      layer: 0,
      assetPath: '/images/seasonal/summer/sun-ray-1.svg',
      isRay: true,
    };
  }

  const isLeaf = index % 6 === 0;
  const size = isLeaf ? 15 + Math.random() * 8 : 8 + Math.random() * 11;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : isLeaf ? -size - 20 : height + size,
    vx: 6 + Math.random() * 10,
    vy: isLeaf ? 22 + Math.random() * 16 : -(10 + Math.random() * 14),
    width: size,
    height: size,
    angle: Math.random() * Math.PI * 2,
    spin: isLeaf ? (Math.random() - 0.5) * 0.65 : 0,
    swayPhase: Math.random() * Math.PI * 2,
    swayFreq: 0.5 + Math.random() * 0.6,
    swayAmp: isLeaf ? 20 : 12,
    tiltPhase: Math.random() * Math.PI * 2,
    tiltSpeed: isLeaf ? 1.0 : 1.5,
    opacity: isLeaf ? 0.45 + Math.random() * 0.25 : 0.24 + Math.random() * 0.28,
    layer,
    assetPath: isLeaf
      ? pickRandom([
          '/images/seasonal/summer/leaf-1.svg',
          '/images/seasonal/summer/leaf-2.svg',
        ])
      : pickRandom([
          '/images/seasonal/summer/sun-mote-1.svg',
          '/images/seasonal/summer/sun-mote-2.svg',
        ]),
  };
}

export function SiteSeasonalEffects() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [config, setConfig] = useState<SiteEffectsConfig | null>(null);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    if (pathname?.startsWith('/admin')) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch('/api/site-effects', { cache: 'no-store' });
        if (!response.ok) {
          if (active) setConfig((previous) => previous ?? DEFAULT_SITE_EFFECTS);
          return;
        }
        const payload = (await response.json()) as { siteEffects?: SiteEffectsConfig };
        if (active && payload.siteEffects) {
          setConfig((previous) => {
            const next = payload.siteEffects!;
            return previous &&
              previous.enabled === next.enabled &&
              previous.season === next.season &&
              previous.intensity === next.intensity
              ? previous
              : next;
          });
        }
      } catch {
        if (active) setConfig((previous) => previous ?? DEFAULT_SITE_EFFECTS);
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [pathname]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!config || !config.enabled || reducedMotion || pathname?.startsWith('/admin')) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    // Preload individual SVG assets for the active season
    const cache = imageCacheRef.current;
    for (const src of SEASON_ASSETS[config.season]) {
      if (!cache.has(src)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        cache.set(src, img);
      }
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 768;
    let isTablet = width >= 768 && width < 1024;
    let paused = document.hidden;
    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let lastRenderAt = 0;
    let pointerX = -1000;
    let pointerY = -1000;
    let particles: Particle[] = [];
    let splashes: RainSplash[] = [];

    const maxSplashes =
      config.intensity === 'subtle' ? 8 : config.intensity === 'balanced' ? 14 : 20;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      isTablet = width >= 768 && width < 1024;
      const ratio = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 2);
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const scaleFactor = isMobile ? 0.36 : isTablet ? 0.78 : 1;
      const targetCount = Math.max(
        isMobile ? 5 : 12,
        Math.min(
          isMobile ? 22 : Number.POSITIVE_INFINITY,
          Math.round(BASE_COUNTS[config.season][config.intensity] * scaleFactor)
        )
      );
      particles = Array.from({ length: targetCount }, (_, i) =>
        createParticle(width, height, config.season, i, true)
      );
      splashes = [];
    };

    const drawSvg = (
      src: string,
      x: number,
      y: number,
      w: number,
      h: number,
      angle: number,
      alpha: number,
      scaleX = 1
    ) => {
      const img = cache.get(src);
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(x, y);
      if (angle !== 0) ctx.rotate(angle);
      if (scaleX !== 1) ctx.scale(scaleX, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    };

    const frame = (now: number) => {
      if (isMobile && now - lastRenderAt < 1000 / 30) {
        frameId = window.requestAnimationFrame(frame);
        return;
      }
      lastRenderAt = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!paused && dt > 0) {
        elapsed += dt;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i]!;

          if (p.isRay) {
            const breathe = 0.75 + 0.25 * Math.sin(elapsed * p.tiltSpeed + p.tiltPhase);
            const driftX = Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
            drawSvg(
              p.assetPath,
              p.x + driftX,
              p.y,
              p.width,
              p.height,
              p.angle,
              p.opacity * breathe
            );
            continue;
          }

          const swayOffset =
            p.swayAmp > 0 ? Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp : 0;

          p.x += (p.vx + swayOffset) * dt;
          p.y += p.vy * dt;
          p.angle += p.spin * dt;
          p.tiltPhase += p.tiltSpeed * dt;

          // Gentle pointer interaction:
          // - Never push rain upwards; only subtle horizontal breeze for non-rain particles
          if (config.season !== 'rain') {
            const dx = p.x - pointerX;
            const dy = p.y - pointerY;
            const dist = Math.hypot(dx, dy);
            if (dist < 130) {
              const force = ((130 - dist) / 130) * 42 * dt;
              const divisor = Math.max(dist, 1);
              p.x += (dx / divisor) * force;
              p.y += (dy / divisor) * force * 0.55;
            }
          }

          // Wrapping & respawn
          if (config.season === 'rain') {
            if (p.y > height - 6) {
              if (
                p.layer >= 1 &&
                splashes.length < maxSplashes &&
                Math.random() < (p.layer === 2 ? 0.35 : 0.14)
              ) {
                const isSplash = Math.random() < 0.45;
                splashes.push({
                  x: p.x,
                  y: height - 4 - Math.random() * 14,
                  age: 0,
                  duration: isSplash ? 0.34 : 0.48,
                  maxScale: isSplash ? 0.55 + Math.random() * 0.3 : 0.6 + Math.random() * 0.4,
                  opacity: p.layer === 2 ? 0.55 : 0.35,
                  assetPath: isSplash
                    ? '/images/seasonal/rain/splash-1.svg'
                    : '/images/seasonal/rain/ripple-1.svg',
                });
              }
              particles[i] = createParticle(width, height, 'rain', i, false);
            } else if (p.x < -60) {
              p.x = width + 40;
            }
          } else if (config.season === 'summer' && p.vy < 0) {
            if (p.y < -p.height - 20) {
              particles[i] = createParticle(width, height, 'summer', i, false);
            }
          } else if (p.y > height + p.height + 20) {
            particles[i] = createParticle(width, height, config.season, i, false);
          }

          if (config.season !== 'rain') {
            if (p.x > width + p.width + 20) {
              p.x = -p.width;
            } else if (p.x < -p.width - 20) {
              p.x = width + p.width;
            }
          }

          const flutterScaleX =
            config.season === 'spring' || config.season === 'autumn'
              ? 0.68 + 0.32 * Math.cos(p.tiltPhase)
              : 1;
          const motePulse =
            config.season === 'summer' && p.vy < 0
              ? p.opacity * (0.72 + 0.28 * Math.sin(elapsed * p.tiltSpeed + p.tiltPhase))
              : p.opacity;

          drawSvg(
            p.assetPath,
            p.x,
            p.y,
            p.width,
            p.height,
            p.angle,
            motePulse,
            flutterScaleX
          );
        }

        // Render and advance rain splashes/ripples
        if (config.season === 'rain' && splashes.length > 0) {
          for (let j = splashes.length - 1; j >= 0; j -= 1) {
            const s = splashes[j]!;
            s.age += dt;
            if (s.age >= s.duration) {
              splashes.splice(j, 1);
              continue;
            }
            const progress = s.age / s.duration;
            const scale = (0.4 + progress * 0.75) * s.maxScale;
            const alpha = s.opacity * (1 - progress);
            drawSvg(s.assetPath, s.x, s.y, 44 * scale, 18 * scale, 0, alpha);
          }
        }
      }

      frameId = window.requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        lastTime = performance.now();
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
    };
    const onPointerLeave = () => {
      pointerX = -1000;
      pointerY = -1000;
    };

    resize();
    frameId = window.requestAnimationFrame(frame);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [config, pathname, reducedMotion]);

  if (!config || !config.enabled || reducedMotion || pathname?.startsWith('/admin')) return null;

  return (
    <div className={styles.overlay} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
