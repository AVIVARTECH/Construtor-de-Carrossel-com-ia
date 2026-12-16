import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Eye,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { CarouselBriefing, ImageFormatId, PlatformId, SlideItem } from '../utils/carouselLogic';
import type { TypographySettings } from '../utils/typographyLogic';
import type { ExportFileFormatId, ExportResolutionScale } from '../utils/socialShareLogic';
import { runVisualExportQa } from '../utils/visualExportQa';
import {
  loadPublicationLearningState,
  recordPublicationObservation,
  removePublicationObservation,
  savePublicationLearningState,
  type MetricObjectiveKind,
  type PublicationLearningState,
} from '../utils/editorialLineAndLearning';

interface PublishQaAndLearningPanelProps {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  title: string;
  typography: TypographySettings;
  targetPlatform: PlatformId;
  targetFormat: ImageFormatId;
  exportType: ExportFileFormatId;
  resolutionScale: ExportResolutionScale;
  onNotify?: (message: string) => void;
}

export const PublishQaAndLearningPanel: React.FC<PublishQaAndLearningPanelProps> = ({
  briefing,
  slides,
  title,
  typography,
  targetPlatform,
  targetFormat,
  exportType,
  resolutionScale,
  onNotify,
}) => {
  const [showLearning, setShowLearning] = useState(false);
  const [learningState, setLearningState] = useState<PublicationLearningState>(() =>
    loadPublicationLearningState()
  );

  // Manual observation form (Phase 9 — reversible, explicit origin & period)
  const [objective, setObjective] = useState<MetricObjectiveKind>('salvamentos');
  const [periodStart, setPeriodStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodEnd, setPeriodEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [impressions, setImpressions] = useState('');
  const [saves, setSaves] = useState('');
  const [clicks, setClicks] = useState('');
  const [shares, setShares] = useState('');
  const [comments, setComments] = useState('');

  useEffect(() => {
    savePublicationLearningState(learningState);
  }, [learningState]);

  const qaReport = useMemo(
    () =>
      runVisualExportQa({
        briefing,
        slides,
        typography,
        platformId: targetPlatform,
        formatId: targetFormat,
        exportType,
        resolutionScale,
      }),
    [briefing, slides, typography, targetPlatform, targetFormat, exportType, resolutionScale]
  );

  const handleRecordObservation = (e: React.FormEvent) => {
    e.preventDefault();
    setLearningState((prev) =>
      recordPublicationObservation(prev, {
        title: title || briefing.theme || 'Peça publicada',
        channel: targetPlatform,
        origin: 'manual',
        periodStartIso: periodStart,
        periodEndIso: periodEnd,
        objective,
        impressions: Number(impressions) || 0,
        saves: Number(saves) || 0,
        clicks: Number(clicks) || 0,
        shares: Number(shares) || 0,
        comments: Number(comments) || 0,
      })
    );
    setImpressions('');
    setSaves('');
    setClicks('');
    setShares('');
    setComments('');
    onNotify?.('Métricas registradas como hipótese revisável (Memória de Marca preservada intacta).');
  };

  return (
    <div className="space-y-4 pt-3 border-t border-slate-800">
      {/* Phase 6 — Visual & Export QA Checklist */}
      <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <Eye className="w-4 h-4 text-amber-400 shrink-0" />
            <span>QA Visual &amp; Exportação ({qaReport.outputWidthPx}×{qaReport.outputHeightPx}px · {qaReport.aspectRatioLabel})</span>
          </div>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
              qaReport.overallStatus === 'aprovado'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : qaReport.overallStatus === 'atencao'
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
            }`}
          >
            {qaReport.overallStatus === 'aprovado'
              ? 'Verificações programáticas OK'
              : qaReport.overallStatus === 'atencao'
              ? 'Revisar alertas antes de exportar'
              : 'Risco visual detectado'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
          {qaReport.checks.map((chk) => (
            <div
              key={chk.id}
              className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 flex items-start gap-2"
            >
              {chk.status === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-slate-200">{chk.label}</span>
                  <span className="text-[10px] font-mono text-slate-400">
                    ({chk.method === 'programatico' ? 'programático' : 'revisão manual'})
                  </span>
                </div>
                <p className="text-slate-400 mt-0.5">{chk.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Phase 9 — Reversible Post-Publication Learning (Manual Metrics -> Revisable Hypothesis) */}
      <div className="bg-slate-950/85 border border-slate-800 rounded-xl overflow-hidden">
        <button
          type="button"
          aria-expanded={showLearning}
          onClick={() => setShowLearning((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-900/60 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Registro de Resultados &amp; Aprendizado ({learningState.observations.length})</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <span>{showLearning ? 'Ocultar' : 'Registrar métricas'}</span>
            {showLearning ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {showLearning && (
          <div className="border-t border-slate-800 p-3.5 space-y-3">
            <p className="text-[11px] text-slate-400">
              Registre métricas reais após publicar manualmente no canal. Os dados mantêm origem e período, comparam com o objetivo da peça sem afirmar causalidade e nunca alteram sua Memória de Marca automaticamente.
            </p>

            <form onSubmit={handleRecordObservation} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Objetivo da Peça</span>
                  <select
                    value={objective}
                    onChange={(e) => setObjective(e.target.value as MetricObjectiveKind)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="salvamentos">Salvamentos</option>
                    <option value="cliques">Cliques</option>
                    <option value="compartilhamentos">Compartilhamentos</option>
                    <option value="comentarios">Comentários</option>
                    <option value="alcance">Alcance / Impressões</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Início do Período</span>
                  <input
                    type="date"
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Fim do Período</span>
                  <input
                    type="date"
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <input
                  type="number"
                  min={0}
                  value={impressions}
                  onChange={(e) => setImpressions(e.target.value)}
                  placeholder="Impressões"
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  value={saves}
                  onChange={(e) => setSaves(e.target.value)}
                  placeholder="Salvamentos"
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  value={clicks}
                  onChange={(e) => setClicks(e.target.value)}
                  placeholder="Cliques"
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  placeholder="Compart."
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Comentários"
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Salvar Registro (Reversível)</span>
                </button>
              </div>
            </form>

            {learningState.observations.length > 0 && (
              <ul className="space-y-2">
                {learningState.observations.slice(0, 6).map((obs) => (
                  <li
                    key={obs.id}
                    className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">
                        {obs.title} · <span className="text-amber-300">{obs.channel}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-400">
                          origem: {obs.origin} · {obs.periodStartIso} → {obs.periodEndIso}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remover registro ${obs.title}`}
                          onClick={() => setLearningState((prev) => removePublicationObservation(prev, obs.id))}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-300">{obs.revisableHypothesis}</p>
                    <p className="text-[10px] text-slate-500">{obs.causalityDisclaimer}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
