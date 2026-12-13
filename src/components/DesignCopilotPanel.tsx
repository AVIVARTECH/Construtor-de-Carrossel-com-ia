import React, { useState, useMemo, useEffect } from 'react';
import {
  Palette,
  Sparkles,
  Volume2,
  ArrowRight,
  RotateCcw,
  Layers,
  Image as ImageIcon,
  Wand2,
  Check,
  AlertCircle,
  Compass,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  type CarouselBriefing,
  type SlideItem,
} from '../utils/carouselLogic';
import { getContrastRatio, getContrastLabel } from '../utils/typographyLogic';
import {
  DESIGN_BACKDROPS_CATALOG,
  DESIGN_LAYOUT_LABELS,
  DESIGN_SHAPE_LABELS,
  DESIGN_SPECIALTY_OPTIONS,
  LUXURY_AESTHETIC_CATALOG,
  PREMIUM_TEXTURE_CATALOG,
  THEME_CATEGORY_LABELS,
  THEME_FILTER_OPTIONS,
  VALID_LAYOUT_ARCHETYPES,
  VALID_LUXURY_AESTHETICS,
  VALID_SHAPE_MOTIFS,
  VALID_TEXTURE_FINISHES,
  adaptColorsForBackdrop,
  applyProtectedPaletteToDesignPlan,
  getDesignBackdropSpec,
  type DesignBackdropId,
  type DesignBackgroundMode,
  type DesignCopilotPlan,
  type DesignLayoutArchetype,
  type DesignShapeMotif,
  type DesignSpecialtyFocus,
  type LuxuryAestheticCategoryId,
  type PremiumTextureFinishId,
  type SlideDesignOverride,
  type ThemeCategoryId,
} from '../utils/designCopilotLogic';
import { getDesignBackdropImageUrl } from '../utils/designBackdropAssets';

interface DesignCopilotPanelProps {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  creativeDirection: string;
  specialtyFocus: DesignSpecialtyFocus;
  designPlan: DesignCopilotPlan | null;
  isApplied: boolean;
  isGenerating: boolean;
  error: string | null;
  onChangeCreativeDirection: (value: string) => void;
  onChangeSpecialtyFocus: (value: DesignSpecialtyFocus) => void;
  onGenerateDesign: () => void;
  onUpdateDesignPlan: (nextPlan: DesignCopilotPlan) => void;
  onUpdateSlideDesign: (slideNumber: number, patch: Partial<SlideDesignOverride>) => void;
  onApplyDesignPlan: (plan: DesignCopilotPlan, scrollToResult?: boolean) => void;
  onResetDesignPlan: () => void;
  onSpeakText: (text: string) => void;
}

export const DesignCopilotPanel: React.FC<DesignCopilotPanelProps> = ({
  briefing,
  slides,
  creativeDirection,
  specialtyFocus,
  designPlan,
  isApplied,
  isGenerating,
  error,
  onChangeCreativeDirection,
  onChangeSpecialtyFocus,
  onGenerateDesign,
  onUpdateDesignPlan,
  onUpdateSlideDesign,
  onApplyDesignPlan,
  onResetDesignPlan,
  onSpeakText,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [themeFilter, setThemeFilter] = useState<'sugeridos' | 'todos' | ThemeCategoryId>('sugeridos');

  // Whenever Gemini generates a fresh plan for a new theme, focus on the AI-curated theme options first
  useEffect(() => {
    if (designPlan) {
      setThemeFilter('sugeridos');
    }
  }, [designPlan?.detectedThemeCategory, designPlan?.artDirectionName]);

  const recommendedOptionMap = useMemo(() => {
    const map = new Map<DesignBackdropId, { optionTitle: string; moodTag: string; reason: string }>();
    if (designPlan?.recommendedOptions) {
      for (const opt of designPlan.recommendedOptions) {
        map.set(opt.backdropId, {
          optionTitle: opt.optionTitle,
          moodTag: opt.moodTag,
          reason: opt.reason,
        });
      }
    }
    return map;
  }, [designPlan?.recommendedOptions]);

  const filteredBackdrops = useMemo(() => {
    if (themeFilter === 'todos') return DESIGN_BACKDROPS_CATALOG;
    if (themeFilter === 'sugeridos' && designPlan) {
      const recIds = designPlan.recommendedOptions.map((o) => o.backdropId);
      const primaryMatches = recIds
        .map((id) => getDesignBackdropSpec(id))
        .filter((spec): spec is NonNullable<typeof spec> => Boolean(spec));

      // Also include any remaining backdrops from the detected theme universe so the user gets rich choices
      const extraFromSameUniverse = DESIGN_BACKDROPS_CATALOG.filter(
        (b) => b.themeCategory === designPlan.detectedThemeCategory && !recIds.includes(b.id)
      );
      return [...primaryMatches, ...extraFromSameUniverse];
    }
    return DESIGN_BACKDROPS_CATALOG.filter((b) => b.themeCategory === themeFilter);
  }, [themeFilter, designPlan]);

  const activeBackdropSpec = designPlan
    ? getDesignBackdropSpec(designPlan.recommendedBackdropId)
    : null;

  const contrastRatio = designPlan
    ? getContrastRatio(designPlan.colors.headingColor, designPlan.colors.scrimColor)
    : null;
  const contrastMeta = contrastRatio ? getContrastLabel(contrastRatio) : null;

  const handleSelectBackdropMode = (mode: DesignBackgroundMode, backdropId?: DesignBackdropId) => {
    if (!designPlan) return;
    const nextBackdropId =
      backdropId !== undefined ? backdropId : designPlan.recommendedBackdropId;

    const nextColors =
      backdropId !== undefined
        ? adaptColorsForBackdrop(designPlan.colors, backdropId)
        : designPlan.colors;

    const nextSpec = getDesignBackdropSpec(nextBackdropId);
    const nextTypography = nextSpec
      ? {
          ...designPlan.typography,
          textShadowStrength: nextSpec.surfaceTone === 'light' ? 0 : 18,
        }
      : designPlan.typography;

    const nextPlan: DesignCopilotPlan = {
      ...designPlan,
      backgroundMode: mode,
      recommendedBackdropId: nextBackdropId,
      colors: nextColors,
      typography: nextTypography,
    };
    onUpdateDesignPlan(nextPlan);
  };

  const handleColorChange = (
    key: 'bgColor' | 'headingColor' | 'highlightColor' | 'bodyColor' | 'shapeColor',
    value: string
  ) => {
    if (!designPlan) return;
    const nextPlan: DesignCopilotPlan = {
      ...designPlan,
      colors: {
        ...designPlan.colors,
        [key]: value,
        ...(key === 'bgColor' ? { scrimColor: value } : {}),
        ...(key === 'highlightColor' ? { kickerColor: value } : {}),
      },
    };
    onUpdateDesignPlan(nextPlan);
  };

  const handleSelectLuxuryAesthetic = (categoryId: LuxuryAestheticCategoryId) => {
    if (!designPlan) return;
    const spec = LUXURY_AESTHETIC_CATALOG[categoryId];
    const texSpec = PREMIUM_TEXTURE_CATALOG[spec.defaultTexture];
    onUpdateDesignPlan({
      ...designPlan,
      luxuryAestheticCategory: categoryId,
      luxuryAestheticLabel: spec.label,
      premiumTextureFinish: spec.defaultTexture,
      premiumTextureLabel: texSpec.label,
    });
  };

  const handleSelectTextureFinish = (finishId: PremiumTextureFinishId) => {
    if (!designPlan) return;
    const texSpec = PREMIUM_TEXTURE_CATALOG[finishId];
    onUpdateDesignPlan({
      ...designPlan,
      premiumTextureFinish: finishId,
      premiumTextureLabel: texSpec.label,
    });
  };

  const handleApplyProtectedPalette = (paletteId: string) => {
    if (!designPlan) return;
    const found = COLOR_PALETTES.find((p) => p.id === paletteId);
    if (!found) return;
    onUpdateDesignPlan(applyProtectedPaletteToDesignPlan(designPlan, found));
  };

  return (
    <section
      id="copiloto-design"
      aria-labelledby="copiloto-design-heading"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">
              Copiloto de Design Inteligente (Gemini IA)
            </span>
            <span aria-hidden="true">·</span>
            <span>Apps, Eventos, Livros, Campanhas, Aniversários, Casamentos &amp; Papiros</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{slides.length} slides analisados</span>
          </div>
          <h2 id="copiloto-design-heading" className="text-xl font-bold text-slate-100">
            Copiloto de Design — Arte Inteligente Condizente com o Tema
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            A IA do Gemini lê o tema do seu carrossel, captura a sua ideia e escolhe
            automaticamente fundos, paleta de cores, tipografia e enquadramento coerentes —
            entregando múltiplas opções visuais prontas para aplicar em 1 clique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto min-w-0">
          {designPlan && (
            <button
              type="button"
              onClick={() => onSpeakText(designPlan.voiceScript)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 text-slate-200 border border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer max-w-full"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Ouvir Direção</span>
            </button>
          )}

          {designPlan && isApplied && (
            <button
              type="button"
              onClick={onResetDesignPlan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 text-slate-300 border border-slate-700 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer max-w-full"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Visual Padrão</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGenerateDesign}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer max-w-full"
          >
            <Palette className={`w-4 h-4 shrink-0 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>
              {isGenerating
                ? 'Analisando Tema com Gemini...'
                : `Copiloto de Design (${slides.length} Slides)`}
            </span>
          </button>
        </div>
      </div>

      {/* Specialty Selector + Optional Creative Direction Brief + Theme Detection Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300 block">
              Especialidade de Design Priorizada
            </span>
            <div
              role="group"
              aria-label="Especialidade do Copiloto de Design"
              className="flex flex-wrap gap-1.5"
            >
              {DESIGN_SPECIALTY_OPTIONS.map((opt) => {
                const active = specialtyFocus === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSpecialtyFocus(opt.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="design-copilot-brief"
                className="text-xs font-medium text-slate-300"
              >
                Detalhe extra de clima, ocasião ou referência visual (opcional)
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {creativeDirection.length}/1200
              </span>
            </div>
            <textarea
              id="design-copilot-brief"
              rows={2}
              maxLength={1200}
              value={creativeDirection}
              onChange={(e) => onChangeCreativeDirection(e.target.value)}
              placeholder="Ex.: Divulgação do meu aplicativo de finanças com visual futurista, OU festa de aniversário de 30 anos elegante, OU convite de casamento floral, OU livro em estilo clássico..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Intelligent Theme Capture & Art Direction Summary */}
        <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                {designPlan
                  ? `Tema Capturado: ${designPlan.detectedThemeLabel}`
                  : 'Leitura Inteligente do Tema'}
              </span>
            </span>
            {designPlan && (
              <span className="text-[11px] text-amber-400 font-medium shrink-0">
                {THEME_CATEGORY_LABELS[designPlan.detectedThemeCategory]}
              </span>
            )}
          </div>

          {designPlan ? (
            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/35 font-semibold">
                  Estética: {designPlan.luxuryAestheticLabel || 'Minimalismo Sofisticado'}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-700 font-medium">
                  Acabamento: {designPlan.premiumTextureLabel || 'Papel Algodão 300g'}
                </span>
              </div>
              <p className="text-slate-200 leading-relaxed">{designPlan.themeInsight}</p>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                <strong className="text-slate-300 font-medium">{designPlan.artDirectionName}:</strong>{' '}
                {designPlan.creativeConcept}
              </p>
              <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-400">
                    Fontes:{' '}
                    <strong className="text-slate-200 font-medium">
                      {designPlan.typography.headingFont}
                    </strong>{' '}
                    + {designPlan.typography.bodyFont}
                  </span>
                  {contrastRatio && contrastMeta && (
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        contrastMeta.tone === 'good'
                          ? 'text-emerald-400'
                          : contrastMeta.tone === 'warn'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {contrastRatio.toFixed(1)}:1 · {contrastMeta.label}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                  {designPlan.typography.hierarchyLabel || 'Hierarquia Assimétrica Editorial'} · Escala{' '}
                  {Math.round(designPlan.typography.headingSizeScale * 100)}%/
                  {Math.round(designPlan.typography.bodySizeScale * 100)}% · Kerning{' '}
                  {designPlan.typography.letterSpacingPx > 0
                    ? `+${designPlan.typography.letterSpacingPx.toFixed(1)}`
                    : designPlan.typography.letterSpacingPx.toFixed(1)}
                  px
                </div>
                {designPlan.typography.kerningNote && (
                  <p className="text-[10px] text-slate-400 leading-snug">
                    {designPlan.typography.kerningNote}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 text-xs text-slate-400 leading-relaxed">
              <p>
                Defina o <strong className="text-slate-200">Tema do Carrossel</strong> acima e
                clique em <strong className="text-slate-200">Copiloto de Design</strong>.
              </p>
              <p className="text-slate-300">
                O Gemini identifica automaticamente se é divulgação de aplicativo, evento, livro,
                campanha publicitária, aniversário, casamento ou papiro — gerando 4 opções visuais
                coerentes para você escolher.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="bg-rose-950/50 border border-rose-500/40 rounded-lg px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Design Plan Interactive Studio */}
      {designPlan && (
        <div className="space-y-5 pt-1">
          {/* Palette Swatches + Apply Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/90 border border-slate-800 rounded-lg px-4 py-3">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-xs font-medium text-slate-300">Paleta da Arte:</span>
              {(
                [
                  { key: 'bgColor', label: 'Fundo' },
                  { key: 'headingColor', label: 'Título' },
                  { key: 'highlightColor', label: 'Destaque' },
                  { key: 'bodyColor', label: 'Apoio' },
                  { key: 'shapeColor', label: 'Formas' },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer"
                >
                  <input
                    type="color"
                    value={designPlan.colors[item.key]}
                    onChange={(e) => handleColorChange(item.key, e.target.value)}
                    aria-label={`Cor de ${item.label} da direção de arte`}
                    className="w-5 h-5 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onApplyDesignPlan(designPlan, true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isApplied ? 'Ver Arte Aplicada nos Slides' : 'Aplicar Direção de Arte'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Luxury Aesthetic Classification + Premium Texture Finishes + 8 Shielded Exclusive Palettes */}
          <div
            data-testid="luxury-art-direction-controls"
            className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 bg-slate-950/90 border border-slate-800 rounded-xl p-4"
          >
            {/* 1. Categoria Estética de Luxo */}
            <div className="lg:col-span-6 space-y-2">
              <div className="text-[11px] font-semibold text-slate-200">
                Categoria Estética de Luxo
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categoria estética de luxo">
                {VALID_LUXURY_AESTHETICS.map((catId) => {
                  const spec = LUXURY_AESTHETIC_CATALOG[catId];
                  const active = designPlan.luxuryAestheticCategory === catId;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => handleSelectLuxuryAesthetic(catId)}
                      aria-pressed={active}
                      title={spec.description}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-slate-100'
                      }`}
                    >
                      {spec.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                {
                  LUXURY_AESTHETIC_CATALOG[
                    designPlan.luxuryAestheticCategory || 'minimalismo_sofisticado'
                  ].description
                }
              </p>
            </div>

            {/* 2. Texturas Ricas & Acabamentos Premium */}
            <div className="lg:col-span-6 space-y-2">
              <div className="text-[11px] font-semibold text-slate-200">
                Textura &amp; Acabamento Premium no Canvas
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Textura e acabamento premium">
                {VALID_TEXTURE_FINISHES.map((texId) => {
                  const tex = PREMIUM_TEXTURE_CATALOG[texId];
                  const active = designPlan.premiumTextureFinish === texId;
                  return (
                    <button
                      key={texId}
                      type="button"
                      onClick={() => handleSelectTextureFinish(texId)}
                      aria-pressed={active}
                      title={tex.hint}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-semibold'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-slate-100'
                      }`}
                    >
                      {tex.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                {
                  PREMIUM_TEXTURE_CATALOG[
                    designPlan.premiumTextureFinish || 'papel_algodao_fino'
                  ].hint
                }
              </p>
            </div>

            {/* 3. Blindagem Estrutural — 8 Paletas Exclusivas do Estúdio */}
            <div className="lg:col-span-12 pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-200">
                  Paletas Exclusivas Blindadas do Estúdio ({COLOR_PALETTES.length})
                </span>
                <span className="text-[10px] text-slate-400">
                  Aplique sua identidade protegida sobre qualquer direção de arte sem perder contraste
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {COLOR_PALETTES.map((pal) => {
                  const isActivePalette = designPlan.protectedPaletteId === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => handleApplyProtectedPalette(pal.id)}
                      aria-pressed={isActivePalette}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer min-w-0 ${
                        isActivePalette
                          ? 'bg-slate-900 border-amber-400 ring-1 ring-amber-400/40'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: pal.bg }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: pal.accent }}
                        />
                      </span>
                      <span className="text-[10px] font-medium text-slate-200 truncate">
                        {pal.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Theme-Matched Artwork Gallery (AI Top Recommendations + Full 28-Art Thematic Library) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {themeFilter === 'sugeridos'
                    ? `Opções de Arte Sugeridas pelo Gemini para "${designPlan.detectedThemeLabel}"`
                    : `Biblioteca Temática de Fundos (${filteredBackdrops.length} opções)`}
                </span>
              </div>

              <div
                role="group"
                aria-label="Modo de fundo do Copiloto de Design"
                className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-md p-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleSelectBackdropMode('curated_photo')}
                  aria-pressed={designPlan.backgroundMode === 'curated_photo'}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    designPlan.backgroundMode === 'curated_photo'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Fundo Temático
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectBackdropMode('generative_art')}
                  aria-pressed={designPlan.backgroundMode === 'generative_art'}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    designPlan.backgroundMode === 'generative_art'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Arte Gráfica
                </button>
                {briefing.globalBackgroundImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleSelectBackdropMode('keep_user_photo')}
                    aria-pressed={designPlan.backgroundMode === 'keep_user_photo'}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      designPlan.backgroundMode === 'keep_user_photo'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Minha Foto Local
                  </button>
                )}
              </div>
            </div>

            {/* Theme Universe Filter Bar */}
            <div
              role="group"
              aria-label="Filtrar fundos por tema do carrossel"
              className="flex flex-wrap items-center gap-1.5"
            >
              {THEME_FILTER_OPTIONS.map((opt) => {
                const active = themeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeFilter(opt.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                      active
                        ? 'bg-slate-800 text-amber-300 border-amber-500/50'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Artwork Cards Grid */}
            <div
              className={`grid gap-3 ${
                themeFilter === 'sugeridos'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
              }`}
            >
              {filteredBackdrops.map((backdrop) => {
                const imgUrl = getDesignBackdropImageUrl(backdrop.id);
                const aiMeta = recommendedOptionMap.get(backdrop.id);
                const isSelected =
                  designPlan.backgroundMode !== 'keep_user_photo' &&
                  designPlan.recommendedBackdropId === backdrop.id;

                return (
                  <button
                    key={backdrop.id}
                    type="button"
                    onClick={() => handleSelectBackdropMode('curated_photo', backdrop.id)}
                    className={`group rounded-lg border text-left overflow-hidden transition-all cursor-pointer bg-slate-950 flex flex-col ${
                      isSelected
                        ? 'border-amber-400 ring-1 ring-amber-400/50'
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden ${
                        themeFilter === 'sugeridos' ? 'h-28' : 'h-24'
                      }`}
                      style={{ background: backdrop.previewGradient }}
                    >
                      {imgUrl && !failedImages[backdrop.id] ? (
                        <img
                          src={imgUrl}
                          alt={`Fundo temático ${aiMeta?.optionTitle || backdrop.name}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [backdrop.id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        /* Artisanal procedural preview texture */
                        <div
                          aria-hidden="true"
                          className="w-full h-full relative"
                          style={{
                            backgroundImage:
                              backdrop.renderType === 'procedural_papyrus'
                                ? 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 4px, transparent 4px, transparent 10px), repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 5px, transparent 5px, transparent 13px)'
                                : 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.18), transparent 45%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.12), transparent 50%)',
                          }}
                        >
                          <div
                            className="absolute inset-2 border rounded-sm"
                            style={{ borderColor: `${backdrop.defaultPalette.shapeColor}88` }}
                          />
                        </div>
                      )}
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-semibold text-slate-100 truncate">
                          {aiMeta?.optionTitle || backdrop.name}
                        </div>
                        <div className="text-[10px] text-amber-400/90 font-mono truncate">
                          {aiMeta?.moodTag || `${backdrop.categoryLabel} · ${backdrop.orientationLabel}`}
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-2 leading-snug">
                        {aiMeta?.reason || backdrop.mood}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-Slide Framing, Shapes, Individual Backdrop & Multi-Color Highlight Controls */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Composição, Fundo e Destaque por Slide</span>
              </div>
              <span className="text-[11px] text-slate-400">{designPlan.framingStrategy}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {designPlan.slideOverrides.map((override) => {
                const matchingSlide = slides.find((s) => s.slideNumber === override.slideNumber);
                return (
                  <article
                    key={`design-override-${override.slideNumber}`}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2 text-xs">
                        <span className="font-mono font-semibold tabular-nums text-amber-400">
                          Slide {String(override.slideNumber).padStart(2, '0')}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate max-w-[175px]">
                          {matchingSlide?.headline || 'Slide do Carrossel'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`design-layout-${override.slideNumber}`}
                            className="text-[10px] text-slate-400 block mb-0.5"
                          >
                            Enquadramento
                          </label>
                          <select
                            id={`design-layout-${override.slideNumber}`}
                            value={override.layoutArchetype}
                            onChange={(e) =>
                              onUpdateSlideDesign(override.slideNumber, {
                                layoutArchetype: e.target.value as DesignLayoutArchetype,
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-amber-500"
                          >
                            {VALID_LAYOUT_ARCHETYPES.map((arch) => (
                              <option key={arch} value={arch}>
                                {DESIGN_LAYOUT_LABELS[arch]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`design-shape-${override.slideNumber}`}
                            className="text-[10px] text-slate-400 block mb-0.5"
                          >
                            Forma Gráfica
                          </label>
                          <select
                            id={`design-shape-${override.slideNumber}`}
                            value={override.shapeMotif}
                            onChange={(e) =>
                              onUpdateSlideDesign(override.slideNumber, {
                                shapeMotif: e.target.value as DesignShapeMotif,
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-amber-500"
                          >
                            {VALID_SHAPE_MOTIFS.map((motif) => (
                              <option key={motif} value={motif}>
                                {DESIGN_SHAPE_LABELS[motif]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`design-align-${override.slideNumber}`}
                            className="text-[10px] text-slate-400 block mb-0.5"
                          >
                            Alinhamento
                          </label>
                          <select
                            id={`design-align-${override.slideNumber}`}
                            value={override.textAlign}
                            onChange={(e) =>
                              onUpdateSlideDesign(override.slideNumber, {
                                textAlign: e.target.value as 'left' | 'center' | 'right',
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-amber-500"
                          >
                            <option value="left">Esquerda</option>
                            <option value="center">Centralizado</option>
                            <option value="right">Direita</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`design-anchor-${override.slideNumber}`}
                            className="text-[10px] text-slate-400 block mb-0.5"
                          >
                            Posição Vertical
                          </label>
                          <select
                            id={`design-anchor-${override.slideNumber}`}
                            value={override.verticalAnchor}
                            onChange={(e) =>
                              onUpdateSlideDesign(override.slideNumber, {
                                verticalAnchor: e.target.value as 'top' | 'center' | 'bottom',
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-amber-500"
                          >
                            <option value="top">Superior</option>
                            <option value="center">Centro</option>
                            <option value="bottom">Base (Editorial)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`design-backdrop-${override.slideNumber}`}
                          className="text-[10px] text-slate-400 block mb-0.5"
                        >
                          Fundo Exclusivo deste Slide
                        </label>
                        <select
                          id={`design-backdrop-${override.slideNumber}`}
                          value={override.backdropIdOverride || ''}
                          onChange={(e) =>
                            onUpdateSlideDesign(override.slideNumber, {
                              backdropIdOverride: (e.target.value || null) as DesignBackdropId | null,
                            })
                          }
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-amber-500"
                        >
                          <option value="">
                            Padrão da direção ({activeBackdropSpec?.name || 'Fundo Temático'})
                          </option>
                          {DESIGN_BACKDROPS_CATALOG.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} ({THEME_CATEGORY_LABELS[b.themeCategory]})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`design-highlight-${override.slideNumber}`}
                          className="text-[10px] text-slate-400 flex items-center justify-between mb-0.5"
                        >
                          <span>Destaque em 2ª Cor no Título</span>
                          <Wand2 className="w-3 h-3 text-amber-400" />
                        </label>
                        <input
                          id={`design-highlight-${override.slideNumber}`}
                          type="text"
                          value={override.highlightPhrase}
                          onChange={(e) =>
                            onUpdateSlideDesign(override.slideNumber, {
                              highlightPhrase: e.target.value,
                            })
                          }
                          placeholder="Palavra ou trecho do título..."
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-[11px] text-amber-200 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 border-t border-slate-800/70 pt-2 leading-snug">
                      {override.designRationale}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
