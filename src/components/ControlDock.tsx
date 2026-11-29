import React from 'react';
import { ChevronDown, ChevronUp, Monitor, Play, Pause, Tag, Zap } from 'lucide-react';
import {
  isConvergingElement,
  OpticalElementType,
  OpticsParams,
  OpticsResult,
  PositionCaseId,
} from '../optics/opticsMath';
import { Language, TRANSLATIONS } from '../optics/i18n';

interface ControlDockProps {
  params: OpticsParams;
  result: OpticsResult;
  language: Language;
  dockOpen: boolean;
  showRays: boolean;
  animateRays: boolean;
  showLabels: boolean;
  showScreen: boolean;
  onToggleDock: () => void;
  onSelectElement: (type: OpticalElementType) => void;
  onSelectPreset: (preset: Exclude<PositionCaseId, 'any-distance'>) => void;
  onChangeParams: (patch: Partial<OpticsParams>) => void;
  onToggleRays: () => void;
  onToggleAnimateRays: () => void;
  onToggleLabels: () => void;
  onToggleScreen: () => void;
}

const ELEMENT_ORDER: OpticalElementType[] = [
  'concave-mirror',
  'convex-mirror',
  'convex-lens',
  'concave-lens',
];

const PRESET_ORDER: Array<Exclude<PositionCaseId, 'any-distance'>> = [
  'beyond-2f',
  'at-2f',
  'between-f-2f',
  'at-f',
  'inside-f',
];

export const ControlDock: React.FC<ControlDockProps> = ({
  params,
  result,
  language,
  dockOpen,
  showRays,
  animateRays,
  showLabels,
  showScreen,
  onToggleDock,
  onSelectElement,
  onSelectPreset,
  onChangeParams,
  onToggleRays,
  onToggleAnimateRays,
  onToggleLabels,
  onToggleScreen,
}) => {
  const t = TRANSLATIONS[language];
  const unit = t.sliders.unitCm;
  const converging = isConvergingElement(params.elementType);

  return (
    <div
      className={`pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] transition-transform duration-300 ease-out ${
        dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
      }`}
    >
      {/* Collapse / Expand Handle */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleDock}
          aria-expanded={dockOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg border border-slate-700/70 bg-[#0F172A]/95 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 transition-colors shadow-md cursor-pointer whitespace-nowrap shrink-0"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-sky-400" />
              <span>{t.hideControls}</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
              <span>{t.showControls}</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Container */}
      <section
        aria-label="Optical bench controls"
        className="pointer-events-auto rounded-xl border border-slate-700/70 bg-[#0F172A]/95 px-4 py-3 shadow-2xl space-y-2.5 max-h-[40vh] sm:max-h-none overflow-y-auto sm:overflow-visible"
      >
        {/* Top Row: Optical Element Tabs + Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Optical element selector"
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-900/90 border border-slate-800"
          >
            {ELEMENT_ORDER.map((el) => {
              const active = params.elementType === el;
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => onSelectElement(el)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {t.elementShort[el]}
                </button>
              );
            })}
          </div>

          {/* Scene Layer Toggles */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onToggleRays}
              aria-pressed={showRays}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showRays
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{t.toggles.rays}</span>
            </button>

            <button
              type="button"
              onClick={onToggleAnimateRays}
              aria-pressed={animateRays}
              disabled={!showRays}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                animateRays && showRays
                  ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {animateRays ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{t.toggles.animateRays}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLabels}
              aria-pressed={showLabels}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showLabels
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{t.toggles.labels}</span>
            </button>

            <button
              type="button"
              onClick={onToggleScreen}
              aria-pressed={showScreen}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showScreen
                  ? 'bg-slate-700/80 border-slate-500 text-slate-100'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{t.toggles.screen}</span>
            </button>
          </div>
        </div>

        {/* Middle Row: Quick Object Position Case Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-400 shrink-0">
            {t.presetsTitle}:
          </span>
          {converging ? (
            <div className="flex flex-wrap items-center gap-1">
              {PRESET_ORDER.map((preset) => {
                const active = result.caseId === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-100 text-slate-950 border-slate-100 font-semibold'
                        : 'bg-slate-900/70 text-slate-300 border-slate-700/80 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {t.presets[preset]}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-xs text-slate-300">{t.anyDistanceNote}</span>
          )}
        </div>

        {/* Bottom Row: Precision Parameter Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-slate-800/80">
          {/* Object Distance */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-object-distance" className="text-slate-300 font-medium">
                {t.sliders.objectDistance}
              </label>
              <span className="font-mono-tabular text-amber-300 font-semibold">
                {params.objectDistance} {unit}
              </span>
            </div>
            <input
              id="slider-object-distance"
              type="range"
              min={5}
              max={80}
              step={1}
              value={params.objectDistance}
              onChange={(e) => onChangeParams({ objectDistance: Number(e.target.value) })}
              className="w-full optics-slider"
            />
          </div>

          {/* Focal Length */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-focal-length" className="text-slate-300 font-medium">
                {t.sliders.focalLength}
              </label>
              <span className="font-mono-tabular text-sky-300 font-semibold">
                {params.focalLength} {unit}
              </span>
            </div>
            <input
              id="slider-focal-length"
              type="range"
              min={10}
              max={35}
              step={1}
              value={params.focalLength}
              onChange={(e) => onChangeParams({ focalLength: Number(e.target.value) })}
              className="w-full optics-slider"
            />
          </div>

          {/* Object Height */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-object-height" className="text-slate-300 font-medium">
                {t.sliders.objectHeight}
              </label>
              <span className="font-mono-tabular text-emerald-300 font-semibold">
                {params.objectHeight} {unit}
              </span>
            </div>
            <input
              id="slider-object-height"
              type="range"
              min={3}
              max={14}
              step={0.5}
              value={params.objectHeight}
              onChange={(e) => onChangeParams({ objectHeight: Number(e.target.value) })}
              className="w-full optics-slider"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
