import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Gauge,
  ArrowUpDown,
  Edit3,
  Volume2,
  Compass,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Award,
  Zap,
  RotateCcw,
  Wand2,
  Layers,
} from 'lucide-react';
import {
  sortSlideDecisions,
  hasAuditPendingItems,
  resolveFiveAStageForSlide,
  assessSlideMarketing40Urgency,
  GOLDEN_RULE_MIN_OVERALL_PERCENT,
  GOLDEN_RULE_MIN_SLIDE_PERCENT,
  type CarouselDecisionReport,
  type SlideSortMode,
  type AuditBeforeAfterComparison,
} from '../utils/decisionLogic';
import type { CarouselBriefing, SlideItem } from '../utils/carouselLogic';
import type { TypographySettings } from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import type {
  AuditHandoffPacket,
  SurgicalAuditFixPatch,
} from '../utils/multidisciplinaryAuditEngine';
import {
  analyzeCarouselHeuristics,
  type CarouselQualityMeta,
  type HookAlternative,
} from '../utils/editorialExcellence';
import { AuditExportShareBar } from './AuditExportShareBar';
import { AuditBeforeAfterPanel } from './AuditBeforeAfterPanel';
import { UnderstandableAuditOverview } from './UnderstandableAuditOverview';
import { MultidisciplinaryAuditStudio } from './MultidisciplinaryAuditStudio';

interface CarouselDecisionAuditPanelProps {
  report: CarouselDecisionReport | null;
  isEvaluating: boolean;
  isOptimizing?: boolean;
  polishingSlideId?: string | null;
  isBatchPolishingWeakSlides?: boolean;
  canRollbackAudit?: boolean;
  auditComparison?: AuditBeforeAfterComparison | null;
  error: string | null;
  lastOptimizationSummary?: string | null;
  qualityMeta?: CarouselQualityMeta | null;
  hookAlternatives?: HookAlternative[];
  briefing?: CarouselBriefing;
  slides?: SlideItem[];
  caption?: string;
  hashtags?: string[];
  typography?: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  cognitiveContext?: string;
  cognitiveSummaryLabel?: string;
  slideCount: number;
  hasGlobalBackgroundImage: boolean;
  onEvaluate: () => void;
  onOptimizeWithAI?: () => void;
  onPolishSingleSlide?: (slideId: string) => void;
  onPolishWeakSlidesBatch?: () => void;
  onRollbackAudit?: () => void;
  onRevertSingleComparisonSlide?: (slideId: string) => void;
  onApplyHookAlternative?: (hook: HookAlternative) => void;
  onApplySurgicalPatch?: (patch: SurgicalAuditFixPatch) => void;
  onApplyAiSlideFix?: (
    slideId: string,
    fixedFields: Pick<SlideItem, 'kicker' | 'headline' | 'body' | 'visualPrompt' | 'designTip'>,
    summary: string
  ) => void;
  onDispatchAuditHandoff?: (packet: AuditHandoffPacket) => void;
  onSpeakText: (text: string) => void;
  onJumpToEditSlide: (slideId: string) => void;
  onNotify?: (message: string) => void;
}

function formatPercent(prob: number): string {
  const clamped = Number.isFinite(prob) ? Math.max(0, Math.min(1, prob)) : 0;
  return `${Math.round(clamped * 100)}%`;
}

export const CarouselDecisionAuditPanel: React.FC<CarouselDecisionAuditPanelProps> = ({
  report,
  isEvaluating,
  isOptimizing = false,
  polishingSlideId = null,
  isBatchPolishingWeakSlides = false,
  canRollbackAudit = false,
  auditComparison = null,
  error,
  lastOptimizationSummary = null,
  qualityMeta = null,
  hookAlternatives = [],
  briefing,
  slides,
  caption = '',
  hashtags = [],
  typography,
  designPlan = null,
  cognitiveContext,
  cognitiveSummaryLabel,
  slideCount,
  hasGlobalBackgroundImage,
  onEvaluate,
  onOptimizeWithAI,
  onPolishSingleSlide,
  onPolishWeakSlidesBatch,
  onRollbackAudit,
  onRevertSingleComparisonSlide,
  onApplyHookAlternative,
  onApplySurgicalPatch,
  onApplyAiSlideFix,
  onDispatchAuditHandoff,
  onSpeakText,
  onJumpToEditSlide,
  onNotify,
}) => {
  const [sortMode, setSortMode] = useState<SlideSortMode>('score_asc');
  const [slideAttentionFilter, setSlideAttentionFilter] = useState<'all' | 'urgent'>('all');

  const sortedSlides = useMemo(() => {
    if (!report) return [];
    return sortSlideDecisions(report.slideScores, sortMode);
  }, [report, sortMode]);

  const slidesWithUrgency = useMemo(
    () =>
      sortedSlides.map((item) => ({
        item,
        urgency: assessSlideMarketing40Urgency(item, report),
      })),
    [sortedSlides, report]
  );

  const urgentSlidesCount = useMemo(
    () => slidesWithUrgency.filter((entry) => entry.urgency.isUrgent).length,
    [slidesWithUrgency]
  );

  const displayedSlides = useMemo(() => {
    if (slideAttentionFilter === 'urgent' && urgentSlidesCount > 0) {
      return slidesWithUrgency.filter((entry) => entry.urgency.isUrgent);
    }
    return slidesWithUrgency;
  }, [slidesWithUrgency, slideAttentionFilter, urgentSlidesCount]);

  const passedCount = useMemo(() => {
    if (!report) return 0;
    return report.checks.filter((c) => c.passed).length;
  }, [report]);

  const nextActionCategory = useMemo(() => {
    if (!report) return null;
    return report.categories.find((c) => c.id === 'recommended_next_action') || null;
  }, [report]);

  const heuristics = useMemo(() => {
    if (!briefing || !slides || slides.length === 0) return null;
    return analyzeCarouselHeuristics(briefing, slides);
  }, [briefing, slides]);

  const activeCoverHeadline = slides?.[0]?.headline?.trim() || '';

  const needsOptimization = useMemo(() => hasAuditPendingItems(report), [report]);
  const failedChecksCount = useMemo(
    () => (report ? report.checks.filter((c) => !c.passed).length : 0),
    [report]
  );
  const weakSlidesCount = useMemo(
    () =>
      report
        ? report.slideScores.filter((s) => s.impactPercent < GOLDEN_RULE_MIN_SLIDE_PERCENT).length
        : 0,
    [report]
  );
  const deadlySins = report?.deadlySins || [];
  const isBusyAny =
    isEvaluating || isOptimizing || Boolean(polishingSlideId) || isBatchPolishingWeakSlides;

  return (
    <section
      id="auditoria"
      aria-label="Auditoria Heurística de Marketing 4.0, Pontuação e Ordenação de Slides"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-5 overflow-hidden"
    >
      {/* Header — responsive action wrapping prevents horizontal clipping on 390px mobile */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">
              Motor Heurístico · Marketing 4.0 (Kotler)
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{slideCount} slides ativos</span>
            {hasGlobalBackgroundImage && (
              <>
                <span aria-hidden="true">·</span>
                <span>Inclui checagem da imagem de fundo</span>
              </>
            )}
          </div>
          <h2 className="text-lg font-semibold text-slate-100">
            5. Auditoria Heurística, Rubricas Marketing 4.0 &amp; Refinamento Cirúrgico
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Avalie seu carrossel nas 6 rubricas de Marketing 4.0 (Regra dos 5 Segundos, Jornada dos 5 As, Centralidade Humana, Fator UAU!, Clareza Mobile e Detector de Pecados Mortais), faça polimento cirúrgico slide a slide ou eleve o conjunto em até 3 ciclos com rollback imediato.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end min-w-0">
          {canRollbackAudit && onRollbackAudit && (
            <button
              type="button"
              data-testid="audit-rollback-btn"
              onClick={onRollbackAudit}
              disabled={isBusyAny}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 text-slate-200 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 disabled:opacity-60 transition-colors cursor-pointer max-w-full"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar versão anterior</span>
            </button>
          )}
          {report && (
            <button
              type="button"
              onClick={() => onSpeakText(report.voiceSummary)}
              aria-label="Ouvir resumo da auditoria por voz"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 text-amber-300 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer max-w-full"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span>Ouvir Diagnóstico</span>
            </button>
          )}
          {report && onOptimizeWithAI && (
            <button
              type="button"
              data-testid="audit-elevate-100-header-btn"
              onClick={onOptimizeWithAI}
              disabled={isBusyAny}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer max-w-full"
            >
              <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isOptimizing ? 'animate-spin' : ''}`} />
              <span>
                {isOptimizing ? 'Executando 3 Ciclos...' : 'Elevar para Nível 100'}
              </span>
            </button>
          )}
          <button
            type="button"
            data-testid="audit-evaluate-btn"
            onClick={onEvaluate}
            disabled={isBusyAny || slideCount === 0}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer max-w-full"
          >
            <Gauge className={`w-4 h-4 shrink-0 ${isEvaluating ? 'animate-spin' : ''}`} />
            <span>
              {isEvaluating
                ? 'Avaliando Carrossel...'
                : report
                ? 'Reavaliar Carrossel'
                : 'Avaliar & Classificar Carrossel'}
            </span>
          </button>
        </div>
      </div>

      {/* Phase 7 — First-screen understandable overview: Status, Blockers, Top 3 Fixes, Claims & Invariants */}
      <UnderstandableAuditOverview
        briefing={briefing}
        slides={slides}
        caption={caption}
        report={report}
        serviceError={error}
        isBusy={isBusyAny}
        canRollback={canRollbackAudit}
        onRetryServiceAction={onEvaluate}
        onJumpToEditSlide={onJumpToEditSlide}
      />

      {/* Multidisciplinary 8D Mathematical, Logical, Design & Neural Audit Studio + Autonomous Fixes + Editorial Hierarchy Handoff */}
      {briefing &&
        slides &&
        slides.length > 0 &&
        typography &&
        onApplySurgicalPatch &&
        onApplyAiSlideFix && (
          <MultidisciplinaryAuditStudio
            briefing={briefing}
            slides={slides}
            caption={caption}
            hashtags={hashtags}
            typography={typography}
            designPlan={designPlan}
            decisionReport={report}
            cognitiveContext={cognitiveContext}
            cognitiveSummaryLabel={cognitiveSummaryLabel}
            onApplySurgicalPatch={onApplySurgicalPatch}
            onApplyAiSlideFix={onApplyAiSlideFix}
            onDispatchAuditHandoff={onDispatchAuditHandoff}
            onJumpToEditSlide={onJumpToEditSlide}
            onNotify={onNotify}
          />
        )}

      {/* Live Mobile Scannability & Editorial Heuristic X-Ray (Deterministic Local Estimate) */}
      {heuristics && (
        <div className="bg-slate-950/85 border border-slate-800/90 rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Raio-X Heurístico Local (Estimativa Determinística)</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums">
              <span
                className={
                  heuristics.scoreEstimate >= 90
                    ? 'text-emerald-400 font-semibold'
                    : heuristics.scoreEstimate >= 75
                    ? 'text-amber-300 font-semibold'
                    : 'text-rose-400 font-semibold'
                }
              >
                Estimativa {heuristics.scoreEstimate}/100
              </span>
              <span className="text-slate-400">
                Média {heuristics.avgBodyWords} palavras/slide
              </span>
              <span className={heuristics.clicheCount === 0 ? 'text-emerald-400' : 'text-amber-300'}>
                {heuristics.clicheCount === 0
                  ? 'Zero clichês'
                  : `${heuristics.clicheCount} clichê(s)`}
              </span>
              <span className={heuristics.hasPromiseMismatch ? 'text-amber-300' : 'text-emerald-400'}>
                {heuristics.hasPromiseMismatch ? 'Ajustar coerência numérica' : 'Promessa coerente'}
              </span>
            </div>
          </div>

          {heuristics.priorityFixes.length > 0 && (
            <ul className="space-y-1 text-[11px] text-amber-200/90 border-t border-slate-800/80 pt-2">
              {heuristics.priorityFixes.slice(0, 3).map((fix, idx) => (
                <li key={idx} className="leading-relaxed">
                  · {fix}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Multi-format Audit, Score & Slide Ranking Export & Share Toolbar */}
      {(report || heuristics) && (
        <AuditExportShareBar
          report={report}
          sortMode={sortMode}
          briefing={briefing}
          slides={slides}
          heuristics={heuristics}
          qualityMeta={qualityMeta}
          hookAlternatives={hookAlternatives}
          onNotify={onNotify}
        />
      )}

      {/* Interactive Before x After Detailed Comparison Panel (Batch <80%, Single Slide & 3-Cycle) */}
      {auditComparison && (
        <AuditBeforeAfterPanel
          comparison={auditComparison}
          canRollbackAudit={canRollbackAudit}
          isBusyAny={isBusyAny}
          onRollbackAudit={onRollbackAudit}
          onRevertSingleSlide={onRevertSingleComparisonSlide}
          onJumpToEditSlide={onJumpToEditSlide}
        />
      )}

      {/* Level-100 Self-Auditing Pipeline Evolution Banner */}
      {qualityMeta && qualityMeta.finalScorePercent !== null && (
        <div
          role="status"
          className="bg-emerald-500/10 border border-emerald-500/35 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2.5 text-emerald-100 min-w-0">
            <Award className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold text-emerald-300">
                Orquestração Nível 100 · {qualityMeta.passesExecuted}{' '}
                {qualityMeta.passesExecuted === 1 ? 'ciclo calibrado' : 'ciclos autoauditados'}
              </div>
              <p className="text-[11px] text-emerald-100/90 leading-relaxed">
                {qualityMeta.upgradedFromDraft && qualityMeta.initialScorePercent !== null
                  ? `Refinamento automático elevou a nota calibrada de ${qualityMeta.initialScorePercent}% para ${qualityMeta.finalScorePercent}%`
                  : `Carrossel validado em ${qualityMeta.finalScorePercent}% de excelência calibrada`}
                {qualityMeta.passedChecksCount !== null && qualityMeta.totalChecksCount !== null
                  ? ` · ${qualityMeta.passedChecksCount}/${qualityMeta.totalChecksCount} verificações aprovadas`
                  : ''}
                {qualityMeta.weakestSlidePercent !== null
                  ? ` · menor slide em ${qualityMeta.weakestSlidePercent}%`
                  : ''}
                .
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Hook Tournament Switcher (3 tested cover hooks for Slide 1) */}
      {hookAlternatives.length > 0 && onApplyHookAlternative && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-100">
                Torneio de Ganchos da Capa (Slide 01)
              </div>
              <p className="text-[11px] text-slate-400">
                3 ângulos de alto impacto criados pela IA para travar a rolagem. Troque a capa em 1 clique sem perder o restante do carrossel.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {hookAlternatives.slice(0, 3).map((hook, idx) => {
              const isSelected =
                activeCoverHeadline.toLowerCase() === hook.headline.trim().toLowerCase();
              return (
                <div
                  key={`${hook.angle}-${idx}`}
                  className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-400/60'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
                      <span className="text-amber-400">{hook.angle}</span>
                      {isSelected && <span className="text-emerald-400 font-semibold">Ativo</span>}
                    </div>
                    <div className="text-xs font-semibold text-slate-100 leading-snug">
                      {hook.headline}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{hook.body}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyHookAlternative(hook)}
                    disabled={isSelected}
                    className={`w-full py-1.5 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-emerald-400 border border-emerald-500/30 cursor-default'
                        : 'bg-slate-950 text-amber-300 border border-slate-700 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400'
                    }`}
                  >
                    {isSelected ? 'Aplicado no Slide 01' : 'Usar este Gancho na Capa'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Honest Error Feedback (never simulated fallback) */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-rose-950/60 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs text-rose-200 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onEvaluate}
            disabled={isEvaluating}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30 transition-colors cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      )}

      {/* Initial Ready State before first evaluation */}
      {!report && !isEvaluating && !error && (
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-sm font-semibold text-slate-100">
              Pronto para auditar seus {slideCount} slides sob as 6 Rubricas de Marketing 4.0
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Em uma única análise, o motor heurístico avalia a Regra dos 5 Segundos, Jornada dos 5 As de Kotler, Centralidade Humana, Fator UAU!, Clareza Mobile e Detector de Pecados Mortais — liberando polimento cirúrgico individual por slide ou em 3 ciclos completos.
            </p>
          </div>
          <button
            type="button"
            data-testid="audit-run-now-btn"
            onClick={onEvaluate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-800 text-amber-300 border border-slate-700 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 transition-colors cursor-pointer w-full sm:w-auto sm:shrink-0"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Executar Auditoria Agora</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isEvaluating && !report && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-lg bg-slate-950 border border-slate-800 p-4 space-y-2"
            >
              <div className="h-3 w-28 bg-slate-800 rounded" />
              <div className="h-6 w-20 bg-slate-800 rounded" />
              <div className="h-2.5 w-full bg-slate-800/80 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Calibrated Decision Results */}
      {report && (
        <div className="space-y-6">
          {/* Top KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-1">
              <div className="text-[11px] text-slate-400">
                Índice Geral IA · Marketing 4.0
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  data-testid="audit-overall-score"
                  className={`text-2xl font-bold font-mono tabular-nums ${
                    report.overallScorePercent >= GOLDEN_RULE_MIN_OVERALL_PERCENT
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  {report.overallScorePercent}%
                </span>
                <span className="text-xs text-slate-400">
                  média de {report.rubrics.length} rubricas IA
                </span>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Verificações Aprovadas (Sim/Não)</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-100">
                  {passedCount}/{report.checks.length}
                </span>
                <span className="text-xs text-slate-400">critérios editoriais</span>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Próxima Ação Prioritária</div>
              <div
                data-testid="audit-next-action-label"
                className="text-sm font-semibold text-slate-100 truncate"
              >
                {nextActionCategory ? nextActionCategory.selectedLabel : 'Revisar Slides'}
              </div>
              {nextActionCategory && (
                <div className="text-[11px] font-mono tabular-nums text-amber-400/90">
                  Confiança {formatPercent(nextActionCategory.confidence)}
                  {report.goldenRuleBlockedExport ? ' · Regra de Ouro ativa' : ''}
                </div>
              )}
            </div>
          </div>

          {/* Golden Rule Guardrail Alert when Export/Publish is blocked */}
          {report.goldenRuleBlockedExport && report.goldenRuleReason && (
            <div
              data-testid="audit-golden-rule-alert"
              role="status"
              className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-100"
            >
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-300">
                  Regra de Ouro de Publicação (Meta ≥ {GOLDEN_RULE_MIN_OVERALL_PERCENT}% geral e ≥{' '}
                  {GOLDEN_RULE_MIN_SLIDE_PERCENT}% em todos os slides)
                </div>
                <p className="text-slate-300 leading-relaxed">{report.goldenRuleReason}</p>
              </div>
            </div>
          )}

          {/* Detector de Pecados Mortais Alert Panel */}
          {deadlySins.length > 0 && (
            <div
              data-testid="audit-deadly-sins-panel"
              className="bg-rose-950/35 border border-rose-500/35 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/20 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    Detector de Pecados Mortais · {deadlySins.length} ponto
                    {deadlySins.length > 1 ? 's' : ''} penalizado{deadlySins.length > 1 ? 's' : ''}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-rose-300">
                  Eliminação prioritária no Ciclo 1
                </span>
              </div>
              <ul className="divide-y divide-rose-500/15 text-xs">
                {deadlySins.map((sin) => (
                  <li
                    key={sin.id}
                    className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-amber-300">
                          Slide {String(sin.slideNumber).padStart(2, '0')}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="font-medium text-rose-200">{sin.label}</span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300">
                          {sin.severity === 'alta' ? 'Severidade Alta' : 'Severidade Média'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">Trecho: &ldquo;{sin.excerpt}&rdquo;</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Closed-Loop Surgical Optimization Callout when pending criteria are detected */}
          {needsOptimization && onOptimizeWithAI && (
            <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-semibold text-amber-300">
                  Orquestração Cirúrgica para Nível 100 (até 3 ciclos focados)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {failedChecksCount > 0
                    ? `${failedChecksCount} verificação(ões) abaixo da meta`
                    : `Índice geral em ${report.overallScorePercent}%`}
                  {weakSlidesCount > 0
                    ? ` · ${weakSlidesCount} slide(s) abaixo de ${GOLDEN_RULE_MIN_SLIDE_PERCENT}%`
                    : ''}
                  {deadlySins.length > 0
                    ? ` · ${deadlySins.length} pecado(s) mortal(is)`
                    : ''}
                  . Ciclo 1 elimina pecados mortais e slides &lt;85%; Ciclo 2 injeta Fator UAU!, dados reais, gancho 5s e CTA; Ciclo 3 lapida microcopy e densidade mobile — salvando snapshot automático para restauração.
                </p>
              </div>
              <button
                type="button"
                data-testid="audit-elevate-100-callout-btn"
                onClick={onOptimizeWithAI}
                disabled={isBusyAny}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer w-full md:w-auto md:shrink-0"
              >
                <Sparkles className={`w-4 h-4 shrink-0 ${isOptimizing ? 'animate-spin' : ''}`} />
                <span>
                  {isOptimizing
                    ? 'Executando Ciclos 1→3...'
                    : 'Elevar para Nível 100 com IA'}
                </span>
              </button>
            </div>
          )}

          {/* Post-Optimization Summary Strip */}
          {lastOptimizationSummary && (
            <div
              role="status"
              className="bg-emerald-500/10 border border-emerald-500/35 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-200"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{lastOptimizationSummary}</span>
            </div>
          )}

          {/* Grid: Yes/No Checks (Left 6) + 6 Marketing 4.0 Quality Rubrics (Right 6) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* 1. Yes/No Calibrated Checks (noul) */}
            <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Verificações de Publicação (Sim / Não)</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {passedCount}/{report.checks.length} OK
                </span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {report.checks.map((check) => {
                  const pct = Math.round(check.yesProbability * 100);
                  return (
                    <div key={check.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-100">
                            {check.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                            <span>{check.label}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{check.description}</p>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`text-xs font-semibold font-mono tabular-nums ${
                              check.passed ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {check.passed ? 'Aprovado' : 'Ajustar'} · {pct}%
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500">
                            Conf. {formatPercent(check.confidence)} · meta {Math.round(check.threshold * 100)}%
                          </div>
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            check.passed ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. 6 Professional Marketing 4.0 Heuristic Rubrics (0–100 scale) */}
            <div
              data-testid="audit-rubrics-list"
              className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                  <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                  <span>6 Rubricas Heurísticas · Marketing 4.0</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Escala 0–100
                </span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {report.rubrics.map((rubric) => (
                  <div
                    key={rubric.id}
                    data-testid={`audit-rubric-${rubric.id}`}
                    className="py-3 first:pt-0 last:pb-0 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100">{rubric.label}</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{rubric.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-xs font-semibold font-mono tabular-nums ${
                            rubric.normalizedPercent >= 85
                              ? 'text-emerald-400'
                              : rubric.normalizedPercent >= 65
                              ? 'text-amber-300'
                              : 'text-rose-400'
                          }`}
                        >
                          {rubric.normalizedPercent}/100
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-400">
                          {rubric.topLabel} · {rubric.score.toFixed(2)}/{rubric.maxScore.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          rubric.normalizedPercent >= 85
                            ? 'bg-emerald-400'
                            : rubric.normalizedPercent >= 65
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                        }`}
                        style={{ width: `${Math.max(4, rubric.normalizedPercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Classification & Routing (choice) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Compass className="w-4 h-4 text-amber-400" />
              <span>Classificação &amp; Roteamento Estratégico</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {report.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="space-y-0.5">
                    <div className="text-[11px] text-slate-400">{cat.label}</div>
                    <div className="text-sm font-semibold text-slate-100">{cat.selectedLabel}</div>
                    <div className="text-[11px] font-mono tabular-nums text-amber-400">
                      Confiança {formatPercent(cat.confidence)}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    {cat.probabilities.slice(0, 3).map((opt) => {
                      const pct = Math.round(opt.probability * 100);
                      return (
                        <div key={opt.key} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-300 truncate">{opt.label}</span>
                            <span className="font-mono tabular-nums text-slate-400 shrink-0">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-1 w-full bg-slate-900 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-amber-400/80 rounded-full"
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Per-Slide Surgical Diagnosis, Marketing 4.0 Urgency Highlight & Individual/Batch AI Polish */}
          <div
            data-testid="audit-slide-ranking"
            className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4"
          >
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-100">
                    <ArrowUpDown className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Ranking &amp; Ordenação por Slide (Diagnóstico Cirúrgico · Jornada dos 5 As)</span>
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span
                    data-testid="audit-urgent-slides-summary"
                    className={`font-mono tabular-nums font-medium ${
                      urgentSlidesCount > 0 ? 'text-amber-300' : 'text-emerald-400'
                    }`}
                  >
                    {urgentSlidesCount > 0
                      ? `${urgentSlidesCount} slide${urgentSlidesCount > 1 ? 's' : ''} em atenção urgente · ${
                          report.slideScores.length - urgentSlidesCount
                        } estável${report.slideScores.length - urgentSlidesCount === 1 ? '' : 'is'}`
                      : 'Todos os slides estáveis nas rubricas Marketing 4.0'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Apenas slides com atenção urgente nas rubricas de Marketing 4.0 (nota &lt; {(GOLDEN_RULE_MIN_SLIDE_PERCENT / 10).toFixed(1)}/10 · {GOLDEN_RULE_MIN_SLIDE_PERCENT}%, pecado mortal ou rubrica crítica) recebem destaque prioritário. Avaliação calibrada instantânea (zero tokens de saída); o polimento cirúrgico protege slides ≥ {(GOLDEN_RULE_MIN_SLIDE_PERCENT / 10).toFixed(1)}/10 e eleva apenas os slides abaixo do piso.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {weakSlidesCount > 0 && onPolishWeakSlidesBatch && (
                  <button
                    type="button"
                    data-testid="btn-polish-weak-slides-batch"
                    onClick={onPolishWeakSlidesBatch}
                    disabled={isBusyAny}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Layers
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isBatchPolishingWeakSlides ? 'animate-spin' : ''
                      }`}
                    />
                    <span>
                      {isBatchPolishingWeakSlides
                        ? `Polindo ${weakSlidesCount} slide${weakSlidesCount > 1 ? 's' : ''} (<8,0/10)...`
                        : `Polir em Lote (${weakSlidesCount} abaixo de ${(GOLDEN_RULE_MIN_SLIDE_PERCENT / 10).toFixed(1)}/10)`}
                    </span>
                  </button>
                )}

                {urgentSlidesCount > 0 && (
                  <div
                    role="group"
                    aria-label="Filtrar slides por urgência Marketing 4.0"
                    className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1"
                  >
                    <button
                      type="button"
                      data-testid="audit-filter-slides-all"
                      onClick={() => setSlideAttentionFilter('all')}
                      aria-pressed={slideAttentionFilter === 'all'}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        slideAttentionFilter === 'all'
                          ? 'bg-slate-800 text-slate-100 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Todos ({report.slideScores.length})
                    </button>
                    <button
                      type="button"
                      data-testid="audit-filter-slides-urgent"
                      onClick={() => setSlideAttentionFilter('urgent')}
                      aria-pressed={slideAttentionFilter === 'urgent'}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        slideAttentionFilter === 'urgent'
                          ? 'bg-rose-500/25 text-rose-200 font-semibold'
                          : 'text-slate-400 hover:text-amber-300'
                      }`}
                    >
                      Urgentes ({urgentSlidesCount})
                    </button>
                  </div>
                )}

                <div
                  role="group"
                  aria-label="Ordenar slides avaliados"
                  className="inline-flex flex-wrap items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1"
                >
                  {(
                    [
                      { id: 'score_asc', label: 'Priorizar Melhorias' },
                      { id: 'score_desc', label: 'Mais Fortes Primeiro' },
                      { id: 'original', label: 'Ordem Original' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortMode(opt.id)}
                      aria-pressed={sortMode === opt.id}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        sortMode === opt.id
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {displayedSlides.map(({ item, urgency }) => {
                const fiveALabel =
                  item.fiveAStageLabel ||
                  resolveFiveAStageForSlide(
                    Math.max(0, item.slideNumber - 1),
                    Math.max(1, report.slideScores.length),
                    item.roleKey
                  ).label;
                const isThisSlidePolishing = polishingSlideId === item.slideId;
                const slideSins = item.deadlySins || [];
                const diagnosisText =
                  item.criticalDiagnosis ||
                  (item.impactPercent >= GOLDEN_RULE_MIN_SLIDE_PERCENT
                    ? `${fiveALabel} bem estruturado (${item.impactPercent}%).`
                    : `${fiveALabel} abaixo de ${GOLDEN_RULE_MIN_SLIDE_PERCENT}%: refine especificidade, voz humana e escaneabilidade mobile.`);

                const isCritical = urgency.severity === 'critico';
                const isUrgent = urgency.isUrgent;

                const rowSurfaceClass = isCritical
                  ? 'bg-rose-950/35 border border-rose-500/45 rounded-lg p-3.5'
                  : isUrgent
                    ? 'bg-amber-950/25 border border-amber-500/40 rounded-lg p-3.5'
                    : 'border-b border-slate-800/70 last:border-b-0 px-2 py-3 opacity-80 hover:opacity-100 transition-opacity';

                return (
                  <div
                    key={item.slideId}
                    data-testid={`audit-slide-card-${item.slideNumber}`}
                    data-urgency={urgency.severity}
                    className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 ${rowSurfaceClass}`}
                  >
                    <div className="min-w-0 space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        {isUrgent && (
                          <>
                            <span
                              data-testid={`audit-slide-urgency-label-${item.slideNumber}`}
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isCritical ? 'text-rose-300' : 'text-amber-300'
                              }`}
                            >
                              {isCritical ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {isCritical ? 'Atenção Urgente · Crítico' : 'Atenção Urgente'}
                              </span>
                            </span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                          </>
                        )}
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            isUrgent ? 'text-amber-300' : 'text-slate-300'
                          }`}
                        >
                          Slide {String(item.slideNumber).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span
                          data-testid={`audit-slide-5a-${item.slideNumber}`}
                          className={`font-medium ${isUrgent ? 'text-sky-300' : 'text-slate-400'}`}
                        >
                          {fiveALabel}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400">{item.roleLabel}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span
                          className={`font-medium ${
                            !isUrgent
                              ? 'text-emerald-400/90'
                              : isCritical
                                ? 'text-rose-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {item.impactLabel}
                        </span>
                      </div>

                      <p
                        className={`text-xs leading-snug ${
                          isUrgent ? 'font-semibold text-slate-100' : 'font-medium text-slate-300'
                        }`}
                      >
                        {item.headline}
                      </p>

                      {isUrgent && urgency.reasons.length > 0 && (
                        <p
                          data-testid={`audit-slide-urgency-reasons-${item.slideNumber}`}
                          className={`text-[11px] leading-relaxed ${
                            isCritical ? 'text-rose-200/95' : 'text-amber-200/95'
                          }`}
                        >
                          <span className="font-semibold">Critério Marketing 4.0: </span>
                          {urgency.reasons.join(' · ')}
                        </p>
                      )}

                      <p
                        data-testid={`audit-slide-diagnosis-${item.slideNumber}`}
                        className={`text-[11px] leading-relaxed ${
                          isUrgent ? 'text-slate-200' : 'text-slate-500'
                        }`}
                      >
                        <span className="font-semibold text-slate-400">Diagnóstico: </span>
                        {diagnosisText}
                      </p>

                      {slideSins.length > 0 && (
                        <p className="text-[11px] text-rose-300 leading-relaxed">
                          <span className="font-semibold">Pecado mortal: </span>
                          {slideSins.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
                      <div
                        className="w-32 space-y-1"
                        title={`Escala calibrada da rubrica: ${item.impactScore.toFixed(2)}/${item.maxImpactScore.toFixed(2)}`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span
                            data-testid={`audit-slide-score10-${item.slideNumber}`}
                            className={`font-semibold ${
                              !isUrgent
                                ? 'text-emerald-400'
                                : isCritical
                                  ? 'text-rose-400'
                                  : 'text-amber-400'
                            }`}
                          >
                            {(item.impactPercent / 10).toFixed(1)}/10
                          </span>
                          <span className={isUrgent ? 'text-slate-300' : 'text-slate-400'}>
                            {item.impactPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              !isUrgent
                                ? 'bg-emerald-400/80'
                                : isCritical
                                  ? 'bg-rose-400'
                                  : 'bg-amber-400'
                            }`}
                            style={{ width: `${Math.max(4, item.impactPercent)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onPolishSingleSlide && (
                          <button
                            type="button"
                            data-testid={`btn-polish-slide-${item.slideNumber}`}
                            onClick={() => onPolishSingleSlide(item.slideId)}
                            disabled={isBusyAny}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold disabled:opacity-55 transition-colors cursor-pointer whitespace-nowrap ${
                              isUrgent
                                ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-emerald-500/40 hover:text-emerald-300'
                            }`}
                          >
                            <Wand2
                              className={`w-3 h-3 shrink-0 ${
                                isThisSlidePolishing ? 'animate-spin' : ''
                              }`}
                            />
                            <span>
                              {isThisSlidePolishing ? 'Polindo...' : 'Polir este Slide com IA'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onJumpToEditSlide(item.slideId)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-slate-900 text-amber-300 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Editar Slide</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
