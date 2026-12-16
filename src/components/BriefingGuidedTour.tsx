import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { CarouselBriefing } from '../utils/carouselLogic';
import {
  BRIEFING_TOUR_STEPS,
  computeBriefingTourProgress,
  createDefaultBriefingTourState,
  loadBriefingTourState,
  markTourStepCompleted,
  saveBriefingTourState,
  type BriefingTourPersistedState,
} from '../utils/briefingTourLogic';

export interface BriefingGuidedTourProps {
  briefing: CarouselBriefing;
  hasExampleRollback: boolean;
  onApplyGuidedExample: () => void;
  onRollbackGuidedExample: () => void;
  onStartVoiceTour: () => void;
  onGenerateCarousel: () => void;
  onNotify?: (message: string) => void;
}

class BriefingTourErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

const BriefingGuidedTourInner: React.FC<BriefingGuidedTourProps> = ({
  briefing,
  hasExampleRollback,
  onApplyGuidedExample,
  onRollbackGuidedExample,
  onStartVoiceTour,
  onGenerateCarousel,
  onNotify,
}) => {
  const [tourState, setTourState] = useState<BriefingTourPersistedState>(() =>
    loadBriefingTourState()
  );
  const [highlightedSelector, setHighlightedSelector] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  // Persist non-destructively whenever tour state changes
  useEffect(() => {
    saveBriefingTourState(tourState);
  }, [tourState]);

  const clearTargetHighlight = useCallback(() => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    if (highlightedElRef.current) {
      highlightedElRef.current.classList.remove(
        'ring-2',
        'ring-amber-400',
        'ring-offset-2',
        'ring-offset-slate-950'
      );
      highlightedElRef.current = null;
    }
    setHighlightedSelector(null);
  }, []);

  useEffect(() => {
    return () => {
      clearTargetHighlight();
    };
  }, [clearTargetHighlight]);

  const progress = useMemo(
    () => computeBriefingTourProgress(tourState, briefing),
    [briefing, tourState]
  );

  const activeStep = BRIEFING_TOUR_STEPS[tourState.activeStepIndex] || BRIEFING_TOUR_STEPS[0];
  const activeReadiness = progress.readinessMap[activeStep.id];
  const isFirstStep = tourState.activeStepIndex === 0;
  const isLastStep = tourState.activeStepIndex === BRIEFING_TOUR_STEPS.length - 1;

  const focusStepTarget = useCallback(
    (stepIndex: number) => {
      const step = BRIEFING_TOUR_STEPS[stepIndex];
      if (!step) return;

      clearTargetHighlight();

      const targetEl = document.querySelector<HTMLElement>(step.targetSelector);
      const focusEl = step.focusSelector
        ? document.querySelector<HTMLElement>(step.focusSelector)
        : targetEl;

      if (targetEl) {
        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        targetEl.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'center',
        });
        targetEl.classList.add(
          'ring-2',
          'ring-amber-400',
          'ring-offset-2',
          'ring-offset-slate-950'
        );
        highlightedElRef.current = targetEl;
        setHighlightedSelector(step.targetSelector);

        highlightTimerRef.current = window.setTimeout(() => {
          clearTargetHighlight();
        }, 2800);
      }

      if (focusEl && typeof focusEl.focus === 'function') {
        window.setTimeout(() => {
          try {
            focusEl.focus({ preventScroll: true });
          } catch {
            // Focus fallback is strictly non-blocking
          }
        }, 160);
      }

      setTourState((prev) => markTourStepCompleted(prev, step.id));
    },
    [clearTargetHighlight]
  );

  const handleSelectStep = useCallback((index: number) => {
    const safeIndex = Math.max(0, Math.min(BRIEFING_TOUR_STEPS.length - 1, index));
    setTourState((prev) => ({
      ...prev,
      displayMode: 'expanded',
      activeStepIndex: safeIndex,
    }));
  }, []);

  const handleNextStep = useCallback(() => {
    if (isLastStep) {
      setTourState((prev) => {
        const completed = markTourStepCompleted(prev, activeStep.id);
        return {
          ...completed,
          displayMode: 'minimized',
          completedAt: completed.completedAt || new Date().toISOString(),
        };
      });
      clearTargetHighlight();
      onNotify?.('Tour guiado do Briefing concluído! Você pode reabri-lo a qualquer momento.');
      return;
    }

    setTourState((prev) => {
      const completed = markTourStepCompleted(prev, activeStep.id);
      return {
        ...completed,
        activeStepIndex: Math.min(BRIEFING_TOUR_STEPS.length - 1, prev.activeStepIndex + 1),
      };
    });
  }, [activeStep.id, clearTargetHighlight, isLastStep, onNotify]);

  const handlePrevStep = useCallback(() => {
    setTourState((prev) => ({
      ...prev,
      activeStepIndex: Math.max(0, prev.activeStepIndex - 1),
    }));
  }, []);

  const handleMinimize = useCallback(() => {
    clearTargetHighlight();
    setTourState((prev) => ({ ...prev, displayMode: 'minimized' }));
  }, [clearTargetHighlight]);

  const handleDismiss = useCallback(() => {
    clearTargetHighlight();
    setTourState((prev) => ({ ...prev, displayMode: 'dismissed' }));
  }, [clearTargetHighlight]);

  const handleReopenExpanded = useCallback(() => {
    setTourState((prev) => ({ ...prev, displayMode: 'expanded' }));
  }, []);

  const handleRestartTour = useCallback(() => {
    clearTargetHighlight();
    setTourState(createDefaultBriefingTourState());
    onNotify?.('Tour guiado do Briefing reiniciado no passo 1.');
  }, [clearTargetHighlight, onNotify]);

  const handleStepperKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSelectStep(Math.min(BRIEFING_TOUR_STEPS.length - 1, tourState.activeStepIndex + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSelectStep(Math.max(0, tourState.activeStepIndex - 1));
      }
    },
    [handleSelectStep, tourState.activeStepIndex]
  );

  // Dismissed State — quiet, single-line restoration trigger (100% recoverable fallback)
  if (tourState.displayMode === 'dismissed') {
    return (
      <div
        data-testid="briefing-tour-dismissed"
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-400"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">
            Guia interativo do Briefing oculto ·{' '}
            <span className="font-mono tabular-nums text-slate-300">
              {progress.readyCount}/{progress.totalSteps}
            </span>{' '}
            campos prontos
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasExampleRollback && (
            <button
              type="button"
              onClick={onRollbackGuidedExample}
              data-testid="briefing-tour-rollback-btn"
              className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-amber-300 hover:text-amber-200 bg-slate-950 border border-amber-500/40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Restaurar briefing anterior</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReopenExpanded}
            data-testid="briefing-tour-reopen-btn"
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-200 hover:text-amber-300 bg-slate-950 border border-slate-800 hover:border-amber-500/40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Reabrir tour guiado</span>
          </button>
        </div>
      </div>
    );
  }

  // Minimized State — compact single-row strip with live progress & quick resume
  if (tourState.displayMode === 'minimized') {
    return (
      <section
        aria-label="Tour guiado interativo do Briefing (recolhido)"
        data-testid="briefing-tour-minimized"
        className="bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100 truncate">
              Tour Guiado do Briefing
            </div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
              {progress.readyCount}/{progress.totalSteps} etapas prontas · {progress.percent}% concluído
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasExampleRollback && (
            <button
              type="button"
              onClick={onRollbackGuidedExample}
              data-testid="briefing-tour-rollback-btn"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-amber-300 bg-slate-950 border border-amber-500/40 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar briefing anterior</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReopenExpanded}
            data-testid="briefing-tour-expand-btn"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            <span>Retomar tour</span>
          </button>
          <button
            type="button"
            onClick={handleRestartTour}
            data-testid="briefing-tour-restart-btn"
            title="Reiniciar tour do passo 1"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reiniciar</span>
          </button>
        </div>
      </section>
    );
  }

  // Expanded Interactive Tour Card (Default for New Users)
  return (
    <section
      role="region"
      aria-label="Tour guiado interativo do Briefing"
      data-testid="briefing-tour-section"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Header Row: Title, Clean Unboxed Progress Metadata, Window Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              Primeiros passos no Briefing
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-300">
              Passo {activeStep.order} de {progress.totalSteps}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-400">
              {progress.readyCount}/{progress.totalSteps} prontos ({progress.percent}%)
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-100 tracking-tight">
            Configure um briefing completo em 5 passos rápidos
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onStartVoiceTour}
            data-testid="briefing-tour-voice-btn"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-amber-300 bg-slate-950 border border-amber-500/40 hover:bg-slate-800 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            <span>Ouvir com Mentor IA</span>
          </button>

          {hasExampleRollback ? (
            <button
              type="button"
              onClick={onRollbackGuidedExample}
              data-testid="briefing-tour-rollback-btn"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-400/50 hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar briefing anterior</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onApplyGuidedExample}
              data-testid="briefing-tour-example-btn"
              title="Preenche um exemplo completo mantendo opção de restauração imediata"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-950 border border-slate-800 hover:border-slate-600 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Carregar exemplo</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleMinimize}
            data-testid="briefing-tour-minimize-btn"
            title="Minimizar guia"
            aria-label="Minimizar guia interativo"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            data-testid="briefing-tour-dismiss-btn"
            title="Ocultar guia (pode reabrir depois)"
            aria-label="Ocultar guia interativo"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slim Progress Track */}
      <div
        role="progressbar"
        aria-label="Progresso do tour do Briefing"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden"
      >
        <div
          className="h-full bg-amber-400 transition-transform duration-200 origin-left"
          style={{ transform: `scaleX(${Math.max(0.04, progress.percent / 100)})` }}
        />
      </div>

      {/* Interactive 5-Step Segmented Navigation */}
      <div
        role="tablist"
        aria-label="Passos do tour guiado do Briefing"
        onKeyDown={handleStepperKeyDown}
        className="grid grid-cols-2 sm:grid-cols-5 gap-2"
      >
        {BRIEFING_TOUR_STEPS.map((step, idx) => {
          const isCurrent = idx === tourState.activeStepIndex;
          const isReady = progress.readinessMap[step.id]?.isReady;
          const isVisited = tourState.completedStepIds.includes(step.id);
          const isDone = isReady || isVisited;

          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-current={isCurrent ? 'step' : undefined}
              data-testid={`briefing-tour-step-${step.order}`}
              onClick={() => handleSelectStep(idx)}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isCurrent
                  ? 'bg-slate-800 border-amber-400/70 text-slate-100'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md text-[11px] font-mono tabular-nums font-bold inline-flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? 'bg-amber-400 text-slate-950'
                    : isDone
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-900 text-slate-400'
                }`}
              >
                {isDone && !isCurrent ? <Check className="w-3 h-3" /> : step.order}
              </span>
              <span className="text-xs font-medium truncate">{step.shortTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Active Step Guidance & Direct Interactive Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
        <div className="space-y-1.5 min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-100">{activeStep.title}</h3>
            <span
              className={`text-xs font-medium ${
                activeReadiness?.isReady ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              · {activeReadiness?.summary}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{activeStep.description}</p>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Dica prática: {activeStep.tip}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => focusStepTarget(tourState.activeStepIndex)}
            data-testid="briefing-tour-focus-target-btn"
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              highlightedSelector === activeStep.targetSelector
                ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                : 'bg-slate-950 text-amber-300 border-amber-500/50 hover:bg-slate-800 hover:border-amber-400'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span>{activeStep.actionLabel}</span>
          </button>

          {isLastStep && (
            <button
              type="button"
              onClick={() => {
                setTourState((prev) => ({
                  ...markTourStepCompleted(prev, activeStep.id),
                  displayMode: 'minimized',
                }));
                onGenerateCarousel();
              }}
              data-testid="briefing-tour-launch-btn"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Gerar agora</span>
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isFirstStep}
              onClick={handlePrevStep}
              data-testid="briefing-tour-prev-btn"
              aria-label="Passo anterior do tour"
              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-950 border border-slate-800 hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              onClick={handleNextStep}
              data-testid="briefing-tour-next-btn"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isLastStep ? 'Concluir tour' : 'Próximo passo'}</span>
              {isLastStep ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const BriefingGuidedTour: React.FC<BriefingGuidedTourProps> = (props) => (
  <BriefingTourErrorBoundary>
    <BriefingGuidedTourInner {...props} />
  </BriefingTourErrorBoundary>
);
