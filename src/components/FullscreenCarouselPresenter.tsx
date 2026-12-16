import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  FileText,
  Download,
  Volume2,
} from 'lucide-react';
import {
  getImageFormatSpec,
  getPlatformSpec,
  type CarouselBriefing,
  type SlideItem,
} from '../utils/carouselLogic';
import type { TypographySettings } from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import { CanvasSlideRenderer } from './CanvasSlideRenderer';

interface FullscreenCarouselPresenterProps {
  slides: SlideItem[];
  activeSlideId: string;
  briefing: CarouselBriefing;
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  showSafeZones: boolean;
  onSelectSlideId: (slideId: string) => void;
  onClose: () => void;
  onDownloadSingleSlide: (slideNumber: number, slideId: string) => void;
  onSpeakText?: (text: string) => void;
}

const AUTOPLAY_INTERVAL_MS = 5000;

export const FullscreenCarouselPresenter: React.FC<FullscreenCarouselPresenterProps> = ({
  slides,
  activeSlideId,
  briefing,
  typography,
  designPlan,
  showSafeZones,
  onSelectSlideId,
  onClose,
  onDownloadSingleSlide,
  onSpeakText,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const activeIndex = Math.max(
    0,
    slides.findIndex((s) => s.id === activeSlideId)
  );
  const activeSlide = slides[activeIndex] || slides[0];
  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const platformSpec = getPlatformSpec(briefing.platform);

  const goToIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, index));
      if (slides[clamped]) {
        onSelectSlideId(slides[clamped].id);
      }
    },
    [slides, onSelectSlideId]
  );

  const goPrev = useCallback(() => {
    if (activeIndex > 0) {
      goToIndex(activeIndex - 1);
    }
  }, [activeIndex, goToIndex]);

  const goNext = useCallback(() => {
    if (activeIndex < slides.length - 1) {
      goToIndex(activeIndex + 1);
    }
  }, [activeIndex, slides.length, goToIndex]);

  const handleClose = useCallback(() => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  const handleToggleNativeFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  }, []);

  // Lock page scroll while presenting
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Track native Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard navigation (capture phase so parent window listeners do not double-trigger)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        setIsAutoPlaying(false);
        goNext();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        e.stopPropagation();
        setIsAutoPlaying(false);
        goPrev();
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        e.stopPropagation();
        setIsAutoPlaying(false);
        goToIndex(0);
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        e.stopPropagation();
        setIsAutoPlaying(false);
        goToIndex(slides.length - 1);
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        e.stopPropagation();
        setIsAutoPlaying((prev) => !prev);
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        e.stopPropagation();
        setShowNotes((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [goNext, goPrev, goToIndex, handleClose, slides.length]);

  // Autoplay timer
  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      if (activeIndex >= slides.length - 1) {
        setIsAutoPlaying(false);
      } else {
        goToIndex(activeIndex + 1);
      }
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, activeIndex, slides.length, goToIndex]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 45) {
      setIsAutoPlaying(false);
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  if (!activeSlide) return null;

  const aspectRatioNumeric = formatSpec.width / formatSpec.height;
  const progressPercent = slides.length > 0 ? ((activeIndex + 1) / slides.length) * 100 : 100;
  const canUseNativeFullscreen =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Apresentação em tela cheia — Slide ${activeSlide.slideNumber} de ${slides.length}`}
      data-testid="fullscreen-presentation-overlay"
      className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-xl flex flex-col justify-between select-none"
    >
      {/* Top Progress Hairline */}
      <div className="w-full h-0.5 bg-slate-900 shrink-0 overflow-hidden">
        <div
          className="h-full bg-amber-400 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Top Presenter Header */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-6 py-2.5 sm:py-3 border-b border-slate-800/80 bg-slate-950/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            data-testid="presentation-slide-counter"
            className="font-mono text-xs sm:text-sm font-bold text-amber-400 tabular-nums shrink-0"
          >
            {String(activeSlide.slideNumber).padStart(2, '0')} /{' '}
            {String(slides.length).padStart(2, '0')}
          </span>
          <span className="text-slate-700" aria-hidden="true">
            ·
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
              {activeSlide.headline || briefing.theme}
            </p>
            <p className="hidden sm:block text-[11px] text-slate-400 truncate">
              {platformSpec.name.split('(')[0].trim()} · {formatSpec.ratioLabel} ·{' '}
              {formatSpec.width}×{formatSpec.height}px
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!isAutoPlaying && activeIndex >= slides.length - 1) {
                goToIndex(0);
              }
              setIsAutoPlaying((prev) => !prev);
            }}
            data-testid="presentation-toggle-autoplay"
            title={isAutoPlaying ? 'Pausar reprodução automática (P)' : 'Reproduzir slides automaticamente (P)'}
            aria-pressed={isAutoPlaying}
            className={`min-h-[40px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              isAutoPlaying
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-700'
            }`}
          >
            {isAutoPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{isAutoPlaying ? 'Pausar' : 'Auto'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((prev) => !prev)}
            data-testid="presentation-toggle-notes"
            title="Mostrar ou ocultar roteiro e notas do slide (N)"
            aria-pressed={showNotes}
            className={`min-h-[40px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
              showNotes
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Notas</span>
          </button>

          {onSpeakText && (
            <button
              type="button"
              onClick={() =>
                onSpeakText(
                  `${activeSlide.kicker ? activeSlide.kicker + '. ' : ''}${activeSlide.headline}. ${activeSlide.body}`
                )
              }
              title="Ouvir narração deste slide"
              aria-label="Ouvir narração deste slide"
              className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-slate-900 text-slate-300 border border-slate-800 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onDownloadSingleSlide(activeSlide.slideNumber, activeSlide.id)}
            title={`Baixar Slide ${activeSlide.slideNumber} em PNG`}
            aria-label={`Baixar Slide ${activeSlide.slideNumber}`}
            className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-slate-900 text-slate-300 border border-slate-800 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          {canUseNativeFullscreen && (
            <button
              type="button"
              onClick={handleToggleNativeFullscreen}
              title={isNativeFullscreen ? 'Sair da tela cheia do navegador' : 'Expandir para tela cheia do monitor'}
              aria-label={isNativeFullscreen ? 'Sair da tela cheia do navegador' : 'Expandir para tela cheia do monitor'}
              className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-slate-900 text-slate-300 border border-slate-800 hover:text-amber-300 hover:border-slate-700 cursor-pointer"
            >
              {isNativeFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            data-testid="presentation-close-btn"
            aria-label="Fechar modo de apresentação"
            className="min-h-[40px] min-w-[40px] sm:min-h-[38px] sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800 hover:text-white text-xs font-semibold cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Fechar</span>
          </button>
        </div>
      </header>

      {/* Main Presentation Stage */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 min-h-0 relative flex items-center justify-center px-3 sm:px-14 py-3 sm:py-5 overflow-hidden"
      >
        {/* Desktop Floating Left Arrow */}
        <button
          type="button"
          disabled={activeIndex === 0}
          onClick={() => {
            setIsAutoPlaying(false);
            goPrev();
          }}
          data-testid="presentation-prev-side"
          aria-label="Slide anterior"
          className="hidden sm:inline-flex absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-slate-900/90 border border-slate-700 text-slate-100 hover:border-amber-400 hover:text-amber-300 disabled:opacity-25 items-center justify-center transition-colors cursor-pointer shadow-xl"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Centered Responsive Slide Frame + Optional Notes Side Panel */}
        <div className="w-full h-full flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-6 min-h-0">
          <div
            className="relative mx-auto flex items-center justify-center shrink-0 transition-all duration-200"
            style={{
              width: `min(100%, ${showNotes ? '520px' : '960px'}, calc((100dvh - ${
                showNotes ? 260 : 168
              }px) * ${aspectRatioNumeric}))`,
            }}
          >
            <CanvasSlideRenderer
              slide={activeSlide}
              totalSlides={slides.length}
              briefing={briefing}
              typography={typography}
              designPlan={designPlan}
              previewScale={1}
              debounceMs={40}
              showSafeZoneOverlay={showSafeZones}
              showMetadataToggle={false}
              className="shadow-2xl shadow-black/60 border-slate-800/90"
            />
          </div>

          {showNotes && (
            <aside
              data-testid="presentation-notes-panel"
              className="w-full max-w-md lg:w-80 lg:max-h-[70dvh] overflow-y-auto bg-slate-900/95 border border-slate-800 rounded-2xl p-4 space-y-3 text-left shrink-0"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <span className="text-xs font-semibold text-amber-400">
                  Notas do Slide {String(activeSlide.slideNumber).padStart(2, '0')}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {activeSlide.kicker || 'Editorial'}
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-100 leading-snug">
                  {activeSlide.headline}
                </h3>
                {activeSlide.body && (
                  <p className="text-xs text-slate-300 leading-relaxed">{activeSlide.body}</p>
                )}
              </div>
              {activeSlide.designTip && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-400">Direção de arte</div>
                  <p className="text-xs text-amber-300/90 leading-relaxed">
                    {activeSlide.designTip}
                  </p>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Desktop Floating Right Arrow */}
        <button
          type="button"
          disabled={activeIndex >= slides.length - 1}
          onClick={() => {
            setIsAutoPlaying(false);
            goNext();
          }}
          data-testid="presentation-next-side"
          aria-label="Próximo slide"
          className="hidden sm:inline-flex absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-slate-900/90 border border-slate-700 text-slate-100 hover:border-amber-400 hover:text-amber-300 disabled:opacity-25 items-center justify-center transition-colors cursor-pointer shadow-xl"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Navigation & Pagination Bar */}
      <footer className="shrink-0 px-3 sm:px-6 py-2.5 sm:py-3 border-t border-slate-800/80 bg-slate-950/85">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => {
              setIsAutoPlaying(false);
              goPrev();
            }}
            data-testid="presentation-prev-btn"
            className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-slate-900 text-slate-200 border border-slate-800 hover:border-amber-400/60 disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Anterior</span>
          </button>

          {/* Interactive Slide Dots */}
          <div
            className="flex items-center justify-center gap-1.5 overflow-x-auto py-1 px-2"
            role="tablist"
            aria-label="Navegação rápida dos slides na apresentação"
          >
            {slides.map((s, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={`present-dot-${s.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Ir para Slide ${s.slideNumber}`}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    goToIndex(idx);
                  }}
                  className={`h-2.5 rounded-full transition-all cursor-pointer shrink-0 ${
                    isCurrent
                      ? 'w-7 bg-amber-400'
                      : 'w-2.5 bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            disabled={activeIndex >= slides.length - 1}
            onClick={() => {
              setIsAutoPlaying(false);
              goNext();
            }}
            data-testid="presentation-next-btn"
            className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-35 cursor-pointer"
          >
            <span>Próximo</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden sm:flex items-center justify-center gap-4 mt-1.5 text-[10px] font-mono text-slate-500">
          <span>← / → Navegar</span>
          <span>·</span>
          <span>Espaço Avançar</span>
          <span>·</span>
          <span>P Auto</span>
          <span>·</span>
          <span>N Notas</span>
          <span>·</span>
          <span>Esc Fechar</span>
        </div>
      </footer>
    </div>
  );
};
