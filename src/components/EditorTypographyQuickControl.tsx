import React, { useState } from 'react';
import { Type, Sparkles, Check, Plus } from 'lucide-react';
import {
  GOOGLE_FONTS_CATALOG,
  getGroupedGoogleFonts,
  normalizeCustomFontName,
  type FontPairingSuggestion,
  type TypographySettings,
} from '../utils/typographyLogic';

interface EditorTypographyQuickControlProps {
  typography: TypographySettings;
  aiPairings: FontPairingSuggestion[];
  isAnalyzingTypography: boolean;
  onChangeTypography: (next: TypographySettings) => void;
  onAnalyzeWithAI: () => void;
  onApplyPairing: (pairing: FontPairingSuggestion) => void;
  compact?: boolean;
  hideBodyFont?: boolean;
  idPrefix?: string;
}

const GROUPED_FONTS = getGroupedGoogleFonts();

export const EditorTypographyQuickControl: React.FC<EditorTypographyQuickControlProps> = ({
  typography,
  aiPairings,
  isAnalyzingTypography,
  onChangeTypography,
  onAnalyzeWithAI,
  onApplyPairing,
  compact = false,
  hideBodyFont = false,
  idPrefix = 'editor-typo',
}) => {
  const [mode, setMode] = useState<'manual' | 'ai'>('manual');
  const [customFontInput, setCustomFontInput] = useState('');
  const [customTarget, setCustomTarget] = useState<'heading' | 'body'>('heading');

  const headingSpec = GOOGLE_FONTS_CATALOG.find((f) => f.family === typography.headingFont);
  const bodySpec = GOOGLE_FONTS_CATALOG.find((f) => f.family === typography.bodyFont);

  const headingWeights = headingSpec ? headingSpec.weights : [400, 600, 700];
  const bodyWeights = bodySpec ? bodySpec.weights : [400, 500, 600, 700];

  const handleSelectFont = (target: 'heading' | 'body', family: string) => {
    const spec = GOOGLE_FONTS_CATALOG.find((f) => f.family === family);
    const weights = spec ? spec.weights : [400, 600, 700];
    const nextWeight =
      target === 'heading'
        ? weights.includes(typography.headingWeight)
          ? typography.headingWeight
          : weights.includes(700)
          ? 700
          : weights[weights.length - 1]
        : weights.includes(typography.bodyWeight)
        ? typography.bodyWeight
        : weights.includes(400)
        ? 400
        : weights[0];

    onChangeTypography({
      ...typography,
      ...(target === 'heading'
        ? { headingFont: family, headingWeight: nextWeight }
        : { bodyFont: family, bodyWeight: nextWeight }),
    });
  };

  const handleApplyCustomFont = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeCustomFontName(customFontInput);
    if (!normalized) return;
    handleSelectFont(customTarget, normalized);
    setCustomFontInput('');
  };

  return (
    <div
      className={`border border-slate-800 rounded-lg bg-slate-950/90 ${
        compact ? 'p-3 space-y-2.5' : 'p-3.5 space-y-3'
      }`}
    >
      {/* Header + Mode Switcher (Manual vs AI Suggestions) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
          <Type className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{hideBodyFont ? 'Tipografia do Título & Pares IA' : 'Personalizar Tipografia'}</span>
        </div>

        <div
          role="group"
          aria-label="Modo de seleção de fonte"
          className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-md p-0.5"
        >
          <button
            type="button"
            onClick={() => setMode('manual')}
            aria-pressed={mode === 'manual'}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'manual'
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Manual
          </button>
          <button
            type="button"
            onClick={() => setMode('ai')}
            aria-pressed={mode === 'ai'}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
              mode === 'ai'
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Sugestões IA</span>
          </button>
        </div>
      </div>

      {/* MODE 1: MANUAL FONT SELECTION */}
      {mode === 'manual' && (
        <div className="space-y-2.5">
          <div className={`grid grid-cols-1 ${compact || hideBodyFont ? 'gap-2' : 'sm:grid-cols-2 gap-3'}`}>
            {/* Heading Font Manual Picker */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <label
                  htmlFor={`${idPrefix}-heading-font`}
                  className="text-[11px] text-slate-400"
                >
                  Tipo de Fonte (Título)
                </label>
                <span className="text-[10px] font-mono text-amber-400/90 tabular-nums">
                  {typography.headingWeight}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  id={`${idPrefix}-heading-font`}
                  value={typography.headingFont}
                  onChange={(e) => handleSelectFont('heading', e.target.value)}
                  style={{ fontFamily: `"${typography.headingFont}", sans-serif` }}
                  className="flex-1 min-w-0 bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  {!headingSpec && (
                    <option value={typography.headingFont}>
                      {typography.headingFont} (Personalizada)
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
                  aria-label="Peso da fonte do título"
                  value={typography.headingWeight}
                  onChange={(e) =>
                    onChangeTypography({
                      ...typography,
                      headingWeight: Number(e.target.value),
                    })
                  }
                  className="w-16 shrink-0 bg-slate-900 border border-slate-800 rounded-md px-1.5 py-1.5 text-xs font-mono tabular-nums text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {headingWeights.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Body Font Manual Picker (hidden when dedicated BodyTypographyControl is rendered alongside) */}
            {!hideBodyFont && (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor={`${idPrefix}-body-font`}
                    className="text-[11px] text-slate-400"
                  >
                    Tipo de Fonte (Corpo)
                  </label>
                  <span className="text-[10px] font-mono text-amber-400/90 tabular-nums">
                    {typography.bodyWeight}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    id={`${idPrefix}-body-font`}
                    value={typography.bodyFont}
                    onChange={(e) => handleSelectFont('body', e.target.value)}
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
                    aria-label="Peso da fonte do corpo"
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
              </div>
            )}
          </div>

          {/* Optional Custom Google Font Name Entry */}
          {!compact && (
            <form
              onSubmit={handleApplyCustomFont}
              className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80"
            >
              {!hideBodyFont && (
                <select
                  aria-label="Alvo da fonte personalizada"
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value as 'heading' | 'body')}
                  className="bg-slate-900 border border-slate-800 rounded-md px-2 py-1.5 text-[11px] text-slate-300 focus:outline-none focus:border-amber-500"
                >
                  <option value="heading">Título</option>
                  <option value="body">Corpo</option>
                </select>
              )}
              <input
                type="text"
                value={customFontInput}
                onChange={(e) => setCustomFontInput(e.target.value)}
                placeholder="Ou digite qualquer fonte do Google Fonts (ex: Space Grotesk, Raleway)..."
                aria-label="Digitar nome de fonte personalizada do Google Fonts"
                className="flex-1 min-w-[180px] bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={!customFontInput.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aplicar Fonte</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* MODE 2: AI FONT SUGGESTIONS */}
      {mode === 'ai' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">
              A IA analisa o estilo visual do carrossel e recomenda combinações harmoniosas.
            </p>
            <button
              type="button"
              onClick={onAnalyzeWithAI}
              disabled={isAnalyzingTypography}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className={`w-3 h-3 ${isAnalyzingTypography ? 'animate-spin' : ''}`} />
              <span>
                {isAnalyzingTypography ? 'Analisando...' : 'Sugerir Fontes com IA'}
              </span>
            </button>
          </div>

          <div className="space-y-1.5">
            {aiPairings.map((pair) => {
              const isApplied =
                typography.headingFont === pair.headingFont &&
                typography.bodyFont === pair.bodyFont;

              return (
                <button
                  key={`${idPrefix}-${pair.id}`}
                  type="button"
                  onClick={() => onApplyPairing(pair)}
                  className={`w-full p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isApplied
                      ? 'bg-amber-500/15 border-amber-500/50'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className="text-xs font-semibold text-slate-100 truncate"
                      style={{ fontFamily: `"${pair.headingFont}", sans-serif` }}
                    >
                      {pair.headingFont} + {pair.bodyFont}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {pair.name} · {pair.vibe}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                      isApplied ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{isApplied ? 'Ativa' : 'Aplicar'}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
