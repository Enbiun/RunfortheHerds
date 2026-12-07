import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCw,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  CLAY_FINISHES,
  ClayFinishId,
  DockTabId,
  GuideSettings,
  LightingSettings,
} from '../types/studio';

interface StudioDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeTab: DockTabId;
  onChangeTab: (tab: DockTabId) => void;
  clayFinish: ClayFinishId;
  onChangeClayFinish: (finish: ClayFinishId) => void;
  showContourFlow: boolean;
  onToggleContourFlow: () => void;
  showClayHair: boolean;
  onToggleClayHair: () => void;
  cameraPreset: CameraPresetId;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  turntableActive: boolean;
  onToggleTurntable: () => void;
  guides: GuideSettings;
  onToggleGuide: (key: keyof GuideSettings) => void;
  lighting: LightingSettings;
  onChangeLighting: (patch: Partial<LightingSettings>) => void;
  referenceOpen: boolean;
  onToggleReference: () => void;
}

const TABS: Array<{ id: DockTabId; label: string }> = [
  { id: 'clay', label: 'Clay' },
  { id: 'views', label: 'Views' },
  { id: 'guides', label: 'Guides' },
  { id: 'lighting', label: 'Lighting' },
];

export function StudioDock({
  collapsed,
  onToggleCollapsed,
  activeTab,
  onChangeTab,
  clayFinish,
  onChangeClayFinish,
  showContourFlow,
  onToggleContourFlow,
  showClayHair,
  onToggleClayHair,
  cameraPreset,
  onSelectCameraPreset,
  turntableActive,
  onToggleTurntable,
  guides,
  onToggleGuide,
  lighting,
  onChangeLighting,
  referenceOpen,
  onToggleReference,
}: StudioDockProps) {
  return (
    <div
      className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-full max-w-[min(860px,94vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200 ease-out"
      style={{
        transform: collapsed ? 'translate(-50%, calc(100% - 28px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Top-edge Zen collapse / expand tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#F4EFE8]/15 bg-[#1A1816]/95 px-3.5 py-1 text-[11px] font-medium tracking-wide text-[#D6CEC2] transition-colors hover:text-[#F4EFE8] focus-visible:outline-2 focus-visible:outline-[#C58B52]"
        title="Toggle controls (H)"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Container (solid high-opacity surface — zero backdrop-filter over WebGL) */}
      <div className="pointer-events-auto w-full rounded-xl border border-[#F4EFE8]/14 bg-[#1A1816]/94 px-4 py-3 text-[#F4EFE8] shadow-xl">
        {/* Top Row: Mode Tabs + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4EFE8]/10 pb-2.5">
          <div
            className="flex items-center gap-1 rounded-lg bg-[#262320] p-0.5"
            role="tablist"
            aria-label="Studio inspection modes"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeTab(tab.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C58B52] ${
                    active
                      ? 'bg-[#C58B52] text-[#1A1816]'
                      : 'text-[#C2B8AB] hover:text-[#F4EFE8]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTurntable}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C58B52] ${
                turntableActive
                  ? 'border-[#C58B52] bg-[#C58B52]/18 text-[#F4EFE8]'
                  : 'border-[#F4EFE8]/14 bg-[#262320] text-[#C2B8AB] hover:text-[#F4EFE8]'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Turntable</span>
            </button>

            <button
              type="button"
              onClick={onToggleReference}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C58B52] ${
                referenceOpen
                  ? 'border-[#C58B52] bg-[#C58B52] text-[#1A1816]'
                  : 'border-[#F4EFE8]/14 bg-[#262320] text-[#F4EFE8] hover:border-[#C58B52]/60'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Equine Reference</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Active Tab Controls */}
        <div className="pt-2.5">
          {activeTab === 'clay' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {CLAY_FINISHES.map((finish) => {
                  const active = clayFinish === finish.id;
                  return (
                    <button
                      key={finish.id}
                      type="button"
                      onClick={() => onChangeClayFinish(finish.id)}
                      className={`flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C58B52] ${
                        active
                          ? 'border-[#C58B52] bg-[#2D2824] text-[#F4EFE8]'
                          : 'border-[#F4EFE8]/10 bg-[#23201D] text-[#B8AFA3] hover:border-[#F4EFE8]/25 hover:text-[#F4EFE8]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{ backgroundColor: finish.swatch }}
                        aria-hidden="true"
                      />
                      <span>{finish.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleClayHair}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    showClayHair
                      ? 'border-[#C58B52] bg-[#C58B52]/18 text-[#F4EFE8]'
                      : 'border-[#F4EFE8]/12 bg-[#23201D] text-[#B8AFA3] hover:text-[#F4EFE8]'
                  }`}
                >
                  Clay Mane & Tail
                </button>
                <button
                  type="button"
                  onClick={onToggleContourFlow}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    showContourFlow
                      ? 'border-[#C58B52] bg-[#C58B52]/18 text-[#F4EFE8]'
                      : 'border-[#F4EFE8]/12 bg-[#23201D] text-[#B8AFA3] hover:text-[#F4EFE8]'
                  }`}
                >
                  Contour Loops
                </button>
              </div>
            </div>
          )}

          {activeTab === 'views' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((preset) => {
                  const active = cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectCameraPreset(preset.id)}
                      className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#C58B52] bg-[#2D2824] text-[#F4EFE8]'
                          : 'border-[#F4EFE8]/10 bg-[#23201D] text-[#B8AFA3] hover:text-[#F4EFE8]'
                      }`}
                    >
                      <span>{preset.label}</span>
                      <span className="font-mono text-[10px] text-[#8E857A]">
                        {preset.shortcut}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="hidden text-xs text-[#9C9388] md:inline whitespace-nowrap">
                Drag to orbit · Scroll to zoom
              </span>
            </div>
          )}

          {activeTab === 'guides' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['squareFrame', '1:1 Square Frame'],
                    ['ruleOfThirds', 'Rule of Thirds'],
                    ['jointAngles', '48° Shoulder & Pastern'],
                    ['landmarks', 'Landmark Pins'],
                  ] as Array<[keyof GuideSettings, string]>
                ).map(([key, label]) => {
                  const active = guides[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onToggleGuide(key)}
                      className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#C58B52] bg-[#C58B52]/18 text-[#F4EFE8]'
                          : 'border-[#F4EFE8]/12 bg-[#23201D] text-[#B8AFA3] hover:text-[#F4EFE8]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#ABA296] whitespace-nowrap">
                15.2 hh · 1.58 m × 1.58 m
              </span>
            </div>
          )}

          {activeTab === 'lighting' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#C2B8AB]">Key Azimuth</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#F4EFE8]">
                    {Math.round(lighting.keyAzimuth)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={lighting.keyAzimuth}
                  onChange={(e) =>
                    onChangeLighting({ keyAzimuth: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#C2B8AB]">Key Elevation</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#F4EFE8]">
                    {Math.round(lighting.keyElevation)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={72}
                  step={1}
                  value={lighting.keyElevation}
                  onChange={(e) =>
                    onChangeLighting({ keyElevation: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#C2B8AB]">Rim Highlight</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#F4EFE8]">
                    {lighting.rimIntensity.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.05}
                  value={lighting.rimIntensity}
                  onChange={(e) =>
                    onChangeLighting({ rimIntensity: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
