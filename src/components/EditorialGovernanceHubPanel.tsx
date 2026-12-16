import React, { useEffect, useMemo, useState } from 'react';
import {
  FlaskConical,
  Users,
  Globe,
  ShieldCheck,
  Download,
  CheckCircle2,
  AlertTriangle,
  Sliders,
} from 'lucide-react';
import type { CarouselBriefing, SlideItem } from '../utils/carouselLogic';
import { DEFAULT_TYPOGRAPHY_SETTINGS, type TypographySettings } from '../utils/typographyLogic';
import {
  compareQualityLabRuns,
  runQualityLabBenchmark,
  type QualityLabBenchmarkRun,
} from '../utils/qualityLabEngine';
import {
  addReviewComment,
  createWorkspace,
  loadCollaborationState,
  saveCollaborationState,
  transitionPieceApproval,
  type CollaborationStoreState,
} from '../utils/workspaceCollaboration';
import {
  CONTEXTUAL_HELP_BY_STEP,
  evaluateCarouselAccessibilityReference,
  loadExperienceMode,
  saveExperienceMode,
  type UserExperienceMode,
} from '../utils/onboardingAndAccessibility';
import {
  SUPPORTED_LOCALES,
  formatLocalizedValues,
  reviewLocalizationAndCulture,
  type SupportedLocaleId,
} from '../utils/localizationAndCulture';
import {
  evaluateAssetRightsGate,
  loadRightsGovernanceState,
  saveRightsGovernanceState,
  upsertAssetRightsRecord,
  type AssetLicenseStatus,
  type AssetOriginCategory,
  type RightsGovernanceState,
} from '../utils/rightsAndConsent';
import {
  buildCanonicalEditorialPackageV1,
  executeChannelAdapterSafely,
} from '../utils/channelAdapters';
import { loadSyncQueueState } from '../utils/offlineContinuityAndSync';
import {
  FLOW_ACTION_COST_MODEL,
  SUSTAINABLE_PLAN_TIERS,
  buildCompleteWorkspacePortabilityBundle,
  computeWorkspaceUnitEconomics,
  estimateActionConsumption,
} from '../utils/unitEconomicsAndPlans';
import { loadBrandMemoryStore } from '../utils/contextualProfileAndMemory';
import {
  buildAggregatedLearningSignals,
  loadEditorialLineState,
  loadPublicationLearningState,
  reviewLearningSignal,
  savePublicationLearningState,
  type PublicationLearningState,
} from '../utils/editorialLineAndLearning';

interface EditorialGovernanceHubPanelProps {
  briefing: CarouselBriefing;
  slides?: SlideItem[];
  caption?: string;
  hashtags?: string[];
  typography?: TypographySettings;
  onNotify?: (message: string) => void;
}

type HubSection = 'lab' | 'collab' | 'culture_a11y' | 'rights_portability';

export const EditorialGovernanceHubPanel: React.FC<EditorialGovernanceHubPanelProps> = ({
  briefing,
  slides = [],
  caption = '',
  hashtags = [],
  typography = DEFAULT_TYPOGRAPHY_SETTINGS,
  onNotify,
}) => {
  const [section, setSection] = useState<HubSection>('lab');

  // Wave 6 — Quality Lab
  const [baselineRun, setBaselineRun] = useState<QualityLabBenchmarkRun | null>(null);
  const [candidateRun, setCandidateRun] = useState<QualityLabBenchmarkRun | null>(null);

  // Wave 7 — Workspaces & Collaboration
  const [collab, setCollab] = useState<CollaborationStoreState>(() => loadCollaborationState());
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newCommentText, setNewCommentText] = useState('');

  // Wave 8 — Aggregated Learning Signals
  const [learningState, setLearningState] = useState<PublicationLearningState>(() =>
    loadPublicationLearningState()
  );

  // Wave 9 — Experience Mode & Accessibility Reference
  const [experienceMode, setExperienceMode] = useState<UserExperienceMode>(() => loadExperienceMode());

  // Wave 10 — Localization & Cultural Review
  const [targetLocale, setTargetLocale] = useState<SupportedLocaleId>('pt-BR');

  // Wave 11 — Rights & Consent Registry
  const [rightsState, setRightsState] = useState<RightsGovernanceState>(() => loadRightsGovernanceState());
  const [assetName, setAssetName] = useState('');
  const [assetOrigin, setAssetOrigin] = useState<AssetOriginCategory>('material_usuario');
  const [assetLicense, setAssetLicense] = useState<AssetLicenseStatus>('proprio');

  // Wave 12 — Explicit Confirmation for Channel Adapter Export
  const [channelConfirmed, setChannelConfirmed] = useState(false);

  useEffect(() => {
    saveCollaborationState(collab);
  }, [collab]);

  useEffect(() => {
    saveRightsGovernanceState(rightsState);
  }, [rightsState]);

  useEffect(() => {
    saveExperienceMode(experienceMode);
  }, [experienceMode]);

  useEffect(() => {
    savePublicationLearningState(learningState);
  }, [learningState]);

  const activeWorkspace = useMemo(
    () => collab.workspaces.find((w) => w.id === collab.activeWorkspaceId) ?? collab.workspaces[0],
    [collab.workspaces, collab.activeWorkspaceId]
  );

  const a11yReport = useMemo(
    () => evaluateCarouselAccessibilityReference({ briefing, slides, typography }),
    [briefing, slides, typography]
  );

  const culturalReview = useMemo(
    () => reviewLocalizationAndCulture({ slides, targetLocale }),
    [slides, targetLocale]
  );

  const localizedSample = useMemo(
    () => formatLocalizedValues(targetLocale, { date: new Date(), amount: 149.9, numberValue: 12500 }),
    [targetLocale]
  );

  const rightsGate = useMemo(
    () => evaluateAssetRightsGate(rightsState.records.filter((r) => r.workspaceId === activeWorkspace.id)),
    [rightsState.records, activeWorkspace.id]
  );

  const learningSignals = useMemo(
    () => buildAggregatedLearningSignals(learningState),
    [learningState]
  );

  const labComparison = useMemo(
    () => (baselineRun && candidateRun ? compareQualityLabRuns(baselineRun, candidateRun) : null),
    [baselineRun, candidateRun]
  );

  const costPreviewGenerate = useMemo(
    () => estimateActionConsumption({ actionKey: 'generate_carousel', remainingCostUnits: 240 }),
    []
  );

  const unitEconomics = useMemo(() => {
    const brandMem = loadBrandMemoryStore();
    const edLine = loadEditorialLineState();
    const syncQ = loadSyncQueueState();
    return computeWorkspaceUnitEconomics({
      workspaceId: activeWorkspace.id,
      serializedStateChunks: [
        JSON.stringify(brandMem),
        JSON.stringify(edLine),
        JSON.stringify(learningState),
        JSON.stringify(collab),
        JSON.stringify(rightsState),
        JSON.stringify(syncQ),
      ],
      trackedPiecesCount: Math.max(1, edLine.items.length),
      completedPiecesCount: edLine.items.filter((i) => i.status === 'aprovado' || i.status === 'publicado').length,
      loggedObservationsCount: learningState.observations.length,
      aiUnitsUsedInSession: 0,
    });
  }, [activeWorkspace.id, learningState, collab, rightsState]);

  const handleRunLab = () => {
    const run = runQualityLabBenchmark({
      versionLabel: baselineRun ? `candidata-${new Date().toLocaleTimeString('pt-BR')}` : 'baseline-local',
      typography,
    });
    if (!baselineRun) {
      setBaselineRun(run);
      onNotify?.(`Baseline do Laboratório executada (${run.sampleCount} fixtures multi-gênero).`);
    } else {
      setCandidateRun(run);
      onNotify?.(`Comparativo Baseline × Candidata concluído (${run.sampleCount} fixtures).`);
    }
  };

  const handleExportPortabilityBundle = () => {
    const json = buildCompleteWorkspacePortabilityBundle({
      workspaceId: activeWorkspace.id,
      brandMemory: loadBrandMemoryStore(),
      editorialLine: loadEditorialLineState(),
      learning: learningState,
      collaboration: collab,
      rightsRegistry: rightsState,
      syncQueue: loadSyncQueueState(),
    });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carrossel-ia-portabilidade-${activeWorkspace.id}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Pacote completo de portabilidade (.JSON com checksum) exportado.');
  };

  const handleAdapterExport = () => {
    const pkg = buildCanonicalEditorialPackageV1({
      workspaceId: activeWorkspace.id,
      locale: targetLocale,
      briefing,
      slides,
      caption,
      hashtags,
    });
    const res = executeChannelAdapterSafely({
      pkg,
      channelId: briefing.platform,
      explicitUserConfirmation: channelConfirmed,
    });
    if (!res.ok || !res.payload) {
      onNotify?.(res.message);
      return;
    }
    const blob = new Blob([res.payload.portableMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pacote-${briefing.platform}-v1.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(res.message);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Governança, Laboratório e Operação">
        {(
          [
            { id: 'lab', label: 'Lab QA & Sinais (O6/O8)', icon: FlaskConical },
            { id: 'collab', label: `Workspaces (${collab.workspaces.length}) (O7)`, icon: Users },
            { id: 'culture_a11y', label: 'Modo, A11y & Cultura (O9/O10)', icon: Globe },
            { id: 'rights_portability', label: 'Direitos, Canais & Custos (O11–O16)', icon: ShieldCheck },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={section === id}
            onClick={() => setSection(id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer ${
              section === id
                ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-100'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* WAVE 6 & 8: QUALITY LAB + AGGREGATED LEARNING SIGNALS */}
      {section === 'lab' && (
        <div className="space-y-3">
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-amber-300">
                  Laboratório de Qualidade (7 Fixtures Multi-Gênero · Portões Independentes)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Mede portões Editorial, Factual, Visual/Exportação, Referência WCAG e Latência/Custo sem nota artificial única e separando julgamento humano.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunLab}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                {baselineRun ? 'Executar Candidata & Comparar' : 'Executar Baseline (7 Gêneros)'}
              </button>
            </div>

            {baselineRun && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-400">Editorial</div>
                  <div className="font-semibold text-emerald-300">
                    {baselineRun.summary.editorialGatePassCount}/{baselineRun.sampleCount} aprovados
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-400">Revisão Factual</div>
                  <div className="font-semibold text-amber-300">
                    {baselineRun.summary.factualFlaggedReviewCount} sinalizado(s)
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-400">Visual / Export</div>
                  <div className="font-semibold text-emerald-300">
                    {baselineRun.summary.visualGatePassCount}/{baselineRun.sampleCount} sem bloqueio
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-400">Latência Média</div>
                  <div className="font-semibold text-slate-100">
                    {baselineRun.summary.averageEvalLatencyMs} ms
                  </div>
                </div>
              </div>
            )}

            {labComparison && (
              <div className="text-[11px] bg-indigo-500/10 border border-indigo-500/30 rounded-lg p-2.5 text-indigo-100">
                <strong>Comparativo ({labComparison.baselineLabel} × {labComparison.candidateLabel}):</strong>{' '}
                {labComparison.verdictNote} (Δ latência: {labComparison.latencyDeltaMs} ms · Δ custo: {labComparison.estimatedCostUnitsDelta} u).
              </div>
            )}
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <h4 className="text-xs font-semibold text-slate-100">
              Sinais Agregados de Resultados (Onda 8 · Controle Humano)
            </h4>
            {learningSignals.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Registre resultados manuais na etapa 6 · Publicar para gerar hipóteses agregadas revisáveis.
              </p>
            ) : (
              <ul className="space-y-2">
                {learningSignals.map((sig) => (
                  <li key={sig.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-amber-200">
                        {sig.channel} · {sig.objective} (n={sig.sampleSize})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLearningState((prev) => reviewLearningSignal(prev, sig.id, 'aceita'))}
                          className={`px-2 py-0.5 rounded border cursor-pointer ${
                            sig.decision === 'aceita'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-slate-950 border-slate-700 text-slate-300'
                          }`}
                        >
                          Aceitar hipótese
                        </button>
                        <button
                          type="button"
                          onClick={() => setLearningState((prev) => reviewLearningSignal(prev, sig.id, 'ignorada'))}
                          className={`px-2 py-0.5 rounded border cursor-pointer ${
                            sig.decision === 'ignorada'
                              ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                              : 'bg-slate-950 border-slate-700 text-slate-300'
                          }`}
                        >
                          Ignorar
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-200">{sig.recommendation}</p>
                    <p className="text-slate-400">{sig.limitations}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* WAVE 7: WORKSPACES, ROLES, COMMENTS & APPROVAL TRAIL */}
      {section === 'collab' && (
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-semibold text-amber-300">Espaços de Trabalho Isolados & Trilha de Aprovação</h4>
              <p className="text-[11px] text-slate-400">
                Ativo: <strong className="text-slate-200">{activeWorkspace.name}</strong> ({activeWorkspace.members.length} membro(s)). Isolamento local ativo; sincronização multi-usuário em nuvem exige autorização explícita para atualizar regras Firestore.
              </p>
            </div>
            <select
              aria-label="Selecionar espaço de trabalho"
              value={collab.activeWorkspaceId}
              onChange={(e) => setCollab((prev) => ({ ...prev, activeWorkspaceId: e.target.value }))}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
            >
              {collab.workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                placeholder="Novo espaço isolado (ex.: Cliente B)"
                className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newWorkspaceName.trim()) return;
                  const created = createWorkspace(collab, {
                    name: newWorkspaceName,
                    ownerId: 'local-owner',
                    ownerName: 'Criador Principal',
                  });
                  setCollab({ ...created.state, activeWorkspaceId: created.workspaceId });
                  setNewWorkspaceName('');
                  onNotify?.('Novo espaço editorial isolado criado.');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
              >
                Criar
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Registrar comentário de revisão na peça atual"
                className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCommentText.trim()) return;
                  const res = addReviewComment(collab, {
                    workspaceId: activeWorkspace.id,
                    pieceId: briefing.theme.slice(0, 32) || 'peca-atual',
                    slideNumber: 1,
                    authorId: 'local-owner',
                    authorName: 'Criador Principal',
                    body: newCommentText,
                  });
                  if (res.allowed) {
                    setCollab(res.state);
                    setNewCommentText('');
                    onNotify?.('Comentário registrado na trilha do espaço.');
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-semibold cursor-pointer"
              >
                Comentar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const res = transitionPieceApproval(collab, {
                  workspaceId: activeWorkspace.id,
                  pieceId: briefing.theme.slice(0, 32) || 'peca-atual',
                  title: briefing.theme || 'Peça Atual',
                  actorId: 'local-owner',
                  nextStatus: 'aprovado',
                  note: 'Aprovação editorial registrada no espaço local.',
                });
                if (res.allowed) {
                  setCollab(res.state);
                  onNotify?.('Aprovação editorial registrada no histórico de auditoria.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-[11px] cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Registrar Aprovação da Peça Atual</span>
            </button>
            <span className="text-[11px] text-slate-400">
              Histórico do espaço: {collab.auditLog.filter((e) => e.workspaceId === activeWorkspace.id).length} evento(s)
            </span>
          </div>
        </div>
      )}

      {/* WAVE 9 & 10: EXPERIENCE MODE, ACCESSIBILITY REFERENCE & LOCALIZATION/CULTURE */}
      {section === 'culture_a11y' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                <span>Perfil de Uso & Referência WCAG (Onda 9)</span>
              </h4>
              <select
                aria-label="Modo de experiência"
                value={experienceMode}
                onChange={(e) => setExperienceMode(e.target.value as UserExperienceMode)}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100"
              >
                <option value="iniciante">Trilha Iniciante (guiada)</option>
                <option value="avancado">Trilha Avançada (atalhos)</option>
              </select>
            </div>
            <p className="text-[11px] text-slate-300">
              {experienceMode === 'iniciante'
                ? CONTEXTUAL_HELP_BY_STEP.briefing.beginnerHint
                : CONTEXTUAL_HELP_BY_STEP.briefing.advancedShortcut}
            </p>
            <div className="text-[11px] text-slate-400">
              Referência automática WCAG 2.1 AA: <strong className="text-slate-100">{a11yReport.passedAutomatedChecks}/{a11yReport.totalAutomatedChecks}</strong> itens programáticos OK.{' '}
              <span className="text-amber-300">(Não substitui validação manual com leitor de tela/zoom 200%.)</span>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold text-indigo-300">Localização & Cultura (Onda 10)</h4>
              <select
                aria-label="Idioma e variante regional"
                value={targetLocale}
                onChange={(e) => setTargetLocale(e.target.value as SupportedLocaleId)}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100"
              >
                {(Object.keys(SUPPORTED_LOCALES) as SupportedLocaleId[]).map((loc) => (
                  <option key={loc} value={loc}>
                    {SUPPORTED_LOCALES[loc].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] font-mono text-slate-300">
              Data: {localizedSample.formattedDate} · Moeda: {localizedSample.formattedCurrency} · Número: {localizedSample.formattedNumber}
            </div>
            <p className="text-[11px] text-slate-400">{SUPPORTED_LOCALES[targetLocale].regionalNotes}</p>
            {culturalReview.requiresNativeOrCulturalReview ? (
              <div className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  Revisão cultural recomendada: {culturalReview.idiomWarnings.length} expressão(ões) idiomática(s), {culturalReview.culturalSensitivityFlags.length} referência(s) sensível(is)/regional(is) e {culturalReview.textExpansionRiskSlides.length} slide(s) com risco de expansão textual.
                </span>
              </div>
            ) : (
              <div className="text-[11px] text-emerald-300">
                Sem alertas automáticos de expressão idiomática ou expansão crítica nos slides atuais.
              </div>
            )}
          </div>
        </div>
      )}

      {/* WAVES 11, 12, 13, 14, 15, 16: RIGHTS, ADAPTERS, CONTINUITY & UNIT ECONOMICS */}
      {section === 'rights_portability' && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Wave 11 Rights */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-amber-300">Direitos & Consentimento (Onda 11)</h4>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded border ${
                    rightsGate.status === 'liberado'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : rightsGate.status === 'bloqueado'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                  }`}
                >
                  {rightsGate.status}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <input
                  type="text"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Nome da mídia/fonte"
                  className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100"
                />
                <select
                  aria-label="Origem do material"
                  value={assetOrigin}
                  onChange={(e) => setAssetOrigin(e.target.value as AssetOriginCategory)}
                  className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100"
                >
                  <option value="material_usuario">Material do usuário</option>
                  <option value="terceiros">Terceiros</option>
                  <option value="gerado_ia">Gerado por IA</option>
                </select>
                <select
                  aria-label="Licença do material"
                  value={assetLicense}
                  onChange={(e) => setAssetLicense(e.target.value as AssetLicenseStatus)}
                  className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100"
                >
                  <option value="proprio">Próprio</option>
                  <option value="cc_by">CC-BY (com crédito)</option>
                  <option value="licenca_comercial">Licença comercial</option>
                  <option value="desconhecida">Desconhecida (sinalizar)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!assetName.trim()) return;
                  setRightsState((prev) =>
                    upsertAssetRightsRecord(prev, {
                      workspaceId: activeWorkspace.id,
                      assetName,
                      slideNumber: null,
                      originCategory: assetOrigin,
                      licenseStatus: assetLicense,
                      consentStatus: assetOrigin === 'material_usuario' ? 'nao_aplicavel' : 'pendente_autorizacao',
                      creditAttribution: '',
                      permittedUses: ['organico'],
                      expiresAtIso: null,
                      approvedBy: null,
                      approvedAtIso: null,
                      retentionDays: 365,
                    })
                  );
                  setAssetName('');
                  onNotify?.('Registro de proveniência/licença salvo.');
                }}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-100 cursor-pointer"
              >
                Registrar Material ({rightsState.records.length})
              </button>
              <p className="text-[10px] text-slate-400">{rightsGate.disclaimer}</p>
            </div>

            {/* Wave 12, 13, 16: Adapters + Cost Transparency + Portability */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <h4 className="font-semibold text-emerald-300">
                Interoperabilidade, Custos & Portabilidade (Ondas 12–16)
              </h4>
              <p className="text-[11px] text-slate-300">
                Prévia de consumo ({FLOW_ACTION_COST_MODEL.generate_carousel.label}):{' '}
                <strong>{costPreviewGenerate.estimatedCostUnits} unidades</strong> (exportação local: 0 unidades).
                Armazenamento local estimado: <strong>{unitEconomics.localStorageEstimatedKb} KB</strong> · Planos transparentes: {SUSTAINABLE_PLAN_TIERS.length} faixas sem promessas ocultas.
              </p>
              <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={channelConfirmed}
                  onChange={(e) => setChannelConfirmed(e.target.checked)}
                />
                <span>Confirmo explicitamente a geração do pacote canônico v1 para {briefing.platform}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAdapterExport}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-100 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar Pacote Canônico (.MD)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPortabilityBundle}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-semibold text-[11px] hover:bg-amber-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Portabilidade Completa (.JSON)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
