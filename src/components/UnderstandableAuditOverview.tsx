import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSearch,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Edit3,
} from 'lucide-react';
import type { CarouselBriefing, SlideItem } from '../utils/carouselLogic';
import type { CarouselDecisionReport } from '../utils/decisionLogic';
import { evaluateUniversalInvariants } from '../utils/editorialInvariants';
import {
  CLAIM_KIND_LABELS,
  CLAIM_STATUS_LABELS,
  extractFactualClaims,
  type ClaimVerificationStatus,
  type FactualClaimRecord,
} from '../utils/factualIntegrity';

interface UnderstandableAuditOverviewProps {
  briefing?: CarouselBriefing;
  slides?: SlideItem[];
  caption?: string;
  report: CarouselDecisionReport | null;
  serviceError: string | null;
  isBusy: boolean;
  canRollback: boolean;
  onRetryServiceAction: () => void;
  onJumpToEditSlide: (slideId: string) => void;
}

export const UnderstandableAuditOverview: React.FC<UnderstandableAuditOverviewProps> = ({
  briefing,
  slides,
  caption = '',
  report,
  serviceError,
  isBusy,
  canRollback,
  onRetryServiceAction,
  onJumpToEditSlide,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showClaims, setShowClaims] = useState(false);
  const [claimOverrides, setClaimOverrides] = useState<
    Record<string, Partial<Pick<FactualClaimRecord, 'source' | 'date' | 'status'>>>
  >({});

  const claimRegistry = useMemo(() => {
    if (!slides || slides.length === 0) return null;
    return extractFactualClaims(slides, caption, claimOverrides);
  }, [slides, caption, claimOverrides]);

  const assessment = useMemo(() => {
    if (!briefing || !slides || slides.length === 0) return null;
    return evaluateUniversalInvariants({
      briefing,
      slides,
      caption,
      modelReport: report,
      resolvedClaims: claimRegistry?.claims ?? [],
      canUndo: canRollback,
    });
  }, [briefing, slides, caption, report, claimRegistry, canRollback]);

  if (!assessment || !slides) return null;

  const statusConfig =
    assessment.overallStatus === 'bloqueado_por_inconsistencia'
      ? {
          label: 'Bloqueado por inconsistência interna',
          badgeClass: 'bg-rose-500/15 text-rose-200 border-rose-500/40',
          iconClass: 'text-rose-400',
          icon: ShieldAlert,
        }
      : assessment.overallStatus === 'requer_ajustes'
      ? {
          label: 'Requer ajustes antes de publicar',
          badgeClass: 'bg-amber-500/15 text-amber-200 border-amber-500/40',
          iconClass: 'text-amber-400',
          icon: AlertTriangle,
        }
      : {
          label: 'Sem bloqueadores detectados — pronto para revisão humana',
          badgeClass: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40',
          iconClass: 'text-emerald-400',
          icon: ShieldCheck,
        };

  const StatusIcon = statusConfig.icon;

  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-4">
      {/* Service Error vs Editorial Problem explicit distinction (Phase 7) */}
      {serviceError && (
        <div
          role="alert"
          className="bg-rose-950/60 border border-rose-500/40 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="font-semibold text-rose-200">
              Erro de serviço (não é um erro do seu texto — rascunho e auditoria local preservados)
            </div>
            <div className="text-rose-200/85 break-words">{serviceError}</div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onRetryServiceAction}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-400 text-slate-950 hover:bg-rose-300 disabled:opacity-60 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar novamente com segurança</span>
          </button>
        </div>
      )}

      {/* First-screen understandable summary: Status + Blockers + Top 3 Priority Fixes */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <StatusIcon className={`w-4 h-4 ${statusConfig.iconClass} shrink-0`} />
          <h3 className="text-xs sm:text-sm font-semibold text-slate-100">
            Resumo Compreensível (Invariantes Universais &amp; Evidências)
          </h3>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${statusConfig.badgeClass}`}>
          {statusConfig.label}
        </span>
      </div>

      {/* Top 3 Priority Root-Cause Fixes */}
      {assessment.topPriorityFixes.length > 0 ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Até 3 correções prioritárias (agrupadas por causa raiz)
          </div>
          <div className="grid grid-cols-1 gap-2">
            {assessment.topPriorityFixes.map((fix, idx) => {
              const sortedSlides = [...fix.affectedSlideNumbers].sort((a, b) => a - b);
              const visibleSlides = sortedSlides.slice(0, 4);
              const hiddenSlideCount = Math.max(0, sortedSlides.length - visibleSlides.length);
              const isClaimFix =
                fix.id === 'fix-root-claims' || fix.id === 'fix-root-contradictory-claims';

              return (
                <div
                  key={fix.id}
                  data-testid={`priority-fix-${fix.id}`}
                  className={`rounded-lg border p-3 text-xs space-y-2 min-w-0 ${
                    fix.severity === 'bloqueador'
                      ? 'bg-rose-950/35 border-rose-500/40'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-slate-100 min-w-0 break-words">
                      {idx + 1}. {fix.rootCause}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          fix.severity === 'bloqueador'
                            ? 'bg-rose-500/20 text-rose-200'
                            : fix.severity === 'alta'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {fix.severity}
                      </span>
                      {visibleSlides.map((num) => {
                        const target = slides.find((s) => s.slideNumber === num);
                        if (!target) return null;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => onJumpToEditSlide(target.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Slide {String(num).padStart(2, '0')}</span>
                          </button>
                        );
                      })}
                      {hiddenSlideCount > 0 && (
                        <span className="text-[10px] font-mono text-slate-400 px-1">
                          +{hiddenSlideCount}
                        </span>
                      )}
                      {isClaimFix && claimRegistry && (
                        <button
                          type="button"
                          onClick={() => setShowClaims(true)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-[11px] text-amber-200 hover:bg-amber-400/25 cursor-pointer"
                        >
                          <FileSearch className="w-3 h-3" />
                          <span>Revisar afirmações</span>
                        </button>
                      )}
                    </div>
                  </div>
                  {fix.groupedSymptoms.length > 0 && (
                    <ul className="space-y-0.5 text-[11px] text-slate-200/95">
                      {fix.groupedSymptoms.slice(0, 3).map((symptom, sIdx) => (
                        <li key={sIdx} className="leading-relaxed break-words">
                          · {symptom}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-[11px] text-slate-300 leading-relaxed break-words">
                    <span className="font-medium text-slate-200">Ação recomendada:</span> {fix.action}
                  </p>
                  {fix.evidence.length > 0 && (
                    <div className="text-[11px] text-slate-400 leading-relaxed break-words">
                      Evidência: {fix.evidence.slice(0, 3).join(' · ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Nenhum bloqueador editorial ou contradição interna encontrada nas checagens determinísticas.</span>
        </div>
      )}

      {/* What to preserve */}
      {assessment.preservedMerits.length > 0 && (
        <div className="text-[11px] text-slate-300 bg-slate-900/70 border border-slate-800/80 rounded-lg p-2.5">
          <span className="font-semibold text-emerald-300">O que preservar:</span>{' '}
          {assessment.preservedMerits.join(' ')}
        </div>
      )}

      {/* Expandable drawers: Invariants vs Optional Criteria + Factual Claim Registry */}
      <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-800/80">
        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400 cursor-pointer"
        >
          <span>Invariantes &amp; Critérios Opcionais ({assessment.invariants.length})</span>
          {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {claimRegistry && (
          <button
            type="button"
            aria-expanded={showClaims}
            onClick={() => setShowClaims((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            <FileSearch className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Integridade Factual ({claimRegistry.totalClaims} registro(s)
              {claimRegistry.highRiskPendingCount > 0 ? ` · ${claimRegistry.highRiskPendingCount} pendente(s)` : ''})
            </span>
            {showClaims ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {showDetails && (
        <div className="space-y-3 pt-1">
          <p className="text-[11px] text-slate-400">
            Versão do avaliador: <span className="font-mono text-slate-300">{assessment.evaluatorVersion}</span>.{' '}
            {assessment.scoreDisclaimer}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
            <div className="space-y-1.5">
              <div className="font-semibold text-slate-200">Invariantes Universais (toda pauta)</div>
              {assessment.invariants.map((inv) => (
                <div key={inv.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-100">{inv.label}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {inv.status} · {inv.origin === 'deterministic_rule' ? 'regra' : inv.origin}
                    </span>
                  </div>
                  <p className="text-slate-400">{inv.summary}</p>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-slate-200">Critérios Opcionais (dependem do gênero)</div>
              {assessment.optionalCriteria.map((opt) => (
                <div key={opt.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-100">{opt.label}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {opt.applicable
                        ? opt.estimatePercent !== null
                          ? `est. ${opt.estimatePercent}% (${opt.origin === 'model_estimate' ? 'modelo' : 'regra'})`
                          : 'ativo'
                        : 'opcional/não exigido'}
                    </span>
                  </div>
                  <p className="text-slate-400">{opt.reasonNotApplicable || opt.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showClaims && claimRegistry && (
        <div className="space-y-2 pt-1">
          {claimRegistry.claims.length === 0 ? (
            <div className="text-[11px] text-slate-400 bg-slate-900 border border-slate-800 rounded-lg p-3">
              Nenhuma estatística, data, garantia ou citação de alto risco detectada neste rascunho.
            </div>
          ) : (
            <ul className="space-y-2">
              {claimRegistry.claims.map((claim) => {
                const stableKey = `${claim.slideNumber}:${claim.excerpt.toLowerCase()}`;
                const existingOverride = claimOverrides[stableKey] ?? claimOverrides[claim.id];
                return (
                  <li
                    key={stableKey}
                    className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-amber-300">
                          {claim.slideNumber === 0 ? 'Legenda' : `Slide ${String(claim.slideNumber).padStart(2, '0')}`}
                        </span>
                        <span className="font-semibold text-slate-100">&ldquo;{claim.excerpt}&rdquo;</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300">
                          {CLAIM_KIND_LABELS[claim.claimType]}
                        </span>
                      </div>
                      <select
                        aria-label={`Classificar afirmação ${claim.excerpt}`}
                        value={claim.status}
                        onChange={(e) =>
                          setClaimOverrides((prev) => ({
                            ...prev,
                            [stableKey]: {
                              ...prev[stableKey],
                              status: e.target.value as ClaimVerificationStatus,
                            },
                          }))
                        }
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
                      >
                        {(Object.keys(CLAIM_STATUS_LABELS) as ClaimVerificationStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {CLAIM_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-slate-400">{claim.note}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={existingOverride?.source ?? claim.source ?? ''}
                        onChange={(e) =>
                          setClaimOverrides((prev) => ({
                            ...prev,
                            [stableKey]: { ...prev[stableKey], source: e.target.value },
                          }))
                        }
                        placeholder="Informar fonte ou link de referência"
                        className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-[11px] text-slate-200 placeholder:text-slate-500"
                      />
                      <input
                        type="text"
                        value={existingOverride?.date ?? claim.date ?? ''}
                        onChange={(e) =>
                          setClaimOverrides((prev) => ({
                            ...prev,
                            [stableKey]: { ...prev[stableKey], date: e.target.value },
                          }))
                        }
                        placeholder="Data / ano (ex.: 2026)"
                        className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-[11px] text-slate-200 placeholder:text-slate-500"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
