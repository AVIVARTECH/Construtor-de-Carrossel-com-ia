import React from 'react';
import { Type, Sparkles, Palette, ShieldCheck } from 'lucide-react';
import {
  BODY_COLOR_PRESETS,
  BODY_EMPHASIS_STYLES,
  BODY_SIZE_PRESETS,
  adjustColorTonality,
  getContrastLabel,
  getContrastRatio,
  getHighContrastBodyColor,
  type BodyEmphasisStyle,
  type TypographySettings,
} from '../utils/typographyLogic';

interface BodyVisibilityQuickBarProps {
  typography: TypographySettings;
  backgroundHex: string;
  accentHex?: string;
  isAnalyzingBody: boolean;
  onChangeTypography: (next: TypographySettings) => void;
  onAnalyzeBodyWithAI: () => void;
}

const QUICK_SIZES = BODY_SIZE_PRESETS.filter((p) => ['m', 'g', 'gg', 'xg'].includes(p.id));
const QUICK_COLORS = BODY_COLOR_PRESETS.slice(0, 7);

export const BodyVisibilityQuickBar: React.FC<BodyVisibilityQuickBarProps> = ({
  typography,
  backgroundHex,
  accentHex = '#F59E0B',
  isAnalyzingBody,
  onChangeTypography,
  onAnalyzeBodyWithAI,
}) => {
  const activeEmphasis: BodyEmphasisStyle = typography.bodyEmphasisStyle || 'accent_bar';
  const effectiveBg = adjustColorTonality(backgroundHex, typography.tonality);
  const effectiveBody = adjustColorTonality(typography.bodyColor, typography.tonality);
  const contrastRatio = getContrastRatio(effectiveBody, effectiveBg);
  const contrastInfo = getContrastLabel(contrastRatio);

  const handleBoostContrast = () => {
    const bestColor = getHighContrastBodyColor(backgroundHex, 'warm');
    onChangeTypography({
      ...typography,
      useCustomBodyColor: true,
      bodyColor: bestColor,
      bodyWeight: Math.max(500, typography.bodyWeight),
      bodySizeScale: Math.max(1.15, typography.bodySizeScale),
    });
  };

  return (
    <div
      aria-label="Barra rápida de visibilidade do Texto de Apoio"
      className="bg-slate-950/90 border border-amber-500/30 border-l-2 border-l-amber-400 rounded-xl p-3.5 space-y-3"
    >
      {/* Top Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Type className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Visibilidade do Texto de Apoio</span>
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            {Math.round(typography.bodySizeScale * 100)}% · Peso {typography.bodyWeight} ·{' '}
            <span
              className={
                contrastInfo.tone === 'good'
                  ? 'text-emerald-400 font-semibold'
                  : contrastInfo.tone === 'warn'
                  ? 'text-amber-400 font-semibold'
                  : 'text-rose-400 font-semibold'
              }
            >
              {contrastRatio.toFixed(1)}:1 {contrastRatio >= 7 ? 'AAA' : contrastRatio >= 4.5 ? 'AA' : 'Baixo'}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {contrastRatio < 4.5 && (
            <button
              type="button"
              onClick={handleBoostContrast}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3 h-3" />
              <span>Contraste Ideal</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAnalyzeBodyWithAI}
            disabled={isAnalyzingBody}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-500/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
          >
            <Sparkles className={`w-3 h-3 ${isAnalyzingBody ? 'animate-spin' : ''}`} />
            <span>{isAnalyzingBody ? 'Analisando...' : 'IA Texto de Apoio'}</span>
          </button>
        </div>
      </div>

      {/* Controls Row: Custom Colors + Size + Emphasis Style */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        {/* Custom Body Color Swatches + Color Picker */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 font-medium mr-0.5">Cor:</span>
          <label
            title="Escolher qualquer cor personalizada para o Texto de Apoio"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 border border-amber-500/40 text-amber-200 hover:border-amber-400 cursor-pointer"
          >
            <Palette className="w-3 h-3 text-amber-400" />
            <input
              type="color"
              aria-label="Cor personalizada do Texto de Apoio"
              value={typography.bodyColor}
              onChange={(e) =>
                onChangeTypography({
                  ...typography,
                  useCustomBodyColor: true,
                  bodyColor: e.target.value.toUpperCase(),
                })
              }
              className="w-4 h-4 rounded bg-transparent border-0 cursor-pointer"
            />
          </label>
          {QUICK_COLORS.map((swatch) => {
            const isActive =
              typography.useCustomBodyColor &&
              typography.bodyColor.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={`quick-body-color-${swatch.hex}`}
                type="button"
                title={`${swatch.label} (${swatch.hex})`}
                aria-label={`Cor do Texto de Apoio: ${swatch.label}`}
                aria-pressed={isActive}
                onClick={() =>
                  onChangeTypography({
                    ...typography,
                    useCustomBodyColor: true,
                    bodyColor: swatch.hex,
                  })
                }
                className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
                  isActive
                    ? 'ring-2 ring-amber-400 border-slate-950 scale-110'
                    : 'border-white/25 hover:scale-110'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
          {/* Dark color shortcut for light/papyrus themes */}
          <button
            type="button"
            title="Obsidiana (#0F172A) — ideal para fundos claros e papiro"
            aria-label="Cor do Texto de Apoio: Obsidiana"
            aria-pressed={
              typography.useCustomBodyColor && typography.bodyColor.toUpperCase() === '#0F172A'
            }
            onClick={() =>
              onChangeTypography({
                ...typography,
                useCustomBodyColor: true,
                bodyColor: '#0F172A',
              })
            }
            className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
              typography.useCustomBodyColor && typography.bodyColor.toUpperCase() === '#0F172A'
                ? 'ring-2 ring-amber-400 border-white scale-110'
                : 'border-slate-500 hover:scale-110'
            }`}
            style={{ backgroundColor: '#0F172A' }}
          />
        </div>

        {/* Size Presets (M, G, GG, XG) */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-slate-400 font-medium mr-0.5">Tam:</span>
          {QUICK_SIZES.map((preset) => {
            const isSelected = Math.abs(typography.bodySizeScale - preset.scale) < 0.04;
            return (
              <button
                key={`quick-body-size-${preset.id}`}
                type="button"
                title={preset.description}
                aria-pressed={isSelected}
                onClick={() =>
                  onChangeTypography({
                    ...typography,
                    bodySizeScale: preset.scale,
                  })
                }
                className={`px-2 py-1 rounded-md text-[11px] font-mono tabular-nums border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Visual Emphasis Style (Barra, Cartão, 2 Cores, Limpo) */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-slate-400 font-medium mr-0.5">Destaque:</span>
          {BODY_EMPHASIS_STYLES.map((style) => {
            const isSelected = activeEmphasis === style.id;
            return (
              <button
                key={`quick-body-style-${style.id}`}
                type="button"
                title={style.description}
                aria-pressed={isSelected}
                onClick={() =>
                  onChangeTypography({
                    ...typography,
                    bodyEmphasisStyle: style.id,
                    bodyHighlightColor: typography.bodyHighlightColor || accentHex,
                  })
                }
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-amber-300'
                }`}
              >
                {style.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
