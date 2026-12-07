import * as THREE from 'three';

/**
 * Deterministic pseudo-random generator for reproducible procedural textures.
 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface StudioTextures {
  clayBumpMap: THREE.CanvasTexture;
  clayRoughnessMap: THREE.CanvasTexture;
  travertineAlbedoMap: THREE.CanvasTexture;
  travertineBumpMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates zero-dependency procedural textures for clay sculpting micro-grain,
 * honed warm travertine plinth stone, and soft radial hoof/body contact shadows.
 */
export function createStudioTextures(maxAnisotropy: number): StudioTextures {
  const anisotropy = Math.max(1, Math.min(maxAnisotropy, 8));

  // 1. Sculpting Clay Micro-Grain Bump & Roughness Maps
  const claySize = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = claySize;
  bumpCanvas.height = claySize;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(claySize, claySize);
  const rand = mulberry32(4219);

  // Subtle multi-frequency sculpting grain + gentle directional rake strokes
  for (let y = 0; y < claySize; y++) {
    const waveY = Math.sin((y / claySize) * Math.PI * 12) * 5;
    for (let x = 0; x < claySize; x++) {
      const idx = (y * claySize + x) * 4;
      const fine = (rand() - 0.5) * 26;
      const broad =
        Math.sin((x / claySize) * Math.PI * 8 + waveY * 0.08) * 9 +
        Math.cos(((x + y) / claySize) * Math.PI * 10) * 6;
      const v = Math.max(0, Math.min(255, Math.round(128 + fine + broad)));
      bImg.data[idx] = v;
      bImg.data[idx + 1] = v;
      bImg.data[idx + 2] = v;
      bImg.data[idx + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);

  // Softly blur micro-grain by overlaying subtle translucent sculpting strokes
  bCtx.globalAlpha = 0.08;
  for (let i = 0; i < 160; i++) {
    const x = rand() * claySize;
    const y = rand() * claySize;
    const w = 18 + rand() * 55;
    const h = 3 + rand() * 8;
    bCtx.fillStyle = rand() > 0.5 ? '#ffffff' : '#000000';
    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate((rand() - 0.5) * 0.45);
    bCtx.fillRect(-w / 2, -h / 2, w, h);
    bCtx.restore();
  }

  const clayBumpMap = new THREE.CanvasTexture(bumpCanvas);
  clayBumpMap.wrapS = THREE.RepeatWrapping;
  clayBumpMap.wrapT = THREE.RepeatWrapping;
  clayBumpMap.repeat.set(6, 6);
  clayBumpMap.colorSpace = THREE.NoColorSpace;
  clayBumpMap.anisotropy = anisotropy;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(256, 256);
  const randR = mulberry32(9911);
  for (let i = 0; i < 256 * 256; i++) {
    const idx = i * 4;
    const v = Math.max(150, Math.min(235, Math.round(192 + (randR() - 0.5) * 34)));
    rImg.data[idx] = v;
    rImg.data[idx + 1] = v;
    rImg.data[idx + 2] = v;
    rImg.data[idx + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);
  const clayRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  clayRoughnessMap.wrapS = THREE.RepeatWrapping;
  clayRoughnessMap.wrapT = THREE.RepeatWrapping;
  clayRoughnessMap.repeat.set(4, 4);
  clayRoughnessMap.colorSpace = THREE.NoColorSpace;
  clayRoughnessMap.anisotropy = anisotropy;

  // 2. Honed Warm Travertine Stone Plinth Texture
  const stoneSize = 512;
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = stoneSize;
  stoneCanvas.height = stoneSize;
  const sCtx = stoneCanvas.getContext('2d')!;
  sCtx.fillStyle = '#D9D0C4';
  sCtx.fillRect(0, 0, stoneSize, stoneSize);

  const randS = mulberry32(7731);
  // Soft sedimentary limestone bands
  for (let i = 0; i < 90; i++) {
    const y = randS() * stoneSize;
    const h = 4 + randS() * 18;
    const tone = randS() > 0.45 ? 'rgba(186, 174, 158, 0.22)' : 'rgba(235, 229, 220, 0.28)';
    sCtx.fillStyle = tone;
    sCtx.fillRect(0, y, stoneSize, h);
  }
  // Fine mineral flecks & travertine pores
  for (let i = 0; i < 1800; i++) {
    const x = randS() * stoneSize;
    const y = randS() * stoneSize;
    const rx = 1 + randS() * 5;
    const ry = 0.6 + randS() * 1.8;
    sCtx.fillStyle =
      randS() > 0.5 ? 'rgba(148, 136, 121, 0.14)' : 'rgba(244, 240, 234, 0.18)';
    sCtx.fillRect(x, y, rx, ry);
  }
  // Subtle concentric architectural turntable rings on plinth top
  sCtx.strokeStyle = 'rgba(130, 118, 104, 0.16)';
  sCtx.lineWidth = 1.5;
  for (const r of [110, 175, 228]) {
    sCtx.beginPath();
    sCtx.arc(stoneSize / 2, stoneSize / 2, r, 0, Math.PI * 2);
    sCtx.stroke();
  }

  const travertineAlbedoMap = new THREE.CanvasTexture(stoneCanvas);
  travertineAlbedoMap.wrapS = THREE.RepeatWrapping;
  travertineAlbedoMap.wrapT = THREE.RepeatWrapping;
  travertineAlbedoMap.colorSpace = THREE.SRGBColorSpace;
  travertineAlbedoMap.anisotropy = anisotropy;

  const stoneBumpCanvas = document.createElement('canvas');
  stoneBumpCanvas.width = 256;
  stoneBumpCanvas.height = 256;
  const sbCtx = stoneBumpCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = randS() * 256;
    const y = randS() * 256;
    sbCtx.fillStyle = randS() > 0.5 ? 'rgba(210,210,210,0.16)' : 'rgba(60,60,60,0.22)';
    sbCtx.fillRect(x, y, 2 + randS() * 6, 1 + randS() * 2);
  }
  const travertineBumpMap = new THREE.CanvasTexture(stoneBumpCanvas);
  travertineBumpMap.wrapS = THREE.RepeatWrapping;
  travertineBumpMap.wrapT = THREE.RepeatWrapping;
  travertineBumpMap.colorSpace = THREE.NoColorSpace;
  travertineBumpMap.anisotropy = anisotropy;

  // 3. Soft Radial Contact Shadow Map (grounded under hooves & belly)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 512;
  shadowCanvas.height = 512;
  const shCtx = shadowCanvas.getContext('2d')!;
  shCtx.clearRect(0, 0, 512, 512);

  // Soft overall body ambient occlusion oval
  const bodyGrad = shCtx.createRadialGradient(256, 256, 20, 256, 256, 210);
  bodyGrad.addColorStop(0, 'rgba(38, 30, 22, 0.34)');
  bodyGrad.addColorStop(0.55, 'rgba(38, 30, 22, 0.14)');
  bodyGrad.addColorStop(1, 'rgba(38, 30, 22, 0)');
  shCtx.save();
  shCtx.scale(0.68, 1.0);
  shCtx.fillStyle = bodyGrad;
  shCtx.fillRect(0, 0, 512 / 0.68, 512);
  shCtx.restore();

  // Four darker grounded hoof contact pockets aligned to stance coordinates
  // Plane is 2.6m x 2.6m centered at (0, 0.004, -0.05)
  const hoofSpots: Array<[number, number, number]> = [
    [0.145, 0.545, 30], // Right fore
    [-0.145, 0.545, 30], // Left fore
    [0.15, -0.57, 30], // Right hind
    [-0.15, -0.57, 30], // Left hind
  ];
  for (const [wx, wz, rad] of hoofSpots) {
    const px = 256 + (wx / 2.6) * 512;
    const py = 256 + ((wz + 0.05) / 2.6) * 512;
    const hGrad = shCtx.createRadialGradient(px, py, 3, px, py, rad);
    hGrad.addColorStop(0, 'rgba(26, 20, 14, 0.62)');
    hGrad.addColorStop(0.45, 'rgba(26, 20, 14, 0.24)');
    hGrad.addColorStop(1, 'rgba(26, 20, 14, 0)');
    shCtx.fillStyle = hGrad;
    shCtx.beginPath();
    shCtx.arc(px, py, rad, 0, Math.PI * 2);
    shCtx.fill();
  }

  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.anisotropy = anisotropy;

  return {
    clayBumpMap,
    clayRoughnessMap,
    travertineAlbedoMap,
    travertineBumpMap,
    contactShadowMap,
    dispose: () => {
      clayBumpMap.dispose();
      clayRoughnessMap.dispose();
      travertineAlbedoMap.dispose();
      travertineBumpMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
