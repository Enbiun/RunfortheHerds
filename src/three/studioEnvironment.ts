import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LightingSettings } from '../types/studio';
import { StudioTextures } from './proceduralTextures';

export interface WarmStudioRig {
  plinthGroup: THREE.Group;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fillLight: THREE.HemisphereLight;
  updateLighting: (settings: LightingSettings) => void;
  dispose: () => void;
}

/**
 * Configures the warm sculptural atelier environment:
 * - Warm limestone cyclorama background + horizon-matched FogExp2
 * - RoomEnvironment PMREM studio reflections
 * - Three-point lighting (warm directional key with tight shadow frustum,
 *   cool hemisphere fill, crisp bronze-warm rim/backlight)
 * - Multi-tier honed travertine sculptural plinth flush at y = 0.000
 *   plus radial contact shadow plane grounded beneath the hooves
 */
export function createWarmStudioEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  textures: StudioTextures,
  isSoftwareGl: boolean
): WarmStudioRig {
  const studioColor = new THREE.Color(0xe6dfd5);
  scene.background = studioColor;
  scene.fog = new THREE.FogExp2(0xe6dfd5, 0.042);

  // Studio IBL environment reflections on every device (same lighting balance for software & GPU)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmremGenerator.dispose();

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Three-Point Sculptural Lighting Rig (warm/cool color temperature contrast)
  const fillLight = new THREE.HemisphereLight(0xdfe7f2, 0xb8a38d, 0.92);
  fillLight.position.set(0, 12, 0);
  scene.add(fillLight);

  const keyLight = new THREE.DirectionalLight(0xfff1de, 2.25);
  keyLight.position.set(4.2, 5.2, 3.6);
  keyLight.target.position.set(0, 1.0, 0.1);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 16.0;
  const frustum = 2.6;
  keyLight.shadow.camera.left = -frustum;
  keyLight.shadow.camera.right = frustum;
  keyLight.shadow.camera.top = frustum;
  keyLight.shadow.camera.bottom = -frustum;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.022;
  keyLight.shadow.radius = 3.2;
  scene.add(keyLight, keyLight.target);

  const rimLight = new THREE.DirectionalLight(0xffe4c4, 1.15);
  rimLight.position.set(-4.0, 3.4, -3.5);
  rimLight.target.position.set(0, 1.15, 0.05);
  scene.add(rimLight, rimLight.target);

  // Subtle cool counter-fill from opposite flank to prevent crushed shadows
  const bounceLight = new THREE.DirectionalLight(0xd9e3ef, 0.42);
  bounceLight.position.set(-3.5, 1.8, 3.2);
  scene.add(bounceLight);

  // 2. Honed Travertine Sculptural Plinth (composite 4-part architectural turntable)
  // Top walking surface sits cleanly at y = 0.000 so horse hooves stand flush!
  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'SculpturalTravertinePlinth';

  const topSlabMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.travertineAlbedoMap,
    bumpMap: textures.travertineBumpMap,
    bumpScale: 0.004,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.65,
  });

  const rimTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8a755e,
    roughness: 0.34, // >= 0.25 roughness delta vs stone for tactile material contrast
    metalness: 0.62,
    envMapIntensity: 1.0,
  });

  const baseStoneMat = new THREE.MeshStandardMaterial({
    color: 0xc9bfb2,
    bumpMap: textures.travertineBumpMap,
    bumpScale: 0.005,
    roughness: 0.86,
    metalness: 0.01,
    envMapIntensity: 0.5,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xe2dad0,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.35,
  });

  materials.push(topSlabMat, rimTrimMat, baseStoneMat, floorMat);

  // Part A: Upper honed travertine disc (y = -0.07 to 0.00)
  const topSlabGeo = new THREE.CylinderGeometry(1.48, 1.51, 0.07, 64);
  geometries.push(topSlabGeo);
  const topSlab = new THREE.Mesh(topSlabGeo, topSlabMat);
  topSlab.position.y = -0.035;
  topSlab.receiveShadow = true;
  plinthGroup.add(topSlab);

  // Part B: Recessed burnished bronze inlay collar ring
  const brassRingGeo = new THREE.TorusGeometry(1.495, 0.011, 14, 72);
  geometries.push(brassRingGeo);
  const brassRing = new THREE.Mesh(brassRingGeo, rimTrimMat);
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = -0.068;
  plinthGroup.add(brassRing);

  // Part C: Stepped lower stone drum base (y = -0.22 to -0.07)
  const lowerDrumGeo = new THREE.CylinderGeometry(1.56, 1.66, 0.15, 64);
  geometries.push(lowerDrumGeo);
  const lowerDrum = new THREE.Mesh(lowerDrumGeo, baseStoneMat);
  lowerDrum.position.y = -0.145;
  lowerDrum.receiveShadow = true;
  plinthGroup.add(lowerDrum);

  // Part D: Subtle cardinal compass ticks inlaid on plinth edge (front +Z indicator)
  const markerGeo = new THREE.BoxGeometry(0.018, 0.004, 0.09);
  geometries.push(markerGeo);
  const frontMarker = new THREE.Mesh(markerGeo, rimTrimMat);
  frontMarker.position.set(0, 0.001, 1.40);
  plinthGroup.add(frontMarker);

  // Contact Shadow Plane (seated at y = 0.003 with polygonOffset to avoid Z-fighting)
  const contactGeo = new THREE.PlaneGeometry(2.6, 2.6);
  const contactMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  geometries.push(contactGeo);
  materials.push(contactMat);
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.003, -0.05);
  plinthGroup.add(contactShadow);

  scene.add(plinthGroup);

  // Seamless studio cyclorama floor below the plinth (y = -0.22)
  const studioFloorGeo = new THREE.CircleGeometry(28, 64);
  geometries.push(studioFloorGeo);
  const studioFloor = new THREE.Mesh(studioFloorGeo, floorMat);
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.y = -0.22;
  studioFloor.receiveShadow = true;
  scene.add(studioFloor);

  const updateLighting = (settings: LightingSettings) => {
    const azRad = THREE.MathUtils.degToRad(settings.keyAzimuth);
    const elRad = THREE.MathUtils.degToRad(settings.keyElevation);
    const radius = 6.8;

    keyLight.position.set(
      Math.cos(elRad) * Math.sin(azRad) * radius,
      Math.sin(elRad) * radius + 0.6,
      Math.cos(elRad) * Math.cos(azRad) * radius
    );

    // Keep rim light counter-positioned ~155° opposite the key light for consistent silhouette carve
    const rimAz = azRad + Math.PI * 0.86;
    rimLight.position.set(
      Math.sin(rimAz) * 5.2,
      3.1,
      Math.cos(rimAz) * 5.2
    );
    rimLight.intensity = settings.rimIntensity;
  };

  return {
    plinthGroup,
    keyLight,
    rimLight,
    fillLight,
    updateLighting,
    dispose: () => {
      envTarget.texture.dispose();
      envTarget.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
