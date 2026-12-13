import React, { useState } from 'react';
import { Type, Sparkles, Check, RotateCcw, Plus, Eye, ShieldCheck } from 'lucide-react';
import {
  GOOGLE_FONTS_CATALOG,
  BODY_SIZE_PRESETS,
  BODY_COLOR_PRESETS,
  BODY_EMPHASIS_STYLES,
  getGroupedGoogleFonts,
  normalizeCustomFontName,
  adjustColorTonality,
  getContrastRatio,
  getContrastLabel,
  getHighContrastBodyColor,
  tokenizeBodyWithEmphasis,
  type BodyEmphasisStyle,
  type BodyTypographySuggestion,
  type TypographySettings,
} from '../utils/typographyLogic';

interface BodyTypographyControlProps {
  typography: TypographySettings;
  backgroundHex: string;
  accentHex?: string;
  sampleText?: string;
  bodyAiSuggestions: BodyTypographySuggestion[];
  isAnalyzingBody: boolean;
  onChangeTypography: (next: TypographySettings) => void;
  onAnalyzeBodyWithAI: () => void;
  onApplyBodySuggestion: (suggestion: BodyTypographySuggestion) => void;
  compact?: boolean;
  idPrefix?: string;
}

const GROUPED_FONTS = getGroupedGoogleFonts();

export const BodyTypographyControl: React.FC<BodyTypographyControlProps> = ({
  typography,
  backgroundHex,
  accentHex = '#F59E0B',
  sampleText,
  bodyAiSuggestions,
  isAnalyzingBody,
  onChangeTypography,
  onAnalyzeBodyWithAI,
  onApplyBodySuggestion,
  compact = false,
  idPrefix = 'body-typo',
}) => {
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [customFontName, setCustomFontName] = useState('');

  const bodySpec = GOOGLE_FONTS_CATALOG.find((f) => f.family === typography.bodyFont);
  const bodyWeights = bodySpec ? bodySpec.weights : [400, 500, 600, 700];
  const activeEmphasis: BodyEmphasisStyle = typography.bodyEmphasisStyle || 'accent_bar';

  const effectiveBg = adjustColorTonality(backgroundHex, typography.tonality);
  const effectiveBodyColor = adjustColorTonality(typography.bodyColor, typography.tonality);
  const effectiveAccent = adjustColorTonality(
    typography.bodyHighlightColor || accentHex,
    typography.tonality
  );
  const contrastRatio = getContrastRatio(effectiveBodyColor, effectiveBg);
  const contrastInfo = getContrastLabel(contrastRatio);
  const isLightBg = getContrastRatio('#0F172A', effectiveBg) > getContrastRatio('#FFFFFF', effectiveBg);

  const previewCopy =
    sampleText && sampleText.trim().length > 0
      ? sampleText.trim()
      : 'Texto de apoio com leitura imediata, contraste calibrado e hierarquia profissional.';
  const previewTokens =
    activeEmphasis === 'dual_color' ? tokenizeBodyWithEmphasis(previewCopy) : [];

  const handleFontChange = (family: string) => {
    const spec = GOOGLE_FONTS_CATALOG.find((f) => f.family === family);
    const weights = spec ? spec.weights : [400, 500, 600, 700];
    const nextWeight = weights.includes(typography.bodyWeight)
      ? typography.bodyWeight
      : weights.includes(500)
      ? 500
      : weights.includes(400)
      ? 400
      : weights[0];

    onChangeTypography({
      ...typography,
      bodyFont: family,
      bodyWeight: nextWeight,
    });
  };

  const handleApplyCustomFont = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeCustomFontName(customFontName);
    if (!normalized) return;
    handleFontChange(normalized);
    setCustomFontName('');
  };

  const handleTriggerAi = () => {
    setShowAiPanel(true);
    onAnalyzeBodyWithAI();
  };

  const handleAutoBoostContrast = () => {
    const bestHex = getHighContrastBodyColor(backgroundHex, 'warm');
    onChangeTypography({
      ...typography,
      useCustomBodyColor: true,
      bodyColor: bestHex,
      bodyWeight: Math.max(500, typography.bodyWeight),
      bodySizeScale: Math.max(1.15, typography.bodySizeScale),
    });
  };

  return (
    <div
      aria-label="Personalizar visibilidade e tipografia do Texto de Apoio"
      className={`border border-amber-500/35 border-l-2 border-l-amber-400 rounded-lg bg-slate-950/95 shadow-sm ${
        compact ? 'p-3 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      {/* Header Row with Prominent Visibility Title, WCAG Contrast & IA Sugerir Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Type className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Destaque & Tipografia do Texto de Apoio</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums text-slate-300">
            <span>{typography.bodyFont}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-amber-300 font-semibold">
              {Math.round(typography.bodySizeScale * 100)}%
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>Peso {typography.bodyWeight}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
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
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {contrastRatio < 4.5 && (
            <button
              type="button"
              onClick={handleAutoBoostContrast}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-400 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3 h-3" />
              <span>Alto Contraste</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleTriggerAi}
            disabled={isAnalyzingBody}
            aria-label="Sugerir fonte, cor e tamanho do Texto de Apoio com IA"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className={`w-3 h-3 ${isAnalyzingBody ? 'animate-spin' : ''}`} />
            <span>{isAnalyzingBody ? 'Analisando...' : 'IA Sugerir'}</span>
          </button>

          {bodyAiSuggestions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAiPanel((prev) => !prev)}
              className="px-2 py-1.5 rounded-md text-[11px] font-medium text-slate-300 hover:text-slate-100 bg-slate-900 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              {showAiPanel ? 'Ocultar IA' : `Ver ${bodyAiSuggestions.length}`}
            </button>
          )}
        </div>
      </div>

      {/* Live Visual Preview of Texto de Apoio on Active Slide Background */}
      <div
        className="rounded-lg border border-slate-800 px-3 py-2.5 overflow-hidden"
        style={{ backgroundColor: effectiveBg }}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span
            className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider opacity-75"
            style={{ color: isLightBg ? '#334155' : '#94A3B8' }}
          >
            <Eye className="w-3 h-3" />
            <span>Prévia do Texto de Apoio</span>
          </span>
          <span
            className="text-[10px] font-mono uppercase"
            style={{ color: effectiveAccent }}
          >
            {BODY_EMPHASIS_STYLES.find((s) => s.id === activeEmphasis)?.label}
          </span>
        </div>

        <div
          className={
            activeEmphasis === 'luminous_card'
              ? 'rounded-md px-3 py-2 border'
              : activeEmphasis === 'accent_bar'
              ? 'pl-3 border-l-[3px]'
              : ''
          }
          style={{
            backgroundColor:
              activeEmphasis === 'luminous_card'
                ? isLightBg
                  ? 'rgba(255,255,255,0.82)'
                  : 'rgba(9,13,22,0.72)'
                : undefined,
            borderColor:
              activeEmphasis === 'luminous_card' || activeEmphasis === 'accent_bar'
                ? effectiveAccent
                : undefined,
          }}
        >
          <p
            className="leading-snug line-clamp-2"
            style={{
              fontFamily: `"${typography.bodyFont}", sans-serif`,
              fontWeight: typography.bodyWeight,
              color: effectiveBodyColor,
              fontSize: `${Math.round(12.5 * Math.min(1.28, Math.max(0.92, typography.bodySizeScale)))}px`,
            }}
          >
            {activeEmphasis === 'dual_color'
              ? previewTokens.map((t, idx) => (
                  <React.Fragment key={`${idPrefix}-tok-${idx}`}>
                    <span
                      style={
                        t.emphasized
                          ? {
                              color: effectiveAccent,
                              fontWeight: Math.min(800, typography.bodyWeight + 200),
                              textDecoration: 'underline',
                              textDecorationColor: `${effectiveAccent}66`,
                              textUnderlineOffset: '3px',
                            }
                          : undefined
                      }
                    >
                      {t.word}
                    </span>
                    {idx < previewTokens.length - 1 ? ' ' : ''}
                  </React.Fragment>
                ))
              : previewCopy}
          </p>
        </div>
      </div>

      {/* 1. Estilo de Destaque Visual do Texto de Apoio */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-300 font-medium">Estilo de Destaque Visual</span>
          {activeEmphasis === 'dual_color' && (
            <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer">
              <span>Cor 2:</span>
              <input
                type="color"
                aria-label="Cor de destaque das palavras-chave do Texto de Apoio"
                value={typography.bodyHighlightColor || accentHex}
                onChange={(e) =>
                  onChangeTypography({
                    ...typography,
                    bodyHighlightColor: e.target.value.toUpperCase(),
                  })
                }
                className="w-4 h-4 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
            </label>
          )}
        </div>
        <div
          role="group"
          aria-label="Estilo de destaque visual do Texto de Apoio"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        >
          {BODY_EMPHASIS_STYLES.map((style) => {
            const isSelected = activeEmphasis === style.id;
            return (
              <button
                key={`${idPrefix}-emphasis-${style.id}`}
                type="button"
                title={style.description}
                aria-pressed={isSelected}
                onClick={() =>
                  onChangeTypography({
                    ...typography,
                    bodyEmphasisStyle: style.id,
                  })
                }
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer text-center ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-700 hover:text-amber-300'
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Body Text Custom Color Picker + 10 Curated High-Visibility Swatches */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-300 font-medium">Cor Personalizada do Texto de Apoio</span>
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-amber-300 uppercase">
              {typography.bodyColor}
            </span>
            {typography.useCustomBodyColor && (
              <button
                type="button"
                onClick={() =>
                  onChangeTypography({
                    ...typography,
                    useCustomBodyColor: false,
                  })
                }
                title="Voltar para a cor padrão da paleta"
                className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-300 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Padrão</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 bg-slate-900 border border-amber-500/40 rounded-md px-2.5 py-1 text-[11px] font-medium text-amber-200 cursor-pointer hover:border-amber-400">
            <input
              type="color"
              aria-label="Selecionar cor personalizada do Texto de Apoio"
              value={typography.bodyColor}
              onChange={(e) =>
                onChangeTypography({
                  ...typography,
                  useCustomBodyColor: true,
                  bodyColor: e.target.value.toUpperCase(),
                })
              }
              className="w-5 h-5 rounded border border-slate-700 bg-transparent cursor-pointer"
            />
            <span>Cor Livre</span>
          </label>

          <div
            role="group"
            aria-label="Cores rápidas de alta visibilidade para Texto de Apoio"
            className="flex flex-wrap items-center gap-1.5"
          >
            {BODY_COLOR_PRESETS.map((swatch) => {
              const active =
                (typography.useCustomBodyColor || typography.useCustomTextColors) &&
                typography.bodyColor.toUpperCase() === swatch.hex.toUpperCase();
              return (
                <button
                  key={`${idPrefix}-color-${swatch.hex}`}
                  type="button"
                  title={`${swatch.label} (${swatch.hex})`}
                  aria-label={`Aplicar cor ${swatch.label} ao Texto de Apoio`}
                  aria-pressed={active}
                  onClick={() =>
                    onChangeTypography({
                      ...typography,
                      useCustomBodyColor: true,
                      bodyColor: swatch.hex,
                    })
                  }
                  className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                    active
                      ? 'ring-2 ring-amber-400 border-slate-950 scale-110'
                      : 'border-white/25 hover:scale-110'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Multiple Size Options (PP, P, M, G, GG, XG + Fine Slider) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-300 font-medium">Tamanho do Texto de Apoio</span>
          <span className="font-mono tabular-nums text-amber-400 font-semibold">
            {Math.round(typography.bodySizeScale * 100)}%
          </span>
        </div>

        <div
          role="group"
          aria-label="Opções de tamanho do Texto de Apoio"
          className="grid grid-cols-6 gap-1"
        >
          {BODY_SIZE_PRESETS.map((preset) => {
            const isSelected = Math.abs(typography.bodySizeScale - preset.scale) < 0.03;
            return (
              <button
                key={`${idPrefix}-size-${preset.id}`}
                type="button"
                title={preset.description}
                aria-pressed={isSelected}
                onClick={() =>
                  onChangeTypography({
                    ...typography,
                    bodySizeScale: preset.scale,
                  })
                }
                className={`py-1.5 px-1 rounded-md text-[11px] font-mono tabular-nums border transition-colors cursor-pointer text-center ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <input
          type="range"
          min={0.8}
          max={1.5}
          step={0.05}
          aria-label="Ajuste fino do tamanho do Texto de Apoio"
          value={typography.bodySizeScale}
          onChange={(e) =>
            onChangeTypography({
              ...typography,
              bodySizeScale: Number(e.target.value),
            })
          }
          className="w-full accent-amber-400"
        />
      </div>

      {/* 4. Font Family + Weight Selector */}
      <div className="space-y-1.5">
        <label htmlFor={`${idPrefix}-font`} className="text-[11px] text-slate-300 font-medium block">
          Tipo de Fonte e Peso (Texto de Apoio)
        </label>
        <div className="flex items-center gap-1.5">
          <select
            id={`${idPrefix}-font`}
            value={typography.bodyFont}
            onChange={(e) => handleFontChange(e.target.value)}
            style={{ fontFamily: `"${typography.bodyFont}", sans-serif` }}
            className="flex-1 min-w-0 bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
          >
            {!bodySpec && (
              <option value={typography.bodyFont}>
                {typography.bodyFont} (Personalizada)
              </option>
            )}
            {GROUPED_FONTS.map((group) => (
              <optgroup key={group.category} label={group.category}>
                {group.fonts.map((font) => (
                  <option key={font.family} value={font.family}>
                    {font.family}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            aria-label="Peso da fonte do Texto de Apoio"
            value={typography.bodyWeight}
            onChange={(e) =>
              onChangeTypography({
                ...typography,
                bodyWeight: Number(e.target.value),
              })
            }
            className="w-16 shrink-0 bg-slate-900 border border-slate-800 rounded-md px-1.5 py-1.5 text-xs font-mono tabular-nums text-slate-200 focus:outline-none focus:border-amber-500"
          >
            {bodyWeights.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        {!compact && (
          <form onSubmit={handleApplyCustomFont} className="flex items-center gap-1.5 pt-0.5">
            <input
              type="text"
              value={customFontName}
              onChange={(e) => setCustomFontName(e.target.value)}
              placeholder="Ou digite qualquer fonte do Google Fonts (ex: Inter, Lato, Raleway)..."
              aria-label="Digitar fonte personalizada para Texto de Apoio"
              className="flex-1 min-w-0 bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={!customFontName.trim()}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-amber-300 border border-slate-800 hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              <span>Aplicar</span>
            </button>
          </form>
        )}
      </div>

      {/* 5. AI Suggestions Panel for Texto de Apoio */}
      {showAiPanel && (
        <div className="pt-2.5 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-amber-300">
              Sugestões da IA para Texto de Apoio
            </span>
            <span className="text-[10px] text-slate-400">
              Clique para aplicar fonte, cor, destaque e tamanho
            </span>
          </div>

          <div className="space-y-1.5">
            {bodyAiSuggestions.map((sug) => {
              const isApplied =
                typography.bodyFont === sug.bodyFont &&
                Math.abs(typography.bodySizeScale - sug.bodySizeScale) < 0.03 &&
                typography.bodyColor.toUpperCase() === sug.bodyColor.toUpperCase();

              return (
                <button
                  key={`${idPrefix}-${sug.id}`}
                  type="button"
                  onClick={() => onApplyBodySuggestion(sug)}
                  className={`w-full p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1 ${
                    isApplied
                      ? 'bg-amber-500/15 border-amber-500/50'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                        style={{ backgroundColor: sug.bodyColor }}
                        title={`Cor sugerida: ${sug.bodyColor}`}
                      />
                      <span
                        className="text-xs font-semibold text-slate-100 truncate"
                        style={{
                          fontFamily: `"${sug.bodyFont}", sans-serif`,
                          fontWeight: sug.bodyWeight,
                        }}
                      >
                        {sug.bodyFont} · {sug.sizeLabel}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                        isApplied ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{isApplied ? 'Ativo' : 'Aplicar'}</span>
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    <strong className="text-slate-300 font-medium">{sug.name}:</strong>{' '}
                    {sug.rationale}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
