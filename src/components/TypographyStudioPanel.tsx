import React, { useState, useEffect, useMemo } from 'react';
import {
  Type,
  Sparkles,
  Palette,
  Sliders,
  Search,
  Check,
  RotateCcw,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Volume2,
  CaseUpper,
  Sun,
  Download,
} from 'lucide-react';
import {
  getActiveColors,
  getVisualStyleSpec,
  getImageFormatSpec,
  type CarouselBriefing,
  type SlideItem,
} from '../utils/carouselLogic';
import { CanvasSlideRenderer } from './CanvasSlideRenderer';
import { EditorTypographyQuickControl } from './EditorTypographyQuickControl';
import { BodyTypographyControl } from './BodyTypographyControl';
import {
  GOOGLE_FONTS_CATALOG,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  TYPOGRAPHY_HIERARCHY_PRESETS,
  buildGoogleFontsUrl,
  filterGoogleFonts,
  normalizeCustomFontName,
  adjustColorTonality,
  getContrastRatio,
  getContrastLabel,
  type BodyTypographySuggestion,
  type FontCategory,
  type FontPairingSuggestion,
  type GoogleFontSpec,
  type TypographySettings,
} from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';

interface TypographyStudioPanelProps {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  typography: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  aiPairings: FontPairingSuggestion[];
  aiAnalysisSummary: string | null;
  aiVoiceScript: string | null;
  isAnalyzingTypography: boolean;
  bodyAiSuggestions: BodyTypographySuggestion[];
  isAnalyzingBodyTypography: boolean;
  onChangeTypography: (next: TypographySettings) => void;
  onUpdateSlideText: (slideId: string, patch: Partial<Pick<SlideItem, 'kicker' | 'headline' | 'body'>>) => void;
  onAnalyzeWithAI: () => void;
  onApplyPairing: (pairing: FontPairingSuggestion) => void;
  onAnalyzeBodyWithAI: () => void;
  onApplyBodySuggestion: (suggestion: BodyTypographySuggestion) => void;
  onSpeakText: (text: string) => void;
  onDownloadSlide?: (slideNumber: number, slideId: string) => void;
}

type StudioTab = 'ai_harmony' | 'google_fonts' | 'editor_color';

const FONT_CATEGORIES: Array<FontCategory | 'Todas'> = [
  'Todas',
  'Sans-Serif',
  'Serif',
  'Display',
  'Condensada',
  'Manuscrita',
  'Monospace',
];

export const TypographyStudioPanel: React.FC<TypographyStudioPanelProps> = ({
  briefing,
  slides,
  typography,
  designPlan = null,
  aiPairings,
  aiAnalysisSummary,
  aiVoiceScript,
  isAnalyzingTypography,
  bodyAiSuggestions,
  isAnalyzingBodyTypography,
  onChangeTypography,
  onUpdateSlideText,
  onAnalyzeWithAI,
  onApplyPairing,
  onAnalyzeBodyWithAI,
  onApplyBodySuggestion,
  onSpeakText,
  onDownloadSlide,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('ai_harmony');
  const [fontTarget, setFontTarget] = useState<'heading' | 'body'>('heading');
  const [fontQuery, setFontQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FontCategory | 'Todas'>('Todas');
  const [selectedSlideId, setSelectedSlideId] = useState<string>(slides[0]?.id || 'slide-1');
  const [globalFontsCatalog, setGlobalFontsCatalog] = useState<GoogleFontSpec[]>(GOOGLE_FONTS_CATALOG);
  const [globalFontsSource, setGlobalFontsSource] = useState<'google_live' | 'curated_fallback'>('curated_fallback');
  const [visibleFontLimit, setVisibleFontLimit] = useState<number>(24);

  // Load the complete global Google Fonts directory on mount (cached 24h on server, instant built-in fallback)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/fonts/google-catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.fonts) || data.fonts.length === 0) return;
        setGlobalFontsCatalog(data.fonts as GoogleFontSpec[]);
        if (data.source === 'google_live') {
          setGlobalFontsSource('google_live');
        }
      })
      .catch(() => {
        // Keep the built-in 100+ flagship catalog silently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Reset pagination when query or category changes
  useEffect(() => {
    setVisibleFontLimit(24);
  }, [fontQuery, selectedCategory]);

  // Keep selectedSlideId valid if slide count changes
  useEffect(() => {
    if (!slides.some((s) => s.id === selectedSlideId) && slides[0]) {
      setSelectedSlideId(slides[0].id);
    }
  }, [slides, selectedSlideId]);

  const filteredFonts = useMemo(
    () => filterGoogleFonts(fontQuery, selectedCategory, globalFontsCatalog),
    [fontQuery, selectedCategory, globalFontsCatalog]
  );

  const visibleCatalogFonts = useMemo(
    () => filteredFonts.slice(0, visibleFontLimit),
    [filteredFonts, visibleFontLimit]
  );

  // Dynamically inject Google Fonts CSS for active fonts, AI suggestions, and visible catalog preview fonts
  useEffect(() => {
    const familiesToLoad = new Set<string>([
      typography.headingFont,
      typography.bodyFont,
      ...(designPlan ? [designPlan.typography.headingFont, designPlan.typography.bodyFont] : []),
      ...aiPairings.flatMap((p) => [p.headingFont, p.bodyFont]),
      ...bodyAiSuggestions.map((s) => s.bodyFont),
      ...(activeTab === 'google_fonts'
        ? visibleCatalogFonts.slice(0, 28).map((f) => f.family)
        : []),
    ]);

    const url = buildGoogleFontsUrl(Array.from(familiesToLoad), globalFontsCatalog);
    if (!url) return;

    const linkId = 'carrossel-dynamic-google-fonts';
    let linkEl = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.id = linkId;
      linkEl.rel = 'stylesheet';
      document.head.appendChild(linkEl);
    }
    if (linkEl.href !== url) {
      linkEl.href = url;
    }
  }, [
    typography.headingFont,
    typography.bodyFont,
    designPlan,
    aiPairings,
    bodyAiSuggestions,
    activeTab,
    visibleCatalogFonts,
    globalFontsCatalog,
  ]);

  const activePalette = getActiveColors(briefing);
  const visualStyleSpec = getVisualStyleSpec(briefing.visualStyle);

  const baseBgHex = designPlan ? designPlan.colors.bgColor : activePalette.bg;
  const effectiveBg = adjustColorTonality(baseBgHex, typography.tonality);
  const rawHeadingColor = typography.useCustomTextColors
    ? typography.headingColor
    : designPlan
    ? designPlan.colors.headingColor
    : activePalette.text;
  const effectiveHeadingColor = adjustColorTonality(rawHeadingColor, {
    hueShift: typography.tonality.hueShift,
    saturation: typography.tonality.saturation,
    lightness: typography.tonality.lightness,
    warmth: typography.tonality.warmth,
  });

  const contrastRatio = getContrastRatio(effectiveHeadingColor, effectiveBg);
  const contrastInfo = getContrastLabel(contrastRatio);

  const selectedSlide = slides.find((s) => s.id === selectedSlideId) || slides[0];

  const activeFontSpec: GoogleFontSpec =
    globalFontsCatalog.find(
      (f) => f.family === (fontTarget === 'heading' ? typography.headingFont : typography.bodyFont)
    ) || {
      family: fontTarget === 'heading' ? typography.headingFont : typography.bodyFont,
      category: 'Sans-Serif',
      weights: [400, 500, 600, 700],
      previewTag: 'Google Fonts Global',
    };

  const updateTonality = (patch: Partial<TypographySettings['tonality']>) => {
    onChangeTypography({
      ...typography,
      tonality: {
        ...typography.tonality,
        ...patch,
      },
    });
  };

  const formatSpec = getImageFormatSpec(briefing.imageFormat);

  return (
    <section
      id="tipografia"
      aria-label="Módulo de Estilização e Tipografia"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">
              Biblioteca Global Google Fonts ({globalFontsCatalog.length.toLocaleString('pt-BR')} famílias)
            </span>
            <span aria-hidden="true">·</span>
            <span>{typography.headingFont} + {typography.bodyFont}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Kerning {typography.letterSpacingPx > 0 ? `+${typography.letterSpacingPx.toFixed(1)}` : typography.letterSpacingPx.toFixed(1)}px
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Contraste {contrastRatio.toFixed(1)}:1 ({contrastInfo.label})
            </span>
          </div>
          <h2 className="text-lg font-semibold text-slate-100">
            3. Estilização, Tipografia &amp; Tonalidade
          </h2>
          <p className="text-xs text-slate-400">
            Edite texto, hierarquia assimétrica, kerning óptico e tonalidade ao vivo, explore toda a biblioteca do Google Fonts ou peça pares de alto contraste para a IA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChangeTypography(DEFAULT_TYPOGRAPHY_SETTINGS)}
          aria-label="Restaurar tipografia e tonalidade padrão"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restaurar Padrão</span>
        </button>
      </div>

      {/* 12-Column Studio Split: Controls (7) + Sticky Live Slide Preview (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
      {/* Segmented Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Ferramentas de Estilização e Tipografia"
        className="grid grid-cols-3 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ai_harmony'}
          onClick={() => setActiveTab('ai_harmony')}
          className={`px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'ai_harmony'
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Harmonização IA</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'google_fonts'}
          onClick={() => setActiveTab('google_fonts')}
          className={`px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'google_fonts'
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Type className="w-3.5 h-3.5 shrink-0" />
          <span>Google Fonts ({globalFontsCatalog.length.toLocaleString('pt-BR')})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'editor_color'}
          onClick={() => setActiveTab('editor_color')}
          className={`px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'editor_color'
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5 shrink-0" />
          <span>Editor &amp; Tonalidade</span>
        </button>
      </div>

      {/* TAB 1: AI HARMONIOUS FONT PAIRINGS */}
      {activeTab === 'ai_harmony' && (
        <div className="space-y-4">
          <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-slate-100">
                  Análise Visual: {visualStyleSpec.name}
                </div>
                <p className="text-[11px] text-slate-400">
                  A IA avalia o estilo visual, paleta, tom e plataforma para combinar fontes gratuitas do Google Fonts com harmonia.
                </p>
              </div>
              <button
                type="button"
                onClick={onAnalyzeWithAI}
                disabled={isAnalyzingTypography}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isAnalyzingTypography ? 'animate-spin' : ''}`} />
                <span>
                  {isAnalyzingTypography
                    ? 'Analisando Estilo...'
                    : 'Analisar Estilo e Sugerir Fontes com IA'}
                </span>
              </button>
            </div>

            {aiAnalysisSummary && (
              <div className="pt-2.5 border-t border-slate-800/80 flex items-start justify-between gap-3">
                <p className="text-xs text-slate-300 leading-relaxed">{aiAnalysisSummary}</p>
                {aiVoiceScript && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(aiVoiceScript)}
                    aria-label="Ouvir análise tipográfica por voz"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-800 text-amber-300 hover:bg-slate-700 shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Ouvir</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3 Harmonious Pairing Cards */}
          <div className="space-y-3">
            {aiPairings.map((pair) => {
              const isApplied =
                typography.headingFont === pair.headingFont &&
                typography.bodyFont === pair.bodyFont;

              return (
                <div
                  key={pair.id}
                  className={`p-4 rounded-xl border transition-colors space-y-3 ${
                    isApplied
                      ? 'bg-amber-500/10 border-amber-500/50'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-amber-400 font-medium">
                        <span>{pair.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400 font-normal">{pair.vibe}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        Título: {pair.headingFont} ({pair.headingWeight}) · Corpo: {pair.bodyFont} ({pair.bodyWeight})
                        {typeof pair.headingSizeScale === 'number' && typeof pair.bodySizeScale === 'number'
                          ? ` · Escala ${Math.round(pair.headingSizeScale * 100)}%/${Math.round(pair.bodySizeScale * 100)}%`
                          : ''}
                        {typeof pair.letterSpacingPx === 'number'
                          ? ` · Kerning ${pair.letterSpacingPx > 0 ? `+${pair.letterSpacingPx.toFixed(1)}` : pair.letterSpacingPx.toFixed(1)}px`
                          : ''}
                      </div>
                      {(pair.hierarchyLabel || pair.kerningNote) && (
                        <div className="text-[11px] text-slate-300 mt-0.5">
                          {pair.hierarchyLabel && <span className="text-amber-300/90 font-medium">{pair.hierarchyLabel}</span>}
                          {pair.hierarchyLabel && pair.kerningNote && <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>}
                          {pair.kerningNote && <span className="text-slate-400">{pair.kerningNote}</span>}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onApplyPairing(pair)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isApplied
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-amber-300 border border-slate-700 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isApplied ? 'Combinação Ativa' : 'Aplicar Combinação'}</span>
                    </button>
                  </div>

                  {/* Live Google Font Specimen Preview */}
                  <div
                    className="rounded-lg p-3.5 border border-slate-800/80 space-y-1.5"
                    style={{ backgroundColor: effectiveBg }}
                  >
                    <div
                      className="text-lg leading-tight line-clamp-2"
                      style={{
                        fontFamily: `"${pair.headingFont}", sans-serif`,
                        fontWeight: pair.headingWeight,
                        letterSpacing:
                          typeof pair.letterSpacingPx === 'number'
                            ? `${(pair.letterSpacingPx * 0.45).toFixed(2)}px`
                            : undefined,
                        color: pair.suggestedColors.heading,
                      }}
                    >
                      {briefing.theme || 'Estratégia Editorial com Harmonia Visual'}
                    </div>
                    <p
                      className="text-xs leading-relaxed"
                      style={{
                        fontFamily: `"${pair.bodyFont}", sans-serif`,
                        fontWeight: pair.bodyWeight,
                        color: pair.suggestedColors.body,
                      }}
                    >
                      Combinação testada para retenção imediata, hierarquia assimétrica e leitura editorial confortável.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <p className="text-[11px] text-slate-400 leading-snug flex-1">
                      {pair.rationale}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0" aria-label="Cores sugeridas">
                      <span
                        title={`Cor título: ${pair.suggestedColors.heading}`}
                        className="w-4 h-4 rounded-sm border border-white/15"
                        style={{ backgroundColor: pair.suggestedColors.heading }}
                      />
                      <span
                        title={`Cor corpo: ${pair.suggestedColors.body}`}
                        className="w-4 h-4 rounded-sm border border-white/15"
                        style={{ backgroundColor: pair.suggestedColors.body }}
                      />
                      <span
                        title={`Cor destaque: ${pair.suggestedColors.accent}`}
                        className="w-4 h-4 rounded-sm border border-white/15"
                        style={{ backgroundColor: pair.suggestedColors.accent }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: GOOGLE FONTS SELECTOR */}
      {activeTab === 'google_fonts' && (
        <div className="space-y-4">
          {/* Target Selector: Heading vs Body Font */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFontTarget('heading')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                fontTarget === 'heading'
                  ? 'bg-amber-500/15 border-amber-500/60'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] text-slate-400">Fonte dos Títulos (Display)</div>
              <div
                className="text-base font-bold text-slate-100 mt-0.5 truncate"
                style={{ fontFamily: `"${typography.headingFont}", sans-serif` }}
              >
                {typography.headingFont}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFontTarget('body')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                fontTarget === 'body'
                  ? 'bg-amber-500/15 border-amber-500/60'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] text-slate-400">Fonte do Corpo (Leitura)</div>
              <div
                className="text-base font-medium text-slate-100 mt-0.5 truncate"
                style={{ fontFamily: `"${typography.bodyFont}", sans-serif` }}
              >
                {typography.bodyFont}
              </div>
            </button>
          </div>

          {/* Search & Category Filters */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                Mostrando{' '}
                <strong className="text-slate-200 font-mono tabular-nums">
                  {visibleCatalogFonts.length.toLocaleString('pt-BR')}
                </strong>{' '}
                de{' '}
                <strong className="text-amber-400 font-mono tabular-nums">
                  {filteredFonts.length.toLocaleString('pt-BR')}
                </strong>{' '}
                famílias ({globalFontsSource === 'google_live' ? 'Diretório Completo Google Fonts' : 'Catálogo Curado'})
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fontQuery}
                onChange={(e) => setFontQuery(e.target.value)}
                placeholder={`Buscar entre ${globalFontsCatalog.length.toLocaleString('pt-BR')} fontes do Google Fonts (ex: Bodoni, Italiana, Fraunces, Syne)...`}
                aria-label="Buscar fontes gratuitas do Google Fonts"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FONT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-slate-800 text-amber-300 border-amber-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Font Weight Selector for Active Target */}
          <div className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
            <span className="text-xs text-slate-400">
              Peso da fonte ({fontTarget === 'heading' ? 'Título' : 'Corpo'}):
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {activeFontSpec.weights.map((w) => {
                const currentW =
                  fontTarget === 'heading' ? typography.headingWeight : typography.bodyWeight;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() =>
                      onChangeTypography({
                        ...typography,
                        ...(fontTarget === 'heading' ? { headingWeight: w } : { bodyWeight: w }),
                      })
                    }
                    className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                      currentW === w
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {w}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Google Fonts List (Paginated for instant 1,961+ browsing) */}
          <div className="max-h-72 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {visibleCatalogFonts.map((font) => {
              const isSelected =
                fontTarget === 'heading'
                  ? typography.headingFont === font.family
                  : typography.bodyFont === font.family;

              return (
                <button
                  key={font.family}
                  type="button"
                  onClick={() => {
                    const defaultW = fontTarget === 'heading'
                      ? font.weights.includes(700)
                        ? 700
                        : font.weights[font.weights.length - 1]
                      : font.weights.includes(400)
                      ? 400
                      : font.weights[0];

                    onChangeTypography({
                      ...typography,
                      ...(fontTarget === 'heading'
                        ? { headingFont: font.family, headingWeight: defaultW }
                        : { bodyFont: font.family, bodyWeight: defaultW }),
                    });
                  }}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/60 text-slate-100'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200 truncate">
                      {font.family}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">{font.category}</span>
                  </div>
                  <div
                    className="text-base text-slate-100 truncate"
                    style={{
                      fontFamily: `"${font.family}", sans-serif`,
                      fontWeight: font.weights[font.weights.length - 1],
                    }}
                  >
                    Maestros da IA · 01
                  </div>
                  <div className="text-[10px] text-amber-400/80">{font.previewTag}</div>
                </button>
              );
            })}
            {filteredFonts.length === 0 && fontQuery.trim().length >= 2 && (
              <div className="col-span-full text-center py-5 px-3 space-y-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                <p className="text-xs text-slate-400">
                  Nenhuma correspondência exata para &ldquo;{fontQuery}&rdquo; na categoria selecionada.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const customFamily = normalizeCustomFontName(fontQuery, globalFontsCatalog);
                    if (!customFamily) return;
                    onChangeTypography({
                      ...typography,
                      ...(fontTarget === 'heading'
                        ? { headingFont: customFamily, headingWeight: 700 }
                        : { bodyFont: customFamily, bodyWeight: 400 }),
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>
                    Aplicar &ldquo;{normalizeCustomFontName(fontQuery, globalFontsCatalog)}&rdquo; direto do Google Fonts
                  </span>
                </button>
              </div>
            )}
          </div>

          {filteredFonts.length > visibleFontLimit && (
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setVisibleFontLimit((prev) => prev + 24)}
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-amber-300 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 transition-colors cursor-pointer"
              >
                Mostrar mais fontes (+24 de {(filteredFonts.length - visibleFontLimit).toLocaleString('pt-BR')} restantes)
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMPLETE TEXT, COLOR & TONALITY EDITOR */}
      {activeTab === 'editor_color' && (
        <div className="space-y-5">
          {/* 3A. Slide Text Editor */}
          {selectedSlide && (
            <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  Editor de Texto do Slide
                </span>
                <div className="flex flex-wrap gap-1">
                  {slides.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSlideId(s.id)}
                      className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                        selectedSlide.id === s.id
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      S{String(s.slideNumber).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <label htmlFor="typo-kicker" className="text-[11px] text-slate-400 block mb-1">
                    Sobretítulo / Kicker (Slide {selectedSlide.slideNumber})
                  </label>
                  <input
                    id="typo-kicker"
                    type="text"
                    value={selectedSlide.kicker}
                    onChange={(e) => onUpdateSlideText(selectedSlide.id, { kicker: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="typo-headline" className="text-[11px] text-slate-400 block mb-1">
                    Título Principal (Headline)
                  </label>
                  <input
                    id="typo-headline"
                    type="text"
                    value={selectedSlide.headline}
                    onChange={(e) => onUpdateSlideText(selectedSlide.id, { headline: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="typo-body" className="text-[11px] text-slate-400 block mb-1">
                    Texto de Apoio (Corpo)
                  </label>
                  <textarea
                    id="typo-body"
                    rows={3}
                    value={selectedSlide.body}
                    onChange={(e) => onUpdateSlideText(selectedSlide.id, { body: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 3A-2. Dedicated Body Text ("Texto de Apoio") Typography Customizer (Font, Color, Sizes & AI) */}
          <BodyTypographyControl
            typography={typography}
            backgroundHex={designPlan ? designPlan.colors.bgColor : activePalette.bg}
            accentHex={designPlan ? designPlan.colors.highlightColor : activePalette.accent}
            sampleText={selectedSlide?.body}
            bodyAiSuggestions={bodyAiSuggestions}
            isAnalyzingBody={isAnalyzingBodyTypography}
            onChangeTypography={onChangeTypography}
            onAnalyzeBodyWithAI={onAnalyzeBodyWithAI}
            onApplyBodySuggestion={onApplyBodySuggestion}
            idPrefix="studio-body-typo"
          />

          {/* 3A-3. Direct Typography Picker inside Editor (Headings & Full Pairings) */}
          <EditorTypographyQuickControl
            typography={typography}
            aiPairings={aiPairings}
            isAnalyzingTypography={isAnalyzingTypography}
            onChangeTypography={onChangeTypography}
            onAnalyzeWithAI={onAnalyzeWithAI}
            onApplyPairing={onApplyPairing}
            hideBodyFont
            idPrefix="studio-editor-typo"
          />

          {/* 3B. Formatting & Layout Controls */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span>Ajuste Tipográfico</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-slate-950 border border-slate-800 rounded-md p-0.5">
                  {(
                    [
                      { id: 'left', label: 'Alinhar à esquerda', Icon: AlignLeft },
                      { id: 'center', label: 'Centralizar texto', Icon: AlignCenter },
                      { id: 'right', label: 'Alinhar à direita', Icon: AlignRight },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={label}
                      onClick={() => onChangeTypography({ ...typography, textAlign: id })}
                      className={`p-1.5 rounded cursor-pointer transition-colors ${
                        typography.textAlign === id
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChangeTypography({
                      ...typography,
                      headingUppercase: !typography.headingUppercase,
                    })
                  }
                  aria-pressed={typography.headingUppercase}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                    typography.headingUppercase
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  <CaseUpper className="w-3.5 h-3.5" />
                  <span>Caixa Alta</span>
                </button>
              </div>
            </div>

            {/* Asymmetric Hierarchy & Optical Kerning 1-Click Presets */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-200">
                  Presets de Hierarquia Assimétrica &amp; Kerning Óptico
                </span>
                <span className="text-[10px] text-slate-400">
                  Aplique escala editorial e kerning calibrado em 1 clique
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {TYPOGRAPHY_HIERARCHY_PRESETS.map((preset) => {
                  const isActivePreset =
                    Math.abs(typography.headingSizeScale - preset.headingSizeScale) < 0.03 &&
                    Math.abs(typography.bodySizeScale - preset.bodySizeScale) < 0.03 &&
                    Math.abs(typography.letterSpacingPx - preset.letterSpacingPx) < 0.15;

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChangeTypography({
                          ...typography,
                          headingSizeScale: preset.headingSizeScale,
                          bodySizeScale: preset.bodySizeScale,
                          lineHeightScale: preset.lineHeightScale,
                          letterSpacingPx: preset.letterSpacingPx,
                          headingUppercase: preset.headingUppercase,
                        })
                      }
                      aria-pressed={isActivePreset}
                      className={`p-2 rounded-md border text-left transition-colors cursor-pointer space-y-0.5 ${
                        isActivePreset
                          ? 'bg-amber-500/15 border-amber-500/60 text-slate-100'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-100 truncate">{preset.label}</span>
                        <span className="font-mono tabular-nums text-[10px] text-amber-400 shrink-0">
                          {preset.letterSpacingPx > 0
                            ? `+${preset.letterSpacingPx.toFixed(1)}px`
                            : `${preset.letterSpacingPx.toFixed(1)}px`}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 leading-snug">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/90 border border-slate-800 rounded-lg p-3.5">
              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Tamanho do Título</span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {Math.round(typography.headingSizeScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.02}
                  value={typography.headingSizeScale}
                  onChange={(e) =>
                    onChangeTypography({ ...typography, headingSizeScale: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Tamanho do Corpo</span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {Math.round(typography.bodySizeScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.5}
                  step={0.02}
                  value={typography.bodySizeScale}
                  onChange={(e) =>
                    onChangeTypography({ ...typography, bodySizeScale: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Entrelinha (Line Height)</span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {typography.lineHeightScale.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={1.6}
                  step={0.02}
                  value={typography.lineHeightScale}
                  onChange={(e) =>
                    onChangeTypography({ ...typography, lineHeightScale: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Kerning Óptico (Título)</span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {typography.letterSpacingPx > 0
                      ? `+${typography.letterSpacingPx.toFixed(1)}px`
                      : `${typography.letterSpacingPx.toFixed(1)}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-2}
                  max={4}
                  step={0.1}
                  value={typography.letterSpacingPx}
                  onChange={(e) =>
                    onChangeTypography({ ...typography, letterSpacingPx: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          </div>

          {/* 3C. Color & Tonality Fine-Tuning */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Cores do Texto &amp; Controle de Tonalidade</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                Contraste:{' '}
                <span
                  className={
                    contrastInfo.tone === 'good'
                      ? 'text-emerald-400 font-semibold'
                      : contrastInfo.tone === 'warn'
                      ? 'text-amber-400 font-semibold'
                      : 'text-rose-400 font-semibold'
                  }
                >
                  {contrastRatio.toFixed(1)}:1 · {contrastInfo.label}
                </span>
              </div>
            </div>

            {/* Individual Text Color Pickers */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={typography.useCustomTextColors}
                    onChange={(e) =>
                      onChangeTypography({
                        ...typography,
                        useCustomTextColors: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded accent-amber-400"
                  />
                  <span>Sobrescrever cores individuais do texto</span>
                </label>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="color"
                      value={typography.headingColor}
                      onChange={(e) =>
                        onChangeTypography({
                          ...typography,
                          useCustomTextColors: true,
                          headingColor: e.target.value,
                        })
                      }
                      className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                    <span>Título</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="color"
                      value={typography.bodyColor}
                      onChange={(e) =>
                        onChangeTypography({
                          ...typography,
                          useCustomTextColors: true,
                          bodyColor: e.target.value,
                        })
                      }
                      className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                    <span>Corpo</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="color"
                      value={typography.accentColor}
                      onChange={(e) =>
                        onChangeTypography({
                          ...typography,
                          useCustomTextColors: true,
                          accentColor: e.target.value,
                        })
                      }
                      className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                    <span>Destaque</span>
                  </label>
                </div>
              </div>

              {/* Tonality Sliders (Hue, Saturation, Lightness, Warmth, Scrim, Shadow) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Tonalidade / Matiz (Hue)</span>
                    <span className="font-mono text-amber-400 tabular-nums">
                      {typography.tonality.hueShift > 0
                        ? `+${typography.tonality.hueShift}°`
                        : `${typography.tonality.hueShift}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={typography.tonality.hueShift}
                    onChange={(e) => updateTonality({ hueShift: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Saturação</span>
                    <span className="font-mono text-amber-400 tabular-nums">
                      {typography.tonality.saturation > 0
                        ? `+${typography.tonality.saturation}%`
                        : `${typography.tonality.saturation}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={2}
                    value={typography.tonality.saturation}
                    onChange={(e) => updateTonality({ saturation: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Luminosidade / Brilho</span>
                    <span className="font-mono text-amber-400 tabular-nums">
                      {typography.tonality.lightness > 0
                        ? `+${typography.tonality.lightness}%`
                        : `${typography.tonality.lightness}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={typography.tonality.lightness}
                    onChange={(e) => updateTonality({ lightness: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Temperatura (Frio ↔ Quente)</span>
                    <span className="font-mono text-amber-400 tabular-nums">
                      {typography.tonality.warmth > 0
                        ? `+${typography.tonality.warmth}`
                        : `${typography.tonality.warmth}`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={30}
                    step={2}
                    value={typography.tonality.warmth}
                    onChange={(e) => updateTonality({ warmth: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Sombra de Leitura no Texto</span>
                    <span className="font-mono text-amber-400 tabular-nums">
                      {typography.textShadowStrength}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={typography.textShadowStrength}
                    onChange={(e) =>
                      onChangeTypography({
                        ...typography,
                        textShadowStrength: Number(e.target.value),
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Contraste sobre Foto (Scrim)</span>
                    <span className="font-mono text-amber-400 tabular-nums">
                      {Math.round(typography.tonality.scrimOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.95}
                    step={0.05}
                    value={typography.tonality.scrimOpacity}
                    onChange={(e) => updateTonality({ scrimOpacity: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>

        {/* RIGHT COLUMN: Sticky Live Slide Preview for Real-Time Typography & Tonality Feedback */}
        <aside
          aria-label="Pré-visualização ao vivo da tipografia"
          className="lg:col-span-5 lg:sticky lg:top-20 bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="text-xs font-semibold text-slate-100">
                Pré-visualização em Tempo Real
              </div>
              <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                {formatSpec.name} · {formatSpec.ratioLabel}
              </div>
            </div>

            <div className="flex flex-wrap gap-1" role="group" aria-label="Selecionar slide para pré-visualizar">
              {slides.map((s) => (
                <button
                  key={`preview-tab-${s.id}`}
                  type="button"
                  onClick={() => setSelectedSlideId(s.id)}
                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                    selectedSlide?.id === s.id
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  S{String(s.slideNumber).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {selectedSlide && (
            <div className="max-w-[380px] mx-auto w-full">
              <CanvasSlideRenderer
                slide={selectedSlide}
                totalSlides={slides.length}
                briefing={briefing}
                typography={typography}
                designPlan={designPlan}
                onChangeTypography={onChangeTypography}
              />
            </div>
          )}

          {/* Active Typography & Tonality Summary Strip */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="text-slate-400">
                <span className="text-slate-200 font-medium">{typography.headingFont}</span>
                <span aria-hidden="true"> · </span>
                <span>{typography.bodyFont}</span>
              </div>
              <div className="font-mono tabular-nums">
                <span
                  className={
                    contrastInfo.tone === 'good'
                      ? 'text-emerald-400 font-semibold'
                      : contrastInfo.tone === 'warn'
                      ? 'text-amber-400 font-semibold'
                      : 'text-rose-400 font-semibold'
                  }
                >
                  {contrastRatio.toFixed(1)}:1 · {contrastInfo.label}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
              <span>
                Matiz {typography.tonality.hueShift > 0 ? `+${typography.tonality.hueShift}°` : `${typography.tonality.hueShift}°`}
                {' · '}
                Sat {typography.tonality.saturation > 0 ? `+${typography.tonality.saturation}%` : `${typography.tonality.saturation}%`}
                {' · '}
                Temp {typography.tonality.warmth > 0 ? `+${typography.tonality.warmth}` : `${typography.tonality.warmth}`}
              </span>

              {selectedSlide && onDownloadSlide && (
                <button
                  type="button"
                  onClick={() => onDownloadSlide(selectedSlide.slideNumber, selectedSlide.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-sans font-medium bg-slate-900 text-amber-300 border border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Baixar Slide {selectedSlide.slideNumber}</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
