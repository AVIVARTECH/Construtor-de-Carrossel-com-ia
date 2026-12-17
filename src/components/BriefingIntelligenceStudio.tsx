import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Wand2,
  Copy,
  Check,
  Layers,
  LayoutTemplate,
  Compass,
  Loader2,
  RotateCcw,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  SCRIPT_MODELS,
  type CarouselBriefing,
} from '../utils/carouselLogic';
import {
  BRIEFING_PRO_TEMPLATES,
  auditBriefingHeuristics,
  autoCalibrateBriefingHeuristics,
  buildNarrativeBlueprintPreview,
  exportExecutiveBriefingMarkdown,
  type BriefingAngleOption,
  type BriefingArchitectResult,
  type BriefingFunnelStage,
  type BriefingProTemplate,
} from '../utils/briefingIntelligenceLogic';

interface BriefingIntelligenceStudioProps {
  briefing: CarouselBriefing;
  architectResult: BriefingArchitectResult | null;
  isArchitecting: boolean;
  architectError: string | null;
  hasRollback: boolean;
  onGenerateArchitect: (params: {
    rawIdea: string;
    referenceText: string;
    funnelStage: BriefingFunnelStage;
  }) => void;
  onApplyBriefingPatch: (patch: Partial<CarouselBriefing>, label: string) => void;
  onRollbackBriefing: () => void;
  onNotify: (message: string) => void;
}

type StudioTab = 'arquiteto' | 'mapa' | 'templates';

const FUNNEL_OPTIONS: Array<{ id: BriefingFunnelStage; label: string; hint: string }> = [
  {
    id: 'topo_descoberta',
    label: 'Topo · Descoberta',
    hint: 'Alcance, curiosidade e compartilhamento',
  },
  {
    id: 'meio_autoridade',
    label: 'Meio · Autoridade',
    hint: 'Profundidade didática, método e salvamentos',
  },
  {
    id: 'fundo_conversao',
    label: 'Fundo · Conversão',
    hint: 'Quebra de objeções, prova e ação direta',
  },
];

export const BriefingIntelligenceStudio: React.FC<BriefingIntelligenceStudioProps> = ({
  briefing,
  architectResult,
  isArchitecting,
  architectError,
  hasRollback,
  onGenerateArchitect,
  onApplyBriefingPatch,
  onRollbackBriefing,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('arquiteto');
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(true);
  const [rawIdea, setRawIdea] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const [showReferenceInput, setShowReferenceInput] = useState(false);
  const [funnelStage, setFunnelStage] = useState<BriefingFunnelStage>('meio_autoridade');
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const audit = useMemo(() => auditBriefingHeuristics(briefing), [briefing]);
  const blueprint = useMemo(() => buildNarrativeBlueprintPreview(briefing), [briefing]);
  const activeScriptSpec = useMemo(
    () => SCRIPT_MODELS.find((m) => m.id === briefing.scriptModel),
    [briefing.scriptModel]
  );

  const handleAutoCalibrate = () => {
    const calibrated = autoCalibrateBriefingHeuristics(briefing);
    onApplyBriefingPatch(calibrated, 'Auditoria Heurística Calibrada');
  };

  const handleCopyExecutiveBrief = () => {
    const markdown = exportExecutiveBriefingMarkdown(briefing, architectResult);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(markdown)
        .then(() => {
          setCopiedMarkdown(true);
          onNotify('Briefing executivo em Markdown copiado para a área de transferência.');
          setTimeout(() => setCopiedMarkdown(false), 2200);
        })
        .catch(() => {});
    }
  };

  const handleApplyAngle = (angle: BriefingAngleOption) => {
    onApplyBriefingPatch(
      {
        theme: angle.theme,
        objective: angle.objective,
        tone: angle.tone,
        targetAudience: angle.targetAudience,
        cta: angle.cta,
        scriptModel: angle.scriptModel,
        slideCount: angle.recommendedSlides,
      },
      `Ângulo ${angle.id} (${angle.label})`
    );
  };

  const handleApplyTemplate = (tpl: BriefingProTemplate) => {
    onApplyBriefingPatch(tpl.patch, `Template "${tpl.name}"`);
  };

  const handleRunArchitect = () => {
    const ideaToSend = rawIdea.trim() || briefing.theme.trim();
    onGenerateArchitect({
      rawIdea: ideaToSend,
      referenceText: referenceText.trim(),
      funnelStage,
    });
  };

  return (
    <section
      id="briefing-intelligence-studio"
      data-testid="briefing-intelligence-studio"
      aria-labelledby="briefing-studio-heading"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Top Readiness & Heuristic Audit Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${
                  audit.score >= 88
                    ? 'text-emerald-400'
                    : audit.score >= 68
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              />
              <span id="briefing-studio-heading">Central de Inteligência do Briefing</span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span
              data-testid="briefing-readiness-score"
              className={`font-mono tabular-nums font-bold ${
                audit.score >= 88
                  ? 'text-emerald-400'
                  : audit.score >= 68
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {audit.score}/100
            </span>
            <span className="text-slate-400">{audit.readinessLabel}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-amber-300/90 font-medium">{audit.domainLabel}</span>
            {audit.extractedPromiseNumber !== null && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-300">
                  Promessa: {audit.extractedPromiseNumber} itens
                </span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Transforme uma ideia bruta ou texto-base em briefing executivo completo com 3 ângulos (A/B/C), valide coerência matemática e de canal em tempo real e visualize a arquitetura narrativa slide a slide.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {audit.autoFixableCount > 0 && (
            <button
              type="button"
              data-testid="btn-calibrate-briefing"
              onClick={handleAutoCalibrate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Calibrar Briefing ({audit.autoFixableCount})</span>
            </button>
          )}

          {hasRollback && (
            <button
              type="button"
              onClick={onRollbackBriefing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-slate-300 border border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Desfazer</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyExecutiveBrief}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-slate-200 border border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedMarkdown ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Brief Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-amber-400" />
                <span>Copiar Brief (MD)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsWorkspaceOpen((prev) => !prev)}
            aria-expanded={isWorkspaceOpen}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
          >
            <span>{isWorkspaceOpen ? 'Recolher' : 'Expandir'}</span>
            {isWorkspaceOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Inline Real-Time Heuristic Diagnostics */}
      {audit.issues.length > 0 ? (
        <ul
          data-testid="briefing-heuristic-issues"
          className="bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 space-y-1.5"
        >
          {audit.issues.map((issue) => (
            <li
              key={issue.id}
              className="text-[11px] flex flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-snug"
            >
              <span
                className={`font-semibold ${
                  issue.severity === 'alta'
                    ? 'text-rose-400'
                    : issue.severity === 'media'
                    ? 'text-amber-400'
                    : 'text-slate-300'
                }`}
              >
                {issue.title}:
              </span>
              <span className="text-slate-400">{issue.recommendation}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bg-slate-950/60 border border-emerald-500/25 rounded-xl px-3.5 py-2 text-[11px] text-emerald-400/95">
          Briefing calibrado: tema específico, matemática de slides compatível, formato nativo da plataforma, persona clara e CTA sem atrito.
        </div>
      )}

      {/* Expandable 3-Tool Strategic Workspace */}
      {isWorkspaceOpen && (
        <div className="space-y-4">
          {/* Tab Switcher */}
          <div
            role="tablist"
            aria-label="Ferramentas da Central de Inteligência do Briefing"
            className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'arquiteto'}
              onClick={() => setActiveTab('arquiteto')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                activeTab === 'arquiteto'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Arquiteto de Briefing IA (3 Ângulos A/B/C)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'mapa'}
              onClick={() => setActiveTab('mapa')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                activeTab === 'mapa'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Mapa Narrativo ({blueprint.length} Slides)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'templates'}
              onClick={() => setActiveTab('templates')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                activeTab === 'templates'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Templates Executivos ({BRIEFING_PRO_TEMPLATES.length} Nichos)</span>
            </button>
          </div>

          {/* TAB 1: Arquiteto de Briefing IA */}
          {activeTab === 'arquiteto' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                <div className="lg:col-span-6 space-y-1.5">
                  <label
                    htmlFor="briefing-architect-idea"
                    className="text-xs font-medium text-slate-200 block"
                  >
                    Ideia bruta, oferta ou pauta inicial
                  </label>
                  <input
                    id="briefing-architect-idea"
                    type="text"
                    value={rawIdea}
                    onChange={(e) => setRawIdea(e.target.value)}
                    placeholder={
                      briefing.theme
                        ? `Usar tema atual ou digite nova ideia (ex.: "${briefing.theme.slice(0, 56)}...")`
                        : 'Ex.: Quero divulgar minha consultoria financeira para médicos que ganham bem mas não investem'
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <label
                    htmlFor="briefing-funnel-select"
                    className="text-xs font-medium text-slate-200 block"
                  >
                    Estágio do Funil
                  </label>
                  <select
                    id="briefing-funnel-select"
                    value={funnelStage}
                    onChange={(e) => setFunnelStage(e.target.value as BriefingFunnelStage)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    {FUNNEL_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-3 flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="btn-run-briefing-architect"
                    disabled={isArchitecting}
                    onClick={handleRunArchitect}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isArchitecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{isArchitecting ? 'Arquitetando...' : 'Arquitetar Briefing IA'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setShowReferenceInput((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    {showReferenceInput
                      ? 'Ocultar texto-base / notas de referência'
                      : '+ Colar artigo, transcrição ou notas brutas como referência (opcional)'}
                  </span>
                </button>

                {showReferenceInput && (
                  <textarea
                    id="briefing-architect-reference"
                    rows={3}
                    maxLength={3500}
                    value={referenceText}
                    onChange={(e) => setReferenceText(e.target.value)}
                    placeholder="Cole aqui um trecho de artigo, transcrição de áudio, página de vendas ou anotações soltas para a IA extrair a tese, dores, provas e 3 ângulos estratégicos..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:border-amber-500"
                  />
                )}
              </div>

              {architectError && (
                <p role="alert" className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-3 py-2">
                  {architectError}
                </p>
              )}

              {/* Architect Output: Strategic Matrix + 3 Angles A/B/C */}
              {architectResult && (
                <div className="space-y-3.5 pt-2 border-t border-slate-800/80">
                  <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-100">
                        Matriz Estratégica ·{' '}
                        <span className="text-amber-300 font-medium">
                          {architectResult.domainLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onApplyBriefingPatch(
                            architectResult.recommendedPatch,
                            'Briefing Principal Recomendado pela IA'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Aplicar Briefing Principal</span>
                      </button>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">
                      <strong className="text-slate-300 font-medium">Tensão central:</strong>{' '}
                      {architectResult.coreTension}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px]">
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-200">Dores Mapeadas</div>
                        <ul className="space-y-1 text-slate-400 list-disc pl-4">
                          {architectResult.audiencePainPoints.map((p, idx) => (
                            <li key={`pain-${idx}`}>{p}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-200">Ganhos &amp; Provas</div>
                        <ul className="space-y-1 text-slate-400 list-disc pl-4">
                          {architectResult.desiredOutcomes.slice(0, 2).map((o, idx) => (
                            <li key={`out-${idx}`}>{o}</li>
                          ))}
                          {architectResult.proofAngles.slice(0, 1).map((pr, idx) => (
                            <li key={`proof-${idx}`} className="text-slate-300">
                              {pr}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-200">Clichês Proibidos</div>
                        <ul className="space-y-1 text-rose-300/80 list-disc pl-4">
                          {architectResult.bannedCliches.map((c, idx) => (
                            <li key={`cliche-${idx}`}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* 3 Angles A / B / C */}
                  <div
                    data-testid="briefing-angles-grid"
                    className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    {architectResult.angles.map((angle) => {
                      const isActive =
                        briefing.theme.trim().toLowerCase() ===
                        angle.theme.trim().toLowerCase();
                      return (
                        <div
                          key={angle.id}
                          className={`rounded-xl border p-3.5 bg-slate-950 flex flex-col justify-between gap-2.5 ${
                            isActive
                              ? 'border-amber-400 ring-1 ring-amber-400/40'
                              : 'border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-slate-100">
                                Ângulo {angle.id} · {angle.label}
                              </span>
                              <span className="font-mono tabular-nums text-[10px] text-amber-300">
                                {angle.recommendedSlides} slides
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-200 leading-snug">
                              {angle.theme}
                            </p>
                            <p className="text-[11px] text-amber-300/90 leading-snug">
                              Gancho: &ldquo;{angle.hookPreview}&rdquo;
                            </p>
                            <p className="text-[10px] text-slate-400 leading-snug">
                              {angle.rationale}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleApplyAngle(angle)}
                            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40'
                                : 'bg-slate-900 text-slate-100 border border-slate-700 hover:border-amber-400 hover:text-amber-300'
                            }`}
                          >
                            {isActive ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Ângulo {angle.id} Ativo</span>
                              </>
                            ) : (
                              <span>Aplicar Ângulo {angle.id}</span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Mapa Narrativo Previsto Slide a Slide */}
          {activeTab === 'mapa' && (
            <div data-testid="briefing-narrative-blueprint" className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  Modelo ativo:{' '}
                  <strong className="text-slate-200 font-medium">
                    {activeScriptSpec?.name || briefing.scriptModel}
                  </strong>
                </span>
                <span className="font-mono tabular-nums">
                  {blueprint.length} slides previstos · faixa ideal {audit.recommendedSlideRange.min}–{audit.recommendedSlideRange.max}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {blueprint.map((item) => (
                  <div
                    key={`bp-slide-${item.slideNumber}`}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold tabular-nums text-amber-400">
                        Slide {String(item.slideNumber).padStart(2, '0')}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-slate-500">
                        {item.wordBudget}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100">{item.role}</div>
                    <p className="text-[11px] text-slate-400 leading-snug">{item.goal}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Templates Executivos Multinicho */}
          {activeTab === 'templates' && (
            <div
              data-testid="briefing-pro-templates"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {BRIEFING_PRO_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-100">{tpl.name}</span>
                      <span className="text-amber-300/90 font-medium">{tpl.sector}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {tpl.patch.theme}
                    </p>
                    <p className="text-[10px] text-slate-400 leading-snug">{tpl.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="w-full px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-slate-100 border border-slate-700 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    Carregar Template
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
