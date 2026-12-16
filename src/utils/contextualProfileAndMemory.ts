import type { CarouselBriefing, ImageFormatId, PlatformId } from './carouselLogic.ts';

export type AudienceFamiliarity = 'iniciante' | 'intermediario' | 'avancado';
export type ContentSensitivity = 'padrao' | 'sensivel' | 'regulado';
export type ContentTimeliness = 'atemporal' | 'recente' | 'tempo_real';
export type EvidencePolicy = 'obrigatoria_para_dados' | 'alta_exigencia_fontes' | 'opinativo_declarado';

export interface MaterialClarifyingQuestion {
  id: string;
  field: keyof EditorialContextProfile;
  question: string;
  reason: string;
  conservativeDefault: string;
}

export interface EditorialContextProfile {
  version: number;
  goal: string;
  audience: string;
  familiarity: AudienceFamiliarity;
  topic: string;
  channel: PlatformId;
  format: ImageFormatId;
  voice: string;
  brandName: string;
  evidencePolicy: EvidencePolicy;
  sensitivity: ContentSensitivity;
  timeliness: ContentTimeliness;
  language: string;
  constraints: string;
  preferredSlideCount: number;
  declaredAssumptions: string[];
  materialQuestions: MaterialClarifyingQuestion[];
  updatedAtIso: string;
}

export type BrandMemoryCategory =
  | 'posicionamento'
  | 'pilar'
  | 'tom'
  | 'vocabulario'
  | 'oferta'
  | 'referencia'
  | 'conteudo_aprovado';

export type BrandMemoryOrigin = 'manual' | 'brand_dna' | 'approved_carousel' | 'imported' | 'inferencia_gerada';
export type KnowledgeProvenanceKind = 'fornecido_pelo_usuario' | 'inferencia_gerada';

export const DEFAULT_WORKSPACE_ID = 'workspace-padrao';

export interface BrandMemoryEntry {
  id: string;
  workspaceId?: string;
  category: BrandMemoryCategory;
  title: string;
  content: string;
  origin: BrandMemoryOrigin;
  provenanceKind?: KnowledgeProvenanceKind;
  sourceDate?: string;
  sourceContext?: string;
  version: number;
  createdAtIso: string;
  updatedAtIso: string;
  active: boolean;
  /** Always editable/removable — never treated as immutable system instruction */
  editable: true;
}

export interface KnowledgeDocumentRecord {
  id: string;
  workspaceId: string;
  title: string;
  excerpt: string;
  origin: string;
  sourceDate: string;
  context: string;
  provenanceKind: KnowledgeProvenanceKind;
  createdAtIso: string;
  editable: true;
}

export interface BrandMemoryStoreState {
  schemaVersion: 1;
  entries: BrandMemoryEntry[];
  documents?: KnowledgeDocumentRecord[];
  updatedAtIso: string;
}

export const BRAND_MEMORY_STORAGE_KEY = 'carrossel-ia-brand-memory-v1';
export const CONTEXT_PROFILE_STORAGE_KEY = 'carrossel-ia-context-profile-v1';

export const BRAND_MEMORY_CATEGORY_LABELS: Record<BrandMemoryCategory, string> = {
  posicionamento: 'Posicionamento',
  pilar: 'Pilar Editorial',
  tom: 'Tom & Voz',
  vocabulario: 'Vocabulário',
  oferta: 'Oferta / Produto',
  referencia: 'Referência',
  conteudo_aprovado: 'Conteúdo Aprovado',
};

const SENSITIVE_TOPIC_REGEX =
  /\b(sa[uú]de|depress[aã]o|ansiedade|esgotamento|burnout|luto|trauma|religi[aã]o|b[ií]blia|devocional|f[eé]|pol[ií]tica|finan[cç]as\s+pessoais|investimento|jur[ií]dico|m[eé]dico|diagn[oó]stico|crian[cç]as?)\b/i;
const REGULATED_TOPIC_REGEX =
  /\b(medicamento|tratamento\s+m[eé]dico|receita\s+m[eé]dica|tribut[aá]rio|cvm|anvisa|lgpd|lei\s+n[º°]|conselho\s+regional)\b/i;
const TIMELY_TOPIC_REGEX =
  /\b(hoje|agora|esta\s+semana|not[ií]cia|lan[cç]amento|atualiza[cç][aã]o|202[5-9]|tend[eê]ncia\s+atual|mercado\s+atual|novo\s+algoritmo|mudan[cç]a\s+recente)\b/i;

/**
 * Derives an adaptive context profile from an existing CarouselBriefing while declaring
 * conservative assumptions automatically and asking ONLY when a missing answer materially changes the piece.
 */
export function buildContextProfileFromBriefing(
  briefing: CarouselBriefing,
  overrides: Partial<EditorialContextProfile> = {}
): EditorialContextProfile {
  const topic = (overrides.topic ?? briefing.theme ?? '').trim();
  const goal = (overrides.goal ?? briefing.objective ?? '').trim();
  const audience = (overrides.audience ?? briefing.targetAudience ?? '').trim();
  const voice = (overrides.voice ?? briefing.tone ?? '').trim();
  const combined = `${topic} ${goal} ${audience} ${voice}`;

  const inferredSensitivity: ContentSensitivity = REGULATED_TOPIC_REGEX.test(combined)
    ? 'regulado'
    : SENSITIVE_TOPIC_REGEX.test(combined)
    ? 'sensivel'
    : 'padrao';

  const inferredTimeliness: ContentTimeliness = TIMELY_TOPIC_REGEX.test(combined)
    ? 'recente'
    : 'atemporal';

  const sensitivity = overrides.sensitivity ?? inferredSensitivity;
  const timeliness = overrides.timeliness ?? inferredTimeliness;
  const familiarity: AudienceFamiliarity = overrides.familiarity ?? 'intermediario';
  const evidencePolicy: EvidencePolicy =
    overrides.evidencePolicy ??
    (sensitivity === 'regulado' || timeliness !== 'atemporal'
      ? 'alta_exigencia_fontes'
      : 'obrigatoria_para_dados');

  const declaredAssumptions: string[] = [];
  if (!overrides.familiarity) {
    declaredAssumptions.push(
      'Familiaridade do público assumida como intermediária (linguagem acessível sem jargão desnecessário).'
    );
  }
  if (!overrides.language) {
    declaredAssumptions.push('Idioma padrão assumido: Português do Brasil (pt-BR).');
  }
  if (sensitivity !== 'padrao') {
    declaredAssumptions.push(
      `Tema classificado como "${sensitivity}": adotar tom responsável, sem promessas absolutas ou CTA comercial forçado.`
    );
  }
  if (timeliness !== 'atemporal') {
    declaredAssumptions.push(
      'Pauta com componente de atualidade: dados temporais exigem data explícita e verificação antes da publicação.'
    );
  }

  // Only surface clarifying questions when the answer materially changes content structure or compliance
  const materialQuestions: MaterialClarifyingQuestion[] = [];
  if (!topic || topic.length < 8) {
    materialQuestions.push({
      id: 'q-topic',
      field: 'topic',
      question: 'Qual é o tema central específico desta peça?',
      reason: 'Sem um tema concreto, o roteiro tende a ficar genérico.',
      conservativeDefault: 'Manter pauta exploratória até o usuário definir o recorte.',
    });
  }
  if (sensitivity === 'regulado' && !(overrides.constraints || '').trim()) {
    materialQuestions.push({
      id: 'q-regulated-disclaimer',
      field: 'constraints',
      question: 'Existe aviso legal ou limite regulatório obrigatório para incluir nesta peça?',
      reason: 'Temas regulados exigem delimitação clara de responsabilidade.',
      conservativeDefault: 'Incluir aviso informativo neutro sem prometer resultado técnico/clínico.',
    });
  }

  return {
    version: overrides.version ?? 1,
    goal: goal || 'Informar com clareza e utilidade prática',
    audience: audience || 'Leitores interessados no tema',
    familiarity,
    topic,
    channel: overrides.channel ?? briefing.platform,
    format: overrides.format ?? briefing.imageFormat,
    voice: voice || 'Claro, humano e objetivo',
    brandName: (overrides.brandName ?? briefing.profileHandle ?? '').trim(),
    evidencePolicy,
    sensitivity,
    timeliness,
    language: overrides.language ?? 'pt-BR',
    constraints: (overrides.constraints ?? '').trim(),
    preferredSlideCount: Math.max(2, Math.min(12, Math.round(overrides.preferredSlideCount ?? briefing.slideCount ?? 6))),
    declaredAssumptions,
    materialQuestions,
    updatedAtIso: new Date().toISOString(),
  };
}

export function createEmptyBrandMemoryStore(): BrandMemoryStoreState {
  return {
    schemaVersion: 1,
    entries: [],
    documents: [],
    updatedAtIso: new Date().toISOString(),
  };
}

export function upsertBrandMemoryEntry(
  store: BrandMemoryStoreState,
  input: {
    id?: string;
    workspaceId?: string;
    category: BrandMemoryCategory;
    title: string;
    content: string;
    origin?: BrandMemoryOrigin;
    provenanceKind?: KnowledgeProvenanceKind;
    sourceDate?: string;
    sourceContext?: string;
    active?: boolean;
  }
): BrandMemoryStoreState {
  const now = new Date().toISOString();
  const cleanTitle = input.title.trim().slice(0, 120);
  const cleanContent = input.content.trim().slice(0, 1200);
  if (!cleanTitle || !cleanContent) return store;

  const workspaceId = (input.workspaceId || DEFAULT_WORKSPACE_ID).trim();
  const origin: BrandMemoryOrigin = input.origin ?? 'manual';
  const provenanceKind: KnowledgeProvenanceKind =
    input.provenanceKind ?? (origin === 'inferencia_gerada' ? 'inferencia_gerada' : 'fornecido_pelo_usuario');

  const existingIdx = input.id ? store.entries.findIndex((e) => e.id === input.id) : -1;
  const nextEntries = [...store.entries];

  if (existingIdx >= 0) {
    const prev = nextEntries[existingIdx];
    nextEntries[existingIdx] = {
      ...prev,
      workspaceId: input.workspaceId ?? prev.workspaceId ?? DEFAULT_WORKSPACE_ID,
      category: input.category,
      title: cleanTitle,
      content: cleanContent,
      origin: input.origin ?? prev.origin,
      provenanceKind: input.provenanceKind ?? prev.provenanceKind ?? provenanceKind,
      sourceDate: input.sourceDate ?? prev.sourceDate,
      sourceContext: input.sourceContext ?? prev.sourceContext,
      active: input.active ?? prev.active,
      version: prev.version + 1,
      updatedAtIso: now,
      editable: true,
    };
  } else {
    const id = input.id?.trim() || `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    nextEntries.unshift({
      id,
      workspaceId,
      category: input.category,
      title: cleanTitle,
      content: cleanContent,
      origin,
      provenanceKind,
      sourceDate: input.sourceDate ?? now.slice(0, 10),
      sourceContext: (input.sourceContext || '').trim().slice(0, 200),
      version: 1,
      createdAtIso: now,
      updatedAtIso: now,
      active: input.active ?? true,
      editable: true,
    });
  }

  return {
    schemaVersion: 1,
    entries: nextEntries.slice(0, 80),
    documents: store.documents ?? [],
    updatedAtIso: now,
  };
}

export function upsertKnowledgeDocument(
  store: BrandMemoryStoreState,
  input: {
    id?: string;
    workspaceId?: string;
    title: string;
    excerpt: string;
    origin: string;
    sourceDate?: string;
    context?: string;
    provenanceKind?: KnowledgeProvenanceKind;
  }
): BrandMemoryStoreState {
  const cleanTitle = input.title.trim().slice(0, 140);
  const cleanExcerpt = input.excerpt.trim().slice(0, 2000);
  if (!cleanTitle || !cleanExcerpt) return store;
  const now = new Date().toISOString();
  const doc: KnowledgeDocumentRecord = {
    id: input.id?.trim() || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId: (input.workspaceId || DEFAULT_WORKSPACE_ID).trim(),
    title: cleanTitle,
    excerpt: cleanExcerpt,
    origin: input.origin.trim().slice(0, 140) || 'manual',
    sourceDate: input.sourceDate || now.slice(0, 10),
    context: (input.context || '').trim().slice(0, 240),
    provenanceKind: input.provenanceKind ?? 'fornecido_pelo_usuario',
    createdAtIso: now,
    editable: true,
  };
  const existing = (store.documents || []).filter((d) => d.id !== doc.id);
  return {
    ...store,
    documents: [doc, ...existing].slice(0, 60),
    updatedAtIso: now,
  };
}

export function removeKnowledgeDocument(
  store: BrandMemoryStoreState,
  docId: string
): BrandMemoryStoreState {
  return {
    ...store,
    documents: (store.documents || []).filter((d) => d.id !== docId),
    updatedAtIso: new Date().toISOString(),
  };
}

export function getBrandMemoryForWorkspace(
  store: BrandMemoryStoreState,
  workspaceId = DEFAULT_WORKSPACE_ID
): { entries: BrandMemoryEntry[]; documents: KnowledgeDocumentRecord[] } {
  const target = workspaceId.trim() || DEFAULT_WORKSPACE_ID;
  return {
    entries: store.entries.filter((e) => (e.workspaceId || DEFAULT_WORKSPACE_ID) === target),
    documents: (store.documents || []).filter((d) => (d.workspaceId || DEFAULT_WORKSPACE_ID) === target),
  };
}

export function removeBrandMemoryEntry(
  store: BrandMemoryStoreState,
  entryId: string
): BrandMemoryStoreState {
  return {
    schemaVersion: 1,
    entries: store.entries.filter((e) => e.id !== entryId),
    documents: store.documents ?? [],
    updatedAtIso: new Date().toISOString(),
  };
}

export function toggleBrandMemoryEntryActive(
  store: BrandMemoryStoreState,
  entryId: string
): BrandMemoryStoreState {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    entries: store.entries.map((e) =>
      e.id === entryId ? { ...e, active: !e.active, version: e.version + 1, updatedAtIso: now } : e
    ),
    documents: store.documents ?? [],
    updatedAtIso: now,
  };
}

/**
 * Formats active brand memory for a single workspace as advisory editorial context,
 * strictly separating user-provided statements from generated inferences and preventing
 * cross-workspace data leakage.
 */
export function buildAdvisoryBrandMemoryContext(
  store: BrandMemoryStoreState,
  workspaceId = DEFAULT_WORKSPACE_ID
): string {
  const scoped = getBrandMemoryForWorkspace(store, workspaceId);
  const active = scoped.entries.filter((e) => e.active);
  const lines: string[] = [];

  for (const e of active.slice(0, 12)) {
    const prov = e.provenanceKind === 'inferencia_gerada' ? 'INFERÊNCIA GERADA' : 'FORNECIDO PELO USUÁRIO';
    lines.push(
      `[${BRAND_MEMORY_CATEGORY_LABELS[e.category]} · v${e.version} · ${prov} · origem: ${e.origin}] ${e.title}: ${e.content}`
    );
  }
  for (const doc of scoped.documents.slice(0, 6)) {
    const prov = doc.provenanceKind === 'inferencia_gerada' ? 'INFERÊNCIA GERADA' : 'FONTE DO USUÁRIO';
    lines.push(`[Documento · ${prov} · ${doc.origin} · ${doc.sourceDate}] ${doc.title}: ${doc.excerpt}`);
  }
  return lines.join('\n');
}

export function loadBrandMemoryStore(): BrandMemoryStoreState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyBrandMemoryStore();
    }
    const raw = window.localStorage.getItem(BRAND_MEMORY_STORAGE_KEY);
    if (!raw) return createEmptyBrandMemoryStore();
    const parsed = JSON.parse(raw) as Partial<BrandMemoryStoreState>;
    if (!parsed || !Array.isArray(parsed.entries)) return createEmptyBrandMemoryStore();
    const safeEntries: BrandMemoryEntry[] = parsed.entries
      .filter((e): e is BrandMemoryEntry => Boolean(e && typeof e.id === 'string' && typeof e.title === 'string' && typeof e.content === 'string'))
      .map((e) => ({
        ...e,
        workspaceId: typeof e.workspaceId === 'string' && e.workspaceId.trim() ? e.workspaceId : DEFAULT_WORKSPACE_ID,
        provenanceKind:
          e.provenanceKind === 'inferencia_gerada' ? 'inferencia_gerada' : 'fornecido_pelo_usuario',
        version: typeof e.version === 'number' && e.version >= 1 ? Math.floor(e.version) : 1,
        active: typeof e.active === 'boolean' ? e.active : true,
        editable: true,
      }));
    return {
      schemaVersion: 1,
      entries: safeEntries,
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return createEmptyBrandMemoryStore();
  }
}

export function saveBrandMemoryStore(store: BrandMemoryStoreState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(BRAND_MEMORY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Non-fatal in private browsing or quota-full environments
  }
}
