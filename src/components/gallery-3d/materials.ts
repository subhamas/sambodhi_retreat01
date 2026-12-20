import * as THREE from 'three';
import { PAVILION_PALETTE } from './constants';

export interface PavilionMaterialSet {
  gardenGround: THREE.MeshStandardMaterial;
  gardenLawn: THREE.MeshStandardMaterial;
  subBaseStone: THREE.MeshStandardMaterial;
  sandstoneWall: THREE.MeshStandardMaterial;
  sandstoneDark: THREE.MeshStandardMaterial;
  flagstoneFloor: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  darkWalnut: THREE.MeshStandardMaterial;
  antiqueBronze: THREE.MeshStandardMaterial;
  amberLed: THREE.MeshStandardMaterial;
  creamCushion: THREE.MeshStandardMaterial;
  rattan: THREE.MeshStandardMaterial;
  waterSurface: THREE.MeshPhysicalMaterial;
  waterfallSheet: THREE.MeshStandardMaterial;
  mossRock: THREE.MeshStandardMaterial;
  mossCap: THREE.MeshStandardMaterial;
  pebble: THREE.MeshStandardMaterial;
  riverPebble: THREE.MeshStandardMaterial;
  lotusPink: THREE.MeshStandardMaterial;
  lilyPad: THREE.MeshStandardMaterial;
  barkBrown: THREE.MeshStandardMaterial;
  palmCrownshaft: THREE.MeshStandardMaterial;
  foliageDeep: THREE.MeshStandardMaterial;
  foliageMid: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  foliageBurgundy: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;
  fernFrond: THREE.MeshStandardMaterial;
  canopyFoliage: THREE.MeshStandardMaterial;
  waterfallFoamLayer: THREE.MeshStandardMaterial;
  pavilionTeak: THREE.MeshStandardMaterial;
  pavilionWalnut: THREE.MeshStandardMaterial;
  pavilionSandstone: THREE.MeshStandardMaterial;
  pavilionPlanterStone: THREE.MeshStandardMaterial;
  pavilionCushion: THREE.MeshStandardMaterial;
  pavilionRattan: THREE.MeshStandardMaterial;
  pavilionBronze: THREE.MeshStandardMaterial;
  pavilionSoil: THREE.MeshStandardMaterial;
  pavilionLanternGlow: THREE.MeshStandardMaterial;
  pavilionOculusGlow: THREE.MeshStandardMaterial;
  entranceTeak: THREE.MeshStandardMaterial;
  entranceWalnut: THREE.MeshStandardMaterial;
  entranceSandstone: THREE.MeshStandardMaterial;
  entranceSandstoneDark: THREE.MeshStandardMaterial;
  entranceBronze: THREE.MeshStandardMaterial;
  entranceLanternGlow: THREE.MeshStandardMaterial;
  entranceSignPlaque: THREE.MeshStandardMaterial;
  galleryMatBoard: THREE.MeshStandardMaterial;
  galleryPhotoFallback: THREE.MeshStandardMaterial;
  galleryMatteBlack: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function periodicNoise2D(u: number, v: number, period: number, seedOffset: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const hash = (gx: number, gy: number) => {
    const wx = ((gx % period) + period) % period;
    const wy = ((gy % period) + period) % period;
    return pseudoRandom(wx * 127.1 + wy * 311.7 + seedOffset);
  };

  const n00 = hash(ix, iy);
  const n10 = hash(ix + 1, iy);
  const n01 = hash(ix, iy + 1);
  const n11 = hash(ix + 1, iy + 1);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function periodicFbm2D(u: number, v: number, basePeriod: number, seedOffset: number): number {
  const o1 = periodicNoise2D(u, v, basePeriod, seedOffset) * 0.55;
  const o2 = periodicNoise2D(u, v, basePeriod * 2, seedOffset + 19.3) * 0.3;
  const o3 = periodicNoise2D(u, v, basePeriod * 4, seedOffset + 53.7) * 0.15;
  return o1 + o2 + o3;
}

function createOrganicTerrainTextures(
  baseRgb: readonly [number, number, number],
  darkRgb: readonly [number, number, number],
  lightRgb: readonly [number, number, number],
  repeat = 14,
  seedOffset = 11
): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const cData = cImg.data;
  const bData = bImg.data;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const macro = periodicFbm2D(u, v, 6, seedOffset);
      const micro = (pseudoRandom(x * 37.1 + y * 91.7 + seedOffset) - 0.5) * 16;

      let r = baseRgb[0];
      let g = baseRgb[1];
      let b = baseRgb[2];
      if (macro < 0.45) {
        const t = macro / 0.45;
        r = darkRgb[0] + (baseRgb[0] - darkRgb[0]) * t;
        g = darkRgb[1] + (baseRgb[1] - darkRgb[1]) * t;
        b = darkRgb[2] + (baseRgb[2] - darkRgb[2]) * t;
      } else {
        const t = (macro - 0.45) / 0.55;
        r = baseRgb[0] + (lightRgb[0] - baseRgb[0]) * t;
        g = baseRgb[1] + (lightRgb[1] - baseRgb[1]) * t;
        b = baseRgb[2] + (lightRgb[2] - baseRgb[2]) * t;
      }

      const idx = (y * size + x) * 4;
      cData[idx] = Math.max(0, Math.min(255, r + micro));
      cData[idx + 1] = Math.max(0, Math.min(255, g + micro));
      cData[idx + 2] = Math.max(0, Math.min(255, b + micro));
      cData[idx + 3] = 255;

      const bump = Math.max(0, Math.min(255, 110 + macro * 60 + micro * 2.2));
      bData[idx] = bData[idx + 1] = bData[idx + 2] = bump;
      bData[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);

  return { map, bumpMap };
}

function createBarkTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const ridge = periodicFbm2D(u * 2.5, v * 0.6, 8, 91);
      const ring = Math.sin(v * Math.PI * 16) * 0.12;
      const val = Math.max(0, Math.min(1, ridge + ring));
      const idx = (y * size + x) * 4;
      cImg.data[idx] = 62 + val * 44;
      cImg.data[idx + 1] = 48 + val * 36;
      cImg.data[idx + 2] = 34 + val * 26;
      cImg.data[idx + 3] = 255;

      const bVal = 70 + val * 145;
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 4);
  return { map, bumpMap };
}

function createFoliageTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { map: null, bumpMap: null, roughnessMap: null };
  }
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  if (!cCtx || !bCtx || !rCtx) {
    return { map: null, bumpMap: null, roughnessMap: null };
  }

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const mottle = periodicFbm2D(u, v, 6, 33);
      const vein = Math.abs(Math.sin((u - 0.5) * 28 + v * 12)) * 0.25;
      const shade = 0.78 + mottle * 0.34 + vein * 0.14;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.min(255, 200 * shade);
      cImg.data[idx + 1] = Math.min(255, 220 * shade);
      cImg.data[idx + 2] = Math.min(255, 190 * shade);
      cImg.data[idx + 3] = 255;

      const bVal = Math.min(255, 110 + vein * 180 + (mottle - 0.5) * 40);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;

      const rVal = Math.max(95, Math.min(210, 130 + (1 - mottle) * 65));
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  return {
    map: setup(cCanvas, true),
    bumpMap: setup(bCanvas, false),
    roughnessMap: setup(rCanvas, false),
  };
}

function createPalmFrondTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  // Central rachis stem tapering toward tip
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#6e8344');
  grad.addColorStop(1, '#8ca354');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size * 0.97);
  ctx.stroke();

  // 44 pairs of slender, gracefully tapering pinnate leaflets
  const pairs = 44;
  for (let i = 0; i < pairs; i += 1) {
    const t = i / pairs;
    const y = 8 + t * (size - 24);
    const span = Math.sin(Math.pow(t, 0.52) * Math.PI) * (size * 0.47);
    const r = Math.round(74 + t * 22 + (i % 3) * 7);
    const g = Math.round(112 + t * 26 + (i % 4) * 9);
    const b = Math.round(48 + (i % 2) * 8);

    for (const side of [-1, 1] as const) {
      const tipX = size * 0.5 + side * span;
      const tipY = y + 16 + t * 18 + (i % 2) * 3;
      const lGrad = ctx.createLinearGradient(size * 0.5, y, tipX, tipY);
      lGrad.addColorStop(0, `rgb(${r - 12}, ${g - 14}, ${b})`);
      lGrad.addColorStop(0.65, `rgb(${r}, ${g}, ${b})`);
      lGrad.addColorStop(1, `rgb(${Math.min(255, r + 24)}, ${Math.min(255, g + 26)}, ${b + 8})`);
      ctx.fillStyle = lGrad;

      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      ctx.quadraticCurveTo(
        size * 0.5 + side * span * 0.52,
        y - 5,
        tipX,
        tipY
      );
      ctx.quadraticCurveTo(
        size * 0.5 + side * span * 0.48,
        y + 7,
        size * 0.5,
        y + 8
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFernFrondTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#6c9244';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 4);
  ctx.lineTo(size * 0.5, size - 8);
  ctx.stroke();

  const pairs = 22;
  for (let i = 0; i < pairs; i += 1) {
    const t = i / pairs;
    const y = 10 + t * (size - 22);
    const span = Math.sin(Math.pow(t, 0.45) * Math.PI) * (size * 0.42);
    const g = Math.round(118 + t * 28 + (i % 3) * 8);
    const r = Math.round(78 + t * 20);
    ctx.fillStyle = `rgb(${r}, ${g}, 50)`;

    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      ctx.quadraticCurveTo(
        size * 0.5 + side * span * 0.6,
        y - 4,
        size * 0.5 + side * span,
        y + 6
      );
      ctx.quadraticCurveTo(
        size * 0.5 + side * span * 0.55,
        y + 8,
        size * 0.5,
        y + 7
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLeafClusterTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  // 96 overlapping organic pointed leaves with sunlit highlights for airy botanical crowns
  for (let i = 0; i < 96; i += 1) {
    const ang = pseudoRandom(i * 11 + 3) * Math.PI * 2;
    const dist = Math.sqrt(pseudoRandom(i * 17 + 7)) * (size * 0.39);
    const cx = size * 0.5 + Math.cos(ang) * dist;
    const cy = size * 0.5 + Math.sin(ang) * dist;
    const rot = pseudoRandom(i * 23 + 5) * Math.PI * 2;
    const lw = 11 + pseudoRandom(i * 29) * 12;
    const lh = 22 + pseudoRandom(i * 31) * 18;

    const shade = 0.78 + pseudoRandom(i * 37) * 0.52;
    const r = Math.min(255, Math.round(84 * shade));
    const g = Math.min(255, Math.round(124 * shade));
    const b = Math.min(255, Math.round(62 * shade));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.moveTo(0, -lh * 0.5);
    ctx.quadraticCurveTo(lw * 0.75, 0, 0, lh * 0.5);
    ctx.quadraticCurveTo(-lw * 0.75, 0, 0, -lh * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWaterfallTextures(): {
  map: THREE.CanvasTexture | null;
  alphaMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { map: null, alphaMap: null };
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');
  if (!cCtx || !aCtx) return { map: null, alphaMap: null };

  const cImg = cCtx.createImageData(size, size);
  const aImg = aCtx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const edgeFade = Math.pow(Math.sin(u * Math.PI), 0.7);
      // Multi-frequency vertical water filaments + aerated foam streaks
      const coarse = periodicFbm2D(u * 6.0, v, 5, 107);
      const fine = periodicFbm2D(u * 16.0, v, 12, 211);
      const ribbon = 0.5 + 0.5 * Math.sin(u * Math.PI * 14 + coarse * 3.5);
      const foam = Math.max(0, Math.min(1, coarse * 0.65 + fine * 0.45 + ribbon * 0.25));
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.min(255, 190 + foam * 65);
      cImg.data[idx + 1] = Math.min(255, 222 + foam * 33);
      cImg.data[idx + 2] = Math.min(255, 228 + foam * 27);
      cImg.data[idx + 3] = 255;

      const alpha = Math.max(0, Math.min(255, edgeFade * (70 + foam * 185)));
      aImg.data[idx] = aImg.data[idx + 1] = aImg.data[idx + 2] = alpha;
      aImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  aCtx.putImageData(aImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const alphaMap = new THREE.CanvasTexture(aCanvas);
  alphaMap.wrapS = THREE.ClampToEdgeWrapping;
  alphaMap.wrapT = THREE.RepeatWrapping;
  return { map, alphaMap };
}

function createWaterNormalTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const eps = 1 / size;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const hL = periodicFbm2D((u - eps + 1) % 1, v, 8, 53);
      const hR = periodicFbm2D((u + eps) % 1, v, 8, 53);
      const hD = periodicFbm2D(u, (v - eps + 1) % 1, 8, 53);
      const hU = periodicFbm2D(u, (v + eps) % 1, 8, 53);
      const dx = (hL - hR) * 3.2;
      const dy = (hD - hU) * 3.2;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  return tex;
}

function createSandstoneTextures(
  baseHex: string,
  darkHex: string,
  lightHex: string,
  repeat: number,
  ashlar = false
): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Organic plaster/sandstone mottled patches
  for (let i = 0; i < 420; i += 1) {
    const x = pseudoRandom(i * 3 + 1) * size;
    const y = pseudoRandom(i * 3 + 2) * size;
    const r = 10 + pseudoRandom(i * 3 + 3) * 32;
    const isLight = i % 2 === 0;
    cCtx.fillStyle = isLight ? lightHex : darkHex;
    cCtx.globalAlpha = 0.08 + pseudoRandom(i) * 0.09;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = isLight ? '#9c9c9c' : '#646464';
    bCtx.globalAlpha = 0.14;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine mineral grain
  for (let i = 0; i < 2400; i += 1) {
    const x = pseudoRandom(i * 7 + 11) * size;
    const y = pseudoRandom(i * 7 + 13) * size;
    cCtx.fillStyle = i % 3 === 0 ? lightHex : darkHex;
    cCtx.globalAlpha = 0.12;
    cCtx.fillRect(x, y, 2, 2);

    bCtx.fillStyle = i % 2 === 0 ? '#b2b2b2' : '#4e4e4e';
    bCtx.globalAlpha = 0.18;
    bCtx.fillRect(x, y, 2, 2);
  }

  if (ashlar) {
    cCtx.globalAlpha = 0.34;
    cCtx.strokeStyle = '#5c4932';
    cCtx.lineWidth = 3;
    bCtx.globalAlpha = 0.55;
    bCtx.strokeStyle = '#262626';
    bCtx.lineWidth = 4;

    const rows = 5;
    const cols = 4;
    for (let r = 0; r < rows; r += 1) {
      const y = (r / rows) * size;
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(size, y);
      cCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();

      const offset = r % 2 === 0 ? 0 : size / (cols * 2);
      for (let c = 0; c < cols; c += 1) {
        const x = ((c / cols) * size + offset) % size;
        cCtx.beginPath();
        cCtx.moveTo(x, y);
        cCtx.lineTo(x, y + size / rows);
        cCtx.stroke();
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x, y + size / rows);
        bCtx.stroke();
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);

  return { map, bumpMap };
}

function createFlagstoneTextures(repeat = 1): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { map: null, bumpMap: null, roughnessMap: null };
  }
  const size = 768;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  if (!cCtx || !bCtx || !rCtx) {
    return { map: null, bumpMap: null, roughnessMap: null };
  }

  // Seamless 8x8 Voronoi-based irregular natural sandstone pavers with organic weathering
  const grid = 8;
  const cellPx = size / grid;
  const pointsX = new Float32Array(grid * grid);
  const pointsY = new Float32Array(grid * grid);
  const tones: readonly [number, number, number][] = [
    [206, 185, 156],
    [192, 169, 138],
    [214, 196, 169],
    [179, 156, 126],
    [200, 179, 149],
    [218, 202, 178],
    [186, 164, 135],
    [196, 173, 143],
    [174, 152, 125],
    [209, 190, 162],
  ];

  for (let gy = 0; gy < grid; gy += 1) {
    for (let gx = 0; gx < grid; gx += 1) {
      const idx = gy * grid + gx;
      pointsX[idx] = (gx + 0.14 + pseudoRandom(idx * 7 + 1) * 0.72) * cellPx;
      pointsY[idx] = (gy + 0.14 + pseudoRandom(idx * 13 + 3) * 0.72) * cellPx;
    }
  }

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const cData = cImg.data;
  const bData = bImg.data;
  const rData = rImg.data;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const gy0 = Math.floor(y / cellPx);
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const gx0 = Math.floor(x / cellPx);
      let d1 = 1e9;
      let d2 = 1e9;
      let bestIdx = 0;

      for (let oy = -1; oy <= 1; oy += 1) {
        const ny = (gy0 + oy + grid) % grid;
        const wrapY = gy0 + oy < 0 ? -size : gy0 + oy >= grid ? size : 0;
        for (let ox = -1; ox <= 1; ox += 1) {
          const nx = (gx0 + ox + grid) % grid;
          const wrapX = gx0 + ox < 0 ? -size : gx0 + ox >= grid ? size : 0;
          const idx = ny * grid + nx;
          const dx = x - (pointsX[idx]! + wrapX);
          const dy = y - (pointsY[idx]! + wrapY);
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
            bestIdx = idx;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      const edgeDist = d2 - d1;
      const pIdx = (y * size + x) * 4;
      const fbm = periodicFbm2D(u, v, 8, 29);
      const streak = periodicFbm2D(u * 0.5, v * 2.0, 6, 71);
      const grain = (pseudoRandom(x * 19.3 + y * 47.7) - 0.5) * 12;

      if (edgeDist < 2.6) {
        // Tight warm sandstone mortar joint
        cData[pIdx] = Math.max(0, Math.min(255, 132 + grain * 0.4));
        cData[pIdx + 1] = Math.max(0, Math.min(255, 118 + grain * 0.4));
        cData[pIdx + 2] = Math.max(0, Math.min(255, 100 + grain * 0.4));
        cData[pIdx + 3] = 255;

        bData[pIdx] = bData[pIdx + 1] = bData[pIdx + 2] = 68;
        bData[pIdx + 3] = 255;
        rData[pIdx] = rData[pIdx + 1] = rData[pIdx + 2] = 238;
        rData[pIdx + 3] = 255;
      } else {
        const tone = tones[bestIdx % tones.length]!;
        const bevel = Math.min(1, (edgeDist - 2.6) / 5.0);
        const weather = 0.88 + fbm * 0.16 + streak * 0.08;
        const shade = (0.93 + bevel * 0.07) * weather;
        cData[pIdx] = Math.max(0, Math.min(255, tone[0] * shade + grain));
        cData[pIdx + 1] = Math.max(0, Math.min(255, tone[1] * shade + grain));
        cData[pIdx + 2] = Math.max(0, Math.min(255, tone[2] * shade + grain));
        cData[pIdx + 3] = 255;

        const bumpVal = Math.max(
          0,
          Math.min(255, 128 + bevel * 56 + (fbm - 0.5) * 32 + grain * 1.3)
        );
        bData[pIdx] = bData[pIdx + 1] = bData[pIdx + 2] = bumpVal;
        bData[pIdx + 3] = 255;

        const roughBase = 148 + (bestIdx % 5) * 14 + (fbm - 0.5) * 34 + grain * 0.8;
        const roughVal = Math.max(125, Math.min(232, roughBase));
        rData[pIdx] = rData[pIdx + 1] = rData[pIdx + 2] = roughVal;
        rData[pIdx + 3] = 255;
      }
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(cCanvas, true),
    bumpMap: setup(bCanvas, false),
    roughnessMap: setup(rCanvas, false),
  };
}

function createWoodTextures(
  baseHex: string,
  streakHex: string
): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i += 1) {
    const y = (i / 160) * size;
    cCtx.strokeStyle = streakHex;
    cCtx.globalAlpha = 0.08 + (i % 5) * 0.025;
    cCtx.lineWidth = 1 + (i % 3);
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.bezierCurveTo(size * 0.33, y + 4, size * 0.66, y - 4, size, y);
    cCtx.stroke();

    bCtx.strokeStyle = i % 2 === 0 ? '#5c5c5c' : '#a4a4a4';
    bCtx.globalAlpha = 0.16;
    bCtx.lineWidth = 1.5;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.bezierCurveTo(size * 0.33, y + 4, size * 0.66, y - 4, size, y);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

function createWovenRattanTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const cellX = Math.floor(u * 12);
      const cellY = Math.floor(v * 12);
      const fx = (u * 12) % 1;
      const fy = (v * 12) % 1;
      const warpOver = (cellX + cellY) % 2 === 0;
      const profile = warpOver ? Math.sin(fx * Math.PI) : Math.sin(fy * Math.PI);
      const fiber = Math.sin((warpOver ? fy : fx) * Math.PI * 3) * 0.08;
      const grain = (pseudoRandom(x * 19.3 + y * 47.1) - 0.5) * 0.08;
      const val = Math.max(0.15, Math.min(1, 0.35 + profile * 0.55 + fiber + grain));

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(138 + val * 76);
      cImg.data[idx + 1] = Math.round(98 + val * 62);
      cImg.data[idx + 2] = Math.round(52 + val * 38);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(50 + val * 190);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  return { map, bumpMap };
}

function createLinenFabricTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { map: null, bumpMap: null };

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const weave =
        Math.sin(u * Math.PI * 64) * 0.04 +
        Math.sin(v * Math.PI * 64) * 0.04 +
        (periodicFbm2D(u, v, 8, 71) - 0.5) * 0.08;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(222 + weave * 55);
      cImg.data[idx + 1] = Math.round(212 + weave * 52);
      cImg.data[idx + 2] = Math.round(194 + weave * 46);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(128 + weave * 480);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = Math.max(0, Math.min(255, bVal));
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  return { map, bumpMap };
}

function createEntranceSignTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep bronze-walnut architectural plaque background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2b2016');
  bg.addColorStop(0.5, '#36281b');
  bg.addColorStop(1, '#261c13');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle champagne-gold double border
  ctx.strokeStyle = '#d4b06a';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(212, 176, 106, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Minimalist lotus / arch crest at top center
  ctx.strokeStyle = '#e0bc6f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, 48, 10, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 18, 48);
  ctx.lineTo(w / 2 + 18, 48);
  ctx.stroke();

  // Brand title
  ctx.fillStyle = '#f3e7ce';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 34px Georgia, "Times New Roman", serif';
  ctx.fillText('SAMBODHI RETREAT', w / 2, 98);

  // Subtle subtitle
  ctx.fillStyle = '#d4b06a';
  ctx.font = '500 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('SANCTUARY  ·  NATURE  ·  SERENITY', w / 2, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGalleryFallbackPanelTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm museum oatmeal linen gradient
  const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65);
  grad.addColorStop(0, '#ebe3d3');
  grad.addColorStop(1, '#d8ccb7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle woven linen cross-hatch
  ctx.strokeStyle = 'rgba(130, 114, 90, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  for (let j = 0; j < h; j += 6) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(w, j);
    ctx.stroke();
  }

  // Delicate architectural bronze-gold hairline border
  ctx.strokeStyle = 'rgba(166, 134, 78, 0.48)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Minimalist centered lotus / pavilion emblem
  const cx = w / 2;
  const cy = h / 2 - 8;
  ctx.strokeStyle = 'rgba(150, 118, 64, 0.58)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy);
  ctx.lineTo(cx + 32, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 28);
  ctx.quadraticCurveTo(cx + 12, cy - 14, cx, cy);
  ctx.quadraticCurveTo(cx - 12, cy - 14, cx, cy - 28);
  ctx.stroke();

  ctx.fillStyle = 'rgba(120, 96, 56, 0.65)';
  ctx.font = '500 13px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAMBODHI COLLECTION', cx, cy + 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createPavilionMaterials(): PavilionMaterialSet {
  const plaster = createSandstoneTextures(
    PAVILION_PALETTE.sandstone,
    '#b59469',
    '#f0dbb9',
    5,
    false
  );
  const cladding = createSandstoneTextures(
    PAVILION_PALETTE.sandstoneDark,
    '#876a46',
    '#cfa97d',
    4,
    true
  );
  const flagstone = createFlagstoneTextures(1);
  const gardenSoil = createOrganicTerrainTextures(
    [82, 71, 56],
    [60, 51, 40],
    [102, 89, 71],
    18,
    17
  );
  const lawnTex = createOrganicTerrainTextures(
    [76, 108, 70],
    [54, 82, 52],
    [98, 130, 84],
    34,
    41
  );
  const wood = createWoodTextures(PAVILION_PALETTE.teakWood, '#45260e');
  const pavilionTeakTex = createWoodTextures('#a86e3b', '#563316');
  const rattanTex = createWovenRattanTextures();
  const linenTex = createLinenFabricTextures();
  const entranceSignTex = createEntranceSignTexture();
  const galleryFallbackTex = createGalleryFallbackPanelTexture();
  const barkTex = createBarkTextures();
  const foliageTex = createFoliageTextures();
  const palmFrondTex = createPalmFrondTexture();
  const fernFrondTex = createFernFrondTexture();
  const leafClusterTex = createLeafClusterTexture();
  const waterfallTex = createWaterfallTextures();
  const waterNormalTex = createWaterNormalTexture();
  const rockTex = createOrganicTerrainTextures(
    [108, 102, 86],
    [56, 62, 44],
    [148, 138, 118],
    4,
    63
  );

  const gardenGround = new THREE.MeshStandardMaterial({
    color: '#6e604d',
    map: gardenSoil.map,
    bumpMap: gardenSoil.bumpMap,
    bumpScale: 0.05,
    roughness: 0.94,
    metalness: 0.01,
  });

  const gardenLawn = new THREE.MeshStandardMaterial({
    color: '#688a60',
    map: lawnTex.map,
    bumpMap: lawnTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.92,
    metalness: 0.01,
  });

  const subBaseStone = new THREE.MeshStandardMaterial({
    color: '#958875',
    map: cladding.map,
    bumpMap: cladding.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });

  const sandstoneWall = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.sandstone,
    map: plaster.map,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.04,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const sandstoneDark = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.sandstoneDark,
    map: cladding.map,
    bumpMap: cladding.bumpMap,
    bumpScale: 0.06,
    roughness: 0.86,
    metalness: 0.03,
  });

  const flagstoneFloor = new THREE.MeshStandardMaterial({
    color: '#d8ccb9',
    map: flagstone.map,
    bumpMap: flagstone.bumpMap,
    bumpScale: 0.055,
    roughnessMap: flagstone.roughnessMap,
    roughness: 0.72,
    metalness: 0.04,
  });

  const teakWood = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.teakWood,
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.03,
    roughness: 0.56,
    metalness: 0.06,
  });

  const darkWalnut = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.darkWalnut,
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.025,
    roughness: 0.52,
    metalness: 0.08,
  });

  const antiqueBronze = new THREE.MeshStandardMaterial({
    color: '#a88746',
    roughness: 0.42,
    metalness: 0.72,
  });

  const amberLed = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.amberLed,
    emissive: new THREE.Color(PAVILION_PALETTE.amberLed),
    emissiveIntensity: 1.05,
    roughness: 0.36,
  });

  const creamCushion = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.creamCushion,
    roughness: 0.92,
    metalness: 0.0,
  });

  const rattan = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.rattan,
    emissive: new THREE.Color('#ffaa44'),
    emissiveIntensity: 0.6,
    roughness: 0.68,
  });

  const waterSurface = new THREE.MeshPhysicalMaterial({
    color: '#194d42',
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.08,
    metalness: 0.14,
    transmission: 0.18,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.92,
  });

  const waterfallSheet = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.waterfallFoam,
    map: waterfallTex.map,
    alphaMap: waterfallTex.alphaMap,
    emissive: new THREE.Color('#d2eae7'),
    emissiveIntensity: 0.28,
    roughness: 0.14,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const waterfallFoamLayer = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: waterfallTex.map,
    alphaMap: waterfallTex.alphaMap,
    emissive: new THREE.Color('#e4f5f3'),
    emissiveIntensity: 0.32,
    roughness: 0.2,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mossRock = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.12,
    roughness: 0.88,
    metalness: 0.03,
    vertexColors: true,
  });

  const mossCap = new THREE.MeshStandardMaterial({
    color: '#527a34',
    map: foliageTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.95,
    metalness: 0.01,
  });

  const pebble = new THREE.MeshStandardMaterial({
    color: PAVILION_PALETTE.pebble,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.05,
    roughness: 0.72,
    metalness: 0.04,
  });

  const riverPebble = new THREE.MeshStandardMaterial({
    color: '#dfd6c5',
    roughness: 0.46,
    metalness: 0.04,
  });

  const lotusPink = new THREE.MeshStandardMaterial({
    color: '#f29ab4',
    emissive: new THREE.Color('#5a1e2e'),
    emissiveIntensity: 0.12,
    roughness: 0.46,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const lilyPad = new THREE.MeshStandardMaterial({
    color: '#4e8f48',
    map: foliageTex.map,
    roughness: 0.56,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const barkBrown = new THREE.MeshStandardMaterial({
    color: '#9e8b76',
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.09,
    roughness: 0.9,
    metalness: 0.01,
  });

  const palmCrownshaft = new THREE.MeshStandardMaterial({
    color: '#58753e',
    map: barkTex.map,
    roughness: 0.68,
    metalness: 0.02,
  });

  const foliageDeep = new THREE.MeshStandardMaterial({
    color: '#3f643c',
    map: foliageTex.map,
    bumpMap: foliageTex.bumpMap,
    bumpScale: 0.03,
    roughnessMap: foliageTex.roughnessMap,
    roughness: 0.6,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const foliageMid = new THREE.MeshStandardMaterial({
    color: '#568045',
    map: foliageTex.map,
    bumpMap: foliageTex.bumpMap,
    bumpScale: 0.03,
    roughnessMap: foliageTex.roughnessMap,
    roughness: 0.54,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const foliageLight = new THREE.MeshStandardMaterial({
    color: '#739c52',
    map: foliageTex.map,
    bumpMap: foliageTex.bumpMap,
    bumpScale: 0.025,
    roughnessMap: foliageTex.roughnessMap,
    roughness: 0.5,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const foliageBurgundy = new THREE.MeshStandardMaterial({
    color: '#8f283c',
    map: foliageTex.map,
    bumpMap: foliageTex.bumpMap,
    bumpScale: 0.03,
    roughnessMap: foliageTex.roughnessMap,
    roughness: 0.52,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const palmFrond = new THREE.MeshStandardMaterial({
    color: '#b4cc8a',
    map: palmFrondTex,
    alphaTest: 0.28,
    roughness: 0.52,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const fernFrond = new THREE.MeshStandardMaterial({
    color: '#9ec46a',
    map: fernFrondTex,
    alphaTest: 0.3,
    roughness: 0.56,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });

  const canopyFoliage = new THREE.MeshStandardMaterial({
    color: '#bcd19c',
    map: leafClusterTex,
    alphaTest: 0.34,
    roughness: 0.62,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });

  const pavilionTeak = new THREE.MeshStandardMaterial({
    color: '#b07845',
    map: pavilionTeakTex.map,
    bumpMap: pavilionTeakTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.54,
    metalness: 0.04,
  });

  const pavilionWalnut = new THREE.MeshStandardMaterial({
    color: '#5a3921',
    map: pavilionTeakTex.map,
    bumpMap: pavilionTeakTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.5,
    metalness: 0.05,
  });

  const pavilionSandstone = new THREE.MeshStandardMaterial({
    color: '#d6be9a',
    map: plaster.map,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.032,
    roughness: 0.82,
    metalness: 0.02,
  });

  const pavilionPlanterStone = new THREE.MeshStandardMaterial({
    color: '#bfa37b',
    map: cladding.map,
    bumpMap: cladding.bumpMap,
    bumpScale: 0.045,
    roughness: 0.84,
    metalness: 0.02,
  });

  const pavilionCushion = new THREE.MeshStandardMaterial({
    color: '#dfd5c3',
    map: linenTex.map,
    bumpMap: linenTex.bumpMap,
    bumpScale: 0.016,
    roughness: 0.94,
    metalness: 0.0,
  });

  const pavilionRattan = new THREE.MeshStandardMaterial({
    color: '#c89c62',
    map: rattanTex.map,
    bumpMap: rattanTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const pavilionBronze = new THREE.MeshStandardMaterial({
    color: '#6e5736',
    roughness: 0.38,
    metalness: 0.78,
  });

  const pavilionSoil = new THREE.MeshStandardMaterial({
    color: '#463728',
    map: gardenSoil.map,
    bumpMap: gardenSoil.bumpMap,
    bumpScale: 0.07,
    roughness: 0.96,
    metalness: 0.01,
  });

  const pavilionLanternGlow = new THREE.MeshStandardMaterial({
    color: '#ffcf86',
    emissive: new THREE.Color('#ffaa4a'),
    emissiveIntensity: 0.72,
    roughness: 0.45,
    transparent: true,
    opacity: 0.92,
  });

  const pavilionOculusGlow = new THREE.MeshStandardMaterial({
    color: '#ffd089',
    emissive: new THREE.Color('#ffb454'),
    emissiveIntensity: 0.52,
    roughness: 0.42,
  });

  const entranceTeak = new THREE.MeshStandardMaterial({
    color: '#ad7340',
    map: pavilionTeakTex.map,
    bumpMap: pavilionTeakTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.52,
    metalness: 0.04,
  });

  const entranceWalnut = new THREE.MeshStandardMaterial({
    color: '#563720',
    map: pavilionTeakTex.map,
    bumpMap: pavilionTeakTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.48,
    metalness: 0.05,
  });

  const entranceSandstone = new THREE.MeshStandardMaterial({
    color: '#d8c09c',
    map: plaster.map,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.035,
    roughness: 0.82,
    metalness: 0.02,
  });

  const entranceSandstoneDark = new THREE.MeshStandardMaterial({
    color: '#c2a278',
    map: cladding.map,
    bumpMap: cladding.bumpMap,
    bumpScale: 0.045,
    roughness: 0.84,
    metalness: 0.02,
  });

  const entranceBronze = new THREE.MeshStandardMaterial({
    color: '#6b5435',
    roughness: 0.36,
    metalness: 0.8,
  });

  const entranceLanternGlow = new THREE.MeshStandardMaterial({
    color: '#ffd28e',
    emissive: new THREE.Color('#ffaa4a'),
    emissiveIntensity: 0.68,
    roughness: 0.42,
    transparent: true,
    opacity: 0.92,
  });

  const entranceSignPlaque = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: entranceSignTex,
    roughness: 0.42,
    metalness: 0.15,
  });

  const galleryMatBoard = new THREE.MeshStandardMaterial({
    color: '#ebe4d6',
    roughness: 0.9,
    metalness: 0.0,
  });

  const galleryPhotoFallback = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: galleryFallbackTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  const galleryMatteBlack = new THREE.MeshStandardMaterial({
    color: '#222224',
    roughness: 0.66,
    metalness: 0.28,
  });

  return {
    gardenGround,
    gardenLawn,
    subBaseStone,
    sandstoneWall,
    sandstoneDark,
    flagstoneFloor,
    teakWood,
    darkWalnut,
    antiqueBronze,
    amberLed,
    creamCushion,
    rattan,
    waterSurface,
    waterfallSheet,
    waterfallFoamLayer,
    mossRock,
    mossCap,
    pebble,
    riverPebble,
    lotusPink,
    lilyPad,
    barkBrown,
    palmCrownshaft,
    foliageDeep,
    foliageMid,
    foliageLight,
    foliageBurgundy,
    palmFrond,
    fernFrond,
    canopyFoliage,
    pavilionTeak,
    pavilionWalnut,
    pavilionSandstone,
    pavilionPlanterStone,
    pavilionCushion,
    pavilionRattan,
    pavilionBronze,
    pavilionSoil,
    pavilionLanternGlow,
    pavilionOculusGlow,
    entranceTeak,
    entranceWalnut,
    entranceSandstone,
    entranceSandstoneDark,
    entranceBronze,
    entranceLanternGlow,
    entranceSignPlaque,
    galleryMatBoard,
    galleryPhotoFallback,
    galleryMatteBlack,
    dispose: () => {
      plaster.map?.dispose();
      plaster.bumpMap?.dispose();
      cladding.map?.dispose();
      cladding.bumpMap?.dispose();
      flagstone.map?.dispose();
      flagstone.bumpMap?.dispose();
      flagstone.roughnessMap?.dispose();
      gardenSoil.map?.dispose();
      gardenSoil.bumpMap?.dispose();
      lawnTex.map?.dispose();
      lawnTex.bumpMap?.dispose();
      wood.map?.dispose();
      wood.bumpMap?.dispose();
      pavilionTeakTex.map?.dispose();
      pavilionTeakTex.bumpMap?.dispose();
      rattanTex.map?.dispose();
      rattanTex.bumpMap?.dispose();
      linenTex.map?.dispose();
      linenTex.bumpMap?.dispose();
      entranceSignTex?.dispose();
      galleryFallbackTex?.dispose();
      barkTex.map?.dispose();
      barkTex.bumpMap?.dispose();
      foliageTex.map?.dispose();
      foliageTex.bumpMap?.dispose();
      foliageTex.roughnessMap?.dispose();
      palmFrondTex?.dispose();
      fernFrondTex?.dispose();
      leafClusterTex?.dispose();
      waterfallTex.map?.dispose();
      waterfallTex.alphaMap?.dispose();
      waterNormalTex?.dispose();
      rockTex.map?.dispose();
      rockTex.bumpMap?.dispose();
      gardenGround.dispose();
      gardenLawn.dispose();
      subBaseStone.dispose();
      sandstoneWall.dispose();
      sandstoneDark.dispose();
      flagstoneFloor.dispose();
      teakWood.dispose();
      darkWalnut.dispose();
      antiqueBronze.dispose();
      amberLed.dispose();
      creamCushion.dispose();
      rattan.dispose();
      waterSurface.dispose();
      waterfallSheet.dispose();
      waterfallFoamLayer.dispose();
      mossRock.dispose();
      mossCap.dispose();
      pebble.dispose();
      riverPebble.dispose();
      lotusPink.dispose();
      lilyPad.dispose();
      barkBrown.dispose();
      palmCrownshaft.dispose();
      foliageDeep.dispose();
      foliageMid.dispose();
      foliageLight.dispose();
      foliageBurgundy.dispose();
      palmFrond.dispose();
      fernFrond.dispose();
      canopyFoliage.dispose();
      pavilionTeak.dispose();
      pavilionWalnut.dispose();
      pavilionSandstone.dispose();
      pavilionPlanterStone.dispose();
      pavilionCushion.dispose();
      pavilionRattan.dispose();
      pavilionBronze.dispose();
      pavilionSoil.dispose();
      pavilionLanternGlow.dispose();
      pavilionOculusGlow.dispose();
      entranceTeak.dispose();
      entranceWalnut.dispose();
      entranceSandstone.dispose();
      entranceSandstoneDark.dispose();
      entranceBronze.dispose();
      entranceLanternGlow.dispose();
      entranceSignPlaque.dispose();
      galleryMatBoard.dispose();
      galleryPhotoFallback.dispose();
      galleryMatteBlack.dispose();
    },
  };
}
