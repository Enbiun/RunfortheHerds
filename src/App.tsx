import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  AnatomicalLandmark,
  CAMERA_PRESETS,
  CameraPresetId,
  ClayFinishId,
  DockTabId,
  GuideSettings,
  LightingSettings,
} from './types/studio';
import { HorseViewport } from './components/HorseViewport';
import { StudioDock } from './components/StudioDock';
import { EquineReferenceDrawer } from './components/EquineReferenceDrawer';

export default function App() {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTabId>('clay');
  const [clayFinish, setClayFinish] = useState<ClayFinishId>('warm-clay');
  const [showContourFlow, setShowContourFlow] = useState(false);
  const [showClayHair, setShowClayHair] = useState(false);

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0);
  const [turntableActive, setTurntableActive] = useState(false);

  const [guides, setGuides] = useState<GuideSettings>({
    squareFrame: false,
    ruleOfThirds: false,
    jointAngles: false,
    landmarks: false,
  });
  const [selectedLandmark, setSelectedLandmark] =
    useState<AnatomicalLandmark | null>(null);

  const [lighting, setLighting] = useState<LightingSettings>({
    keyAzimuth: 44,
    keyElevation: 48,
    rimIntensity: 1.15,
  });

  const [referenceOpen, setReferenceOpen] = useState(false);

  const handleSelectPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraPresetNonce((n) => n + 1);
  }, []);

  const handleToggleGuide = useCallback((key: keyof GuideSettings) => {
    setGuides((prev) => {
      const nextVal = !prev[key];
      if (key === 'landmarks' && !nextVal) {
        setSelectedLandmark(null);
      }
      return { ...prev, [key]: nextVal };
    });
  }, []);

  const handleChangeLighting = useCallback((patch: Partial<LightingSettings>) => {
    setLighting((prev) => ({ ...prev, ...patch }));
  }, []);

  // Keyboard shortcuts: H toggles Zen mode, 1-6 glide to conformation camera views
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
        return;
      }

      const preset = CAMERA_PRESETS.find((p) => p.shortcut === e.key);
      if (preset) {
        handleSelectPreset(preset.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectPreset]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#E6DFD5]">
      {/* Full-bleed 3D Sculptural Viewport */}
      <HorseViewport
        clayFinish={clayFinish}
        showContourFlow={showContourFlow}
        showClayHair={showClayHair}
        cameraPreset={cameraPreset}
        cameraPresetNonce={cameraPresetNonce}
        turntableActive={turntableActive}
        guides={guides}
        selectedLandmarkId={selectedLandmark?.id ?? null}
        lighting={lighting}
        onSelectLandmark={setSelectedLandmark}
      />

      {/* Minimal Top-Left Atelier Wordmark (zero pills, zero pulsating dots) */}
      <header className="pointer-events-none fixed top-5 left-6 z-10">
        <h1 className="font-display text-[28px] font-semibold leading-none tracking-tight text-[#1E1A17] whitespace-nowrap">
          Run for the Herds
        </h1>
        <div className="mt-1.5 flex items-center gap-2 text-xs text-[#645B51]">
          <span>Phase 1</span>
          <span aria-hidden="true">·</span>
          <span>Anatomical Clay Study</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px] tabular-nums">15.2 hh</span>
        </div>
      </header>

      {/* Non-occluding Anatomical Landmark Readout (shown only when a 3D pin is clicked) */}
      {selectedLandmark && guides.landmarks && (
        <section
          aria-label="Selected Anatomical Landmark"
          className="fixed bottom-32 left-6 z-20 max-w-xs rounded-xl border border-[#F4EFE8]/14 bg-[#1A1816]/94 px-4 py-3.5 text-[#F4EFE8] shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-[#C58B52]">
                {selectedLandmark.region}
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold leading-snug text-[#F4EFE8]">
                {selectedLandmark.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLandmark(null)}
              aria-label="Dismiss landmark details"
              className="rounded p-1 text-[#ABA296] hover:text-[#F4EFE8]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[#D6CEC2]">
            {selectedLandmark.measurement}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#B8AFA3]">
            {selectedLandmark.conformationNote}
          </p>
        </section>
      )}

      {/* Unified Collapsible Bottom Studio Dock */}
      <StudioDock
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((c) => !c)}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        clayFinish={clayFinish}
        onChangeClayFinish={setClayFinish}
        showContourFlow={showContourFlow}
        onToggleContourFlow={() => setShowContourFlow((v) => !v)}
        showClayHair={showClayHair}
        onToggleClayHair={() => setShowClayHair((v) => !v)}
        cameraPreset={cameraPreset}
        onSelectCameraPreset={handleSelectPreset}
        turntableActive={turntableActive}
        onToggleTurntable={() => setTurntableActive((v) => !v)}
        guides={guides}
        onToggleGuide={handleToggleGuide}
        lighting={lighting}
        onChangeLighting={handleChangeLighting}
        referenceOpen={referenceOpen}
        onToggleReference={() => setReferenceOpen((v) => !v)}
      />

      {/* Dismissible Google Search-Grounded Equine Reference Drawer */}
      <EquineReferenceDrawer
        open={referenceOpen}
        onClose={() => setReferenceOpen(false)}
      />
    </main>
  );
}
