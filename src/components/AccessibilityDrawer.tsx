import { Eye, Keyboard, RotateCcw, Volume2, X } from 'lucide-react';
import { useAccessibility, type TextSizeScale } from '../context/AccessibilityContext';

export function AccessibilityDrawer() {
  const {
    language,
    setLanguage,
    textSize,
    setTextSize,
    highContrast,
    setHighContrast,
    drawerOpen,
    setDrawerOpen,
    t,
    speakText,
    supportsTts,
    supportsSpeechInput,
  } = useAccessibility();

  if (!drawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-drawer-title"
    >
      <div className="fixed inset-0 bg-[#101C35]/50" onClick={() => setDrawerOpen(false)} />
      <div className="relative z-10 w-full max-w-md bg-white h-full overflow-y-auto border-l border-slate-200 p-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 id="a11y-drawer-title" className="font-display text-lg font-bold text-[#101C35]">
                {t('a11y.title')}
              </h2>
              <p className="text-xs text-slate-600 mt-1">{t('a11y.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close accessibility controls"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Language Switch */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#101C35]">{t('a11y.language')}</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#101C35] text-white border-[#101C35]'
                    : 'bg-white text-[#101C35] border-slate-300 hover:bg-slate-50'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('te')}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  language === 'te'
                    ? 'bg-[#101C35] text-white border-[#101C35]'
                    : 'bg-white text-[#101C35] border-slate-300 hover:bg-slate-50'
                }`}
              >
                తెలుగు (Telugu)
              </button>
            </div>
          </div>

          {/* Text Size Controls */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#101C35]">{t('a11y.textSize')}</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'normal', label: 'Standard (100%)' },
                  { id: 'large', label: 'Large (112%)' },
                  { id: 'xlarge', label: 'Extra (125%)' },
                ] as Array<{ id: TextSizeScale; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTextSize(item.id)}
                  className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    textSize === item.id
                      ? 'bg-[#12B8A6] text-[#101C35] border-[#0D8A7C]'
                      : 'bg-white text-[#101C35] border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* High Contrast Toggle */}
          <div className="p-4 rounded-xl border border-slate-200 bg-[#F4F7FA] flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Eye className="w-4 h-4 text-[#0D8A7C] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-bold text-[#101C35]">{t('a11y.highContrast')}</div>
                <div className="text-[11px] text-slate-600">
                  Sharpens borders, darkens body copy, and strengthens keyboard focus rings.
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={() => setHighContrast(!highContrast)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                highContrast
                  ? 'bg-[#101C35] text-white'
                  : 'bg-white border border-slate-300 text-[#101C35]'
              }`}
            >
              {highContrast ? 'On' : 'Off'}
            </button>
          </div>

          {/* Voice Input & Readout Status */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-[#101C35]">Voice &amp; Speech Assistance</div>
            <div className="text-xs text-slate-600 space-y-1">
              <div>
                Text-to-Speech: <strong>{supportsTts ? 'Supported in browser' : 'Unavailable in this browser'}</strong>
              </div>
              <div>
                Voice Dictation: <strong>{supportsSpeechInput ? 'Supported in browser' : 'Type-to-input fallback active'}</strong>
              </div>
            </div>
            {supportsTts && (
              <button
                type="button"
                onClick={() =>
                  speakText(
                    language === 'te'
                      ? 'సివినెక్సా ఏఐకు స్వాగతం. మీ పౌర సేవల సమాచారాన్ని సులభంగా పొందండి.'
                      : 'Welcome to CiviNexa AI. Accessibility and bilingual guidance are active.',
                  )
                }
                className="w-full py-2 px-3 rounded-lg bg-[#101C35] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>{t('a11y.readAloud')}</span>
              </button>
            )}
          </div>

          {/* Keyboard Navigation Guide */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-bold text-[#101C35]">
              <Keyboard className="w-4 h-4 text-[#0D8A7C]" />
              <span>Keyboard Navigation Tips</span>
            </div>
            <p>
              Use <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[11px]">Tab</kbd> and{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[11px]">Shift+Tab</kbd> to move cleanly across interactive buttons, forms, and tabs with visible focus outlines.
            </p>
          </div>
        </div>

        <div className="pt-5 mt-6 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              setLanguage('en');
              setTextSize('normal');
              setHighContrast(false);
            }}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('a11y.reset')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
