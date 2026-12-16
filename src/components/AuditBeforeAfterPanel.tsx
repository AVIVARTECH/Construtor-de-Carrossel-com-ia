import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  Edit3,
  Eye,
  GitCompare,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
} from 'lucide-react';
import {
  computeWordDiffSegments,
  GOLDEN_RULE_MIN_SLIDE_PERCENT,
  type AuditBeforeAfterComparison,
  type AuditSlideDiffItem,
} from '../utils/decisionLogic';

interface AuditBeforeAfterPanelProps {
  comparison: AuditBeforeAfterComparison;
  canRollbackAudit: boolean;
  isBusyAny: boolean;
  onRollbackAudit?: () => void;
  onRevertSingleSlide?: (slideId: string) => void;
  onJumpToEditSlide: (slideId: string) => void;
}

type DiffViewMode = 'side_by_side' | 'interactive_toggle';
type SlideScopeFilter = 'changed' | 'all';

function countWords(text: string): number {
  const trimmed = (text || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function formatDelta(before: number | null, after: number | null): {
  text: string;
  tone: 'positive' | 'negative' | 'neutral';
} | null {
  if (before === null || after === null) return null;
  const delta = after - before;
  if (delta > 0) return { text: `+${delta} pts`, tone: 'positive' };
  if (delta < 0) return { text: `${delta} pts`, tone: 'negative' };
  return { text: '0 pts', tone: 'neutral' };
}

const HighlightedText: React.FC<{
  beforeText: string;
  afterText: string;
  side: 'before' | 'after';
  highlightEnabled: boolean;
}> = ({ beforeText, afterText, side, highlightEnabled }) => {
  const { beforeTokens, afterTokens } = useMemo(
    () => computeWordDiffSegments(beforeText, afterText),
    [beforeText, afterText]
  );

  if (!highlightEnabled) {
    return <>{side === 'before' ? beforeText : afterText}</>;
  }

  const tokens = side === 'before' ? beforeTokens : afterTokens;
  return (
    <>
      {tokens.map((tok, idx) => {
        const suffix = idx < tokens.length - 1 ? ' ' : '';
        if (tok.kind === 'removed') {
          return (
            <React.Fragment key={idx}>
              <del className="bg-rose-500/15 text-rose-200 line-through decoration-rose-400/70 rounded-xs px-0.5">
                {tok.text}
              </del>
              {suffix}
            </React.Fragment>
          );
        }
        if (tok.kind === 'added') {
          return (
            <React.Fragment key={idx}>
              <ins className="bg-emerald-500/15 text-emerald-200 no-underline border-b border-emerald-400/50 rounded-xs px-0.5">
                {tok.text}
              </ins>
              {suffix}
            </React.Fragment>
          );
        }
        return (
          <React.Fragment key={idx}>
            {tok.text}
            {suffix}
          </React.Fragment>
        );
      })}
    </>
  );
};

export const AuditBeforeAfterPanel: React.FC<AuditBeforeAfterPanelProps> = ({
  comparison,
  canRollbackAudit,
  isBusyAny,
  onRollbackAudit,
  onRevertSingleSlide,
  onJumpToEditSlide,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<DiffViewMode>('side_by_side');
  const [scopeFilter, setScopeFilter] = useState<SlideScopeFilter>('changed');
  const [highlightWords, setHighlightWords] = useState(true);
  const [selectedSlideId, setSelectedSlideId] = useState<string>('all');
  const [toggleStage, setToggleStage] = useState<'after' | 'before'>('after');
  const [showRubricMatrix, setShowRubricMatrix] = useState(true);

  const changedSlides = useMemo(
    () => comparison.slideDiffs.filter((d) => d.changed),
    [comparison.slideDiffs]
  );

  // Reset interactive state & gently scroll into view whenever a new comparison arrives
  useEffect(() => {
    setIsCollapsed(false);
    setToggleStage('after');
    setScopeFilter(changedSlides.length > 0 ? 'changed' : 'all');
    setSelectedSlideId(
      comparison.mode === 'single_slide' && changedSlides.length === 1
        ? changedSlides[0].slideId
        : 'all'
    );
    setShowRubricMatrix(Boolean(comparison.rubricDiffs && comparison.rubricDiffs.length > 0));

    if (panelRef.current && typeof panelRef.current.scrollIntoView === 'function') {
      panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [comparison.executedAt, comparison.mode, changedSlides.length]);

  const visibleSlides = useMemo(() => {
    const base = scopeFilter === 'changed' && changedSlides.length > 0
      ? changedSlides
      : comparison.slideDiffs;
    return base;
  }, [scopeFilter, changedSlides, comparison.slideDiffs]);

  const activeRenderedSlides: AuditSlideDiffItem[] = useMemo(() => {
    if (selectedSlideId === 'all') return visibleSlides;
    const found = visibleSlides.find((s) => s.slideId === selectedSlideId);
    return found ? [found] : visibleSlides;
  }, [selectedSlideId, visibleSlides]);

  const selectedIndex = useMemo(() => {
    if (selectedSlideId === 'all') return -1;
    return visibleSlides.findIndex((s) => s.slideId === selectedSlideId);
  }, [selectedSlideId, visibleSlides]);

  const overallDelta = formatDelta(
    comparison.beforeOverallPercent,
    comparison.afterOverallPercent
  );
  const weakestDelta = formatDelta(
    comparison.beforeWeakestSlidePercent,
    comparison.afterWeakestSlidePercent
  );

  const rescuedStats = useMemo(() => {
    const initiallyWeak = comparison.slideDiffs.filter(
      (d) => d.beforeScorePercent !== null && d.beforeScorePercent < GOLDEN_RULE_MIN_SLIDE_PERCENT
    );
    const rescued = initiallyWeak.filter(
      (d) => d.afterScorePercent !== null && d.afterScorePercent >= GOLDEN_RULE_MIN_SLIDE_PERCENT
    );
    return {
      totalWeakBefore: initiallyWeak.length,
      rescuedCount: rescued.length,
    };
  }, [comparison.slideDiffs]);

  const modeLabel =
    comparison.mode === 'batch_weak_slides'
      ? 'Polimento em Lote (< 80%)'
      : comparison.mode === 'single_slide'
        ? 'Polimento Cirúrgico Individual'
        : 'Orquestração Nível 100';

  const handleStepSlide = (direction: -1 | 1) => {
    if (visibleSlides.length === 0) return;
    if (selectedIndex === -1) {
      setSelectedSlideId(visibleSlides[0].slideId);
      return;
    }
    const nextIdx = (selectedIndex + direction + visibleSlides.length) % visibleSlides.length;
    setSelectedSlideId(visibleSlides[nextIdx].slideId);
  };

  return (
    <div
      ref={panelRef}
      data-testid="audit-before-after-panel"
      data-comparison-mode={comparison.mode}
      className="bg-slate-950 border border-emerald-500/35 rounded-xl p-4 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <GitCompare className="w-4 h-4 shrink-0" />
              <span>Comparativo Interativo Antes × Depois</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-medium text-amber-300">{modeLabel}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono tabular-nums text-slate-400">
              {changedSlides.length} slide{changedSlides.length === 1 ? '' : 's'} alterado
              {changedSlides.length === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {comparison.summaryHeadline ||
              'Revise cada alteração palavra por palavra, compare notas por rubrica de Marketing 4.0 ou reverta individualmente.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canRollbackAudit && onRollbackAudit && (
            <button
              type="button"
              data-testid="audit-comparison-rollback-btn"
              onClick={onRollbackAudit}
              disabled={isBusyAny}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-amber-300 border border-slate-700 hover:border-amber-400/60 hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar versão anterior</span>
            </button>
          )}
          <button
            type="button"
            data-testid="audit-comparison-collapse-btn"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isCollapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                <span>Expandir</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                <span>Recolher</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="space-y-4">
          {/* KPI Delta Row (4 crisp tabular metrics) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
              <div className="text-[11px] text-slate-400">Nota Geral Calibrada</div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums text-sm font-semibold">
                <span className="text-slate-400">
                  {comparison.beforeOverallPercent !== null
                    ? `${comparison.beforeOverallPercent}%`
                    : '—'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="text-emerald-400">
                  {comparison.afterOverallPercent !== null
                    ? `${comparison.afterOverallPercent}%`
                    : '—'}
                </span>
                {overallDelta && (
                  <span
                    className={`text-[11px] ${
                      overallDelta.tone === 'positive'
                        ? 'text-emerald-400'
                        : overallDelta.tone === 'negative'
                          ? 'text-rose-400'
                          : 'text-slate-400'
                    }`}
                  >
                    ({overallDelta.text})
                  </span>
                )}
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
              <div className="text-[11px] text-slate-400">Menor Slide do Carrossel</div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums text-sm font-semibold">
                <span className="text-slate-400">
                  {comparison.beforeWeakestSlidePercent !== null
                    ? `${comparison.beforeWeakestSlidePercent}%`
                    : '—'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span
                  className={
                    comparison.afterWeakestSlidePercent !== null &&
                    comparison.afterWeakestSlidePercent >= GOLDEN_RULE_MIN_SLIDE_PERCENT
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  }
                >
                  {comparison.afterWeakestSlidePercent !== null
                    ? `${comparison.afterWeakestSlidePercent}%`
                    : '—'}
                </span>
                {weakestDelta && (
                  <span
                    className={`text-[11px] ${
                      weakestDelta.tone === 'positive'
                        ? 'text-emerald-400'
                        : weakestDelta.tone === 'negative'
                          ? 'text-rose-400'
                          : 'text-slate-400'
                    }`}
                  >
                    ({weakestDelta.text})
                  </span>
                )}
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
              <div className="text-[11px] text-slate-400">Slides Elevados ≥ 80%</div>
              <div className="flex items-baseline gap-1.5 font-mono tabular-nums text-sm font-semibold">
                <span className="text-emerald-400">
                  {rescuedStats.totalWeakBefore > 0
                    ? `${rescuedStats.rescuedCount}/${rescuedStats.totalWeakBefore}`
                    : `${changedSlides.length} polido${changedSlides.length === 1 ? '' : 's'}`}
                </span>
                <span className="text-[11px] font-sans font-normal text-slate-400">
                  {rescuedStats.totalWeakBefore > 0
                    ? 'atingiram a Regra de Ouro'
                    : 'nesta execução'}
                </span>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 space-y-1">
              <div className="text-[11px] text-slate-400">Pecados Mortais Detectados</div>
              <div className="flex items-center gap-1.5 font-mono tabular-nums text-sm font-semibold">
                <span className="text-slate-400">{comparison.beforeDeadlySinsCount}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span
                  className={
                    comparison.afterDeadlySinsCount === 0 ? 'text-emerald-400' : 'text-amber-300'
                  }
                >
                  {comparison.afterDeadlySinsCount}
                </span>
                {comparison.beforeDeadlySinsCount > comparison.afterDeadlySinsCount && (
                  <span className="text-[11px] text-emerald-400">
                    (-{comparison.beforeDeadlySinsCount - comparison.afterDeadlySinsCount})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Marketing 4.0 Rubrics Before × After Matrix */}
          {comparison.rubricDiffs && comparison.rubricDiffs.length > 0 && (
            <div
              data-testid="audit-comparison-rubrics"
              className="border border-slate-800 rounded-lg bg-slate-900/40 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setShowRubricMatrix((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 hover:bg-slate-900/80 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Evolução nas 6 Rubricas de Marketing 4.0 (Antes × Depois)</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-normal text-slate-400">
                  <span>{showRubricMatrix ? 'Ocultar matriz' : 'Ver matriz'}</span>
                  {showRubricMatrix ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>

              {showRubricMatrix && (
                <div className="border-t border-slate-800/80 p-3.5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
                  {comparison.rubricDiffs.map((rubric) => {
                    const deltaInfo = formatDelta(rubric.beforePercent, rubric.afterPercent);
                    const beforePct = rubric.beforePercent ?? 0;
                    const afterPct = rubric.afterPercent ?? beforePct;
                    return (
                      <div key={rubric.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-200 font-medium truncate">
                            {rubric.label}
                          </span>
                          <span className="font-mono tabular-nums shrink-0 flex items-center gap-1.5">
                            <span className="text-slate-500">
                              {rubric.beforePercent !== null ? `${rubric.beforePercent}` : '—'}
                            </span>
                            <ArrowRight className="w-3 h-3 text-slate-600" />
                            <span
                              className={
                                afterPct >= 85
                                  ? 'text-emerald-400 font-semibold'
                                  : afterPct >= 75
                                    ? 'text-amber-300 font-semibold'
                                    : 'text-rose-400 font-semibold'
                              }
                            >
                              {rubric.afterPercent !== null ? `${rubric.afterPercent}/100` : '—'}
                            </span>
                            {deltaInfo && (
                              <span
                                className={
                                  deltaInfo.tone === 'positive'
                                    ? 'text-emerald-400'
                                    : deltaInfo.tone === 'negative'
                                      ? 'text-rose-400'
                                      : 'text-slate-500'
                                }
                              >
                                ({deltaInfo.text})
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="h-1 w-full bg-slate-900 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-slate-600 rounded-full"
                              style={{ width: `${Math.max(2, Math.min(100, beforePct))}%` }}
                            />
                          </div>
                          <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                afterPct >= 85
                                  ? 'bg-emerald-400'
                                  : afterPct >= 75
                                    ? 'bg-amber-400'
                                    : 'bg-rose-400'
                              }`}
                              style={{ width: `${Math.max(2, Math.min(100, afterPct))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Focused Cycles Executed */}
          {comparison.cycles.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">
                Resumo da Execução Cirúrgica
              </div>
              <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-slate-900/50">
                {comparison.cycles.map((c) => (
                  <div
                    key={c.cycle}
                    className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-amber-400 mr-2">
                        Ciclo {c.cycle}
                      </span>
                      <span className="font-medium text-slate-100">{c.focusTitle}</span>
                      {c.improvements.length > 0 && (
                        <p className="text-slate-400 mt-0.5 leading-relaxed">
                          {c.improvements.slice(0, 2).join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="font-mono tabular-nums text-slate-300 shrink-0">
                      {c.scoreBefore !== null && c.scoreAfter !== null
                        ? `${c.scoreBefore}% → ${c.scoreAfter}%`
                        : c.scoreAfter !== null
                          ? `${c.scoreAfter}%`
                          : 'Aplicado'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Slide Diff Controls Toolbar */}
          {comparison.slideDiffs.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 border-t border-slate-800/80 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Inspeção Detalhada por Slide</span>
                  </span>

                  {/* Scope filter: Changed vs All */}
                  <div
                    role="group"
                    aria-label="Filtrar slides no comparativo"
                    className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5"
                  >
                    <button
                      type="button"
                      data-testid="audit-diff-scope-changed"
                      onClick={() => {
                        setScopeFilter('changed');
                        setSelectedSlideId('all');
                      }}
                      aria-pressed={scopeFilter === 'changed'}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        scopeFilter === 'changed'
                          ? 'bg-emerald-400 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Alterados ({changedSlides.length})
                    </button>
                    <button
                      type="button"
                      data-testid="audit-diff-scope-all"
                      onClick={() => {
                        setScopeFilter('all');
                        setSelectedSlideId('all');
                      }}
                      aria-pressed={scopeFilter === 'all'}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        scopeFilter === 'all'
                          ? 'bg-emerald-400 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Todos ({comparison.slideDiffs.length})
                    </button>
                  </div>
                </div>

                {/* View Mode + Word Diff Highlight Toggle */}
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    role="group"
                    aria-label="Modo de visualização do comparativo"
                    className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5"
                  >
                    <button
                      type="button"
                      data-testid="audit-diff-view-side-by-side"
                      onClick={() => setViewMode('side_by_side')}
                      aria-pressed={viewMode === 'side_by_side'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === 'side_by_side'
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Columns2 className="w-3 h-3 shrink-0" />
                      <span>Lado a Lado</span>
                    </button>
                    <button
                      type="button"
                      data-testid="audit-diff-view-toggle"
                      onClick={() => setViewMode('interactive_toggle')}
                      aria-pressed={viewMode === 'interactive_toggle'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === 'interactive_toggle'
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Eye className="w-3 h-3 shrink-0" />
                      <span>Alternar Antes/Depois</span>
                    </button>
                  </div>

                  {viewMode === 'side_by_side' && (
                    <button
                      type="button"
                      data-testid="audit-diff-word-highlight-btn"
                      onClick={() => setHighlightWords((prev) => !prev)}
                      aria-pressed={highlightWords}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        highlightWords
                          ? 'bg-slate-900 border-emerald-500/45 text-emerald-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>{highlightWords ? 'Diff de palavras: Ativo' : 'Diff de palavras'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive Slide Selector Tabs + Stepper */}
              {visibleSlides.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Selecionar slide para inspeção Antes × Depois"
                    className="flex flex-wrap items-center gap-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedSlideId === 'all'}
                      onClick={() => setSelectedSlideId('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        selectedSlideId === 'all'
                          ? 'bg-slate-800 border-amber-400/60 text-amber-300 font-semibold'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Ver todos ({visibleSlides.length})
                    </button>
                    {visibleSlides.map((diff) => {
                      const delta = formatDelta(diff.beforeScorePercent, diff.afterScorePercent);
                      const isSelected = selectedSlideId === diff.slideId;
                      return (
                        <button
                          key={diff.slideId}
                          type="button"
                          role="tab"
                          data-testid={`audit-diff-tab-slide-${diff.slideNumber}`}
                          aria-selected={isSelected}
                          onClick={() => setSelectedSlideId(diff.slideId)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? 'bg-slate-800 border-emerald-400/60 text-emerald-300 font-semibold'
                              : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          Slide {String(diff.slideNumber).padStart(2, '0')}
                          {delta ? ` ${delta.text.replace(' pts', '')}` : ''}
                        </button>
                      );
                    })}
                  </div>

                  {selectedSlideId !== 'all' && (
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStepSlide(-1)}
                        aria-label="Slide anterior no comparativo"
                        className="p-1.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 px-1">
                        {selectedIndex + 1}/{visibleSlides.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepSlide(1)}
                        aria-label="Próximo slide no comparativo"
                        className="p-1.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Interactive Before/After Global Flip Control (when in Alternar mode) */}
              {viewMode === 'interactive_toggle' && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2">
                  <span className="text-[11px] text-slate-300">
                    Alternância instantânea no mesmo enquadramento para comparar ritmo de leitura mobile:
                  </span>
                  <div
                    role="group"
                    aria-label="Alternar visualização entre Antes e Depois"
                    className="inline-flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5"
                  >
                    <button
                      type="button"
                      data-testid="audit-diff-flip-before"
                      onClick={() => setToggleStage('before')}
                      aria-pressed={toggleStage === 'before'}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        toggleStage === 'before'
                          ? 'bg-slate-700 text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Original (Antes)
                    </button>
                    <button
                      type="button"
                      data-testid="audit-diff-flip-after"
                      onClick={() => setToggleStage('after')}
                      aria-pressed={toggleStage === 'after'}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        toggleStage === 'after'
                          ? 'bg-emerald-400 text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Polido com IA (Depois)
                    </button>
                  </div>
                </div>
              )}

              {/* Rendered Slide Diff Cards */}
              {activeRenderedSlides.length === 0 ? (
                <div className="border border-slate-800 rounded-lg bg-slate-900/40 p-4 text-xs text-slate-400">
                  Nenhum slide teve alteração textual neste ciclo. Clique em &ldquo;Todos&rdquo; para conferir o estado completo.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-slate-900/35">
                  {activeRenderedSlides.map((diff) => {
                    const scoreDelta = formatDelta(diff.beforeScorePercent, diff.afterScorePercent);
                    const beforeWords = countWords(`${diff.beforeHeadline} ${diff.beforeBody}`);
                    const afterWords = countWords(`${diff.afterHeadline} ${diff.afterBody}`);
                    const wordDelta = afterWords - beforeWords;
                    const kickerChanged =
                      (diff.beforeKicker || '').trim() !== (diff.afterKicker || '').trim();

                    return (
                      <div
                        key={diff.slideId}
                        data-testid={`audit-diff-card-${diff.slideNumber}`}
                        className="p-3.5 space-y-3 text-xs"
                      >
                        {/* Slide Diff Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-mono font-semibold tabular-nums text-amber-400">
                              Slide {String(diff.slideNumber).padStart(2, '0')}
                            </span>
                            {diff.fiveAStageLabel && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-sky-300 font-medium">
                                  {diff.fiveAStageLabel}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="font-mono tabular-nums text-[11px] text-slate-400">
                              {beforeWords} → {afterWords} palavras
                              {wordDelta !== 0
                                ? ` (${wordDelta > 0 ? `+${wordDelta}` : wordDelta})`
                                : ''}
                            </span>
                            {!diff.changed && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-[11px] text-slate-400">Mantido intacto</span>
                              </>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {diff.beforeScorePercent !== null && diff.afterScorePercent !== null && (
                              <span className="font-mono tabular-nums text-xs font-semibold flex items-center gap-1.5">
                                <span className="text-slate-400">{diff.beforeScorePercent}%</span>
                                <ArrowRight className="w-3 h-3 text-slate-500" />
                                <span
                                  className={
                                    diff.afterScorePercent >= GOLDEN_RULE_MIN_SLIDE_PERCENT
                                      ? 'text-emerald-400'
                                      : 'text-amber-300'
                                  }
                                >
                                  {diff.afterScorePercent}%
                                </span>
                                {scoreDelta && (
                                  <span
                                    className={`text-[11px] ${
                                      scoreDelta.tone === 'positive'
                                        ? 'text-emerald-400'
                                        : scoreDelta.tone === 'negative'
                                          ? 'text-rose-400'
                                          : 'text-slate-400'
                                    }`}
                                  >
                                    ({scoreDelta.text})
                                  </span>
                                )}
                              </span>
                            )}

                            {diff.changed && onRevertSingleSlide && (
                              <button
                                type="button"
                                data-testid={`audit-diff-revert-slide-${diff.slideNumber}`}
                                onClick={() => onRevertSingleSlide(diff.slideId)}
                                disabled={isBusyAny}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-950 text-slate-300 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 disabled:opacity-55 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Undo2 className="w-3 h-3 shrink-0" />
                                <span>Reverter slide</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onJumpToEditSlide(diff.slideId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-950 text-amber-300 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Edit3 className="w-3 h-3 shrink-0" />
                              <span>Editar</span>
                            </button>
                          </div>
                        </div>

                        {/* View Mode 1: Side-by-Side Detailed Diff */}
                        {viewMode === 'side_by_side' ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
                            <div className="bg-slate-950/90 border border-slate-800/90 rounded-lg p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px] border-b border-slate-800/70 pb-1.5">
                                <span className="font-semibold text-slate-400">
                                  Antes (Original)
                                </span>
                                {diff.beforeScorePercent !== null && (
                                  <span className="font-mono tabular-nums text-slate-400">
                                    {diff.beforeScorePercent}%
                                  </span>
                                )}
                              </div>
                              {(diff.beforeKicker || kickerChanged) && (
                                <div className="text-[11px] font-mono text-slate-500">
                                  <HighlightedText
                                    beforeText={diff.beforeKicker || ''}
                                    afterText={diff.afterKicker || ''}
                                    side="before"
                                    highlightEnabled={highlightWords && diff.changed}
                                  />
                                </div>
                              )}
                              <div className="font-semibold text-slate-300 leading-snug">
                                <HighlightedText
                                  beforeText={diff.beforeHeadline}
                                  afterText={diff.afterHeadline}
                                  side="before"
                                  highlightEnabled={highlightWords && diff.changed}
                                />
                              </div>
                              <p className="text-slate-400 leading-relaxed text-[11px]">
                                <HighlightedText
                                  beforeText={diff.beforeBody}
                                  afterText={diff.afterBody}
                                  side="before"
                                  highlightEnabled={highlightWords && diff.changed}
                                />
                              </p>
                              {diff.beforeDiagnosis && (
                                <p className="text-[11px] text-amber-300/80 border-t border-slate-800/70 pt-2 leading-relaxed">
                                  <span className="font-semibold text-slate-400">Diagnóstico anterior: </span>
                                  {diff.beforeDiagnosis}
                                </p>
                              )}
                            </div>

                            <div className="bg-emerald-500/[0.04] border border-emerald-500/30 rounded-lg p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px] border-b border-emerald-500/20 pb-1.5">
                                <span className="font-semibold text-emerald-300">
                                  Depois (Polido com IA)
                                </span>
                                {diff.afterScorePercent !== null && (
                                  <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                                    {diff.afterScorePercent}%
                                  </span>
                                )}
                              </div>
                              {(diff.afterKicker || kickerChanged) && (
                                <div className="text-[11px] font-mono text-amber-300/90">
                                  <HighlightedText
                                    beforeText={diff.beforeKicker || ''}
                                    afterText={diff.afterKicker || ''}
                                    side="after"
                                    highlightEnabled={highlightWords && diff.changed}
                                  />
                                </div>
                              )}
                              <div className="font-semibold text-slate-100 leading-snug">
                                <HighlightedText
                                  beforeText={diff.beforeHeadline}
                                  afterText={diff.afterHeadline}
                                  side="after"
                                  highlightEnabled={highlightWords && diff.changed}
                                />
                              </div>
                              <p className="text-slate-200 leading-relaxed text-[11px]">
                                <HighlightedText
                                  beforeText={diff.beforeBody}
                                  afterText={diff.afterBody}
                                  side="after"
                                  highlightEnabled={highlightWords && diff.changed}
                                />
                              </p>
                              {diff.afterDiagnosis && (
                                <p className="text-[11px] text-emerald-200/85 border-t border-emerald-500/20 pt-2 leading-relaxed">
                                  <span className="font-semibold text-emerald-300">Nova leitura QA: </span>
                                  {diff.afterDiagnosis}
                                </p>
                              )}
                            </div>
                          </div>
                        ) : (
                          /* View Mode 2: Interactive In-Place Flip Card */
                          <div
                            className={`rounded-lg border p-3.5 space-y-2 transition-colors ${
                              toggleStage === 'after'
                                ? 'bg-emerald-500/[0.05] border-emerald-500/35'
                                : 'bg-slate-950 border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] border-b border-slate-800/80 pb-1.5">
                              <span
                                className={
                                  toggleStage === 'after'
                                    ? 'font-semibold text-emerald-300'
                                    : 'font-semibold text-slate-400'
                                }
                              >
                                {toggleStage === 'after'
                                  ? 'Visualizando: Versão Polida (Depois)'
                                  : 'Visualizando: Versão Original (Antes)'}
                              </span>
                              <span className="font-mono tabular-nums text-slate-300">
                                {toggleStage === 'after'
                                  ? diff.afterScorePercent !== null
                                    ? `${diff.afterScorePercent}%`
                                    : '—'
                                  : diff.beforeScorePercent !== null
                                    ? `${diff.beforeScorePercent}%`
                                    : '—'}
                              </span>
                            </div>

                            {(toggleStage === 'after' ? diff.afterKicker : diff.beforeKicker) && (
                              <div className="text-[11px] font-mono text-amber-300/90">
                                {toggleStage === 'after' ? diff.afterKicker : diff.beforeKicker}
                              </div>
                            )}
                            <div className="text-sm font-semibold text-slate-100 leading-snug">
                              {toggleStage === 'after' ? diff.afterHeadline : diff.beforeHeadline}
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {toggleStage === 'after' ? diff.afterBody : diff.beforeBody}
                            </p>
                            {(toggleStage === 'after'
                              ? diff.afterDiagnosis
                              : diff.beforeDiagnosis) && (
                              <p className="text-[11px] text-slate-400 border-t border-slate-800/70 pt-2">
                                {toggleStage === 'after'
                                  ? diff.afterDiagnosis
                                  : diff.beforeDiagnosis}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
