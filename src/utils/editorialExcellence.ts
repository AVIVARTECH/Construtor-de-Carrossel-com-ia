import type { CarouselBriefing, GeneratedCarouselResult, SlideItem } from './carouselLogic.ts';
import type { CarouselDecisionReport } from './decisionLogic.ts';

export type ScannabilityStatus = 'ideal' | 'enxugar' | 'muito_curto';

export interface SlideHeuristicDiagnostic {
  slideNumber: number;
  headlineWords: number;
  bodyWords: number;
  readingSeconds: number;
  scannabilityStatus: ScannabilityStatus;
  issues: string[];
  passedExcellence: boolean;
}

export interface CarouselHeuristicAnalysis {
  scoreEstimate: number;
  hasWeakCoverPattern: boolean;
  hasGenericFinalSlide: boolean;
  hasPromiseMismatch: boolean;
  promisedCount: number | null;
  clicheCount: number;
  avgBodyWords: number;
  slides: SlideHeuristicDiagnostic[];
  priorityFixes: string[];
}

export interface CarouselQualityMeta {
  passesExecuted: number;
  initialScorePercent: number | null;
  finalScorePercent: number | null;
  upgradedFromDraft: boolean;
  weakestSlidePercent: number | null;
  passedChecksCount: number | null;
  totalChecksCount: number | null;
}

export interface HookAlternative {
  angle: string;
  headline: string;
  body: string;
}

export interface EvaluatedCarouselCandidate {
  result: GeneratedCarouselResult;
  report: CarouselDecisionReport;
  passNumber: number;
}

const GENERIC_CLICHE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\belimine o ru[ií]do\b/i, label: 'Clichê genérico ("elimine o ruído")' },
  { pattern: /\bconstrua percep[cç][aã]o de valor\b/i, label: 'Clichê genérico ("percepção de valor")' },
  { pattern: /\bmultiplique seus pontos de contato\b/i, label: 'Clichê genérico ("pontos de contato")' },
  { pattern: /\bsistematize reuni[oõ]es e fluxos\b/i, label: 'Título abstrato ("sistematize reuniões e fluxos")' },
  { pattern: /\bautomatize o planejamento de conte[uú]do\b/i, label: 'Título abstrato ("automatize o planejamento")' },
  { pattern: /\bdelegue a triagem e resumo\b/i, label: 'Título abstrato ("delegue a triagem")' },
  { pattern: /\bsalve agora e aplique hoje mesmo\b/i, label: 'CTA genérico no slide final ("salve agora e aplique hoje mesmo")' },
  { pattern: /\bobjetivo\s*:/i, label: 'Rótulo literal de briefing ("Objetivo:") exposto no slide' },
  { pattern: /\bp[uú]blico(?:-alvo)?\s*:/i, label: 'Rótulo literal de briefing ("Público:") exposto no slide' },
  { pattern: /\bresultados reais com clareza\b/i, label: 'Promessa vaga ("resultados reais com clareza")' },
];

const WEAK_COVER_PATTERNS: RegExp[] = [
  /^como\s+(dobrar|aumentar|melhorar|estudar|fazer|usar)\b/i,
  /^dicas\s+de\b/i,
  /^tudo\s+sobre\b/i,
  /^guia\s+completo\s+de\b/i,
];

const GENERIC_FINAL_HEADLINE_PATTERNS: RegExp[] = [
  /^salve\s+(agora|este|esse)\b/i,
  /^gostou\s+do\s+conte[uú]do/i,
  /^pr[oó]ximo\s+passo$/i,
  /^conclus[aã]o$/i,
  /^obrigado\b/i,
];

export function countWords(text: string | undefined | null): number {
  if (!text || typeof text !== 'string') return 0;
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

export function extractPromisedNumberFromText(text: string | undefined | null): number | null {
  if (!text || typeof text !== 'string') return null;
  const match = /\b([3-9]|1[0-2])\s+(estrat[eé]gias?|passos?|dicas?|sistemas?|erros?|pilares?|segredos?|rotinas?|m[eé]todos?|h[aá]bitos?|formas?|ferramentas?|t[aá]ticas?)\b/i.exec(
    text
  );
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Performs deterministic editorial & UX-writing heuristic inspection on all slides:
 * checks mobile scannability, hook punch, clichés, narrative promise coherence, and final-slide conversion mastery.
 */
export function analyzeCarouselHeuristics(
  briefing: CarouselBriefing,
  slides: SlideItem[]
): CarouselHeuristicAnalysis {
  const priorityFixes: string[] = [];
  let clicheCount = 0;
  let hasWeakCoverPattern = false;
  let hasGenericFinalSlide = false;
  let totalBodyWords = 0;

  const promisedCount =
    extractPromisedNumberFromText(slides[0]?.headline) ??
    extractPromisedNumberFromText(slides[0]?.body) ??
    extractPromisedNumberFromText(briefing.theme);

  const slideDiagnostics: SlideHeuristicDiagnostic[] = slides.map((slide, idx) => {
    const isCover = idx === 0;
    const isFinal = idx === slides.length - 1 && slides.length > 1;
    const headlineWords = countWords(slide.headline);
    const bodyWords = countWords(slide.body);
    totalBodyWords += bodyWords;
    const readingSeconds = Math.max(1, Math.round(((headlineWords + bodyWords) / 3.4) * 10) / 10);
    const issues: string[] = [];

    let scannabilityStatus: ScannabilityStatus = 'ideal';
    if (bodyWords > 21 || headlineWords > 10) {
      scannabilityStatus = 'enxugar';
      if (headlineWords > 10) {
        issues.push(`Título longo (${headlineWords} palavras; ideal 4–9 para leitura mobile imediata).`);
      }
      if (bodyWords > 21) {
        issues.push(`Texto de apoio denso (${bodyWords} palavras; ideal 10–18 palavras enxutas).`);
      }
    } else if (bodyWords < 7) {
      scannabilityStatus = 'muito_curto';
      issues.push(`Texto de apoio curto demais (${bodyWords} palavras; falta mecanismo concreto ou benefício).`);
    }

    const combined = `${slide.kicker} ${slide.headline} ${slide.body}`;
    for (const rule of GENERIC_CLICHE_PATTERNS) {
      if (rule.pattern.test(combined)) {
        clicheCount += 1;
        issues.push(rule.label);
      }
    }

    if (!isCover && !isFinal && /\b0?\d\s*(?:&|\+|e)\s*0?\d\b/i.test(slide.kicker)) {
      issues.push(
        'Dois tópicos espremidos no mesmo slide (ex.: "04 & 05") derrubam a clareza e a nota do slide; entregue EXATAMENTE 1 mecanismo forte por slide.'
      );
    }

    if (isCover) {
      if (WEAK_COVER_PATTERNS.some((rx) => rx.test(slide.headline.trim()))) {
        hasWeakCoverPattern = true;
        issues.push(
          'Gancho da capa usa abertura previsível ("Como..."/"Dicas de..."); troque por contraste forte, número concreto ou quebra de padrão.'
        );
      }
      const hasSpecificAnchor = /\d|[?!—:]/.test(slide.headline);
      if (!hasSpecificAnchor && headlineWords > 7) {
        issues.push('Capa sem âncora visual (número, contraste ou pergunta provocativa) para travar a rolagem.');
      }
    }

    if (isFinal) {
      if (GENERIC_FINAL_HEADLINE_PATTERNS.some((rx) => rx.test(slide.headline.trim()))) {
        hasGenericFinalSlide = true;
        issues.push(
          'Título do slide final genérico; ancore em um benefício concreto do tema antes da chamada para ação.'
        );
      }
      const hasActionVerb = /(coment|salv|clic|envi|cham|acesse|baixe|aplique|teste|pe[cç]a|mande)/i.test(
        `${slide.headline} ${slide.body}`
      );
      if (!hasActionVerb) {
        issues.push('Slide final sem verbo de ação direto (comente, salve, acesse, clique ou envie).');
      }
      const hasRewardOrBenefit = /(guia|checklist|template|prompt|plano|roteiro|b[oô]nus|passo a passo|gr[aá]tis|hoje|agora|resultado|economia|horas)/i.test(
        `${slide.headline} ${slide.body}`
      );
      if (!hasRewardOrBenefit) {
        issues.push('Slide final sem micro-recompensa tangível explicando o ganho imediato de agir.');
      }
    }

    return {
      slideNumber: slide.slideNumber,
      headlineWords,
      bodyWords,
      readingSeconds,
      scannabilityStatus,
      issues,
      passedExcellence: issues.length === 0,
    };
  });

  // Mathematical promise check: if Slide 1 / theme promises N items (e.g., 5), ensure middle slides cover all N
  let hasPromiseMismatch = false;
  if (promisedCount && slides.length >= 3) {
    const middleText = slides
      .slice(1, -1)
      .map((s) => `${s.kicker} ${s.headline} ${s.body}`)
      .join(' ');
    const middleCount = slides.length - 2;
    if (promisedCount > middleCount) {
      const mentionsLastNumber = new RegExp(`\\b0?${promisedCount}\\b`).test(middleText);
      if (!mentionsLastNumber) {
        hasPromiseMismatch = true;
        priorityFixes.push(
          `COERÊNCIA 1-IDEIA-POR-SLIDE: A capa promete ${promisedCount} itens, mas há ${middleCount} slides intermediários. NUNCA esprema 2 estratégias em um único slide ("0${middleCount} & 0${promisedCount}" derruba a nota do slide!); ou ajuste o gancho da capa para ${middleCount} sistemas de alto impacto, ou entregue o item ${promisedCount} como virada final no último slide.`
        );
      }
    }
  }

  if (hasWeakCoverPattern) {
    priorityFixes.push(
      'CAPA NÍVEL 100: Elimine abertura previsível ("Como...") no Slide 1. Use número específico, custo da inação, quebra de crença ou contraste direto em 5–8 palavras.'
    );
  }
  if (hasGenericFinalSlide) {
    priorityFixes.push(
      'SLIDE FINAL NÍVEL 100: Substitua título genérico de CTA por título ancorado na transformação do tema (4–7 palavras) + texto de apoio com micro-recompensa tangível e ação imediata.'
    );
  }

  const denseSlides = slideDiagnostics.filter((s) => s.scannabilityStatus === 'enxugar');
  if (denseSlides.length > 0) {
    priorityFixes.push(
      `ESCANEABILIDADE MOBILE: Enxugue os slides ${denseSlides.map((s) => `0${s.slideNumber}`).join(', ')} para 4–8 palavras no título e 10–17 palavras no apoio (leitura em 3 segundos).`
    );
  }

  if (clicheCount > 0) {
    priorityFixes.push(
      `ZERO CLICHÊS: Remova ${clicheCount} expressão(ões) abstrata(s)/genérica(s) e substitua por mecanismo concreto, tempo economizado ou exemplo real.`
    );
  }

  const avgBodyWords = slides.length > 0 ? Math.round(totalBodyWords / slides.length) : 0;
  const issueTotal = slideDiagnostics.reduce((sum, s) => sum + s.issues.length, 0);
  const penalty =
    issueTotal * 7 +
    (hasWeakCoverPattern ? 10 : 0) +
    (hasGenericFinalSlide ? 10 : 0) +
    (hasPromiseMismatch ? 12 : 0);
  const scoreEstimate = Math.max(35, Math.min(100, 100 - penalty));

  return {
    scoreEstimate,
    hasWeakCoverPattern,
    hasGenericFinalSlide,
    hasPromiseMismatch,
    promisedCount,
    clicheCount,
    avgBodyWords,
    slides: slideDiagnostics,
    priorityFixes,
  };
}

/**
 * Computes a composite ranking score to pick the objectively strongest evaluated carousel candidate
 * across multi-pass generation / auto-refinement iterations.
 */
export function computeCandidateExcellenceRank(report: CarouselDecisionReport): number {
  const passedChecks = report.checks.filter((c) => c.passed).length;
  const totalChecks = Math.max(1, report.checks.length);
  const checkPassRatio = passedChecks / totalChecks;
  const minSlidePercent =
    report.slideScores.length > 0
      ? Math.min(...report.slideScores.map((s) => s.impactPercent))
      : 0;
  const avgSlidePercent =
    report.slideScores.length > 0
      ? report.slideScores.reduce((acc, s) => acc + s.impactPercent, 0) / report.slideScores.length
      : 0;
  const finalSlide = report.slideScores[report.slideScores.length - 1];
  const finalSlidePercent = finalSlide ? finalSlide.impactPercent : avgSlidePercent;
  const hookRubric = report.rubrics.find((r) => r.id === 'hook_strength')?.normalizedPercent ?? 0;

  // Heavy bonus for 5/5 checks passed + balanced excellence across rubrics, hook, final slide, and weakest slide
  return (
    checkPassRatio * 300 +
    report.overallScorePercent * 3.0 +
    avgSlidePercent * 1.4 +
    minSlidePercent * 1.2 +
    hookRubric * 0.9 +
    finalSlidePercent * 0.8
  );
}

/**
 * Deterministically selects the best candidate among evaluated multi-pass drafts.
 */
export function selectBestCarouselCandidate(
  candidates: EvaluatedCarouselCandidate[]
): EvaluatedCarouselCandidate {
  if (candidates.length === 0) {
    throw new Error('At least one evaluated candidate is required');
  }
  return candidates.reduce((best, current) => {
    const bestRank = computeCandidateExcellenceRank(best.report);
    const currRank = computeCandidateExcellenceRank(current.report);
    return currRank > bestRank ? current : best;
  });
}

/**
 * Decides whether a draft needs an automatic precision polish pass to pursue Level 90-100 excellence.
 */
export function needsExcellenceRefinement(report: CarouselDecisionReport): boolean {
  const allChecksPassed = report.checks.every((c) => c.passed);
  if (!allChecksPassed) return true;
  if (report.overallScorePercent < 86) return true;
  if (report.rubrics.some((r) => r.normalizedPercent < 80)) return true;
  if (report.slideScores.some((s) => s.impactPercent < 78)) return true;
  return false;
}
