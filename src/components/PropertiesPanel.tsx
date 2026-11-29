import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Eye, Maximize2 } from 'lucide-react';
import { OpticsParams, OpticsResult } from '../optics/opticsMath';
import { Language, TRANSLATIONS } from '../optics/i18n';

interface PropertiesPanelProps {
  params: OpticsParams;
  result: OpticsResult;
  language: Language;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  params,
  result,
  language,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const t = TRANSLATIONS[language];

  const unit = t.sliders.unitCm;
  const locationText = t.locations[result.locationKey];
  const natureText =
    result.nature === 'at-infinity'
      ? t.natures['at-infinity']
      : `${t.natures[result.nature]} · ${t.orientations[result.orientation]}`;
  const sizeText = t.sizes[result.sizeCategory];

  const vDisplay =
    result.signedV !== null ? `${result.signedV.toFixed(1)} ${unit}` : t.readout.infinityValue;
  const mDisplay =
    result.magnification !== null ? `${result.magnification.toFixed(2)}×` : '∞';
  const hiDisplay =
    result.imageHeight !== null ? `${result.imageHeight.toFixed(1)} ${unit}` : '∞';

  const formulaOp = result.isMirror ? '+' : '−';
  const formulaStr = `1/(${result.signedV !== null ? result.signedV.toFixed(1) : '∞'}) ${formulaOp} 1/(${result.signedU.toFixed(0)}) = 1/(${result.signedFocalLength.toFixed(0)})`;

  const natureAccent =
    result.nature === 'real'
      ? 'text-sky-300'
      : result.nature === 'virtual'
        ? 'text-violet-300'
        : 'text-amber-300';

  return (
    <aside
      aria-label={t.readout.title}
      data-testid="properties-panel"
      className="pointer-events-auto fixed top-15 left-4 z-20 w-[min(276px,calc(100vw-2rem))] rounded-xl border border-slate-700/60 bg-[#0F172A]/95 shadow-xl"
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
        <div className="min-w-0">
          <h2 className="font-display text-[13px] font-semibold text-slate-100 truncate">
            {t.readout.title}
          </h2>
          <p className="text-[11px] text-slate-400 truncate">
            {t.elements[params.elementType]} · {t.objectPositions[result.caseId]}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand image properties' : 'Collapse image properties'}
          className="ml-2 p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="p-3 space-y-2 text-xs">
          {/* Primary 3 Determinations: Location, Nature, Size */}
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <Compass className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">{t.readout.locationLabel}</div>
                <div className="font-medium text-slate-100 leading-snug" data-testid="readout-location">
                  {locationText}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Eye className="w-3.5 h-3.5 text-sky-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">{t.readout.natureLabel}</div>
                <div className={`font-semibold leading-snug ${natureAccent}`} data-testid="readout-nature">
                  {natureText}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Maximize2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">{t.readout.sizeLabel}</div>
                <div className="font-medium text-slate-100 leading-snug" data-testid="readout-size">
                  {sizeText}
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-800" />

          {/* Quantitative Metrics */}
          <dl className="grid grid-cols-3 gap-2 pt-0.5">
            <div>
              <dt className="text-[10px] text-slate-400 truncate">{t.readout.imageDistLabel}</dt>
              <dd className="font-mono-tabular text-xs font-semibold text-slate-100 mt-0.5" data-testid="readout-v">
                {vDisplay}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400 truncate">{t.readout.magnificationLabel}</dt>
              <dd className="font-mono-tabular text-xs font-semibold text-slate-100 mt-0.5" data-testid="readout-m">
                {mDisplay}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400 truncate">{t.readout.imageHeightLabel}</dt>
              <dd className="font-mono-tabular text-xs font-semibold text-slate-100 mt-0.5" data-testid="readout-hi">
                {hiDisplay}
              </dd>
            </div>
          </dl>

          <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-400 shrink-0">{t.readout.formulaLabel}</span>
            <span className="font-mono-tabular text-slate-300 truncate">{formulaStr}</span>
          </div>
        </div>
      )}
    </aside>
  );
};
