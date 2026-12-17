import type { CarouselBriefing, ImageFormatId, PlatformId } from './carouselLogic.ts';

export type AudienceFamiliarity =
  | 'leigo_curioso'
  | 'iniciante'
  | 'praticante_em_evolucao'
  | 'intermediario'
  | 'avancado'
  | 'especialista_autoridade'
  | 'decisor_executivo';

export type ContentSensitivity =
  | 'padrao'
  | 'comercial_persuasivo'
  | 'opinativo_debate'
  | 'institucional_reputacional'
  | 'sensivel'
  | 'regulado'
  | 'alto_risco_publico';

export type ContentTimeliness =
  | 'atemporal'
  | 'historico_referencia'
  | 'sazonal_calendario'
  | 'tendencia_emergente'
  | 'recente'
  | 'tempo_real'
  | 'prospectivo_estrategico';

export type EvidencePolicy = 'obrigatoria_para_dados' | 'alta_exigencia_fontes' | 'opinativo_declarado';

export type CognitiveReasoningFocus =
  | 'auto'
  | 'filosofico_profundo'
  | 'persuasao_etica'
  | 'linguistico_editorial'
  | 'estrategia_marketing'
  | 'cientifico_analitico'
  | 'narrativo_humano';

export interface PlanningDimensionOption<T extends string> {
  id: T;
  label: string;
  shortLabel: string;
  description: string;
  directive: string;
}

export const AUDIENCE_FAMILIARITY_OPTIONS: PlanningDimensionOption<AudienceFamiliarity>[] = [
  {
    id: 'leigo_curioso',
    label: 'Leigo / Primeiro Contato (analogias simples)',
    shortLabel: 'Leigo',
    description: 'Público que nunca estudou o assunto e precisa de clareza imediata sem jargões.',
    directive: 'Use analogias cotidianas concretas, vocabulário universal e zero siglas sem explicação.',
  },
  {
    id: 'iniciante',
    label: 'Iniciante (explicar conceitos)',
    shortLabel: 'Iniciante',
    description: 'Já conhece o tema superficialmente, mas precisa de fundamentos sólidos e ordem lógica.',
    directive: 'Construa do conceito-base ao passo prático, definindo cada termo-chave em 1 frase limpa.',
  },
  {
    id: 'praticante_em_evolucao',
    label: 'Praticante em Evolução (destravar rotina)',
    shortLabel: 'Praticante',
    description: 'Já aplica o básico no dia a dia e busca corrigir erros silenciosos para ganhar consistência.',
    directive: 'Mostre contrastes práticos entre execução amadora e estruturada, atacando gargalos reais.',
  },
  {
    id: 'intermediario',
    label: 'Intermediário (equilibrado)',
    shortLabel: 'Intermediário',
    description: 'Domina fundamentos e procura método estruturado, eficiência e critérios claros de decisão.',
    directive: 'Equilibre profundidade conceitual com aplicabilidade imediata, evitando obviedades básicas.',
  },
  {
    id: 'avancado',
    label: 'Avançado (técnico / direto)',
    shortLabel: 'Avançado',
    description: 'Alto repertório técnico; rejeita introduções longas e exige nuance, trade-offs e precisão.',
    directive: 'Vá direto ao mecanismo, nuances de implementação, limites de modelo e critérios de alta performance.',
  },
  {
    id: 'especialista_autoridade',
    label: 'Especialista / Pesquisador (rigor profundo)',
    shortLabel: 'Especialista',
    description: 'Domínio profundo ou acadêmico; valoriza epistemologia, rigor terminológico e fontes primárias.',
    directive: 'Empregue precisão conceitual, distinções filosóficas/metodológicas finas e exigência de evidência.',
  },
  {
    id: 'decisor_executivo',
    label: 'Decisor Executivo / C-Level (impacto & ROI)',
    shortLabel: 'Executivo',
    description: 'Focado em alavancagem estratégica, risco, governança, margem e decisão em poucos segundos.',
    directive: 'Sintetize implicações de negócio, risco vs. retorno, vantagem competitiva e clareza executiva.',
  },
];

export const CONTENT_SENSITIVITY_OPTIONS: PlanningDimensionOption<ContentSensitivity>[] = [
  {
    id: 'padrao',
    label: 'Padrão Editorial (aberto & didático)',
    shortLabel: 'Padrão',
    description: 'Pauta educativa, criativa ou inspiracional sem restrições éticas ou regulatórias especiais.',
    directive: 'Liberdade criativa alta mantendo clareza, honestidade intelectual e fluidez estilística.',
  },
  {
    id: 'comercial_persuasivo',
    label: 'Comercial / Persuasão Ética (oferta & prova)',
    shortLabel: 'Comercial',
    description: 'Foco em conversão e posicionamento de oferta usando valor demonstrável sem apelos enganosos.',
    directive: 'Aplique persuasão ética (mecanismo + prova verificável + objeção real) proibindo promessas milagrosas.',
  },
  {
    id: 'opinativo_debate',
    label: 'Opinativo / Debate Filosófico (tese autoral)',
    shortLabel: 'Opinativo',
    description: 'Posicionamento crítico, manifesto ou ensaio que provoca reflexão com elegância argumentativa.',
    directive: 'Apresente tese forte, reconheça o contraponto mais inteligente (homem de aço) e sustente com lógica.',
  },
  {
    id: 'institucional_reputacional',
    label: 'Institucional / Reputação & Crise (diplomático)',
    shortLabel: 'Institucional',
    description: 'Comunicação oficial, posicionamento corporativo ou tema sensível para a imagem da marca.',
    directive: 'Adote precisão diplomática, transparência factual, linguagem sóbria e zero ambiguidade.',
  },
  {
    id: 'sensivel',
    label: 'Sensível / Acolhimento Humano (sem CTA forçado)',
    shortLabel: 'Sensível',
    description: 'Saúde emocional, fé, família, luto ou vulnerabilidade; exige empatia genuína e cuidado ético.',
    directive: 'Priorize acolhimento humano, nuance e respeito absoluto; proíba urgência artificial ou CTA comercial forçado.',
  },
  {
    id: 'regulado',
    label: 'Regulado (CFM / OAB / CVM / LGPD — fontes & aviso)',
    shortLabel: 'Regulado',
    description: 'Setores sob legislação ou conselho profissional que exigem delimitação legal e rigor factual.',
    directive: 'Exija fontes verificáveis, linguagem informativa responsável, aviso orientativo e zero promessa de resultado.',
  },
  {
    id: 'alto_risco_publico',
    label: 'Utilidade Pública / Alto Impacto Social (rigor máximo)',
    shortLabel: 'Utilidade Pública',
    description: 'Alertas de segurança, saúde pública ou orientação cívica onde erro causa dano real.',
    directive: 'Neutralidade absoluta, verificação primária obrigatória, instruções inequívocas e indicação de canais oficiais.',
  },
];

export const CONTENT_TIMELINESS_OPTIONS: PlanningDimensionOption<ContentTimeliness>[] = [
  {
    id: 'atemporal',
    label: 'Atemporal / Evergreen (válido por anos)',
    shortLabel: 'Atemporal',
    description: 'Princípios permanentes, filosofia prática e fundamentos duradouros independentes de data.',
    directive: 'Foque em verdades estruturais, princípios universais e exemplos perenes sem datar artificialmente.',
  },
  {
    id: 'historico_referencia',
    label: 'Histórico / Raiz & Precedentes (contexto)',
    shortLabel: 'Histórico',
    description: 'Análise de origens, evolução de ideias, biografias ou precedentes documentados.',
    directive: 'Respeite cronologia verificável, contexto de época e conexão clara entre passado e lição atual.',
  },
  {
    id: 'sazonal_calendario',
    label: 'Sazonal / Calendário & Campanha (ciclo anual)',
    shortLabel: 'Sazonal',
    description: 'Ações ligadas a datas comemorativas, trimestres comerciais ou ciclos específicos do ano.',
    directive: 'Conecte o gancho ao momento do calendário com relevância prática imediata e janela clara.',
  },
  {
    id: 'tendencia_emergente',
    label: 'Tendência Emergente (próximos meses)',
    shortLabel: 'Tendência',
    description: 'Movimentos em ascensão em tecnologia, cultura ou mercado que pedem leitura antecipada.',
    directive: 'Separe sinais concretos já observáveis de projeções, destacando como se preparar com inteligência.',
  },
  {
    id: 'recente',
    label: 'Recente / Atualização de Cenário (exige data/fonte)',
    shortLabel: 'Recente',
    description: 'Mudanças recentes de mercado, algoritmo, norma ou lançamento que exigem referência temporal.',
    directive: 'Explicite marco temporal e fonte verificável, distinguindo fato confirmado de interpretação.',
  },
  {
    id: 'tempo_real',
    label: 'Tempo Real / Fato Imediato (verificação prévia)',
    shortLabel: 'Tempo Real',
    description: 'Acontecimento em andamento ou anúncio imediato que demanda cautela informativa extrema.',
    directive: 'Declare data/contexto de atualização, evite especulação não confirmada e indique o que monitorar.',
  },
  {
    id: 'prospectivo_estrategico',
    label: 'Prospectivo / Visão de Longo Prazo (1–5 anos)',
    shortLabel: 'Prospectivo',
    description: 'Planejamento estratégico, cenários futuros e posicionamento competitivo de horizonte amplo.',
    directive: 'Construa raciocínio por cenários, vetores estruturais de mudança e decisões resilientes ao tempo.',
  },
];

export const COGNITIVE_REASONING_FOCUS_OPTIONS: Array<{
  id: CognitiveReasoningFocus;
  label: string;
  description: string;
}> = [
  {
    id: 'auto',
    label: 'Automático Adaptativo (Orquestração Integral)',
    description: 'Equilibra automaticamente filosofia, linguística, persuasão ética, marketing e narrativa conforme o tema.',
  },
  {
    id: 'filosofico_profundo',
    label: 'Filosófico & Primeiros Princípios',
    description: 'Profundidade conceitual, pensamento crítico, dialética elegante e teses memoráveis.',
  },
  {
    id: 'persuasao_etica',
    label: 'Retórica & Persuasão Ética (Ethos · Pathos · Logos)',
    description: 'Alta capacidade de convencimento, quebra de objeções e clareza de decisão sem manipulação.',
  },
  {
    id: 'linguistico_editorial',
    label: 'Domínio Linguístico & Alta Estilística PT-BR',
    description: 'Prosa cirúrgica, cadência rítmica, metáforas originais e excelência vernácula.',
  },
  {
    id: 'estrategia_marketing',
    label: 'Estratégia de Marketing & Posicionamento',
    description: 'Diferenciação competitiva, níveis de consciência, psicologia de mercado e conversão.',
  },
  {
    id: 'cientifico_analitico',
    label: 'Analítico, Sistêmico & Baseado em Evidências',
    description: 'Precisão metodológica, relações de causa e efeito, dados contextualizados e rigor lógico.',
  },
  {
    id: 'narrativo_humano',
    label: 'Narrativa Humana & Ressonância Emocional',
    description: 'Storytelling empático, identificação imediata, arco dramático e memória afetiva.',
  },
];

export interface CognitiveReasoningLayer {
  id:
    | 'filosofica'
    | 'linguistica'
    | 'retorica_persuasao'
    | 'marketing_estrategia'
    | 'psicologia_narrativa'
    | 'temporal_governanca';
  title: string;
  directive: string;
}

export interface CognitiveReasoningMatrix {
  focus: CognitiveReasoningFocus;
  focusLabel: string;
  autoSyncSummary: string;
  layers: CognitiveReasoningLayer[];
  serverPromptDirective: string;
}

export interface EditorialPlanningOverrides {
  autoSyncMode: boolean;
  familiarityOverride: AudienceFamiliarity | 'auto';
  sensitivityOverride: ContentSensitivity | 'auto';
  timelinessOverride: ContentTimeliness | 'auto';
  cognitiveFocus: CognitiveReasoningFocus;
  constraints: string;
}

export const DEFAULT_EDITORIAL_PLANNING_OVERRIDES: EditorialPlanningOverrides = {
  autoSyncMode: true,
  familiarityOverride: 'auto',
  sensitivityOverride: 'auto',
  timelinessOverride: 'auto',
  cognitiveFocus: 'auto',
  constraints: '',
};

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
  cognitiveFocus: CognitiveReasoningFocus;
  inferredDimensions: {
    familiarity: AudienceFamiliarity;
    sensitivity: ContentSensitivity;
    timeliness: ContentTimeliness;
  };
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

// --- Intelligent Auto-Inference Regexes across all 7 options per axis ---
const REGULATED_TOPIC_REGEX =
  /\b(medicamento|tratamento\s+m[eé]dico|receita\s+m[eé]dica|tribut[aá]rio|cvm|anvisa|cfm|oab|lgpd|lei\s+n[º°]|conselho\s+regional)\b/i;
const PUBLIC_RISK_TOPIC_REGEX =
  /\b(utilidade\s+p[uú]blica|emerg[eê]ncia\s+p[uú]blica|alerta\s+de\s+seguran[cç]a|vacina[cç][aã]o|epidemia|defesa\s+civil|sa[uú]de\s+p[uú]blica|golpe\s+banc[aá]rio)\b/i;
const SENSITIVE_TOPIC_REGEX =
  /\b(sa[uú]de|depress[aã]o|ansiedade|esgotamento|burnout|luto|trauma|religi[aã]o|b[ií]blia|devocional|f[eé]|pol[ií]tica|finan[cç]as\s+pessoais|investimento|jur[ií]dico|m[eé]dico|diagn[oó]stico|crian[cç]as?)\b/i;
const INSTITUTIONAL_TOPIC_REGEX =
  /\b(nota\s+oficial|crise\s+de\s+imagem|reputa[cç][aã]o|comunicado\s+institucional|governan[cç]a\s+corporativa|esg|transpar[eê]ncia\s+institucional)\b/i;
const OPINION_DEBATE_REGEX =
  /\b(manifesto|opini[aã]o|pol[eê]mica|filosofia|cr[ií]tica|debate|por\s+que\s+discordo|verdade\s+inc[oô]moda|mito\s+vs)\b/i;
const COMMERCIAL_TOPIC_REGEX =
  /\b(black\s+friday|promo[cç][aã]o|desconto|compre\s+agora|turma\s+aberta|matr[ií]cula|oferta\s+especial|lan[cç]amento\s+comercial)\b/i;

const REALTIME_TOPIC_REGEX =
  /\b(urgente|plant[aã]o|acabou\s+de\s+sair|agora\s+h[aá]\s+pouco|ao\s+vivo|breaking|em\s+tempo\s+real)\b/i;
const TIMELY_TOPIC_REGEX =
  /\b(hoje|agora|esta\s+semana|not[ií]cia|lan[cç]amento|atualiza[cç][aã]o|202[5-9]|mercado\s+atual|novo\s+algoritmo|mudan[cç]a\s+recente)\b/i;
const EMERGING_TREND_REGEX =
  /\b(tend[eê]ncia|emergente|pr[oó]ximos\s+meses|nova\s+onda|o\s+que\s+vem\s+a[ií]|futuro\s+pr[oó]ximo)\b/i;
const SEASONAL_TOPIC_REGEX =
  /\b(black\s+friday|natal|p[aá]scoa|dia\s+das\s+m[aã]es|dia\s+dos\s+pais|volta\s+[aà]s\s+aulas|ver[aã]o|inverno|virada\s+de\s+ano|sazonal)\b/i;
const PROSPECTIVE_TOPIC_REGEX =
  /\b(pr[oó]ximos\s+\d+\s+anos|203[0-9]|vis[aã]o\s+de\s+longo\s+prazo|pr[oó]xima\s+d[eé]cada|cen[aá]rio\s+futuro|planejamento\s+de\s+longo\s+prazo)\b/i;
const HISTORICAL_TOPIC_REGEX =
  /\b(hist[oó]ria\s+d[aeo]|s[eé]culo|antiguidade|origem\s+hist[oó]rica|precedente|biografia|legado\s+hist[oó]rico)\b/i;

const EXECUTIVE_AUDIENCE_REGEX =
  /\b(ceo|cfo|cto|c-level|diretor(?:es|ia)?|s[oó]cio(?:s)?|executivo(?:s)?|conselho|board|roi|margem|faturamento|b2b|decisor(?:es)?)\b/i;
const SPECIALIST_AUDIENCE_REGEX =
  /\b(pesquisador(?:es)?|acad[eê]mic[oa]|doutor(?:es)?|teologia\s+avan[cç]ada|arquitetura\s+de\s+sistemas|especialista\s+s[eê]nior|cientista|artigo\s+cient[ií]fico)\b/i;
const ADVANCED_AUDIENCE_REGEX =
  /\b(avan[cç]ad[oa]|s[eê]nior|alta\s+performance|otimiza[cç][aã]o\s+t[eé]cnica|escala\s+avan[cç]ada|engenheir[oa]s?|especialistas?)\b/i;
const PRACTITIONER_AUDIENCE_REGEX =
  /\b(praticante|estagnad[oa]|destravar|j[aá]\s+aplica|j[aá]\s+treina|rotina\s+pr[aá]tica|melhorar\s+resultados)\b/i;
const BEGINNER_AUDIENCE_REGEX =
  /\b(iniciante(?:s)?|do\s+zero|primeiros\s+passos|b[aá]sico|como\s+come[cç]ar|guia\s+inicial|novos?\s+convertid[oa]s?)\b/i;
const LAYMAN_AUDIENCE_REGEX =
  /\b(leigo(?:s)?|nunca\s+ouviu\s+falar|o\s+que\s+[eé]\b|descomplicad[oa]\s+para\s+todos|primeiro\s+contato)\b/i;

export function getFamiliarityOption(id: AudienceFamiliarity): PlanningDimensionOption<AudienceFamiliarity> {
  return AUDIENCE_FAMILIARITY_OPTIONS.find((o) => o.id === id) || AUDIENCE_FAMILIARITY_OPTIONS[3];
}

export function getSensitivityOption(id: ContentSensitivity): PlanningDimensionOption<ContentSensitivity> {
  return CONTENT_SENSITIVITY_OPTIONS.find((o) => o.id === id) || CONTENT_SENSITIVITY_OPTIONS[0];
}

export function getTimelinessOption(id: ContentTimeliness): PlanningDimensionOption<ContentTimeliness> {
  return CONTENT_TIMELINESS_OPTIONS.find((o) => o.id === id) || CONTENT_TIMELINESS_OPTIONS[0];
}

export function inferAudienceFamiliarity(text: string): AudienceFamiliarity {
  if (EXECUTIVE_AUDIENCE_REGEX.test(text)) return 'decisor_executivo';
  if (SPECIALIST_AUDIENCE_REGEX.test(text)) return 'especialista_autoridade';
  if (ADVANCED_AUDIENCE_REGEX.test(text)) return 'avancado';
  if (LAYMAN_AUDIENCE_REGEX.test(text)) return 'leigo_curioso';
  if (BEGINNER_AUDIENCE_REGEX.test(text)) return 'iniciante';
  if (PRACTITIONER_AUDIENCE_REGEX.test(text)) return 'praticante_em_evolucao';
  return 'intermediario';
}

export function inferContentSensitivity(text: string): ContentSensitivity {
  if (REGULATED_TOPIC_REGEX.test(text)) return 'regulado';
  if (PUBLIC_RISK_TOPIC_REGEX.test(text)) return 'alto_risco_publico';
  if (SENSITIVE_TOPIC_REGEX.test(text)) return 'sensivel';
  if (INSTITUTIONAL_TOPIC_REGEX.test(text)) return 'institucional_reputacional';
  if (OPINION_DEBATE_REGEX.test(text)) return 'opinativo_debate';
  if (COMMERCIAL_TOPIC_REGEX.test(text)) return 'comercial_persuasivo';
  return 'padrao';
}

export function inferContentTimeliness(text: string): ContentTimeliness {
  if (REALTIME_TOPIC_REGEX.test(text)) return 'tempo_real';
  if (TIMELY_TOPIC_REGEX.test(text)) return 'recente';
  if (PROSPECTIVE_TOPIC_REGEX.test(text)) return 'prospectivo_estrategico';
  if (SEASONAL_TOPIC_REGEX.test(text)) return 'sazonal_calendario';
  if (EMERGING_TREND_REGEX.test(text)) return 'tendencia_emergente';
  if (HISTORICAL_TOPIC_REGEX.test(text)) return 'historico_referencia';
  return 'atemporal';
}

export function isHighSensitivity(sensitivity: ContentSensitivity): boolean {
  return (
    sensitivity === 'sensivel' ||
    sensitivity === 'regulado' ||
    sensitivity === 'alto_risco_publico' ||
    sensitivity === 'institucional_reputacional'
  );
}

export function isTimeSensitiveTimeliness(timeliness: ContentTimeliness): boolean {
  return (
    timeliness === 'recente' ||
    timeliness === 'tempo_real' ||
    timeliness === 'tendencia_emergente'
  );
}

/**
 * Synthesizes a 6-Layer Multi-Cognitive Reasoning Matrix aligned to the exact
 * Familiarity x Sensitivity x Timeliness x CognitiveFocus profile, plus a concise
 * directive string that powers Gemini 4 Hydrogen in Briefing Architect & Carousel Generation.
 */
export function buildCognitiveReasoningMatrix(
  profile: EditorialContextProfile,
  brandMemoryContext = ''
): CognitiveReasoningMatrix {
  const fam = getFamiliarityOption(profile.familiarity);
  const sens = getSensitivityOption(profile.sensitivity);
  const time = getTimelinessOption(profile.timeliness);
  const focusSpec =
    COGNITIVE_REASONING_FOCUS_OPTIONS.find((f) => f.id === profile.cognitiveFocus) ||
    COGNITIVE_REASONING_FOCUS_OPTIONS[0];

  const philosophicalDirective =
    profile.cognitiveFocus === 'filosofico_profundo' || profile.sensitivity === 'opinativo_debate'
      ? 'Opere por Primeiros Princípios e dialética (tese → antítese mais forte → síntese original), evitando lugares-comuns rasos.'
      : profile.familiarity === 'decisor_executivo'
      ? 'Destile a essência estratégica do problema separando causa-raiz estrutural de sintoma superficial.'
      : 'Estruture uma tese central clara, coerente e eticamente responsável que ilumine o porquê antes do como.';

  const linguisticDirective = `${fam.directive} Empregue Português do Brasil irrepreensível, verbos ativos, cadência rítmica entre frases curtas e médias e precisão semântica sem palavras vazias.`;

  const rhetoricDirective =
    profile.sensitivity === 'sensivel' || profile.sensitivity === 'alto_risco_publico'
      ? `Retórica de cuidado e clareza: ${sens.directive} Equilíbrio Pathos acolhedor + Logos transparente + Ethos sereno.`
      : profile.sensitivity === 'regulado' || profile.sensitivity === 'institucional_reputacional'
      ? `Retórica de autoridade verificável: ${sens.directive} Priorize Ethos institucional + Logos documentado.`
      : `Retórica persuasiva ética (Ethos + Logos + Pathos calibrados): ${sens.directive} Quebre objeções reais com lógica e prova tangível.`;

  const marketingDirective =
    profile.sensitivity === 'sensivel' || profile.sensitivity === 'alto_risco_publico'
      ? 'Posicionamento de utilidade genuína e confiança de longo prazo; zero gatilho de escassez artificial.'
      : `Alinhe proposta de valor, diferenciação competitiva e estágio de consciência do leitor ("${profile.audience.slice(0, 90)}") diretamente ao objetivo ("${profile.goal.slice(0, 90)}").`;

  const narrativeDirective =
    profile.familiarity === 'leigo_curioso' || profile.familiarity === 'iniciante'
      ? 'Carga cognitiva leve: 1 ideia cristalina por slide, ganchos curiosos com progressão didática segura e fechamento memorável.'
      : 'Arquitetura de retenção cognitiva: abertura com tensão intelectual real, desenvolvimento com loops abertos naturais e síntese acionável.';

  const temporalGovernanceDirective = `${time.directive}${
    profile.constraints ? ` Restrições obrigatórias do autor: ${profile.constraints}.` : ''
  }`;

  const layers: CognitiveReasoningLayer[] = [
    {
      id: 'filosofica',
      title: '1. Filosofia & Primeiros Princípios',
      directive: philosophicalDirective,
    },
    {
      id: 'linguistica',
      title: '2. Domínio Linguístico & Estilística PT-BR',
      directive: linguisticDirective,
    },
    {
      id: 'retorica_persuasao',
      title: '3. Retórica & Persuasão Ética',
      directive: rhetoricDirective,
    },
    {
      id: 'marketing_estrategia',
      title: '4. Marketing & Posicionamento Estratégico',
      directive: marketingDirective,
    },
    {
      id: 'psicologia_narrativa',
      title: '5. Psicologia Cognitiva & Ritmo Narrativo',
      directive: narrativeDirective,
    },
    {
      id: 'temporal_governanca',
      title: '6. Rigor Temporal, Fontes & Governança',
      directive: temporalGovernanceDirective,
    },
  ];

  const autoSyncSummary = `${fam.shortLabel} · ${sens.shortLabel} · ${time.shortLabel}`;

  const serverPromptDirective = [
    `<MATRIZ_COGNITIVA_MULTICAMADAS>`,
    `- Perfil Ativo: Familiaridade="${fam.label}" | Sensibilidade="${sens.label}" | Atualidade="${time.label}" | Foco="${focusSpec.label}"`,
    `- Política de Evidências: ${profile.evidencePolicy}`,
    ...layers.map((l) => `- ${l.title}: ${l.directive}`),
    ...(brandMemoryContext.trim()
      ? [`- Memória Editorial da Marca (advisory):\n${brandMemoryContext.trim().slice(0, 1200)}`]
      : []),
    `</MATRIZ_COGNITIVA_MULTICAMADAS>`,
  ].join('\n');

  return {
    focus: profile.cognitiveFocus,
    focusLabel: focusSpec.label,
    autoSyncSummary,
    layers,
    serverPromptDirective,
  };
}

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

  const inferredFamiliarity = inferAudienceFamiliarity(combined);
  const inferredSensitivity = inferContentSensitivity(combined);
  const inferredTimeliness = inferContentTimeliness(combined);

  const familiarity: AudienceFamiliarity = overrides.familiarity ?? inferredFamiliarity;
  const sensitivity: ContentSensitivity = overrides.sensitivity ?? inferredSensitivity;
  const timeliness: ContentTimeliness = overrides.timeliness ?? inferredTimeliness;
  const cognitiveFocus: CognitiveReasoningFocus = overrides.cognitiveFocus ?? 'auto';

  const evidencePolicy: EvidencePolicy =
    overrides.evidencePolicy ??
    (sensitivity === 'regulado' ||
    sensitivity === 'alto_risco_publico' ||
    isTimeSensitiveTimeliness(timeliness)
      ? 'alta_exigencia_fontes'
      : sensitivity === 'opinativo_debate'
      ? 'opinativo_declarado'
      : 'obrigatoria_para_dados');

  const famSpec = getFamiliarityOption(familiarity);
  const sensSpec = getSensitivityOption(sensitivity);
  const timeSpec = getTimelinessOption(timeliness);

  const declaredAssumptions: string[] = [];
  if (!overrides.familiarity) {
    declaredAssumptions.push(
      `Familiaridade detectada automaticamente como "${famSpec.shortLabel}" (${famSpec.description}).`
    );
  }
  if (!overrides.language) {
    declaredAssumptions.push('Idioma padrão assumido: Português do Brasil (pt-BR) com rigor estilístico.');
  }
  if (sensitivity !== 'padrao') {
    declaredAssumptions.push(
      `Pauta classificada como "${sensSpec.shortLabel}": ${sensSpec.directive}`
    );
  }
  if (timeliness !== 'atemporal') {
    declaredAssumptions.push(
      `Atualidade classificada como "${timeSpec.shortLabel}": ${timeSpec.directive}`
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
  if (
    (sensitivity === 'regulado' || sensitivity === 'alto_risco_publico') &&
    !(overrides.constraints || '').trim()
  ) {
    materialQuestions.push({
      id: 'q-regulated-disclaimer',
      field: 'constraints',
      question: 'Existe aviso legal ou limite regulatório obrigatório para incluir nesta peça?',
      reason: 'Temas regulados ou de alto impacto exigem delimitação clara de responsabilidade.',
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
    cognitiveFocus,
    inferredDimensions: {
      familiarity: inferredFamiliarity,
      sensitivity: inferredSensitivity,
      timeliness: inferredTimeliness,
    },
    language: overrides.language ?? 'pt-BR',
    constraints: (overrides.constraints ?? '').trim(),
    preferredSlideCount: Math.max(
      2,
      Math.min(12, Math.round(overrides.preferredSlideCount ?? briefing.slideCount ?? 6))
    ),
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
