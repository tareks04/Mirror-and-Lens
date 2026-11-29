import React from 'react';
import { X } from 'lucide-react';
import { Language, TRANSLATIONS } from '../optics/i18n';

interface ReferenceModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
}

export const ReferenceModal: React.FC<ReferenceModalProps> = ({
  open,
  language,
  onClose,
}) => {
  if (!open) return null;
  const t = TRANSLATIONS[language];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80"
    >
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-xl border border-slate-700 bg-[#0F172A] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <h2 id="guide-modal-title" className="font-display text-lg font-semibold text-slate-100">
              {t.guide.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.guide.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.guide.close}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Ray Rules */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-200">
              {t.guide.rayRulesTitle}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {t.guide.rayRules.map((rule) => (
                <div
                  key={rule.title}
                  className="p-3.5 rounded-lg border border-slate-800 bg-slate-900/70 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${rule.colorClass}`} />
                    <h4 className="font-semibold text-xs text-slate-100">{rule.title}</h4>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{rule.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Summary Table */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-200">
              {t.guide.tableTitle}
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-900 text-slate-300">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold border-b border-slate-800">
                      {t.guide.columns.element}
                    </th>
                    <th className="px-3 py-2.5 font-semibold border-b border-slate-800">
                      {t.guide.columns.objectPos}
                    </th>
                    <th className="px-3 py-2.5 font-semibold border-b border-slate-800">
                      {t.guide.columns.imageLoc}
                    </th>
                    <th className="px-3 py-2.5 font-semibold border-b border-slate-800">
                      {t.guide.columns.nature}
                    </th>
                    <th className="px-3 py-2.5 font-semibold border-b border-slate-800">
                      {t.guide.columns.size}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-slate-300">
                  {t.guide.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40">
                      <td className="px-3 py-2 font-medium text-slate-100 whitespace-nowrap">
                        {row.element}
                      </td>
                      <td className="px-3 py-2">{row.objectPos}</td>
                      <td className="px-3 py-2">{row.imageLoc}</td>
                      <td className="px-3 py-2">{row.nature}</td>
                      <td className="px-3 py-2">{row.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="px-6 py-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-950 hover:bg-white transition-colors cursor-pointer"
          >
            {t.guide.close}
          </button>
        </div>
      </div>
    </div>
  );
};
