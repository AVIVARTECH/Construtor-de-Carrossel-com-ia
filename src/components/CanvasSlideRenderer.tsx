import React, { useEffect, useRef, useState } from 'react';
import {
  SlidersHorizontal,
  ChevronDown,
  Type,
  Contrast,
  Check,
  X,
  RotateCcw,
  QrCode,
  Sparkles,
} from 'lucide-react';
import {
  getActiveColors,
  getImageFormatSpec,
  getVisualStyleSpec,
  type CarouselBriefing,
  type SlideItem,
} from '../utils/carouselLogic';
import {
  BODY_EMPHASIS_STYLES,
  CURATED_HEADLINE_FONT_PRESETS,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  adjustColorTonality,
  applyCuratedHeadlineFontPreset,
  buildGoogleFontsUrl,
  evaluateHeadingContrastAtOpacity,
  getContrastLabel,
  getContrastRatio,
  getNextCuratedHeadlineFontPreset,
  type TypographySettings,
} from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import { renderSlideToCanvas } from '../utils/slideCanvasEngine';
import { getSocialSafeZoneGuide } from '../utils/editorialWorkflowLogic';
import { getTextPlacementZoneSpec } from '../utils/textPlacementLogic';
import {
  QR_POSITION_OPTIONS,
  QR_SIZE_PRESETS,
  QR_STYLE_PRESETS,
  createDefaultSlideQrConfig,
  normalizeQrPayload,
  type SlideQrCodeConfig,
} from '../utils/qrCodeLogic';

interface CanvasSlideRendererProps {
  slide: SlideItem;
  totalSlides: number;
  briefing: CarouselBriefing;
  typography?: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  onRenderedDataUrl?: (slideId: string, dataUrl: string) => void;
  /** Optional preview scale (<1 for ultra-fast filmstrip thumbnails; 1 for full studio stage/export) */
  previewScale?: number;
  /** Debounce live slider/typing redraws (ms) after first immediate render */
  debounceMs?: number;
  /** Pure visual CSS guide showing social app UI safe zones (never exported in image) */
  showSafeZoneOverlay?: boolean;
  /** Show interactive expand toggle inside .canvas-slide-container to inspect background & typography metadata */
  showMetadataToggle?: boolean;
  /** Optional click handler for tapping the canvas area directly (avoids nesting buttons around metadata toggle) */
  onCanvasClick?: () => void;
  canvasClickLabel?: string;
  /** Optional persistence handler for updating the final CTA slide QR code configuration */
  onUpdateSlideQrCode?: (slideId: string, next: SlideQrCodeConfig | undefined) => void;
  /** Optional handler to instantly apply curated headline font presets directly from .canvas-slide-container */
  onChangeTypography?: (next: TypographySettings) => void;
  className?: string;
}

export const CanvasSlideRenderer: React.FC<CanvasSlideRendererProps> = ({
  slide,
  totalSlides,
  briefing,
  typography = DEFAULT_TYPOGRAPHY_SETTINGS,
  designPlan = null,
  onRenderedDataUrl,
  previewScale = 1,
  debounceMs = 80,
  showSafeZoneOverlay = false,
  showMetadataToggle,
  onCanvasClick,
  canvasClickLabel,
  onUpdateSlideQrCode,
  onChangeTypography,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasRenderedOnceRef = useRef(false);
  const [isMetadataExpanded, setIsMetadataExpanded] = useState(false);
  const [isTypographyDrawerOpen, setIsTypographyDrawerOpen] = useState(true);
  const [isWcagOpen, setIsWcagOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [isFontPresetsOpen, setIsFontPresetsOpen] = useState(false);
  const [testHeadingColor, setTestHeadingColor] = useState<string | null>(null);
  const [testBgOpacity, setTestBgOpacity] = useState<number | null>(null);
  const [localQrOverride, setLocalQrOverride] = useState<SlideQrCodeConfig | undefined>(undefined);

  // Reset slide-scoped overlay and tester states whenever the rendered slide changes (e.g., Stage navigation)
  useEffect(() => {
    setTestHeadingColor(null);
    setTestBgOpacity(null);
    setLocalQrOverride(undefined);
    setIsQrOpen(false);
    setIsWcagOpen(false);
    setIsMetadataExpanded(false);
    setIsFontPresetsOpen(false);
  }, [slide.id]);

  const isFinalCtaSlide = totalSlides >= 2 && slide.slideNumber === totalSlides;
  const activeQrConfig = onUpdateSlideQrCode ? slide.ctaQrCode : localQrOverride ?? slide.ctaQrCode;
  const effectiveSlide: SlideItem =
    activeQrConfig !== slide.ctaQrCode ? { ...slide, ctaQrCode: activeQrConfig } : slide;

  const commitQrConfig = (next: SlideQrCodeConfig | undefined) => {
    if (onUpdateSlideQrCode) {
      onUpdateSlideQrCode(slide.id, next);
    } else {
      setLocalQrOverride(next);
    }
  };

  const ensureQrDraft = (): SlideQrCodeConfig =>
    activeQrConfig || createDefaultSlideQrConfig(briefing.profileHandle, briefing.platform);

  // Ensure curated preset Google Fonts are loaded whenever the quick font tray opens
  useEffect(() => {
    if (!isFontPresetsOpen || typeof document === 'undefined') return;
    const linkId = 'maestro-curated-headline-presets-css';
    if (document.getElementById(linkId)) return;
    const url = buildGoogleFontsUrl(CURATED_HEADLINE_FONT_PRESETS.map((p) => p.headingFont));
    if (!url) return;
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  }, [isFontPresetsOpen]);

  const nextCuratedHeadlinePreset = getNextCuratedHeadlineFontPreset(typography.headingFont);
  const activeHeadingShortName = typography.headingFont.split(' ')[0] || typography.headingFont;

  // Show the interactive metadata toggle by default on full/grid slide cards (previewScale >= 0.5)
  const shouldShowMetadataToggle =
    typeof showMetadataToggle === 'boolean' ? showMetadataToggle : previewScale >= 0.5;

  useEffect(() => {
    let isCancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const runRender = async () => {
      try {
        await renderSlideToCanvas(canvas, {
          slide: effectiveSlide,
          totalSlides,
          briefing,
          typography,
          designPlan,
          resolutionScale: previewScale,
        });
        hasRenderedOnceRef.current = true;
        if (!isCancelled && onRenderedDataUrl && previewScale >= 1) {
          onRenderedDataUrl(slide.id, canvas.toDataURL('image/png'));
        }
      } catch {
        // Ignore transient canvas errors on rapid unmount
      }
    };

    const delay = hasRenderedOnceRef.current ? debounceMs : 0;
    if (delay > 0) {
      const timer = window.setTimeout(() => {
        if (!isCancelled) {
          runRender();
        }
      }, delay);
      return () => {
        isCancelled = true;
        window.clearTimeout(timer);
      };
    }

    runRender();

    return () => {
      isCancelled = true;
    };
  }, [
    effectiveSlide,
    slide.id,
    totalSlides,
    briefing.imageFormat,
    briefing.visualStyle,
    briefing.overlayTextOnImage,
    briefing.paletteId,
    briefing.customColors.bg,
    briefing.customColors.text,
    briefing.customColors.accent,
    briefing.profileHandle,
    briefing.globalBackgroundImageDataUrl,
    typography,
    designPlan,
    onRenderedDataUrl,
    previewScale,
    debounceMs,
  ]);

  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const styleSpec = getVisualStyleSpec(briefing.visualStyle);
  const activeColors = getActiveColors(briefing);
  const rawBg = designPlan ? designPlan.colors.bgColor : activeColors.bg;
  const rawText = typography.useCustomTextColors
    ? typography.headingColor
    : designPlan
    ? designPlan.colors.headingColor
    : activeColors.text;
  const rawBody = typography.useCustomBodyColor
    ? typography.bodyColor
    : typography.useCustomTextColors
    ? typography.bodyColor
    : designPlan
    ? designPlan.colors.bodyColor
    : activeColors.text;
  const rawAccent = typography.useCustomTextColors
    ? typography.accentColor
    : designPlan
    ? designPlan.colors.highlightColor
    : activeColors.accent;

  const resolvedBg = adjustColorTonality(rawBg, typography.tonality);
  const resolvedText = adjustColorTonality(rawText, typography.tonality);
  const resolvedBody = adjustColorTonality(rawBody, typography.tonality);
  const resolvedAccent = adjustColorTonality(rawAccent, typography.tonality);

  const contrastRatio = getContrastRatio(resolvedBg, resolvedBody);
  const contrastInfo = getContrastLabel(contrastRatio);

  const liveHeadingWcag = evaluateHeadingContrastAtOpacity({
    headingHex: resolvedText,
    backgroundHex: resolvedBg,
    opacity: typography.tonality.scrimOpacity,
  });

  const activeTestHeadingColor = testHeadingColor ?? resolvedText;
  const activeTestOpacity = testBgOpacity ?? typography.tonality.scrimOpacity;
  const headingWcag = evaluateHeadingContrastAtOpacity({
    headingHex: activeTestHeadingColor,
    backgroundHex: resolvedBg,
    opacity: activeTestOpacity,
  });
  const isUsingCustomWcagTest = testHeadingColor !== null || testBgOpacity !== null;

  const wcagPresetColors: Array<{ label: string; hex: string }> = [
    { label: 'Título Atual', hex: resolvedText },
    { label: 'Destaque', hex: resolvedAccent },
    { label: 'Branco', hex: '#FFFFFF' },
    { label: 'Ouro', hex: '#FDE68A' },
    { label: 'Ciano', hex: '#38BDF8' },
    { label: 'Obsidiana', hex: '#0F172A' },
  ].filter(
    (item, idx, arr) =>
      arr.findIndex((other) => other.hex.toUpperCase() === item.hex.toUpperCase()) === idx
  );

  const backgroundSourceLabel = slide.customImageDataUrl
    ? `Foto local${slide.customImageName ? ` · ${slide.customImageName}` : ''}`
    : briefing.globalBackgroundImageDataUrl
    ? `Foto global${
        briefing.globalBackgroundImageName ? ` · ${briefing.globalBackgroundImageName}` : ''
      }`
    : designPlan
    ? `${designPlan.luxuryAestheticLabel} · ${designPlan.premiumTextureLabel}`
    : styleSpec.name;

  const placementSpec = slide.textPlacement
    ? getTextPlacementZoneSpec(slide.textPlacement.zone)
    : null;

  const bodyEmphasisSpec =
    BODY_EMPHASIS_STYLES.find((s) => s.id === (typography.bodyEmphasisStyle || 'accent_bar')) ||
    BODY_EMPHASIS_STYLES[0];

  const alignLabel =
    typography.textAlign === 'center'
      ? 'Centro'
      : typography.textAlign === 'right'
      ? 'Direita'
      : 'Esquerda';

  const safeZone = showSafeZoneOverlay
    ? getSocialSafeZoneGuide(briefing.platform, briefing.imageFormat)
    : null;

  return (
    <div
      className="canvas-slide-container relative w-full overflow-hidden rounded-lg group/canvas"
      style={{ aspectRatio: formatSpec.aspectCss }}
    >
      <canvas
        ref={canvasRef}
        data-testid={`slide-canvas-${slide.slideNumber}`}
        onClick={onCanvasClick}
        role={onCanvasClick ? 'button' : undefined}
        tabIndex={onCanvasClick ? 0 : undefined}
        aria-label={onCanvasClick ? canvasClickLabel : undefined}
        onKeyDown={
          onCanvasClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onCanvasClick();
                }
              }
            : undefined
        }
        style={{ aspectRatio: formatSpec.aspectCss }}
        className={`w-full h-full rounded-lg border border-slate-800 bg-slate-950 shadow-sm block ${
          onCanvasClick
            ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400'
            : ''
        } ${className}`}
      />

      {safeZone && (
        <div
          aria-hidden="true"
          data-testid={`safe-zone-overlay-${slide.slideNumber}`}
          className="pointer-events-none absolute inset-0"
        >
          {/* Non-exported translucent UI hazard bands */}
          <div
            className="absolute inset-x-0 top-0 bg-rose-500/15 border-b border-dashed border-rose-400/75"
            style={{ height: `${safeZone.topPercent}%` }}
          />
          <div
            className="absolute inset-x-0 bottom-0 bg-rose-500/15 border-t border-dashed border-rose-400/75"
            style={{ height: `${safeZone.bottomPercent}%` }}
          />
          <div
            className="absolute border border-dashed border-emerald-400/80 rounded-sm"
            style={{
              top: `${safeZone.topPercent}%`,
              bottom: `${safeZone.bottomPercent}%`,
              left: `${safeZone.leftPercent}%`,
              right: `${safeZone.rightPercent}%`,
            }}
          >
            <span className="absolute top-1 left-1.5 text-[10px] font-mono font-semibold text-emerald-300 bg-slate-950/85 px-1.5 py-0.5 rounded">
              Área Segura
            </span>
          </div>
        </div>
      )}

      {/* Quick-Action One-Click Curated Headline Font Presets (bottom-left of .canvas-slide-container) */}
      {shouldShowMetadataToggle &&
        onChangeTypography &&
        !isMetadataExpanded &&
        !isWcagOpen &&
        !isQrOpen &&
        !isFontPresetsOpen && (
          <div className="absolute bottom-2 left-2 z-20 inline-flex items-center rounded-lg bg-slate-950/85 backdrop-blur-md border border-slate-700/80 shadow-lg overflow-hidden">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangeTypography(
                  applyCuratedHeadlineFontPreset(typography, nextCuratedHeadlinePreset)
                );
              }}
              data-testid={`slide-font-quick-cycle-${slide.slideNumber}`}
              title={`1 clique para aplicar fonte de título "${nextCuratedHeadlinePreset.headingFont}" (${nextCuratedHeadlinePreset.label})`}
              aria-label={`Aplicar próxima fonte curada de título em 1 clique: ${nextCuratedHeadlinePreset.headingFont}`}
              className="min-h-[30px] inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-slate-100 hover:bg-slate-900 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="max-w-[74px] truncate">{activeHeadingShortName}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMetadataExpanded(false);
                setIsWcagOpen(false);
                setIsQrOpen(false);
                setIsFontPresetsOpen(true);
              }}
              aria-expanded={false}
              aria-label={`Abrir presets curados de fontes de título no Slide ${slide.slideNumber}`}
              data-testid={`slide-font-presets-toggle-${slide.slideNumber}`}
              title="Escolher entre 6 presets curados de fontes para títulos"
              className="min-h-[30px] min-w-[24px] inline-flex items-center justify-center border-l border-slate-800 text-slate-300 hover:bg-slate-900 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <ChevronDown className="w-3 h-3 rotate-180" />
            </button>
          </div>
        )}

      {/* Curated Headline Font Presets Drawer inside .canvas-slide-container */}
      {shouldShowMetadataToggle && onChangeTypography && isFontPresetsOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid={`slide-font-presets-panel-${slide.slideNumber}`}
          role="region"
          aria-label={`Presets curados de fontes de título do Slide ${slide.slideNumber}`}
          className="absolute inset-x-0 bottom-0 z-30 max-h-[84%] overflow-y-auto bg-slate-950/95 backdrop-blur-md border-t border-slate-700/90 rounded-b-lg p-2.5 sm:p-3 text-left space-y-2 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
            <div className="min-w-0 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-slate-100 truncate">Fontes de Título (1 Clique)</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFontPresetsOpen(false);
              }}
              aria-expanded={true}
              aria-label="Fechar presets de fonte de título"
              data-testid={`slide-font-presets-collapse-${slide.slideNumber}`}
              className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {CURATED_HEADLINE_FONT_PRESETS.map((preset) => {
              const isSelected =
                typography.headingFont.toLowerCase() === preset.headingFont.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeTypography(applyCuratedHeadlineFontPreset(typography, preset));
                  }}
                  data-testid={`slide-font-preset-${slide.slideNumber}-${preset.id}`}
                  aria-pressed={isSelected}
                  className={`rounded-lg border px-2 py-1.5 text-left transition-colors cursor-pointer min-w-0 ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400/70'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs leading-tight truncate ${
                        isSelected ? 'text-amber-300' : 'text-slate-100'
                      }`}
                      style={{
                        fontFamily: `"${preset.headingFont}", sans-serif`,
                        fontWeight: preset.headingWeight,
                      }}
                    >
                      {preset.headingFont}
                    </span>
                    {isSelected && <Check className="w-3 h-3 text-amber-400 shrink-0" />}
                  </div>
                  <div className="text-[9px] text-slate-400 truncate mt-0.5">
                    {preset.label} · {preset.vibe}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Corner Toggles: Final CTA QR Code + WCAG Contrast Tester + Specs Metadata (never exported in canvas) */}
      {shouldShowMetadataToggle &&
        !isMetadataExpanded &&
        !isWcagOpen &&
        !isQrOpen &&
        !isFontPresetsOpen && (
        <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1">
          {isFinalCtaSlide && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMetadataExpanded(false);
                setIsWcagOpen(false);
                setIsFontPresetsOpen(false);
                setIsQrOpen(true);
                if (!activeQrConfig) {
                  commitQrConfig(
                    createDefaultSlideQrConfig(briefing.profileHandle, briefing.platform)
                  );
                }
              }}
              aria-expanded={false}
              aria-label={`Configurar QR Code escaneável no slide final CTA (Slide ${slide.slideNumber})`}
              data-testid={`slide-qr-toggle-${slide.slideNumber}`}
              title={
                activeQrConfig?.enabled
                  ? `QR Code ativo (${normalizeQrPayload(activeQrConfig.url)}) — clique para personalizar`
                  : 'Adicionar QR Code personalizável no slide final CTA'
              }
              className={`min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border text-[10px] font-semibold shadow-lg transition-colors cursor-pointer ${
                activeQrConfig?.enabled
                  ? 'border-emerald-400/70 text-emerald-300 hover:border-emerald-300'
                  : 'border-amber-500/50 text-amber-300 hover:border-amber-400'
              }`}
            >
              <QrCode className="w-3 h-3 shrink-0" />
              <span>{activeQrConfig?.enabled ? 'QR Ativo' : 'QR CTA'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMetadataExpanded(false);
              setIsQrOpen(false);
              setIsFontPresetsOpen(false);
              setIsWcagOpen(true);
            }}
            aria-expanded={false}
            aria-label={`Testar contraste WCAG do título e opacidade do fundo no Slide ${slide.slideNumber} (atual ${liveHeadingWcag.ratio.toFixed(1)}:1)`}
            data-testid={`slide-wcag-toggle-${slide.slideNumber}`}
            title={`Teste interativo WCAG (${liveHeadingWcag.ratio.toFixed(1)}:1 · ${liveHeadingWcag.verdict})`}
            className={`min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border text-[10px] font-mono font-semibold tabular-nums shadow-lg transition-colors cursor-pointer ${
              liveHeadingWcag.tone === 'good'
                ? 'border-emerald-500/50 text-emerald-300 hover:border-emerald-400'
                : liveHeadingWcag.tone === 'warn'
                ? 'border-amber-500/50 text-amber-300 hover:border-amber-400'
                : 'border-rose-500/60 text-rose-300 hover:border-rose-400'
            }`}
          >
            <Contrast className="w-3 h-3 shrink-0" />
            <span>{liveHeadingWcag.ratio.toFixed(1)}:1</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsWcagOpen(false);
              setIsQrOpen(false);
              setIsFontPresetsOpen(false);
              setIsMetadataExpanded(true);
            }}
            aria-expanded={false}
            aria-label={`Inspecionar metadados de fundo e escalas tipográficas do Slide ${slide.slideNumber}`}
            data-testid={`slide-metadata-toggle-${slide.slideNumber}`}
            title="Inspecionar metadados de fundo e escalas tipográficas"
            className="min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border border-slate-700/80 hover:border-amber-400/60 text-[10px] font-semibold text-slate-200 hover:text-amber-300 shadow-lg transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3 text-amber-400 shrink-0" />
            <span>Specs</span>
          </button>
        </div>
      )}

      {/* Customizable QR Code Generator Drawer for Final CTA Slide */}
      {shouldShowMetadataToggle && isFinalCtaSlide && isQrOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid={`slide-qr-panel-${slide.slideNumber}`}
          role="region"
          aria-label={`Gerador de QR Code personalizável do Slide Final ${slide.slideNumber}`}
          className="absolute inset-x-0 bottom-0 z-30 max-h-[86%] overflow-y-auto bg-slate-950/95 backdrop-blur-md border-t border-slate-700/90 rounded-b-lg p-2.5 sm:p-3 text-left space-y-2.5 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
            <div className="min-w-0 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold">
              <QrCode className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-slate-100 truncate">QR Code · CTA Final</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const draft = ensureQrDraft();
                  commitQrConfig({ ...draft, enabled: !draft.enabled });
                }}
                aria-pressed={Boolean(activeQrConfig?.enabled)}
                data-testid={`slide-qr-enable-toggle-${slide.slideNumber}`}
                className={`min-h-[28px] inline-flex items-center gap-1 px-2 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                  activeQrConfig?.enabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                {activeQrConfig?.enabled ? 'Ativo' : 'Ativar'}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsQrOpen(false);
                }}
                aria-expanded={true}
                aria-label="Fechar painel de QR Code"
                data-testid={`slide-qr-collapse-${slide.slideNumber}`}
                className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 text-[10px] sm:text-[11px]">
            <div className="space-y-1">
              <label
                htmlFor={`qr-url-${slide.id}`}
                className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 block"
              >
                Link de Destino (Scan Mobile)
              </label>
              <input
                id={`qr-url-${slide.id}`}
                type="url"
                value={activeQrConfig?.url ?? ''}
                placeholder="https://seusite.com/oferta ou wa.me/..."
                data-testid={`slide-qr-url-input-${slide.slideNumber}`}
                onChange={(e) => {
                  const draft = ensureQrDraft();
                  commitQrConfig({
                    ...draft,
                    url: e.target.value,
                    enabled: e.target.value.trim().length > 0 ? true : draft.enabled,
                  });
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`qr-label-${slide.id}`}
                className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 block"
              >
                Chamada Curta abaixo do QR
              </label>
              <input
                id={`qr-label-${slide.id}`}
                type="text"
                maxLength={26}
                value={activeQrConfig?.label ?? ''}
                placeholder="ESCANEIE AQUI"
                data-testid={`slide-qr-label-input-${slide.slideNumber}`}
                onChange={(e) => {
                  const draft = ensureQrDraft();
                  commitQrConfig({ ...draft, label: e.target.value });
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="text-[9px] uppercase tracking-wider font-semibold text-slate-400">
                  Posição
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {QR_POSITION_OPTIONS.map((opt) => {
                    const selected = (activeQrConfig?.position || 'bottom-right') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          const draft = ensureQrDraft();
                          commitQrConfig({ ...draft, position: opt.id, enabled: true });
                        }}
                        data-testid={`slide-qr-pos-${slide.slideNumber}-${opt.id}`}
                        className={`min-h-[26px] rounded-md text-[9px] font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[9px] uppercase tracking-wider font-semibold text-slate-400">
                  Tamanho
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {QR_SIZE_PRESETS.map((sz) => {
                    const selected = Math.abs((activeQrConfig?.sizeScale ?? 1.0) - sz.scale) < 0.05;
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => {
                          const draft = ensureQrDraft();
                          commitQrConfig({ ...draft, sizeScale: sz.scale, enabled: true });
                        }}
                        data-testid={`slide-qr-size-${slide.slideNumber}-${sz.id}`}
                        className={`min-h-[26px] rounded-md text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        {sz.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[9px] uppercase tracking-wider font-semibold text-slate-400">
                Estilo &amp; Contraste do QR
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {QR_STYLE_PRESETS.map((st) => {
                  const selected =
                    (activeQrConfig?.bgColor || '#FFFFFF').toUpperCase() ===
                      st.bgColor.toUpperCase() &&
                    (activeQrConfig?.fgColor || '#0F172A').toUpperCase() ===
                      st.fgColor.toUpperCase();
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        const draft = ensureQrDraft();
                        commitQrConfig({
                          ...draft,
                          fgColor: st.fgColor,
                          bgColor: st.bgColor,
                          enabled: true,
                        });
                      }}
                      data-testid={`slide-qr-style-${slide.slideNumber}-${st.id}`}
                      className={`min-h-[26px] inline-flex items-center gap-1.5 px-2 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-amber-400/20 text-amber-200 border-amber-400/70'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-xs border border-slate-500 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${st.bgColor} 50%, ${st.fgColor} 50%)`,
                        }}
                      />
                      <span>{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[10px] text-slate-400">
              <span className="truncate">
                {activeQrConfig?.enabled && normalizeQrPayload(activeQrConfig.url)
                  ? `Escaneável · incluído no PNG e .ZIP`
                  : 'Desativado no canvas'}
              </span>
              {activeQrConfig?.enabled && (
                <span className="font-mono text-emerald-400 shrink-0">ISO ECC-M</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive WCAG Compliance Tester Overlay (Heading Color × Background Opacity) */}
      {shouldShowMetadataToggle && isWcagOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid={`slide-wcag-panel-${slide.slideNumber}`}
          role="region"
          aria-label={`Teste interativo de contraste WCAG do Slide ${slide.slideNumber}`}
          className="absolute inset-x-0 bottom-0 z-30 max-h-[86%] overflow-y-auto bg-slate-950/95 backdrop-blur-md border-t border-slate-700/90 rounded-b-lg p-2.5 sm:p-3 text-left space-y-2.5 shadow-2xl"
        >
          {/* WCAG Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
            <div className="min-w-0 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold">
              <Contrast className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-slate-100 truncate">Contraste WCAG</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span
                data-testid={`slide-wcag-verdict-${slide.slideNumber}`}
                className={`truncate ${
                  headingWcag.tone === 'good'
                    ? 'text-emerald-400'
                    : headingWcag.tone === 'warn'
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {headingWcag.verdict}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {isUsingCustomWcagTest && onChangeTypography && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeTypography({
                      ...typography,
                      ...(testHeadingColor
                        ? { useCustomTextColors: true, headingColor: testHeadingColor }
                        : {}),
                      ...(testBgOpacity !== null
                        ? {
                            tonality: {
                              ...typography.tonality,
                              scrimOpacity: testBgOpacity,
                            },
                          }
                        : {}),
                    });
                    setTestHeadingColor(null);
                    setTestBgOpacity(null);
                  }}
                  data-testid={`slide-wcag-apply-${slide.slideNumber}`}
                  title="Aplicar esta cor de título e opacidade de fundo aos slides"
                  className="min-h-[28px] inline-flex items-center gap-1 px-2 rounded-md bg-emerald-500/20 border border-emerald-500/50 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-400 hover:text-slate-950 transition-colors cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Aplicar</span>
                </button>
              )}
              {isUsingCustomWcagTest && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTestHeadingColor(null);
                    setTestBgOpacity(null);
                  }}
                  data-testid={`slide-wcag-reset-${slide.slideNumber}`}
                  title="Voltar para a cor e opacidade originais do slide"
                  className="min-h-[28px] inline-flex items-center gap-1 px-1.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-medium text-slate-300 hover:text-amber-300 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsWcagOpen(false);
                }}
                aria-expanded={true}
                aria-label={`Fechar teste WCAG do Slide ${slide.slideNumber}`}
                data-testid={`slide-wcag-collapse-${slide.slideNumber}`}
                className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Live Heading Specimen over Composited Background Opacity */}
          <div
            className="rounded-lg border border-slate-700/80 px-2.5 py-2 flex items-center justify-between gap-2"
            style={{ backgroundColor: headingWcag.compositeBgHex }}
          >
            <div className="min-w-0">
              <div
                className="text-xs sm:text-sm leading-tight truncate"
                style={{
                  color: activeTestHeadingColor,
                  fontFamily: `"${typography.headingFont}", sans-serif`,
                  fontWeight: typography.headingWeight,
                }}
              >
                {slide.headline || `Slide ${slide.slideNumber}`}
              </div>
              <div
                className="text-[9px] font-mono opacity-80 truncate"
                style={{ color: activeTestHeadingColor }}
              >
                Título {activeTestHeadingColor.toUpperCase()} · Fundo efetivo{' '}
                {headingWcag.compositeBgHex.toUpperCase()}
              </div>
            </div>
            <span
              data-testid={`slide-wcag-ratio-${slide.slideNumber}`}
              className="font-mono text-sm sm:text-base font-bold tabular-nums shrink-0 px-1.5 py-0.5 rounded bg-slate-950/75 border border-slate-700/80 text-white"
            >
              {headingWcag.ratio.toFixed(1)}:1
            </span>
          </div>

          {/* Interactive Heading Color Swatches & Custom Picker */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-wider font-semibold text-slate-400">
              <span>Cor do Título (Teste)</span>
              <span className="font-mono text-slate-300">{activeTestHeadingColor.toUpperCase()}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {wcagPresetColors.map((preset) => {
                const isSelected =
                  activeTestHeadingColor.toUpperCase() === preset.hex.toUpperCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTestHeadingColor(preset.hex);
                    }}
                    title={`Testar título em ${preset.label} (${preset.hex})`}
                    aria-label={`Testar cor de título ${preset.label}`}
                    data-testid={`slide-wcag-swatch-${slide.slideNumber}-${preset.hex.replace('#', '')}`}
                    className={`min-h-[26px] min-w-[26px] rounded-md border flex items-center justify-center cursor-pointer transition-transform ${
                      isSelected
                        ? 'border-amber-400 ring-1 ring-amber-400/60 scale-105'
                        : 'border-slate-600 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}

              <label
                title="Escolher qualquer cor de título para testar WCAG"
                className="min-h-[26px] inline-flex items-center gap-1 px-1.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-medium text-slate-300 hover:border-amber-400/60 cursor-pointer"
              >
                <input
                  type="color"
                  value={activeTestHeadingColor}
                  data-testid={`slide-wcag-color-input-${slide.slideNumber}`}
                  onChange={(e) => setTestHeadingColor(e.target.value)}
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
                <span>Hex</span>
              </label>
            </div>
          </div>

          {/* Interactive Background Opacity Slider + Quick Presets */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400">
                Opacidade do Fundo / Scrim
              </span>
              <span
                data-testid={`slide-wcag-opacity-value-${slide.slideNumber}`}
                className="font-mono font-semibold text-amber-300 tabular-nums"
              >
                {Math.round(activeTestOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={Math.round(activeTestOpacity * 100)}
              data-testid={`slide-wcag-opacity-slider-${slide.slideNumber}`}
              aria-label={`Testar opacidade do fundo do Slide ${slide.slideNumber}`}
              onChange={(e) => setTestBgOpacity(Number(e.target.value) / 100)}
              className="w-full accent-amber-400 cursor-pointer h-1.5"
            />
            <div className="grid grid-cols-4 gap-1">
              {[25, 50, 75, 100].map((pct) => {
                const isActive = Math.round(activeTestOpacity * 100) === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTestBgOpacity(pct / 100);
                    }}
                    data-testid={`slide-wcag-opacity-preset-${slide.slideNumber}-${pct}`}
                    className={`min-h-[24px] rounded-md text-[10px] font-mono tabular-nums border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-400/20 text-amber-300 border-amber-400/60 font-semibold'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* WCAG 2.1 Compliance Matrix */}
          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800/80">
            {(
              [
                {
                  id: 'aa-large',
                  label: 'AA Grande',
                  min: '≥ 3.0:1',
                  pass: headingWcag.passAALarge,
                },
                {
                  id: 'aa-normal',
                  label: 'AA Normal',
                  min: '≥ 4.5:1',
                  pass: headingWcag.passAANormal,
                },
                {
                  id: 'aaa',
                  label: 'AAA',
                  min: '≥ 7.0:1',
                  pass: headingWcag.passAAA,
                },
              ] as const
            ).map((item) => (
              <div
                key={item.id}
                data-testid={`slide-wcag-${item.id}-${slide.slideNumber}`}
                className={`rounded-lg border px-1.5 py-1 text-center ${
                  item.pass
                    ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
                }`}
              >
                <div className="text-[9px] font-semibold text-slate-200">{item.label}</div>
                <div className="inline-flex items-center justify-center gap-0.5 text-[10px] font-mono font-bold">
                  {item.pass ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  <span>{item.pass ? 'PASSA' : 'FALHA'}</span>
                </div>
                <div className="text-[8px] font-mono opacity-75">{item.min}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {shouldShowMetadataToggle && isMetadataExpanded && (
        <div
          onClick={(e) => e.stopPropagation()}
          data-testid={`slide-metadata-panel-${slide.slideNumber}`}
          role="region"
          aria-label={`Metadados e escalas tipográficas do Slide ${slide.slideNumber}`}
          className="absolute inset-x-0 bottom-0 z-30 max-h-[82%] overflow-y-auto bg-slate-950/95 backdrop-blur-md border-t border-slate-700/90 rounded-b-lg p-2.5 sm:p-3 text-left space-y-2.5 shadow-2xl"
        >
          {/* Inspector Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
            <div className="min-w-0 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold">
              <span className="text-amber-400 truncate">Fundo &amp; Tipografia</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  contrastInfo.tone === 'good'
                    ? 'text-emerald-400'
                    : contrastInfo.tone === 'warn'
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {contrastRatio.toFixed(1)}:1 {contrastInfo.label}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMetadataExpanded(false);
              }}
              aria-expanded={true}
              aria-label={`Recolher metadados do Slide ${slide.slideNumber}`}
              data-testid={`slide-metadata-collapse-${slide.slideNumber}`}
              className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 shrink-0 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Section 1: Background Metadata */}
          <div className="space-y-1 text-[10px] sm:text-[11px]">
            <div className="text-[9px] uppercase tracking-wider font-semibold text-slate-500">
              Metadados de Fundo
            </div>
            <p className="text-slate-200 font-medium leading-snug truncate" title={backgroundSourceLabel}>
              {backgroundSourceLabel}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-mono tabular-nums text-slate-400">
              <span>
                {formatSpec.ratioLabel} ({formatSpec.width}×{formatSpec.height})
              </span>
              <span aria-hidden="true">·</span>
              <span>Scrim {Math.round(typography.tonality.scrimOpacity * 100)}%</span>
              {typography.tonality.warmth !== 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Calor {typography.tonality.warmth > 0 ? '+' : ''}
                    {typography.tonality.warmth}
                  </span>
                </>
              )}
              {placementSpec && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-sans">
                    Âncora: {placementSpec.shortLabel}
                  </span>
                </>
              )}
            </div>

            {/* Active Palette Swatches */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[10px] font-mono text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-xs border border-slate-600 shrink-0"
                  style={{ backgroundColor: resolvedBg }}
                />
                <span>BG {resolvedBg.toUpperCase()}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-xs border border-slate-600 shrink-0"
                  style={{ backgroundColor: resolvedText }}
                />
                <span>TX {resolvedText.toUpperCase()}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-xs border border-slate-600 shrink-0"
                  style={{ backgroundColor: resolvedAccent }}
                />
                <span>AC {resolvedAccent.toUpperCase()}</span>
              </span>
            </div>
          </div>

          {/* Section 2: Collapsible Typography Inspector Drawer */}
          <div
            data-testid={`slide-typography-drawer-${slide.slideNumber}`}
            className="pt-1.5 border-t border-slate-800/80 text-[10px] sm:text-[11px]"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsTypographyDrawerOpen((prev) => !prev);
              }}
              aria-expanded={isTypographyDrawerOpen}
              aria-controls={`slide-typography-drawer-body-${slide.id}`}
              data-testid={`slide-typography-drawer-toggle-${slide.slideNumber}`}
              className="w-full min-h-[30px] flex items-center justify-between gap-2 px-1.5 py-1 rounded-lg hover:bg-slate-900/90 transition-colors cursor-pointer text-left"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Type className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-300 truncate">
                  Inspetor Tipográfico
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                {!isTypographyDrawerOpen && (
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums truncate max-w-[110px]">
                    {typography.headingFont} · {typography.bodySizeScale.toFixed(2)}×
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                    isTypographyDrawerOpen ? 'rotate-180 text-amber-300' : ''
                  }`}
                />
              </span>
            </button>

            {isTypographyDrawerOpen && (
              <div
                id={`slide-typography-drawer-body-${slide.id}`}
                data-testid={`slide-typography-drawer-body-${slide.slideNumber}`}
                className="mt-1.5 space-y-1.5"
              >
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-slate-900/90 border border-slate-800/90 rounded-lg px-2 py-1.5 min-w-0">
                    <div className="text-[9px] text-slate-400">Família do Título</div>
                    <div
                      data-testid={`typo-heading-family-${slide.slideNumber}`}
                      className="font-semibold text-slate-100 truncate"
                      title={typography.headingFont}
                    >
                      {typography.headingFont}
                    </div>
                    <div className="font-mono text-[10px] text-amber-300 tabular-nums">
                      w{typography.headingWeight} · {typography.headingSizeScale.toFixed(2)}×
                      {typography.headingUppercase ? ' · CAPS' : ''}
                    </div>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800/90 rounded-lg px-2 py-1.5 min-w-0">
                    <div className="text-[9px] text-slate-400">Escala do Corpo</div>
                    <div
                      data-testid={`typo-body-scale-${slide.slideNumber}`}
                      className="font-mono font-semibold text-emerald-300 tabular-nums"
                    >
                      {typography.bodySizeScale.toFixed(2)}× ({Math.round(typography.bodySizeScale * 100)}%)
                    </div>
                    <div
                      className="text-[10px] text-slate-400 truncate"
                      title={`${typography.bodyFont} · w${typography.bodyWeight}`}
                    >
                      {typography.bodyFont} · w{typography.bodyWeight}
                    </div>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800/90 rounded-lg px-2 py-1.5 min-w-0">
                    <div className="text-[9px] text-slate-400">Entrelinha (Line-Height)</div>
                    <div
                      data-testid={`typo-line-height-${slide.slideNumber}`}
                      className="font-mono font-semibold text-slate-100 tabular-nums"
                    >
                      {typography.lineHeightScale.toFixed(2)}×
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {alignLabel} · {bodyEmphasisSpec.shortLabel}
                    </div>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800/90 rounded-lg px-2 py-1.5 min-w-0">
                    <div className="text-[9px] text-slate-400">Espaçamento (Tracking)</div>
                    <div
                      data-testid={`typo-char-spacing-${slide.slideNumber}`}
                      className="font-mono font-semibold text-slate-100 tabular-nums"
                    >
                      {typography.letterSpacingPx > 0
                        ? `+${typography.letterSpacingPx.toFixed(1)}`
                        : typography.letterSpacingPx.toFixed(1)}
                      px
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {(typography.letterSpacingPx / 16).toFixed(3)}em · Sombra {typography.textShadowStrength}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-1 text-[10px] font-mono tabular-nums text-slate-400">
                  <span>
                    Razão Título/Corpo:{' '}
                    <strong className="text-slate-200">
                      {(typography.headingSizeScale / Math.max(0.01, typography.bodySizeScale)).toFixed(2)}:1
                    </strong>
                  </span>
                  <span className="text-slate-500">Tempo real</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
