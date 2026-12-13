import React from 'react';
import {
  Sliders,
  PenTool,
  Palette,
  Layers,
  Gauge,
  Share2,
  Check,
} from 'lucide-react';
import {
  EDITORIAL_STEPS,
  type EditorialProgressMap,
  type EditorialStepId,
} from '../utils/editorialWorkflowLogic';

interface EditorialStepperBarProps {
  activeStep: EditorialStepId;
  progress: EditorialProgressMap;
  onSelectStep: (step: EditorialStepId) => void;
}

function StepIcon({ id, className = 'w-4 h-4' }: { id: EditorialStepId; className?: string }) {
  switch (id) {
    case 'briefing':
      return <Sliders className={className} />;
    case 'copy':
      return <PenTool className={className} />;
    case 'design':
      return <Palette className={className} />;
    case 'studio':
      return <Layers className={className} />;
    case 'audit':
      return <Gauge className={className} />;
    case 'publish':
      return <Share2 className={className} />;
  }
}

export const EditorialStepperBar: React.FC<EditorialStepperBarProps> = ({
  activeStep,
  progress,
  onSelectStep,
}) => {
  return (
    <>
      {/* Desktop & Tablet/TV Horizontal Editorial Pipeline Stepper */}
      <nav
        aria-label="Linha editorial do projeto"
        className="hidden md:block bg-slate-900/85 border-b border-slate-800/90"
      >
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 py-2.5">
          <ol className="grid grid-cols-6 gap-2" role="tablist">
            {EDITORIAL_STEPS.map((step) => {
              const isActive = activeStep === step.id;
              const isDone = progress[step.id];
              return (
                <li key={step.id} role="presentation" className="min-w-0">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`editorial-step-${step.id}`}
                    onClick={() => onSelectStep(step.id)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isActive
                        ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold shadow-sm'
                        : isDone
                        ? 'bg-slate-950/90 text-slate-100 border-emerald-500/35 hover:border-amber-400/60'
                        : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-slate-950/20 text-slate-950 font-bold'
                          : isDone
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      {isDone && !isActive ? <Check className="w-3.5 h-3.5" /> : step.order}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs leading-tight truncate">
                        <StepIcon
                          id={step.id}
                          className={`w-3.5 h-3.5 shrink-0 hidden lg:block ${
                            isActive ? 'text-slate-950' : 'text-amber-400/90'
                          }`}
                        />
                        <span className="truncate">{step.title}</span>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      {/* Mobile Compact Fixed Bottom Tab Bar (Thumb-zone, iOS/Android safe-area aware, <= 58px height) */}
      <nav
        aria-label="Navegação editorial mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-6 items-stretch">
          {EDITORIAL_STEPS.map((step) => {
            const isActive = activeStep === step.id;
            const isDone = progress[step.id];
            return (
              <button
                key={`mob-${step.id}`}
                type="button"
                aria-current={isActive ? 'step' : undefined}
                data-testid={`mobile-step-${step.id}`}
                onClick={() => onSelectStep(step.id)}
                className={`min-h-[54px] py-1.5 px-0.5 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400 ${
                  isActive ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-2 h-0.5 bg-amber-400 rounded-b-full"
                  />
                )}
                <div className="relative">
                  <StepIcon id={step.id} className="w-4 h-4" />
                  {isDone && !isActive && (
                    <span
                      aria-hidden="true"
                      className="sr-only"
                    >
                      Concluído
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium leading-none tracking-tight truncate max-w-full">
                  {step.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
