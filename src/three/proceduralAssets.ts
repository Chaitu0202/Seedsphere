import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CropCategory, SeedVariety } from '../types/seedsphere';

export type CropMorphology = 'rice' | 'millet' | 'pulses' | 'oilseed';
export type RootMorphology = 'shallow_fibrous' | 'deep_taproot';

export function getCropMorphology(category: CropCategory): CropMorphology {
  if (category === 'Rice') return 'rice';
  if (category === 'Millets' || category === 'Cereals' || category === 'Wheat') return 'millet';
  if (category === 'Pulses' || category === 'Vegetables') return 'pulses';
  return 'oilseed';
}

export function getRootMorphology(seed: SeedVariety): RootMorphology {
  if (
    seed.cropCategory === 'Millets' ||
    seed.cropCategory === 'Pulses' ||
    seed.cropCategory === 'Oilseeds' ||
    seed.tolerance.drought === 'Verified High'
  ) {
    return 'deep_taproot';
  }
  return 'shallow_fibrous';
}

function normalizeAndMerge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepared = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    raw.dispose();
    return g;
  });

  const merged = mergeGeometries(prepared, false);
  prepared.forEach((p) => p.dispose());
  if (!merged) {
    return new THREE.ConeGeometry(0.08, 1.0, 5);
  }
  merged.computeVertexNormals();
  return merged;
}

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates procedural topsoil albedo + bump maps with tilled furrow channels and granular loam texture.
 */
export function createTopsoilTextures(maxAnisotropy: number) {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#8b6a48';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Furrow bands across plots
  for (let y = 0; y < size; y += 24) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 24);
    grad.addColorStop(0, 'rgba(35, 22, 12, 0.28)');
    grad.addColorStop(0.5, 'rgba(255, 232, 198, 0.14)');
    grad.addColorStop(1, 'rgba(35, 22, 12, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, size, 24);

    const bGrad = bCtx.createLinearGradient(0, y, 0, y + 24);
    bGrad.addColorStop(0, '#444444');
    bGrad.addColorStop(0.5, '#d2d2d2');
    bGrad.addColorStop(1, '#444444');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, y, size, 24);
  }

  // Granular soil clods & mineral flecks
  for (let i = 0; i < 4800; i++) {
    const x = seededNoise(i * 1.13) * size;
    const y = seededNoise(i * 2.71) * size;
    const r = 0.8 + seededNoise(i * 3.97) * 2.8;
    const bright = seededNoise(i * 5.23) > 0.5;
    ctx.fillStyle = bright ? 'rgba(196, 160, 118, 0.18)' : 'rgba(42, 26, 14, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = bright ? 'rgba(220,220,220,0.28)' : 'rgba(35,35,35,0.28)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generates stratified soil horizon texture (O/A Topsoil, B Subsoil clay illuviation, C Bedrock strata).
 */
export function createSoilStrataTextures(maxAnisotropy: number) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#4d3623'); // O/A Topsoil humus
  grad.addColorStop(0.28, '#65442b');
  grad.addColorStop(0.34, '#8a5232'); // B-Horizon clay/iron rich red-brown
  grad.addColorStop(0.68, '#73442b');
  grad.addColorStop(0.73, '#524943'); // C-Horizon weathered regolith / bedrock
  grad.addColorStop(1.0, '#3a3531');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Sedimentary mineral streaks & pebbles
  for (let i = 0; i < 1600; i++) {
    const x = seededNoise(i * 1.9) * w;
    const y = seededNoise(i * 4.3) * h;
    const rx = 2 + seededNoise(i * 7.1) * 10;
    const ry = 1 + seededNoise(i * 8.7) * 3.5;
    if (y > h * 0.72) {
      ctx.fillStyle = seededNoise(i * 9.3) > 0.5 ? 'rgba(130, 124, 118, 0.35)' : 'rgba(28, 25, 22, 0.4)';
    } else if (y > h * 0.32) {
      ctx.fillStyle = seededNoise(i * 9.3) > 0.5 ? 'rgba(176, 108, 66, 0.25)' : 'rgba(72, 38, 20, 0.28)';
    } else {
      ctx.fillStyle = seededNoise(i * 9.3) > 0.5 ? 'rgba(120, 88, 56, 0.25)' : 'rgba(32, 20, 10, 0.3)';
    }
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(2, 1);
  map.anisotropy = maxAnisotropy;
  return { map };
}

/**
 * Generates monocrystalline silicon PV solar panel grid texture.
 */
export function createSolarCellTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f2557';
  ctx.fillRect(0, 0, size, size);

  const cols = 6;
  const rows = 4;
  const cw = size / cols;
  const ch = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellGrad = ctx.createLinearGradient(c * cw, r * ch, (c + 1) * cw, (r + 1) * ch);
      cellGrad.addColorStop(0, '#163878');
      cellGrad.addColorStop(1, '#0b1d42');
      ctx.fillStyle = cellGrad;
      ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates veined botanical foliage texture for instanced crops.
 */
export function createCropBladeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, '#a3b888');
  grad.addColorStop(0.55, '#d6ecc2');
  grad.addColorStop(1, '#f4f8cf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  for (let x = 16; x < size; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, size);
    ctx.lineTo(x, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Distant surrounding agricultural terrace grid texture.
 */
export function createGroundSkirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#aec6a4';
  ctx.fillRect(0, 0, size, size);

  const colors = ['rgba(128, 165, 114, 0.32)', 'rgba(182, 198, 146, 0.25)', 'rgba(98, 136, 92, 0.24)'];
  const step = 64;
  for (let r = 0; r < size / step; r++) {
    for (let c = 0; c < size / step; c++) {
      ctx.fillStyle = colors[(r * 3 + c) % colors.length];
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Paddy / Rice plant geometry: clustered tillers + arched blades + drooping grain panicle.
 */
export function buildRicePlantGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Central culm
  const stem = new THREE.CylinderGeometry(0.016, 0.028, 0.84, 5);
  stem.translate(0, 0.42, 0);
  parts.push(stem);

  // 4 arched tillered leaf blades
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.35;
    const blade = new THREE.ConeGeometry(0.032, 0.52, 4);
    blade.scale(1.0, 1.0, 0.28);
    blade.translate(0, 0.26, 0);
    blade.rotateZ(0.42);
    blade.rotateY(angle);
    blade.translate(0, 0.14 + (i % 2) * 0.1, 0);
    parts.push(blade);
  }

  // Arched rice panicle grain cluster
  const panicle = new THREE.CylinderGeometry(0.012, 0.036, 0.3, 5);
  panicle.translate(0, 0.15, 0);
  panicle.rotateZ(-0.48);
  panicle.translate(0.03, 0.78, 0);
  parts.push(panicle);

  const tip = new THREE.ConeGeometry(0.025, 0.16, 5);
  tip.translate(0, 0.08, 0);
  tip.rotateZ(-0.78);
  tip.translate(0.14, 0.99, 0);
  parts.push(tip);

  return normalizeAndMerge(parts);
}

/**
 * Millet plant geometry: sturdy stalk + broad clasping leaves + thick cylindrical spike ear.
 */
export function buildMilletPlantGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const stalk = new THREE.CylinderGeometry(0.024, 0.038, 0.92, 6);
  stalk.translate(0, 0.46, 0);
  parts.push(stalk);

  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const leaf = new THREE.ConeGeometry(0.048, 0.48, 4);
    leaf.scale(1.1, 1.0, 0.22);
    leaf.translate(0, 0.24, 0);
    leaf.rotateZ(0.55);
    leaf.rotateY(angle);
    leaf.translate(0, 0.22 + i * 0.09, 0);
    parts.push(leaf);
  }

  // Dense foxtail/pearl millet panicle spike
  const spike = new THREE.CapsuleGeometry(0.048, 0.22, 4, 7);
  spike.rotateZ(-0.18);
  spike.translate(0.03, 0.96, 0);
  parts.push(spike);

  return normalizeAndMerge(parts);
}

/**
 * Pulse / Legume geometry: branching woody stem + compound bush canopy + pod clusters.
 */
export function buildPulsePlantGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const mainStem = new THREE.CylinderGeometry(0.022, 0.035, 0.56, 5);
  mainStem.translate(0, 0.28, 0);
  parts.push(mainStem);

  const offsets: Array<[number, number, number, number]> = [
    [0, 0.58, 0, 0.17],
    [0.11, 0.46, 0.08, 0.12],
    [-0.1, 0.48, -0.07, 0.12],
    [0.06, 0.44, -0.1, 0.11],
  ];
  for (const [ox, oy, oz, r] of offsets) {
    const puff = new THREE.DodecahedronGeometry(r, 0);
    puff.scale(1.15, 0.82, 1.15);
    puff.translate(ox, oy, oz);
    parts.push(puff);
  }

  return normalizeAndMerge(parts);
}

/**
 * Oilseed / Mustard / Groundnut rosette & umbel geometry.
 */
export function buildOilseedPlantGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const stem = new THREE.CylinderGeometry(0.02, 0.03, 0.65, 5);
  stem.translate(0, 0.325, 0);
  parts.push(stem);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const leaf = new THREE.DodecahedronGeometry(0.095, 0);
    leaf.scale(1.3, 0.32, 0.9);
    leaf.translate(Math.cos(a) * 0.1, 0.24 + (i % 2) * 0.07, Math.sin(a) * 0.1);
    parts.push(leaf);
  }

  const crown = new THREE.CylinderGeometry(0.14, 0.05, 0.16, 6);
  crown.translate(0, 0.68, 0);
  parts.push(crown);

  return normalizeAndMerge(parts);
}

/**
 * Shallow fibrous root crown (0 down to -0.45m) characteristic of paddy rice.
 */
export function buildShallowFibrousRootGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const rootlet = new THREE.ConeGeometry(0.018, 0.42, 4);
    rootlet.rotateX(Math.PI);
    rootlet.translate(0, -0.21, 0);
    rootlet.rotateZ(0.45 + (i % 2) * 0.18);
    rootlet.rotateY(angle);
    parts.push(rootlet);
  }
  return normalizeAndMerge(parts);
}

/**
 * Deep drought-foraging taproot architecture (0 down to -1.35m) for millets & pulses.
 */
export function buildDeepTaprootGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const tap = new THREE.ConeGeometry(0.032, 1.32, 5);
  tap.rotateX(Math.PI);
  tap.translate(0, -0.66, 0);
  parts.push(tap);

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.4;
    const depth = -0.22 - i * 0.18;
    const lateral = new THREE.ConeGeometry(0.015, 0.44, 4);
    lateral.rotateX(Math.PI);
    lateral.translate(0, -0.22, 0);
    lateral.rotateZ(0.88);
    lateral.rotateY(angle);
    lateral.translate(0, depth, 0);
    parts.push(lateral);
  }

  return normalizeAndMerge(parts);
}
