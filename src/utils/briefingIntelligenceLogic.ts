import {
  COLOR_PALETTES,
  IMAGE_FORMATS,
  PLATFORMS,
  SCRIPT_MODELS,
  VISUAL_STYLES,
  getImageFormatSpec,
  getPlatformSpec,
  type CarouselBriefing,
  type ImageFormatId,
  type PlatformId,
  type ScriptModelId,
  type VisualStyleId,
} from './carouselLogic.ts';
import {
  buildContextualStrategyPresets,
  detectEditorialDomain,
} from './briefingStrategyPresets.ts';
import type { CognitiveReasoningMatrix } from './contextualProfileAndMemory.ts';

export type BriefingFunnelStage = 'topo_descoberta' | 'meio_autoridade' | 'fundo_conversao';

export interface BriefingAngleOption {
  id: 'A' | 'B' | 'C';
  label: string;
  angleType: 'autoridade' | 'pratico' | 'conversao';
  theme: string;
  objective: string;
  tone: string;
  targetAudience: string;
  cta: string;
  scriptModel: ScriptModelId;
  recommendedSlides: number;
  hookPreview: string;
  rationale: string;
}

export interface BriefingArchitectResult {
  source: 'gemini' | 'heuristic_engine';
  modelUsed?: string;
  domainLabel: string;
  funnelStage: BriefingFunnelStage;
  coreTension: string;
  audiencePainPoints: string[];
  desiredOutcomes: string[];
  proofAngles: string[];
  bannedCliches: string[];
  recommendedPatch: Partial<CarouselBriefing>;
  angles: BriefingAngleOption[];
  executiveSummary: string;
}

export interface BriefingHeuristicIssue {
  id: string;
  dimension:
    | 'tema'
    | 'promessa_numerica'
    | 'plataforma_formato'
    | 'publico'
    | 'objetivo_cta'
    | 'roteiro'
    | 'assinatura';
  severity: 'alta' | 'media' | 'leve';
  title: string;
  recommendation: string;
  autoFixable: boolean;
}

export interface BriefingHeuristicAuditReport {
  score: number; // 0..100
  readinessLabel: 'Pronto para Nível 100' | 'Bom — Ajustes Recomendados' | 'Precisa de Refino';
  domainLabel: string;
  extractedPromiseNumber: number | null;
  recommendedSlideRange: { min: number; max: number };
  issues: BriefingHeuristicIssue[];
  autoFixableCount: number;
}

export interface NarrativeSlideBlueprintItem {
  slideNumber: number;
  role: string;
  goal: string;
  wordBudget: string;
}

export interface BriefingProTemplate {
  id: string;
  name: string;
  sector: string;
  funnelStage: BriefingFunnelStage;
  summary: string;
  patch: Partial<CarouselBriefing>;
}

const VALID_PLATFORM_IDS = new Set<PlatformId>(PLATFORMS.map((p) => p.id));
const VALID_FORMAT_IDS = new Set<ImageFormatId>(IMAGE_FORMATS.map((f) => f.id));
const VALID_SCRIPT_MODELS = new Set<ScriptModelId>(SCRIPT_MODELS.map((m) => m.id));
const VALID_VISUAL_STYLES = new Set<VisualStyleId>(VISUAL_STYLES.map((s) => s.id));
const VALID_PALETTE_IDS = new Set<string>(COLOR_PALETTES.map((p) => p.id));

/**
 * Extracts an explicit leading/key numeric promise from a carousel theme
 * (e.g. "7 erros...", "5 passos para...", "10 estratégias..."), ignoring years like 2025/2026 or percentages.
 */
export function extractNumericPromiseFromTheme(theme: string): number | null {
  const clean = (theme || '').trim();
  if (!clean) return null;
  const match = clean.match(
    /(?:^|[\s:(])([2-9]|1[0-2])\s+(passos?|erros?|dicas?|estrat[ée]gias?|pilares?|mitos?|segredos?|formas?|maneiras?|raz[õo]es?|motivos?|sinais?|h[áa]bitos?|regras?|princ[íi]pios?|lic[õo]es|li[çc][õo]es|ferramentas?|exemplos?|atalhos?|m[ée]todos?|t[ée]cnicas?|perguntas?|verdades?|benef[íi]cios?|pontos?)\b/i
  );
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isInteger(n) && n >= 2 && n <= 12 ? n : null;
}

/**
 * Checks whether an image format is natively compatible with the selected platform.
 */
export function isFormatCompatibleWithPlatform(
  platform: PlatformId,
  imageFormat: ImageFormatId
): boolean {
  const isVertical =
    imageFormat === 'stories_vertical' ||
    imageFormat === 'feed_portrait' ||
    imageFormat === 'pinterest_pin';
  const isHorizontal =
    imageFormat === 'google_site_wide' || imageFormat === 'google_discover_landscape';

  switch (platform) {
    case 'tiktok':
    case 'whatsapp':
      return imageFormat === 'stories_vertical' || imageFormat === 'feed_portrait';
    case 'pinterest':
      return imageFormat === 'pinterest_pin' || imageFormat === 'feed_portrait' || imageFormat === 'stories_vertical';
    case 'youtube':
    case 'google':
    case 'website':
      return isHorizontal || imageFormat === 'square';
    case 'instagram':
    case 'facebook':
    case 'threads':
      return isVertical || imageFormat === 'square';
    case 'linkedin':
    case 'x_twitter':
      return true;
    default:
      return true;
  }
}

/**
 * Deterministic, zero-latency heuristic auditor for CarouselBriefing.
 * Evaluates theme specificity, numeric-promise vs slide-count math, platform-format alignment,
 * audience precision, objective-CTA-platform coherence, script model fit, and brand handle.
 */
export function auditBriefingHeuristics(
  briefing: CarouselBriefing
): BriefingHeuristicAuditReport {
  const issues: BriefingHeuristicIssue[] = [];
  const theme = (briefing.theme || '').trim();
  const objective = (briefing.objective || '').trim();
  const tone = (briefing.tone || '').trim();
  const audience = (briefing.targetAudience || '').trim();
  const cta = (briefing.cta || '').trim();
  const handle = (briefing.profileHandle || '').trim();
  const platformSpec = getPlatformSpec(briefing.platform);
  const domain = detectEditorialDomain(theme);
  const promiseNum = extractNumericPromiseFromTheme(theme);

  // 1. Theme quality & Firestore 400-char guard
  if (theme.length < 18) {
    issues.push({
      id: 'theme-too-short',
      dimension: 'tema',
      severity: 'alta',
      title: 'Tema curto ou genérico demais',
      recommendation:
        'Especifique o assunto, o ganho central ou o problema concreto (mínimo 20 caracteres) para evitar carrosséis rasos.',
      autoFixable: false,
    });
  } else if (theme.length > 380) {
    issues.push({
      id: 'theme-too-long',
      dimension: 'tema',
      severity: 'media',
      title: 'Tema próximo ou acima do limite de 400 caracteres',
      recommendation:
        'Sintetize a tese central em 1 frase forte para preservar foco e compatibilidade de salvamento.',
      autoFixable: true,
    });
  }

  // 2. Numeric promise vs slideCount mathematical feasibility
  if (promiseNum !== null) {
    // Delivering N items cleanly needs cover + items + CTA (or compact pairing if N >= 10)
    const minNeeded = Math.min(12, promiseNum + 2);
    if (briefing.slideCount < Math.min(12, promiseNum + 1)) {
      issues.push({
        id: 'numeric-promise-mismatch',
        dimension: 'promessa_numerica',
        severity: 'alta',
        title: `Tema promete ${promiseNum} itens, mas o carrossel tem apenas ${briefing.slideCount} slides`,
        recommendation: `Ajuste para ${minNeeded} slides (capa + ${promiseNum} pontos + CTA) para entregar a promessa sem espremer texto.`,
        autoFixable: true,
      });
    }
  }

  // 3. Platform vs ImageFormat compatibility
  if (!isFormatCompatibleWithPlatform(briefing.platform, briefing.imageFormat)) {
    const recFmt = getImageFormatSpec(platformSpec.recommendedFormat);
    const curFmt = getImageFormatSpec(briefing.imageFormat);
    issues.push({
      id: 'platform-format-mismatch',
      dimension: 'plataforma_formato',
      severity: 'alta',
      title: `Formato "${curFmt.name}" conflita com ${platformSpec.name}`,
      recommendation: `Use "${recFmt.name}" (${recFmt.ratioLabel}) para evitar cortes e maximizar alcance nativo.`,
      autoFixable: true,
    });
  }

  // 4. Target Audience precision
  if (audience.length < 15) {
    issues.push({
      id: 'audience-vague',
      dimension: 'publico',
      severity: 'media',
      title: 'Público-alvo pouco específico',
      recommendation:
        'Defina quem é o leitor, seu nível e dor principal para que o vocabulário e os exemplos acertem em cheio.',
      autoFixable: true,
    });
  }

  // 5. Objective & Tone presence
  if (objective.length < 15) {
    issues.push({
      id: 'objective-missing',
      dimension: 'objetivo_cta',
      severity: 'media',
      title: 'Objetivo estratégico indefinido',
      recommendation:
        'Defina a métrica prioritária (salvamentos, autoridade, leads ou conversão) para guiar o arco narrativo.',
      autoFixable: true,
    });
  }
  if (tone.length < 10) {
    issues.push({
      id: 'tone-missing',
      dimension: 'tema',
      severity: 'leve',
      title: 'Tom de voz ausente ou muito curto',
      recommendation:
        'Defina 2 a 3 adjetivos de voz (ex.: didático, confiante e prático) para consistência editorial.',
      autoFixable: true,
    });
  }

  // 6. CTA presence & platform-native coherence (avoid "link na bio" on WhatsApp/LinkedIn/Website/YouTube)
  const ctaNorm = cta
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (cta.length < 12) {
    issues.push({
      id: 'cta-missing',
      dimension: 'objetivo_cta',
      severity: 'media',
      title: 'Chamada para ação (CTA) fraca ou vazia',
      recommendation:
        'Feche o último slide com uma única ação clara e de baixo atrito adaptada à plataforma.',
      autoFixable: true,
    });
  } else if (
    /\blink da bio\b|\blink na bio\b/.test(ctaNorm) &&
    (briefing.platform === 'whatsapp' ||
      briefing.platform === 'linkedin' ||
      briefing.platform === 'youtube' ||
      briefing.platform === 'website' ||
      briefing.platform === 'google')
  ) {
    issues.push({
      id: 'cta-platform-friction',
      dimension: 'objetivo_cta',
      severity: 'media',
      title: `CTA menciona "link na bio", mas o canal é ${platformSpec.name}`,
      recommendation:
        'Adapte a CTA para a ação nativa do canal (ex.: responder no WhatsApp, 1º comentário no LinkedIn ou botão na página).',
      autoFixable: true,
    });
  }

  // 7. Script model fit against numeric/myth themes
  const themeNorm = theme
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (
    /\b(mitos?|verdades?|mentiras?|erros?)\b/.test(themeNorm) &&
    briefing.scriptModel !== 'myth_vs_truth' &&
    briefing.scriptModel !== 'problem_agitate_solve'
  ) {
    issues.push({
      id: 'script-model-myth-fit',
      dimension: 'roteiro',
      severity: 'leve',
      title: 'Roteiro pode ser ainda mais aderente ao tema de mitos/erros',
      recommendation:
        'O modelo "Mito vs. Verdade" potencializa retenção e comentários em temas de quebra de crença.',
      autoFixable: true,
    });
  } else if (
    promiseNum !== null &&
    /\b(passos?|guia|tutorial|como)\b/.test(themeNorm) &&
    briefing.scriptModel !== 'step_by_step_tutorial' &&
    briefing.scriptModel !== 'listicle_authority'
  ) {
    issues.push({
      id: 'script-model-list-fit',
      dimension: 'roteiro',
      severity: 'leve',
      title: 'Tema numerado combina melhor com Tutorial Passo a Passo ou Lista de Autoridade',
      recommendation:
        'Ajuste o modelo narrativo para entregar cada passo com clareza escaneável.',
      autoFixable: true,
    });
  }

  // 8. Signature handle
  if (!handle) {
    issues.push({
      id: 'handle-missing',
      dimension: 'assinatura',
      severity: 'leve',
      title: 'Assinatura @perfil ou site em branco',
      recommendation:
        'Inclua seu @ ou domínio para reforçar autoria quando o carrossel for salvo ou compartilhado.',
      autoFixable: false,
    });
  }

  const penalty = issues.reduce(
    (sum, i) => sum + (i.severity === 'alta' ? 20 : i.severity === 'media' ? 11 : 5),
    0
  );
  const score = Math.max(25, Math.min(100, 100 - penalty));
  const readinessLabel =
    score >= 88
      ? 'Pronto para Nível 100'
      : score >= 68
      ? 'Bom — Ajustes Recomendados'
      : 'Precisa de Refino';

  const minRec = promiseNum ? Math.min(12, Math.max(4, promiseNum + 2)) : Math.max(4, platformSpec.recommendedSlides - 1);
  const maxRec = promiseNum ? Math.min(12, Math.max(minRec, promiseNum + 2)) : Math.min(10, platformSpec.recommendedSlides + 2);

  return {
    score,
    readinessLabel,
    domainLabel: domain.domainLabel,
    extractedPromiseNumber: promiseNum,
    recommendedSlideRange: { min: minRec, max: maxRec },
    issues,
    autoFixableCount: issues.filter((i) => i.autoFixable).length,
  };
}

/**
 * Deterministic 1-click briefing calibrator: repairs format-platform conflicts,
 * numeric-promise slide counts, missing objective/tone/audience/CTA, platform-native CTA friction,
 * theme max length, and narrative model alignment without losing user intent.
 */
export function autoCalibrateBriefingHeuristics(
  briefing: CarouselBriefing
): CarouselBriefing {
  const next: CarouselBriefing = { ...briefing };
  const platformSpec = getPlatformSpec(next.platform);
  const strategyPack = buildContextualStrategyPresets(next);

  // 1. Clamp theme safely under Firestore's 400-char ceiling
  if (next.theme.trim().length > 380) {
    next.theme = next.theme.trim().slice(0, 377).trimEnd() + '...';
  }

  // 2. Fix numeric promise vs slideCount
  const promiseNum = extractNumericPromiseFromTheme(next.theme);
  if (promiseNum !== null && next.slideCount < Math.min(12, promiseNum + 1)) {
    next.slideCount = Math.min(12, promiseNum + 2);
  }

  // 3. Fix platform-format conflict
  if (!isFormatCompatibleWithPlatform(next.platform, next.imageFormat)) {
    next.imageFormat = platformSpec.recommendedFormat;
  }

  // 4. Fill weak objective/tone/audience/CTA using theme-coherent contextual strategy pack
  if (next.objective.trim().length < 15 && strategyPack.objectives[0]) {
    next.objective = strategyPack.objectives[0].value;
  }
  if (next.tone.trim().length < 10 && strategyPack.tones[0]) {
    next.tone = strategyPack.tones[0].value;
  }
  if (next.targetAudience.trim().length < 15 && strategyPack.audiences[0]) {
    next.targetAudience = strategyPack.audiences[0].value;
  }

  const ctaNorm = next.cta
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const hasBioFriction =
    /\blink da bio\b|\blink na bio\b/.test(ctaNorm) &&
    (next.platform === 'whatsapp' ||
      next.platform === 'linkedin' ||
      next.platform === 'youtube' ||
      next.platform === 'website' ||
      next.platform === 'google');

  if ((next.cta.trim().length < 12 || hasBioFriction) && strategyPack.ctas[0]) {
    next.cta = strategyPack.ctas[0].value;
  }

  // 5. Align scriptModel when clearly matched
  const themeNorm = next.theme
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (
    /\b(mitos?|verdades?|mentiras?|erros?)\b/.test(themeNorm) &&
    next.scriptModel !== 'myth_vs_truth' &&
    next.scriptModel !== 'problem_agitate_solve'
  ) {
    next.scriptModel = 'myth_vs_truth';
  } else if (
    promiseNum !== null &&
    /\b(passos?|guia|tutorial|como)\b/.test(themeNorm) &&
    next.scriptModel !== 'step_by_step_tutorial' &&
    next.scriptModel !== 'listicle_authority'
  ) {
    next.scriptModel = 'step_by_step_tutorial';
  }

  return next;
}

/**
 * Generates an interactive slide-by-slide narrative blueprint preview matching
 * the chosen scriptModel and slideCount so the user sees the exact pacing BEFORE generating slides.
 */
export function buildNarrativeBlueprintPreview(
  briefing: CarouselBriefing
): NarrativeSlideBlueprintItem[] {
  const count = Math.max(2, Math.min(12, Math.round(briefing.slideCount || 6)));
  const model = briefing.scriptModel;
  const items: NarrativeSlideBlueprintItem[] = [];

  for (let i = 1; i <= count; i++) {
    if (i === 1) {
      items.push({
        slideNumber: 1,
        role: 'Capa Magnética (Gancho)',
        goal: 'Travar a rolagem com promessa concreta, curiosidade aberta ou quebra de padrão.',
        wordBudget: '6–11 palavras',
      });
      continue;
    }

    if (i === count) {
      items.push({
        slideNumber: count,
        role: 'Fechamento & CTA',
        goal: 'Síntese memorável + uma única chamada para ação clara e sem atrito.',
        wordBudget: '12–22 palavras',
      });
      continue;
    }

    const bodyIndex = i - 1;
    const totalBody = Math.max(1, count - 2);
    const ratio = bodyIndex / totalBody;

    if (model === 'aida_conversion') {
      if (ratio <= 0.34) {
        items.push({
          slideNumber: i,
          role: 'Interesse & Contexto',
          goal: 'Aprofundar o cenário real do público e abrir a tensão que prende leitura.',
          wordBudget: '18–30 palavras',
        });
      } else if (ratio <= 0.72) {
        items.push({
          slideNumber: i,
          role: 'Desejo & Prova Prática',
          goal: 'Mostrar o mecanismo, benefício tangível ou comparação antes vs. depois.',
          wordBudget: '18–30 palavras',
        });
      } else {
        items.push({
          slideNumber: i,
          role: 'Quebra de Objeção',
          goal: 'Remover o principal receio do leitor preparando a transição para a ação.',
          wordBudget: '16–26 palavras',
        });
      }
    } else if (model === 'problem_agitate_solve') {
      if (ratio <= 0.35) {
        items.push({
          slideNumber: i,
          role: 'Diagnóstico do Problema',
          goal: 'Nomear o erro invisível com precisão cirúrgica para gerar identificação imediata.',
          wordBudget: '18–28 palavras',
        });
      } else if (ratio <= 0.65) {
        items.push({
          slideNumber: i,
          role: 'Custo de Não Agir',
          goal: 'Tornar palpável a perda de tempo, dinheiro ou energia do método antigo.',
          wordBudget: '16–28 palavras',
        });
      } else {
        items.push({
          slideNumber: i,
          role: 'Solução Aplicável',
          goal: 'Entregar o ajuste concreto que resolve a dor com clareza imediata.',
          wordBudget: '18–30 palavras',
        });
      }
    } else if (model === 'myth_vs_truth') {
      items.push({
        slideNumber: i,
        role: `Mito vs. Verdade #${bodyIndex}`,
        goal: 'Contrastar uma crença popular equivocada com a prática validada no campo.',
        wordBudget: '18–30 palavras',
      });
    } else if (model === 'storytelling_hero') {
      if (ratio <= 0.35) {
        items.push({
          slideNumber: i,
          role: 'Cenário & Conflito',
          goal: 'Apresentar o ponto de partida real e o obstáculo que parecia travar o resultado.',
          wordBudget: '18–32 palavras',
        });
      } else if (ratio <= 0.7) {
        items.push({
          slideNumber: i,
          role: 'Ponto de Virada',
          goal: 'Revelar o insight decisivo e a mudança de estratégia que destravou o jogo.',
          wordBudget: '18–30 palavras',
        });
      } else {
        items.push({
          slideNumber: i,
          role: 'Lição Transferível',
          goal: 'Traduzir a história em um princípio prático que o leitor aplica hoje.',
          wordBudget: '16–26 palavras',
        });
      }
    } else if (model === 'listicle_authority') {
      items.push({
        slideNumber: i,
        role: `Ponto de Autoridade #${bodyIndex}`,
        goal: 'Entregar uma ideia autônoma, acionável e salvável com exemplo concreto.',
        wordBudget: '16–28 palavras',
      });
    } else {
      // step_by_step_tutorial
      items.push({
        slideNumber: i,
        role: `Passo ${bodyIndex} do Método`,
        goal: 'Instrução objetiva e sequencial que leva o leitor da teoria à execução prática.',
        wordBudget: '16–28 palavras',
      });
    }
  }

  return items;
}

/**
 * Curated, high-craft multi-niche executive briefing templates (1-click launchpad).
 */
export const BRIEFING_PRO_TEMPLATES: BriefingProTemplate[] = [
  {
    id: 'tpl-saas-ia',
    name: 'Lançamento SaaS & IA',
    sector: 'Tech & Produto',
    funnelStage: 'fundo_conversao',
    summary: 'Antes vs. depois focado em economia de horas e ativação de teste gratuito.',
    patch: {
      theme: '5 Fluxos com IA para Economizar 10 Horas por Semana sem Aumentar sua Equipe',
      platform: 'instagram',
      imageFormat: 'feed_portrait',
      slideCount: 7,
      objective: 'Gerar testes gratuitos qualificados e alto volume de salvamentos demonstrando ganho imediato de produtividade',
      tone: 'Didático, confiante, analítico e direto ao ponto',
      targetAudience: 'Empreendedores, gestores e profissionais digitais que perdem horas em tarefas operacionais manuais',
      cta: 'Comente "FLUXO" para receber o link de acesso gratuito e o checklist no seu Direct',
      scriptModel: 'step_by_step_tutorial',
      visualStyle: 'editorial_dark',
    },
  },
  {
    id: 'tpl-saude-clinica',
    name: 'Saúde & Clínica Ética',
    sector: 'Medicina & Bem-Estar',
    funnelStage: 'meio_autoridade',
    summary: 'Desmistificação científica acolhedora respeitando comunicação ética de saúde.',
    patch: {
      theme: '4 Sinais Silenciosos de que seu Sono Está Sabotando sua Energia e Imunidade',
      platform: 'instagram',
      imageFormat: 'feed_portrait',
      slideCount: 6,
      objective: 'Construir autoridade científica acessível e gerar salvamentos e mensagens para avaliação individualizada',
      tone: 'Acolhedor, claro, embasado em evidências e sem terrorismo',
      targetAudience: 'Adultos de 28 a 55 anos com rotina intensa que acordam cansados mesmo dormindo horas suficientes',
      cta: 'Salve este guia para revisar sua rotina noturna e envie no Direct se quiser agendar sua avaliação',
      scriptModel: 'myth_vs_truth',
      visualStyle: 'minimal_clean',
    },
  },
  {
    id: 'tpl-financas-b2b',
    name: 'Autoridade B2B & Finanças',
    sector: 'Negócios & LinkedIn',
    funnelStage: 'meio_autoridade',
    summary: 'Análise executiva de margem e previsibilidade para decisores no LinkedIn.',
    patch: {
      theme: '3 Vazamentos Invisíveis de Margem que Travam o Lucro de Empresas que Faturam Bem',
      platform: 'linkedin',
      imageFormat: 'feed_portrait',
      slideCount: 6,
      objective: 'Posicionar autoridade executiva B2B e atrair reuniões de diagnóstico com sócios e diretores',
      tone: 'Estratégico, executivo, lúcido e orientado a números reais',
      targetAudience: 'Sócios, CEOs e diretores financeiros de PMEs que crescem em faturamento mas sentem pressão no caixa',
      cta: 'Salve esta análise para revisar com seu financeiro e acesse o diagnóstico completo no primeiro comentário',
      scriptModel: 'problem_agitate_solve',
      visualStyle: 'high_contrast_monolith',
    },
  },
  {
    id: 'tpl-educacao-mentoria',
    name: 'Método & Mentoria',
    sector: 'Educação & Livros',
    funnelStage: 'topo_descoberta',
    summary: 'Guia didático altamente salvável que demonstra domínio do método antes da oferta.',
    patch: {
      theme: 'O Método em 5 Etapas para Estudar 30 Minutos por Dia e Reter 3x Mais Conteúdo',
      platform: 'instagram',
      imageFormat: 'feed_portrait',
      slideCount: 7,
      objective: 'Maximizar salvamentos como material de revisão e captar inscritos para aula aberta',
      tone: 'Mentor experiente, didático, encorajador e estruturado',
      targetAudience: 'Estudantes, concurseiros e profissionais com pouco tempo que querem aprender com método comprovado',
      cta: 'Salve este mapa de estudo agora e comente "METODO" para receber o plano semanal gratuito',
      scriptModel: 'step_by_step_tutorial',
      visualStyle: 'magazine_serif',
    },
  },
  {
    id: 'tpl-arquitetura-luxo',
    name: 'Arquitetura & Alto Padrão',
    sector: 'Interiores & Luxo',
    funnelStage: 'meio_autoridade',
    summary: 'Luxo silencioso com foco em materialidade, percepção de valor e clientes premium.',
    patch: {
      theme: '4 Decisões de Iluminação e Materialidade que Elevam o Padrão de Qualquer Ambiente',
      platform: 'pinterest',
      imageFormat: 'pinterest_pin',
      slideCount: 6,
      objective: 'Atrair clientes de alto padrão e gerar salvamentos como referência estética de projeto',
      tone: 'Editorial sofisticado, sereno, sensorial e arquitetônico',
      targetAudience: 'Proprietários e famílias que planejam reformar ou construir imóveis de alto padrão com assinatura autoral',
      cta: 'Salve este pin na sua pasta de referências e clique em Visitar para conhecer nosso portfólio completo',
      scriptModel: 'listicle_authority',
      visualStyle: 'luxury_minimal_quiet',
    },
  },
  {
    id: 'tpl-fe-devocional',
    name: 'Devocional & App Bíblico',
    sector: 'Fé & Comunidade',
    funnelStage: 'topo_descoberta',
    summary: 'Rotina devocional prática de alto compartilhamento em células, famílias e WhatsApp.',
    patch: {
      theme: '5 Passos Simples para Criar Constância na Leitura Bíblica Mesmo na Rotina Corrida',
      platform: 'whatsapp',
      imageFormat: 'stories_vertical',
      slideCount: 7,
      objective: 'Gerar compartilhamentos em grupos e células e ativar novos usuários em planos guiados de leitura',
      tone: 'Acolhedor, claro, respeitoso e encorajador',
      targetAudience: 'Jovens e adultos cristãos que desejam manter constância diária nas Escrituras com planos práticos',
      cta: 'Encaminhe para quem precisa desta palavra hoje e responda esta mensagem para receber o plano de 7 dias',
      scriptModel: 'step_by_step_tutorial',
      visualStyle: 'magazine_serif',
    },
  },
];

/**
 * Deterministic fallback & normalizer for AI Briefing Architect outputs.
 * Guarantees safe Firestore-compatible Briefing fields (exact keys, theme <= 400 chars, valid enums).
 */
export function normalizeBriefingArchitectResult(
  raw: Record<string, any> | null | undefined,
  rawIdea: string,
  currentBriefing: CarouselBriefing,
  source: 'gemini' | 'heuristic_engine' = 'gemini',
  modelUsed?: string
): BriefingArchitectResult {
  const cleanIdea = (rawIdea || currentBriefing.theme || 'Estratégia Editorial Digital').trim();
  const domain = detectEditorialDomain(cleanIdea);
  const pack = buildContextualStrategyPresets({ ...currentBriefing, theme: cleanIdea });

  const rawPatch = (raw?.recommendedPatch && typeof raw.recommendedPatch === 'object'
    ? raw.recommendedPatch
    : {}) as Record<string, any>;

  const safePlatform: PlatformId = VALID_PLATFORM_IDS.has(rawPatch.platform)
    ? rawPatch.platform
    : currentBriefing.platform;
  const platSpec = getPlatformSpec(safePlatform);

  const safeFormat: ImageFormatId =
    VALID_FORMAT_IDS.has(rawPatch.imageFormat) &&
    isFormatCompatibleWithPlatform(safePlatform, rawPatch.imageFormat)
      ? rawPatch.imageFormat
      : platSpec.recommendedFormat;

  const safeTheme = (
    typeof rawPatch.theme === 'string' && rawPatch.theme.trim().length >= 10
      ? rawPatch.theme.trim()
      : cleanIdea
  ).slice(0, 380);

  const promiseNum = extractNumericPromiseFromTheme(safeTheme);
  const rawSlideCount = Number(rawPatch.slideCount);
  const baseSlideCount = Number.isFinite(rawSlideCount)
    ? Math.max(2, Math.min(12, Math.round(rawSlideCount)))
    : platSpec.recommendedSlides;
  const safeSlideCount =
    promiseNum !== null ? Math.max(baseSlideCount, Math.min(12, promiseNum + 2)) : baseSlideCount;

  const safeScriptModel: ScriptModelId = VALID_SCRIPT_MODELS.has(rawPatch.scriptModel)
    ? rawPatch.scriptModel
    : currentBriefing.scriptModel;

  const safeVisualStyle: VisualStyleId = VALID_VISUAL_STYLES.has(rawPatch.visualStyle)
    ? rawPatch.visualStyle
    : currentBriefing.visualStyle;

  const safePaletteId =
    typeof rawPatch.paletteId === 'string' && VALID_PALETTE_IDS.has(rawPatch.paletteId)
      ? rawPatch.paletteId
      : currentBriefing.paletteId;

  const recommendedPatch: Partial<CarouselBriefing> = {
    theme: safeTheme,
    platform: safePlatform,
    imageFormat: safeFormat,
    slideCount: safeSlideCount,
    objective:
      typeof rawPatch.objective === 'string' && rawPatch.objective.trim().length >= 8
        ? rawPatch.objective.trim().slice(0, 260)
        : pack.objectives[0]?.value || currentBriefing.objective,
    tone:
      typeof rawPatch.tone === 'string' && rawPatch.tone.trim().length >= 6
        ? rawPatch.tone.trim().slice(0, 200)
        : pack.tones[0]?.value || currentBriefing.tone,
    targetAudience:
      typeof rawPatch.targetAudience === 'string' && rawPatch.targetAudience.trim().length >= 8
        ? rawPatch.targetAudience.trim().slice(0, 260)
        : pack.audiences[0]?.value || currentBriefing.targetAudience,
    cta:
      typeof rawPatch.cta === 'string' && rawPatch.cta.trim().length >= 8
        ? rawPatch.cta.trim().slice(0, 240)
        : pack.ctas[0]?.value || currentBriefing.cta,
    scriptModel: safeScriptModel,
    visualStyle: safeVisualStyle,
    paletteId: safePaletteId,
  };

  const toStringList = (val: unknown, fallback: string[], max = 4): string[] => {
    if (!Array.isArray(val)) return fallback;
    const cleaned = val
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 2)
      .map((x) => x.trim().slice(0, 160))
      .slice(0, max);
    return cleaned.length > 0 ? cleaned : fallback;
  };

  const defaultAngles: BriefingAngleOption[] = [
    {
      id: 'A',
      label: 'Autoridade & Salvamentos',
      angleType: 'autoridade',
      theme: safeTheme,
      objective: pack.objectives[1]?.value || recommendedPatch.objective || '',
      tone: pack.tones[0]?.value || recommendedPatch.tone || '',
      targetAudience: pack.audiences[0]?.value || recommendedPatch.targetAudience || '',
      cta: pack.ctas[2]?.value || pack.ctas[0]?.value || '',
      scriptModel: 'listicle_authority',
      recommendedSlides: safeSlideCount,
      hookPreview: `O que quase ninguém mostra sobre ${safeTheme.slice(0, 60)}`,
      rationale: 'Maximiza retenção, salvamentos e percepção de especialista no segmento.',
    },
    {
      id: 'B',
      label: 'Guia Prático Aplicável',
      angleType: 'pratico',
      theme: `Guia Prático: ${safeTheme}`.slice(0, 380),
      objective: pack.objectives[0]?.value || recommendedPatch.objective || '',
      tone: pack.tones[1]?.value || recommendedPatch.tone || '',
      targetAudience: pack.audiences[1]?.value || pack.audiences[0]?.value || '',
      cta: pack.ctas[0]?.value || '',
      scriptModel: 'step_by_step_tutorial',
      recommendedSlides: Math.min(12, Math.max(6, safeSlideCount)),
      hookPreview: `Passo a passo direto para aplicar hoje sem complicação`,
      rationale: 'Entrega clareza acionável do slide 2 ao último com alta taxa de reenvio.',
    },
    {
      id: 'C',
      label: 'Quebra de Objeção & Conversão',
      angleType: 'conversao',
      theme: `Por que o método comum falha em ${safeTheme.slice(0, 85)} (e como corrigir)`.slice(0, 380),
      objective: pack.objectives[0]?.value || recommendedPatch.objective || '',
      tone: pack.tones[2]?.value || recommendedPatch.tone || '',
      targetAudience: pack.audiences[0]?.value || recommendedPatch.targetAudience || '',
      cta: pack.ctas[1]?.value || pack.ctas[0]?.value || '',
      scriptModel: 'problem_agitate_solve',
      recommendedSlides: Math.max(5, Math.min(8, safeSlideCount)),
      hookPreview: `O erro silencioso que trava seus resultados antes mesmo de começar`,
      rationale: 'Usa contraste de dor e mecanismo claro para acelerar cliques e mensagens diretas.',
    },
  ];

  const rawAngles = Array.isArray(raw?.angles) ? raw.angles : [];
  const angleIds: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];
  const angles: BriefingAngleOption[] = angleIds.map((id, idx) => {
    const item = rawAngles[idx];
    const fb = defaultAngles[idx];
    if (!item || typeof item !== 'object') return fb;
    const angleType =
      item.angleType === 'autoridade' ||
      item.angleType === 'pratico' ||
      item.angleType === 'conversao'
        ? item.angleType
        : fb.angleType;
    return {
      id,
      label:
        typeof item.label === 'string' && item.label.trim()
          ? item.label.trim().slice(0, 60)
          : fb.label,
      angleType,
      theme:
        typeof item.theme === 'string' && item.theme.trim().length >= 10
          ? item.theme.trim().slice(0, 380)
          : fb.theme,
      objective:
        typeof item.objective === 'string' && item.objective.trim()
          ? item.objective.trim().slice(0, 240)
          : fb.objective,
      tone:
        typeof item.tone === 'string' && item.tone.trim()
          ? item.tone.trim().slice(0, 180)
          : fb.tone,
      targetAudience:
        typeof item.targetAudience === 'string' && item.targetAudience.trim()
          ? item.targetAudience.trim().slice(0, 240)
          : fb.targetAudience,
      cta:
        typeof item.cta === 'string' && item.cta.trim()
          ? item.cta.trim().slice(0, 220)
          : fb.cta,
      scriptModel: VALID_SCRIPT_MODELS.has(item.scriptModel)
        ? item.scriptModel
        : fb.scriptModel,
      recommendedSlides: Number.isFinite(Number(item.recommendedSlides))
        ? Math.max(3, Math.min(12, Math.round(Number(item.recommendedSlides))))
        : fb.recommendedSlides,
      hookPreview:
        typeof item.hookPreview === 'string' && item.hookPreview.trim()
          ? item.hookPreview.trim().slice(0, 140)
          : fb.hookPreview,
      rationale:
        typeof item.rationale === 'string' && item.rationale.trim()
          ? item.rationale.trim().slice(0, 180)
          : fb.rationale,
    };
  });

  const rawFunnel = raw?.funnelStage;
  const funnelStage: BriefingFunnelStage =
    rawFunnel === 'topo_descoberta' ||
    rawFunnel === 'meio_autoridade' ||
    rawFunnel === 'fundo_conversao'
      ? rawFunnel
      : 'meio_autoridade';

  return {
    source,
    ...(modelUsed ? { modelUsed } : {}),
    domainLabel:
      typeof raw?.domainLabel === 'string' && raw.domainLabel.trim()
        ? raw.domainLabel.trim().slice(0, 60)
        : domain.domainLabel,
    funnelStage,
    coreTension:
      typeof raw?.coreTension === 'string' && raw.coreTension.trim()
        ? raw.coreTension.trim().slice(0, 220)
        : `Transformar "${safeTheme.slice(0, 90)}" em um carrossel escaneável, memorável e orientado à ação.`,
    audiencePainPoints: toStringList(raw?.audiencePainPoints, [
      'Excesso de informação genérica sem passo a passo aplicável',
      'Falta de tempo para filtrar o que realmente gera resultado',
      'Tentativas anteriores sem método claro ou previsibilidade',
    ]),
    desiredOutcomes: toStringList(raw?.desiredOutcomes, [
      'Clareza imediata para agir ainda hoje com segurança',
      'Economia de tempo usando um método validado',
      'Resultado concreto visível já nos primeiros passos',
    ]),
    proofAngles: toStringList(raw?.proofAngles, [
      'Comparação prática entre abordagem amadora vs. estruturada',
      'Checklist objetivo de execução em etapas curtas',
    ]),
    bannedCliches: toStringList(raw?.bannedCliches, [
      'Promessas milagrosas ou "segredo infalível"',
      'Aberturas genéricas como "No mundo de hoje..." ou "Você sabia?"',
    ]),
    recommendedPatch,
    angles,
    executiveSummary:
      typeof raw?.executiveSummary === 'string' && raw.executiveSummary.trim()
        ? raw.executiveSummary.trim().slice(0, 320)
        : `Briefing estruturado para ${platSpec.name} (${safeSlideCount} slides) no segmento ${domain.domainLabel}, com 3 ângulos estratégicos prontos para aplicação.`,
  };
}

/**
 * Exports a clean, shareable Executive Briefing in Markdown format
 * (ideal for client approval, team alignment, or documentation).
 */
export function exportExecutiveBriefingMarkdown(
  briefing: CarouselBriefing,
  architect?: BriefingArchitectResult | null,
  cognitiveMatrix?: CognitiveReasoningMatrix | null
): string {
  const plat = getPlatformSpec(briefing.platform);
  const fmt = getImageFormatSpec(briefing.imageFormat);
  const scriptSpec = SCRIPT_MODELS.find((m) => m.id === briefing.scriptModel);
  const audit = auditBriefingHeuristics(briefing);
  const blueprint = buildNarrativeBlueprintPreview(briefing);

  const lines: string[] = [
    `# Briefing Estratégico de Carrossel`,
    ``,
    `- **Tema:** ${briefing.theme || '(não definido)'}`,
    `- **Segmento:** ${architect?.domainLabel || audit.domainLabel}`,
    `- **Canal & Formato:** ${plat.name} · ${fmt.name} (${fmt.ratioLabel})`,
    `- **Estrutura:** ${briefing.slideCount} slides · ${scriptSpec?.name || briefing.scriptModel}`,
    `- **Objetivo:** ${briefing.objective || '(não definido)'}`,
    `- **Público-alvo:** ${briefing.targetAudience || '(não definido)'}`,
    `- **Tom de voz:** ${briefing.tone || '(não definido)'}`,
    `- **CTA:** ${briefing.cta || '(não definido)'}`,
    `- **Assinatura:** ${briefing.profileHandle || '(não definida)'}`,
    `- **Prontidão Heurística:** ${audit.score}/100 (${audit.readinessLabel})`,
  ];

  if (cognitiveMatrix) {
    lines.push(
      ``,
      `## Matriz Cognitiva Multicamadas (${cognitiveMatrix.focusLabel})`,
      `- **Sincronização:** ${cognitiveMatrix.autoSyncSummary}`
    );
    for (const layer of cognitiveMatrix.layers) {
      lines.push(`- **${layer.title}:** ${layer.directive}`);
    }
  }

  if (architect) {
    lines.push(
      ``,
      `## Inteligência Estratégica`,
      `- **Tensão Central:** ${architect.coreTension}`,
      `- **Dores Mapeadas:** ${architect.audiencePainPoints.join(' | ')}`,
      `- **Desejos / Ganhos:** ${architect.desiredOutcomes.join(' | ')}`,
      `- **Clichês Bloqueados:** ${architect.bannedCliches.join(' | ')}`
    );
  }

  lines.push(``, `## Arquitetura Narrativa Prevista (${blueprint.length} Slides)`);
  for (const item of blueprint) {
    lines.push(
      `${item.slideNumber}. **${item.role}** (${item.wordBudget}): ${item.goal}`
    );
  }

  return lines.join('\n');
}
