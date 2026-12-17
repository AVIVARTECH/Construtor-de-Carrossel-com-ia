import {
  getPlatformSpec,
  getImageFormatSpec,
  getVisualStyleSpec,
  type CarouselBriefing,
  type SlideItem,
} from './carouselLogic.ts';

export type SlideSortMode = 'original' | 'score_asc' | 'score_desc';

export type FiveAStageKey =
  | 'assimilacao'
  | 'atracao'
  | 'arguicao'
  | 'acao'
  | 'apologia';

export interface DeadlySinAlert {
  id: string;
  slideNumber: number;
  category:
    | 'cliche'
    | 'tom_robotico'
    | 'promessa_vaga'
    | 'capa_anuncio'
    | 'rotulo_briefing'
    | 'densidade_mobile'
    | 'cta_fraco';
  label: string;
  excerpt: string;
  severity: 'alta' | 'media';
}

export interface DecisionCheckItem {
  id: string;
  label: string;
  description: string;
  answer: 'yes' | 'no';
  yesProbability: number;
  noProbability: number;
  confidence: number;
  passed: boolean;
  threshold: number;
}

export interface DecisionCategoryOptionProb {
  key: string;
  label: string;
  probability: number;
}

export interface DecisionCategoryItem {
  id: string;
  label: string;
  description: string;
  selectedKey: string;
  selectedLabel: string;
  confidence: number;
  probabilities: DecisionCategoryOptionProb[];
}

export interface DecisionRubricLevelProb {
  key: string;
  label: string;
  probability: number;
}

export interface DecisionRubricItem {
  id: string;
  label: string;
  description: string;
  score: number;
  maxScore: number;
  normalizedPercent: number;
  topKey: string;
  topLabel: string;
  confidence: number;
  levels: DecisionRubricLevelProb[];
}

export interface SlideDecisionScore {
  slideId: string;
  slideNumber: number;
  headline: string;
  impactScore: number;
  maxImpactScore: number;
  impactPercent: number;
  impactLabel: string;
  impactConfidence: number;
  roleKey: string;
  roleLabel: string;
  roleConfidence: number;
  fiveAStageKey?: FiveAStageKey;
  fiveAStageLabel?: string;
  criticalDiagnosis?: string;
  deadlySins?: string[];
}

export interface CarouselDecisionReport {
  evaluatedAt: string;
  evaluatorVersion?: string;
  scoreOrigin?: 'model_rubric_estimate';
  overallScorePercent: number;
  checks: DecisionCheckItem[];
  categories: DecisionCategoryItem[];
  rubrics: DecisionRubricItem[];
  slideScores: SlideDecisionScore[];
  voiceSummary: string;
  usedVisualImage: boolean;
  deadlySins?: DeadlySinAlert[];
  goldenRuleBlockedExport?: boolean;
  goldenRuleReason?: string | null;
  usage?: {
    totalInputTokens?: number;
    totalOutputTokens?: number;
  };
}

export interface AuditOptimizationCycleLog {
  cycle: number;
  focusTitle: string;
  scoreBefore: number | null;
  scoreAfter: number | null;
  improvements: string[];
}

export interface SlideUrgencyAssessment {
  isUrgent: boolean;
  severity: 'critico' | 'urgente' | 'estavel';
  scorePercent: number;
  reasons: string[];
  triggeredRubricLabels: string[];
}

export interface AuditRubricDiffItem {
  id: string;
  label: string;
  beforePercent: number | null;
  afterPercent: number | null;
  deltaPercent: number | null;
}

export interface AuditSlideDiffItem {
  slideId: string;
  slideNumber: number;
  beforeKicker?: string;
  afterKicker?: string;
  beforeHeadline: string;
  afterHeadline: string;
  beforeBody: string;
  afterBody: string;
  beforeScorePercent: number | null;
  afterScorePercent: number | null;
  fiveAStageLabel?: string;
  beforeDiagnosis?: string;
  afterDiagnosis?: string;
  beforeDeadlySins?: string[];
  afterDeadlySins?: string[];
  changed: boolean;
}

export interface AuditBeforeAfterComparison {
  mode: 'full_optimization' | 'single_slide' | 'batch_weak_slides';
  executedAt: string;
  beforeOverallPercent: number | null;
  afterOverallPercent: number | null;
  beforeWeakestSlidePercent: number | null;
  afterWeakestSlidePercent: number | null;
  beforeDeadlySinsCount: number;
  afterDeadlySinsCount: number;
  rubricDiffs?: AuditRubricDiffItem[];
  cycles: AuditOptimizationCycleLog[];
  slideDiffs: AuditSlideDiffItem[];
  summaryHeadline: string;
}

export interface WordDiffToken {
  text: string;
  kind: 'same' | 'removed' | 'added';
}

export interface NoulCheckSpec {
  id: string;
  label: string;
  description: string;
  criterion: string;
  threshold: number;
}

export interface ChoiceSpec {
  id: string;
  label: string;
  description: string;
  criteria: Record<string, string>;
  optionLabels: Record<string, string>;
}

export interface RubricSpec {
  id: string;
  label: string;
  description: string;
  criteria: Record<string, string>; // Ordered lowest-first for Decisions API score questions
  levelLabels: Record<string, string>;
}

export const EVALUATOR_CONTRACT_VERSION = '2026.12-m40-v2';
export const GOLDEN_RULE_MIN_OVERALL_PERCENT = 85;
export const GOLDEN_RULE_MIN_SLIDE_PERCENT = 80;

export const EVALUATION_THRESHOLDS = {
  version: EVALUATOR_CONTRACT_VERSION,
  goldenRuleOverallMin: GOLDEN_RULE_MIN_OVERALL_PERCENT,
  goldenRuleSlideMin: GOLDEN_RULE_MIN_SLIDE_PERCENT,
  rubricTargetMin: 80,
  refinementOverallTarget: GOLDEN_RULE_MIN_OVERALL_PERCENT,
  refinementSlideTarget: GOLDEN_RULE_MIN_SLIDE_PERCENT,
} as const;

export const FIVE_A_STAGE_LABELS: Record<FiveAStageKey, string> = {
  assimilacao: 'A1 · Assimilação (Gancho)',
  atracao: 'A2 · Atração (Interesse)',
  arguicao: 'A3 · Arguição (Prova & Método)',
  acao: 'A4 · Ação (Conversão)',
  apologia: 'A5 · Apologia (Salve & Compartilhe)',
};

export const CAROUSEL_NOUL_SPECS: NoulCheckSpec[] = [
  {
    id: 'hook_stops_scroll',
    label: 'Gancho & Regra dos 5s na Capa',
    description: 'Verifica se o Slide 1 interrompe a rolagem no feed sem parecer anúncio.',
    criterion:
      'O Slide 1 (capa) interrompe a rolagem em até 5 segundos com tensão, especificidade e linguagem natural, sem parecer um anúncio genérico?',
    threshold: 0.65,
  },
  {
    id: 'has_clear_cta',
    label: 'CTA Sem Fricção (Ação/Apologia)',
    description: 'Verifica se o encerramento gera ação objetiva, salvamento ou compartilhamento.',
    criterion:
      'O último slide e a legenda apresentam uma chamada para ação (CTA) clara, sem fricção e com motivo tangível para agir, salvar ou compartilhar?',
    threshold: 0.65,
  },
  {
    id: 'scannable_mobile_copy',
    label: 'Escaneabilidade Mobile',
    description: 'Avalia concisão, hierarquia visual e leitura instantânea em telas pequenas.',
    criterion:
      'Os textos de todos os slides são enxutos, hierarquizados e escaneáveis em 3 segundos numa tela de celular sem blocos densos?',
    threshold: 0.6,
  },
  {
    id: 'tone_matches_audience',
    label: 'Voz Horizontal & Empatia Real',
    description: 'Checa centralidade humana sem jargão corporativo robótico.',
    criterion:
      'O carrossel usa voz humana, horizontal e empática conectada às dores reais do público-alvo, evitando tom corporativo engessado ou robótico?',
    threshold: 0.6,
  },
  {
    id: 'ready_to_publish',
    label: 'Pronto para Publicação (Nível 85+)',
    description: 'Aprovação editorial global sob critérios de Marketing 4.0.',
    criterion:
      'Considerando gancho dos 5 segundos, Jornada dos 5 As, Fator UAU!, ausência de clichês e CTA claro, este carrossel já atingiu padrão profissional (85%+) para publicação imediata?',
    threshold: 0.7,
  },
];

export const VISUAL_LEGIBILITY_NOUL_SPEC: NoulCheckSpec = {
  id: 'visual_supports_legibility',
  label: 'Fundo Compatível com Texto',
  description: 'Avalia se a foto local enviada favorece leitura sobreposta.',
  criterion:
    'A imagem de fundo anexada possui composição adequada para receber sobreposição de texto (título e texto de apoio) mantendo boa legibilidade?',
  threshold: 0.55,
};

export const CAROUSEL_CHOICE_SPECS: ChoiceSpec[] = [
  {
    id: 'content_archetype',
    label: 'Arquétipo do Conteúdo',
    description: 'Classifica o formato estratégico dominante do roteiro.',
    criteria: {
      tutorial_pratico: 'O carrossel ensina um passo a passo acionável ou método prático.',
      autoridade_editorial: 'O carrossel constrói posicionamento, análise estratégica ou quebra de mitos.',
      conversao_direta: 'O carrossel foca diretamente em oferta, benefício comercial e geração de leads.',
      storytelling_narrativo: 'O carrossel conduz o leitor por uma história, caso real ou jornada emocional.',
      lista_checklist: 'O carrossel organiza dicas independentes, ferramentas ou itens em formato de lista.',
      other: 'O carrossel não se encaixa claramente em nenhum dos arquétipos anteriores.',
    },
    optionLabels: {
      tutorial_pratico: 'Tutorial Prático',
      autoridade_editorial: 'Autoridade Editorial',
      conversao_direta: 'Conversão Direta',
      storytelling_narrativo: 'Storytelling Narrativo',
      lista_checklist: 'Lista / Checklist',
      other: 'Outro Formato',
    },
  },
  {
    id: 'best_platform_fit',
    label: 'Melhor Canal de Performance',
    description: 'Identifica onde esta estrutura tende a performar melhor.',
    criteria: {
      instagram_feed_stories: 'Ideal para Instagram Feed ou Stories com foco em salvamentos e compartilhamentos.',
      whatsapp_direct: 'Ideal para Status do WhatsApp ou envio direto com conversão rápida.',
      linkedin_authority: 'Ideal para LinkedIn Documento/PDF voltado a decisores e profissionais B2B.',
      pinterest_evergreen: 'Ideal para Pinterest com conteúdo visual atemporal e salvamento de longo prazo.',
      tiktok_youtube_fast: 'Ideal para carrossel rápido de TikTok ou Community/Shorts no YouTube.',
      website_google_editorial: 'Ideal para artigos de site, Web Stories ou Google Discover.',
      other: 'O conteúdo não tem encaixe predominante em apenas um dos canais listados.',
    },
    optionLabels: {
      instagram_feed_stories: 'Instagram Feed / Stories',
      whatsapp_direct: 'WhatsApp / Direto',
      linkedin_authority: 'LinkedIn Autoridade',
      pinterest_evergreen: 'Pinterest Evergreen',
      tiktok_youtube_fast: 'TikTok / YouTube',
      website_google_editorial: 'Site / Google Discover',
      other: 'Multicanal / Outro',
    },
  },
  {
    id: 'recommended_next_action',
    label: 'Próxima Ação Recomendada',
    description: 'Direciona o ajuste prioritário antes de baixar os slides.',
    criteria: {
      pronto_para_exportar:
        'O carrossel já supera 85% de qualidade geral, não possui slides abaixo de 80% nem clichês, estando pronto para exportar e publicar.',
      eliminar_pecados_mortais:
        'A melhoria prioritária é eliminar clichês, tom corporativo robótico ou promessas vagas detectados nos slides.',
      fortalecer_gancho_capa:
        'A melhoria mais importante agora é tornar o gancho dos 5 segundos na capa (Slide 1) impossível de ignorar.',
      enxugar_texto_mobile:
        'A melhoria prioritária é enxugar a densidade textual e melhorar a escaneabilidade para telas pequenas.',
      reforcar_cta_final:
        'A melhoria prioritária é fortalecer a conversão e o convite de Apologia/Ação no slide final.',
      revisar_alinhamento_briefing:
        'Os slides precisam aprofundar Fator UAU!, empatia humana e progressão dos 5 As alinhados ao briefing.',
      other: 'Nenhuma das ações anteriores descreve a principal melhoria necessária.',
    },
    optionLabels: {
      pronto_para_exportar: 'Exportar e Publicar',
      eliminar_pecados_mortais: 'Eliminar Pecados Mortais',
      fortalecer_gancho_capa: 'Fortalecer Gancho da Capa',
      enxugar_texto_mobile: 'Enxugar Texto Mobile',
      reforcar_cta_final: 'Reforçar CTA Final',
      revisar_alinhamento_briefing: 'Elevar Jornada 5 As & Fator UAU!',
      other: 'Polimento Cirúrgico por Slide',
    },
  },
];

/**
 * 6 Rubricas Heurísticas Profissionais — Marketing 4.0 (Philip Kotler)
 * Escala calibrada 0..4 convertida para 0..100%.
 */
export const CAROUSEL_RUBRIC_SPECS: RubricSpec[] = [
  {
    id: 'hook_strength',
    label: '1. Gancho & Regra dos 5 Segundos (Assimilação)',
    description: 'Capacidade do Slide 1 de interromper o scroll imediatamente no feed sem parecer anúncio.',
    criteria: {
      muito_fraco: 'Capa genérica, cara de anúncio frio ou sem motivo claro para parar o scroll.',
      fraco: 'Capa compreensível, porém previsível ("Como fazer...", "Dicas de...") e de baixa retenção.',
      adequado: 'Capa clara e alinhada ao tema, mas pode ganhar mais contraste, especificidade ou curiosidade.',
      forte: 'Capa magnética com dor mensurável ou quebra de padrão que trava o scroll em menos de 5 segundos.',
      excelente: 'Capa editorial irresistível, autêntica e específica — impossível ignorar no feed sem parecer propaganda.',
    },
    levelLabels: {
      muito_fraco: 'Muito Fraco',
      fraco: 'Fraco',
      adequado: 'Adequado',
      forte: 'Forte',
      excelente: 'Excelente',
    },
  },
  {
    id: 'narrative_flow',
    label: '2. Jornada dos 5 As (Progressão Narrativa)',
    description: 'Coerência na condução do leitor da Assimilação (capa) até a Apologia (compartilhamento/salvamento).',
    criteria: {
      muito_fraco: 'Slides soltos, repetitivos ou sem progressão lógica entre abertura, desenvolvimento e fechamento.',
      fraco: 'Há ligação superficial, mas o ritmo cai na Arguição e não constrói desejo até o final.',
      adequado: 'Sequência funcional da capa ao CTA, com transições corretas porém previsíveis.',
      forte: 'Progressão fluida pelos 5 As (Assimilação → Atração → Arguição → Ação → Apologia) que puxa o deslize.',
      excelente: 'Arco narrativo impecável de Marketing 4.0: cada slide amplia tensão, entrega prova e culmina em Apologia natural.',
    },
    levelLabels: {
      muito_fraco: 'Desconexa',
      fraco: 'Fraca',
      adequado: 'Adequada',
      forte: 'Forte',
      excelente: 'Exemplar',
    },
  },
  {
    id: 'human_centricity',
    label: '3. Centralidade Humana & Voz Horizontal',
    description: 'Eliminação de tom corporativo robótico, avaliando empatia e conexão com dores reais.',
    criteria: {
      muito_fraco: 'Linguagem corporativa robótica, distante, cheia de jargões vazios ou postura vertical de palestra.',
      fraco: 'Texto correto gramaticalmente, porém impessoal e desconectado da rotina real do público.',
      adequado: 'Comunicação educada e compreensível, mas ainda falta vulnerabilidade, conversa horizontal ou empatia concreta.',
      forte: 'Voz humana, próxima e horizontal que nomeia dores reais do leitor com respeito e clareza.',
      excelente: 'Conexão humana genuína de igual para igual: o leitor sente que o carrossel foi escrito exatamente para sua realidade.',
    },
    levelLabels: {
      muito_fraco: 'Robótica',
      fraco: 'Distante',
      adequado: 'Adequada',
      forte: 'Humana',
      excelente: 'Magnética',
    },
  },
  {
    id: 'wow_factor',
    label: '4. Fator UAU! & Compartilhabilidade',
    description: 'Garantia de conteúdo surpreendente, mecanismos concretos e alto valor prático salvável.',
    criteria: {
      muito_fraco: 'Apenas óbvios requentados sem nenhuma ideia nova, dado concreto ou utilidade prática.',
      fraco: 'Informações corretas, mas previsíveis demais para gerar salvamento ou envio para um amigo.',
      adequado: 'Entrega valor útil, mas ainda falta um insight contraintuitivo, exemplo numérico ou framework memorável.',
      forte: 'Traz mecanismos práticos, números ou contrapontos claros que incentivam salvar e consultar depois.',
      excelente: 'Alto Fator UAU!: conteúdo surpreendente, específico e imediatamente aplicável que gera compartilhamento orgânico.',
    },
    levelLabels: {
      muito_fraco: 'Óbvio',
      fraco: 'Baixo',
      adequado: 'Moderado',
      forte: 'Alto',
      excelente: 'UAU! Viral',
    },
  },
  {
    id: 'conversion_clarity_mobile',
    label: '5. Conversão & Clareza Mobile',
    description: 'Escaneabilidade, hierarquia visual e CTA sem fricção para telas pequenas.',
    criteria: {
      muito_fraco: 'Blocos densos de texto cansativos no celular e sem chamada para ação clara no final.',
      fraco: 'Alguns slides longos demais ou CTA tímido/genérico que gera fricção na hora de agir.',
      adequado: 'Leitura clara na maior parte dos slides com CTA funcional, porém ainda pode ficar mais enxuto e direto.',
      forte: 'Copy enxuto, ótima hierarquia título/apoio para telas pequenas e CTA direto com benefício claro.',
      excelente: 'Escaneabilidade mobile de 3 segundos em todos os slides e CTA final sem fricção de altíssima conversão.',
    },
    levelLabels: {
      muito_fraco: 'Muito Baixa',
      fraco: 'Baixa',
      adequado: 'Adequada',
      forte: 'Alta',
      excelente: 'Excepcional',
    },
  },
  {
    id: 'deadly_sins_detector',
    label: '6. Detector de Pecados Mortais',
    description: 'Penalização severa de generalidades, clichês, rótulos de briefing e promessas vagas.',
    criteria: {
      muito_fraco: 'Repleto de clichês, frases genéricas, promessas vazias ou rótulos literais de briefing expostos.',
      fraco: 'Vários pontos com generalidades abstratas ou expressões desgastadas que derrubam a credibilidade.',
      adequado: 'Poucas generalidades pontuais, mas ainda há trechos vagos que podem ser substituídos por fatos específicos.',
      forte: 'Texto limpo, específico e praticamente livre de clichês, mantendo credibilidade consistente.',
      excelente: 'Zero Pecados Mortais: 100% específico, concreto, autêntico e livre de qualquer clichê ou promessa vazia.',
    },
    levelLabels: {
      muito_fraco: 'Crítico',
      fraco: 'Comprometido',
      adequado: 'Atenção',
      forte: 'Limpo',
      excelente: 'Impecável',
    },
  },
];

export const SLIDE_IMPACT_CRITERIA: Record<string, string> = {
  fraco: 'Este slide está genérico, confuso, robótico ou com baixo impacto na narrativa.',
  regular: 'Este slide cumpre o papel básico, mas pode ficar mais humano, específico ou escaneável.',
  forte: 'Este slide comunica bem a ideia com boa clareza, especificidade e relevância.',
  excelente: 'Este slide tem altíssimo impacto, Fator UAU!, clareza mobile impecável e retém totalmente o leitor.',
};

export const SLIDE_IMPACT_LABELS: Record<string, string> = {
  fraco: 'Revisar',
  regular: 'Regular',
  forte: 'Forte',
  excelente: 'Destaque',
};

/**
 * Builds an ordered 5-level (0..4) role-aware linear rubric for Gemini Decision 1 per-slide scoring.
 * Aligns per-slide granularity with the 6 global Marketing 4.0 rubrics (0/25/50/75/100%) so strong,
 * role-faithful slides are not artificially compressed to 67% on a 4-level scale, while genuinely weak
 * or generic slides still score cleanly below 80%.
 */
export function buildRoleAwareSlideImpactCriteria(
  slideNumber: number,
  totalSlides: number
): string[] {
  const safeTotal = Math.max(1, totalSlides);
  const isCover = slideNumber === 1;
  const isFinal = safeTotal > 1 && slideNumber === safeTotal;

  if (isCover) {
    return [
      'O Slide 1 (capa) está genérico, confuso, com cara de anúncio frio ou sem motivo para interromper o scroll.',
      'O Slide 1 (capa) é previsível ("Como fazer...", "Dicas de...") ou vago, com baixa retenção na Regra dos 5 Segundos.',
      'O Slide 1 (capa) apresenta o tema com clareza básica, mas ainda falta contraste, tensão ou especificidade para travar a rolagem.',
      'O Slide 1 (capa) traz gancho específico, humano e claro que desperta interesse real para deslizar no celular.',
      'O Slide 1 (capa) entrega gancho irresistível na Regra dos 5 Segundos, linguagem natural, especificidade concreta e retenção imediata.',
    ];
  }

  if (isFinal) {
    return [
      `O Slide ${slideNumber} (fechamento) está genérico, sem verbo de ação claro ou desconectado da promessa do carrossel.`,
      `O Slide ${slideNumber} (fechamento) traz chamada tímida ou clichê ("Salve agora"), gerando fricção para agir.`,
      `O Slide ${slideNumber} (fechamento) apresenta CTA compreensível, mas falta transformação concreta ou motivo claro para salvar e compartilhar.`,
      `O Slide ${slideNumber} (fechamento) conecta a transformação central a um CTA claro, sem fricção e incentivo real de salvamento/compartilhamento.`,
      `O Slide ${slideNumber} (fechamento) entrega fechamento exemplar: transformação tangível, verbo de ação direto, micro-recompensa clara e forte Apologia.`,
    ];
  }

  return [
    `O Slide ${slideNumber} está genérico, confuso, robótico ou empilha ideias demais sem clareza.`,
    `O Slide ${slideNumber} é superficial, abstrato ou denso demais para leitura rápida em tela de celular.`,
    `O Slide ${slideNumber} comunica uma ideia válida no tema, mas pode ganhar mais especificidade prática, contraste ou fluidez mobile.`,
    `O Slide ${slideNumber} entrega 1 ideia clara com mecanismo prático, voz humana horizontal e ótima escaneabilidade mobile.`,
    `O Slide ${slideNumber} entrega alto Fator UAU!, mecanismo concreto e replicável, leitura mobile em 3 segundos e forte continuidade narrativa.`,
  ];
}

/**
 * Anti-regression slide merger: for targeted slides, retains a rewritten slide only when its
 * calibrated score improved or held steady (or cleared Deadly Sins without meaningful score drop),
 * and strictly locks all non-targeted slides intact.
 */
export function mergeBestPolishedSlides(params: {
  baseSlides: SlideItem[];
  candidateSlides: SlideItem[];
  baseReport: CarouselDecisionReport | null;
  candidateReport: CarouselDecisionReport | null;
  targetSlideIds: ReadonlySet<string>;
}): {
  mergedSlides: SlideItem[];
  keptCandidateIds: string[];
  revertedSlideIds: string[];
} {
  const { baseSlides, candidateSlides, baseReport, candidateReport, targetSlideIds } = params;
  const keptCandidateIds: string[] = [];
  const revertedSlideIds: string[] = [];

  const mergedSlides = baseSlides.map((baseSlide, idx) => {
    const candidateSlide = candidateSlides[idx] || baseSlide;
    if (!targetSlideIds.has(baseSlide.id)) {
      return baseSlide;
    }

    if (!baseReport || !candidateReport) {
      keptCandidateIds.push(baseSlide.id);
      return candidateSlide;
    }

    const baseScoreEntry = baseReport.slideScores.find(
      (s) => s.slideId === baseSlide.id || s.slideNumber === baseSlide.slideNumber
    );
    const candScoreEntry = candidateReport.slideScores.find(
      (s) => s.slideId === candidateSlide.id || s.slideNumber === candidateSlide.slideNumber
    );

    if (!baseScoreEntry || !candScoreEntry) {
      keptCandidateIds.push(baseSlide.id);
      return candidateSlide;
    }

    const baseSinsCount = baseScoreEntry.deadlySins?.length ?? 0;
    const candSinsCount = candScoreEntry.deadlySins?.length ?? 0;
    const improvedOrHeld = candScoreEntry.impactPercent >= baseScoreEntry.impactPercent;
    const clearedSinsSafely =
      candSinsCount < baseSinsCount && candScoreEntry.impactPercent >= baseScoreEntry.impactPercent - 3;

    if (improvedOrHeld || clearedSinsSafely) {
      keptCandidateIds.push(baseSlide.id);
      return candidateSlide;
    }

    revertedSlideIds.push(baseSlide.id);
    return baseSlide;
  });

  return { mergedSlides, keptCandidateIds, revertedSlideIds };
}

export const SLIDE_ROLE_CRITERIA: Record<string, string> = {
  capa_gancho: 'Funciona como capa ou gancho principal de abertura (Assimilação).',
  insight_valor: 'Entrega um conceito central, passo prático ou ensinamento (Atração/Arguição).',
  prova_exemplo: 'Apresenta exemplo, evidência, contraste ou aplicação prática (Arguição).',
  chamada_acao: 'Conduz o leitor para uma ação, salvamento, comentário ou compartilhamento (Ação/Apologia).',
  other: 'Desempenha outro papel editorial não listado acima.',
};

export const SLIDE_ROLE_LABELS: Record<string, string> = {
  capa_gancho: 'Capa / Gancho',
  insight_valor: 'Insight / Valor',
  prova_exemplo: 'Prova / Exemplo',
  chamada_acao: 'Chamada p/ Ação',
  other: 'Apoio / Transição',
};

const DEADLY_SIN_RULES: Array<{
  category: DeadlySinAlert['category'];
  severity: 'alta' | 'media';
  pattern: RegExp;
  label: string;
}> = [
  {
    category: 'rotulo_briefing',
    severity: 'alta',
    pattern: /\b(objetivo|p[uú]blico(?:-alvo)?|tom de voz|cta desejado)\s*:/i,
    label: 'Rótulo literal de briefing exposto no texto do slide',
  },
  {
    category: 'cliche',
    severity: 'alta',
    pattern: /\b(elimine o ru[ií]do|construa percep[cç][aã]o de valor|multiplique seus pontos de contato|vire a chave|mude o jogo|destrave seu potencial|eleve seu patamar|saia da caixa|pense fora da caixa)\b/i,
    label: 'Clichê desgastado de marketing sem mecanismo concreto',
  },
  {
    category: 'tom_robotico',
    severity: 'alta',
    pattern: /\b(otimize seus processos|maximiz(?:e|ando) sinergias|ecossistema integrado|solu[cç][aã]o inovadora|alavanque sua jornada corporativa|sistematize reuni[oõ]es e fluxos|delegue a triagem e resumo|automatize o planejamento de conte[uú]do|frameworks validados)\b/i,
    label: 'Tom corporativo robótico/abstrato (fere a Voz Horizontal)',
  },
  {
    category: 'promessa_vaga',
    severity: 'alta',
    pattern: /\b(resultados reais com clareza|sucesso garantido|transforme sua vida hoje|tudo o que voc[eê] precisa saber|segredo infal[ií]vel|dicas incr[ií]veis|conte[uú]do exclusivo para voc[eê])\b/i,
    label: 'Promessa vaga e genérica sem prova nem número específico',
  },
  {
    category: 'cta_fraco',
    severity: 'media',
    pattern: /\b(salve agora e aplique hoje mesmo|gostou do conte[uú]do\?|curta e compartilhe se gostou|deixe sua opini[aã]o nos coment[aá]rios)\b/i,
    label: 'CTA genérico sem micro-recompensa ou motivo claro de Apologia',
  },
];

const AD_LIKE_OR_WEAK_COVER_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  {
    pattern: /^(como\s+(dobrar|aumentar|melhorar|estudar|fazer|usar)|dicas\s+de|tudo\s+sobre|guia\s+completo\s+de)\b/i,
    label: 'Capa previsível que não trava o scroll em 5 segundos',
  },
  {
    pattern: /\b(compre agora|aproveite nossa oferta|desconto imperd[ií]vel|promo[cç][aã]o exclusiva|venha conhecer nossos servi[cç]os)\b/i,
    label: 'Capa com cara de anúncio frio (gera rejeição imediata no feed)',
  },
];

function countWordsSimple(text: string | undefined | null): number {
  if (!text || typeof text !== 'string') return 0;
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

/**
 * Resolves the Marketing 4.0 Kotler 5As stage for each slide based on position and editorial role.
 */
export function resolveFiveAStageForSlide(
  slideIndex: number,
  totalSlides: number,
  roleKey?: string
): { key: FiveAStageKey; label: string } {
  if (slideIndex <= 0) {
    return { key: 'assimilacao', label: FIVE_A_STAGE_LABELS.assimilacao };
  }
  if (totalSlides > 1 && slideIndex === totalSlides - 1) {
    return { key: 'apologia', label: FIVE_A_STAGE_LABELS.apologia };
  }
  if (roleKey === 'chamada_acao' || (totalSlides >= 5 && slideIndex === totalSlides - 2)) {
    return { key: 'acao', label: FIVE_A_STAGE_LABELS.acao };
  }
  if (slideIndex === 1 || (roleKey === 'capa_gancho' && slideIndex < Math.ceil(totalSlides / 2))) {
    return { key: 'atracao', label: FIVE_A_STAGE_LABELS.atracao };
  }
  return { key: 'arguicao', label: FIVE_A_STAGE_LABELS.arguicao };
}

/**
 * Deterministically detects Marketing 4.0 "Deadly Sins" across all slides
 * (clichés, robotic corporate tone, vague promises, ad-like cover, dense mobile blocks, weak CTA).
 */
export function detectDeadlySins(
  _briefing: CarouselBriefing,
  slides: SlideItem[]
): DeadlySinAlert[] {
  const alerts: DeadlySinAlert[] = [];
  let seq = 0;

  slides.forEach((slide, idx) => {
    const isCover = idx === 0;
    const isFinal = idx === slides.length - 1 && slides.length > 1;
    const combined = `${slide.kicker || ''} ${slide.headline || ''} ${slide.body || ''}`.trim();

    for (const rule of DEADLY_SIN_RULES) {
      const match = rule.pattern.exec(combined);
      if (match) {
        seq += 1;
        alerts.push({
          id: `sin-${slide.slideNumber}-${seq}`,
          slideNumber: slide.slideNumber,
          category: rule.category,
          label: rule.label,
          excerpt: match[0],
          severity: rule.severity,
        });
      }
    }

    if (isCover) {
      for (const coverRule of AD_LIKE_OR_WEAK_COVER_PATTERNS) {
        const match = coverRule.pattern.exec(`${slide.headline || ''} ${slide.body || ''}`.trim());
        if (match) {
          seq += 1;
          alerts.push({
            id: `sin-${slide.slideNumber}-${seq}`,
            slideNumber: slide.slideNumber,
            category: 'capa_anuncio',
            label: coverRule.label,
            excerpt: match[0],
            severity: 'alta',
          });
        }
      }
    }

    if (!isCover && !isFinal && /\b0?\d\s*(?:&|\+|e)\s*0?\d\b/i.test(slide.kicker || '')) {
      seq += 1;
      alerts.push({
        id: `sin-${slide.slideNumber}-${seq}`,
        slideNumber: slide.slideNumber,
        category: 'densidade_mobile',
        label: 'Dois tópicos espremidos no mesmo slide (quebra regra de 1 ideia por slide)',
        excerpt: slide.kicker.slice(0, 48),
        severity: 'alta',
      });
    }

    const headlineWords = countWordsSimple(slide.headline);
    const bodyWords = countWordsSimple(slide.body);
    if (bodyWords > 24 || headlineWords > 12) {
      seq += 1;
      alerts.push({
        id: `sin-${slide.slideNumber}-${seq}`,
        slideNumber: slide.slideNumber,
        category: 'densidade_mobile',
        label: `Excesso de texto para tela mobile (${headlineWords} pal. título / ${bodyWords} pal. apoio)`,
        excerpt: slide.headline.slice(0, 48),
        severity: 'media',
      });
    }

    if (isFinal) {
      const hasActionVerb = /(coment|salv|clic|envi|cham|acesse|baixe|aplique|teste|pe[cç]a|mande|compartilh)/i.test(
        `${slide.headline} ${slide.body}`
      );
      if (!hasActionVerb) {
        seq += 1;
        alerts.push({
          id: `sin-${slide.slideNumber}-${seq}`,
          slideNumber: slide.slideNumber,
          category: 'cta_fraco',
          label: 'Slide final sem verbo de ação direto para Ação/Apologia',
          excerpt: slide.headline.slice(0, 48),
          severity: 'alta',
        });
      }
    }
  });

  return alerts;
}

/**
 * Generates a direct, surgical critical diagnosis for a single slide explaining the main factor
 * reducing its score (or confirming high performance).
 */
export function buildSlideCriticalDiagnosis(params: {
  slide: SlideItem;
  slideIndex: number;
  totalSlides: number;
  impactPercent: number;
  fiveAStageKey: FiveAStageKey;
  slideSins: DeadlySinAlert[];
}): string {
  const { slide, slideIndex, totalSlides, impactPercent, fiveAStageKey, slideSins } = params;
  const headlineWords = countWordsSimple(slide.headline);
  const bodyWords = countWordsSimple(slide.body);
  const isCover = slideIndex === 0;
  const isFinal = slideIndex === totalSlides - 1 && totalSlides > 1;

  if (slideSins.length > 0) {
    const primary = slideSins[0];
    return `Pecado mortal detectado: ${primary.label} ("${primary.excerpt}"). Reescreva com linguagem humana, exemplo específico e zero clichês.`;
  }

  if (headlineWords > 10 || bodyWords > 21) {
    return `Densidade alta para leitura mobile (${headlineWords} palavras no título e ${bodyWords} no apoio). Enxugue para leitura em 3 segundos (4–8 pal. no título e 10–17 no apoio).`;
  }

  if (bodyWords < 7) {
    return `Texto de apoio raso (${bodyWords} palavras). Acrescente um mecanismo concreto, exemplo real ou número específico para gerar Fator UAU!.`;
  }

  if (isCover && impactPercent < 85) {
    const hasAnchor = /\d|[?!—:]/.test(slide.headline);
    return hasAnchor
      ? 'O gancho da capa ainda pode aumentar a tensão emocional e o contraste na Regra dos 5 Segundos para travar a rolagem.'
      : 'Capa sem âncora forte (número específico, custo da inação ou quebra de crença) para interromper o scroll em 5 segundos.';
  }

  if (isFinal && impactPercent < 85) {
    return 'O fechamento precisa conectar a transformação prometida a uma ação única sem fricção + motivo tangível para salvar ou compartilhar (Apologia).';
  }

  if (impactPercent < 80) {
    if (fiveAStageKey === 'atracao') {
      return 'Falta tensão empática e conexão horizontal com a dor do leitor para puxar o deslize ao próximo slide.';
    }
    if (fiveAStageKey === 'acao') {
      return 'A transição para a ação está morna; destaque o ganho imediato de aplicar este passo agora.';
    }
    return 'Falta especificidade prática (Fator UAU!): substitua ideias amplas por 1 mecanismo replicável, tempo exato ou contraste concreto.';
  }

  if (impactPercent < 88) {
    return 'Bom nível editorial — um polimento fino de microcopy e um detalhe numérico podem elevar este slide para a faixa 90–100%.';
  }

  return 'Slide em nível de excelência: clareza mobile, voz horizontal e alta retenção alinhados à Jornada dos 5 As.';
}

/**
 * GOLDEN RULE (Regra de Ouro):
 * Prohibits recommending "Exportar e Publicar" (`pronto_para_exportar`) as priority action
 * whenever overallScorePercent < 85% OR any slide < 80% OR severe Deadly Sins exist.
 */
export function enforceGoldenPublishRule(
  report: CarouselDecisionReport
): CarouselDecisionReport {
  const weakestSlide =
    report.slideScores.length > 0
      ? [...report.slideScores].sort(
          (a, b) => a.impactPercent - b.impactPercent || a.slideNumber - b.slideNumber
        )[0]
      : null;

  const severeSins = (report.deadlySins || []).filter((s) => s.severity === 'alta');
  const belowOverall = report.overallScorePercent < GOLDEN_RULE_MIN_OVERALL_PERCENT;
  const belowSlideFloor = Boolean(
    weakestSlide && weakestSlide.impactPercent < GOLDEN_RULE_MIN_SLIDE_PERCENT
  );
  const mustBlockExport = belowOverall || belowSlideFloor || severeSins.length > 0;

  if (!mustBlockExport) {
    return {
      ...report,
      goldenRuleBlockedExport: false,
      goldenRuleReason: null,
    };
  }

  const reasons: string[] = [];
  if (belowOverall) {
    reasons.push(
      `nota geral em ${report.overallScorePercent}% (mínimo exigido: ${GOLDEN_RULE_MIN_OVERALL_PERCENT}%)`
    );
  }
  if (belowSlideFloor && weakestSlide) {
    reasons.push(
      `Slide ${String(weakestSlide.slideNumber).padStart(2, '0')} em ${weakestSlide.impactPercent}% (mínimo exigido: ${GOLDEN_RULE_MIN_SLIDE_PERCENT}%)`
    );
  }
  if (severeSins.length > 0) {
    reasons.push(`${severeSins.length} pecado(s) mortal(is) ativo(s)`);
  }
  const goldenRuleReason = `Regra de Ouro ativa — publicação bloqueada como ação prioritária: ${reasons.join(' · ')}.`;

  // Choose the highest-priority corrective action instead of 'pronto_para_exportar'
  const actionSpec = CAROUSEL_CHOICE_SPECS.find((c) => c.id === 'recommended_next_action');
  const lowestRubric = [...report.rubrics].sort(
    (a, b) => a.normalizedPercent - b.normalizedPercent
  )[0];

  let correctiveKey = 'revisar_alinhamento_briefing';
  if (severeSins.length > 0 || lowestRubric?.id === 'deadly_sins_detector') {
    correctiveKey = 'eliminar_pecados_mortais';
  } else if (
    lowestRubric?.id === 'hook_strength' ||
    (weakestSlide && weakestSlide.slideNumber === 1 && weakestSlide.impactPercent < GOLDEN_RULE_MIN_SLIDE_PERCENT)
  ) {
    correctiveKey = 'fortalecer_gancho_capa';
  } else if (
    weakestSlide &&
    weakestSlide.slideNumber === report.slideScores.length &&
    weakestSlide.impactPercent < GOLDEN_RULE_MIN_SLIDE_PERCENT
  ) {
    correctiveKey = 'reforcar_cta_final';
  } else if (lowestRubric?.id === 'conversion_clarity_mobile') {
    correctiveKey = 'enxugar_texto_mobile';
  }

  const correctiveLabel =
    actionSpec?.optionLabels[correctiveKey] || 'Refinar Slides Abaixo da Meta';

  const categories = report.categories.map((cat) => {
    if (cat.id !== 'recommended_next_action') return cat;
    if (cat.selectedKey !== 'pronto_para_exportar') return cat;

    // Pick highest non-export alternative if available with meaningful probability, else deterministic correctiveKey
    const bestAlternative = cat.probabilities.find(
      (p) => p.key !== 'pronto_para_exportar' && p.key !== 'other'
    );
    const chosenKey =
      severeSins.length > 0
        ? 'eliminar_pecados_mortais'
        : bestAlternative && bestAlternative.probability >= 0.2
          ? bestAlternative.key
          : correctiveKey;
    const chosenLabel = actionSpec?.optionLabels[chosenKey] || correctiveLabel;

    const adjustedProbs = cat.probabilities.map((p) =>
      p.key === 'pronto_para_exportar' ? { ...p, probability: Math.min(p.probability, 0.15) } : p
    );

    return {
      ...cat,
      selectedKey: chosenKey,
      selectedLabel: chosenLabel,
      confidence: Math.max(cat.confidence, 0.85),
      probabilities: adjustedProbs.sort((a, b) => b.probability - a.probability),
    };
  });

  const checks = report.checks.map((check) => {
    if (check.id !== 'ready_to_publish') return check;
    return {
      ...check,
      passed: false,
      answer: 'no' as const,
      yesProbability: Math.min(check.yesProbability, Math.max(0.15, check.threshold - 0.12)),
      noProbability: Math.max(check.noProbability, 1 - Math.min(check.yesProbability, Math.max(0.15, check.threshold - 0.12))),
    };
  });

  return {
    ...report,
    checks,
    categories,
    goldenRuleBlockedExport: true,
    goldenRuleReason,
  };
}

/**
 * Keeps noul decision thresholds strictly inside (0.01, 0.99) per Decisions API calibration guidance.
 */
export function clampNoulThreshold(threshold: number): number {
  if (!Number.isFinite(threshold)) return 0.5;
  return Math.max(0.05, Math.min(0.95, threshold));
}

export function evaluateNoulGate(
  yesProbability: number,
  threshold: number
): { passed: boolean; threshold: number } {
  const safeThreshold = clampNoulThreshold(threshold);
  const prob = Number.isFinite(yesProbability) ? Math.max(0, Math.min(1, yesProbability)) : 0;
  return {
    passed: prob >= safeThreshold,
    threshold: safeThreshold,
  };
}

/**
 * Normalizes a calibrated Decisions API expected score (0 .. levelCount-1) into a 0..100 integer percentage.
 */
export function normalizeRubricScore(score: number, levelCount: number): number {
  const maxScore = Math.max(1, levelCount - 1);
  if (!Number.isFinite(score)) return 0;
  const clamped = Math.max(0, Math.min(maxScore, score));
  return Math.round((clamped / maxScore) * 100);
}

/**
 * Extracts the highest-probability key from a Decisions API probabilities map.
 */
export function extractTopProbabilityKey(
  probabilities: Record<string, number> | undefined | null,
  fallbackKey: string
): { key: string; probability: number } {
  if (!probabilities || typeof probabilities !== 'object') {
    return { key: fallbackKey, probability: 0 };
  }
  let bestKey = fallbackKey;
  let bestProb = -1;
  for (const [k, v] of Object.entries(probabilities)) {
    const num = Number(v);
    if (Number.isFinite(num) && num > bestProb) {
      bestProb = num;
      bestKey = k;
    }
  }
  return {
    key: bestKey,
    probability: bestProb >= 0 ? bestProb : 0,
  };
}

/**
 * Sorts slide evaluation records cleanly without mutating the source array.
 */
export function sortSlideDecisions(
  items: SlideDecisionScore[],
  mode: SlideSortMode
): SlideDecisionScore[] {
  const copy = [...items];
  if (mode === 'score_asc') {
    return copy.sort(
      (a, b) => a.impactScore - b.impactScore || a.slideNumber - b.slideNumber
    );
  }
  if (mode === 'score_desc') {
    return copy.sort(
      (a, b) => b.impactScore - a.impactScore || a.slideNumber - b.slideNumber
    );
  }
  return copy.sort((a, b) => a.slideNumber - b.slideNumber);
}

/**
 * Validates and parses a base64 image data URL for optional multimodal Decisions API input.
 * Supports only image/jpeg, image/png, image/webp and enforces a 4MB base64 ceiling.
 */
export function parseDataUrlImageForDecision(
  dataUrl: string | null | undefined
): { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mimeType = match[1] as 'image/jpeg' | 'image/png' | 'image/webp';
  const data = match[2];
  // ~4MB raw limit (~5.4MB base64 chars)
  if (!data || data.length > 5_400_000) return null;
  return { mimeType, data };
}

/**
 * Serializes the active carousel briefing, slides, and caption into a compact structured evaluation payload.
 */
export function buildCarouselDecisionInput(
  briefing: CarouselBriefing,
  slides: SlideItem[],
  caption: string,
  hashtags: string[]
): string {
  const platformSpec = getPlatformSpec(briefing.platform);
  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const styleSpec = getVisualStyleSpec(briefing.visualStyle);

  const lines: string[] = [
    '=== BRIEFING DO CARROSSEL ===',
    `Tema: ${briefing.theme || '(vazio)'}`,
    `Plataforma: ${platformSpec.name}`,
    `Formato de Imagem: ${formatSpec.name} (${formatSpec.ratioLabel})`,
    `Estilo Visual: ${styleSpec.name}`,
    `Objetivo: ${briefing.objective || '(vazio)'}`,
    `Público-alvo: ${briefing.targetAudience || '(vazio)'}`,
    `Tom de Voz: ${briefing.tone || '(vazio)'}`,
    `CTA Desejado: ${briefing.cta || '(vazio)'}`,
    '',
    `=== SLIDES (${slides.length}) ===`,
  ];

  for (const slide of slides) {
    lines.push(
      `[Slide ${slide.slideNumber}]`,
      `Etiqueta: ${slide.kicker}`,
      `Título: ${slide.headline}`,
      `Texto de Apoio: ${slide.body}`
    );
  }

  lines.push(
    '',
    '=== LEGENDA E HASHTAGS ===',
    caption || '(sem legenda)',
    hashtags.length > 0 ? hashtags.join(' ') : '(sem hashtags)'
  );

  return lines.join('\n');
}

/**
 * Returns true when the calibrated decision report indicates any failed publication check,
 * overall score below the 85% Golden Rule threshold, any rubric below 80%, any slide below 80%,
 * or any detected deadly sin.
 */
export function hasAuditPendingItems(report: CarouselDecisionReport | null | undefined): boolean {
  if (!report) return false;
  if (report.goldenRuleBlockedExport) return true;
  if (report.checks.some((c) => !c.passed)) return true;
  if (report.overallScorePercent < GOLDEN_RULE_MIN_OVERALL_PERCENT) return true;
  if (report.rubrics.some((r) => r.normalizedPercent < 80)) return true;
  if (report.slideScores.some((s) => s.impactPercent < GOLDEN_RULE_MIN_SLIDE_PERCENT)) return true;
  if (report.deadlySins && report.deadlySins.length > 0) return true;
  return false;
}

/**
 * Extracts prioritized, concrete surgical directives from a calibrated CarouselDecisionReport
 * so the multidisciplinary AI optimizer resolves every flagged Marketing 4.0 issue directly.
 */
export function buildAuditOptimizationDirectives(report: CarouselDecisionReport): string[] {
  const directives: string[] = [];

  if (report.deadlySins && report.deadlySins.length > 0) {
    for (const sin of report.deadlySins.slice(0, 6)) {
      directives.push(
        `PECADO MORTAL NO SLIDE ${String(sin.slideNumber).padStart(2, '0')} (${sin.label}): Elimine "${sin.excerpt}" e substitua por mecanismo concreto, voz humana horizontal e dado específico.`
      );
    }
  }

  for (const check of report.checks) {
    if (!check.passed) {
      const pct = Math.round(check.yesProbability * 100);
      const target = Math.round(check.threshold * 100);
      switch (check.id) {
        case 'hook_stops_scroll':
          directives.push(
            `CRÍTICO — Gancho da Capa reprovado (${pct}% vs meta ${target}%): Reescreva o Slide 1 aplicando a Regra dos 5 Segundos (Assimilação) com 5 a 9 palavras de altíssima tensão, especificidade ou quebra de padrão, sem parecer anúncio.`
          );
          break;
        case 'has_clear_cta':
          directives.push(
            `CRÍTICO — CTA Final reprovado (${pct}% vs meta ${target}%): Reescreva o último slide com título de transformação (4 a 7 palavras) + ação sem fricção e incentivo concreto de Apologia (salvar/compartilhar/comentar).`
          );
          break;
        case 'scannable_mobile_copy':
          directives.push(
            `CRÍTICO — Escaneabilidade Mobile reprovada (${pct}% vs meta ${target}%): Enxugue os textos para leitura instantânea no celular (títulos de 4 a 8 palavras; corpo de 10 a 18 palavras, uma ideia central por slide).`
          );
          break;
        case 'tone_matches_audience':
          directives.push(
            `CRÍTICO — Voz Horizontal reprovada (${pct}% vs meta ${target}%): Elimine tom corporativo robótico; adote voz humana empática conectada às dores reais do público-alvo e da plataforma.`
          );
          break;
        case 'ready_to_publish':
          directives.push(
            `CRÍTICO — Prontidão Editorial reprovada (${pct}% vs meta ${target}%): Eleve a nota geral acima de 85% e todos os slides acima de 80% com Fator UAU! e zero clichês.`
          );
          break;
        default:
          directives.push(
            `CRÍTICO — ${check.label} (${pct}% vs meta ${target}%): Corrija integralmente o critério "${check.description}".`
          );
      }
    }
  }

  for (const rubric of report.rubrics) {
    if (rubric.normalizedPercent < EVALUATION_THRESHOLDS.rubricTargetMin) {
      directives.push(
        `RUBRICA MARKETING 4.0 ABAIXO DA META — ${rubric.label} (${rubric.normalizedPercent}% · ${rubric.topLabel} → meta ≥ ${EVALUATION_THRESHOLDS.rubricTargetMin}%): ${rubric.description}`
      );
    }
  }

  const nextAction = report.categories.find((c) => c.id === 'recommended_next_action');
  if (nextAction && nextAction.selectedKey !== 'pronto_para_exportar') {
    directives.push(
      `AÇÃO PRIORITÁRIA DA AUDITORIA: ${nextAction.selectedLabel} (confiança ${Math.round(nextAction.confidence * 100)}%).`
    );
  }

  const weakSlides = sortSlideDecisions(report.slideScores, 'score_asc').filter(
    (s) => s.impactPercent < EVALUATION_THRESHOLDS.goldenRuleSlideMin
  );
  for (const slide of weakSlides) {
    const diagPart = slide.criticalDiagnosis ? ` Diagnóstico: ${slide.criticalDiagnosis}` : '';
    const stagePart = slide.fiveAStageLabel ? ` · ${slide.fiveAStageLabel}` : '';
    directives.push(
      `REESCREVER SLIDE ${String(slide.slideNumber).padStart(2, '0')} (${slide.impactPercent}% · ${slide.impactLabel}${stagePart} · título atual: "${slide.headline.slice(0, 70)}"):${diagPart || ' Substitua generalidades por mecanismo concreto, Fator UAU! e leitura mobile rápida.'}`
    );
  }

  if (directives.length === 0) {
    directives.push(
      'REFINAMENTO EDITORIAL: Aprimore clareza, especificidade prática e fluidez da Jornada dos 5 As preservando os critérios já aprovados.'
    );
  }

  return directives;
}

/**
 * Returns all slides scoring below the given threshold (default: 80% Golden Rule floor),
 * sorted from weakest to strongest (tie-broken by slideNumber).
 */
export function getSlidesBelowScoreThreshold(
  report: CarouselDecisionReport | null | undefined,
  threshold: number = GOLDEN_RULE_MIN_SLIDE_PERCENT
): SlideDecisionScore[] {
  if (!report || !Array.isArray(report.slideScores)) return [];
  return [...report.slideScores]
    .filter((s) => Number.isFinite(s.impactPercent) && s.impactPercent < threshold)
    .sort((a, b) => a.impactPercent - b.impactPercent || a.slideNumber - b.slideNumber);
}

/**
 * Evaluates whether an individual slide requires urgent editorial attention based on
 * Marketing 4.0 rubrics, Golden Rule (< 80% slide floor), detected deadly sins, and
 * role-linked rubric thresholds. Stable slides (>= 80%, zero deadly sins, healthy role
 * rubric) return `isUrgent: false` so the UI highlights ONLY urgent slides.
 */
export function assessSlideMarketing40Urgency(
  slide: SlideDecisionScore,
  report: CarouselDecisionReport | null | undefined
): SlideUrgencyAssessment {
  const scorePercent = Number.isFinite(slide.impactPercent) ? slide.impactPercent : 0;
  const reasons: string[] = [];
  const triggeredRubricLabels: string[] = [];

  const totalSlides = Math.max(1, report?.slideScores?.length ?? 1);
  const stageKey =
    slide.fiveAStageKey ||
    resolveFiveAStageForSlide(Math.max(0, slide.slideNumber - 1), totalSlides, slide.roleKey).key;

  const slideDeadlySinAlerts = (report?.deadlySins || []).filter(
    (sin) => sin.slideNumber === slide.slideNumber
  );
  const slideDeadlySinLabels = slide.deadlySins || [];
  const hasHighSeveritySin = slideDeadlySinAlerts.some((sin) => sin.severity === 'alta');
  const hasAnySin = slideDeadlySinLabels.length > 0 || slideDeadlySinAlerts.length > 0;

  if (scorePercent < GOLDEN_RULE_MIN_SLIDE_PERCENT) {
    reasons.push(
      `Nota ${scorePercent}% abaixo do piso da Regra de Ouro (${GOLDEN_RULE_MIN_SLIDE_PERCENT}%)`
    );
  }

  if (hasAnySin) {
    const sinCount = Math.max(slideDeadlySinLabels.length, slideDeadlySinAlerts.length);
    reasons.push(
      `${sinCount} pecado${sinCount > 1 ? 's' : ''} mortal${sinCount > 1 ? 'is' : ''} detectado${sinCount > 1 ? 's' : ''}`
    );
    triggeredRubricLabels.push('Detector de Pecados Mortais');
  }

  const rubrics = report?.rubrics || [];
  const findRubric = (id: string) => rubrics.find((r) => r.id === id);
  const findCheck = (id: string) => report?.checks?.find((c) => c.id === id);

  // Role-specific Marketing 4.0 rubric checks (only flag critical gaps so healthy slides remain calm)
  if (stageKey === 'assimilacao' || slide.slideNumber === 1) {
    const hookRubric = findRubric('hook_5_seconds');
    const hookCheck = findCheck('hook_stops_scroll');
    if (hookRubric && hookRubric.normalizedPercent < 75) {
      reasons.push(`Gancho & Regra dos 5s em ${hookRubric.normalizedPercent}/100`);
      triggeredRubricLabels.push('Gancho & Regra dos 5 Segundos');
    } else if (hookCheck && !hookCheck.passed) {
      reasons.push('Verificação de gancho dos 5s reprovada na capa');
      triggeredRubricLabels.push('Gancho & Regra dos 5 Segundos');
    }
  } else if (stageKey === 'apologia' || slide.slideNumber === totalSlides) {
    const ctaRubric = findRubric('conversion_mobile_clarity');
    const ctaCheck = findCheck('has_clear_cta');
    if (ctaRubric && ctaRubric.normalizedPercent < 75) {
      reasons.push(`Conversão & Clareza Mobile em ${ctaRubric.normalizedPercent}/100`);
      triggeredRubricLabels.push('Conversão & Clareza Mobile');
    } else if (ctaCheck && !ctaCheck.passed) {
      reasons.push('CTA final (Ação/Apologia) reprovado na auditoria');
      triggeredRubricLabels.push('Conversão & Clareza Mobile');
    }
  } else if (scorePercent < 85) {
    const wowRubric = findRubric('wow_factor_shareability');
    const humanRubric = findRubric('human_centric_horizontal_voice');
    const journeyRubric = findRubric('five_a_journey_progression');
    if (wowRubric && wowRubric.normalizedPercent < 70) {
      reasons.push(`Fator UAU! crítico (${wowRubric.normalizedPercent}/100)`);
      triggeredRubricLabels.push('Fator UAU! & Compartilhabilidade');
    }
    if (humanRubric && humanRubric.normalizedPercent < 70) {
      reasons.push(`Voz Horizontal baixa (${humanRubric.normalizedPercent}/100)`);
      triggeredRubricLabels.push('Centralidade Humana & Voz Horizontal');
    }
    if (journeyRubric && journeyRubric.normalizedPercent < 70) {
      reasons.push(`Progressão 5 As fraca (${journeyRubric.normalizedPercent}/100)`);
      triggeredRubricLabels.push('Jornada dos 5 As');
    }
  }

  const isUrgent = reasons.length > 0;
  let severity: SlideUrgencyAssessment['severity'] = 'estavel';
  if (isUrgent) {
    if (scorePercent < 68 || hasHighSeveritySin || reasons.length >= 2) {
      severity = 'critico';
    } else {
      severity = 'urgente';
    }
  }

  return {
    isUrgent,
    severity,
    scorePercent,
    reasons,
    triggeredRubricLabels: Array.from(new Set(triggeredRubricLabels)),
  };
}

/**
 * Computes deterministic word-level diff tokens between two short copy strings using LCS,
 * enabling clean Before × After highlight rendering without external diff dependencies.
 */
export function computeWordDiffSegments(
  beforeText: string,
  afterText: string
): { beforeTokens: WordDiffToken[]; afterTokens: WordDiffToken[] } {
  const beforeWords = (beforeText || '').trim().split(/\s+/).filter(Boolean);
  const afterWords = (afterText || '').trim().split(/\s+/).filter(Boolean);

  const m = beforeWords.length;
  const n = afterWords.length;

  if (m === 0 && n === 0) {
    return { beforeTokens: [], afterTokens: [] };
  }
  if (m === 0) {
    return {
      beforeTokens: [],
      afterTokens: afterWords.map((text) => ({ text, kind: 'added' })),
    };
  }
  if (n === 0) {
    return {
      beforeTokens: beforeWords.map((text) => ({ text, kind: 'removed' })),
      afterTokens: [],
    };
  }

  const norm = (w: string) =>
    w
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[.,!?;:()"'“”‘’]/g, '');

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (norm(beforeWords[i]) === norm(afterWords[j])) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const beforeTokens: WordDiffToken[] = [];
  const afterTokens: WordDiffToken[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (norm(beforeWords[i]) === norm(afterWords[j])) {
      beforeTokens.push({ text: beforeWords[i], kind: 'same' });
      afterTokens.push({ text: afterWords[j], kind: 'same' });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      beforeTokens.push({ text: beforeWords[i], kind: 'removed' });
      i += 1;
    } else {
      afterTokens.push({ text: afterWords[j], kind: 'added' });
      j += 1;
    }
  }
  while (i < m) {
    beforeTokens.push({ text: beforeWords[i], kind: 'removed' });
    i += 1;
  }
  while (j < n) {
    afterTokens.push({ text: afterWords[j], kind: 'added' });
    j += 1;
  }

  return { beforeTokens, afterTokens };
}

/**
 * Builds a structured Before × After diff record for transparent UI review and rollback confirmation.
 */
export function buildAuditBeforeAfterComparison(params: {
  mode: 'full_optimization' | 'single_slide' | 'batch_weak_slides';
  beforeSlides: SlideItem[];
  afterSlides: SlideItem[];
  beforeReport: CarouselDecisionReport | null;
  afterReport: CarouselDecisionReport | null;
  cycles: AuditOptimizationCycleLog[];
}): AuditBeforeAfterComparison {
  const { mode, beforeSlides, afterSlides, beforeReport, afterReport, cycles } = params;
  const totalSlides = Math.max(1, afterSlides.length);

  const slideDiffs: AuditSlideDiffItem[] = afterSlides.map((afterSlide, idx) => {
    const beforeSlide =
      beforeSlides.find((s) => s.id === afterSlide.id || s.slideNumber === afterSlide.slideNumber) ||
      beforeSlides[idx];
    const beforeScoreObj = beforeReport?.slideScores.find(
      (s) => s.slideId === afterSlide.id || s.slideNumber === afterSlide.slideNumber
    );
    const afterScoreObj = afterReport?.slideScores.find(
      (s) => s.slideId === afterSlide.id || s.slideNumber === afterSlide.slideNumber
    );
    const beforeScore = beforeScoreObj?.impactPercent ?? null;
    const afterScore = afterScoreObj?.impactPercent ?? null;

    const changed = Boolean(
      beforeSlide &&
        (beforeSlide.headline.trim() !== afterSlide.headline.trim() ||
          beforeSlide.body.trim() !== afterSlide.body.trim() ||
          beforeSlide.kicker.trim() !== afterSlide.kicker.trim())
    );

    const fiveAStageLabel =
      afterScoreObj?.fiveAStageLabel ||
      beforeScoreObj?.fiveAStageLabel ||
      resolveFiveAStageForSlide(Math.max(0, afterSlide.slideNumber - 1), totalSlides, afterScoreObj?.roleKey).label;

    return {
      slideId: afterSlide.id,
      slideNumber: afterSlide.slideNumber,
      beforeKicker: beforeSlide?.kicker || '',
      afterKicker: afterSlide.kicker || '',
      beforeHeadline: beforeSlide?.headline || '',
      afterHeadline: afterSlide.headline,
      beforeBody: beforeSlide?.body || '',
      afterBody: afterSlide.body,
      beforeScorePercent: beforeScore,
      afterScorePercent: afterScore,
      fiveAStageLabel,
      beforeDiagnosis: beforeScoreObj?.criticalDiagnosis,
      afterDiagnosis: afterScoreObj?.criticalDiagnosis,
      beforeDeadlySins: beforeScoreObj?.deadlySins || [],
      afterDeadlySins: afterScoreObj?.deadlySins || [],
      changed,
    };
  });

  const rubricSource = afterReport?.rubrics?.length
    ? afterReport.rubrics
    : beforeReport?.rubrics || [];
  const rubricDiffs: AuditRubricDiffItem[] = rubricSource.map((r) => {
    const beforeRubric = beforeReport?.rubrics?.find((br) => br.id === r.id);
    const afterRubric = afterReport?.rubrics?.find((ar) => ar.id === r.id);
    const beforePercent = beforeRubric ? beforeRubric.normalizedPercent : null;
    const afterPercent = afterRubric ? afterRubric.normalizedPercent : null;
    const deltaPercent =
      beforePercent !== null && afterPercent !== null ? afterPercent - beforePercent : null;
    return {
      id: r.id,
      label: r.label,
      beforePercent,
      afterPercent,
      deltaPercent,
    };
  });

  const beforeOverallPercent = beforeReport ? beforeReport.overallScorePercent : null;
  const afterOverallPercent = afterReport ? afterReport.overallScorePercent : null;
  const beforeWeakestSlidePercent =
    beforeReport && beforeReport.slideScores.length > 0
      ? Math.min(...beforeReport.slideScores.map((s) => s.impactPercent))
      : null;
  const afterWeakestSlidePercent =
    afterReport && afterReport.slideScores.length > 0
      ? Math.min(...afterReport.slideScores.map((s) => s.impactPercent))
      : null;
  const beforeDeadlySinsCount = beforeReport?.deadlySins?.length ?? 0;
  const afterDeadlySinsCount = afterReport?.deadlySins?.length ?? 0;

  const changedCount = slideDiffs.filter((d) => d.changed).length;
  const scoreSummary =
    beforeOverallPercent !== null && afterOverallPercent !== null
      ? `Nota geral: ${beforeOverallPercent}% → ${afterOverallPercent}%`
      : afterOverallPercent !== null
        ? `Nota atualizada: ${afterOverallPercent}%`
        : `${changedCount} slide(s) refinado(s)`;

  return {
    mode,
    executedAt: new Date().toISOString(),
    beforeOverallPercent,
    afterOverallPercent,
    beforeWeakestSlidePercent,
    afterWeakestSlidePercent,
    beforeDeadlySinsCount,
    afterDeadlySinsCount,
    rubricDiffs,
    cycles,
    slideDiffs,
    summaryHeadline:
      mode === 'single_slide'
        ? `Polimento cirúrgico concluído · ${scoreSummary}`
        : mode === 'batch_weak_slides'
          ? `Polimento cirúrgico em lote (${changedCount} slide(s) < 80%) · ${scoreSummary}`
          : `Orquestração em ${Math.max(1, cycles.length)} ciclo(s) · ${scoreSummary} · ${changedCount} slide(s) refinado(s)`,
  };
}
