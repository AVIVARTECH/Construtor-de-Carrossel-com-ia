import React, { useMemo, useState } from 'react';
import {
  PenTool,
  Copy,
  Check,
  Volume2,
  ArrowRight,
  AlertCircle,
  FileText,
  LayoutList,
  Sparkles,
  SpellCheck,
  Wand2,
  MessageSquareText,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import type { CarouselBriefing } from '../utils/carouselLogic';
import {
  AWARENESS_LEVELS,
  COPY_FRAMEWORKS,
  COPY_NICHES,
  COPY_REGISTERS,
  analyzeCopyQualityLocal,
  formatNumberedCopyScript,
  getCopyNicheSpec,
  getCopyStageLabel,
  getPlatformCopyPlaybook,
  type CopyCopilotResult,
  type CopyCopilotSlide,
  type CopyDirectorConfig,
  type CopyHookVariant,
  type CopyProofreadCategory,
  type CopySlideRewriteIntent,
} from '../utils/copyCopilotLogic';

interface CopyCopilotPanelProps {
  briefing: CarouselBriefing;
  summary: string;
  directorConfig: CopyDirectorConfig;
  copyResult: CopyCopilotResult | null;
  isGenerating: boolean;
  isProofreading: boolean;
  rewritingSlideNumber: number | null;
  error: string | null;
  onChangeSummary: (value: string) => void;
  onChangeDirectorConfig: (patch: Partial<CopyDirectorConfig>) => void;
  onGenerateCopy: () => void;
  onProofreadCopy: () => void;
  onApplyProofreadCorrections: () => void;
  onApplySafeTypographyFixes: () => void;
  onRewriteSingleSlide: (slideNumber: number, intent: CopySlideRewriteIntent) => void;
  onApplyHookVariant: (variant: CopyHookVariant) => void;
  onUpdateEditorialCaption: (caption: string) => void;
  onUpdateCopySlide: (
    slideNumber: number,
    patch: Partial<Pick<CopyCopilotSlide, 'kicker' | 'headline' | 'body'>>
  ) => void;
  onApplyCopyToCarousel: (slides: CopyCopilotSlide[], editorialCaption?: string) => void;
  onSpeakText: (text: string) => void;
  onNotify: (message: string) => void;
}

const PROOFREAD_CATEGORY_LABELS: Record<CopyProofreadCategory, string> = {
  ortografia: 'Ortografia',
  gramatica: 'Gramática',
  concordancia: 'Concordância',
  crase_regencia: 'Crase / Regência',
  pontuacao: 'Pontuação',
  coesao_contextual: 'Coesão Contextual',
  estilo_clareza: 'Estilo & Clareza',
  adequacao_nicho: 'Adequação ao Nicho',
};

const PROOFREAD_STATUS_STYLES: Record<
  'excelente' | 'ajustes_leves' | 'requer_revisao',
  { label: string; className: string }
> = {
  excelente: { label: 'Excelente', className: 'text-emerald-400' },
  ajustes_leves: { label: 'Ajustes leves', className: 'text-amber-300' },
  requer_revisao: { label: 'Requer revisão', className: 'text-rose-400' },
};

const REWRITE_INTENTS: Array<{ id: CopySlideRewriteIntent; label: string }> = [
  { id: 'mais_editorial', label: 'Mais Editorial' },
  { id: 'mais_persuasivo', label: 'Mais Persuasivo' },
  { id: 'encurtar_mobile', label: 'Encurtar Mobile' },
  { id: 'quebrar_cliche', label: 'Quebrar Clichê' },
  { id: 'mais_tecnico', label: 'Mais Técnico' },
];

export const CopyCopilotPanel: React.FC<CopyCopilotPanelProps> = ({
  briefing,
  summary,
  directorConfig,
  copyResult,
  isGenerating,
  isProofreading,
  rewritingSlideNumber,
  error,
  onChangeSummary,
  onChangeDirectorConfig,
  onGenerateCopy,
  onProofreadCopy,
  onApplyProofreadCorrections,
  onApplySafeTypographyFixes,
  onRewriteSingleSlide,
  onApplyHookVariant,
  onUpdateEditorialCaption,
  onUpdateCopySlide,
  onApplyCopyToCarousel,
  onSpeakText,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'script' | 'caption'>('cards');
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const liveNumberedScript = copyResult ? formatNumberedCopyScript(copyResult.slides) : '';
  const platformPlaybook = useMemo(
    () => getPlatformCopyPlaybook(briefing.platform),
    [briefing.platform]
  );
  const activeNicheSpec = useMemo(
    () => getCopyNicheSpec(directorConfig.nicheId),
    [directorConfig.nicheId]
  );
  const localDiagnostics = useMemo(
    () => (copyResult ? analyzeCopyQualityLocal(copyResult.slides, briefing.platform) : null),
    [copyResult, briefing.platform]
  );

  const isBusyAny = isGenerating || isProofreading || rewritingSlideNumber !== null;

  const handleCopyNumberedScript = async () => {
    if (!liveNumberedScript) return;
    try {
      await navigator.clipboard.writeText(liveNumberedScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
      onNotify('Roteiro enumerado do Copiloto de Copy copiado!');
    } catch {
      onNotify('Não foi possível copiar automaticamente. Alterne para "Texto Enumerado" para copiar.');
    }
  };

  const handleCopyCaption = async () => {
    const text = copyResult?.editorialCaption?.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
      onNotify('Legenda editorial copiada!');
    } catch {
      onNotify('Selecione a legenda manualmente para copiar.');
    }
  };

  return (
    <section
      id="copiloto-copy"
      aria-label="Copiloto de Copy — Direção Geral de Redação e Revisão Editorial"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">Direção Geral de Copywriting &amp; Revisão PT-BR</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{briefing.slideCount} slides</span>
            <span aria-hidden="true">·</span>
            <span>
              Meta {platformPlaybook.headlineWordRange[0]}–{platformPlaybook.headlineWordRange[1]} pal./título ·{' '}
              {platformPlaybook.bodyWordRange[0]}–{platformPlaybook.bodyWordRange[1]} pal./apoio
            </span>
          </div>
          <h2 className="text-lg font-semibold text-slate-100">
            Copiloto de Copy — Redação Editorial, Ganchos A/B/C &amp; Revisor Gramatical
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Escolha framework persuasivo, nicho com compliance, nível de consciência e registro editorial para gerar copy exata por slide, variações de capa, legenda autoral e revisão gramatical, ortográfica e contextual completa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {copyResult && (
            <button
              type="button"
              onClick={() => onSpeakText(copyResult.voiceSummary)}
              aria-label="Ouvir síntese do Copiloto de Copy"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 text-amber-300 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Ouvir Resumo</span>
            </button>
          )}
          <button
            type="button"
            data-testid="btn-proofread-copy"
            onClick={onProofreadCopy}
            disabled={isBusyAny}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-950 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-950/50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <SpellCheck className={`w-4 h-4 ${isProofreading ? 'animate-pulse' : ''}`} />
            <span>
              {isProofreading
                ? 'Revisando PT-BR & Contexto...'
                : copyResult
                  ? 'Revisar Gramática & Contexto'
                  : 'Revisar Carrossel Atual'}
            </span>
          </button>
          <button
            type="button"
            data-testid="btn-generate-copy-copilot"
            onClick={onGenerateCopy}
            disabled={isBusyAny}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PenTool className={`w-4 h-4 ${isGenerating ? 'animate-pulse' : ''}`} />
            <span>
              {isGenerating
                ? `Redigindo ${briefing.slideCount} Slides...`
                : `Gerar Copy (${briefing.slideCount} Slides)`}
            </span>
          </button>
        </div>
      </div>

      {/* Chief Copy Director Controls */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-4 space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="copy-framework" className="text-[11px] font-medium text-slate-300 block">
              Framework Persuasivo
            </label>
            <select
              id="copy-framework"
              value={directorConfig.frameworkId}
              onChange={(e) =>
                onChangeDirectorConfig({
                  frameworkId: e.target.value as CopyDirectorConfig['frameworkId'],
                })
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {COPY_FRAMEWORKS.map((fw) => (
                <option key={fw.id} value={fw.id}>
                  {fw.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="copy-niche" className="text-[11px] font-medium text-slate-300 block">
              Nicho &amp; Compliance
            </label>
            <select
              id="copy-niche"
              value={directorConfig.nicheId}
              onChange={(e) =>
                onChangeDirectorConfig({
                  nicheId: e.target.value as CopyDirectorConfig['nicheId'],
                })
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {COPY_NICHES.map((niche) => (
                <option key={niche.id} value={niche.id}>
                  {niche.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="copy-awareness" className="text-[11px] font-medium text-slate-300 block">
              Consciência (Schwartz)
            </label>
            <select
              id="copy-awareness"
              value={directorConfig.awarenessLevel}
              onChange={(e) =>
                onChangeDirectorConfig({
                  awarenessLevel: e.target.value as CopyDirectorConfig['awarenessLevel'],
                })
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {AWARENESS_LEVELS.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="copy-register" className="text-[11px] font-medium text-slate-300 block">
              Registro Editorial
            </label>
            <select
              id="copy-register"
              value={directorConfig.registerId}
              onChange={(e) =>
                onChangeDirectorConfig({
                  registerId: e.target.value as CopyDirectorConfig['registerId'],
                })
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {COPY_REGISTERS.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {reg.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pt-1">
          <div className="lg:col-span-7">
            <label htmlFor="copy-brand-voice-notes" className="sr-only">
              Diretrizes de voz da marca e palavras proibidas
            </label>
            <input
              id="copy-brand-voice-notes"
              type="text"
              maxLength={600}
              value={directorConfig.brandVoiceNotes}
              onChange={(e) => onChangeDirectorConfig({ brandVoiceNotes: e.target.value })}
              placeholder="Diretrizes de voz da marca / glossário / palavras proibidas (ex.: evitar gírias, usar vocabulário arquitetônico, falar em 1ª pessoa)"
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="lg:col-span-5 flex items-start gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-snug">{activeNicheSpec.complianceRule}</span>
          </div>
        </div>
      </div>

      {/* Synced Briefing Context + Optional Summary / Draft Input */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="copy-copilot-summary" className="text-xs font-medium text-slate-200">
              Resumo, rascunho ou fonte editorial para transformar em copy (opcional)
            </label>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {summary.length}/2500
            </span>
          </div>
          <textarea
            id="copy-copilot-summary"
            rows={4}
            maxLength={2500}
            value={summary}
            onChange={(e) => onChangeSummary(e.target.value)}
            placeholder="Cole aqui notas de aula, tese, artigo, dados reais do seu negócio ou rascunho bruto. Se ficar em branco, a direção de copy usa automaticamente o Briefing completo."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="lg:col-span-5 bg-slate-950/90 border border-slate-800 rounded-lg p-3.5 space-y-2.5">
          <div className="text-xs font-semibold text-slate-200 border-b border-slate-800/80 pb-2">
            Parâmetros Sincronizados do Briefing
          </div>
          <dl className="space-y-1.5 text-[11px]">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-500 shrink-0">Tema</dt>
              <dd className="text-slate-200 text-right truncate">{briefing.theme || '—'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-500 shrink-0">Público</dt>
              <dd className="text-slate-300 text-right truncate">{briefing.targetAudience || '—'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-500 shrink-0">Objetivo</dt>
              <dd className="text-slate-300 text-right truncate">{briefing.objective || '—'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-500 shrink-0">Tom</dt>
              <dd className="text-slate-300 text-right truncate">{briefing.tone || '—'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-500 shrink-0">Ritmo da Rede</dt>
              <dd className="text-amber-400 text-right truncate">{platformPlaybook.engagementTrigger}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Honest Error State */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-rose-950/60 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onGenerateCopy}
            disabled={isBusyAny}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            Tentar Novamente
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isGenerating && !copyResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 animate-pulse" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-32 rounded-lg bg-slate-950 border border-slate-800 p-4 space-y-2.5"
            >
              <div className="h-3 w-24 bg-slate-800 rounded" />
              <div className="h-4 w-5/6 bg-slate-800 rounded" />
              <div className="h-3 w-full bg-slate-800/80 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Output Area */}
      {copyResult && (
        <div className="space-y-4 pt-1">
          {/* Strategy Summary & Live Linguistic Diagnostics Strip */}
          {localDiagnostics && (
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-slate-100">
                    Diagnóstico Linguístico em Tempo Real
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      localDiagnostics.readabilityScore >= 85
                        ? 'text-emerald-400'
                        : localDiagnostics.readabilityScore >= 70
                          ? 'text-amber-300'
                          : 'text-rose-400'
                    }`}
                  >
                    Fluidez {localDiagnostics.readabilityScore}/100
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    Média {localDiagnostics.avgHeadlineWords} pal./título · {localDiagnostics.avgBodyWords} pal./apoio · ~{localDiagnostics.estimatedReadSeconds}s leitura
                  </span>
                </div>

                {localDiagnostics.autoFixableCount > 0 && (
                  <button
                    type="button"
                    onClick={onApplySafeTypographyFixes}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/35 hover:bg-amber-400/25 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Higienizar Pontuação ({localDiagnostics.autoFixableCount})</span>
                  </button>
                )}
              </div>

              {copyResult.directorStrategy?.editorialThesis && (
                <p className="text-[11px] text-slate-300 leading-relaxed border-t border-slate-800/80 pt-2">
                  <span className="font-semibold text-amber-300">Tese Editorial ({copyResult.directorStrategy.frameworkLabel}): </span>
                  {copyResult.directorStrategy.editorialThesis}
                </p>
              )}

              {localDiagnostics.issues.length > 0 && (
                <div className="border-t border-slate-800/80 pt-2 space-y-1">
                  {localDiagnostics.issues.slice(0, 5).map((issue, idx) => (
                    <div
                      key={`${issue.slideNumber}-${issue.field}-${idx}`}
                      className="text-[11px] text-slate-300 flex flex-wrap items-baseline gap-x-2"
                    >
                      <span className="font-mono text-amber-300 shrink-0">
                        Slide {String(issue.slideNumber).padStart(2, '0')}
                      </span>
                      <span className="text-slate-500">({issue.category})</span>
                      <span>{issue.suggestion}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Chief Proofreader AI Report (Grammatical, Orthographic, Syntactic & Contextual Review) */}
          {copyResult.proofreadReport && (
            <div
              data-testid="copy-proofread-report"
              className="bg-emerald-950/20 border border-emerald-500/35 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/20 pb-2.5">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <SpellCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-slate-100">
                      Mesa de Revisão Gramatical, Ortográfica &amp; Contextual (PT-BR)
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-300">
                      {(copyResult.proofreadReport.overallLinguisticScore / 10).toFixed(1)}/10 ({copyResult.proofreadReport.overallLinguisticScore}%)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                    <span>
                      Ortografia:{' '}
                      <strong className={PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.orthographyStatus].className}>
                        {PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.orthographyStatus].label}
                      </strong>
                    </span>
                    <span>
                      Gramática:{' '}
                      <strong className={PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.grammarStatus].className}>
                        {PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.grammarStatus].label}
                      </strong>
                    </span>
                    <span>
                      Coesão:{' '}
                      <strong className={PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.cohesionStatus].className}>
                        {PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.cohesionStatus].label}
                      </strong>
                    </span>
                    <span>
                      Tom &amp; Nicho:{' '}
                      <strong className={PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.toneFitStatus].className}>
                        {PROOFREAD_STATUS_STYLES[copyResult.proofreadReport.toneFitStatus].label}
                      </strong>
                    </span>
                  </div>
                </div>

                {copyResult.proofreadReport.issues.length > 0 && (
                  <button
                    type="button"
                    data-testid="btn-apply-proofread-fixes"
                    onClick={onApplyProofreadCorrections}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Aplicar Todas as Correções ({copyResult.proofreadReport.issues.length})</span>
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                {copyResult.proofreadReport.summary}
              </p>

              {copyResult.proofreadReport.issues.length === 0 ? (
                <p className="text-xs text-emerald-300">
                  Nenhum desvio gramatical, ortográfico ou de coesão encontrado nesta revisão.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {copyResult.proofreadReport.issues.map((issue, idx) => (
                    <div
                      key={`${issue.slideNumber}-${issue.field}-${idx}`}
                      className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 text-[11px] space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-slate-400">
                        <span className="font-mono font-semibold text-amber-300">
                          {issue.slideNumber === 0
                            ? 'Legenda'
                            : `Slide ${String(issue.slideNumber).padStart(2, '0')}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-200">
                          {PROOFREAD_CATEGORY_LABELS[issue.category]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            issue.severity === 'alta'
                              ? 'text-rose-400 font-semibold'
                              : issue.severity === 'media'
                                ? 'text-amber-300'
                                : 'text-slate-400'
                          }
                        >
                          prioridade {issue.severity}
                        </span>
                      </div>
                      {(issue.original || issue.suggested) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-0.5">
                          <p className="text-rose-200/90 bg-rose-950/30 border border-rose-500/20 rounded px-2 py-1">
                            <span className="text-rose-400 font-semibold">Antes: </span>
                            {issue.original || '—'}
                          </p>
                          <p className="text-emerald-200/95 bg-emerald-950/30 border border-emerald-500/25 rounded px-2 py-1">
                            <span className="text-emerald-400 font-semibold">Revisado: </span>
                            {issue.suggested || '—'}
                          </p>
                        </div>
                      )}
                      <p className="text-slate-400 leading-snug">{issue.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* A/B/C Cover Hook Variants Laboratory */}
          {copyResult.hookVariants && copyResult.hookVariants.length > 0 && (
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-100">
                    Laboratório de Ganchos A/B/C para Capa (Slide 01)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Compare ângulos de abertura e aplique o melhor diretamente no Slide 01 em 1 clique.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {copyResult.hookVariants.map((variant) => {
                  const isActiveCover = copyResult.slides[0]?.headline === variant.headline;
                  return (
                    <div
                      key={variant.id}
                      className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                        isActiveCover
                          ? 'bg-amber-400/10 border-amber-400/50'
                          : 'bg-slate-900/70 border-slate-800'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                          {variant.angleLabel}
                        </div>
                        <p className="text-xs font-semibold text-slate-100 leading-snug">
                          {variant.headline}
                        </p>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {variant.body}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-snug">
                          {variant.rationale}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApplyHookVariant(variant)}
                        className={`w-full py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          isActiveCover
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-950 text-amber-300 border border-slate-700 hover:border-amber-400/50'
                        }`}
                      >
                        {isActiveCover ? 'Ativo na Capa (Slide 01)' : 'Usar na Capa (Slide 01)'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Formato de exibição da copy"
                className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-md p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-pressed={viewMode === 'cards'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'cards'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  <span>Slides Enumerados ({copyResult.slides.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('script')}
                  aria-pressed={viewMode === 'script'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'script'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Texto Enumerado</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('caption')}
                  aria-pressed={viewMode === 'caption'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'caption'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>Legenda &amp; 1º Comentário</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyNumberedScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Roteiro Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Copiar Roteiro Enumerado</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onApplyCopyToCarousel(copyResult.slides, copyResult.editorialCaption)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Aplicar Copy nos Slides do Carrossel</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* MODE 1: Editable Enumerated Slide Cards + Per-Slide Tactical Rewrite */}
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {copyResult.slides.map((slide) => {
                const isRewritingThis = rewritingSlideNumber === slide.slideNumber;
                return (
                  <article
                    key={`copy-slide-${slide.slideNumber}`}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2 text-xs">
                        <span className="font-mono font-semibold tabular-nums text-amber-400">
                          Slide {String(slide.slideNumber).padStart(2, '0')}
                        </span>
                        <span
                          className={`text-[11px] font-medium truncate max-w-[68%] text-right ${
                            slide.stage === 'gancho'
                              ? 'text-amber-300'
                              : slide.stage === 'cta'
                              ? 'text-emerald-400'
                              : 'text-sky-300'
                          }`}
                        >
                          {slide.ladderStepLabel || getCopyStageLabel(slide.stage)}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div>
                          <label
                            htmlFor={`copy-kicker-${slide.slideNumber}`}
                            className="text-[10px] text-slate-500 block mb-0.5"
                          >
                            Etiqueta
                          </label>
                          <input
                            id={`copy-kicker-${slide.slideNumber}`}
                            type="text"
                            value={slide.kicker}
                            onChange={(e) =>
                              onUpdateCopySlide(slide.slideNumber, { kicker: e.target.value })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-[11px] font-medium text-amber-300 focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`copy-headline-${slide.slideNumber}`}
                            className="text-[10px] text-slate-500 block mb-0.5"
                          >
                            Texto Principal do Slide {slide.slideNumber}
                          </label>
                          <input
                            id={`copy-headline-${slide.slideNumber}`}
                            type="text"
                            value={slide.headline}
                            onChange={(e) =>
                              onUpdateCopySlide(slide.slideNumber, { headline: e.target.value })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`copy-body-${slide.slideNumber}`}
                            className="text-[10px] text-slate-500 block mb-0.5"
                          >
                            Texto de Apoio
                          </label>
                          <textarea
                            id={`copy-body-${slide.slideNumber}`}
                            rows={3}
                            value={slide.body}
                            onChange={(e) =>
                              onUpdateCopySlide(slide.slideNumber, { body: e.target.value })
                            }
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/70 pt-2.5 space-y-2">
                      {slide.openLoopBridge && slide.stage !== 'cta' && (
                        <p className="text-[11px] text-amber-300/95 bg-amber-400/5 border border-amber-400/20 rounded-md px-2 py-1 leading-snug">
                          <span className="font-semibold text-amber-400">Gancho em aberto → </span>
                          {slide.openLoopBridge}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400 leading-snug">
                        {slide.copyNote}
                      </p>

                      <div className="flex items-center gap-1.5 pt-1">
                        <RefreshCw
                          className={`w-3 h-3 text-slate-500 shrink-0 ${
                            isRewritingThis ? 'animate-spin text-amber-400' : ''
                          }`}
                        />
                        <label htmlFor={`copy-rewrite-${slide.slideNumber}`} className="sr-only">
                          Reescrita tática do Slide {slide.slideNumber}
                        </label>
                        <select
                          id={`copy-rewrite-${slide.slideNumber}`}
                          disabled={isBusyAny}
                          value=""
                          onChange={(e) => {
                            const val = e.target.value as CopySlideRewriteIntent | '';
                            if (val) {
                              onRewriteSingleSlide(slide.slideNumber, val);
                            }
                          }}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-amber-500 disabled:opacity-50 cursor-pointer"
                        >
                          <option value="">
                            {isRewritingThis
                              ? 'Reescrevendo slide com IA...'
                              : 'Reescrita cirúrgica deste slide...'}
                          </option>
                          {REWRITE_INTENTS.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* MODE 2: Clean Enumerated Plain Text Script */}
          {viewMode === 'script' && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-medium text-slate-300">
                Roteiro Enumerado Pronto (Slide 1 a Slide {copyResult.slides.length})
              </div>
              <textarea
                readOnly
                rows={Math.min(18, copyResult.slides.length * 4)}
                value={liveNumberedScript}
                aria-label="Roteiro enumerado completo gerado pelo Copiloto de Copy"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3.5 text-xs font-mono text-slate-200 leading-relaxed focus:outline-none"
              />
            </div>
          )}

          {/* MODE 3: Editorial Caption & First Comment */}
          {viewMode === 'caption' && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="copy-editorial-caption" className="text-xs font-semibold text-slate-200">
                    Legenda Editorial Autoral (aplicada junto ao carrossel)
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">Copiada</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-amber-400" />
                        <span>Copiar Legenda</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="copy-editorial-caption"
                  rows={8}
                  value={copyResult.editorialCaption || ''}
                  onChange={(e) => onUpdateEditorialCaption(e.target.value)}
                  placeholder="Gere a copy para receber uma legenda autoral completa e alinhada à rede social."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500"
                />
              </div>

              {copyResult.firstCommentSuggestion && (
                <div className="border-t border-slate-800 pt-3 space-y-1">
                  <div className="text-[11px] font-semibold text-amber-300">
                    Sugestão de Primeiro Comentário Fixado
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/80 border border-slate-800 rounded-lg p-3">
                    {copyResult.firstCommentSuggestion}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
