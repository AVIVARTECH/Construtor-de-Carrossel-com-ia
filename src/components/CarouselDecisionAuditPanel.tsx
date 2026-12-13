import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Gauge,
  ArrowUpDown,
  Edit3,
  Volume2,
  Compass,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Award,
  Zap,
} from 'lucide-react';
import {
  sortSlideDecisions,
  hasAuditPendingItems,
  type CarouselDecisionReport,
  type SlideSortMode,
} from '../utils/decisionLogic';
import type { CarouselBriefing, SlideItem } from '../utils/carouselLogic';
import {
  analyzeCarouselHeuristics,
  type CarouselQualityMeta,
  type HookAlternative,
} from '../utils/editorialExcellence';
import { AuditExportShareBar } from './AuditExportShareBar';

interface CarouselDecisionAuditPanelProps {
  report: CarouselDecisionReport | null;
  isEvaluating: boolean;
  isOptimizing?: boolean;
  error: string | null;
  lastOptimizationSummary?: string | null;
  qualityMeta?: CarouselQualityMeta | null;
  hookAlternatives?: HookAlternative[];
  briefing?: CarouselBriefing;
  slides?: SlideItem[];
  slideCount: number;
  hasGlobalBackgroundImage: boolean;
  onEvaluate: () => void;
  onOptimizeWithAI?: () => void;
  onApplyHookAlternative?: (hook: HookAlternative) => void;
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
  error,
  lastOptimizationSummary = null,
  qualityMeta = null,
  hookAlternatives = [],
  briefing,
  slides,
  slideCount,
  hasGlobalBackgroundImage,
  onEvaluate,
  onOptimizeWithAI,
  onApplyHookAlternative,
  onSpeakText,
  onJumpToEditSlide,
  onNotify,
}) => {
  const [sortMode, setSortMode] = useState<SlideSortMode>('score_asc');

  const sortedSlides = useMemo(() => {
    if (!report) return [];
    return sortSlideDecisions(report.slideScores, sortMode);
  }, [report, sortMode]);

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
    () => (report ? report.slideScores.filter((s) => s.impactPercent < 78).length : 0),
    [report]
  );

  return (
    <section
      id="auditoria"
      aria-label="Auditoria Calibrada, Pontuação e Ordenação de Slides"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-5 overflow-hidden"
    >
      {/* Header — responsive action wrapping prevents horizontal clipping on 390px mobile */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">Avaliação Calibrada</span>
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
            5. Auditoria, Pontuação &amp; Ordenação de Slides
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Avalie seu carrossel com probabilidades calibradas de aprovação (Sim/Não), classificação estratégica por canal, rubricas de qualidade e ordenação automática dos slides que merecem ajustes primeiro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end min-w-0">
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
              onClick={onOptimizeWithAI}
              disabled={isOptimizing || isEvaluating}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer max-w-full"
            >
              <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isOptimizing ? 'animate-spin' : ''}`} />
              <span>
                {isOptimizing ? 'Elevando Carrossel...' : 'Elevar para Nível 100'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onEvaluate}
            disabled={isEvaluating || isOptimizing || slideCount === 0}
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

      {/* Live Mobile Scannability & Editorial Heuristic X-Ray */}
      {heuristics && (
        <div className="bg-slate-950/85 border border-slate-800/90 rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Raio-X Editorial &amp; Escaneabilidade Mobile</span>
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
                Heurística {heuristics.scoreEstimate}/100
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
              Pronto para pontuar, classificar e ordenar seus {slideCount} slides
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Em uma única análise rápida, o sistema verifica gancho da capa, CTA, leitura mobile e alinhamento ao público, classifica o arquétipo do conteúdo e ranqueia cada slide do mais fraco ao mais forte para edição cirúrgica.
            </p>
          </div>
          <button
            type="button"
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
              <div className="text-[11px] text-slate-400">Índice Geral Calibrado</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono tabular-nums text-amber-400">
                  {report.overallScorePercent}%
                </span>
                <span className="text-xs text-slate-400">média de {report.rubrics.length} rubricas</span>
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
              <div className="text-sm font-semibold text-slate-100 truncate">
                {nextActionCategory ? nextActionCategory.selectedLabel : 'Revisar Slides'}
              </div>
              {nextActionCategory && (
                <div className="text-[11px] font-mono tabular-nums text-amber-400/90">
                  Confiança {formatPercent(nextActionCategory.confidence)}
                </div>
              )}
            </div>
          </div>

          {/* Closed-Loop Surgical Optimization Callout when pending criteria are detected */}
          {needsOptimization && onOptimizeWithAI && (
            <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-semibold text-amber-300">
                  Oportunidade de elevar o carrossel para o Nível 100
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {failedChecksCount > 0
                    ? `${failedChecksCount} verificação(ões) abaixo da meta`
                    : `Índice geral em ${report.overallScorePercent}%`}
                  {weakSlidesCount > 0
                    ? ` · ${weakSlidesCount} slide(s) abaixo de 78%`
                    : ''}
                  . A IA multidisciplinar executa até 2 ciclos de polimento cirúrgico (gancho, slides intermediários, leitura mobile e slide final) e mantém automaticamente a versão de maior nota calibrada.
                </p>
              </div>
              <button
                type="button"
                onClick={onOptimizeWithAI}
                disabled={isOptimizing || isEvaluating}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer w-full md:w-auto md:shrink-0"
              >
                <Sparkles className={`w-4 h-4 shrink-0 ${isOptimizing ? 'animate-spin' : ''}`} />
                <span>
                  {isOptimizing
                    ? 'Elevando e Reavaliando...'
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

          {/* Grid: Yes/No Checks (Left 6) + Quality Rubrics (Right 6) */}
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

            {/* 2. Ordered Quality Rubrics (score) */}
            <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                  <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                  <span>Rubricas de Qualidade Editorial</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Escala 0.00–4.00
                </span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {report.rubrics.map((rubric) => (
                  <div key={rubric.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100">{rubric.label}</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{rubric.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-semibold font-mono tabular-nums text-amber-300">
                          {rubric.score.toFixed(2)}/{rubric.maxScore.toFixed(2)} · {rubric.normalizedPercent}%
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-400">
                          {rubric.topLabel} · Conf. {formatPercent(rubric.confidence)}
                        </div>
                      </div>
                    </div>

                    <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          rubric.normalizedPercent >= 75
                            ? 'bg-emerald-400'
                            : rubric.normalizedPercent >= 50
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

          {/* 4. Per-Slide Scoring & Interactive Sorting */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                  <ArrowUpDown className="w-4 h-4 text-amber-400" />
                  <span>Ranking &amp; Ordenação por Slide</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Ordene os slides por prioridade de melhoria ou maior impacto e clique para abrir o editor do slide diretamente.
                </p>
              </div>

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

            <div className="divide-y divide-slate-800/80">
              {sortedSlides.map((item) => (
                <div
                  key={item.slideId}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold tabular-nums text-amber-400">
                        Slide {String(item.slideNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-300">{item.roleLabel}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span
                        className={`font-medium ${
                          item.impactPercent >= 75
                            ? 'text-emerald-400'
                            : item.impactPercent >= 50
                            ? 'text-amber-300'
                            : 'text-rose-400'
                        }`}
                      >
                        {item.impactLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 truncate">{item.headline}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-28 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-slate-300">
                          {item.impactScore.toFixed(2)}/{item.maxImpactScore.toFixed(2)}
                        </span>
                        <span className="text-amber-400 font-semibold">{item.impactPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.impactPercent >= 75
                              ? 'bg-emerald-400'
                              : item.impactPercent >= 50
                              ? 'bg-amber-400'
                              : 'bg-rose-400'
                          }`}
                          style={{ width: `${Math.max(4, item.impactPercent)}%` }}
                        />
                      </div>
                    </div>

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
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
