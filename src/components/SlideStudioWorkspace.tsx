import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Download,
  Share2,
  FolderArchive,
  Shield,
  LayoutGrid,
  Monitor,
  MonitorPlay,
  Smartphone,
  Upload,
  CopyCheck,
  Volume2,
  Type,
  Move,
  Image as ImageIcon,
  Palette,
  Check,
  Edit3,
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  MoreHorizontal,
  X,
  Square,
  Maximize2,
} from 'lucide-react';
import {
  getActiveColors,
  getImageFormatSpec,
  getPlatformSpec,
  type CarouselBriefing,
  type GeneratedCarouselResult,
  type SlideItem,
} from '../utils/carouselLogic';
import type {
  BodyTypographySuggestion,
  FontPairingSuggestion,
  TypographySettings,
} from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import {
  getTextPlacementZoneSpec,
  getNextQuickTextPlacement,
  type SlideTextPlacement,
} from '../utils/textPlacementLogic';
import type { SlideQrCodeConfig } from '../utils/qrCodeLogic';
import {
  countSlidesMatchingPlacement,
  countSlidesWithLocalImage,
} from '../utils/slideBulkSyncLogic';
import { getSocialSafeZoneGuide } from '../utils/editorialWorkflowLogic';
import { CanvasSlideRenderer } from './CanvasSlideRenderer';
import { BodyVisibilityQuickBar } from './BodyVisibilityQuickBar';
import { SlideTextPlacementControl } from './SlideTextPlacementControl';
import { SlideLocalImageControl } from './SlideLocalImageControl';
import { BodyTypographyControl } from './BodyTypographyControl';
import { EditorTypographyQuickControl } from './EditorTypographyQuickControl';
import { FullscreenCarouselPresenter } from './FullscreenCarouselPresenter';

export type StudioViewMode = 'stage' | 'grid' | 'swipe';
export type StudioInspectorTab = 'text' | 'position' | 'photo' | 'style';

interface SlideStudioWorkspaceProps {
  briefing: CarouselBriefing;
  carouselResult: GeneratedCarouselResult;
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  activeSlideId: string;
  onSelectSlideId: (slideId: string) => void;
  viewMode: StudioViewMode;
  onChangeViewMode: (mode: StudioViewMode) => void;
  showSafeZones: boolean;
  onToggleSafeZones: () => void;
  isExportingBatch: boolean;
  copiedCaption: boolean;
  syncPlacementToAllSlides: boolean;
  onToggleSyncPlacementToAllSlides: (enabled: boolean) => void;
  applySlidePhotoToAll: boolean;
  onToggleApplySlidePhotoToAll: (enabled: boolean) => void;
  aiPairings: FontPairingSuggestion[];
  isAnalyzingTypography: boolean;
  bodyAiSuggestions: BodyTypographySuggestion[];
  isAnalyzingBodyTypography: boolean;
  onChangeTypography: (next: TypographySettings) => void;
  onAnalyzeTypographyWithAI: () => void;
  onApplyFontPairing: (pairing: FontPairingSuggestion) => void;
  onAnalyzeBodyWithAI: () => void;
  onApplyBodySuggestion: (suggestion: BodyTypographySuggestion) => void;
  onUpdateSlideText: (
    slideId: string,
    patch: Partial<{ kicker: string; headline: string; body: string }>
  ) => void;
  onUpdateSlidePlacement: (slideId: string, placement: SlideTextPlacement | undefined) => void;
  onUpdateSlideQrCode: (slideId: string, qrCode: SlideQrCodeConfig | undefined) => void;
  onApplyPlacementToAllSlides: (placement: SlideTextPlacement | undefined) => void;
  onUploadSlideImage: (slideId: string, file: File) => void;
  onApplyLocalImageToAllSlides: (dataUrl: string, imageName: string) => void;
  onClearLocalImageFromSlide: (slideId: string, removedUrl?: string | null) => void;
  onClearLocalImageFromAllSlides: () => void;
  onAddSlide: (afterSlideId?: string) => void;
  onDuplicateSlide: (slideId: string) => void;
  onDeleteSlide: (slideId: string) => void;
  onMoveSlide: (slideId: string, direction: 'prev' | 'next') => void;
  onDownloadSingleSlide: (slideNumber: number, slideId: string) => void;
  onDownloadAllAsZip: () => void;
  onDownloadAllPngsDirect: () => void;
  onJumpToSocialShare: (slideNumber: number | null) => void;
  onCopyCaption: () => void;
  onSpeakText: (text: string) => void;
  onRenderedDataUrl: (slideId: string, dataUrl: string) => void;
}

export const SlideStudioWorkspace: React.FC<SlideStudioWorkspaceProps> = ({
  briefing,
  carouselResult,
  typography,
  designPlan,
  activeSlideId,
  onSelectSlideId,
  viewMode,
  onChangeViewMode,
  showSafeZones,
  onToggleSafeZones,
  isExportingBatch,
  copiedCaption,
  syncPlacementToAllSlides,
  onToggleSyncPlacementToAllSlides,
  applySlidePhotoToAll,
  onToggleApplySlidePhotoToAll,
  aiPairings,
  isAnalyzingTypography,
  bodyAiSuggestions,
  isAnalyzingBodyTypography,
  onChangeTypography,
  onAnalyzeTypographyWithAI,
  onApplyFontPairing,
  onAnalyzeBodyWithAI,
  onApplyBodySuggestion,
  onUpdateSlideText,
  onUpdateSlidePlacement,
  onUpdateSlideQrCode,
  onApplyPlacementToAllSlides,
  onUploadSlideImage,
  onApplyLocalImageToAllSlides,
  onClearLocalImageFromSlide,
  onClearLocalImageFromAllSlides,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
  onDownloadSingleSlide,
  onDownloadAllAsZip,
  onDownloadAllPngsDirect,
  onJumpToSocialShare,
  onCopyCaption,
  onSpeakText,
  onRenderedDataUrl,
}) => {
  const [inspectorTab, setInspectorTab] = useState<StudioInspectorTab>('text');
  const [mobileGridDensity, setMobileGridDensity] = useState<'compact' | 'detailed'>('compact');
  const [expandedGridCardId, setExpandedGridCardId] = useState<string | null>(null);
  const [editingGridSlideId, setEditingGridSlideId] = useState<string | null>(null);
  const [gridEditorTab, setGridEditorTab] = useState<StudioInspectorTab>('text');
  const [isPresentingFullscreen, setIsPresentingFullscreen] = useState(false);
  const stageSectionRef = useRef<HTMLElement | null>(null);
  const stageInspectorRef = useRef<HTMLDivElement | null>(null);
  const stageHeadlineInputRef = useRef<HTMLTextAreaElement | null>(null);
  const stageFileInputRef = useRef<HTMLInputElement | null>(null);
  const gridFileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const touchStartXRef = useRef<number | null>(null);

  const slides = carouselResult.slides;

  // Keep per-slide inline editor & mobile drawer IDs valid if a slide is deleted
  useEffect(() => {
    if (editingGridSlideId && !slides.some((s) => s.id === editingGridSlideId)) {
      setEditingGridSlideId(null);
    }
    if (expandedGridCardId && !slides.some((s) => s.id === expandedGridCardId)) {
      setExpandedGridCardId(null);
    }
  }, [slides, editingGridSlideId, expandedGridCardId]);

  const activeIndex = Math.max(
    0,
    slides.findIndex((s) => s.id === activeSlideId)
  );
  const activeSlide: SlideItem | undefined = slides[activeIndex] || slides[0];

  const currentPlatformSpec = getPlatformSpec(briefing.platform);
  const currentFormatSpec = getImageFormatSpec(briefing.imageFormat);
  const safeZoneGuide = getSocialSafeZoneGuide(briefing.platform, briefing.imageFormat);

  const activeBgHex = designPlan ? designPlan.colors.bgColor : getActiveColors(briefing).bg;
  const activeAccentHex = designPlan
    ? designPlan.colors.highlightColor
    : getActiveColors(briefing).accent;

  const canDeleteSlide = slides.length > 2;

  const goToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    if (slides[clamped]) {
      onSelectSlideId(slides[clamped].id);
    }
  };

  const openSlideInStage = (slideId: string, focusInspector = false) => {
    onSelectSlideId(slideId);
    setEditingGridSlideId(null);
    setExpandedGridCardId(null);
    onChangeViewMode('stage');
    if (focusInspector) {
      setInspectorTab('text');
    }
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        const targetEl =
          focusInspector && window.innerWidth < 1024 && stageInspectorRef.current
            ? stageInspectorRef.current
            : stageSectionRef.current;
        targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (focusInspector) {
          window.setTimeout(() => {
            stageHeadlineInputRef.current?.focus({ preventScroll: true });
          }, 220);
        }
      });
    }
  };

  const toggleInlineSlideEditor = (slideId: string, initialTab: StudioInspectorTab = 'text') => {
    onSelectSlideId(slideId);
    setExpandedGridCardId(null);
    setEditingGridSlideId((prev) => {
      if (prev === slideId) return null;
      setGridEditorTab(initialTab);
      return slideId;
    });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0 && activeIndex < slides.length - 1) {
        goToIndex(activeIndex + 1);
      } else if (delta > 0 && activeIndex > 0) {
        goToIndex(activeIndex - 1);
      }
    }
  };

  if (!activeSlide) return null;

  return (
    <section
      ref={stageSectionRef}
      id="resultado"
      aria-label="Estúdio de Slides"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-5 space-y-3 sm:space-y-4"
    >
      {/* Studio Top Bar: Context, View Modes, Safe Zone & Batch Export */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-slate-800 pb-3 sm:pb-4">
        <div className="space-y-0.5 sm:space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            <span className="font-medium text-slate-200">
              {currentPlatformSpec.name.split('(')[0].trim()}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-amber-400 tabular-nums">
              {currentFormatSpec.ratioLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{slides.length} slides</span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-100 leading-tight">
            Estúdio de Slides &amp; Prévia Profissional
          </h2>
        </div>

        {/* View Mode Switcher + Safe Zone */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div
            role="tablist"
            aria-label="Modo de visualização do estúdio"
            className="inline-flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800 gap-1"
          >
            {(
              [
                { id: 'stage', label: 'Palco', icon: Monitor },
                { id: 'grid', label: 'Grade', icon: LayoutGrid },
                { id: 'swipe', label: 'Feed', icon: Smartphone },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`studio-mode-${id}`}
                  onClick={() => onChangeViewMode(id)}
                  className={`min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={showSafeZones}
            data-testid="toggle-safe-zones"
            onClick={onToggleSafeZones}
            title="Mostrar ou ocultar guias visuais de zona segura (não aparecem na imagem baixada)"
            className={`min-h-[40px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              showSafeZones
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Zona Segura</span>
            <span className="sm:hidden">Guias</span>
          </button>
        </div>
      </div>

      {/* Mentor Diagnostic Summary + Batch Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 bg-slate-950/80 border border-slate-800/90 rounded-xl p-2.5 sm:p-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="min-w-0 space-y-0.5 flex-1">
            <div className="text-[11px] font-semibold text-amber-400">
              Diagnóstico do Copiloto Maestro
            </div>
            <p
              className={`text-xs text-slate-300 leading-relaxed ${
                viewMode === 'grid' ? 'line-clamp-1 sm:line-clamp-2' : 'line-clamp-2'
              }`}
            >
              {carouselResult.mentorSummary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSpeakText(carouselResult.voiceIntroScript)}
            aria-label="Ouvir resumo do carrossel por voz"
            className="min-h-[40px] min-w-[40px] sm:min-h-[36px] sm:min-w-0 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-amber-300 border border-slate-800 hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ouvir</span>
          </button>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onJumpToSocialShare(null)}
            className="min-h-[40px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Compartilhar</span>
          </button>

          <button
            type="button"
            onClick={onDownloadAllAsZip}
            disabled={isExportingBatch}
            className="min-h-[40px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderArchive className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isExportingBatch ? 'Gerando...' : 'Baixar .ZIP'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadAllPngsDirect}
            disabled={isExportingBatch}
            className="min-h-[40px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>PNGs</span>
          </button>
        </div>
      </div>

      {/* High-Visibility Global Bar for Texto de Apoio */}
      <BodyVisibilityQuickBar
        typography={typography}
        backgroundHex={activeBgHex}
        accentHex={activeAccentHex}
        isAnalyzingBody={isAnalyzingBodyTypography}
        onChangeTypography={onChangeTypography}
        onAnalyzeBodyWithAI={onAnalyzeBodyWithAI}
      />

      {/* VIEW MODE 1: MODO PALCO (Active Slide Stage + Filmstrip + 4-Tab Contextual Inspector) */}
      {viewMode === 'stage' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT STAGE COLUMN */}
            <div className="lg:col-span-6 space-y-3">
              {/* Stage Slide Navigation & CRUD Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => goToIndex(activeIndex - 1)}
                    aria-label="Slide anterior"
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-200 hover:border-amber-500/50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span
                    data-testid="active-slide-indicator"
                    className="text-xs font-mono font-semibold text-amber-400 tabular-nums px-1.5"
                  >
                    Slide {String(activeSlide.slideNumber).padStart(2, '0')} /{' '}
                    {String(slides.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    disabled={activeIndex >= slides.length - 1}
                    onClick={() => goToIndex(activeIndex + 1)}
                    aria-label="Próximo slide"
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-200 hover:border-amber-500/50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {activeSlide.textPlacement && (
                    <span className="hidden sm:inline text-[11px] font-medium text-emerald-400 ml-1">
                      · {getTextPlacementZoneSpec(activeSlide.textPlacement.zone).shortLabel}
                    </span>
                  )}
                </div>

                {/* Slide CRUD Controls + Fullscreen Presentation */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsPresentingFullscreen(true)}
                    data-testid="btn-stage-fullscreen-present"
                    title="Abrir modo de apresentação em tela cheia para o carrossel"
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-900 text-amber-300 border border-amber-500/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Apresentar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAddSlide(activeSlide.id)}
                    data-testid="btn-add-slide"
                    title="Adicionar novo slide após o slide atual"
                    className="min-h-[34px] inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-500/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Novo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateSlide(activeSlide.id)}
                    data-testid="btn-duplicate-slide"
                    title="Duplicar slide atual (copia texto, posição e foto)"
                    aria-label="Duplicar slide atual"
                    className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => onMoveSlide(activeSlide.id, 'prev')}
                    title="Mover slide para esquerda"
                    aria-label="Mover slide para esquerda"
                    className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={activeIndex >= slides.length - 1}
                    onClick={() => onMoveSlide(activeSlide.id, 'next')}
                    title="Mover slide para direita"
                    aria-label="Mover slide para direita"
                    className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={!canDeleteSlide}
                    onClick={() => onDeleteSlide(activeSlide.id)}
                    data-testid="btn-delete-slide"
                    title={
                      canDeleteSlide
                        ? 'Excluir slide atual'
                        : 'O carrossel precisa ter pelo menos 2 slides'
                    }
                    aria-label="Excluir slide atual"
                    className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-rose-400 hover:bg-rose-500/20 disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Active Slide Canvas Stage (Touch Swipe Ready) */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="bg-slate-950 border border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col items-center gap-3"
              >
                <div className="w-full max-w-[440px] mx-auto">
                  <CanvasSlideRenderer
                    slide={activeSlide}
                    totalSlides={slides.length}
                    briefing={briefing}
                    typography={typography}
                    designPlan={designPlan}
                    previewScale={1}
                    debounceMs={70}
                    showSafeZoneOverlay={showSafeZones}
                    onRenderedDataUrl={onRenderedDataUrl}
                    onUpdateSlideQrCode={onUpdateSlideQrCode}
                    onChangeTypography={onChangeTypography}
                  />
                </div>

                {showSafeZones && (
                  <p className="text-[11px] text-amber-300/90 text-center">
                    {safeZoneGuide.label}: {safeZoneGuide.hint} (guia visual apenas na tela — não é exportada na imagem).
                  </p>
                )}

                {/* Stage Footer Actions */}
                <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-900">
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {currentFormatSpec.width}×{currentFormatSpec.height}px
                    {activeSlide.customImageName ? ` · Foto: ${activeSlide.customImageName}` : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setInspectorTab('text');
                        stageInspectorRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                        });
                        stageHeadlineInputRef.current?.focus({ preventScroll: true });
                      }}
                      data-testid="stage-focus-inspector-btn"
                      title="Ir direto para o editor deste slide"
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-500/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToSocialShare(activeSlide.slideNumber)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Compartilhar Slide</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDownloadSingleSlide(activeSlide.slideNumber, activeSlide.id)
                      }
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar Slide {activeSlide.slideNumber}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Lightweight Filmstrip (Fast 0.35x Thumbnails) */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                  <span>Linha de Slides ({slides.length}) · toque ou clique para alternar</span>
                  <span className="hidden sm:inline font-mono text-[10px]">
                    Atalhos: ← / →
                  </span>
                </div>
                <div className="flex items-stretch gap-2 overflow-x-auto pb-1 snap-x">
                  {slides.map((slide) => {
                    const isSelected = slide.id === activeSlide.id;
                    return (
                      <button
                        key={`thumb-${slide.id}`}
                        type="button"
                        onClick={() => onSelectSlideId(slide.id)}
                        aria-label={`Selecionar Slide ${slide.slideNumber}: ${slide.headline}`}
                        className={`snap-start shrink-0 w-24 sm:w-28 rounded-lg p-1.5 border text-left transition-all cursor-pointer flex flex-col gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/40'
                            : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <CanvasSlideRenderer
                          slide={slide}
                          totalSlides={slides.length}
                          briefing={briefing}
                          typography={typography}
                          designPlan={designPlan}
                          previewScale={0.35}
                          debounceMs={120}
                        />
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                          <span className={isSelected ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                            {String(slide.slideNumber).padStart(2, '0')}
                          </span>
                          {slide.customImageDataUrl && (
                            <span className="text-emerald-400">Foto</span>
                          )}
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => onAddSlide(slides[slides.length - 1]?.id)}
                    className="snap-start shrink-0 w-20 rounded-lg border border-dashed border-slate-700 hover:border-amber-400/70 bg-slate-900/40 hover:bg-slate-900 text-slate-400 hover:text-amber-300 flex flex-col items-center justify-center gap-1 p-2 text-[11px] font-medium cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Novo</span>
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT INSPECTOR COLUMN (4-Tab Contextual Inspector) */}
            <div
              ref={stageInspectorRef}
              className="lg:col-span-6 scroll-mt-20 bg-slate-950 border border-slate-800 rounded-2xl p-3.5 sm:p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Inspetor — Slide {String(activeSlide.slideNumber).padStart(2, '0')}
                </h3>
                <span className="text-[11px] text-slate-400">
                  Edição instantânea em tempo real
                </span>
              </div>

              {/* 4 Inspector Sub-Tabs */}
              <div
                role="tablist"
                aria-label="Abas do inspetor do slide"
                className="grid grid-cols-4 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl"
              >
                {(
                  [
                    { id: 'text', label: 'Texto', icon: Type },
                    { id: 'position', label: 'Posição', icon: Move },
                    { id: 'photo', label: 'Foto', icon: ImageIcon },
                    { id: 'style', label: 'Estilo', icon: Palette },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = inspectorTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`inspector-tab-${id}`}
                      onClick={() => setInspectorTab(id)}
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Hidden File Input for Active Slide */}
              <input
                ref={stageFileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) onUploadSlideImage(activeSlide.id, file);
                }}
                className="hidden"
              />

              {/* TAB 1: TEXTO */}
              {inspectorTab === 'text' && (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="stage-kicker"
                      className="text-xs font-medium text-slate-300 block mb-1"
                    >
                      Etiqueta Superior (Kicker)
                    </label>
                    <input
                      id="stage-kicker"
                      type="text"
                      value={activeSlide.kicker}
                      onChange={(e) =>
                        onUpdateSlideText(activeSlide.id, { kicker: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="stage-headline"
                      className="text-xs font-medium text-slate-300 block mb-1"
                    >
                      Título do Slide
                    </label>
                    <textarea
                      ref={stageHeadlineInputRef}
                      id="stage-headline"
                      rows={2}
                      value={activeSlide.headline}
                      onChange={(e) =>
                        onUpdateSlideText(activeSlide.id, { headline: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 leading-snug focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="stage-body"
                      className="text-xs font-medium text-slate-300 block mb-1"
                    >
                      Texto de Apoio
                    </label>
                    <textarea
                      id="stage-body"
                      rows={4}
                      value={activeSlide.body}
                      onChange={(e) =>
                        onUpdateSlideText(activeSlide.id, { body: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
                    <p className="text-slate-400">
                      <strong className="text-slate-200">Prompt visual:</strong>{' '}
                      {activeSlide.visualPrompt}
                    </p>
                    <p className="text-[11px] text-amber-400/90">{activeSlide.designTip}</p>
                  </div>
                </div>
              )}

              {/* TAB 2: POSIÇÃO (9-Zone Spatial Text Placement + Bulk Sync) */}
              {inspectorTab === 'position' && (
                <SlideTextPlacementControl
                  slideNumber={activeSlide.slideNumber}
                  totalSlides={slides.length}
                  matchingSlidesCount={countSlidesMatchingPlacement(
                    slides,
                    activeSlide.textPlacement
                  )}
                  placement={activeSlide.textPlacement}
                  syncAllSlides={syncPlacementToAllSlides}
                  onToggleSyncAllSlides={onToggleSyncPlacementToAllSlides}
                  onChangePlacement={(nextPlacement) =>
                    onUpdateSlidePlacement(activeSlide.id, nextPlacement)
                  }
                  onApplyToAllSlides={onApplyPlacementToAllSlides}
                  idPrefix={`stage-slide-${activeSlide.slideNumber}-placement`}
                />
              )}

              {/* TAB 3: FOTO (Per-Slide & Bulk Local Photo Upload) */}
              {inspectorTab === 'photo' && (
                <SlideLocalImageControl
                  slideNumber={activeSlide.slideNumber}
                  totalSlides={slides.length}
                  customImageDataUrl={activeSlide.customImageDataUrl}
                  customImageName={activeSlide.customImageName}
                  globalImageDataUrl={briefing.globalBackgroundImageDataUrl}
                  globalImageName={briefing.globalBackgroundImageName}
                  slidesSharingThisImageCount={countSlidesWithLocalImage(
                    slides,
                    activeSlide.customImageDataUrl || briefing.globalBackgroundImageDataUrl
                  )}
                  applyUploadToAllSlides={applySlidePhotoToAll}
                  onToggleApplyUploadToAllSlides={onToggleApplySlidePhotoToAll}
                  onTriggerUpload={() => stageFileInputRef.current?.click()}
                  onApplyImageToAllSlides={onApplyLocalImageToAllSlides}
                  onRemoveImageFromSlide={() =>
                    onClearLocalImageFromSlide(activeSlide.id, activeSlide.customImageDataUrl)
                  }
                  onRemoveImageFromAllSlides={onClearLocalImageFromAllSlides}
                />
              )}

              {/* TAB 4: ESTILO (Texto de Apoio Visibility + Typography) */}
              {inspectorTab === 'style' && (
                <div className="space-y-3">
                  <BodyTypographyControl
                    typography={typography}
                    backgroundHex={activeBgHex}
                    accentHex={activeAccentHex}
                    sampleText={activeSlide.body}
                    bodyAiSuggestions={bodyAiSuggestions}
                    isAnalyzingBody={isAnalyzingBodyTypography}
                    onChangeTypography={onChangeTypography}
                    onAnalyzeBodyWithAI={onAnalyzeBodyWithAI}
                    onApplyBodySuggestion={onApplyBodySuggestion}
                    compact
                    idPrefix={`stage-slide-${activeSlide.slideNumber}-body-typo`}
                  />

                  <EditorTypographyQuickControl
                    typography={typography}
                    aiPairings={aiPairings}
                    isAnalyzingTypography={isAnalyzingTypography}
                    onChangeTypography={onChangeTypography}
                    onAnalyzeWithAI={onAnalyzeTypographyWithAI}
                    onApplyPairing={onApplyFontPairing}
                    compact
                    hideBodyFont
                    idPrefix={`stage-slide-${activeSlide.slideNumber}-typo`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: GRADE COMPLETA (Overview of All Slides) */}
      {viewMode === 'grid' && (
        <div className="space-y-3 sm:space-y-4" data-testid="studio-grid-view">
          {/* Grid Utility Bar: Scannable Summary + Mobile Density Switcher + Add Slide */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="min-w-0 text-xs text-slate-400 truncate">
              <span className="font-mono font-semibold text-slate-200 tabular-nums">
                {slides.length} slides
              </span>
              <span className="mx-1.5 text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="sm:hidden">Toque na prévia para editar</span>
              <span className="hidden sm:inline">
                Visão panorâmica · {currentFormatSpec.ratioLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Mobile-only density switcher (2-col compact overview vs 1-col detailed cards) */}
              <div
                role="tablist"
                aria-label="Densidade da grade no celular"
                className="sm:hidden inline-flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-800 gap-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileGridDensity === 'compact'}
                  data-testid="grid-density-compact"
                  onClick={() => {
                    setMobileGridDensity('compact');
                    setExpandedGridCardId(null);
                  }}
                  className={`min-h-[38px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    mobileGridDensity === 'compact'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>2 col</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileGridDensity === 'detailed'}
                  data-testid="grid-density-detailed"
                  onClick={() => {
                    setMobileGridDensity('detailed');
                    setExpandedGridCardId(null);
                  }}
                  className={`min-h-[38px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    mobileGridDensity === 'detailed'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>1 col</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onAddSlide(slides[slides.length - 1]?.id)}
                data-testid="grid-btn-add-slide"
                className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-500/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo</span>
              </button>
            </div>
          </div>

          <div
            data-testid="studio-grid-container"
            data-mobile-density={mobileGridDensity}
            className={`grid sm:grid-cols-2 2xl:grid-cols-3 sm:gap-4 ${
              mobileGridDensity === 'compact'
                ? 'grid-cols-2 gap-2.5 items-start sm:items-stretch'
                : 'grid-cols-1 gap-3.5'
            }`}
          >
            {slides.map((slide, idx) => {
              const isSelected = slide.id === activeSlide.id;
              const isCompactMobile = mobileGridDensity === 'compact';
              const isActionsExpanded = expandedGridCardId === slide.id;
              const isInlineEditing = editingGridSlideId === slide.id;
              const canApplyPhotoToAll = Boolean(
                slide.customImageDataUrl &&
                  slide.customImageName &&
                  slides.length > 1 &&
                  countSlidesWithLocalImage(slides, slide.customImageDataUrl) < slides.length
              );

              const placementSpec = slide.textPlacement
                ? getTextPlacementZoneSpec(slide.textPlacement.zone)
                : null;
              const handleQuickCyclePlacement = () => {
                onUpdateSlidePlacement(slide.id, getNextQuickTextPlacement(slide.textPlacement));
              };

              return (
                <article
                  key={slide.id}
                  id={`slide-card-${slide.id}`}
                  className={`bg-slate-950 border rounded-2xl flex flex-col justify-between transition-colors ${
                    isCompactMobile
                      ? isInlineEditing
                        ? 'col-span-2 sm:col-span-1 p-3 gap-3 sm:p-3.5 sm:gap-3'
                        : 'p-2.5 gap-2 sm:p-3.5 sm:gap-3'
                      : 'p-3.5 gap-3'
                  } ${
                    isInlineEditing
                      ? 'border-amber-400 ring-1 ring-amber-400/35'
                      : isSelected
                      ? 'border-amber-400/70 ring-1 ring-amber-400/20'
                      : 'border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  {/* Hidden file input shared by mobile & desktop triggers */}
                  <input
                    ref={(el) => {
                      gridFileInputRefs.current[slide.id] = el;
                    }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) onUploadSlideImage(slide.id, file);
                    }}
                    className="hidden"
                  />

                  <div className={isCompactMobile ? 'space-y-2 sm:space-y-2.5' : 'space-y-2.5'}>
                    {/* Card Header: Direct quick actions for position & duplicate without opening editor */}
                    <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0 text-xs font-mono tabular-nums text-slate-400">
                        <span className="text-amber-400 font-semibold shrink-0">
                          {isCompactMobile ? (
                            <>
                              <span className="sm:hidden">
                                #{String(slide.slideNumber).padStart(2, '0')}
                              </span>
                              <span className="hidden sm:inline">
                                Slide {String(slide.slideNumber).padStart(2, '0')}
                              </span>
                            </>
                          ) : (
                            `Slide ${String(slide.slideNumber).padStart(2, '0')}`
                          )}
                        </span>
                        {placementSpec && (
                          <span
                            data-testid={`grid-card-placement-label-${slide.slideNumber}`}
                            className={`text-emerald-400 truncate ${
                              isCompactMobile ? 'hidden sm:inline' : 'inline'
                            }`}
                          >
                            · {placementSpec.shortLabel}
                          </span>
                        )}
                        {slide.customImageDataUrl && (
                          <span
                            className={`text-[11px] font-sans text-emerald-400/90 truncate ${
                              isCompactMobile ? 'sm:hidden' : 'hidden'
                            }`}
                          >
                            · Foto
                          </span>
                        )}
                      </div>

                      {/* Compact 2-col mobile header quick actions: Cycle text position + Duplicate */}
                      {isCompactMobile && (
                        <div className="flex sm:hidden items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={handleQuickCyclePlacement}
                            data-testid={`grid-compact-cycle-placement-${slide.slideNumber}`}
                            title={
                              placementSpec
                                ? `Posição: ${placementSpec.label} — toque para alternar`
                                : 'Alternar posição do texto'
                            }
                            aria-label={
                              placementSpec
                                ? `Alternar posição do texto do Slide ${slide.slideNumber} (atual: ${placementSpec.shortLabel})`
                                : `Alternar posição do texto do Slide ${slide.slideNumber}`
                            }
                            className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                              placementSpec
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                : 'bg-slate-900 text-slate-300 border-slate-800 active:text-emerald-300'
                            }`}
                          >
                            <Move className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDuplicateSlide(slide.id)}
                            data-testid={`grid-compact-duplicate-${slide.slideNumber}`}
                            title={`Duplicar Slide ${slide.slideNumber}`}
                            aria-label={`Duplicar Slide ${slide.slideNumber}`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-slate-900 text-slate-300 border border-slate-800 active:text-amber-300 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Full header actions: always visible on sm+, and on mobile when 1-col detailed */}
                      <div
                        className={`items-center gap-1 sm:gap-1.5 shrink-0 ${
                          isCompactMobile ? 'hidden sm:flex' : 'flex'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={handleQuickCyclePlacement}
                          data-testid={`grid-header-cycle-placement-${slide.slideNumber}`}
                          title={
                            placementSpec
                              ? `Posição do texto: ${placementSpec.label} — clique para alternar`
                              : 'Alternar posição do texto sem abrir o editor'
                          }
                          aria-label={
                            placementSpec
                              ? `Alternar posição do texto do Slide ${slide.slideNumber} (atual: ${placementSpec.shortLabel})`
                              : `Alternar posição do texto do Slide ${slide.slideNumber}`
                          }
                          className={`min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs sm:text-[11px] font-medium border transition-colors cursor-pointer ${
                            placementSpec
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                              : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-emerald-300 hover:border-emerald-500/40'
                          }`}
                        >
                          <Move className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
                          <span className="hidden xl:inline">Posição</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDuplicateSlide(slide.id)}
                          data-testid={`grid-header-duplicate-${slide.slideNumber}`}
                          title={`Duplicar Slide ${slide.slideNumber} rapidamente`}
                          aria-label={`Duplicar Slide ${slide.slideNumber} rapidamente`}
                          className="min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 text-slate-300 border border-slate-800 hover:text-amber-300 hover:border-amber-500/40 transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => gridFileInputRefs.current[slide.id]?.click()}
                          title="Trocar foto local deste slide"
                          className="min-h-[40px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 sm:px-2 py-1 rounded-lg text-xs sm:text-[11px] font-medium bg-slate-900 text-slate-300 border border-slate-800 hover:text-amber-300 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                          <span className="hidden sm:inline">Foto</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleInlineSlideEditor(slide.id)}
                          aria-expanded={isInlineEditing}
                          aria-controls={`grid-inline-editor-${slide.id}`}
                          data-testid={`grid-slide-edit-btn-${slide.slideNumber}`}
                          title={
                            isInlineEditing
                              ? `Fechar edição do Slide ${slide.slideNumber}`
                              : `Editar texto, posição, foto e estilo do Slide ${slide.slideNumber}`
                          }
                          className={`min-h-[40px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 sm:px-2.5 py-1 rounded-lg text-xs sm:text-[11px] font-semibold border transition-colors cursor-pointer ${
                            isInlineEditing
                              ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                              : 'bg-amber-400/15 text-amber-300 border-amber-500/40 hover:bg-amber-400 hover:text-slate-950'
                          }`}
                        >
                          {isInlineEditing ? (
                            <>
                              <X className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                              <span>Fechar</span>
                            </>
                          ) : (
                            <>
                              <Edit3 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                              <span>Editar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Interactive Slide Preview: tap canvas to open in Stage; toggle Specs to inspect metadata */}
                    <div
                      className={`w-full rounded-xl overflow-hidden ${
                        !isCompactMobile || isInlineEditing ? 'max-w-[300px] sm:max-w-none mx-auto' : ''
                      }`}
                    >
                      <CanvasSlideRenderer
                        slide={slide}
                        totalSlides={slides.length}
                        briefing={briefing}
                        typography={typography}
                        designPlan={designPlan}
                        previewScale={isCompactMobile && !isInlineEditing ? 0.55 : 0.7}
                        debounceMs={100}
                        showSafeZoneOverlay={showSafeZones}
                        showMetadataToggle
                        onUpdateSlideQrCode={onUpdateSlideQrCode}
                        onChangeTypography={onChangeTypography}
                        onCanvasClick={() => toggleInlineSlideEditor(slide.id)}
                        canvasClickLabel={`Editar Slide ${slide.slideNumber}: ${slide.headline}`}
                      />
                    </div>

                    {/* Concise editorial context caption for rapid scanning */}
                    {!isInlineEditing && (
                      <div className="px-0.5 space-y-0.5">
                        <p
                          className={`font-medium text-slate-200 leading-snug ${
                            isCompactMobile
                              ? 'text-[11px] sm:text-xs line-clamp-1'
                              : 'text-xs line-clamp-1'
                          }`}
                        >
                          {slide.headline || `Slide ${slide.slideNumber}`}
                        </p>
                        {isCompactMobile && placementSpec && (
                          <p
                            data-testid={`grid-compact-placement-label-${slide.slideNumber}`}
                            className="sm:hidden text-[10px] font-medium text-emerald-400 truncate"
                          >
                            Posição: {placementSpec.shortLabel}
                          </p>
                        )}
                        {!isCompactMobile && slide.body && (
                          <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-1">
                            {slide.body}
                          </p>
                        )}
                      </div>
                    )}

                    {/* RESTORED PER-SLIDE INLINE EDITOR (Texto · Posição · Foto · Estilo + Abrir no Palco) */}
                    {isInlineEditing && (
                      <div
                        id={`grid-inline-editor-${slide.id}`}
                        data-testid={`grid-slide-inline-editor-${slide.slideNumber}`}
                        className="mt-1 pt-3 border-t border-amber-400/35 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-amber-300">
                            Editando Slide {String(slide.slideNumber).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => openSlideInStage(slide.id, true)}
                            data-testid={`grid-slide-open-stage-${slide.slideNumber}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer"
                          >
                            <MonitorPlay className="w-3 h-3" />
                            <span>Abrir no Palco</span>
                          </button>
                        </div>

                        {/* 4 Inline Editor Sub-Tabs */}
                        <div
                          role="tablist"
                          aria-label={`Abas de edição do Slide ${slide.slideNumber}`}
                          className="grid grid-cols-4 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl"
                        >
                          {(
                            [
                              { id: 'text', label: 'Texto', icon: Type },
                              { id: 'position', label: 'Posição', icon: Move },
                              { id: 'photo', label: 'Foto', icon: ImageIcon },
                              { id: 'style', label: 'Estilo', icon: Palette },
                            ] as const
                          ).map(({ id, label, icon: Icon }) => {
                            const activeTab = gridEditorTab === id;
                            return (
                              <button
                                key={`grid-editor-tab-${slide.id}-${id}`}
                                type="button"
                                role="tab"
                                aria-selected={activeTab}
                                data-testid={`grid-inline-tab-${slide.slideNumber}-${id}`}
                                onClick={() => setGridEditorTab(id)}
                                className={`min-h-[34px] inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                  activeTab
                                    ? 'bg-amber-400 text-slate-950 font-semibold'
                                    : 'text-slate-400 hover:text-slate-100'
                                }`}
                              >
                                <Icon className="w-3 h-3 shrink-0" />
                                <span className="truncate">{label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {gridEditorTab === 'text' && (
                          <div className="space-y-2.5">
                            <div className="space-y-1">
                              <label
                                htmlFor={`grid-kicker-${slide.id}`}
                                className="text-[11px] font-medium text-slate-300 block"
                              >
                                Etiqueta Superior (Kicker)
                              </label>
                              <input
                                id={`grid-kicker-${slide.id}`}
                                type="text"
                                value={slide.kicker}
                                onChange={(e) =>
                                  onUpdateSlideText(slide.id, { kicker: e.target.value })
                                }
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`grid-headline-${slide.id}`}
                                className="text-[11px] font-medium text-slate-300 block"
                              >
                                Título do Slide
                              </label>
                              <textarea
                                id={`grid-headline-${slide.id}`}
                                rows={2}
                                value={slide.headline}
                                onChange={(e) =>
                                  onUpdateSlideText(slide.id, { headline: e.target.value })
                                }
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`grid-body-${slide.id}`}
                                className="text-[11px] font-medium text-slate-300 block"
                              >
                                Texto de Apoio
                              </label>
                              <textarea
                                id={`grid-body-${slide.id}`}
                                rows={3}
                                value={slide.body}
                                onChange={(e) =>
                                  onUpdateSlideText(slide.id, { body: e.target.value })
                                }
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            {slide.designTip && (
                              <p className="text-[11px] text-amber-300/90 bg-slate-900/70 border border-slate-800/80 rounded-lg px-2.5 py-2 leading-relaxed">
                                {slide.designTip}
                              </p>
                            )}
                          </div>
                        )}

                        {gridEditorTab === 'position' && (
                          <SlideTextPlacementControl
                            slideNumber={slide.slideNumber}
                            totalSlides={slides.length}
                            matchingSlidesCount={countSlidesMatchingPlacement(
                              slides,
                              slide.textPlacement
                            )}
                            placement={slide.textPlacement}
                            syncAllSlides={syncPlacementToAllSlides}
                            onToggleSyncAllSlides={onToggleSyncPlacementToAllSlides}
                            onChangePlacement={(next) => onUpdateSlidePlacement(slide.id, next)}
                            onApplyToAllSlides={onApplyPlacementToAllSlides}
                            idPrefix={`grid-inline-placement-${slide.id}`}
                          />
                        )}

                        {gridEditorTab === 'photo' && (
                          <SlideLocalImageControl
                            slideNumber={slide.slideNumber}
                            totalSlides={slides.length}
                            customImageDataUrl={slide.customImageDataUrl}
                            customImageName={slide.customImageName}
                            globalImageDataUrl={briefing.globalBackgroundImageDataUrl}
                            globalImageName={briefing.globalBackgroundImageName}
                            slidesSharingThisImageCount={countSlidesWithLocalImage(
                              slides,
                              slide.customImageDataUrl || briefing.globalBackgroundImageDataUrl
                            )}
                            applyUploadToAllSlides={applySlidePhotoToAll}
                            onToggleApplyUploadToAllSlides={onToggleApplySlidePhotoToAll}
                            onTriggerUpload={() => gridFileInputRefs.current[slide.id]?.click()}
                            onApplyImageToAllSlides={onApplyLocalImageToAllSlides}
                            onRemoveImageFromSlide={() =>
                              onClearLocalImageFromSlide(slide.id, slide.customImageDataUrl)
                            }
                            onRemoveImageFromAllSlides={onClearLocalImageFromAllSlides}
                          />
                        )}

                        {gridEditorTab === 'style' && (
                          <div className="space-y-3">
                            <BodyTypographyControl
                              typography={typography}
                              backgroundHex={activeBgHex}
                              accentHex={activeAccentHex}
                              sampleText={slide.body}
                              bodyAiSuggestions={bodyAiSuggestions}
                              isAnalyzingBody={isAnalyzingBodyTypography}
                              onChangeTypography={onChangeTypography}
                              onAnalyzeBodyWithAI={onAnalyzeBodyWithAI}
                              onApplyBodySuggestion={onApplyBodySuggestion}
                              compact
                              idPrefix={`grid-inline-body-typo-${slide.id}`}
                            />
                            <EditorTypographyQuickControl
                              typography={typography}
                              aiPairings={aiPairings}
                              isAnalyzingTypography={isAnalyzingTypography}
                              onChangeTypography={onChangeTypography}
                              onAnalyzeWithAI={onAnalyzeTypographyWithAI}
                              onApplyPairing={onApplyFontPairing}
                              compact
                              hideBodyFont
                              idPrefix={`grid-inline-typo-${slide.id}`}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* COMPACT MOBILE FOOTER (< sm when 2-col): thumb-friendly primary edit + progressive disclosure drawer */}
                  {isCompactMobile && (
                    <div className="sm:hidden space-y-2 pt-2 border-t border-slate-900">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleInlineSlideEditor(slide.id)}
                          aria-expanded={isInlineEditing}
                          data-testid={`grid-compact-edit-btn-${slide.slideNumber}`}
                          className={`flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            isInlineEditing
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-amber-400/15 text-amber-300 border-amber-500/40 active:bg-amber-400 active:text-slate-950'
                          }`}
                        >
                          {isInlineEditing ? (
                            <>
                              <X className="w-3.5 h-3.5 shrink-0" />
                              <span>Fechar</span>
                            </>
                          ) : (
                            <>
                              <Edit3 className="w-3.5 h-3.5 shrink-0" />
                              <span>Editar</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          aria-expanded={isActionsExpanded}
                          aria-label={
                            isActionsExpanded
                              ? `Fechar ações do Slide ${slide.slideNumber}`
                              : `Mais ações do Slide ${slide.slideNumber}`
                          }
                          data-testid={`grid-card-actions-toggle-${slide.slideNumber}`}
                          onClick={() =>
                            setExpandedGridCardId(isActionsExpanded ? null : slide.id)
                          }
                          className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                            isActionsExpanded
                              ? 'bg-slate-800 border-amber-400/50 text-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-amber-300'
                          }`}
                        >
                          {isActionsExpanded ? (
                            <X className="w-4 h-4" />
                          ) : (
                            <MoreHorizontal className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {isActionsExpanded && (
                        <div
                          data-testid={`grid-card-actions-drawer-${slide.slideNumber}`}
                          className="pt-2 border-t border-slate-800/80 space-y-1.5"
                        >
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMoveSlide(slide.id, 'prev')}
                              aria-label={`Mover Slide ${slide.slideNumber} para esquerda`}
                              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Antes</span>
                            </button>

                            <button
                              type="button"
                              disabled={idx >= slides.length - 1}
                              onClick={() => onMoveSlide(slide.id, 'next')}
                              aria-label={`Mover Slide ${slide.slideNumber} para direita`}
                              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Depois</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => gridFileInputRefs.current[slide.id]?.click()}
                              aria-label={`Trocar foto do Slide ${slide.slideNumber}`}
                              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Foto</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDuplicateSlide(slide.id)}
                              aria-label={`Duplicar Slide ${slide.slideNumber}`}
                              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Copiar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDownloadSingleSlide(slide.slideNumber, slide.id)}
                              aria-label={`Baixar Slide ${slide.slideNumber}`}
                              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 border border-slate-800 text-amber-300 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Baixar</span>
                            </button>

                            {canDeleteSlide && (
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedGridCardId(null);
                                  onDeleteSlide(slide.id);
                                }}
                                aria-label={`Excluir Slide ${slide.slideNumber}`}
                                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg bg-slate-900 border border-slate-800 text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Excluir</span>
                              </button>
                            )}
                          </div>

                          {canApplyPhotoToAll && (
                            <button
                              type="button"
                              onClick={() =>
                                onApplyLocalImageToAllSlides(
                                  slide.customImageDataUrl!,
                                  slide.customImageName!
                                )
                              }
                              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-pointer"
                            >
                              <CopyCheck className="w-3.5 h-3.5" />
                              <span>Aplicar foto em todos</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* DETAILED MOBILE (1-col) & DESKTOP (sm+) FOOTER */}
                  <div
                    className={`pt-2.5 border-t border-slate-900 flex-wrap items-center justify-between gap-2 ${
                      isCompactMobile ? 'hidden sm:flex' : 'flex'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 sm:gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveSlide(slide.id, 'prev')}
                        aria-label={`Mover Slide ${slide.slideNumber} para esquerda`}
                        className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx >= slides.length - 1}
                        onClick={() => onMoveSlide(slide.id, 'next')}
                        aria-label={`Mover Slide ${slide.slideNumber} para direita`}
                        className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-amber-300 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateSlide(slide.id)}
                        aria-label={`Duplicar Slide ${slide.slideNumber}`}
                        className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-amber-300 cursor-pointer"
                      >
                        <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      {canDeleteSlide && (
                        <button
                          type="button"
                          onClick={() => onDeleteSlide(slide.id)}
                          aria-label={`Excluir Slide ${slide.slideNumber}`}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canApplyPhotoToAll && (
                        <button
                          type="button"
                          onClick={() =>
                            onApplyLocalImageToAllSlides(
                              slide.customImageDataUrl!,
                              slide.customImageName!
                            )
                          }
                          title="Aplicar esta foto local a todos os slides"
                          className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1 px-2.5 sm:px-2 py-1 rounded-lg text-xs sm:text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-400 hover:text-slate-950 cursor-pointer"
                        >
                          <CopyCheck className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                          <span>Todos</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDownloadSingleSlide(slide.slideNumber, slide.id)}
                        className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 sm:px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 text-amber-300 border border-slate-800 hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Baixar</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Append New Slide Card at the end of the grid */}
            <button
              type="button"
              onClick={() => onAddSlide(slides[slides.length - 1]?.id)}
              className={`rounded-2xl border border-dashed border-slate-800 hover:border-amber-400/60 bg-slate-950/50 hover:bg-slate-950 text-slate-400 hover:text-amber-300 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer ${
                mobileGridDensity === 'compact'
                  ? 'min-h-[160px] p-4 sm:min-h-[220px]'
                  : 'min-h-[104px] p-5 sm:min-h-[220px]'
              }`}
            >
              <span className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </span>
              <span className="text-xs font-semibold">Adicionar novo slide</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW MODE 3: SIMULADOR DE FEED (Mobile Social Swipe Preview + Live Caption) */}
      {viewMode === 'swipe' && (
        <div
          data-testid="feed-swipe-simulator"
          className="max-w-md mx-auto bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
        >
          {/* Simulated Social Post Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-xs font-bold text-amber-300 shrink-0">
                {(briefing.profileHandle || '@M').replace('@', '').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-100 truncate">
                  {briefing.profileHandle || '@maestrosdaia'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {currentPlatformSpec.name.split('(')[0].trim()} · {currentFormatSpec.ratioLabel}
                </div>
              </div>
            </div>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-900 border border-slate-800 rounded-md px-2 py-0.5 tabular-nums">
              {activeIndex + 1}/{slides.length}
            </span>
          </div>

          {/* Swipeable Slide Viewport */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative bg-slate-950"
          >
            <CanvasSlideRenderer
              slide={activeSlide}
              totalSlides={slides.length}
              briefing={briefing}
              typography={typography}
              designPlan={designPlan}
              previewScale={1}
              debounceMs={70}
              showSafeZoneOverlay={showSafeZones}
              onUpdateSlideQrCode={onUpdateSlideQrCode}
              onChangeTypography={onChangeTypography}
            />

            {activeIndex > 0 && (
              <button
                type="button"
                onClick={() => goToIndex(activeIndex - 1)}
                aria-label="Slide anterior no simulador"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/80 border border-slate-700 text-slate-100 hover:bg-slate-900 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {activeIndex < slides.length - 1 && (
              <button
                type="button"
                onClick={() => goToIndex(activeIndex + 1)}
                aria-label="Próximo slide no simulador"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/80 border border-slate-700 text-slate-100 hover:bg-slate-900 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Simulated Social Interaction Bar & Pagination Dots */}
          <div className="px-4 py-3 space-y-2.5 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5 text-slate-300" aria-hidden="true">
                <Heart className="w-5 h-5" />
                <MessageCircle className="w-5 h-5" />
                <Send className="w-5 h-5" />
              </div>

              <div className="flex items-center gap-1.5" role="tablist" aria-label="Paginação dos slides">
                {slides.map((s, idx) => (
                  <button
                    key={`dot-${s.id}`}
                    type="button"
                    aria-label={`Ir para slide ${idx + 1}`}
                    onClick={() => goToIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex ? 'w-5 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>

              <Bookmark className="w-5 h-5 text-slate-300" aria-hidden="true" />
            </div>

            {/* Live Caption Preview */}
            <div className="space-y-1.5 text-xs">
              <p className="text-slate-200 whitespace-pre-line leading-relaxed line-clamp-5">
                <span className="font-semibold text-slate-100 mr-1.5">
                  {briefing.profileHandle || '@maestrosdaia'}
                </span>
                {carouselResult.caption}
              </p>
              <p className="text-[11px] text-amber-400/90 font-mono leading-relaxed">
                {carouselResult.hashtags.join(' ')}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onCopyCaption}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-amber-300 border border-slate-800 hover:bg-slate-800 cursor-pointer"
              >
                {copiedCaption ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Legenda Copiada!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Legenda</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => openSlideInStage(activeSlide.id, true)}
                className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar este Slide</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isPresentingFullscreen && (
        <FullscreenCarouselPresenter
          slides={slides}
          activeSlideId={activeSlide.id}
          briefing={briefing}
          typography={typography}
          designPlan={designPlan}
          showSafeZones={showSafeZones}
          onSelectSlideId={onSelectSlideId}
          onClose={() => setIsPresentingFullscreen(false)}
          onDownloadSingleSlide={onDownloadSingleSlide}
          onSpeakText={onSpeakText}
        />
      )}
    </section>
  );
};
