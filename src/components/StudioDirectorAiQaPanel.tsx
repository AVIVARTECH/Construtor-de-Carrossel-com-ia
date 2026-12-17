import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Search,
  Replace,
  Hash,
  ListOrdered,
  Copy,
  Check,
  Wand2,
  FileText,
} from 'lucide-react';
import type { SlideItem } from '../utils/carouselLogic';
import {
  STUDIO_POLISH_MODES,
  countMatchesInSlides,
  type DeckHealthReport,
  type SlideApprovalStatus,
  type SlideHealthDiagnostic,
  type StudioSlidePolishMode,
} from '../utils/slideStudioEngine';

interface StudioDirectorAiQaPanelProps {
  activeSlide: SlideItem;
  slides: SlideItem[];
  slideDiagnostic: SlideHealthDiagnostic;
  deckHealth: DeckHealthReport;
  approvalStatus: SlideApprovalStatus;
  onChangeApprovalStatus: (slideId: string, status: SlideApprovalStatus) => void;
  isPolishingSlide: boolean;
  lastPolishRationale: string | null;
  cognitiveSyncLabel?: string;
  onPolishSlideWithAI: (
    slideId: string,
    mode: StudioSlidePolishMode,
    customInstruction?: string
  ) => void;
  onFindAndReplaceInDeck: (
    findText: string,
    replaceText: string,
    caseSensitive: boolean
  ) => void;
  onStandardizeKickers: (prefix: string) => void;
  caption: string;
  hashtags: string[];
  copiedCaption: boolean;
  onUpdateCaptionAndHashtags: (caption: string, hashtags: string[]) => void;
  onCopyCaption: () => void;
  onExportStoryboardMarkdown: () => void;
}

const APPROVAL_STATUS_OPTIONS: Array<{
  id: SlideApprovalStatus;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'rascunho',
    label: 'Rascunho',
    activeClass: 'bg-slate-800 border-slate-600 text-slate-100',
  },
  {
    id: 'revisao',
    label: 'Em Revisão',
    activeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
  },
  {
    id: 'aprovado',
    label: 'Aprovado',
    activeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
  },
];

const KICKER_PREFIXES = ['PASSO', 'SISTEMA', 'PILAR', 'ERRO', 'ESTRATÉGIA', 'LIÇÃO'];

export const StudioDirectorAiQaPanel: React.FC<StudioDirectorAiQaPanelProps> = ({
  activeSlide,
  slides,
  slideDiagnostic,
  deckHealth,
  approvalStatus,
  onChangeApprovalStatus,
  isPolishingSlide,
  lastPolishRationale,
  cognitiveSyncLabel,
  onPolishSlideWithAI,
  onFindAndReplaceInDeck,
  onStandardizeKickers,
  caption,
  hashtags,
  copiedCaption,
  onUpdateCaptionAndHashtags,
  onCopyCaption,
  onExportStoryboardMarkdown,
}) => {
  const [customInstruction, setCustomInstruction] = useState('');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [kickerPrefix, setKickerPrefix] = useState('PASSO');
  const [hashtagsDraft, setHashtagsDraft] = useState(hashtags.join(' '));

  React.useEffect(() => {
    setHashtagsDraft(hashtags.join(' '));
  }, [hashtags]);

  const liveMatchCount = useMemo(
    () => countMatchesInSlides(slides, findText, caseSensitive),
    [slides, findText, caseSensitive]
  );

  const handleApplyReplace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!findText.trim() || liveMatchCount === 0) return;
    onFindAndReplaceInDeck(findText, replaceText, caseSensitive);
  };

  const handleHashtagsChange = (raw: string) => {
    setHashtagsDraft(raw);
    const parsed = raw
      .split(/[\s,]+/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
      .slice(0, 30);
    onUpdateCaptionAndHashtags(caption, parsed);
  };

  return (
    <div className="space-y-4" data-testid="studio-director-ai-qa-panel">
      {/* 1. Surgical Per-Slide AI Director */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Direção Cirúrgica IA — Slide {String(activeSlide.slideNumber).padStart(2, '0')}</span>
          </div>
          {cognitiveSyncLabel && (
            <span className="text-[10px] font-mono text-slate-400 truncate max-w-[220px]">
              {cognitiveSyncLabel}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {STUDIO_POLISH_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              disabled={isPolishingSlide}
              data-testid={`studio-polish-${mode.id}`}
              onClick={() =>
                onPolishSlideWithAI(activeSlide.id, mode.id, customInstruction.trim() || undefined)
              }
              title={mode.description}
              className="text-left px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-400/60 hover:bg-slate-900 disabled:opacity-50 transition-colors cursor-pointer space-y-0.5"
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-100">
                <span className="truncate">{mode.label}</span>
                {isPolishingSlide ? (
                  <Loader2 className="w-3 h-3 animate-spin text-amber-400 shrink-0" />
                ) : (
                  <Wand2 className="w-3 h-3 text-amber-400 shrink-0" />
                )}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug line-clamp-1">
                {mode.description}
              </p>
            </button>
          ))}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="studio-ai-custom-instruction"
            className="block text-[11px] text-slate-400"
          >
            Diretriz personalizada opcional para este slide (enviada junto com qualquer modo acima)
          </label>
          <input
            id="studio-ai-custom-instruction"
            type="text"
            value={customInstruction}
            onChange={(e) => setCustomInstruction(e.target.value)}
            placeholder="Ex.: Traga um exemplo de clínica odontológica; evite termos em inglês."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        {lastPolishRationale && (
          <div className="text-[11px] text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-2 leading-relaxed">
            <strong>Ajuste IA aplicado:</strong> {lastPolishRationale}
          </div>
        )}
      </div>

      {/* 2. Slide Approval & Live Diagnostic Radar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-100">
            Status &amp; Saúde do Slide {String(activeSlide.slideNumber).padStart(2, '0')}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
            <span className="text-slate-400">~{slideDiagnostic.readingSeconds}s leitura</span>
            <span
              className={`font-bold ${
                slideDiagnostic.status === 'otimo'
                  ? 'text-emerald-400'
                  : slideDiagnostic.status === 'atencao'
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }`}
            >
              {slideDiagnostic.score}/100
            </span>
          </div>
        </div>

        {/* Approval Switcher */}
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Status de aprovação do slide">
          {APPROVAL_STATUS_OPTIONS.map((opt) => {
            const active = approvalStatus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`slide-approval-${opt.id}`}
                onClick={() => onChangeApprovalStatus(activeSlide.id, opt.id)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? opt.activeClass
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Diagnostic Issues or All-Clear */}
        {slideDiagnostic.issues.length === 0 ? (
          <div className="flex items-center gap-2 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Slide dentro do padrão ideal de leitura mobile (3s), hierarquia e contraste.</span>
          </div>
        ) : (
          <ul className="space-y-1 text-[11px] text-amber-200/95">
            {slideDiagnostic.issues.map((issue, i) => (
              <li
                key={i}
                className="flex items-start gap-1.5 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        )}

        {deckHealth.deckAlerts.length > 0 && (
          <div className="pt-2 border-t border-slate-800 space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Alertas Globais do Carrossel ({deckHealth.deckAlerts.length})
            </div>
            {deckHealth.deckAlerts.map((alert, idx) => (
              <div key={idx} className="text-[11px] text-slate-300">
                · {alert}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Deck-Wide Scalability Tools (Find & Replace + Kicker Standardization) */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
            <Replace className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Ações em Lote no Carrossel ({slides.length} slides)</span>
          </div>
          <button
            type="button"
            onClick={onExportStoryboardMarkdown}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-slate-950 border border-slate-800 text-slate-200 hover:border-amber-400/50 cursor-pointer"
          >
            <FileText className="w-3 h-3 text-amber-400" />
            <span>Storyboard .MD</span>
          </button>
        </div>

        {/* Find & Replace Across All Slides */}
        <form onSubmit={handleApplyReplace} className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Localizar texto em todos os slides"
                value={findText}
                onChange={(e) => setFindText(e.target.value)}
                placeholder="Localizar em todos os slides..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <input
              type="text"
              aria-label="Substituir texto em todos os slides"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Substituir por..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-amber-400"
              />
              <span>Diferenciar maiúsculas</span>
              {findText.trim() && (
                <span className="font-mono text-amber-300 tabular-nums ml-1">
                  ({liveMatchCount} ocorrência{liveMatchCount === 1 ? '' : 's'})
                </span>
              )}
            </label>
            <button
              type="submit"
              disabled={!findText.trim() || liveMatchCount === 0}
              data-testid="btn-studio-replace-all"
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              Substituir em Todos
            </button>
          </div>
        </form>

        {/* Standardize Middle Kickers */}
        <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <ListOrdered className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Padronizar kickers:</span>
            <select
              aria-label="Prefixo padrão dos kickers"
              value={kickerPrefix}
              onChange={(e) => setKickerPrefix(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-md px-2 py-1 text-[11px] text-slate-100"
            >
              {KICKER_PREFIXES.map((p) => (
                <option key={p} value={p}>
                  {p} 01..{String(Math.max(1, slides.length - 2)).padStart(2, '0')}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            data-testid="btn-studio-standardize-kickers"
            onClick={() => onStandardizeKickers(kickerPrefix)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-950 border border-slate-700 text-amber-300 hover:border-amber-400 transition-colors cursor-pointer"
          >
            Harmonizar Numeração
          </button>
        </div>
      </div>

      {/* 4. Live Caption & Hashtags Studio Editor */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-100">Legenda &amp; Hashtags do Post</span>
          <button
            type="button"
            onClick={onCopyCaption}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-950 border border-slate-800 text-amber-300 hover:border-amber-400/60 cursor-pointer"
          >
            {copiedCaption ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-300">Copiada</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
        <textarea
          rows={3}
          aria-label="Legenda do carrossel"
          value={caption}
          onChange={(e) => onUpdateCaptionAndHashtags(e.target.value, hashtags)}
          placeholder="Edite a legenda do carrossel diretamente no estúdio..."
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
        />
        <div className="relative">
          <Hash className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Hashtags do carrossel"
            value={hashtagsDraft}
            onChange={(e) => handleHashtagsChange(e.target.value)}
            placeholder="#carrossel #estrategia #conteudo"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-mono text-amber-300/90 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>
    </div>
  );
};
