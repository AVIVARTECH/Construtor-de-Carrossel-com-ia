import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  Edit3,
  FlaskConical,
  Loader2,
  Palette,
  Scale,
  Sigma,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { CarouselBriefing, SlideItem } from '../utils/carouselLogic';
import type { TypographySettings } from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import type { CarouselDecisionReport } from '../utils/decisionLogic';
import {
  AUDIT_PROFILE_LIST,
  MOBILE_HEAVY_MAX_WORDS,
  MOBILE_IDEAL_MAX_WORDS,
  buildEditorialHierarchyHandoffs,
  executeSurgicalAuditFix,
  exportMultidisciplinaryAuditMarkdown,
  listAvailableSurgicalFixes,
  runMultidisciplinaryAudit,
  type AuditFindingItem,
  type AuditHandoffPacket,
  type AuditProfileId,
  type DisciplineAuditResult,
  type NeuralMultidisciplinaryVerdict,
  type SlideMathProfile,
  type SurgicalAuditFixKind,
  type SurgicalAuditFixPatch,
} from '../utils/multidisciplinaryAuditEngine';
import {
  runQualityLabBenchmark,
  type QualityLabBenchmarkRun,
} from '../utils/qualityLabEngine';
import { apiFetch } from '../utils/apiClient';

type StudioViewTab =
  | 'overview_8d'
  | 'math_logic'
  | 'design_engineering'
  | 'neural_council'
  | 'quality_lab';

interface MultidisciplinaryAuditStudioProps {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  caption: string;
  hashtags: string[];
  typography: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  decisionReport?: CarouselDecisionReport | null;
  cognitiveContext?: string;
  cognitiveSummaryLabel?: string;
  onApplySurgicalPatch: (patch: SurgicalAuditFixPatch) => void;
  onApplyAiSlideFix: (
    slideId: string,
    fixedFields: Pick<SlideItem, 'kicker' | 'headline' | 'body' | 'visualPrompt' | 'designTip'>,
    summary: string
  ) => void;
  onDispatchAuditHandoff?: (packet: AuditHandoffPacket) => void;
  onJumpToEditSlide: (slideId: string) => void;
  onNotify?: (message: string) => void;
}

function toneForScore(score: number): {
  text: string;
  bar: string;
  stroke: string;
} {
  if (score >= 90) {
    return { text: 'text-emerald-400', bar: 'bg-emerald-400', stroke: '#34d399' };
  }
  if (score >= 78) {
    return { text: 'text-amber-300', bar: 'bg-amber-400', stroke: '#fbbf24' };
  }
  if (score >= 62) {
    return { text: 'text-amber-400', bar: 'bg-amber-500', stroke: '#f59e0b' };
  }
  return { text: 'text-rose-400', bar: 'bg-rose-400', stroke: '#fb7185' };
}

/**
 * Clean, high-contrast 8-axis Radar Chart rendered in crisp inline SVG.
 */
const EightDisciplineRadarSvg: React.FC<{ disciplines: DisciplineAuditResult[] }> = ({
  disciplines,
}) => {
  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 108;
  const count = disciplines.length;
  const rings = [25, 50, 75, 100];

  const pointAt = (index: number, percent: number, extraRadius = 0) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (percent / 100) * maxRadius + extraRadius;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const dataPolygon = disciplines
    .map((d, i) => {
      const p = pointAt(i, d.score);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[330px] h-auto select-none"
        role="img"
        aria-label="Gráfico radar das 8 disciplinas da auditoria multidisciplinar"
      >
        {/* Concentric octagon rings */}
        {rings.map((ring) => {
          const pts = disciplines
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke={ring === 100 ? '#334155' : '#1e293b'}
              strokeWidth={ring === 100 ? 1.2 : 1}
              strokeDasharray={ring === 75 ? '3 3' : undefined}
            />
          );
        })}

        {/* Radial spokes */}
        {disciplines.map((d, i) => {
          const outer = pointAt(i, 100);
          return (
            <line
              key={d.id}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#1e293b"
              strokeWidth={1}
            />
          );
        })}

        {/* Active data area */}
        <polygon
          points={dataPolygon}
          fill="rgba(251, 191, 36, 0.16)"
          stroke="#fbbf24"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {disciplines.map((d, i) => {
          const p = pointAt(i, d.score);
          const tone = toneForScore(d.score);
          return (
            <circle
              key={`dot-${d.id}`}
              cx={p.x}
              cy={p.y}
              r={4}
              fill={tone.stroke}
              stroke="#020617"
              strokeWidth={1.5}
            />
          );
        })}

        {/* Perimeter legible labels + score */}
        {disciplines.map((d, i) => {
          const lp = pointAt(i, 100, 26);
          const anchor =
            Math.abs(lp.x - cx) < 12 ? 'middle' : lp.x > cx ? 'start' : 'end';
          const dy = lp.y < cy - maxRadius * 0.7 ? -2 : lp.y > cy + maxRadius * 0.7 ? 10 : 4;
          return (
            <g key={`lbl-${d.id}`}>
              <text
                x={lp.x}
                y={lp.y + dy}
                textAnchor={anchor}
                fill="#cbd5e1"
                fontSize="10.5"
                fontWeight="600"
              >
                {d.shortLabel}
              </text>
              <text
                x={lp.x}
                y={lp.y + dy + 12}
                textAnchor={anchor}
                fill={toneForScore(d.score).stroke}
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
                fontWeight="700"
              >
                {d.score}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Dual-layer Slide Word Density Bars + Estimated Retention Curve SVG Chart.
 */
const SlideRhythmRetentionSvg: React.FC<{ profiles: SlideMathProfile[] }> = ({ profiles }) => {
  if (profiles.length === 0) return null;
  const width = 560;
  const height = 195;
  const padL = 36;
  const padR = 36;
  const padT = 22;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxWords = Math.max(36, ...profiles.map((p) => p.totalWords));
  const stepX = plotW / Math.max(1, profiles.length);
  const barW = Math.min(34, stepX * 0.48);

  const retentionPath = profiles
    .map((p, idx) => {
      const x = padL + stepX * idx + stepX / 2;
      const y = padT + plotH * (1 - p.estimatedRetentionPercent / 100);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const idealWordLineY = padT + plotH * (1 - MOBILE_IDEAL_MAX_WORDS / maxWords);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[420px] h-auto select-none"
        role="img"
        aria-label="Gráfico de densidade de palavras e curva de retenção estimada por slide"
      >
        {/* Horizontal grid lines (retention %) */}
        {[25, 50, 75, 100].map((pct) => {
          const y = padT + plotH * (1 - pct / 100);
          return (
            <g key={pct}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#1e293b" strokeWidth={1} />
              <text
                x={width - padR + 6}
                y={y + 3}
                fill="#64748b"
                fontSize="9.5"
                fontFamily="ui-monospace, monospace"
              >
                {pct}%
              </text>
            </g>
          );
        })}

        {/* Ideal mobile density guide line */}
        <line
          x1={padL}
          y1={idealWordLineY}
          x2={width - padR}
          y2={idealWordLineY}
          stroke="#fbbf24"
          strokeWidth={1}
          strokeDasharray="4 4"
          opacity={0.55}
        />
        <text
          x={padL + 2}
          y={Math.max(12, idealWordLineY - 4)}
          fill="#fbbf24"
          fontSize="9"
          fontFamily="ui-monospace, monospace"
        >
          Faixa mobile ideal (≤{MOBILE_IDEAL_MAX_WORDS} pal.)
        </text>

        {/* Word load bars */}
        {profiles.map((p, idx) => {
          const cx = padL + stepX * idx + stepX / 2;
          const barH = Math.max(4, (p.totalWords / maxWords) * plotH);
          const barY = padT + plotH - barH;
          const isHeavy = p.totalWords > MOBILE_HEAVY_MAX_WORDS;
          return (
            <g key={p.slideId}>
              <rect
                x={cx - barW / 2}
                y={barY}
                width={barW}
                height={barH}
                rx={3}
                fill={isHeavy ? 'rgba(251, 113, 133, 0.35)' : 'rgba(56, 189, 248, 0.28)'}
                stroke={isHeavy ? '#fb7185' : '#38bdf8'}
                strokeWidth={1}
              />
              <text
                x={cx}
                y={barY - 4}
                textAnchor="middle"
                fill={isHeavy ? '#fda4af' : '#94a3b8'}
                fontSize="9.5"
                fontFamily="ui-monospace, monospace"
              >
                {p.totalWords}p
              </text>
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="10"
                fontFamily="ui-monospace, monospace"
                fontWeight="600"
              >
                S{String(p.slideNumber).padStart(2, '0')}
              </text>
            </g>
          );
        })}

        {/* Retention curve line */}
        <path
          d={retentionPath}
          fill="none"
          stroke="#34d399"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Retention points */}
        {profiles.map((p, idx) => {
          const cx = padL + stepX * idx + stepX / 2;
          const cy = padT + plotH * (1 - p.estimatedRetentionPercent / 100);
          return (
            <circle
              key={`ret-${p.slideId}`}
              cx={cx}
              cy={cy}
              r={3.5}
              fill="#34d399"
              stroke="#020617"
              strokeWidth={1.5}
            />
          );
        })}

        {/* Left axis label */}
        <text
          x={4}
          y={padT + 4}
          fill="#64748b"
          fontSize="9"
          fontFamily="ui-monospace, monospace"
        >
          Pal.
        </text>
      </svg>
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400/50 border border-sky-400 inline-block" />
          <span>Carga de palavras por slide</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-400 inline-block" />
          <span>Curva de retenção estimada (%)</span>
        </span>
      </div>
    </div>
  );
};

export const MultidisciplinaryAuditStudio: React.FC<MultidisciplinaryAuditStudioProps> = ({
  briefing,
  slides,
  caption,
  hashtags,
  typography,
  designPlan = null,
  decisionReport = null,
  cognitiveContext,
  cognitiveSummaryLabel,
  onApplySurgicalPatch,
  onApplyAiSlideFix,
  onDispatchAuditHandoff,
  onJumpToEditSlide,
  onNotify,
}) => {
  const [profileId, setProfileId] = useState<AuditProfileId>('editorial_universal');
  const [activeTab, setActiveTab] = useState<StudioViewTab>('overview_8d');
  const [expandedDisciplineId, setExpandedDisciplineId] = useState<string | null>(null);
  const [selectedFindingSlides, setSelectedFindingSlides] = useState<Record<string, number>>({});

  // Deep Neural Council state
  const [neuralVerdict, setNeuralVerdict] = useState<NeuralMultidisciplinaryVerdict | null>(null);
  const [isRunningNeural, setIsRunningNeural] = useState(false);
  const [neuralError, setNeuralError] = useState<string | null>(null);

  // Surgical AI fix per finding state
  const [fixingKey, setFixingKey] = useState<string | null>(null);
  const [lastFixNote, setLastFixNote] = useState<string | null>(null);

  // Quality Lab benchmark state
  const [labRun, setLabRun] = useState<QualityLabBenchmarkRun | null>(null);

  const audit = useMemo(
    () =>
      runMultidisciplinaryAudit({
        briefing,
        slides,
        caption,
        hashtags,
        typography,
        designPlan,
        decisionReport,
        profileId,
        cognitiveSummaryLabel,
      }),
    [
      briefing,
      slides,
      caption,
      hashtags,
      typography,
      designPlan,
      decisionReport,
      profileId,
      cognitiveSummaryLabel,
    ]
  );

  const availableDeterministicFixes = useMemo(
    () => listAvailableSurgicalFixes(audit, slides),
    [audit, slides]
  );

  const editorialHandoffs = useMemo(
    () => buildEditorialHierarchyHandoffs(audit, neuralVerdict),
    [audit, neuralVerdict]
  );

  const handleRunDeterministicFix = (kind: SurgicalAuditFixKind) => {
    const patch = executeSurgicalAuditFix({
      kind,
      briefing,
      slides,
      typography,
    });
    if (patch.appliedCount === 0) {
      onNotify?.(patch.summary);
      return;
    }
    onApplySurgicalPatch(patch);
    setLastFixNote(patch.summary);
    onNotify?.(patch.summary);
  };

  const handleApplyAiPointFix = async (params: {
    key: string;
    slideNumber: number;
    discipline: string;
    diagnosis: string;
    surgicalAction: string;
  }) => {
    const targetSlide = slides.find((s) => s.slideNumber === params.slideNumber);
    if (!targetSlide) {
      onNotify?.(`Slide ${params.slideNumber} não encontrado para correção pontual.`);
      return;
    }

    setFixingKey(params.key);
    setNeuralError(null);
    try {
      const response = await apiFetch('/api/audit/apply-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          cognitiveContext,
          slide: targetSlide,
          totalSlides: slides.length,
          discipline: params.discipline,
          diagnosis: params.diagnosis,
          surgicalAction: params.surgicalAction,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.fixedSlide) {
        const errMsg =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'Não foi possível aplicar a correção pontual agora.';
        setNeuralError(errMsg);
        onNotify?.(errMsg);
        return;
      }

      const summary =
        typeof data.changeSummary === 'string' && data.changeSummary.trim()
          ? `Slide ${String(params.slideNumber).padStart(2, '0')} corrigido (${params.discipline}): ${data.changeSummary}`
          : `Correção pontual aplicada no Slide ${String(params.slideNumber).padStart(2, '0')}.`;

      onApplyAiSlideFix(targetSlide.id, data.fixedSlide, summary);
      setLastFixNote(summary);
      onNotify?.(summary);
    } catch {
      const msg = 'Erro de rede ao executar correção pontual com IA.';
      setNeuralError(msg);
      onNotify?.(msg);
    } finally {
      setFixingKey(null);
    }
  };

  const handleRunNeuralCouncil = async () => {
    setIsRunningNeural(true);
    setNeuralError(null);
    setActiveTab('neural_council');
    try {
      const deterministicSummary = [
        `Perfil: ${audit.profile.label}`,
        `Índice Composto: ${audit.compositeScore.toFixed(1)}/100 (${audit.gradeLabel})`,
        `Fórmula: ${audit.formulaSummary}`,
        `Flesch PT-BR: ${audit.mathTelemetry.fleschPtBrIndex} | TTR: ${Math.round(audit.mathTelemetry.lexicalRichnessTtr * 100)}% | Entropia: ${audit.mathTelemetry.shannonEntropyBits} bits`,
        `Estatística: μ=${audit.mathTelemetry.meanWordsPerSlide} pal/slide, σ=${audit.mathTelemetry.stdDevWords}, CV=${Math.round(audit.mathTelemetry.coefficientOfVariation * 100)}%, Leitura=${audit.mathTelemetry.estimatedTotalReadSeconds}s`,
        `Retórica: Ethos ${audit.rhetoricBalance.ethosPercent}% / Pathos ${audit.rhetoricBalance.pathosPercent}% / Logos ${audit.rhetoricBalance.logosPercent}%`,
        `Design/WCAG: ${audit.typographyAudit.wcagTextBgRatio}:1 (${audit.typographyAudit.wcagLevel}) | Escala ${audit.typographyAudit.effectiveRatio}x`,
        `Pares redundantes (cos>=0.48): ${audit.redundantPairs.length} | Alertas prioritários: ${audit.topPriorities.map((p) => p.title).join('; ') || 'nenhum'}`,
      ].join('\n');

      const response = await apiFetch('/api/audit/multidisciplinary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          slides,
          caption,
          profileId: audit.profile.id,
          profileLabel: audit.profile.label,
          cognitiveContext,
          deterministicSummary,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.verdict) {
        const msg =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'Não foi possível concluir o parecer neural multidisciplinar.';
        setNeuralError(msg);
        onNotify?.(msg);
        return;
      }

      setNeuralVerdict(data.verdict as NeuralMultidisciplinaryVerdict);
      onNotify?.(
        `Parecer Neural Multidisciplinar concluído (${(data.verdict as NeuralMultidisciplinaryVerdict).rootCauseRemediationPlan.length} ações cirúrgicas).`
      );
    } catch {
      const msg = 'Erro de conexão ao consultar o Conselho Neural Multidisciplinar.';
      setNeuralError(msg);
      onNotify?.(msg);
    } finally {
      setIsRunningNeural(false);
    }
  };

  const handleExportDossierMarkdown = () => {
    const md = exportMultidisciplinaryAuditMarkdown(audit, briefing, neuralVerdict);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dossie-auditoria-multidisciplinar-${audit.profile.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify?.('Dossiê técnico multidisciplinar exportado em Markdown (.MD)!');
  };

  const handleRunBenchmark = () => {
    const result = runQualityLabBenchmark({
      versionLabel: `Auditoria 8D · ${audit.profile.shortLabel}`,
      typography,
    });
    setLabRun(result);
    onNotify?.(
      `Benchmark determinístico concluído em ${result.sampleCount} cenários multi-gênero (média ${result.summary.averageEvalLatencyMs} ms).`
    );
  };

  if (slides.length === 0) return null;

  const globalTone = toneForScore(audit.compositeScore);

  return (
    <div
      data-testid="multidisciplinary-audit-studio"
      className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
    >
      {/* Header + Composite Score + Action Bar */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-semibold">
              Central de Auditoria Multidisciplinar · 8 Disciplinas
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-300">
              {audit.profile.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-400">
              {audit.mathTelemetry.totalWords} pal. · ~{audit.mathTelemetry.estimatedTotalReadSeconds}s
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <h3 className="text-base sm:text-lg font-semibold text-slate-100">
              Decomposição Matemática, Lógica, Design &amp; Poder de Correção Pontual
            </h3>
            <span
              data-testid="multidisciplinary-composite-score"
              className={`text-xl font-bold font-mono tabular-nums ${globalTone.text}`}
            >
              {audit.compositeScore.toFixed(1)}/100
            </span>
            <span className="text-xs text-slate-400">{audit.gradeLabel}</span>
          </div>

          <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
            Avalia em tempo real linguística PT-BR (Flesch, TTR, Entropia), lógica formal (similaridade TF-IDF), estatística de ritmo, acessibilidade WCAG 2.1, contratos web, retórica Ethos/Pathos/Logos, rigor epistêmico e direção de arte — com correções pontuais reversíveis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportDossierMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Dossiê (.MD)</span>
          </button>

          <button
            type="button"
            data-testid="audit-run-neural-council-btn"
            onClick={handleRunNeuralCouncil}
            disabled={isRunningNeural}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isRunningNeural ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Brain className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isRunningNeural ? 'Executando Conselho Neural...' : 'Auditoria Neural Profunda (IA)'}
            </span>
          </button>
        </div>
      </div>

      {/* Horizontal Scalability: 5 Adaptive Audit Rigor Profiles */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-300">
            Perfil de Rigor &amp; Ponderação (Escala Horizontal)
          </span>
          <span className="text-[11px] text-slate-400">{audit.profile.description}</span>
        </div>

        <div
          role="group"
          aria-label="Selecionar perfil de rigor da auditoria"
          className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-lg p-1.5"
        >
          {AUDIT_PROFILE_LIST.map((prof) => {
            const active = prof.id === profileId;
            return (
              <button
                key={prof.id}
                type="button"
                aria-pressed={active}
                onClick={() => setProfileId(prof.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                {prof.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Autonomous Surgical Deterministic Fixes Bar (Only shown when real safe fixes are available) */}
      {availableDeterministicFixes.length > 0 && (
        <div
          data-testid="audit-surgical-fixes-bar"
          className="bg-slate-900/90 border border-amber-500/35 rounded-xl p-3.5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Poder de Correção Pontual · {availableDeterministicFixes.length} ajuste
                  {availableDeterministicFixes.length > 1 ? 's' : ''} seguro
                  {availableDeterministicFixes.length > 1 ? 's' : ''} disponível
                  {availableDeterministicFixes.length > 1 ? 'is' : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Cada correção salva automaticamente um ponto de restauração (Desfazer) antes de modificar cores, tipografia ou texto.
              </p>
            </div>

            <button
              type="button"
              data-testid="audit-apply-all-safe-fixes-btn"
              onClick={() => handleRunDeterministicFix('fix_all_safe')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Aplicar Todas ({availableDeterministicFixes.length})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {availableDeterministicFixes.map((fix) => (
              <div
                key={fix.kind}
                className="flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100">{fix.label}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">{fix.impactPreview}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunDeterministicFix(fix.kind)}
                  className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-900 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-400 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Corrigir
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Banner for Applied Surgical Correction */}
      {lastFixNote && (
        <div
          role="status"
          className="bg-emerald-500/10 border border-emerald-500/35 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{lastFixNote}</span>
          </div>
          <button
            type="button"
            onClick={() => setLastFixNote(null)}
            className="text-[11px] text-emerald-300/80 hover:text-emerald-200 cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Cross-Copilot Editorial Hierarchy Synchronization (01. Briefing -> 02. Copy -> 03. Design -> 04. Slides) */}
      {onDispatchAuditHandoff && (
        <div
          data-testid="audit-editorial-hierarchy-handoffs"
          className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-100">
              Sincronização em Cascata · Hierarquia Editorial (01 → 02 → 03 → 04)
            </span>
            <span className="text-[11px] text-slate-400">
              Envie diretrizes pontuais da auditoria diretamente para o copiloto responsável
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {editorialHandoffs.map((packet) => {
              const stageTone = toneForScore(packet.stageScore);
              const pendingCount = packet.directives.length;
              return (
                <div
                  key={packet.targetStep}
                  className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-100">{packet.stageLabel}</span>
                      <span className={`font-mono tabular-nums font-bold ${stageTone.text}`}>
                        {packet.stageScore}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {packet.copilotName} ·{' '}
                      {pendingCount > 0 ? (
                        <span className="text-amber-300 font-medium">
                          {pendingCount} diretriz{pendingCount > 1 ? 'es' : ''}
                        </span>
                      ) : (
                        <span className="text-emerald-400">Alinhado</span>
                      )}
                    </div>
                    {pendingCount > 0 && (
                      <p className="text-[11px] text-slate-300 line-clamp-2 leading-snug pt-0.5">
                        {packet.directives[0]}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid={`audit-handoff-btn-${packet.targetStep}`}
                    onClick={() => onDispatchAuditHandoff(packet)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      pendingCount > 0
                        ? 'bg-amber-400/15 text-amber-300 border border-amber-400/40 hover:bg-amber-400 hover:text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    <span>{pendingCount > 0 ? 'Enviar & Ajustar' : 'Abrir Etapa'}</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5 Focused Analytical Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Módulos da Auditoria Multidisciplinar"
        className="flex flex-wrap items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1"
      >
        {(
          [
            { id: 'overview_8d', label: 'Visão 8D & Fatoração', icon: Compass },
            { id: 'math_logic', label: 'Matemática, Lógica & Ritmo', icon: Sigma },
            { id: 'design_engineering', label: 'Design, WCAG & Engenharia', icon: Palette },
            { id: 'neural_council', label: 'Conselho Neural (IA)', icon: Brain },
            { id: 'quality_lab', label: 'Laboratório Benchmark', icon: FlaskConical },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-slate-800 text-amber-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: VISÃO 8D, RADAR SVG & FATORAÇÃO MATEMÁTICA                 */}
      {/* ================================================================= */}
      {activeTab === 'overview_8d' && (
        <div className="space-y-5">
          {/* Transparent Audit Formula Bar */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-300 shrink-0">Fatoração Exata:</span>
            <code className="font-mono tabular-nums text-[11px] text-amber-300 break-all">
              {audit.formulaSummary}
            </code>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 5: Crisp 8-Axis Radar SVG + What-If Gain Simulator */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-100">Mapa Polar das 8 Disciplinas</span>
                  <span className="font-mono tabular-nums text-slate-400">Escala 0–100%</span>
                </div>
                <EightDisciplineRadarSvg disciplines={audit.disciplines} />
              </div>

              {audit.whatIfSimulations.length > 0 && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-100">
                      Simulador de Alavancagem (Análise de Sensibilidade)
                    </span>
                    <span className="text-[11px] text-slate-400">Meta 95/100</span>
                  </div>
                  <div className="divide-y divide-slate-800/80 text-xs">
                    {audit.whatIfSimulations.map((sim) => (
                      <div key={sim.disciplineId} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-200 truncate">
                            {sim.disciplineLabel}
                          </span>
                          <span className="font-mono tabular-nums text-emerald-400 font-semibold shrink-0">
                            +{sim.projectedGlobalGainPoints.toFixed(1)} pts
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug">
                          {sim.primaryAction}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right 7: 8-Discipline Factorization Table + Expandable Findings & Point Fixes */}
            <div className="lg:col-span-7 bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
                <span className="font-semibold text-slate-100">
                  Matriz de Fatoração &amp; Diagnóstico por Disciplina
                </span>
                <span className="text-[11px] text-slate-400">Clique para inspecionar achados</span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {audit.disciplines.map((disc) => {
                  const tone = toneForScore(disc.score);
                  const isExpanded = expandedDisciplineId === disc.id;
                  const issueCount = disc.findings.filter(
                    (f) => f.severity === 'critico' || f.severity === 'alerta'
                  ).length;

                  return (
                    <div key={disc.id} className="py-3 first:pt-0 last:pb-0 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedDisciplineId(isExpanded ? null : disc.id)}
                        className="w-full text-left space-y-2 cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100 group-hover:text-amber-300 transition-colors">
                              <span>{disc.label}</span>
                              {issueCount > 0 && (
                                <span className="text-[11px] font-mono text-amber-400">
                                  · {issueCount} ponto{issueCount > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">{disc.fieldSummary}</p>
                          </div>

                          <div className="text-right font-mono tabular-nums shrink-0">
                            <div className={`text-sm font-bold ${tone.text}`}>{disc.score}/100</div>
                            <div className="text-[10px] text-slate-400">
                              Peso {(disc.weight * 100).toFixed(0)}% · +{disc.weightedContribution.toFixed(1)} pts
                            </div>
                          </div>
                        </div>

                        <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${tone.bar}`}
                            style={{ width: `${Math.max(4, disc.score)}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 font-mono tabular-nums">
                          {disc.keyMetrics.map((m, idx) => (
                            <span key={idx}>
                              {m.label}: <strong className="text-slate-200">{m.value}</strong>
                            </span>
                          ))}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="pt-2 space-y-2 border-t border-slate-800/70">
                          {disc.findings.map((finding: AuditFindingItem) => {
                            const affectedNums = finding.affectedSlideNumbers;
                            const chosenNum =
                              selectedFindingSlides[finding.id] !== undefined &&
                              affectedNums.includes(selectedFindingSlides[finding.id])
                                ? selectedFindingSlides[finding.id]
                                : affectedNums[0];
                            const targetSlide =
                              chosenNum !== undefined
                                ? slides.find((s) => s.slideNumber === chosenNum)
                                : null;
                            const actionKey = `${finding.id}-${chosenNum ?? 'global'}`;
                            const isFixingThis = fixingKey === actionKey;

                            return (
                              <div
                                key={finding.id}
                                className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="font-medium text-slate-100">{finding.title}</div>
                                  <div className="flex items-center gap-2 font-mono text-[10px] shrink-0">
                                    {finding.metric && (
                                      <span className="text-slate-400 tabular-nums">{finding.metric}</span>
                                    )}
                                    <span
                                      className={`uppercase ${
                                        finding.severity === 'critico'
                                          ? 'text-rose-400'
                                          : finding.severity === 'alerta'
                                          ? 'text-amber-300'
                                          : finding.severity === 'positivo'
                                          ? 'text-emerald-400'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {finding.severity}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-300 leading-relaxed">
                                  {finding.detail}
                                </p>
                                {finding.recommendation && (
                                  <p className="text-[11px] text-amber-200/90 leading-relaxed">
                                    Recomendação: {finding.recommendation}
                                  </p>
                                )}

                                {targetSlide &&
                                  (finding.severity === 'critico' || finding.severity === 'alerta') && (
                                    <div className="space-y-2 pt-1">
                                      {affectedNums.length > 1 && (
                                        <div
                                          role="group"
                                          aria-label="Selecionar slide afetado para correção"
                                          className="flex flex-wrap items-center gap-1"
                                        >
                                          <span className="text-[10px] text-slate-400 mr-1">
                                            Slide alvo:
                                          </span>
                                          {affectedNums.map((num) => {
                                            const active = num === chosenNum;
                                            return (
                                              <button
                                                key={num}
                                                type="button"
                                                aria-pressed={active}
                                                onClick={() =>
                                                  setSelectedFindingSlides((prev) => ({
                                                    ...prev,
                                                    [finding.id]: num,
                                                  }))
                                                }
                                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums transition-colors cursor-pointer ${
                                                  active
                                                    ? 'bg-amber-400 text-slate-950 font-semibold'
                                                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600'
                                                }`}
                                              >
                                                S{String(num).padStart(2, '0')}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      )}

                                      <div className="flex flex-wrap items-center gap-2">
                                        <button
                                          type="button"
                                          disabled={fixingKey !== null}
                                          onClick={() =>
                                            handleApplyAiPointFix({
                                              key: actionKey,
                                              slideNumber: targetSlide.slideNumber,
                                              discipline: disc.label,
                                              diagnosis: `${finding.title}: ${finding.detail}`,
                                              surgicalAction:
                                                finding.recommendation || finding.title,
                                            })
                                          }
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer"
                                        >
                                          {isFixingThis ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <Sparkles className="w-3 h-3" />
                                          )}
                                          <span>
                                            {isFixingThis
                                              ? `Corrigindo Slide ${String(targetSlide.slideNumber).padStart(2, '0')}...`
                                              : `Corrigir Slide ${String(targetSlide.slideNumber).padStart(2, '0')} com IA`}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => onJumpToEditSlide(targetSlide.id)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-amber-300 border border-slate-700 hover:border-amber-400 cursor-pointer"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                          <span>Editar Slide {String(targetSlide.slideNumber).padStart(2, '0')}</span>
                                        </button>
                                      </div>
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: MATEMÁTICA APLICADA, LÓGICA, RITMO & SIMILARIDADE TF-IDF   */}
      {/* ================================================================= */}
      {activeTab === 'math_logic' && (
        <div className="space-y-5">
          {/* 4-Column Mathematical Telemetry Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400">Flesch PT-BR (USP)</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-100">
                {audit.mathTelemetry.fleschPtBrIndex}/100
              </div>
              <div className="text-[11px] text-slate-400 leading-snug">
                {audit.mathTelemetry.fleschBandLabel}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400">Estatística de Carga (μ ± σ)</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-100">
                {audit.mathTelemetry.meanWordsPerSlide} ± {audit.mathTelemetry.stdDevWords}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                CV = {Math.round(audit.mathTelemetry.coefficientOfVariation * 100)}% · faixa{' '}
                {audit.mathTelemetry.minWordsSlide}–{audit.mathTelemetry.maxWordsSlide} pal.
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400">Entropia &amp; Riqueza Lexical</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-300">
                {audit.mathTelemetry.shannonEntropyBits} bits
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                TTR {Math.round(audit.mathTelemetry.lexicalRichnessTtr * 100)}% ·{' '}
                {audit.mathTelemetry.informationRateBitsPerSec} bits/s
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400">Retenção Média &amp; Leitura</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-400">
                {audit.mathTelemetry.averageRetentionPercent}%
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                ~{audit.mathTelemetry.estimatedTotalReadSeconds}s totais · max cos(θ){' '}
                {Math.round(audit.mathTelemetry.maxPairwiseSimilarity * 100)}%
              </div>
            </div>
          </div>

          {/* Retention & Word Load SVG Chart */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-100">
                Dinâmica de Carga Textual &amp; Curva de Retenção por Slide
              </span>
              <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                Modelo mobile 198 ppm + decaimento de rolagem
              </span>
            </div>
            <SlideRhythmRetentionSvg profiles={audit.slideProfiles} />
          </div>

          {/* Rhetorical Triad (Ethos / Pathos / Logos) */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-100">
                Tríade Retórica Aristotélica (Ethos · Pathos · Logos)
              </span>
              <span className="font-mono tabular-nums text-amber-300">
                Eixo: {audit.rhetoricBalance.dominantAxis}
              </span>
            </div>

            <div className="h-3 w-full bg-slate-950 rounded-md overflow-hidden flex">
              <div
                className="bg-sky-400 h-full transition-all"
                style={{ width: `${Math.max(4, audit.rhetoricBalance.ethosPercent)}%` }}
                title={`Ethos: ${audit.rhetoricBalance.ethosPercent}%`}
              />
              <div
                className="bg-amber-400 h-full transition-all"
                style={{ width: `${Math.max(4, audit.rhetoricBalance.pathosPercent)}%` }}
                title={`Pathos: ${audit.rhetoricBalance.pathosPercent}%`}
              />
              <div
                className="bg-emerald-400 h-full transition-all"
                style={{ width: `${Math.max(4, audit.rhetoricBalance.logosPercent)}%` }}
                title={`Logos: ${audit.rhetoricBalance.logosPercent}%`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
              <span className="text-sky-300">
                Ethos (Autoridade): {audit.rhetoricBalance.ethosPercent}%
              </span>
              <span className="text-amber-300">
                Pathos (Conexão Humana): {audit.rhetoricBalance.pathosPercent}%
              </span>
              <span className="text-emerald-300">
                Logos (Prova &amp; Lógica): {audit.rhetoricBalance.logosPercent}%
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{audit.rhetoricBalance.diagnosis}</p>
          </div>

          {/* N x N TF-IDF Cosine Similarity Matrix */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-100">
                Matriz de Ortogonalidade Semântica Inter-Slide (Cosseno TF-IDF)
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {audit.redundantPairs.length === 0
                  ? 'Zero redundância crítica (< 48%)'
                  : `${audit.redundantPairs.length} par(es) sobreposto(s)`}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="text-[11px] font-mono tabular-nums border-collapse">
                <thead>
                  <tr>
                    <th className="p-1.5 text-slate-500 text-left">Slide</th>
                    {slides.map((s) => (
                      <th key={s.id} className="p-1.5 text-slate-400 text-center">
                        S{String(s.slideNumber).padStart(2, '0')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {audit.similarityMatrix.map((row, rIdx) => (
                    <tr key={slides[rIdx]?.id || rIdx}>
                      <td className="p-1.5 text-slate-400 font-semibold">
                        S{String(slides[rIdx]?.slideNumber ?? rIdx + 1).padStart(2, '0')}
                      </td>
                      {row.map((val, cIdx) => {
                        const isDiag = rIdx === cIdx;
                        const pct = Math.round(val * 100);
                        const cellTone = isDiag
                          ? 'bg-slate-950 text-slate-600'
                          : val >= 0.48
                          ? 'bg-rose-500/25 text-rose-200 font-bold'
                          : val >= 0.3
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-slate-950/60 text-slate-400';
                        return (
                          <td
                            key={cIdx}
                            className={`p-1.5 text-center border border-slate-800/80 min-w-[44px] ${cellTone}`}
                          >
                            {isDiag ? '—' : `${pct}%`}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: DESIGN, GEOMETRIA WCAG 2.1 & ENGENHARIA WEB / CONTRATOS    */}
      {/* ================================================================= */}
      {activeTab === 'design_engineering' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* WCAG & Modular Typography Audit */}
          <div className="lg:col-span-6 bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
              <span className="font-semibold text-slate-100 flex items-center gap-2">
                <Scale className="w-4 h-4 text-amber-400" />
                <span>Geometria Tipográfica &amp; Contraste WCAG 2.1</span>
              </span>
              <span
                className={`font-mono font-semibold ${
                  audit.typographyAudit.wcagTextBgRatio >= 4.5
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {audit.typographyAudit.wcagLevel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-0.5">
                <div className="text-[11px] font-sans text-slate-400">Contraste Texto/Fundo</div>
                <div className="text-lg font-bold text-slate-100">
                  {audit.typographyAudit.wcagTextBgRatio}:1
                </div>
                <div className="text-[10px] text-slate-500">Mín. AA 4.5:1 · AAA 7.0:1</div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-0.5">
                <div className="text-[11px] font-sans text-slate-400">Contraste Destaque/Fundo</div>
                <div className="text-lg font-bold text-amber-300">
                  {audit.typographyAudit.wcagAccentBgRatio}:1
                </div>
                <div className="text-[10px] text-slate-500">Elementos de ênfase</div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-0.5">
                <div className="text-[11px] font-sans text-slate-400">Razão Título / Corpo</div>
                <div className="text-lg font-bold text-slate-100">
                  {audit.typographyAudit.effectiveRatio}x
                </div>
                <div className="text-[10px] text-slate-500">
                  Escalas {Math.round(audit.typographyAudit.headingScale * 100)}% /{' '}
                  {Math.round(audit.typographyAudit.bodyScale * 100)}%
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-0.5">
                <div className="text-[11px] font-sans text-slate-400">Escala Clássica Próxima</div>
                <div className="text-sm font-sans font-semibold text-slate-100 mt-1">
                  {audit.typographyAudit.nearestClassicalRatioName}
                </div>
                <div className="text-[10px] text-slate-500">
                  Ref. {audit.typographyAudit.nearestClassicalRatioValue}x (desvio{' '}
                  {audit.typographyAudit.deviationPercent}%)
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 pt-1">
              Tipografia ativa: <strong className="text-slate-200">{typography.headingFont}</strong>{' '}
              (títulos) + <strong className="text-slate-200">{typography.bodyFont}</strong> (corpo).
            </div>
          </div>

          {/* Web Engineering & Firestore Schema Contracts */}
          <div className="lg:col-span-6 bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
              <span className="font-semibold text-slate-100 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-amber-400" />
                <span>Engenharia Web &amp; Contratos de Schema Firestore</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-400">
                {audit.schemaChecks.filter((c) => c.withinContract).length}/{audit.schemaChecks.length} OK
              </span>
            </div>

            <div className="space-y-2.5">
              {audit.schemaChecks.map((chk) => (
                <div key={chk.field} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                    <span className="font-sans text-slate-200">{chk.field}</span>
                    <span
                      className={
                        chk.withinContract
                          ? chk.utilizationPercent >= 85
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                          : 'text-rose-400 font-bold'
                      }
                    >
                      {chk.maxUsed} / {chk.limit} ({chk.utilizationPercent}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        !chk.withinContract
                          ? 'bg-rose-400'
                          : chk.utilizationPercent >= 85
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(3, chk.utilizationPercent))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: CONSELHO NEURAL MULTIDISCIPLINAR (GEMINI INTERACTIONS API) */}
      {/* ================================================================= */}
      {activeTab === 'neural_council' && (
        <div className="space-y-4">
          {neuralError && (
            <div
              role="alert"
              className="bg-rose-950/60 border border-rose-500/40 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-200"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{neuralError}</span>
              </div>
              <button
                type="button"
                onClick={handleRunNeuralCouncil}
                disabled={isRunningNeural}
                className="px-3 py-1.5 rounded-md text-xs font-medium bg-rose-500/20 border border-rose-500/40 text-rose-100 hover:bg-rose-500/30 cursor-pointer"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {!neuralVerdict && !isRunningNeural && !neuralError && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="text-sm font-semibold text-slate-100">
                  Conselho Neural Interdisciplinar (Lógica · Linguística · Arte · Epistemologia)
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Envia a telemetria matemática real das 8 disciplinas + texto completo dos slides para raciocínio profundo via Gemini, retornando decomposição de premissas, crítica do Advogado do Diabo e um plano cirúrgico com correção em 1 clique por slide.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunNeuralCouncil}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer shrink-0"
              >
                <Brain className="w-4 h-4 shrink-0" />
                <span>Executar Inferência Profunda</span>
              </button>
            </div>
          )}

          {isRunningNeural && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 flex items-center gap-3 text-xs text-slate-300">
              <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
              <span>
                Processando decomposição lógica, crítica semiótica, revisão epistêmica e plano de correção cirúrgica...
              </span>
            </div>
          )}

          {neuralVerdict && (
            <div className="space-y-4">
              {/* Executive Verdict */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-300">Veredito Executivo do Conselho</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Modelo: {neuralVerdict.modelUsed}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {neuralVerdict.executiveVerdict}
                </p>
              </div>

              {/* Logical Decomposition & Devil's Advocate */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="font-semibold text-slate-100">
                    Decomposição Lógica &amp; Cadeia Inferencial
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {neuralVerdict.logicalDecomposition.inferentialChain}
                  </p>
                  {neuralVerdict.logicalDecomposition.corePremises.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[11px] font-medium text-slate-400">Premissas Centrais</div>
                      <ul className="space-y-1 text-[11px] text-slate-300">
                        {neuralVerdict.logicalDecomposition.corePremises.map((p, i) => (
                          <li key={i}>· {p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {neuralVerdict.logicalDecomposition.logicalGaps.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[11px] font-medium text-amber-300">
                        Saltos / Lacunas Lógicas
                      </div>
                      <ul className="space-y-1 text-[11px] text-amber-200/90">
                        {neuralVerdict.logicalDecomposition.logicalGaps.map((g, i) => (
                          <li key={i}>· {g}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-rose-300">
                      Teste de Estresse · Advogado do Diabo
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {neuralVerdict.logicalDecomposition.devilsAdvocateCritique}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 border-t border-slate-800 pt-2.5 text-[11px]">
                    {neuralVerdict.linguisticAndRhetoricalInsights.length > 0 && (
                      <div>
                        <span className="font-semibold text-sky-300">Linguística &amp; Retórica: </span>
                        <span className="text-slate-300">
                          {neuralVerdict.linguisticAndRhetoricalInsights.join(' · ')}
                        </span>
                      </div>
                    )}
                    {neuralVerdict.artAndDesignCritique.length > 0 && (
                      <div>
                        <span className="font-semibold text-amber-300">Arte &amp; Semiótica: </span>
                        <span className="text-slate-300">
                          {neuralVerdict.artAndDesignCritique.join(' · ')}
                        </span>
                      </div>
                    )}
                    {neuralVerdict.scientificAndEpistemicReview.length > 0 && (
                      <div>
                        <span className="font-semibold text-emerald-300">Rigor Epistêmico: </span>
                        <span className="text-slate-300">
                          {neuralVerdict.scientificAndEpistemicReview.join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Surgical Remediation Plan with 1-Click AI Point-Fix */}
              {neuralVerdict.rootCauseRemediationPlan.length > 0 && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                    <span className="font-semibold text-slate-100">
                      Plano de Correções Pontuais (Aplicação Direta por Slide)
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {neuralVerdict.rootCauseRemediationPlan.length} ações
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {neuralVerdict.rootCauseRemediationPlan.map((plan, idx) => {
                      const targetSlide =
                        plan.slideNumber !== null
                          ? slides.find((s) => s.slideNumber === plan.slideNumber)
                          : null;
                      const key = `neural-fix-${idx}`;
                      const isFixingThis = fixingKey === key;

                      return (
                        <div
                          key={key}
                          className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-mono text-[10px] uppercase font-semibold ${
                                  plan.priority === 'critica'
                                    ? 'text-rose-400'
                                    : plan.priority === 'alta'
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {plan.priority}
                              </span>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="font-mono text-amber-300 font-semibold">
                                {plan.slideNumber !== null
                                  ? `Slide ${String(plan.slideNumber).padStart(2, '0')}`
                                  : 'Escopo Global'}
                              </span>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="text-slate-400">{plan.discipline}</span>
                            </div>
                            <div className="font-medium text-slate-100">{plan.diagnosis}</div>
                            <div className="text-[11px] text-emerald-300/90">
                              Ação cirúrgica: {plan.surgicalAction}
                            </div>
                          </div>

                          {targetSlide && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={fixingKey !== null}
                                onClick={() =>
                                  handleApplyAiPointFix({
                                    key,
                                    slideNumber: targetSlide.slideNumber,
                                    discipline: plan.discipline,
                                    diagnosis: plan.diagnosis,
                                    surgicalAction: plan.surgicalAction,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {isFixingThis ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3 h-3" />
                                )}
                                <span>
                                  {isFixingThis ? 'Aplicando...' : 'Aplicar Correção Pontual'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onJumpToEditSlide(targetSlide.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-slate-900 text-amber-300 border border-slate-700 hover:border-amber-400 cursor-pointer whitespace-nowrap"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Editar</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: LABORATÓRIO DE BENCHMARK & REGRESSÃO MULTI-GÊNERO          */}
      {/* ================================================================= */}
      {activeTab === 'quality_lab' && (
        <div className="space-y-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400" />
                <span>Laboratório de Benchmark &amp; Portões Independentes (7 Gêneros)</span>
              </div>
              <p className="text-[11px] text-slate-400 max-w-2xl">
                Valida o motor de auditoria localmente contra 7 casos de regressão reais (devocional, tutorial técnico, estudo de caso, campanha, jornalismo, autoridade e lista) sem consumir cota da API.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunBenchmark}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-amber-300 border border-slate-700 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 transition-colors cursor-pointer shrink-0"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{labRun ? 'Reexecutar Benchmark' : 'Executar Benchmark Agora'}</span>
            </button>
          </div>

          {labRun && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums border-b border-slate-800 pb-2.5">
                <span className="text-emerald-400 font-semibold">
                  Portão Editorial: {labRun.summary.editorialGatePassCount}/{labRun.sampleCount} OK
                </span>
                <span className="text-slate-300">
                  Portão Visual: {labRun.summary.visualGatePassCount}/{labRun.sampleCount} OK
                </span>
                <span className="text-amber-300">
                  Latência Média: {labRun.summary.averageEvalLatencyMs} ms
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] text-slate-400 text-left">
                      <th className="py-2 pr-3">Cenário / Gênero</th>
                      <th className="py-2 px-2">Editorial</th>
                      <th className="py-2 px-2">Factual</th>
                      <th className="py-2 px-2">Visual</th>
                      <th className="py-2 px-2">WCAG</th>
                      <th className="py-2 pl-2 text-right font-mono">Tempo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {labRun.results.map((r) => (
                      <tr key={r.fixtureId}>
                        <td className="py-2 pr-3">
                          <div className="font-medium text-slate-200">{r.fixtureName}</div>
                          <div className="text-[10px] text-slate-500">{r.genre}</div>
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-emerald-400">
                          {r.gates.editorial.verdict}
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-amber-300">
                          {r.gates.factual.verdict} ({r.gates.factual.totalClaims})
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-slate-300">
                          {r.gates.visualAndExport.verdict}
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-emerald-400">
                          {r.gates.accessibilityReference.wcagContrastPassed ? 'OK' : 'Ajustar'}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-[11px] text-slate-400">
                          {r.gates.operational.deterministicEvalLatencyMs} ms
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
