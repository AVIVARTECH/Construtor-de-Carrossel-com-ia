import type { ImageFormatId, PlatformId } from './carouselLogic.ts';
import { getSocialShareProfile } from './socialShareLogic.ts';

export type EditorialProductionStatus =
  | 'planejamento'
  | 'briefing'
  | 'producao'
  | 'revisao'
  | 'aprovado'
  | 'publicado';

export interface EditorialPillar {
  id: string;
  name: string;
  purpose: string;
  colorTag: string;
}

export interface EditorialCampaignOrSeries {
  id: string;
  name: string;
  kind: 'campanha' | 'serie';
  objective: string;
  targetAudience: string;
  startDateIso: string;
  endDateIso: string;
}

export interface EditorialBacklogItem {
  id: string;
  title: string;
  pillarId: string;
  seriesOrCampaign: string;
  campaignId?: string | null;
  channel: PlatformId;
  format: ImageFormatId;
  targetDateIso: string;
  status: EditorialProductionStatus;
  sources: string[];
  linkedProjectId: string | null;
  repurposedFromId: string | null;
  relatedItemIds?: string[];
  notes: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface EditorialLineState {
  schemaVersion: 1;
  pillars: EditorialPillar[];
  campaigns?: EditorialCampaignOrSeries[];
  items: EditorialBacklogItem[];
  updatedAtIso: string;
}

export type MetricImportOrigin = 'manual' | 'csv_import' | 'json_import';
export type MetricObjectiveKind = 'salvamentos' | 'cliques' | 'compartilhamentos' | 'comentarios' | 'alcance';
export type LearningSignalDecision = 'pendente' | 'aceita' | 'ignorada';

export interface PublicationMetricObservation {
  id: string;
  projectId: string | null;
  title: string;
  channel: PlatformId;
  origin: MetricImportOrigin;
  periodStartIso: string;
  periodEndIso: string;
  objective: MetricObjectiveKind;
  impressions: number;
  saves: number;
  clicks: number;
  shares: number;
  comments: number;
  /** Always framed as a revisable hypothesis — never proven causality or automatic brand mutation */
  revisableHypothesis: string;
  causalityDisclaimer: string;
  appliedToBrandMemory: false;
  recordedAtIso: string;
}

export interface AggregatedLearningSignal {
  id: string;
  channel: PlatformId;
  objective: MetricObjectiveKind;
  sampleSize: number;
  averageRatePercent: number | null;
  lowSampleWarning: boolean;
  isCausal: false;
  recommendation: string;
  limitations: string;
  decision: LearningSignalDecision;
}

export interface PublicationLearningState {
  schemaVersion: 1;
  observations: PublicationMetricObservation[];
  signalDecisions?: Record<string, LearningSignalDecision>;
  updatedAtIso: string;
}

export const EDITORIAL_LINE_STORAGE_KEY = 'carrossel-ia-editorial-line-v1';
export const PUBLICATION_LEARNING_STORAGE_KEY = 'carrossel-ia-publication-learning-v1';

export const EDITORIAL_STATUS_LABELS: Record<EditorialProductionStatus, string> = {
  planejamento: 'Planejamento',
  briefing: 'Briefing',
  producao: 'Produção',
  revisao: 'Revisão / QA',
  aprovado: 'Aprovado',
  publicado: 'Publicado (registro)',
};

export const EDITORIAL_STATUS_ORDER: readonly EditorialProductionStatus[] = [
  'planejamento',
  'briefing',
  'producao',
  'revisao',
  'aprovado',
  'publicado',
];

export function createDefaultEditorialLineState(): EditorialLineState {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    pillars: [
      { id: 'pilar-educacao', name: 'Educação & Tutoriais', purpose: 'Ensinar métodos práticos com clareza', colorTag: 'amber' },
      { id: 'pilar-bastidores', name: 'Bastidores & Casos', purpose: 'Mostrar processos reais e aprendizados', colorTag: 'indigo' },
      { id: 'pilar-comunidade', name: 'Reflexão & Comunidade', purpose: 'Conversa humana e aprofundamento sem venda forçada', colorTag: 'emerald' },
    ],
    campaigns: [],
    items: [],
    updatedAtIso: now,
  };
}

export function addEditorialCampaignOrSeries(
  state: EditorialLineState,
  input: {
    name: string;
    kind: 'campanha' | 'serie';
    objective: string;
    targetAudience: string;
    startDateIso?: string;
    endDateIso?: string;
  }
): EditorialLineState {
  const cleanName = input.name.trim().slice(0, 100);
  if (!cleanName) return state;
  const now = new Date().toISOString();
  const entry: EditorialCampaignOrSeries = {
    id: `camp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    kind: input.kind,
    objective: input.objective.trim().slice(0, 200),
    targetAudience: input.targetAudience.trim().slice(0, 200),
    startDateIso: input.startDateIso || now.slice(0, 10),
    endDateIso: input.endDateIso || now.slice(0, 10),
  };
  return {
    ...state,
    campaigns: [entry, ...(state.campaigns || [])].slice(0, 40),
    updatedAtIso: now,
  };
}

export function linkRelatedBacklogItems(
  state: EditorialLineState,
  sourceId: string,
  targetId: string
): EditorialLineState {
  if (!sourceId || !targetId || sourceId === targetId) return state;
  const existsA = state.items.some((i) => i.id === sourceId);
  const existsB = state.items.some((i) => i.id === targetId);
  if (!existsA || !existsB) return state;
  const now = new Date().toISOString();
  return {
    ...state,
    items: state.items.map((item) => {
      if (item.id === sourceId) {
        const set = new Set([...(item.relatedItemIds || []), targetId]);
        return { ...item, relatedItemIds: Array.from(set), updatedAtIso: now };
      }
      if (item.id === targetId) {
        const set = new Set([...(item.relatedItemIds || []), sourceId]);
        return { ...item, relatedItemIds: Array.from(set), updatedAtIso: now };
      }
      return item;
    }),
    updatedAtIso: now,
  };
}

export interface EditorialBacklogFilter {
  status?: EditorialProductionStatus | 'todos';
  pillarId?: string | 'todos';
  channel?: PlatformId | 'todos';
  seriesOrCampaign?: string;
  query?: string;
}

export function filterEditorialBacklogItems(
  items: EditorialBacklogItem[],
  filter: EditorialBacklogFilter
): EditorialBacklogItem[] {
  const q = (filter.query || '').trim().toLowerCase();
  const seriesQ = (filter.seriesOrCampaign || '').trim().toLowerCase();
  return items.filter((item) => {
    if (filter.status && filter.status !== 'todos' && item.status !== filter.status) return false;
    if (filter.pillarId && filter.pillarId !== 'todos' && item.pillarId !== filter.pillarId) return false;
    if (filter.channel && filter.channel !== 'todos' && item.channel !== filter.channel) return false;
    if (seriesQ && !item.seriesOrCampaign.toLowerCase().includes(seriesQ)) return false;
    if (q) {
      const hay = `${item.title} ${item.seriesOrCampaign} ${item.notes} ${item.sources.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function summarizeEditorialPipeline(items: EditorialBacklogItem[]): Record<EditorialProductionStatus, number> {
  const counts: Record<EditorialProductionStatus, number> = {
    planejamento: 0,
    briefing: 0,
    producao: 0,
    revisao: 0,
    aprovado: 0,
    publicado: 0,
  };
  for (const item of items) {
    if (counts[item.status] !== undefined) counts[item.status] += 1;
  }
  return counts;
}

export function addEditorialBacklogItem(
  state: EditorialLineState,
  input: {
    title: string;
    pillarId: string;
    seriesOrCampaign?: string;
    campaignId?: string | null;
    channel: PlatformId;
    format?: ImageFormatId;
    targetDateIso?: string;
    sources?: string[];
    linkedProjectId?: string | null;
    notes?: string;
  }
): EditorialLineState {
  const cleanTitle = input.title.trim().slice(0, 140);
  if (!cleanTitle) return state;
  const now = new Date().toISOString();
  const format = input.format ?? getSocialShareProfile(input.channel).recommendedFormat;

  const item: EditorialBacklogItem = {
    id: `pauta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    pillarId: input.pillarId || state.pillars[0]?.id || 'pilar-educacao',
    seriesOrCampaign: (input.seriesOrCampaign || '').trim().slice(0, 80),
    campaignId: input.campaignId ?? null,
    channel: input.channel,
    format,
    targetDateIso: input.targetDateIso || now.slice(0, 10),
    status: 'planejamento',
    sources: (input.sources || []).map((s) => s.trim()).filter(Boolean).slice(0, 8),
    linkedProjectId: input.linkedProjectId ?? null,
    repurposedFromId: null,
    relatedItemIds: [],
    notes: (input.notes || '').trim().slice(0, 400),
    createdAtIso: now,
    updatedAtIso: now,
  };

  return {
    ...state,
    items: [item, ...state.items].slice(0, 120),
    updatedAtIso: now,
  };
}

export function updateEditorialBacklogStatus(
  state: EditorialLineState,
  itemId: string,
  status: EditorialProductionStatus
): EditorialLineState {
  const now = new Date().toISOString();
  return {
    ...state,
    items: state.items.map((it) => (it.id === itemId ? { ...it, status, updatedAtIso: now } : it)),
    updatedAtIso: now,
  };
}

export function removeEditorialBacklogItem(state: EditorialLineState, itemId: string): EditorialLineState {
  return {
    ...state,
    items: state.items
      .filter((it) => it.id !== itemId)
      .map((it) =>
        it.relatedItemIds?.includes(itemId)
          ? { ...it, relatedItemIds: it.relatedItemIds.filter((id) => id !== itemId) }
          : it
      ),
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Phase 8 cross-channel repurposing: duplicates an editorial item for another channel,
 * preserving its core topic, pillar, series, and factual sources while adapting target format.
 */
export function repurposeBacklogItemForChannel(
  state: EditorialLineState,
  sourceItemId: string,
  targetChannel: PlatformId
): EditorialLineState {
  const source = state.items.find((it) => it.id === sourceItemId);
  if (!source) return state;
  const now = new Date().toISOString();
  const targetFormat = getSocialShareProfile(targetChannel).recommendedFormat;

  const repurposed: EditorialBacklogItem = {
    ...source,
    id: `pauta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channel: targetChannel,
    format: targetFormat,
    status: 'briefing',
    repurposedFromId: source.id,
    relatedItemIds: [source.id],
    notes: `${source.notes ? `${source.notes} · ` : ''}Adaptado de ${source.channel} preservando fatos e fontes.`,
    createdAtIso: now,
    updatedAtIso: now,
  };

  return {
    ...state,
    items: [
      repurposed,
      ...state.items.map((it) =>
        it.id === source.id
          ? { ...it, relatedItemIds: Array.from(new Set([...(it.relatedItemIds || []), repurposed.id])) }
          : it
      ),
    ].slice(0, 120),
    updatedAtIso: now,
  };
}

export function createEmptyLearningState(): PublicationLearningState {
  return {
    schemaVersion: 1,
    observations: [],
    signalDecisions: {},
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Phase 9 cautious metric interpreter: compares recorded metrics against the piece's
 * stated objective without asserting causality or auto-editing brand memory.
 */
export function interpretMetricObservation(input: {
  objective: MetricObjectiveKind;
  impressions: number;
  saves: number;
  clicks: number;
  shares: number;
  comments: number;
}): { hypothesis: string; ratePercent: number | null } {
  const impressions = Math.max(0, Math.floor(input.impressions));
  const metricValue =
    input.objective === 'salvamentos'
      ? input.saves
      : input.objective === 'cliques'
      ? input.clicks
      : input.objective === 'compartilhamentos'
      ? input.shares
      : input.objective === 'comentarios'
      ? input.comments
      : impressions;

  if (impressions <= 0) {
    return {
      hypothesis:
        'Hipótese revisável: informe impressões/alcance do período para calcular taxa relativa ao objetivo; números isolados não permitem concluir causalidade.',
      ratePercent: null,
    };
  }

  if (input.objective === 'alcance') {
    return {
      hypothesis: `Hipótese revisável: a peça atingiu ${impressions} impressões no período registrado. Compare com peças semelhantes do mesmo canal antes de ajustar a linha editorial.`,
      ratePercent: null,
    };
  }

  const ratePercent = Number(((metricValue / impressions) * 100).toFixed(2));
  const qualitative =
    ratePercent >= 3
      ? 'sinal acima da média típica de engajamento'
      : ratePercent >= 1
      ? 'sinal moderado para o objetivo escolhido'
      : 'sinal discreto para o objetivo escolhido';

  return {
    hypothesis: `Hipótese revisável: taxa de ${input.objective} de ${ratePercent}% (${metricValue}/${impressions}) sugere ${qualitative}. Trate como hipótese de teste (distribuição, horário e tema também influenciam), não como regra fixa da marca.`,
    ratePercent,
  };
}

export function recordPublicationObservation(
  state: PublicationLearningState,
  input: {
    projectId?: string | null;
    title: string;
    channel: PlatformId;
    origin: MetricImportOrigin;
    periodStartIso: string;
    periodEndIso: string;
    objective: MetricObjectiveKind;
    impressions: number;
    saves: number;
    clicks: number;
    shares: number;
    comments: number;
  }
): PublicationLearningState {
  const now = new Date().toISOString();
  const cleanTitle = input.title.trim().slice(0, 140) || 'Publicação sem título';
  const interpreted = interpretMetricObservation(input);

  const obs: PublicationMetricObservation = {
    id: `obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: input.projectId ?? null,
    title: cleanTitle,
    channel: input.channel,
    origin: input.origin,
    periodStartIso: input.periodStartIso || now.slice(0, 10),
    periodEndIso: input.periodEndIso || now.slice(0, 10),
    objective: input.objective,
    impressions: Math.max(0, Math.floor(input.impressions || 0)),
    saves: Math.max(0, Math.floor(input.saves || 0)),
    clicks: Math.max(0, Math.floor(input.clicks || 0)),
    shares: Math.max(0, Math.floor(input.shares || 0)),
    comments: Math.max(0, Math.floor(input.comments || 0)),
    revisableHypothesis: interpreted.hypothesis,
    causalityDisclaimer:
      'Correlação observada no período informado; não implica causalidade garantida nem altera a Memória de Marca automaticamente.',
    appliedToBrandMemory: false,
    recordedAtIso: now,
  };

  return {
    schemaVersion: 1,
    observations: [obs, ...state.observations].slice(0, 100),
    updatedAtIso: now,
  };
}

export function removePublicationObservation(
  state: PublicationLearningState,
  observationId: string
): PublicationLearningState {
  return {
    schemaVersion: 1,
    observations: state.observations.filter((o) => o.id !== observationId),
    signalDecisions: state.signalDecisions ?? {},
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Wave 8 aggregated learning signals: summarizes patterns by channel + objective
 * with explicit sample-size warnings, non-causality guardrails, and human review status.
 */
export function buildAggregatedLearningSignals(
  state: PublicationLearningState
): AggregatedLearningSignal[] {
  const groups = new Map<string, PublicationMetricObservation[]>();
  for (const obs of state.observations) {
    const key = `${obs.channel}::${obs.objective}`;
    const list = groups.get(key) || [];
    list.push(obs);
    groups.set(key, list);
  }

  const decisions = state.signalDecisions || {};
  const signals: AggregatedLearningSignal[] = [];

  for (const [key, list] of groups.entries()) {
    const [channel, objective] = key.split('::') as [PlatformId, MetricObjectiveKind];
    const rates = list
      .map((obs) => interpretMetricObservation(obs).ratePercent)
      .filter((r): r is number => typeof r === 'number');
    const averageRatePercent =
      rates.length > 0 ? Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2)) : null;
    const lowSampleWarning = list.length < 5;
    const id = `sig-${channel}-${objective}`;

    signals.push({
      id,
      channel,
      objective,
      sampleSize: list.length,
      averageRatePercent,
      lowSampleWarning,
      isCausal: false,
      recommendation:
        averageRatePercent !== null && averageRatePercent >= 2.5
          ? `Em ${list.length} registro(s) de ${channel}, a taxa média de ${objective} foi ${averageRatePercent}%. Considere testar novas pautas com estrutura semelhante como hipótese.`
          : `Em ${list.length} registro(s) de ${channel}, a taxa média de ${objective} foi ${averageRatePercent ?? 'não calculável'}%. Experimente variar gancho, horário ou formato antes de tirar conclusões.`,
      limitations: lowSampleWarning
        ? `Amostra pequena (n=${list.length} < 5). Correlação observada não prova causalidade; fatores externos (algoritmo, sazonalidade, tema) afetam o resultado.`
        : `Correlação observada em ${list.length} publicações registradas; exige validação humana contínua e não prova causalidade isolada.`,
      decision: decisions[id] ?? 'pendente',
    });
  }

  return signals;
}

export function reviewLearningSignal(
  state: PublicationLearningState,
  signalId: string,
  decision: LearningSignalDecision
): PublicationLearningState {
  return {
    ...state,
    signalDecisions: {
      ...(state.signalDecisions || {}),
      [signalId]: decision,
    },
    updatedAtIso: new Date().toISOString(),
  };
}

export function loadEditorialLineState(): EditorialLineState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createDefaultEditorialLineState();
    const raw = window.localStorage.getItem(EDITORIAL_LINE_STORAGE_KEY);
    if (!raw) return createDefaultEditorialLineState();
    const parsed = JSON.parse(raw) as Partial<EditorialLineState>;
    if (!parsed || !Array.isArray(parsed.pillars) || !Array.isArray(parsed.items)) {
      return createDefaultEditorialLineState();
    }
    return {
      schemaVersion: 1,
      pillars: parsed.pillars.length > 0 ? parsed.pillars : createDefaultEditorialLineState().pillars,
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      items: parsed.items,
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return createDefaultEditorialLineState();
  }
}

export function saveEditorialLineState(state: EditorialLineState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(EDITORIAL_LINE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal
  }
}

export function loadPublicationLearningState(): PublicationLearningState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createEmptyLearningState();
    const raw = window.localStorage.getItem(PUBLICATION_LEARNING_STORAGE_KEY);
    if (!raw) return createEmptyLearningState();
    const parsed = JSON.parse(raw) as Partial<PublicationLearningState>;
    if (!parsed || !Array.isArray(parsed.observations)) return createEmptyLearningState();
    return {
      schemaVersion: 1,
      observations: parsed.observations,
      signalDecisions:
        parsed.signalDecisions && typeof parsed.signalDecisions === 'object' ? parsed.signalDecisions : {},
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return createEmptyLearningState();
  }
}

export function savePublicationLearningState(state: PublicationLearningState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PUBLICATION_LEARNING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal
  }
}
