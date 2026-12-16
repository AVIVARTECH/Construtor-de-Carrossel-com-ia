import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Share2,
  Download,
  FolderArchive,
  FileText,
  ExternalLink,
  CheckCircle2,
  Copy,
  Check,
  Sparkles,
  Layers,
  Image as ImageIcon,
  Globe,
  MessageCircle,
  Send,
  Bookmark,
  Play,
  Briefcase,
  Camera,
  AtSign,
  Hash,
  Search,
} from 'lucide-react';
import {
  IMAGE_FORMATS,
  getImageFormatSpec,
  type CarouselBriefing,
  type ImageFormatId,
  type PlatformId,
  type SlideItem,
} from '../utils/carouselLogic';
import type { TypographySettings } from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import {
  EXPORT_FILE_FORMATS,
  SOCIAL_SHARE_PROFILES,
  buildFullCaptionText,
  executeSmartSocialShareOrExport,
  getExportFormatSpec,
  getSocialShareProfile,
  supportsNativeMultiFileShare,
  type ExportDeliveryMode,
  type ExportFileFormatId,
  type ExportResolutionScale,
  type SocialShareExecutionOutcome,
} from '../utils/socialShareLogic';
import { PublishQaAndLearningPanel } from './PublishQaAndLearningPanel';

interface SocialShareExportPanelProps {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  title: string;
  caption: string;
  hashtags: string[];
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  selectedSlideNumber?: number | null;
  shareTriggerNonce?: number;
  onNotify: (message: string) => void;
}

function PlatformIcon({ platformId, className = 'w-4 h-4' }: { platformId: PlatformId; className?: string }) {
  switch (platformId) {
    case 'instagram':
      return <Camera className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'linkedin':
      return <Briefcase className={className} />;
    case 'tiktok':
      return <Play className={className} />;
    case 'pinterest':
      return <Bookmark className={className} />;
    case 'youtube':
      return <Play className={className} />;
    case 'facebook':
      return <Share2 className={className} />;
    case 'threads':
      return <AtSign className={className} />;
    case 'x_twitter':
      return <Hash className={className} />;
    case 'google':
      return <Search className={className} />;
    case 'website':
      return <Globe className={className} />;
  }
}

export const SocialShareExportPanel: React.FC<SocialShareExportPanelProps> = ({
  briefing,
  slides,
  title,
  caption,
  hashtags,
  typography,
  designPlan,
  selectedSlideNumber = null,
  shareTriggerNonce = 0,
  onNotify,
}) => {
  const [targetPlatform, setTargetPlatform] = useState<PlatformId>(briefing.platform);
  const [targetFormat, setTargetFormat] = useState<ImageFormatId>(() =>
    getSocialShareProfile(briefing.platform).recommendedFormat
  );
  const [exportType, setExportType] = useState<ExportFileFormatId>(() =>
    getSocialShareProfile(briefing.platform).recommendedExportType
  );
  const [resolutionScale, setResolutionScale] = useState<ExportResolutionScale>(1);
  const [scopeMode, setScopeMode] = useState<'all' | 'single'>('all');
  const [activeSlideNumber, setActiveSlideNumber] = useState<number>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<SocialShareExecutionOutcome | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedCaptionQuick, setCopiedCaptionQuick] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Sync default platform when user updates the main briefing platform
  useEffect(() => {
    const profile = getSocialShareProfile(briefing.platform);
    setTargetPlatform(briefing.platform);
    setTargetFormat(profile.recommendedFormat);
    setExportType(profile.recommendedExportType);
  }, [briefing.platform]);

  // Sync scope when user clicks "Compartilhar" on a slide card or "Compartilhar nas Redes" in header
  useEffect(() => {
    if (selectedSlideNumber && selectedSlideNumber >= 1 && selectedSlideNumber <= slides.length) {
      setScopeMode('single');
      setActiveSlideNumber(selectedSlideNumber);
    } else if (shareTriggerNonce > 0 && selectedSlideNumber === null) {
      setScopeMode('all');
    }
  }, [selectedSlideNumber, shareTriggerNonce, slides.length]);

  // Clamp active slide number if slide count decreases
  useEffect(() => {
    if (activeSlideNumber > slides.length && slides.length > 0) {
      setActiveSlideNumber(1);
    }
  }, [activeSlideNumber, slides.length]);

  const activeProfile = useMemo(() => getSocialShareProfile(targetPlatform), [targetPlatform]);
  const activeFormatSpec = useMemo(() => getImageFormatSpec(targetFormat), [targetFormat]);
  const activeExportSpec = useMemo(() => getExportFormatSpec(exportType), [exportType]);
  const nativeShareAvailable = useMemo(() => supportsNativeMultiFileShare(), []);

  const slidesToExport = useMemo(() => {
    if (scopeMode === 'single') {
      const found = slides.find((s) => s.slideNumber === activeSlideNumber);
      return found ? [found] : slides.slice(0, 1);
    }
    return slides;
  }, [scopeMode, slides, activeSlideNumber]);

  const outputPixelWidth = activeFormatSpec.width * resolutionScale;
  const outputPixelHeight = activeFormatSpec.height * resolutionScale;
  const willAdaptAspectRatio = targetFormat !== briefing.imageFormat;

  const handleSelectNetwork = (platformId: PlatformId) => {
    const profile = getSocialShareProfile(platformId);
    setTargetPlatform(platformId);
    setTargetFormat(profile.recommendedFormat);
    setExportType(profile.recommendedExportType);
    setErrorMessage(null);
  };

  const runShareOrExport = async (
    deliveryMode: ExportDeliveryMode,
    overridePlatform?: PlatformId
  ) => {
    if (slidesToExport.length === 0 || isProcessing) return;

    const chosenPlatform = overridePlatform || targetPlatform;
    const chosenProfile = getSocialShareProfile(chosenPlatform);
    const chosenFormat = overridePlatform ? chosenProfile.recommendedFormat : targetFormat;
    const chosenExportType = overridePlatform ? chosenProfile.recommendedExportType : exportType;

    if (overridePlatform) {
      setTargetPlatform(chosenPlatform);
      setTargetFormat(chosenFormat);
      setExportType(chosenExportType);
    }

    const fmtSpec = getImageFormatSpec(chosenFormat);
    const expSpec = getExportFormatSpec(chosenExportType);

    setIsProcessing(true);
    setErrorMessage(null);
    setProcessingLabel(
      `Renderizando slide 1 de ${slidesToExport.length} em ${fmtSpec.width * resolutionScale}×${fmtSpec.height * resolutionScale}px (${expSpec.shortLabel})...`
    );

    try {
      const outcome = await executeSmartSocialShareOrExport({
        slides: slidesToExport,
        totalSlides: slides.length,
        briefing,
        typography,
        designPlan,
        title,
        caption,
        hashtags,
        platformId: chosenPlatform,
        formatId: chosenFormat,
        exportType: chosenExportType,
        resolutionScale,
        deliveryMode,
        onProgress: (current, total) => {
          setProcessingLabel(
            `Renderizando slide ${current} de ${total} em ${fmtSpec.width * resolutionScale}×${fmtSpec.height * resolutionScale}px (${expSpec.shortLabel})...`
          );
        },
      });
      setLastOutcome(outcome);
      onNotify(outcome.message);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Não foi possível concluir a exportação de alta qualidade agora. Tente novamente.';
      setErrorMessage(msg);
      onNotify(msg);
    } finally {
      setIsProcessing(false);
      setProcessingLabel(null);
    }
  };

  const handleQuickCopyCaption = async () => {
    const fullText = buildFullCaptionText(caption, hashtags);
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedCaptionQuick(true);
      onNotify('Legenda e hashtags copiadas para colar direto na rede social!');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCaptionQuick(false);
        copyTimerRef.current = null;
      }, 2500);
    } catch {
      onNotify('Não foi possível copiar automaticamente. Copie a legenda na seção 4.');
    }
  };

  return (
    <section
      id="compartilhar"
      aria-labelledby="compartilhar-heading"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-6 space-y-5 overflow-hidden"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">Compartilhamento &amp; Exportação Inteligente</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{SOCIAL_SHARE_PROFILES.length} redes suportadas</span>
            <span aria-hidden="true">·</span>
            <span>PNG · JPEG 95% · WebP HD · PDF Carrossel</span>
          </div>
          <h2 id="compartilhar-heading" className="text-xl font-bold text-slate-100">
            Compartilhar Carrossel Direto nas Redes Sociais
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
            Compartilhe o carrossel inteiro de uma única vez ou exporte slides individuais já adaptados à proporção exata de cada rede social — re-renderizados nativamente sem cortes, com legenda copiada e alta fidelidade.
          </p>
        </div>

        {/* Scope Switcher: Full Carousel vs Individual Slide */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end min-w-0">
          <div
            role="group"
            aria-label="Escopo de exportação e compartilhamento"
            className="inline-flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg max-w-full"
          >
            <button
              type="button"
              onClick={() => setScopeMode('all')}
              aria-pressed={scopeMode === 'all'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                scopeMode === 'all'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Carrossel Inteiro ({slides.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('single')}
              aria-pressed={scopeMode === 'single'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                scopeMode === 'single'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Slide Individual</span>
            </button>
          </div>
        </div>
      </div>

      {/* Individual Slide Picker when Single Slide mode is active */}
      {scopeMode === 'single' && (
        <div className="flex flex-wrap items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-lg p-3">
          <span className="text-xs text-slate-400 mr-1">Escolha o slide para exportar/compartilhar:</span>
          {slides.map((slide) => {
            const isSelected = slide.slideNumber === activeSlideNumber;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlideNumber(slide.slideNumber)}
                aria-pressed={isSelected}
                className={`px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
                }`}
              >
                Slide {String(slide.slideNumber).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      )}

      {/* 11 Supported Social Networks Grid — click to configure or 1-click direct share */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            1. Escolha a Rede Social de Destino (adaptação automática de formato e resolução)
          </span>
          <span className="text-slate-400">
            {nativeShareAvailable
              ? 'Compartilhamento nativo multi-arquivos disponível neste dispositivo'
              : 'Gera pacote pronto + legenda copiada + atalho direto para publicar'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {SOCIAL_SHARE_PROFILES.map((profile) => {
            const isActive = profile.platformId === targetPlatform;
            const recRatio = getImageFormatSpec(profile.recommendedFormat).ratioLabel.split('·')[0].trim();
            const recExport = getExportFormatSpec(profile.recommendedExportType).shortLabel;
            return (
              <div
                key={profile.platformId}
                className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                  isActive
                    ? 'bg-amber-500/10 border-amber-400/70'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectNetwork(profile.platformId)}
                  className="text-left space-y-1 cursor-pointer w-full"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={
                          isActive ? 'text-amber-400 shrink-0' : 'text-slate-400 shrink-0'
                        }
                      >
                        <PlatformIcon platformId={profile.platformId} className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {profile.shortName}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-amber-400/90 shrink-0">
                      {recRatio} · {recExport}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                    {profile.nativeCarouselNote}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => runShareOrExport('smart_share', profile.platformId)}
                  disabled={isProcessing || slides.length === 0}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    isActive
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'bg-slate-900 text-slate-200 border border-slate-800 hover:border-amber-400/60 hover:text-amber-300'
                  }`}
                >
                  <Send className="w-3 h-3 shrink-0" />
                  <span>
                    {scopeMode === 'all'
                      ? `Compartilhar no ${profile.shortName}`
                      : `Enviar Slide ${String(activeSlideNumber).padStart(2, '0')}`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Smart Format, Ratio & Ultra-HD Resolution Studio Bar */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-100">
                2. Configuração Inteligente para {activeProfile.fullName}
              </span>
              {willAdaptAspectRatio && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-emerald-400 font-medium">
                    Adaptação automática de proporção sem corte
                  </span>
                </>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              {activeProfile.publishStepHint}
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-amber-400 shrink-0">
            Saída: {outputPixelWidth}×{outputPixelHeight}px · {activeExportSpec.shortLabel}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* File Format Selector: PNG / JPEG / WebP / PDF */}
          <div className="lg:col-span-5 space-y-2">
            <div className="text-[11px] font-medium text-slate-300">
              Formato de Exportação de Alta Fidelidade
            </div>
            <div className="grid grid-cols-2 gap-2">
              {EXPORT_FILE_FORMATS.map((fmt) => {
                const selected = exportType === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setExportType(fmt.id)}
                    aria-pressed={selected}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-0.5 ${
                      selected
                        ? 'bg-amber-500/15 border-amber-400/70 text-slate-100'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                      <span>{fmt.shortLabel}</span>
                      {activeProfile.recommendedExportType === fmt.id && (
                        <span className="text-[10px] font-normal text-amber-400">Ideal</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug line-clamp-2">
                      {fmt.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aspect Ratio Adaptation Selector */}
          <div className="lg:col-span-4 space-y-2">
            <label
              htmlFor="smart-share-aspect-select"
              className="block text-[11px] font-medium text-slate-300"
            >
              Proporção &amp; Dimensões da Rede
            </label>
            <select
              id="smart-share-aspect-select"
              value={targetFormat}
              onChange={(e) => setTargetFormat(e.target.value as ImageFormatId)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {IMAGE_FORMATS.map((fmt) => (
                <option key={fmt.id} value={fmt.id}>
                  {fmt.name} — {fmt.ratioLabel}
                  {fmt.id === activeProfile.recommendedFormat ? ' (Recomendado)' : ''}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[activeProfile.recommendedFormat, ...activeProfile.alternateFormats]
                .filter((id, idx, arr) => arr.indexOf(id) === idx)
                .map((fmtId) => {
                  const spec = getImageFormatSpec(fmtId);
                  const shortRatio = spec.ratioLabel.split('·')[0].trim();
                  const selected = targetFormat === fmtId;
                  return (
                    <button
                      key={fmtId}
                      type="button"
                      onClick={() => setTargetFormat(fmtId)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {shortRatio}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Resolution Scale Selector: 1x Studio vs 2x Ultra HD Retina */}
          <div className="lg:col-span-3 space-y-2">
            <div className="text-[11px] font-medium text-slate-300">
              Nitidez &amp; Fidelidade de Pixels
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setResolutionScale(1)}
                aria-pressed={resolutionScale === 1}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  resolutionScale === 1
                    ? 'bg-amber-500/15 border-amber-400/70'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold text-slate-100">
                  1× Estúdio ({activeFormatSpec.width}×{activeFormatSpec.height}px)
                </div>
                <div className="text-[10px] text-slate-400">
                  Padrão nativo rápido para redes sociais
                </div>
              </button>
              <button
                type="button"
                onClick={() => setResolutionScale(2)}
                aria-pressed={resolutionScale === 2}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  resolutionScale === 2
                    ? 'bg-amber-500/15 border-amber-400/70'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold text-slate-100">
                  2× Ultra HD ({activeFormatSpec.width * 2}×{activeFormatSpec.height * 2}px)
                </div>
                <div className="text-[10px] text-slate-400">
                  Retina 4K máxima nitidez p/ zoom e impressão
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => runShareOrExport('smart_share')}
            disabled={isProcessing || slidesToExport.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer w-full sm:w-auto"
          >
            <Share2 className={`w-4 h-4 shrink-0 ${isProcessing ? 'animate-pulse' : ''}`} />
            <span>
              {isProcessing
                ? 'Preparando Compartilhamento...'
                : scopeMode === 'all'
                ? `Compartilhar Carrossel Inteiro no ${activeProfile.shortName} (${activeExportSpec.shortLabel})`
                : `Compartilhar Slide ${String(activeSlideNumber).padStart(2, '0')} no ${activeProfile.shortName}`}
            </span>
          </button>

          {exportType !== 'pdf' && scopeMode === 'all' && (
            <button
              type="button"
              onClick={() => runShareOrExport('zip_bundle')}
              disabled={isProcessing || slidesToExport.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-slate-900 text-slate-100 border border-slate-700 hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer w-full sm:w-auto"
            >
              <FolderArchive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Baixar Pacote .ZIP ({activeExportSpec.shortLabel})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => runShareOrExport('direct_files')}
            disabled={isProcessing || slidesToExport.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-slate-900 text-slate-100 border border-slate-700 hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer w-full sm:w-auto"
          >
            {exportType === 'pdf' ? (
              <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span>
              {exportType === 'pdf'
                ? 'Baixar PDF Carrossel'
                : scopeMode === 'all'
                ? `Baixar ${slidesToExport.length} Arquivos (${activeExportSpec.shortLabel})`
                : `Baixar Slide ${String(activeSlideNumber).padStart(2, '0')} (${activeExportSpec.shortLabel})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleQuickCopyCaption}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-medium bg-slate-950 text-amber-300 border border-slate-800 hover:border-slate-700 hover:bg-slate-900 transition-colors cursor-pointer w-full sm:w-auto"
          >
            {copiedCaptionQuick ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-emerald-300">Legenda Copiada</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Copiar Legenda + Hashtags</span>
              </>
            )}
          </button>
        </div>

        {/* Live Export Progress */}
        {processingLabel && (
          <div
            role="status"
            className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3.5 py-2.5"
          >
            <Sparkles className="w-4 h-4 animate-spin shrink-0" />
            <span className="font-mono tabular-nums">{processingLabel}</span>
          </div>
        )}

        {/* Error Feedback */}
        {errorMessage && (
          <div
            role="alert"
            className="text-xs text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-lg px-3.5 py-2.5"
          >
            {errorMessage}
          </div>
        )}

        {/* Post-Share Outcome Banner + Direct Network Link */}
        {lastOutcome && !processingLabel && (
          <div
            role="status"
            className="bg-emerald-500/10 border border-emerald-500/35 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-emerald-100 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <div className="font-semibold text-emerald-300">{lastOutcome.message}</div>
                <div className="text-[11px] text-emerald-100/80 font-mono tabular-nums">
                  {lastOutcome.filesCount}{' '}
                  {lastOutcome.filesCount === 1 ? 'slide' : 'slides'} · {lastOutcome.width}×
                  {lastOutcome.height}px · {lastOutcome.totalSizeLabel}
                  {lastOutcome.captionCopied ? ' · Legenda pronta na área de transferência' : ''}
                </div>
              </div>
            </div>

            {lastOutcome.composerUrl && (
              <a
                href={lastOutcome.composerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors shrink-0"
              >
                <span>{lastOutcome.composerLabel}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>
        )}

        {/* Phase 6 Visual/Export QA & Phase 9 Reversible Publication Learning */}
        <PublishQaAndLearningPanel
          briefing={briefing}
          slides={slidesToExport}
          title={title}
          typography={typography}
          targetPlatform={targetPlatform}
          targetFormat={targetFormat}
          exportType={exportType}
          resolutionScale={resolutionScale}
          onNotify={onNotify}
        />
      </div>
    </section>
  );
};
