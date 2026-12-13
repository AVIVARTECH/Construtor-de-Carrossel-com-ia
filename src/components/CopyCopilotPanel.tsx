import React, { useState } from 'react';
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
} from 'lucide-react';
import type { CarouselBriefing } from '../utils/carouselLogic';
import {
  formatNumberedCopyScript,
  getCopyStageLabel,
  type CopyCopilotResult,
  type CopyCopilotSlide,
} from '../utils/copyCopilotLogic';

interface CopyCopilotPanelProps {
  briefing: CarouselBriefing;
  summary: string;
  copyResult: CopyCopilotResult | null;
  isGenerating: boolean;
  error: string | null;
  onChangeSummary: (value: string) => void;
  onGenerateCopy: () => void;
  onUpdateCopySlide: (
    slideNumber: number,
    patch: Partial<Pick<CopyCopilotSlide, 'kicker' | 'headline' | 'body'>>
  ) => void;
  onApplyCopyToCarousel: (slides: CopyCopilotSlide[]) => void;
  onSpeakText: (text: string) => void;
  onNotify: (message: string) => void;
}

export const CopyCopilotPanel: React.FC<CopyCopilotPanelProps> = ({
  briefing,
  summary,
  copyResult,
  isGenerating,
  error,
  onChangeSummary,
  onGenerateCopy,
  onUpdateCopySlide,
  onApplyCopyToCarousel,
  onSpeakText,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'script'>('cards');
  const [copiedScript, setCopiedScript] = useState(false);

  const liveNumberedScript = copyResult ? formatNumberedCopyScript(copyResult.slides) : '';

  const handleCopyNumberedScript = async () => {
    if (!liveNumberedScript) return;
    try {
      await navigator.clipboard.writeText(liveNumberedScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
      onNotify('Roteiro enumerado do Copiloto de Copy copiado!');
    } catch {
      onNotify('Não foi possível copiar automaticamente. Alterne para "Texto Enumerado" para selecionar e copiar.');
    }
  };

  return (
    <section
      id="copiloto-copy"
      aria-label="Copiloto de Copy — Módulo de Redação para Carrosséis"
      className="scroll-mt-20 bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-amber-400 font-medium">Módulo de Redação Exclusivo</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{briefing.slideCount} slides definidos</span>
            <span aria-hidden="true">·</span>
            <span>Slide 1 (Gancho Visual) → Escada de Valor + Open Loops → Slide {briefing.slideCount} (CTA)</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-100">
            Copiloto de Copy — Redação Exata por Slide
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Transforme seu resumo e briefing em textos exatos e enumerados para cada um dos {briefing.slideCount} slides — prontos para copiar ou aplicar diretamente no desenho do carrossel sem perder suas fotos nem sua tipografia.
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
            onClick={onGenerateCopy}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PenTool className={`w-4 h-4 ${isGenerating ? 'animate-pulse' : ''}`} />
            <span>
              {isGenerating
                ? `Redigindo ${briefing.slideCount} Slides...`
                : `Copiloto de Copy (${briefing.slideCount} Slides)`}
            </span>
          </button>
        </div>
      </div>

      {/* Synced Briefing Context + Optional Summary / Draft Input */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="copy-copilot-summary" className="text-xs font-medium text-slate-200">
              Resumo, rascunho ou pontos-chave para transformar em copy (opcional)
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
            placeholder="Cole aqui um resumo, tópicos de aula, trecho de artigo ou ideia bruta. Se deixar em branco, o Copiloto de Copy usa automaticamente o Tema, Público, Objetivo, Tom e CTA do Briefing."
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
              <dt className="text-slate-500 shrink-0">Estrutura</dt>
              <dd className="text-amber-400 font-mono tabular-nums text-right">
                {briefing.slideCount} slides enumerados
              </dd>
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
            disabled={isGenerating}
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

      {/* Enumerated Output */}
      {copyResult && (
        <div className="space-y-4 pt-1">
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
                onClick={() => onApplyCopyToCarousel(copyResult.slides)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Aplicar Copy nos Slides do Carrossel</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* MODE 1: Editable Enumerated Slide Cards */}
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {copyResult.slides.map((slide) => (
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

                  <div className="border-t border-slate-800/70 pt-2 space-y-1.5">
                    {slide.openLoopBridge && slide.stage !== 'cta' && (
                      <p className="text-[11px] text-amber-300/95 bg-amber-400/5 border border-amber-400/20 rounded-md px-2 py-1 leading-snug">
                        <span className="font-semibold text-amber-400">Gancho em aberto → </span>
                        {slide.openLoopBridge}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {slide.copyNote}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            /* MODE 2: Clean Enumerated Plain Text Script */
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
        </div>
      )}
    </section>
  );
};
