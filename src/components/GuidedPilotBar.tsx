import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { EditorialStepId } from '../utils/editorialWorkflowLogic';
import type {
  GuidedPilotStepEvaluation,
  WorkspaceComplexityMode,
} from '../utils/editorialNicheTemplates';

interface GuidedPilotBarProps {
  evaluation: GuidedPilotStepEvaluation;
  approvedSteps: Partial<Record<EditorialStepId, boolean>>;
  workspaceMode: WorkspaceComplexityMode;
  isAiActionBusy: boolean;
  onChangeWorkspaceMode: (mode: WorkspaceComplexityMode) => void;
  onRunStageAiAction: () => void;
  onApproveAndAdvance: () => void;
}

export const GuidedPilotBar: React.FC<GuidedPilotBarProps> = ({
  evaluation,
  approvedSteps,
  workspaceMode,
  isAiActionBusy,
  onChangeWorkspaceMode,
  onRunStageAiAction,
  onApproveAndAdvance,
}) => {
  const approvedCount = Object.values(approvedSteps).filter(Boolean).length;
  const isCurrentApproved = Boolean(approvedSteps[evaluation.stepId]);

  return (
    <section
      aria-label="Piloto Guiado por Etapa"
      data-testid="guided-pilot-bar"
      className="bg-slate-900/95 border border-slate-800 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      {/* Left: Stage Objective + Readiness */}
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
            isCurrentApproved || evaluation.isReady
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/35 text-amber-400'
          }`}
        >
          {isCurrentApproved ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Compass className="w-4 h-4" />
          )}
        </div>

        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono">
            <span className="text-amber-400 font-semibold uppercase tracking-wider">
              Piloto Guiado · Etapa 0{evaluation.order}/06
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400 tabular-nums">
              {approvedCount}/6 aprovadas
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span
              className={
                evaluation.isReady ? 'text-emerald-400' : 'text-amber-300'
              }
            >
              {evaluation.readinessText}
            </span>
          </div>
          <p className="text-xs text-slate-300 truncate">{evaluation.goal}</p>
        </div>
      </div>

      {/* Right: Workspace Complexity Switch + Stage AI Action + Approve & Advance */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {/* Essential vs Advanced Mode Toggle */}
        <div
          role="group"
          aria-label="Modo de interface"
          className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5"
        >
          <button
            type="button"
            data-testid="mode-essential-btn"
            onClick={() => onChangeWorkspaceMode('essential')}
            className={`min-h-[32px] px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              workspaceMode === 'essential'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Essencial
          </button>
          <button
            type="button"
            data-testid="mode-advanced-btn"
            onClick={() => onChangeWorkspaceMode('advanced')}
            className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              workspaceMode === 'advanced'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Avançado</span>
          </button>
        </div>

        {/* Stage AI Action */}
        <button
          type="button"
          data-testid="pilot-ai-action-btn"
          onClick={onRunStageAiAction}
          disabled={isAiActionBusy}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-950 text-amber-300 border border-amber-500/45 hover:bg-amber-400/15 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {isAiActionBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>{evaluation.aiActionLabel}</span>
        </button>

        {/* Approve & Advance */}
        {evaluation.nextStepId && evaluation.nextStepLabel ? (
          <button
            type="button"
            data-testid="pilot-approve-advance-btn"
            onClick={onApproveAndAdvance}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
          >
            <span>Aprovar &amp; Ir p/ {evaluation.nextStepLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            data-testid="pilot-approve-final-btn"
            onClick={onApproveAndAdvance}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isCurrentApproved ? 'Produção Aprovada' : 'Concluir & Aprovar'}</span>
          </button>
        )}
      </div>
    </section>
  );
};
