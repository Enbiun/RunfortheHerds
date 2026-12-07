import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ANATOMICAL_LANDMARKS,
  AnatomicalLandmark,
  CAMERA_PRESETS,
  CameraPresetId,
  CLAY_FINISHES,
  ClayFinishId,
  GuideSettings,
  LightingSettings,
} from '../types/studio';
import { buildEquineAnatomyModel, BuiltHorseModel } from '../three/equineGeometry';
import { createStudioTextures } from '../three/proceduralTextures';
import {
  buildProportionGuides,
  LANDMARK_RAYCAST_LAYER,
  ProportionGuidesRig,
} from '../three/proportionGuides';
import { createWarmStudioEnvironment, WarmStudioRig } from '../three/studioEnvironment';

interface HorseViewportProps {
  clayFinish: ClayFinishId;
  showContourFlow: boolean;
  showClayHair: boolean;
  cameraPreset: CameraPresetId;
  cameraPresetNonce: number;
  turntableActive: boolean;
  guides: GuideSettings;
  selectedLandmarkId: string | null;
  lighting: LightingSettings;
  onSelectLandmark: (landmark: AnatomicalLandmark | null) => void;
}

// Pre-allocated scratch math helpers (zero GC inside frame loop)
const _pointerNdc = new THREE.Vector2();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function HorseViewport({
  clayFinish,
  showContourFlow,
  showClayHair,
  cameraPreset,
  cameraPresetNonce,
  turntableActive,
  guides,
  selectedLandmarkId,
  lighting,
  onSelectLandmark,
}: HorseViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Mutable refs bridging React state to the isolated Three.js engine without remounting WebGL
  const sceneBridgeRef = useRef<{
    horse: BuiltHorseModel;
    guidesRig: ProportionGuidesRig;
    studio: WarmStudioRig;
    turntableGroup: THREE.Group;
    requestRender: () => void;
    transitionToPreset: (presetId: CameraPresetId) => void;
  } | null>(null);

  const turntableActiveRef = useRef(turntableActive);
  turntableActiveRef.current = turntableActive;

  const guidesRef = useRef(guides);
  guidesRef.current = guides;

  const onSelectLandmarkRef = useRef(onSelectLandmark);
  onSelectLandmarkRef.current = onSelectLandmark;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 60);

    const initialPreset = CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.panSpeed = 0.65;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 1.15;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.495; // Keep camera gracefully above studio floor
    controls.target.set(...initialPreset.target);
    controls.update();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createStudioTextures(maxAnisotropy);
    const studio = createWarmStudioEnvironment(scene, renderer, textures, isSoftwareGl);

    // Turntable group rotates horse + plinth + proportion guides together cleanly
    const turntableGroup = new THREE.Group();
    turntableGroup.name = 'StudioTurntableAssembly';
    scene.add(turntableGroup);

    // Move plinth into turntable group so compass & stone spin cohesively with the sculpt
    scene.remove(studio.plinthGroup);
    turntableGroup.add(studio.plinthGroup);

    const horse = buildEquineAnatomyModel(textures.clayBumpMap, textures.clayRoughnessMap);
    turntableGroup.add(horse.root);

    const guidesRig = buildProportionGuides();
    turntableGroup.add(guidesRig.root);

    // Pre-warm shaders once on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Scripted camera transition state
    let cameraTransitionActive = false;
    _targetPos.copy(camera.position);
    _targetLook.copy(controls.target);

    // Cancel camera preset glide immediately when user interacts
    const handleControlsStart = () => {
      cameraTransitionActive = false;
    };
    controls.addEventListener('start', handleControlsStart);

    // On-demand coalesced rendering + software-GL fence pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth camera preset exponential damping
        if (cameraTransitionActive) {
          const lambda = isSoftwareGl ? 14 : 7.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);

          const posDist = camera.position.distanceTo(_targetPos);
          const lookDist = controls.target.distanceTo(_targetLook);
          if (posDist < 0.004 && lookDist < 0.004) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            cameraTransitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        // Smooth studio turntable rotation
        if (turntableActiveRef.current) {
          turntableGroup.rotation.y += dt * 0.28;
          needsMoreFrames = true;
        }

        // Let OrbitControls finish damping smoothly on hardware GPU
        const prevPosX = camera.position.x;
        const prevPosY = camera.position.y;
        const prevPosZ = camera.position.z;
        controls.update();
        if (
          controls.enableDamping &&
          (Math.abs(camera.position.x - prevPosX) > 1e-4 ||
            Math.abs(camera.position.y - prevPosY) > 1e-4 ||
            Math.abs(camera.position.z - prevPosZ) > 1e-4)
        ) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMoreFrames)) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    const handleControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('change', handleControlsChange);

    // Raycasting strictly on dedicated landmark layer (distinguishing click vs orbit drag)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(LANDMARK_RAYCAST_LAYER);

    let pointerDownX = 0;
    let pointerDownY = 0;
    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 6 || !guidesRef.current.landmarks) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(guidesRig.landmarkHitTargets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.landmarkId as string;
        const found = ANATOMICAL_LANDMARKS.find((lm) => lm.id === hitId) ?? null;
        onSelectLandmarkRef.current(found);
      } else {
        onSelectLandmarkRef.current(null);
      }
    };

    let lastHoverCheck = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (!guidesRef.current.landmarks) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(guidesRig.landmarkHitTargets, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // WebGL context loss & restoration safety
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError('WebGL context paused. Restoring viewport...');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Resize handling
    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    const transitionToPreset = (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      _targetPos.set(...preset.position);
      _targetLook.set(...preset.target);
      cameraTransitionActive = true;
      lastTime = performance.now();
      requestRender();
    };

    sceneBridgeRef.current = {
      horse,
      guidesRig,
      studio,
      turntableGroup,
      requestRender,
      transitionToPreset,
    };

    // Initial render
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlsStart);
      controls.removeEventListener('change', handleControlsChange);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      horse.dispose();
      guidesRig.dispose();
      studio.dispose();
      textures.dispose();
      renderer.dispose();
      sceneBridgeRef.current = null;
    };
  }, []);

  // Sync clay finish & shader properties
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    const spec = CLAY_FINISHES.find((f) => f.id === clayFinish) ?? CLAY_FINISHES[0];
    const { clayMaterial, hoofMaterial, hairMaterial, eyeMaterial } = bridge.horse;

    clayMaterial.color.setHex(spec.bodyColor);
    clayMaterial.roughness = spec.bodyRoughness;
    clayMaterial.metalness = spec.bodyMetalness;
    clayMaterial.sheen = spec.bodySheen;
    clayMaterial.sheenColor.setHex(spec.bodySheenColor);
    clayMaterial.bumpScale = spec.bumpScale;

    hoofMaterial.color.setHex(spec.hoofColor);
    hoofMaterial.roughness = spec.hoofRoughness;

    hairMaterial.color.setHex(spec.hairColor);
    hairMaterial.roughness = spec.hairRoughness;

    eyeMaterial.color.setHex(spec.eyeColor);
    eyeMaterial.roughness = spec.eyeRoughness;

    bridge.requestRender();
  }, [clayFinish]);

  // Sync contour flow & sculpted clay hair visibility
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.horse.contourGroup.visible = showContourFlow;
    bridge.horse.hairGroup.visible = showClayHair;
    bridge.requestRender();
  }, [showContourFlow, showClayHair]);

  // Sync proportion guides visibility
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.guidesRig.updateVisibility(guides);
    bridge.requestRender();
  }, [guides]);

  // Sync selected landmark pin highlight
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.guidesRig.setSelectedLandmark(selectedLandmarkId);
    bridge.requestRender();
  }, [selectedLandmarkId]);

  // Sync studio lighting rig
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    bridge.studio.updateLighting(lighting);
    bridge.requestRender();
  }, [lighting]);

  // Trigger camera preset transition on user selection
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge || cameraPresetNonce === 0) return;
    bridge.transitionToPreset(cameraPreset);
  }, [cameraPreset, cameraPresetNonce]);

  // Kick turntable loop on toggle
  useEffect(() => {
    const bridge = sceneBridgeRef.current;
    if (!bridge) return;
    if (turntableActive) {
      bridge.requestRender();
    }
  }, [turntableActive]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#E6DFD5]">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="3D Equine Anatomical Clay Viewport"
      />
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#E6DFD5] p-6">
          <div className="max-w-sm rounded-xl border border-[#1A1816]/15 bg-[#F4EFE8] px-6 py-5 text-center shadow-sm">
            <p className="font-display text-xl font-semibold text-[#1A1816]">
              Studio Viewport Unavailable
            </p>
            <p className="mt-2 text-sm text-[#5C544B]">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
