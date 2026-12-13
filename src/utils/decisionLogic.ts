import {
  getPlatformSpec,
  getImageFormatSpec,
  getVisualStyleSpec,
  type CarouselBriefing,
  type SlideItem,
} from './carouselLogic.ts';

export type SlideSortMode = 'original' | 'score_asc' | 'score_desc';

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
}

export interface CarouselDecisionReport {
  evaluatedAt: string;
  overallScorePercent: number;
  checks: DecisionCheckItem[];
  categories: DecisionCategoryItem[];
  rubrics: DecisionRubricItem[];
  slideScores: SlideDecisionScore[];
  voiceSummary: string;
  usedVisualImage: boolean;
  usage?: {
    totalInputTokens?: number;
    totalOutputTokens?: number;
  };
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

export const CAROUSEL_NOUL_SPECS: NoulCheckSpec[] = [
  {
    id: 'hook_stops_scroll',
    label: 'Gancho Forte na Capa',
    description: 'Verifica se o Slide 1 prende a atenção imediatamente no feed.',
    criterion:
      'O Slide 1 (capa) apresenta um gancho específico, instigante e claro o suficiente para interromper a rolagem rápida no feed?',
    threshold: 0.6,
  },
  {
    id: 'has_clear_cta',
    label: 'CTA Claro e Acionável',
    description: 'Verifica se o encerramento conduz a uma ação objetiva.',
    criterion:
      'O último slide e a legenda apresentam uma chamada para ação (CTA) explícita, direta e coerente com o objetivo do briefing?',
    threshold: 0.6,
  },
  {
    id: 'scannable_mobile_copy',
    label: 'Leitura Escaneável Mobile',
    description: 'Avalia concisão e ritmo dos textos em telas de celular.',
    criterion:
      'Os textos de todos os slides são concisos, bem segmentados e fáceis de ler rapidamente em uma tela de celular sem sobrecarga visual?',
    threshold: 0.55,
  },
  {
    id: 'tone_matches_audience',
    label: 'Tom Alinhado ao Público',
    description: 'Checa aderência entre linguagem, público-alvo e plataforma.',
    criterion:
      'O tom de voz, o nível técnico e o vocabulário dos slides correspondem adequadamente ao público-alvo e à plataforma informados no briefing?',
    threshold: 0.55,
  },
  {
    id: 'ready_to_publish',
    label: 'Pronto para Publicação',
    description: 'Aprovação editorial global antes de exportar.',
    criterion:
      'Considerando clareza, progressão lógica, valor prático e CTA, este carrossel está pronto para ser publicado agora sem necessidade de reescrita substancial?',
    threshold: 0.65,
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
      pronto_para_exportar: 'O carrossel já está equilibrado e pronto para exportar e publicar.',
      fortalecer_gancho_capa: 'A melhoria mais importante agora é tornar o título da capa (Slide 1) mais forte.',
      enxugar_texto_mobile: 'A melhoria prioritária é reduzir o volume de texto dos slides para leitura mobile.',
      reforcar_cta_final: 'A melhoria prioritária é deixar o último slide com uma chamada para ação mais direta.',
      revisar_alinhamento_briefing: 'Os slides precisam se alinhar melhor ao objetivo, tom ou público-alvo do briefing.',
      other: 'Nenhuma das ações anteriores descreve a principal melhoria necessária.',
    },
    optionLabels: {
      pronto_para_exportar: 'Exportar e Publicar',
      fortalecer_gancho_capa: 'Fortalecer Gancho da Capa',
      enxugar_texto_mobile: 'Enxugar Texto Mobile',
      reforcar_cta_final: 'Reforçar CTA Final',
      revisar_alinhamento_briefing: 'Alinhar ao Briefing',
      other: 'Revisão Personalizada',
    },
  },
];

export const CAROUSEL_RUBRIC_SPECS: RubricSpec[] = [
  {
    id: 'hook_strength',
    label: 'Força do Gancho (Capa)',
    description: 'Capacidade do Slide 1 de despertar curiosidade imediata.',
    criteria: {
      muito_fraco: 'Capa genérica, confusa ou sem motivo claro para continuar deslizando.',
      fraco: 'Capa compreensível, porém previsível e com baixo poder de retenção.',
      adequado: 'Capa clara e alinhada ao tema, mas pode ganhar mais contraste ou especificidade.',
      forte: 'Capa muito envolvente, específica e com promessa clara de valor.',
      excelente: 'Capa altamente magnética, memorável e difícil de ignorar no feed.',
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
    label: 'Progressão Narrativa',
    description: 'Ritmo de continuidade entre capa, desenvolvimento e fechamento.',
    criteria: {
      muito_fraco: 'Slides desconexos, repetitivos ou sem lógica sequencial.',
      fraco: 'Há alguma ligação entre slides, mas o ritmo perde força no meio.',
      adequado: 'Sequência coerente do início ao fim, com transições funcionais.',
      forte: 'Ritmo envolvente que incentiva deslizar cada slide até o final.',
      excelente: 'Arco editorial impecável com tensão, entrega de valor e fechamento memorável.',
    },
    levelLabels: {
      muito_fraco: 'Muito Fraca',
      fraco: 'Fraca',
      adequado: 'Adequada',
      forte: 'Forte',
      excelente: 'Excelente',
    },
  },
  {
    id: 'clarity_scannability',
    label: 'Clareza & Escaneabilidade',
    description: 'Facilidade de leitura rápida e hierarquia entre título e apoio.',
    criteria: {
      muito_fraco: 'Textos densos, ambíguos ou cansativos para leitura em carrossel.',
      fraco: 'Alguns slides têm excesso de palavras ou pouca diferenciação entre título e corpo.',
      adequado: 'Leitura clara na maioria dos slides, com pequenos trechos que podem ser enxugados.',
      forte: 'Copy direto, escaneável e com excelente equilíbrio entre título e texto de apoio.',
      excelente: 'Clareza exemplar em todos os slides, leitura instantânea em qualquer tela.',
    },
    levelLabels: {
      muito_fraco: 'Muito Baixa',
      fraco: 'Baixa',
      adequado: 'Adequada',
      forte: 'Alta',
      excelente: 'Exemplar',
    },
  },
  {
    id: 'conversion_potential',
    label: 'Potencial de Conversão',
    description: 'Força persuasiva para gerar salvamentos, cliques ou mensagens.',
    criteria: {
      muito_fraco: 'Sem proposta de valor clara nem direcionamento para o próximo passo.',
      fraco: 'Entrega informação básica, mas com baixa motivação para agir ou salvar.',
      adequado: 'Bom valor informativo com CTA funcional, porém ainda conservador.',
      forte: 'Alta utilidade percebida e CTA persuasivo que estimula resposta imediata.',
      excelente: 'Altíssimo potencial de salvamento, compartilhamento e conversão qualificada.',
    },
    levelLabels: {
      muito_fraco: 'Muito Baixo',
      fraco: 'Baixo',
      adequado: 'Moderado',
      forte: 'Alto',
      excelente: 'Excepcional',
    },
  },
];

export const SLIDE_IMPACT_CRITERIA: Record<string, string> = {
  fraco: 'Este slide está genérico, confuso ou com baixo impacto na narrativa.',
  regular: 'Este slide cumpre o papel básico, mas pode ficar mais claro ou mais forte.',
  forte: 'Este slide comunica bem a ideia com boa clareza e relevância.',
  excelente: 'Este slide tem altíssimo impacto, clareza impecável e retém totalmente o leitor.',
};

export const SLIDE_IMPACT_LABELS: Record<string, string> = {
  fraco: 'Revisar',
  regular: 'Regular',
  forte: 'Forte',
  excelente: 'Destaque',
};

export const SLIDE_ROLE_CRITERIA: Record<string, string> = {
  capa_gancho: 'Funciona como capa ou gancho principal de abertura.',
  insight_valor: 'Entrega um conceito central, passo prático ou ensinamento.',
  prova_exemplo: 'Apresenta exemplo, evidência, contraste ou aplicação prática.',
  chamada_acao: 'Conduz o leitor para uma ação, salvamento, comentário ou contato.',
  other: 'Desempenha outro papel editorial não listado acima.',
};

export const SLIDE_ROLE_LABELS: Record<string, string> = {
  capa_gancho: 'Capa / Gancho',
  insight_valor: 'Insight / Valor',
  prova_exemplo: 'Prova / Exemplo',
  chamada_acao: 'Chamada p/ Ação',
  other: 'Apoio / Transição',
};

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
 * overall score below excellence threshold (< 82%), or any slide needing improvement (< 70%).
 */
export function hasAuditPendingItems(report: CarouselDecisionReport | null | undefined): boolean {
  if (!report) return false;
  if (report.checks.some((c) => !c.passed)) return true;
  if (report.overallScorePercent < 82) return true;
  if (report.rubrics.some((r) => r.normalizedPercent < 75)) return true;
  if (report.slideScores.some((s) => s.impactPercent < 70)) return true;
  return false;
}

/**
 * Extracts prioritized, concrete surgical directives from a calibrated CarouselDecisionReport
 * so the multidisciplinary AI optimizer resolves every flagged quality issue directly.
 */
export function buildAuditOptimizationDirectives(report: CarouselDecisionReport): string[] {
  const directives: string[] = [];

  for (const check of report.checks) {
    if (!check.passed) {
      const pct = Math.round(check.yesProbability * 100);
      const target = Math.round(check.threshold * 100);
      switch (check.id) {
        case 'hook_stops_scroll':
          directives.push(
            `CRÍTICO — Gancho da Capa reprovado (${pct}% vs meta ${target}%): Reescreva o Slide 1 com um título de 5 a 9 palavras de altíssima tensão, especificidade ou quebra de padrão que interrompa a rolagem imediatamente, acompanhado de uma promessa concreta no texto de apoio.`
          );
          break;
        case 'has_clear_cta':
          directives.push(
            `CRÍTICO — CTA Final reprovado (${pct}% vs meta ${target}%): Reescreva o último slide com um título curto de comando (4 a 7 palavras) + texto de apoio com ação explícita, benefício claro e coerente com o briefing (nunca use rótulos literais como "Objetivo:").`
          );
          break;
        case 'scannable_mobile_copy':
          directives.push(
            `CRÍTICO — Escaneabilidade Mobile reprovada (${pct}% vs meta ${target}%): Enxugue os textos para leitura instantânea no celular (títulos de 4 a 9 palavras; corpo de 12 a 21 palavras em frases curtas e diretas, uma única ideia central por slide).`
          );
          break;
        case 'tone_matches_audience':
          directives.push(
            `CRÍTICO — Tom & Público reprovado (${pct}% vs meta ${target}%): Alinhe o vocabulário, exemplos e ritmo diretamente ao público-alvo, objetivo, plataforma e tom de voz definidos no briefing.`
          );
          break;
        case 'ready_to_publish':
          directives.push(
            `CRÍTICO — Prontidão Editorial reprovada (${pct}% vs meta ${target}%): Elimine qualquer clichê genérico ou frase vaga; torne cada slide específico ao tema, com valor prático imediato e acabamento pronto para publicação profissional.`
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
    if (rubric.normalizedPercent < 78) {
      directives.push(
        `RUBRICA ABAIXO DO PADRÃO — ${rubric.label} (${rubric.score.toFixed(2)}/${rubric.maxScore.toFixed(2)} · ${rubric.normalizedPercent}% · ${rubric.topLabel}): Eleve este critério para o nível "Forte/Excelente" (${rubric.description}).`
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
    (s) => s.impactPercent < 75
  );
  for (const slide of weakSlides) {
    directives.push(
      `REESCREVER SLIDE ${String(slide.slideNumber).padStart(2, '0')} (${slide.impactPercent}% · ${slide.impactLabel} · papel: ${slide.roleLabel} · título atual: "${slide.headline.slice(0, 70)}"): Substitua texto genérico por insight concreto, específico ao tema, com gancho/transição envolvente e leitura rápida.`
    );
  }

  if (directives.length === 0) {
    directives.push(
      'REFINAMENTO DE EXCELÊNCIA: Aperfeiçoe ritmo, especificidade e força persuasiva mantendo todos os critérios aprovados acima de 85%.'
    );
  }

  return directives;
}
