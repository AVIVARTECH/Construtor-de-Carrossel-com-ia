import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  BookMarked,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Edit3,
  Check,
  Repeat,
  ArrowRight,
  SlidersHorizontal,
  ShieldCheck,
  Sparkles,
  Brain,
  RotateCcw,
} from 'lucide-react';
import {
  PLATFORMS,
  type CarouselBriefing,
  type PlatformId,
  type SlideItem,
} from '../utils/carouselLogic';
import type { TypographySettings } from '../utils/typographyLogic';
import { EditorialGovernanceHubPanel } from './EditorialGovernanceHubPanel';
import {
  AUDIENCE_FAMILIARITY_OPTIONS,
  BRAND_MEMORY_CATEGORY_LABELS,
  COGNITIVE_REASONING_FOCUS_OPTIONS,
  CONTENT_SENSITIVITY_OPTIONS,
  CONTENT_TIMELINESS_OPTIONS,
  DEFAULT_EDITORIAL_PLANNING_OVERRIDES,
  buildCognitiveReasoningMatrix,
  buildContextProfileFromBriefing,
  getFamiliarityOption,
  getSensitivityOption,
  getTimelinessOption,
  loadBrandMemoryStore,
  removeBrandMemoryEntry,
  saveBrandMemoryStore,
  toggleBrandMemoryEntryActive,
  upsertBrandMemoryEntry,
  type AudienceFamiliarity,
  type BrandMemoryCategory,
  type BrandMemoryStoreState,
  type CognitiveReasoningFocus,
  type ContentSensitivity,
  type ContentTimeliness,
  type EditorialPlanningOverrides,
} from '../utils/contextualProfileAndMemory';
import {
  buildAdaptiveEditorialProposal,
  type NumericalPromiseResolutionOption,
} from '../utils/adaptiveOrchestrator';
import {
  EDITORIAL_STATUS_LABELS,
  EDITORIAL_STATUS_ORDER,
  addEditorialBacklogItem,
  filterEditorialBacklogItems,
  loadEditorialLineState,
  loadPublicationLearningState,
  removeEditorialBacklogItem,
  repurposeBacklogItemForChannel,
  saveEditorialLineState,
  summarizeEditorialPipeline,
  updateEditorialBacklogStatus,
  type EditorialLineState,
  type EditorialProductionStatus,
} from '../utils/editorialLineAndLearning';

interface AdaptiveEditorialSystemPanelProps {
  briefing: CarouselBriefing;
  slides?: SlideItem[];
  caption?: string;
  hashtags?: string[];
  typography?: TypographySettings;
  planningOverrides?: EditorialPlanningOverrides;
  onChangePlanningOverrides?: (patch: Partial<EditorialPlanningOverrides>) => void;
  onUpdateBriefing: (patch: Partial<CarouselBriefing>) => void;
  onNotify?: (message: string) => void;
}

type ActiveAdaptiveTab = 'proposta' | 'memoria' | 'linha' | 'governanca';

export const AdaptiveEditorialSystemPanel: React.FC<AdaptiveEditorialSystemPanelProps> = ({
  briefing,
  slides,
  caption,
  hashtags,
  typography,
  planningOverrides: controlledOverrides,
  onChangePlanningOverrides,
  onUpdateBriefing,
  onNotify,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveAdaptiveTab>('proposta');

  // Phase 2 + Multi-Layer Cognitive Planning state (controlled by App.tsx when provided, with safe local fallback)
  const [localOverrides, setLocalOverrides] = useState<EditorialPlanningOverrides>(
    DEFAULT_EDITORIAL_PLANNING_OVERRIDES
  );
  const effectiveOverrides = controlledOverrides ?? localOverrides;

  const updateOverrides = (patch: Partial<EditorialPlanningOverrides>) => {
    if (onChangePlanningOverrides) {
      onChangePlanningOverrides(patch);
    } else {
      setLocalOverrides((prev) => ({ ...prev, ...patch }));
    }
  };

  // Phase 2 — Versioned editable Brand Memory
  const [memoryStore, setMemoryStore] = useState<BrandMemoryStoreState>(() => loadBrandMemoryStore());
  const [memCategory, setMemCategory] = useState<BrandMemoryCategory>('posicionamento');
  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');
  const [editingMemId, setEditingMemId] = useState<string | null>(null);

  // Phase 8 — Editorial Line (Pillars, Backlog, Calendar, Repurposing)
  const [editorialLine, setEditorialLine] = useState<EditorialLineState>(() => loadEditorialLineState());
  const [newPautaTitle, setNewPautaTitle] = useState('');
  const [newPautaPillarId, setNewPautaPillarId] = useState<string>(() => editorialLine.pillars[0]?.id || 'pilar-educacao');
  const [newPautaSeries, setNewPautaSeries] = useState('');
  const [newPautaDate, setNewPautaDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPautaSource, setNewPautaSource] = useState('');
  const [filterStatus, setFilterStatus] = useState<EditorialProductionStatus | 'todos'>('todos');
  const [filterChannel, setFilterChannel] = useState<PlatformId | 'todos'>('todos');

  const filteredLineItems = useMemo(
    () =>
      filterEditorialBacklogItems(editorialLine.items, {
        status: filterStatus,
        channel: filterChannel,
      }),
    [editorialLine.items, filterStatus, filterChannel]
  );

  const pipelineSummary = useMemo(
    () => summarizeEditorialPipeline(editorialLine.items),
    [editorialLine.items]
  );

  const hasHistoricalMetrics = useMemo(() => loadPublicationLearningState().observations.length > 0, [isExpanded]);

  useEffect(() => {
    saveBrandMemoryStore(memoryStore);
  }, [memoryStore]);

  useEffect(() => {
    saveEditorialLineState(editorialLine);
  }, [editorialLine]);

  const contextProfile = useMemo(
    () =>
      buildContextProfileFromBriefing(briefing, {
        ...(!effectiveOverrides.autoSyncMode && effectiveOverrides.familiarityOverride !== 'auto'
          ? { familiarity: effectiveOverrides.familiarityOverride }
          : {}),
        ...(!effectiveOverrides.autoSyncMode && effectiveOverrides.sensitivityOverride !== 'auto'
          ? { sensitivity: effectiveOverrides.sensitivityOverride }
          : {}),
        ...(!effectiveOverrides.autoSyncMode && effectiveOverrides.timelinessOverride !== 'auto'
          ? { timeliness: effectiveOverrides.timelinessOverride }
          : {}),
        cognitiveFocus: effectiveOverrides.autoSyncMode ? 'auto' : effectiveOverrides.cognitiveFocus,
        constraints: effectiveOverrides.constraints,
      }),
    [briefing, effectiveOverrides]
  );

  const activeMemoryEntries = useMemo(
    () => memoryStore.entries.filter((e) => e.active),
    [memoryStore.entries]
  );
  const activeMemoryCount = activeMemoryEntries.length;

  const activeBrandMemorySummary = useMemo(
    () =>
      activeMemoryEntries
        .slice(0, 4)
        .map((e) => `${e.title}: ${e.content.slice(0, 90)}`)
        .join(' | '),
    [activeMemoryEntries]
  );

  const cognitiveMatrix = useMemo(
    () => buildCognitiveReasoningMatrix(contextProfile, activeBrandMemorySummary),
    [contextProfile, activeBrandMemorySummary]
  );

  const isFullyAutomatic =
    effectiveOverrides.autoSyncMode ||
    (effectiveOverrides.familiarityOverride === 'auto' &&
      effectiveOverrides.sensitivityOverride === 'auto' &&
      effectiveOverrides.timelinessOverride === 'auto' &&
      effectiveOverrides.cognitiveFocus === 'auto');

  const handleEnableAutoSync = () => {
    updateOverrides({
      autoSyncMode: true,
      familiarityOverride: 'auto',
      sensitivityOverride: 'auto',
      timelinessOverride: 'auto',
      cognitiveFocus: 'auto',
    });
    onNotify?.(
      `Modo Automático Inteligente sincronizado ao tema: ${getFamiliarityOption(contextProfile.inferredDimensions.familiarity).shortLabel} · ${getSensitivityOption(contextProfile.inferredDimensions.sensitivity).shortLabel} · ${getTimelinessOption(contextProfile.inferredDimensions.timeliness).shortLabel}.`
    );
  };

  const handleAxisOverrideChange = (
    axis: 'familiarityOverride' | 'sensitivityOverride' | 'timelinessOverride' | 'cognitiveFocus',
    value: string
  ) => {
    const next: EditorialPlanningOverrides = {
      ...effectiveOverrides,
      [axis]: value,
    };
    const allAuto =
      next.familiarityOverride === 'auto' &&
      next.sensitivityOverride === 'auto' &&
      next.timelinessOverride === 'auto' &&
      next.cognitiveFocus === 'auto';
    updateOverrides({
      [axis]: value,
      autoSyncMode: allAuto,
    } as Partial<EditorialPlanningOverrides>);
  };

  const activeFamiliarityOpt = getFamiliarityOption(contextProfile.familiarity);
  const activeSensitivityOpt = getSensitivityOption(contextProfile.sensitivity);
  const activeTimelinessOpt = getTimelinessOption(contextProfile.timeliness);
  const inferredFamiliarityOpt = getFamiliarityOption(contextProfile.inferredDimensions.familiarity);
  const inferredSensitivityOpt = getSensitivityOption(contextProfile.inferredDimensions.sensitivity);
  const inferredTimelinessOpt = getTimelinessOption(contextProfile.inferredDimensions.timeliness);

  const proposal = useMemo(
    () =>
      buildAdaptiveEditorialProposal({
        briefing,
        contextProfile,
        hasActiveBrandMemory: activeMemoryCount > 0,
        hasHistoricalMetrics,
      }),
    [briefing, contextProfile, activeMemoryCount, hasHistoricalMetrics]
  );

  const handleApplyPromiseOption = (opt: NumericalPromiseResolutionOption) => {
    if (opt.id === 'aumentar_slides') {
      onUpdateBriefing({ slideCount: opt.targetSlideCount });
      onNotify?.(`Número de slides ajustado para ${opt.targetSlideCount} para entregar 1 ideia por slide sem espremer.`);
      return;
    }
    onNotify?.(`Estratégia escolhida: "${opt.label}". Ajuste o título do tema ou mantenha o agrupamento claro.`);
  };

  const handleSaveMemoryEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim() || !memContent.trim()) return;
    setMemoryStore((prev) =>
      upsertBrandMemoryEntry(prev, {
        id: editingMemId ?? undefined,
        category: memCategory,
        title: memTitle,
        content: memContent,
        origin: 'manual',
      })
    );
    setMemTitle('');
    setMemContent('');
    setEditingMemId(null);
    onNotify?.(editingMemId ? 'Memória editorial atualizada com nova versão.' : 'Item adicionado à Memória Editorial da Marca.');
  };

  const handleCreatePauta = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newPautaTitle.trim() || briefing.theme.trim();
    if (!title) return;
    setEditorialLine((prev) =>
      addEditorialBacklogItem(prev, {
        title,
        pillarId: newPautaPillarId,
        seriesOrCampaign: newPautaSeries,
        channel: briefing.platform,
        format: briefing.imageFormat,
        targetDateIso: newPautaDate,
        sources: newPautaSource ? [newPautaSource] : [],
      })
    );
    setNewPautaTitle('');
    setNewPautaSeries('');
    setNewPautaSource('');
    onNotify?.('Pauta adicionada à Linha Editorial.');
  };

  const handleLoadPautaIntoBriefing = (itemTitle: string, channel: PlatformId, format: CarouselBriefing['imageFormat']) => {
    onUpdateBriefing({
      theme: itemTitle,
      platform: channel,
      imageFormat: format,
    });
    onNotify?.(`Pauta "${itemTitle.slice(0, 48)}" carregada no Briefing.`);
  };

  return (
    <section
      aria-label="Sistema Editorial Adaptativo, Memória de Marca e Linha Editorial"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((v) => !v)}
        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-800/40 focus-visible:outline-2 focus-visible:outline-amber-400 transition-colors motion-reduce:transition-none cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-slate-100">
              <span>Sistema Editorial Adaptativo</span>
              <span className="text-[11px] font-normal text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded px-2 py-0.5">
                {proposal.genreLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {isFullyAutomatic ? 'Auto Inteligente' : 'Calibragem Manual'} ({activeFamiliarityOpt.shortLabel} · {activeSensitivityOpt.shortLabel} · {activeTimelinessOpt.shortLabel}) · 6 camadas cognitivas · {proposal.selectedModules.length} módulos
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 shrink-0">
          <span>{isExpanded ? 'Ocultar' : 'Abrir Planejamento'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-800 p-4 sm:p-5 space-y-4">
          {/* Sub-navigation */}
          <div role="tablist" aria-label="Módulos do Sistema Editorial" className="flex flex-wrap gap-2">
            {(
              [
                { id: 'proposta', label: 'Proposta & Contexto', icon: SlidersHorizontal },
                { id: 'memoria', label: `Memória da Marca (${memoryStore.entries.length})`, icon: BookMarked },
                { id: 'linha', label: `Linha Editorial (${editorialLine.items.length})`, icon: CalendarDays },
                { id: 'governanca', label: 'Lab QA, Workspaces & Governança', icon: ShieldCheck },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer ${
                  activeTab === id
                    ? 'bg-amber-400/15 border-amber-400/60 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: CONTEXT PROFILE, INTELLIGENT AUTO SYNC & 6-LAYER COGNITIVE MATRIX */}
          {activeTab === 'proposta' && (
            <div className="space-y-4">
              {/* Intelligent Auto-Sync Control Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/90 border border-slate-800 rounded-xl p-3.5">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                    <Brain className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Sincronização Inteligente do Planejamento</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {isFullyAutomatic
                      ? `Calibrado automaticamente ao tema atual: ${activeFamiliarityOpt.shortLabel} · ${activeSensitivityOpt.shortLabel} · ${activeTimelinessOpt.shortLabel}.`
                      : `Modo manual ativo (${activeFamiliarityOpt.shortLabel} · ${activeSensitivityOpt.shortLabel} · ${activeTimelinessOpt.shortLabel}). Clique ao lado para sincronizar automaticamente ao tema.`}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="btn-planning-auto-mode"
                  onClick={handleEnableAutoSync}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-400 shrink-0 cursor-pointer ${
                    isFullyAutomatic
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/20'
                      : 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                  }`}
                >
                  {isFullyAutomatic ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Modo Automático Inteligente Ativo</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Deixar Automático (Sincronizar ao Tema)</span>
                    </>
                  )}
                </button>
              </div>

              {/* 3 Core Planning Axes — 7 Concrete Options + Intelligent Auto Each */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="space-y-1 text-xs text-slate-300">
                  <span className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Familiaridade do Público (7 perfis)</span>
                    <span className="font-mono text-[10px] text-amber-300/90">
                      {effectiveOverrides.autoSyncMode || effectiveOverrides.familiarityOverride === 'auto'
                        ? 'Auto'
                        : 'Manual'}
                    </span>
                  </span>
                  <select
                    aria-label="Familiaridade do Público"
                    value={effectiveOverrides.autoSyncMode ? 'auto' : effectiveOverrides.familiarityOverride}
                    onChange={(e) =>
                      handleAxisOverrideChange(
                        'familiarityOverride',
                        e.target.value as AudienceFamiliarity | 'auto'
                      )
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="auto">
                      Automático (detectado: {inferredFamiliarityOpt.shortLabel})
                    </option>
                    {AUDIENCE_FAMILIARITY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="block text-[11px] text-slate-400 leading-snug">
                    {activeFamiliarityOpt.description}
                  </span>
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Sensibilidade da Pauta (7 perfis)</span>
                    <span className="font-mono text-[10px] text-amber-300/90">
                      {effectiveOverrides.autoSyncMode || effectiveOverrides.sensitivityOverride === 'auto'
                        ? 'Auto'
                        : 'Manual'}
                    </span>
                  </span>
                  <select
                    aria-label="Sensibilidade da Pauta"
                    value={effectiveOverrides.autoSyncMode ? 'auto' : effectiveOverrides.sensitivityOverride}
                    onChange={(e) =>
                      handleAxisOverrideChange(
                        'sensitivityOverride',
                        e.target.value as ContentSensitivity | 'auto'
                      )
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="auto">
                      Automático (detectado: {inferredSensitivityOpt.shortLabel})
                    </option>
                    {CONTENT_SENSITIVITY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="block text-[11px] text-slate-400 leading-snug">
                    {activeSensitivityOpt.description}
                  </span>
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Atualidade Temporal (7 perfis)</span>
                    <span className="font-mono text-[10px] text-amber-300/90">
                      {effectiveOverrides.autoSyncMode || effectiveOverrides.timelinessOverride === 'auto'
                        ? 'Auto'
                        : 'Manual'}
                    </span>
                  </span>
                  <select
                    aria-label="Atualidade Temporal"
                    value={effectiveOverrides.autoSyncMode ? 'auto' : effectiveOverrides.timelinessOverride}
                    onChange={(e) =>
                      handleAxisOverrideChange(
                        'timelinessOverride',
                        e.target.value as ContentTimeliness | 'auto'
                      )
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="auto">
                      Automático (detectado: {inferredTimelinessOpt.shortLabel})
                    </option>
                    {CONTENT_TIMELINESS_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="block text-[11px] text-slate-400 leading-snug">
                    {activeTimelinessOpt.description}
                  </span>
                </label>
              </div>

              {/* Multi-Layer Cognitive Focus & Custom Editorial Constraints */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs text-slate-300">
                  <span className="block text-[11px] text-slate-400">
                    Foco da Arquitetura Cognitiva Multicamadas
                  </span>
                  <select
                    aria-label="Foco da Arquitetura Cognitiva Multicamadas"
                    value={effectiveOverrides.autoSyncMode ? 'auto' : effectiveOverrides.cognitiveFocus}
                    onChange={(e) =>
                      handleAxisOverrideChange(
                        'cognitiveFocus',
                        e.target.value as CognitiveReasoningFocus
                      )
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    {COGNITIVE_REASONING_FOCUS_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs text-slate-300">
                  <span className="block text-[11px] text-slate-400">
                    Restrições, avisos legais ou limites editoriais (opcional)
                  </span>
                  <input
                    type="text"
                    value={effectiveOverrides.constraints}
                    onChange={(e) => updateOverrides({ constraints: e.target.value })}
                    placeholder="Ex.: Não fazer promessas financeiras; incluir aviso informativo; evitar jargões."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </label>
              </div>

              {/* Active 6-Layer Multi-Cognitive Reasoning Matrix */}
              <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-100">
                    Rede Cognitiva de 6 Camadas Ativa (enviada ao Arquiteto &amp; Gerador IA)
                  </div>
                  <span className="text-[11px] font-mono text-amber-300/90">
                    {cognitiveMatrix.focusLabel}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {cognitiveMatrix.layers.map((layer, index) => (
                    <div
                      key={layer.id}
                      className="bg-slate-900/70 border border-slate-800/90 rounded-lg p-2.5 space-y-1"
                    >
                      <div className="text-[11px] font-semibold text-amber-200 tabular-nums">
                        0{index + 1}. {layer.title}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {layer.directive}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Short Editable Proposal */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-amber-300">{proposal.strategyTitle}</h3>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{proposal.rationale}</p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    CTA: {proposal.ctaPolicy.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Active modules selected dynamically */}
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-slate-400">
                    Competências ativadas para esta pauta (apenas as necessárias):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {proposal.selectedModules.map((mod) => (
                      <span
                        key={mod.id}
                        title={mod.reason}
                        className="text-[11px] bg-slate-900 border border-slate-700/80 text-slate-200 rounded px-2 py-0.5"
                      >
                        {mod.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Numerical promise resolution options (when N > available middle slides) */}
                {proposal.numericalPromiseOptions.length > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/35 rounded-lg p-3 space-y-2">
                    <div className="text-xs font-semibold text-amber-200">
                      A promessa numérica excede os slides intermediários — escolha como resolver (sem espremer ideias):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {proposal.numericalPromiseOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleApplyPromiseOption(opt)}
                          className="text-left p-2.5 rounded-lg bg-slate-950 border border-amber-500/40 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400 transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-amber-300">{opt.label}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">{opt.description}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Slide arc preview & declared assumptions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="space-y-1">
                    <div className="font-semibold text-slate-300">Arco Sugerido ({proposal.slideArc.length} slides)</div>
                    <ul className="space-y-1 text-slate-400">
                      {proposal.slideArc.map((slot) => (
                        <li key={slot.slideNumber}>
                          <span className="font-mono text-slate-200">
                            {String(slot.slideNumber).padStart(2, '0')}. {slot.role}:
                          </span>{' '}
                          {slot.purpose}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <div className="font-semibold text-slate-300">Premissas Declaradas</div>
                      <ul className="space-y-1 text-slate-400 mt-1">
                        {contextProfile.declaredAssumptions.map((a, idx) => (
                          <li key={idx}>· {a}</li>
                        ))}
                      </ul>
                    </div>
                    {proposal.requiredSources.length > 0 && (
                      <div>
                        <div className="font-semibold text-amber-300">Fontes Necessárias</div>
                        <ul className="space-y-1 text-amber-200/85 mt-1">
                          {proposal.requiredSources.map((s, idx) => (
                            <li key={idx}>· {s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {proposal.optionalFrameworksSuggested.length > 0 && (
                      <div className="text-slate-400">
                        <span className="font-semibold text-slate-300">Frameworks opcionais:</span>{' '}
                        {proposal.optionalFrameworksSuggested.join(', ')} (nenhum é obrigatório).
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VERSIONED EDITABLE BRAND MEMORY (Phase 2) */}
          {activeTab === 'memoria' && (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-400">
                Guarde posicionamento, pilares, tom, vocabulário, ofertas, referências e conteúdos aprovados. Todo item mostra origem e versão, pode ser ativado/editado/removido e nunca funciona como regra imutável.
              </p>

              <form onSubmit={handleSaveMemoryEntry} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    aria-label="Categoria da memória de marca"
                    value={memCategory}
                    onChange={(e) => setMemCategory(e.target.value as BrandMemoryCategory)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100"
                  >
                    {(Object.keys(BRAND_MEMORY_CATEGORY_LABELS) as BrandMemoryCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {BRAND_MEMORY_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={memTitle}
                    onChange={(e) => setMemTitle(e.target.value)}
                    placeholder="Título curto (ex.: Tom de Voz)"
                    className="sm:col-span-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                </div>
                <textarea
                  rows={2}
                  value={memContent}
                  onChange={(e) => setMemContent(e.target.value)}
                  placeholder="Diretriz, vocabulário preferido, oferta real ou trecho aprovado..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                />
                <div className="flex items-center justify-end gap-2">
                  {editingMemId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMemId(null);
                        setMemTitle('');
                        setMemContent('');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-300 bg-slate-900 border border-slate-700 cursor-pointer"
                    >
                      Cancelar edição
                    </button>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{editingMemId ? 'Salvar Nova Versão' : 'Adicionar à Memória'}</span>
                  </button>
                </div>
              </form>

              {memoryStore.entries.length === 0 ? (
                <div className="text-xs text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg p-3">
                  Nenhum registro salvo ainda. A Memória de Marca é opcional e pode ser preenchida quando desejar consistência recorrente.
                </div>
              ) : (
                <ul className="space-y-2">
                  {memoryStore.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className={`p-3 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-2 ${
                        entry.active
                          ? 'bg-slate-950 border-slate-800 text-slate-200'
                          : 'bg-slate-950/40 border-slate-800/60 text-slate-400'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-100">{entry.title}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300">
                            {BRAND_MEMORY_CATEGORY_LABELS[entry.category]}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            v{entry.version} · origem: {entry.origin}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{entry.content}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setMemoryStore((prev) => toggleBrandMemoryEntryActive(prev, entry.id))}
                          className="px-2 py-1 rounded text-[11px] bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400 cursor-pointer"
                        >
                          {entry.active ? 'Ativo' : 'Pausado'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Editar ${entry.title}`}
                          onClick={() => {
                            setEditingMemId(entry.id);
                            setMemCategory(entry.category);
                            setMemTitle(entry.title);
                            setMemContent(entry.content);
                          }}
                          className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-amber-300 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remover ${entry.title}`}
                          onClick={() => setMemoryStore((prev) => removeBrandMemoryEntry(prev, entry.id))}
                          className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* TAB 3: EDITORIAL LINE (Phase 8 — Pillars, Backlog, Calendar, Repurposing) */}
          {activeTab === 'linha' && (
            <div className="space-y-3">
              <form onSubmit={handleCreatePauta} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newPautaTitle}
                    onChange={(e) => setNewPautaTitle(e.target.value)}
                    placeholder={`Nova pauta (ou deixe vazio para usar o tema atual)`}
                    className="sm:col-span-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <select
                    aria-label="Pilar editorial"
                    value={newPautaPillarId}
                    onChange={(e) => setNewPautaPillarId(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100"
                  >
                    {editorialLine.pillars.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    aria-label="Data prevista"
                    value={newPautaDate}
                    onChange={(e) => setNewPautaDate(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newPautaSeries}
                    onChange={(e) => setNewPautaSeries(e.target.value)}
                    placeholder="Série ou campanha (opcional)"
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    value={newPautaSource}
                    onChange={(e) => setNewPautaSource(e.target.value)}
                    placeholder="Fonte / referência principal (opcional)"
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Registrar Pauta na Linha Editorial</span>
                  </button>
                </div>
              </form>

              {editorialLine.items.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-[11px]">
                  <div className="flex flex-wrap gap-2 text-slate-400">
                    <span>Planej.: <strong className="text-slate-200">{pipelineSummary.planejamento}</strong></span>
                    <span>Produção: <strong className="text-slate-200">{pipelineSummary.producao}</strong></span>
                    <span>Revisão: <strong className="text-slate-200">{pipelineSummary.revisao}</strong></span>
                    <span>Aprovado: <strong className="text-emerald-300">{pipelineSummary.aprovado}</strong></span>
                    <span>Publicado: <strong className="text-amber-300">{pipelineSummary.publicado}</strong></span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <select
                      aria-label="Filtrar pautas por status"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value as EditorialProductionStatus | 'todos')}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
                    >
                      <option value="todos">Todos os status</option>
                      {EDITORIAL_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>{EDITORIAL_STATUS_LABELS[st]}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Filtrar pautas por canal"
                      value={filterChannel}
                      onChange={(e) => setFilterChannel(e.target.value as PlatformId | 'todos')}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
                    >
                      <option value="todos">Todos os canais</option>
                      {PLATFORMS.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {filteredLineItems.length === 0 ? (
                <div className="text-xs text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg p-3">
                  {editorialLine.items.length === 0
                    ? 'Nenhuma pauta cadastrada ainda. Registre pautas para acompanhar planejamento, fontes, status até aprovação e reaproveitamento entre canais.'
                    : 'Nenhuma pauta corresponde aos filtros selecionados.'}
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredLineItems.map((item) => {
                    const pillar = editorialLine.pillars.find((p) => p.id === item.pillarId);
                    const altChannel: PlatformId = item.channel === 'linkedin' ? 'instagram' : 'linkedin';
                    return (
                      <li
                        key={item.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-100">{item.title}</span>
                            {pillar && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300">
                                {pillar.name}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-slate-400">
                              {item.channel} · {item.targetDateIso}
                            </span>
                            {item.seriesOrCampaign && (
                              <span className="text-[10px] text-indigo-300">· {item.seriesOrCampaign}</span>
                            )}
                          </div>
                          {item.sources.length > 0 && (
                            <div className="text-[11px] text-slate-400">
                              Fontes: {item.sources.join(' | ')}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <select
                            aria-label={`Status de ${item.title}`}
                            value={item.status}
                            onChange={(e) =>
                              setEditorialLine((prev) =>
                                updateEditorialBacklogStatus(prev, item.id, e.target.value as EditorialProductionStatus)
                              )
                            }
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
                          >
                            {EDITORIAL_STATUS_ORDER.map((st) => (
                              <option key={st} value={st}>
                                {EDITORIAL_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleLoadPautaIntoBriefing(item.title, item.channel, item.format)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-amber-300 hover:border-amber-400 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                            <span>Usar no Briefing</span>
                          </button>
                          <button
                            type="button"
                            title={`Adaptar pauta para ${PLATFORMS.find((p) => p.id === altChannel)?.name || altChannel} preservando fatos e fontes`}
                            onClick={() => {
                              setEditorialLine((prev) => repurposeBacklogItemForChannel(prev, item.id, altChannel));
                              onNotify?.(`Pauta duplicada para ${altChannel} preservando fatos e fontes.`);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-200 hover:border-indigo-400 cursor-pointer"
                          >
                            <Repeat className="w-3 h-3" />
                            <span>Adaptar p/ {altChannel}</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Remover pauta ${item.title}`}
                            onClick={() => setEditorialLine((prev) => removeEditorialBacklogItem(prev, item.id))}
                            className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-300/90">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Salvo localmente sem interferir em projetos, backup JSON ou sincronização na nuvem.</span>
              </div>
            </div>
          )}

          {/* TAB 4: QUALITY LAB, WORKSPACES, A11Y, CULTURE, RIGHTS & UNIT ECONOMICS (Waves 6–16) */}
          {activeTab === 'governanca' && (
            <EditorialGovernanceHubPanel
              briefing={briefing}
              slides={slides}
              caption={caption}
              hashtags={hashtags}
              typography={typography}
              onNotify={onNotify}
            />
          )}
        </div>
      )}
    </section>
  );
};
