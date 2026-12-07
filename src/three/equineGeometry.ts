import * as THREE from 'three';

/**
 * Station definition for the continuous sagittal bi-rail loft
 * spanning Tail-Dock -> Croup -> Loin -> Back -> Barrel -> Withers -> Chest
 * -> Arched Neck -> Poll/Throatlatch -> Cranium/Jowl -> Forehead -> Nasal Bridge -> Muzzle.
 */
interface BiRailStation {
  topY: number;
  topZ: number;
  botY: number;
  botZ: number;
  rx: number; // primary lateral half-width (m)
  upperWidth: number; // width multiplier toward dorsal half (0.3 - 1.3)
  lowerWidth: number; // width multiplier toward ventral half (0.3 - 1.3)
  dorsalShape: number; // >0 = double-dome spine cleft (croup/loin); <0 = crisp crest (withers/neck)
  ventralShape: number; // >0 = pectoral/jaw cleft; <0 = keel ridge
  cheekBulge: number; // lateral mandibular jowl fullness (lower-mid cheek)
  browRidge: number; // supraorbital brow prominence
  orbitRecess: number; // orbital eye-socket depression
  nostrilFlare: number; // lateral nostril wing flare + subtle cavity
  lipPart: number; // horizontal mouth parting line near muzzle
  flankSwell: number; // subtle mid-barrel / shoulder / hip fullness
}

/**
 * Station definition for continuous anatomical limb lofts.
 * Marches top-to-bottom along the limb centerline.
 */
interface LimbStation {
  x: number; // lateral center (positive for right side; mirrored for left)
  y: number;
  z: number;
  rx: number; // medio-lateral half-width
  rzFront: number; // cranial (forward) half-depth
  rzBack: number; // caudal (rear) half-depth
  tendonBack: number; // >0 narrows rear into lean flexor/Achilles tendon profile
  medialFlat: number; // >0 flattens medial (inner) aspect slightly
  anteriorFlat: number; // >0 flattens anterior aspect (e.g., carpus/knee)
  tiltZ: number; // forward pitch of cross-section plane in radians
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function catmullRom1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * Samples an array of numeric-property station objects smoothly with Catmull-Rom
 * interpolation along normalized parameter u in [0, 1].
 */
function sampleStations<T extends object>(stations: T[], u: number): T {
  const n = stations.length;
  const scaled = clamp(u, 0, 1) * (n - 1);
  const idx = Math.min(Math.floor(scaled), n - 2);
  const t = scaled - idx;

  const s0 = stations[Math.max(0, idx - 1)] as Record<string, number>;
  const s1 = stations[idx] as Record<string, number>;
  const s2 = stations[Math.min(n - 1, idx + 1)] as Record<string, number>;
  const s3 = stations[Math.min(n - 1, idx + 2)] as Record<string, number>;

  const result: Record<string, number> = {};
  for (const key of Object.keys(s1)) {
    result[key] = catmullRom1D(s0[key], s1[key], s2[key], s3[key], t);
  }
  return result as T;
}

/**
 * Builds clean quad-loop contour lines (rings + flow meridians, zero triangle diagonals)
 * from a structured grid of vertices.
 */
function buildQuadLoopLines(
  ringPoints: THREE.Vector3[][],
  ringStep: number,
  meridianStep: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const numRings = ringPoints.length;
  const radialSegs = ringPoints[0].length;

  // Circumferential anatomical rings
  for (let i = 0; i < numRings; i += ringStep) {
    const ring = ringPoints[i];
    for (let j = 0; j < radialSegs; j++) {
      const pA = ring[j];
      const pB = ring[(j + 1) % radialSegs];
      positions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
    }
  }

  // Longitudinal anatomical flow meridians
  for (let j = 0; j < radialSegs; j += meridianStep) {
    for (let i = 0; i < numRings - 1; i++) {
      const pA = ringPoints[i][j];
      const pB = ringPoints[i + 1][j];
      positions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

/**
 * Builds a single continuous, watertight organic loft for the horse's
 * torso, chest, arched neck, throatlatch, cranium, jowl, orbital brows, nasal bridge, and muzzle.
 */
function buildTorsoNeckHeadGeometry(): {
  geometry: THREE.BufferGeometry;
  quadLines: THREE.BufferGeometry;
} {
  // Exact breed-neutral 15.2 hh (1.58 m wither height) sagittal anatomy stations
  // Marching monotonically from Rear (Buttock/Dock) -> Barrel -> Withers -> Neck -> Poll -> Muzzle
  const stations: BiRailStation[] = [
    // 0: Rear buttock / tail-dock closure (x=0 cap just behind ischial curve)
    {
      topY: 1.37,
      topZ: -0.825,
      botY: 1.24,
      botZ: -0.825,
      rx: 0.045,
      upperWidth: 0.9,
      lowerWidth: 0.9,
      dorsalShape: 0.01,
      ventralShape: 0.0,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0,
    },
    // 1: Point of buttock / upper hamstring curve
    {
      topY: 1.45,
      topZ: -0.76,
      botY: 1.11,
      botZ: -0.77,
      rx: 0.185,
      upperWidth: 1.0,
      lowerWidth: 0.96,
      dorsalShape: 0.045,
      ventralShape: 0.06,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.02,
    },
    // 2: Rear croup slope & upper thigh integration
    {
      topY: 1.525,
      topZ: -0.64,
      botY: 1.01,
      botZ: -0.65,
      rx: 0.258,
      upperWidth: 1.08,
      lowerWidth: 0.96,
      dorsalShape: 0.055,
      ventralShape: 0.05,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.04,
    },
    // 3: Croup peak (tuber sacrale, 1.55m — fractionally below 1.58m withers)
    {
      topY: 1.55,
      topZ: -0.50,
      botY: 0.975,
      botZ: -0.50,
      rx: 0.272,
      upperWidth: 1.08,
      lowerWidth: 0.92,
      dorsalShape: 0.05,
      ventralShape: 0.02,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.03,
    },
    // 4: Point of hip / flank tuck (athletic tuck-up ahead of stifle)
    {
      topY: 1.505,
      topZ: -0.34,
      botY: 0.955,
      botZ: -0.36,
      rx: 0.232,
      upperWidth: 1.02,
      lowerWidth: 0.84,
      dorsalShape: 0.035,
      ventralShape: 0.0,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.0,
    },
    // 5: Loin coupling -> rear ribcage
    {
      topY: 1.465,
      topZ: -0.16,
      botY: 0.86,
      botZ: -0.16,
      rx: 0.268,
      upperWidth: 0.96,
      lowerWidth: 1.04,
      dorsalShape: 0.028,
      ventralShape: -0.015,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.035,
    },
    // 6: Mid-back saddle cradle & deepest barrel / heart girth (y = 0.81m floor)
    {
      topY: 1.452,
      topZ: 0.04,
      botY: 0.81,
      botZ: 0.06,
      rx: 0.282,
      upperWidth: 0.92,
      lowerWidth: 1.06,
      dorsalShape: 0.022,
      ventralShape: -0.025,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.045,
    },
    // 7: Rear withers slope & girth groove
    {
      topY: 1.505,
      topZ: 0.22,
      botY: 0.815,
      botZ: 0.26,
      rx: 0.262,
      upperWidth: 0.80,
      lowerWidth: 1.0,
      dorsalShape: -0.02,
      ventralShape: -0.03,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.03,
    },
    // 8: Withers peak (1.58m!) & brisket floor
    {
      topY: 1.58,
      topZ: 0.36,
      botY: 0.855,
      botZ: 0.46,
      rx: 0.246,
      upperWidth: 0.62,
      lowerWidth: 0.96,
      dorsalShape: -0.055,
      ventralShape: -0.02,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.035,
    },
    // 9: Front of withers / upper shoulder-blade & lower chest swell
    {
      topY: 1.555,
      topZ: 0.51,
      botY: 0.96,
      botZ: 0.67,
      rx: 0.236,
      upperWidth: 0.56,
      lowerWidth: 1.02,
      dorsalShape: -0.055,
      ventralShape: 0.03,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.045,
    },
    // 10: Neck-shoulder junction & pectoral chest front (point of shoulder z=0.78)
    {
      topY: 1.625,
      topZ: 0.62,
      botY: 1.11,
      botZ: 0.79,
      rx: 0.205,
      upperWidth: 0.52,
      lowerWidth: 1.04,
      dorsalShape: -0.06,
      ventralShape: 0.065, // gentle pectoral cleft
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.03,
    },
    // 11: Lower neck (muscular base rising cleanly from chest)
    {
      topY: 1.755,
      topZ: 0.74,
      botY: 1.32,
      botZ: 0.865,
      rx: 0.142,
      upperWidth: 0.52,
      lowerWidth: 0.94,
      dorsalShape: -0.065,
      ventralShape: 0.01,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.0,
    },
    // 12: Mid-neck (arched crest, slender windpipe)
    {
      topY: 1.915,
      topZ: 0.87,
      botY: 1.515,
      botZ: 0.955,
      rx: 0.114,
      upperWidth: 0.54,
      lowerWidth: 0.88,
      dorsalShape: -0.065,
      ventralShape: -0.015,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.0,
    },
    // 13: Upper neck approaching poll & throatlatch hollow
    {
      topY: 2.055,
      topZ: 0.985,
      botY: 1.695,
      botZ: 1.04,
      rx: 0.095,
      upperWidth: 0.62,
      lowerWidth: 0.82,
      dorsalShape: -0.05,
      ventralShape: -0.01,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0.0,
    },
    // 14: Poll / Atlas / Throatlatch pivot (cleanly fans into head!)
    {
      topY: 2.13,
      topZ: 1.07,
      botY: 1.755,
      botZ: 1.078,
      rx: 0.092,
      upperWidth: 0.82,
      lowerWidth: 0.78,
      dorsalShape: -0.02,
      ventralShape: 0.02,
      cheekBulge: 0.012,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0,
    },
    // 15: Cranium & sculptural equine Jowl (mandibular cheek sweep)
    {
      topY: 2.105,
      topZ: 1.145,
      botY: 1.75,
      botZ: 1.125,
      rx: 0.104,
      upperWidth: 0.96,
      lowerWidth: 0.86,
      dorsalShape: 0.0,
      ventralShape: 0.045, // intermandibular space
      cheekBulge: 0.032, // classic rounded equine jowl!
      browRidge: 0.008,
      orbitRecess: 0.005,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0,
    },
    // 16: Forehead & Eye Sockets (broad flat brow + orbital arches + full cheek)
    {
      topY: 2.025,
      topZ: 1.215,
      botY: 1.735,
      botZ: 1.185,
      rx: 0.102,
      upperWidth: 1.02,
      lowerWidth: 0.76,
      dorsalShape: 0.012, // subtly broad flat equine forehead
      ventralShape: 0.05,
      cheekBulge: 0.024,
      browRidge: 0.022, // supraorbital arch above eye
      orbitRecess: 0.022, // soft eye socket recess
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0,
    },
    // 17: Upper nasal bridge / facial crest tapering cleanly
    {
      topY: 1.915,
      topZ: 1.29,
      botY: 1.68,
      botZ: 1.255,
      rx: 0.076,
      upperWidth: 0.94,
      lowerWidth: 0.68,
      dorsalShape: -0.015,
      ventralShape: 0.035,
      cheekBulge: 0.008,
      browRidge: 0.004,
      orbitRecess: 0.0,
      nostrilFlare: 0,
      lipPart: 0,
      flankSwell: 0,
    },
    // 18: Mid nasal bridge & narrow jawline
    {
      topY: 1.815,
      topZ: 1.355,
      botY: 1.625,
      botZ: 1.318,
      rx: 0.066,
      upperWidth: 0.86,
      lowerWidth: 0.72,
      dorsalShape: -0.02,
      ventralShape: 0.015,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0.008,
      lipPart: 0,
      flankSwell: 0,
    },
    // 19: Flared nostrils & chin groove
    {
      topY: 1.725,
      topZ: 1.415,
      botY: 1.578,
      botZ: 1.368,
      rx: 0.068,
      upperWidth: 0.96,
      lowerWidth: 0.78,
      dorsalShape: -0.01,
      ventralShape: -0.01,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0.024, // sculpted nostril flare + soft indentation
      lipPart: 0.006,
      flankSwell: 0,
    },
    // 20: Upper lip & lower lip / soft rounded chin
    {
      topY: 1.652,
      topZ: 1.452,
      botY: 1.568,
      botZ: 1.408,
      rx: 0.056,
      upperWidth: 0.96,
      lowerWidth: 0.86,
      dorsalShape: 0.0,
      ventralShape: 0.0,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0.006,
      lipPart: 0.018, // sculpted lip parting line
      flankSwell: 0,
    },
    // 21: Muzzle closure tip
    {
      topY: 1.615,
      topZ: 1.462,
      botY: 1.59,
      botZ: 1.448,
      rx: 0.024,
      upperWidth: 0.95,
      lowerWidth: 0.95,
      dorsalShape: 0,
      ventralShape: 0,
      cheekBulge: 0,
      browRidge: 0,
      orbitRecess: 0,
      nostrilFlare: 0,
      lipPart: 0.008,
      flankSwell: 0,
    },
  ];

  const numRings = 92;
  const radialSegs = 40;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringPoints: THREE.Vector3[][] = [];

  for (let i = 0; i < numRings; i++) {
    const u = i / (numRings - 1);
    const s = sampleStations(stations, u);

    const cy = 0.5 * (s.topY + s.botY);
    const cz = 0.5 * (s.topZ + s.botZ);
    const vy = 0.5 * (s.topY - s.botY);
    const vz = 0.5 * (s.topZ - s.botZ);

    // Tangent approximate along dorsal-ventral average for subtle forward nostril/lip sculpting
    const ring: THREE.Vector3[] = [];

    for (let j = 0; j < radialSegs; j++) {
      const vFrac = j / radialSegs;
      const theta = vFrac * Math.PI * 2;
      const cosT = Math.cos(theta); // +1 at dorsal top, -1 at ventral bottom
      const sinT = Math.sin(theta); // +1 at right (+X), -1 at left (-X)
      const absSin = Math.abs(sinT);

      // Blend upper vs lower lateral fullness smoothly across the mid-line
      const upperBlend = 0.5 * (cosT + 1); // 1 at top, 0 at bottom
      const widthScale = s.lowerWidth + (s.upperWidth - s.lowerWidth) * upperBlend;

      // Base superellipse softness (slightly fuller ribcage/cheeks than pure circle)
      let x = s.rx * widthScale * sinT;
      let vCoord = cosT;

      // Subtle mid-flank / barrel ribcage rounding
      if (s.flankSwell !== 0) {
        const midBand = Math.exp(-Math.pow((cosT + 0.08) / 0.55, 2));
        x += Math.sign(sinT) * s.flankSwell * midBand * absSin;
      }

      // Dorsal spine cleft (croup/loin double dome) OR dorsal crest ridge (withers/neck)
      if (s.dorsalShape !== 0 && cosT > 0.3) {
        const dorsalFactor = Math.pow((cosT - 0.3) / 0.7, 2);
        // Positive dorsalShape depresses center slightly & puffs paraspinal shoulders
        vCoord -= s.dorsalShape * dorsalFactor * Math.exp(-Math.pow(absSin / 0.28, 2));
        if (s.dorsalShape > 0) {
          vCoord += s.dorsalShape * 0.45 * dorsalFactor * Math.exp(-Math.pow((absSin - 0.38) / 0.22, 2));
        }
      }

      // Ventral pectoral cleft / intermandibular groove OR sternum keel
      if (s.ventralShape !== 0 && cosT < -0.3) {
        const ventralFactor = Math.pow((-cosT - 0.3) / 0.7, 2);
        vCoord += s.ventralShape * ventralFactor * Math.exp(-Math.pow(absSin / 0.28, 2));
      }

      // Equine Jowl / Mandibular Cheek sweep (lower-lateral head)
      if (s.cheekBulge > 0.001) {
        const cheekMask = Math.exp(-Math.pow((cosT + 0.42) / 0.38, 2)) * Math.pow(absSin, 1.3);
        x += Math.sign(sinT) * s.cheekBulge * cheekMask;
      }

      // Supraorbital Brow Ridge & Eye Socket Recess
      if (s.browRidge > 0.001) {
        const browMask = Math.exp(-Math.pow((cosT - 0.62) / 0.22, 2)) * Math.exp(-Math.pow((absSin - 0.78) / 0.25, 2));
        x += Math.sign(sinT) * s.browRidge * browMask;
        vCoord += s.browRidge * 0.6 * browMask;
      }
      if (s.orbitRecess > 0.001) {
        const orbitMask = Math.exp(-Math.pow((cosT - 0.26) / 0.24, 2)) * Math.exp(-Math.pow((absSin - 0.94) / 0.18, 2));
        x -= Math.sign(sinT) * s.orbitRecess * orbitMask;
      }

      // Sculpted Nostril Wing Flare & Soft Nostril Cavity
      if (s.nostrilFlare > 0.001) {
        const wingMask = Math.exp(-Math.pow((cosT - 0.35) / 0.32, 2)) * Math.pow(absSin, 1.2);
        x += Math.sign(sinT) * s.nostrilFlare * wingMask;
        // Subtle inward teardrop dimple inside the nostril rim
        const pitMask =
          Math.exp(-Math.pow((cosT - 0.22) / 0.16, 2)) *
          Math.exp(-Math.pow((absSin - 0.82) / 0.18, 2));
        x -= Math.sign(sinT) * s.nostrilFlare * 0.65 * pitMask;
      }

      // Horizontal Lip Parting Groove near lower muzzle
      if (s.lipPart > 0.001) {
        const lipMask = Math.exp(-Math.pow((cosT + 0.18) / 0.12, 2));
        x *= 1 - s.lipPart * 1.4 * lipMask;
      }

      const py = cy + vy * vCoord;
      const pz = cz + vz * vCoord;

      positions.push(x, py, pz);
      uvs.push(vFrac * 2, u * 6);
      ring.push(new THREE.Vector3(x, py, pz));
    }

    ringPoints.push(ring);
  }

  // Side surface quads with verified outward winding: (a, b, d) and (b, c, d)
  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = i * radialSegs + j;
      const b = (i + 1) * radialSegs + j;
      const c = (i + 1) * radialSegs + jNext;
      const d = i * radialSegs + jNext;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Rear end cap (tail-dock / buttock tip, outward normal -Z)
  const rearCenterIdx = positions.length / 3;
  const s0 = stations[0];
  positions.push(0, 0.5 * (s0.topY + s0.botY), 0.5 * (s0.topZ + s0.botZ) - 0.015);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(rearCenterIdx, j, jNext);
  }

  // Front end cap (muzzle tip, outward normal +Z/-Y)
  const frontCenterIdx = positions.length / 3;
  const sEnd = stations[stations.length - 1];
  positions.push(0, 0.5 * (sEnd.topY + sEnd.botY) - 0.005, 0.5 * (sEnd.topZ + sEnd.botZ) + 0.012);
  uvs.push(0.5, 6);
  const lastBase = (numRings - 1) * radialSegs;
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(frontCenterIdx, lastBase + jNext, lastBase + j);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const quadLines = buildQuadLoopLines(ringPoints, 3, 2);

  return { geometry, quadLines };
}

/**
 * Builds a continuous anatomical limb loft (forelimb or hindlimb)
 * marching smoothly from upper muscular integration down to the coronet band.
 * `side` = +1 (right) or -1 (left).
 */
function buildLimbGeometry(
  stations: LimbStation[],
  side: 1 | -1,
  numRings = 44,
  radialSegs = 24
): {
  geometry: THREE.BufferGeometry;
  quadLines: THREE.BufferGeometry;
} {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringPoints: THREE.Vector3[][] = [];

  for (let i = 0; i < numRings; i++) {
    const u = i / (numRings - 1);
    const s = sampleStations(stations, u);

    const cx = s.x * side;
    const cy = s.y;
    const cz = s.z;

    const cosTilt = Math.cos(s.tiltZ);
    const sinTilt = Math.sin(s.tiltZ);

    const ring: THREE.Vector3[] = [];
    for (let j = 0; j < radialSegs; j++) {
      const vFrac = j / radialSegs;
      const theta = vFrac * Math.PI * 2;
      const cosT = Math.cos(theta); // +1 right (+X), -1 left (-X)
      const sinT = Math.sin(theta); // +1 forward (+Z), -1 backward (-Z)

      // Determine medial (inner) vs lateral (outer) side accurately for both left & right legs
      const isMedial = cosT * side < 0;
      let rx = s.rx;
      if (isMedial && s.medialFlat > 0) {
        rx *= 1 - s.medialFlat * Math.abs(cosT);
      }

      let rz = sinT >= 0 ? s.rzFront : s.rzBack;

      // Sculpt lean flexor / Achilles tendon narrowing along posterior aspect
      let localX = rx * cosT;
      if (sinT < -0.15 && s.tendonBack > 0) {
        const backMask = Math.pow((-sinT - 0.15) / 0.85, 1.4);
        localX *= 1 - s.tendonBack * backMask;
      }

      // Flatten anterior knee (carpus) face cleanly
      let localZ = rz * sinT;
      if (sinT > 0.45 && s.anteriorFlat > 0) {
        const frontMask = Math.pow((sinT - 0.45) / 0.55, 2);
        localZ *= 1 - s.anteriorFlat * frontMask;
      }

      // Tilt cross-section plane perpendicular to sloped pastern/humerus/gaskin
      const px = cx + localX;
      const py = cy + localZ * sinTilt;
      const pz = cz + localZ * cosTilt;

      positions.push(px, py, pz);
      uvs.push(vFrac, u * 4);
      ring.push(new THREE.Vector3(px, py, pz));
    }
    ringPoints.push(ring);
  }

  // Verified outward winding for downward-marching limb loft: (a, d, b) and (b, d, c)
  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = i * radialSegs + j;
      const b = (i + 1) * radialSegs + j;
      const c = (i + 1) * radialSegs + jNext;
      const d = i * radialSegs + jNext;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Top cap (tucked inside torso wall)
  const topCapIdx = positions.length / 3;
  const sTop = stations[0];
  positions.push(sTop.x * side, sTop.y + 0.02, sTop.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(topCapIdx, jNext, j);
  }

  // Bottom cap (seated inside hoof coronet)
  const botCapIdx = positions.length / 3;
  const sBot = stations[stations.length - 1];
  positions.push(sBot.x * side, sBot.y - 0.01, sBot.z);
  uvs.push(0.5, 4);
  const lastBase = (numRings - 1) * radialSegs;
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(botCapIdx, lastBase + j, lastBase + jNext);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const quadLines = buildQuadLoopLines(ringPoints, 3, 3);
  return { geometry, quadLines };
}

/**
 * Forelimb anatomical stations (right side; mirrored for left).
 * Blends organically from shoulder/deltoid through elbow, forearm, carpus (knee),
 * vertical cannon + flexor tendon, fetlock, and 48° pastern to coronet.
 */
const FORELIMB_STATIONS: LimbStation[] = [
  // Upper shoulder / deltoid cap nestled inside torso
  { x: 0.145, y: 1.29, z: 0.51, rx: 0.105, rzFront: 0.165, rzBack: 0.155, tendonBack: 0.0, medialFlat: 0.25, anteriorFlat: 0, tiltZ: 0.12 },
  // Mid humerus / pectoral shoulder transition
  { x: 0.165, y: 1.13, z: 0.545, rx: 0.102, rzFront: 0.155, rzBack: 0.145, tendonBack: 0.05, medialFlat: 0.2, anteriorFlat: 0, tiltZ: 0.15 },
  // Elbow (olecranon tucked beneath front of withers)
  { x: 0.162, y: 0.92, z: 0.455, rx: 0.082, rzFront: 0.105, rzBack: 0.115, tendonBack: 0.15, medialFlat: 0.15, anteriorFlat: 0, tiltZ: 0.06 },
  // Upper muscular forearm (radius/ulna)
  { x: 0.155, y: 0.77, z: 0.46, rx: 0.068, rzFront: 0.082, rzBack: 0.085, tendonBack: 0.18, medialFlat: 0.12, anteriorFlat: 0.04, tiltZ: 0.02 },
  // Lower forearm tapering cleanly above knee
  { x: 0.148, y: 0.59, z: 0.462, rx: 0.048, rzFront: 0.052, rzBack: 0.056, tendonBack: 0.2, medialFlat: 0.08, anteriorFlat: 0.08, tiltZ: 0 },
  // Carpus (knee — flat crisp front, slight accessory carpal projection rearward)
  { x: 0.145, y: 0.495, z: 0.464, rx: 0.046, rzFront: 0.050, rzBack: 0.062, tendonBack: 0.22, medialFlat: 0.05, anteriorFlat: 0.16, tiltZ: 0 },
  // Upper cannon (metacarpus) below knee
  { x: 0.142, y: 0.415, z: 0.456, rx: 0.035, rzFront: 0.038, rzBack: 0.048, tendonBack: 0.32, medialFlat: 0.05, anteriorFlat: 0.06, tiltZ: 0 },
  // Mid cannon (lean straight column with clean posterior flexor tendon)
  { x: 0.140, y: 0.31, z: 0.454, rx: 0.033, rzFront: 0.036, rzBack: 0.046, tendonBack: 0.34, medialFlat: 0.05, anteriorFlat: 0.04, tiltZ: 0 },
  // Distal cannon just above fetlock
  { x: 0.140, y: 0.235, z: 0.452, rx: 0.035, rzFront: 0.038, rzBack: 0.048, tendonBack: 0.26, medialFlat: 0.04, anteriorFlat: 0, tiltZ: -0.05 },
  // Fetlock (rounded knuckle with subtle rear sesamoid / ergot profile)
  { x: 0.141, y: 0.195, z: 0.448, rx: 0.043, rzFront: 0.044, rzBack: 0.058, tendonBack: 0.18, medialFlat: 0.04, anteriorFlat: 0, tiltZ: -0.22 },
  // Mid pastern (48° slope forward-down)
  { x: 0.143, y: 0.142, z: 0.492, rx: 0.033, rzFront: 0.034, rzBack: 0.038, tendonBack: 0.12, medialFlat: 0.03, anteriorFlat: 0, tiltZ: -0.45 },
  // Coronet band flare (entering sculpted hoof capsule)
  { x: 0.145, y: 0.084, z: 0.532, rx: 0.045, rzFront: 0.048, rzBack: 0.046, tendonBack: 0.04, medialFlat: 0.02, anteriorFlat: 0, tiltZ: -0.15 },
];

/**
 * Hindlimb anatomical stations (right side; mirrored for left).
 * Blends organically from gluteal thigh & stifle through tapered muscular gaskin,
 * concave Achilles tendon profile, angular hock aligned beneath buttock, vertical
 * hind cannon, fetlock, and 52° hind pastern to coronet.
 */
const HINDLIMB_STATIONS: LimbStation[] = [
  // Deep hip / gluteal cap nestled smoothly inside croup
  { x: 0.135, y: 1.34, z: -0.535, rx: 0.135, rzFront: 0.21, rzBack: 0.22, tendonBack: 0.0, medialFlat: 0.3, anteriorFlat: 0, tiltZ: -0.08 },
  // Upper thigh & hamstring fullness
  { x: 0.168, y: 1.15, z: -0.525, rx: 0.125, rzFront: 0.205, rzBack: 0.21, tendonBack: 0.08, medialFlat: 0.22, anteriorFlat: 0, tiltZ: -0.12 },
  // Stifle level (sweeps forward cleanly at flank)
  { x: 0.172, y: 0.96, z: -0.49, rx: 0.098, rzFront: 0.155, rzBack: 0.165, tendonBack: 0.22, medialFlat: 0.16, anteriorFlat: 0, tiltZ: -0.24 },
  // Upper gaskin (muscular belly tapering toward Achilles web)
  { x: 0.162, y: 0.80, z: -0.565, rx: 0.072, rzFront: 0.092, rzBack: 0.118, tendonBack: 0.38, medialFlat: 0.12, anteriorFlat: 0.04, tiltZ: -0.30 },
  // Lower gaskin (crisp Achilles tendon groove above hock)
  { x: 0.156, y: 0.65, z: -0.642, rx: 0.050, rzFront: 0.058, rzBack: 0.088, tendonBack: 0.45, medialFlat: 0.08, anteriorFlat: 0.06, tiltZ: -0.18 },
  // Hock (tarsus — angular tuber calcanei projecting rearward beneath buttock!)
  { x: 0.154, y: 0.545, z: -0.678, rx: 0.046, rzFront: 0.052, rzBack: 0.092, tendonBack: 0.42, medialFlat: 0.06, anteriorFlat: 0.08, tiltZ: -0.04 },
  // Lower hock transition into metatarsus
  { x: 0.152, y: 0.46, z: -0.668, rx: 0.038, rzFront: 0.042, rzBack: 0.058, tendonBack: 0.34, medialFlat: 0.05, anteriorFlat: 0.05, tiltZ: 0.02 },
  // Mid hind cannon (lean shaft slightly deeper front-to-back than fore cannon)
  { x: 0.150, y: 0.33, z: -0.658, rx: 0.034, rzFront: 0.038, rzBack: 0.050, tendonBack: 0.34, medialFlat: 0.05, anteriorFlat: 0.04, tiltZ: 0.02 },
  // Distal hind cannon
  { x: 0.149, y: 0.24, z: -0.652, rx: 0.036, rzFront: 0.040, rzBack: 0.050, tendonBack: 0.26, medialFlat: 0.04, anteriorFlat: 0, tiltZ: -0.04 },
  // Hind fetlock
  { x: 0.149, y: 0.20, z: -0.648, rx: 0.044, rzFront: 0.045, rzBack: 0.058, tendonBack: 0.18, medialFlat: 0.04, anteriorFlat: 0, tiltZ: -0.20 },
  // Hind pastern (52° steeper than fore pastern)
  { x: 0.150, y: 0.145, z: -0.61, rx: 0.033, rzFront: 0.034, rzBack: 0.038, tendonBack: 0.12, medialFlat: 0.03, anteriorFlat: 0, tiltZ: -0.40 },
  // Hind coronet band entering hind hoof
  { x: 0.150, y: 0.086, z: -0.576, rx: 0.043, rzFront: 0.046, rzBack: 0.044, tendonBack: 0.04, medialFlat: 0.02, anteriorFlat: 0, tiltZ: -0.14 },
];

/**
 * Builds an anatomically sculpted equine hoof capsule resting flush at y = 0.000.
 * Features sloped dorsal toe wall (~48-52° continuing the pastern axis),
 * steeper heels posteriorly, rounded coronet rim, and slightly narrower hind shape.
 */
function buildSculptedHoofGeometry(
  cx: number,
  coronetZ: number,
  isHind: boolean
): THREE.BufferGeometry {
  const numRings = 10;
  const radialSegs = 24;
  const coronetY = 0.094;
  const toeForwardShift = isHind ? 0.046 : 0.054;
  const heelBackShift = isHind ? 0.012 : 0.014;
  const baseRx = isHind ? 0.056 : 0.062;
  const coronetRx = isHind ? 0.044 : 0.047;
  const baseRzFront = isHind ? 0.068 : 0.072;
  const baseRzBack = isHind ? 0.050 : 0.054;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < numRings; i++) {
    const t = i / (numRings - 1); // 0 = coronet top, 1 = ground sole y=0
    // Slight convex hoof wall curve + crisp coronet bevel at top
    const flare = Math.pow(t, 0.88);
    const y = coronetY * (1 - t);
    const rx = THREE.MathUtils.lerp(coronetRx, baseRx, flare);
    const rzFront = THREE.MathUtils.lerp(coronetRx * 1.05, baseRzFront, flare);
    const rzBack = THREE.MathUtils.lerp(coronetRx * 0.98, baseRzBack, flare);
    const centerZ = coronetZ + THREE.MathUtils.lerp(0, toeForwardShift - heelBackShift, t);

    for (let j = 0; j < radialSegs; j++) {
      const vFrac = j / radialSegs;
      const theta = vFrac * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Slightly squarer heel bulbs, cleanly rounded equine toe
      const heelPinch = sinT < -0.2 ? 1 - 0.14 * Math.pow((-sinT - 0.2) / 0.8, 1.5) : 1;
      const localX = rx * cosT * heelPinch;
      const localZ = (sinT >= 0 ? rzFront : rzBack) * sinT;

      // Coronet slopes gently down toward the heels (higher at dorsal toe, lower at heel bulbs)
      const coronetSlope = (1 - t) * (sinT * 0.014);
      const py = Math.max(0, y + coronetSlope);

      positions.push(cx + localX, py, centerZ + localZ);
      uvs.push(vFrac, t);
    }
  }

  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = i * radialSegs + j;
      const b = (i + 1) * radialSegs + j;
      const c = (i + 1) * radialSegs + jNext;
      const d = i * radialSegs + jNext;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Top coronet cap
  const topIdx = positions.length / 3;
  positions.push(cx, coronetY, coronetZ);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(topIdx, jNext, j);
  }

  // Flat grounded sole cap at y = 0.000
  const botIdx = positions.length / 3;
  positions.push(cx, 0, coronetZ + toeForwardShift * 0.45);
  uvs.push(0.5, 1);
  const lastBase = (numRings - 1) * radialSegs;
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(botIdx, lastBase + j, lastBase + jNext);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted concave tulip-shaped equine ear mounted cleanly at the poll.
 * `side` = +1 (right) or -1 (left).
 */
function buildTulipEarGeometry(side: 1 | -1): THREE.BufferGeometry {
  const numRings = 16;
  const radialSegs = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const basePos = new THREE.Vector3(0.056 * side, 2.095, 1.075);

  for (let i = 0; i < numRings; i++) {
    const t = i / (numRings - 1); // 0 = skull base, 1 = curved alert ear tip
    // Natural tulip ear curve: rises up, flares gently out, then curves subtly inward at tip
    const height = t * 0.165;
    const outCurve = Math.sin(t * Math.PI * 0.85) * 0.046 + t * 0.014;
    const forwardCurve = t * 0.048 - Math.sin(t * Math.PI) * 0.012;

    const cx = basePos.x + outCurve * side;
    const cy = basePos.y + height;
    const cz = basePos.z + forwardCurve;

    // Width profile: narrow root -> fuller tulip belly -> crisp tapered tip
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.032 + (1 - t) * 0.018;
    const depthProfile = Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.022 + (1 - t) * 0.016;

    // Slight forward-outward orientation so open concave pinna faces forward-sideways
    const yaw = side * 0.42;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    for (let j = 0; j < radialSegs; j++) {
      const vFrac = j / radialSegs;
      const theta = vFrac * Math.PI * 2;
      const cosT = Math.cos(theta); // lateral width of ear blade
      const sinT = Math.sin(theta); // +1 front (concave pinna), -1 back (convex ridge)

      let lx = widthProfile * cosT;
      let lz = depthProfile * sinT;

      // Carve authentic concave inner pinna along the front face (sinT > 0)
      if (sinT > 0 && t > 0.12 && t < 0.92) {
        const cupStrength = Math.sin(((t - 0.12) / 0.8) * Math.PI);
        const frontCenter = Math.pow(sinT, 1.4);
        lz -= depthProfile * 0.92 * cupStrength * frontCenter;
      }

      // Rotate around Y to orient pinna forward-outward
      const rx = lx * cosY + lz * sinY;
      const rz = -lx * sinY + lz * cosY;

      positions.push(cx + rx, cy, cz + rz);
      uvs.push(vFrac, t);
    }
  }

  // Upward marching ear: check winding!
  // b-a = +Y, d-a at theta=0 is +Z -> (b-a) x (d-a) = (0,1,0)x(0,0,1) = (+1,0,0) outward!
  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = i * radialSegs + j;
      const b = (i + 1) * radialSegs + j;
      const c = (i + 1) * radialSegs + jNext;
      const d = i * radialSegs + jNext;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Tip closure
  const tipIdx = positions.length / 3;
  const lastBase = (numRings - 1) * radialSegs;
  positions.push(basePos.x + 0.036 * side, basePos.y + 0.172, basePos.z + 0.052);
  uvs.push(0.5, 1);
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(tipIdx, lastBase + jNext, lastBase + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds sculpted upper/lower eyelids + proportionate equine eye nested inside orbital recess.
 */
function buildEyeAssembly(
  side: 1 | -1,
  clayMat: THREE.Material,
  eyeMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  // Positioned directly inside the sculpted orbital socket at station 16
  group.position.set(0.089 * side, 1.962, 1.198);
  // Equine eyes sit laterally with ~34° forward binocular angle
  group.rotation.set(0.18, side * 0.56, side * -0.08);

  // Proportionate smooth equine eyeball (~0.022m radius)
  const eyeballGeo = new THREE.SphereGeometry(0.0215, 20, 16);
  eyeballGeo.scale(0.88, 0.94, 1.08);
  const eyeball = new THREE.Mesh(eyeballGeo, eyeMat);
  eyeball.castShadow = false;
  eyeball.receiveShadow = true;
  group.add(eyeball);

  // Sculpted upper eyelid fold (symmetric almond clay rim in local YZ plane)
  const upperLidGeo = new THREE.TorusGeometry(0.0225, 0.0056, 10, 20, Math.PI * 1.06);
  const upperLid = new THREE.Mesh(upperLidGeo, clayMat);
  upperLid.position.set(0.004 * side, 0.002, 0);
  upperLid.rotation.set(0, Math.PI * 0.5, 0);
  upperLid.scale.set(1.06, 0.9, 1.08);
  group.add(upperLid);

  // Sculpted lower eyelid rim (symmetric lower arch in local YZ plane)
  const lowerLidGeo = new THREE.TorusGeometry(0.0218, 0.0042, 10, 20, Math.PI * 1.02);
  const lowerLid = new THREE.Mesh(lowerLidGeo, clayMat);
  lowerLid.position.set(0.003 * side, -0.002, 0);
  lowerLid.rotation.set(Math.PI, Math.PI * 0.5, 0);
  lowerLid.scale.set(1.04, 0.85, 1.04);
  group.add(lowerLid);

  return group;
}

/**
 * Builds a single organic sculpted clay hair ribbon/lock along a 3D Catmull-Rom curve
 * with a softly beveled almond cross-section tapering cleanly to a sculpted tip.
 */
function buildClayHairStrand(
  controlPoints: THREE.Vector3[],
  widthBase: number,
  thicknessBase: number,
  segments = 24
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(controlPoints);
  const radialSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const upFallback = new THREE.Vector3(0, 1, 0);
  const sideFallback = new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    curve.getTangent(t, tangent).normalize();

    const ref = Math.abs(tangent.dot(upFallback)) > 0.92 ? sideFallback : upFallback;
    binormal.crossVectors(tangent, ref).normalize();
    normal.crossVectors(binormal, tangent).normalize();

    // Smooth taper: fuller near root/mid, gracefully tapered sculptural tip
    const taper = Math.sin(Math.min(1, t * 0.85 + 0.15) * Math.PI * 0.92) * (1 - t * 0.78);
    const w = Math.max(0.003, widthBase * (0.28 + taper));
    const h = Math.max(0.0025, thicknessBase * (0.25 + taper));

    for (let j = 0; j < radialSegs; j++) {
      const vFrac = j / radialSegs;
      const theta = vFrac * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const vx = p.x + binormal.x * cosT * w + normal.x * sinT * h;
      const vy = p.y + binormal.y * cosT * w + normal.y * sinT * h;
      const vz = p.z + binormal.z * cosT * w + normal.z * sinT * h;

      positions.push(vx, vy, vz);
      uvs.push(vFrac, t * 2);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = i * radialSegs + j;
      const b = (i + 1) * radialSegs + j;
      const c = (i + 1) * radialSegs + jNext;
      const d = i * radialSegs + jNext;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds toggleable Phase 1 sculpted clay mane-crest, forelock, and flowing tail mass.
 */
function buildSculptedClayHair(hairMat: THREE.Material): THREE.Group {
  const hairGroup = new THREE.Group();
  hairGroup.name = 'SculptedClayHair';

  // 1. Forelock cascading gently between the ears onto the upper forehead
  const forelockPoints = [
    new THREE.Vector3(0.0, 2.13, 1.07),
    new THREE.Vector3(0.012, 2.115, 1.155),
    new THREE.Vector3(0.018, 2.045, 1.235),
    new THREE.Vector3(0.012, 1.955, 1.29),
  ];
  const forelockMesh = new THREE.Mesh(
    buildClayHairStrand(forelockPoints, 0.032, 0.016, 18),
    hairMat
  );
  forelockMesh.castShadow = true;
  forelockMesh.receiveShadow = true;
  hairGroup.add(forelockMesh);

  // 2. Layered sculpted mane locks cascading organically along the right side of the neck crest
  const maneRoots: Array<[number, number, number, number]> = [
    [1.03, 2.09, 0.14, 0.034],
    [0.96, 2.02, 0.19, 0.042],
    [0.89, 1.95, 0.23, 0.046],
    [0.82, 1.87, 0.25, 0.048],
    [0.75, 1.79, 0.27, 0.050],
    [0.68, 1.72, 0.28, 0.052],
    [0.61, 1.65, 0.27, 0.050],
    [0.54, 1.59, 0.25, 0.048],
    [0.47, 1.565, 0.22, 0.044],
    [0.40, 1.57, 0.18, 0.038],
  ];

  maneRoots.forEach(([rz, ry, drop, width], idx) => {
    const wave = Math.sin(idx * 0.9) * 0.014;
    const pts = [
      new THREE.Vector3(0.0, ry + 0.008, rz),
      new THREE.Vector3(0.068 + idx * 0.005, ry - drop * 0.22, rz - 0.015),
      new THREE.Vector3(0.112 + idx * 0.007, ry - drop * 0.62, rz - 0.035 + wave),
      new THREE.Vector3(0.118 + idx * 0.006, ry - drop, rz - 0.055 + wave * 1.3),
    ];
    const lockMesh = new THREE.Mesh(
      buildClayHairStrand(pts, width, width * 0.48, 20),
      hairMat
    );
    lockMesh.castShadow = true;
    lockMesh.receiveShadow = true;
    hairGroup.add(lockMesh);
  });

  // 3. Sculpted muscular tail dock + layered cascading clay tail strands
  const tailStrands: Array<{ offsetX: number; length: number; arch: number; width: number }> = [
    { offsetX: 0.0, length: 0.98, arch: 0.155, width: 0.062 },
    { offsetX: 0.034, length: 0.92, arch: 0.14, width: 0.048 },
    { offsetX: -0.034, length: 0.92, arch: 0.14, width: 0.048 },
    { offsetX: 0.022, length: 0.84, arch: 0.175, width: 0.044 },
    { offsetX: -0.022, length: 0.84, arch: 0.175, width: 0.044 },
    { offsetX: 0.0, length: 0.72, arch: 0.195, width: 0.046 },
  ];

  tailStrands.forEach((st, idx) => {
    const sway = (idx % 2 === 0 ? 1 : -1) * 0.012;
    const pts = [
      new THREE.Vector3(st.offsetX * 0.3, 1.375, -0.785),
      new THREE.Vector3(st.offsetX * 0.8, 1.31, -0.845 - st.arch * 0.45),
      new THREE.Vector3(st.offsetX * 1.15, 1.10, -0.845 - st.arch),
      new THREE.Vector3(st.offsetX * 1.05 + sway, 0.82, -0.855 - st.arch * 0.85),
      new THREE.Vector3(st.offsetX * 0.75 + sway * 1.4, 1.375 - st.length, -0.84 - st.arch * 0.65),
    ];
    const tailMesh = new THREE.Mesh(
      buildClayHairStrand(pts, st.width, st.width * 0.56, 26),
      hairMat
    );
    tailMesh.castShadow = true;
    tailMesh.receiveShadow = true;
    hairGroup.add(tailMesh);
  });

  return hairGroup;
}

export interface BuiltHorseModel {
  root: THREE.Group;
  clayMaterial: THREE.MeshPhysicalMaterial;
  hoofMaterial: THREE.MeshStandardMaterial;
  hairMaterial: THREE.MeshPhysicalMaterial;
  eyeMaterial: THREE.MeshPhysicalMaterial;
  hairGroup: THREE.Group;
  contourGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Constructs the complete Phase 1 breed-neutral sculptural horse assembly
 * pivoted at bottom-center (0, 0, 0) with all four hooves flush on y = 0.
 */
export function buildEquineAnatomyModel(
  clayBumpMap: THREE.Texture,
  clayRoughnessMap: THREE.Texture
): BuiltHorseModel {
  const root = new THREE.Group();
  root.name = 'Phase1EquineSculpt';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const clayMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xcab49e,
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.25,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xe6d4c3),
    bumpMap: clayBumpMap,
    bumpScale: 0.0028,
    roughnessMap: clayRoughnessMap,
    envMapIntensity: 0.85,
  });
  materialsToDispose.push(clayMaterial);

  const hoofMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b7766,
    roughness: 0.42, // >= 0.25 roughness delta vs hair & subtle contrast vs clay
    metalness: 0.06,
    bumpMap: clayBumpMap,
    bumpScale: 0.0014,
    envMapIntensity: 0.95,
  });
  materialsToDispose.push(hoofMaterial);

  const hairMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xbaa38c,
    roughness: 0.78,
    metalness: 0.01,
    sheen: 0.18,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xdcc9b7),
    bumpMap: clayBumpMap,
    bumpScale: 0.0036,
    envMapIntensity: 0.72,
  });
  materialsToDispose.push(hairMaterial);

  const eyeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x4d3f35,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
  });
  materialsToDispose.push(eyeMaterial);

  const contourLineMat = new THREE.LineBasicMaterial({
    color: 0x3b3129,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  materialsToDispose.push(contourLineMat);

  const contourGroup = new THREE.Group();
  contourGroup.name = 'AnatomicalContourFlow';
  contourGroup.visible = false;

  // 1. Continuous Torso + Chest + Arched Neck + Head Loft
  const torso = buildTorsoNeckHeadGeometry();
  geometriesToDispose.push(torso.geometry, torso.quadLines);
  const torsoMesh = new THREE.Mesh(torso.geometry, clayMaterial);
  torsoMesh.name = 'ContinuousTorsoNeckHead';
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  root.add(torsoMesh);

  const torsoLines = new THREE.LineSegments(torso.quadLines, contourLineMat);
  torsoLines.scale.setScalar(1.0015);
  contourGroup.add(torsoLines);

  // 2. Mirrored Anatomical Forelimbs & Hindlimbs + Sculpted Hooves
  const sides: Array<1 | -1> = [1, -1];
  for (const side of sides) {
    // Forelimb
    const fore = buildLimbGeometry(FORELIMB_STATIONS, side, 42, 22);
    geometriesToDispose.push(fore.geometry, fore.quadLines);
    const foreMesh = new THREE.Mesh(fore.geometry, clayMaterial);
    foreMesh.name = side === 1 ? 'ForelimbRight' : 'ForelimbLeft';
    foreMesh.castShadow = true;
    foreMesh.receiveShadow = true;
    root.add(foreMesh);
    contourGroup.add(new THREE.LineSegments(fore.quadLines, contourLineMat));

    // Fore Hoof (flush at y = 0.000)
    const foreHoofGeo = buildSculptedHoofGeometry(0.145 * side, 0.532, false);
    geometriesToDispose.push(foreHoofGeo);
    const foreHoofMesh = new THREE.Mesh(foreHoofGeo, hoofMaterial);
    foreHoofMesh.name = side === 1 ? 'ForeHoofRight' : 'ForeHoofLeft';
    foreHoofMesh.castShadow = true;
    foreHoofMesh.receiveShadow = true;
    root.add(foreHoofMesh);

    // Hindlimb
    const hind = buildLimbGeometry(HINDLIMB_STATIONS, side, 44, 22);
    geometriesToDispose.push(hind.geometry, hind.quadLines);
    const hindMesh = new THREE.Mesh(hind.geometry, clayMaterial);
    hindMesh.name = side === 1 ? 'HindlimbRight' : 'HindlimbLeft';
    hindMesh.castShadow = true;
    hindMesh.receiveShadow = true;
    root.add(hindMesh);
    contourGroup.add(new THREE.LineSegments(hind.quadLines, contourLineMat));

    // Hind Hoof (flush at y = 0.000)
    const hindHoofGeo = buildSculptedHoofGeometry(0.15 * side, -0.576, true);
    geometriesToDispose.push(hindHoofGeo);
    const hindHoofMesh = new THREE.Mesh(hindHoofGeo, hoofMaterial);
    hindHoofMesh.name = side === 1 ? 'HindHoofRight' : 'HindHoofLeft';
    hindHoofMesh.castShadow = true;
    hindHoofMesh.receiveShadow = true;
    root.add(hindHoofMesh);

    // Sculpted Tulip Ear
    const earGeo = buildTulipEarGeometry(side);
    geometriesToDispose.push(earGeo);
    const earMesh = new THREE.Mesh(earGeo, clayMaterial);
    earMesh.name = side === 1 ? 'EarRight' : 'EarLeft';
    earMesh.castShadow = true;
    earMesh.receiveShadow = true;
    root.add(earMesh);

    // Recessed Eye & Sculpted Eyelids
    const eyeGroup = buildEyeAssembly(side, clayMaterial, eyeMaterial);
    eyeGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        geometriesToDispose.push(child.geometry);
      }
    });
    root.add(eyeGroup);
  }

  // 3. Toggleable Sculpted Clay Mane & Tail Mass
  const hairGroup = buildSculptedClayHair(hairMaterial);
  hairGroup.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      geometriesToDispose.push(child.geometry);
    }
  });
  root.add(hairGroup);
  root.add(contourGroup);

  return {
    root,
    clayMaterial,
    hoofMaterial,
    hairMaterial,
    eyeMaterial,
    hairGroup,
    contourGroup,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
