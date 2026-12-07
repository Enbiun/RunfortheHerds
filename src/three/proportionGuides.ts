import * as THREE from 'three';
import { ANATOMICAL_LANDMARKS, AnatomicalLandmark, GuideSettings } from '../types/studio';

export const LANDMARK_RAYCAST_LAYER = 1;

export interface ProportionGuidesRig {
  root: THREE.Group;
  landmarkHitTargets: THREE.Mesh[];
  updateVisibility: (settings: GuideSettings) => void;
  setSelectedLandmark: (landmarkId: string | null) => void;
  dispose: () => void;
}

function makeLineSegments(points: number[], material: THREE.Material): THREE.LineSegments {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(geo, material);
}

/**
 * Builds crisp 3D spatial conformation measurement overlays aligned to the
 * 1.58m (15.2hh) breed-neutral equine coordinate system:
 * - Square Ideal Frame (1.58m height x 1.58m shoulder-to-buttock length + heart-girth midline)
 * - Rule of Thirds vertical planes (Forehand / Barrel / Hindquarters)
 * - 48° Shoulder & Pastern axes + Hock plumb line
 * - Interactive clickable anatomical landmark pins
 */
export function buildProportionGuides(): ProportionGuidesRig {
  const root = new THREE.Group();
  root.name = 'ProportionGuides';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const bronzeMat = new THREE.LineBasicMaterial({
    color: 0xb67a42,
    transparent: true,
    opacity: 0.85,
  });
  const slateMat = new THREE.LineBasicMaterial({
    color: 0x5c544b,
    transparent: true,
    opacity: 0.55,
  });
  const accentMat = new THREE.LineBasicMaterial({
    color: 0xd07c37,
    transparent: true,
    opacity: 0.92,
  });
  materials.push(bronzeMat, slateMat, accentMat);

  // 1. Square Ideal Frame (1.58m wither height x 1.58m body length, offset slightly off left/right profile at x = ±0.42)
  const squareGroup = new THREE.Group();
  const zBack = -0.80; // Point of buttock
  const zFront = 0.78; // Point of shoulder (length = 1.58m)
  const yWither = 1.58; // Wither height = 1.58m
  const yGirth = 0.81; // Heart-girth chest floor midline (~50/50 split)
  const planeX = 0.42;

  const sqLines = makeLineSegments(
    [
      // Main 1.58m x 1.58m square frame
      planeX, 0.005, zBack, planeX, 0.005, zFront,
      planeX, yWither, zBack, planeX, yWither, zFront,
      planeX, 0.005, zBack, planeX, yWither, zBack,
      planeX, 0.005, zFront, planeX, yWither, zFront,
      // Subtle mirror tick on opposite side for depth clarity
      -planeX, 0.005, zBack, -planeX, 0.005, zFront,
      // Wither-to-croup balance horizontal line
      planeX, 1.55, zBack, planeX, 1.55, -0.32,
    ],
    bronzeMat
  );
  geometries.push(sqLines.geometry);
  squareGroup.add(sqLines);

  // Heart-girth 50/50 horizontal midline
  const girthLine = makeLineSegments(
    [planeX, yGirth, zBack, planeX, yGirth, zFront],
    slateMat
  );
  geometries.push(girthLine.geometry);
  squareGroup.add(girthLine);
  root.add(squareGroup);

  // 2. Rule of Thirds (Forehand / Middle Barrel / Hindquarters)
  const thirdsGroup = new THREE.Group();
  const thirdStep = (zFront - zBack) / 3;
  const zThird1 = zBack + thirdStep; // -0.273 (Loin/Flank boundary)
  const zThird2 = zBack + thirdStep * 2; // +0.253 (Shoulder/Barrel boundary)
  const thirdsLines = makeLineSegments(
    [
      planeX, 0.005, zThird1, planeX, yWither + 0.06, zThird1,
      planeX, 0.005, zThird2, planeX, yWither + 0.06, zThird2,
      // Subtle ground cross-bars connecting left & right sides
      -planeX, 0.005, zThird1, planeX, 0.005, zThird1,
      -planeX, 0.005, zThird2, planeX, 0.005, zThird2,
    ],
    slateMat
  );
  geometries.push(thirdsLines.geometry);
  thirdsGroup.add(thirdsLines);
  root.add(thirdsGroup);

  // 3. Joint & Conformation Angles (48° Scapular slope, 48° Fore pastern, 52° Hind pastern, Buttock-to-Hock plumb)
  const anglesGroup = new THREE.Group();
  const angleX = 0.28;
  const angleLines = makeLineSegments(
    [
      // Scapular 48° axis: Withers (z=0.36, y=1.55) -> Point of Shoulder (z=0.77, y=1.14)
      angleX, 1.55, 0.36, angleX, 1.14, 0.77,
      // Humerus shoulder-to-elbow axis
      angleX, 1.14, 0.77, angleX, 0.90, 0.45,
      // Forelimb plumb line (Elbow -> Carpus -> Fetlock)
      angleX, 0.90, 0.455, angleX, 0.195, 0.45,
      // 48° Fore Hoof-Pastern axis (Fetlock -> Toe)
      angleX, 0.195, 0.448, angleX, 0.006, 0.618,
      // Buttock-to-Hock-to-Ground vertical plumb line
      angleX, 1.32, -0.745, angleX, 0.006, -0.745,
      // Croup slope axis (Tuber sacrale -> Point of buttock)
      angleX, 1.55, -0.50, angleX, 1.31, -0.78,
      // 52° Hind Hoof-Pastern axis
      angleX, 0.20, -0.648, angleX, 0.006, -0.51,
      // Head-Neck 2:1 topline reference line (Withers -> Poll -> Muzzle)
      0, 1.58, 0.36, 0, 2.13, 1.07,
      0, 2.13, 1.07, 0, 1.62, 1.45,
    ],
    accentMat
  );
  geometries.push(angleLines.geometry);
  anglesGroup.add(angleLines);
  root.add(anglesGroup);

  // 4. Interactive Anatomical Landmark Pins (placed cleanly on right/sagittal exterior)
  const landmarksGroup = new THREE.Group();
  const landmarkHitTargets: THREE.Mesh[] = [];
  const pinVisuals = new Map<
    string,
    { core: THREE.Mesh; halo: THREE.Mesh }
  >();

  const coreGeo = new THREE.SphereGeometry(0.022, 16, 12);
  const haloGeo = new THREE.RingGeometry(0.029, 0.038, 24);
  const hitGeo = new THREE.SphereGeometry(0.075, 12, 10);
  geometries.push(coreGeo, haloGeo, hitGeo);

  const defaultCoreMat = new THREE.MeshStandardMaterial({
    color: 0xc58b52,
    roughness: 0.32,
    metalness: 0.4,
    emissive: 0x3b220c,
    emissiveIntensity: 0.4,
  });
  const activeCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe8,
    roughness: 0.2,
    metalness: 0.2,
    emissive: 0xc58b52,
    emissiveIntensity: 0.85,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xc58b52,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    visible: false,
  });
  materials.push(defaultCoreMat, activeCoreMat, haloMat, hitMat);

  ANATOMICAL_LANDMARKS.forEach((lm: AnatomicalLandmark) => {
    const pinGroup = new THREE.Group();
    // Slight outward offset so pins float cleanly just outside clay surface
    const ox = lm.position[0] === 0 ? 0 : lm.position[0] + 0.07;
    const oy = lm.position[0] === 0 ? lm.position[1] + 0.045 : lm.position[1];
    const oz = lm.position[2];
    pinGroup.position.set(ox, oy, oz);

    const core = new THREE.Mesh(coreGeo, defaultCoreMat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.y = lm.position[0] === 0 ? Math.PI * 0.5 : Math.PI * 0.5;

    const hitSphere = new THREE.Mesh(hitGeo, hitMat);
    hitSphere.layers.set(LANDMARK_RAYCAST_LAYER);
    hitSphere.userData.landmarkId = lm.id;

    pinGroup.add(core, halo, hitSphere);
    landmarksGroup.add(pinGroup);
    landmarkHitTargets.push(hitSphere);
    pinVisuals.set(lm.id, { core, halo });
  });
  root.add(landmarksGroup);

  const updateVisibility = (settings: GuideSettings) => {
    squareGroup.visible = settings.squareFrame;
    thirdsGroup.visible = settings.ruleOfThirds;
    anglesGroup.visible = settings.jointAngles;
    landmarksGroup.visible = settings.landmarks;
  };

  const setSelectedLandmark = (landmarkId: string | null) => {
    pinVisuals.forEach(({ core, halo }, id) => {
      const isSelected = id === landmarkId;
      core.material = isSelected ? activeCoreMat : defaultCoreMat;
      core.scale.setScalar(isSelected ? 1.38 : 1.0);
      halo.scale.setScalar(isSelected ? 1.55 : 1.0);
    });
  };

  return {
    root,
    landmarkHitTargets,
    updateVisibility,
    setSelectedLandmark,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
