import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculateOptics,
  getPresetDistance,
  OpticalElementType,
  OpticsParams,
  PositionCaseId,
} from './optics/opticsMath';
import { Language, TRANSLATIONS } from './optics/i18n';
import { CameraPreset, OpticsCanvas } from './scene/OpticsCanvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { ControlDock } from './components/ControlDock';
import { ReferenceModal } from './components/ReferenceModal';

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [params, setParams] = useState<OpticsParams>({
    elementType: 'concave-mirror',
    objectDistance: 56,
    focalLength: 20,
    objectHeight: 8,
  });

  const [dockOpen, setDockOpen] = useState(true);
  const [showRays, setShowRays] = useState(true);
  const [animateRays, setAnimateRays] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showScreen, setShowScreen] = useState(true);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspective');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);

  const result = useMemo(() => calculateOptics(params), [params]);
  const t = TRANSLATIONS[language];

  const handleSelectElement = useCallback((elementType: OpticalElementType) => {
    setParams((prev) => ({
      ...prev,
      elementType,
    }));
  }, []);

  const handleSelectPreset = useCallback(
    (preset: Exclude<PositionCaseId, 'any-distance'>) => {
      setParams((prev) => ({
        ...prev,
        objectDistance: getPresetDistance(preset, prev.focalLength),
      }));
    },
    []
  );

  const handleChangeParams = useCallback((patch: Partial<OpticsParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleChangeObjectDistance = useCallback((objectDistance: number) => {
    setParams((prev) => ({ ...prev, objectDistance }));
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  }, []);

  // Keyboard shortcut H to toggle Cinema / Zen HUD dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        if (document.activeElement?.tagName === 'INPUT') return;
        setDockOpen((v) => !v);
      } else if (e.key === 'Escape' && guideOpen) {
        setGuideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  // Sync document title with active language
  useEffect(() => {
    document.title = t.appName;
  }, [t.appName]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#0B111E] text-slate-100"
      data-element={params.elementType}
      data-nature={result.nature}
      data-case={result.caseId}
    >
      {/* Full-bleed 3D WebGL Viewport */}
      <main className="absolute inset-0 w-full h-full">
        <OpticsCanvas
          params={params}
          result={result}
          language={language}
          showRays={showRays}
          animateRays={animateRays}
          showLabels={showLabels}
          showScreen={showScreen}
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          onChangeObjectDistance={handleChangeObjectDistance}
        />
      </main>

      {/* Top Navigation Bar (3-zone contract) */}
      <header className="pointer-events-auto fixed top-0 left-0 right-0 z-30 h-13 flex items-center justify-between gap-6 px-5 border-b border-slate-800/90 bg-[#0B111E]/95">
        {/* Zone 1: Brand Logo + Single-line Brand Title */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-7 h-7 shrink-0"
          >
            <rect width="32" height="32" rx="8" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
            {/* Principal Axis */}
            <line x1="4" y1="16" x2="28" y2="16" stroke="#475569" strokeWidth="1" strokeDasharray="2 2" />
            {/* Biconvex Lens Silhouette */}
            <path
              d="M16 5C19.2 9 19.2 23 16 27C12.8 23 12.8 9 16 5Z"
              fill="#38BDF8"
              fillOpacity="0.22"
              stroke="#38BDF8"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Converging Optical Rays */}
            <path d="M5 10.5H15.5L25.5 16" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 21.5H15.5L25.5 16" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Focal Point */}
            <circle cx="25.5" cy="16" r="2" fill="#F8FAFC" />
          </svg>
          <span className="font-['Courier_New'] text-sm sm:text-base font-bold tracking-tight text-slate-100 whitespace-nowrap truncate max-w-[185px] sm:max-w-none">
            {t.appName}
          </span>
        </div>

        {/* Zone 2: Concise Navigation & Camera View Links */}
        <nav aria-label="Viewport navigation" className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400">
          <button
            type="button"
            onClick={() => handleCameraPreset('perspective')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
              cameraPreset === 'perspective'
                ? 'text-slate-100 border-sky-400'
                : 'border-transparent'
            }`}
          >
            {t.viewPerspective}
          </button>
          <button
            type="button"
            onClick={() => handleCameraPreset('front')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
              cameraPreset === 'front'
                ? 'text-slate-100 border-sky-400'
                : 'border-transparent'
            }`}
          >
            {t.viewFront}
          </button>
          <button
            type="button"
            onClick={() => handleCameraPreset('top')}
            className={`hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
              cameraPreset === 'top'
                ? 'text-slate-100 border-sky-400'
                : 'border-transparent'
            }`}
          >
            {t.viewTop}
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 border-transparent"
          >
            {t.navGuide}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action (Language Toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="md:hidden px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.navGuide}
          </button>
          <button
            type="button"
            onClick={() => setLanguage((l) => (l === 'en' ? 'bn' : 'en'))}
            aria-label={language === 'en' ? 'Switch language to Bengali' : 'Switch language to English'}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-950 hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {language === 'en' ? 'বাংলা' : 'English'}
          </button>
        </div>
      </header>

      {/* Top-Left Live Image Properties Readout */}
      <PropertiesPanel params={params} result={result} language={language} />

      {/* Subtle Top-Right Drag Tip */}
      <div className="pointer-events-none hidden lg:block fixed top-16 right-4 z-10 text-[11px] text-slate-400">
        {t.dragHint}
      </div>

      {/* Collapsible Bottom Control Dock */}
      <ControlDock
        params={params}
        result={result}
        language={language}
        dockOpen={dockOpen}
        showRays={showRays}
        animateRays={animateRays}
        showLabels={showLabels}
        showScreen={showScreen}
        onToggleDock={() => setDockOpen((v) => !v)}
        onSelectElement={handleSelectElement}
        onSelectPreset={handleSelectPreset}
        onChangeParams={handleChangeParams}
        onToggleRays={() => setShowRays((v) => !v)}
        onToggleAnimateRays={() => setAnimateRays((v) => !v)}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onToggleScreen={() => setShowScreen((v) => !v)}
      />

      {/* Reference Guide Modal */}
      <ReferenceModal
        open={guideOpen}
        language={language}
        onClose={() => setGuideOpen(false)}
      />
    </div>
  );
}
