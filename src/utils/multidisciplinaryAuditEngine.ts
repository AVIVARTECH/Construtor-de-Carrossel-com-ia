import {
  getActiveColors,
  getImageFormatSpec,
  getPlatformSpec,
  type CarouselBriefing,
  type SlideItem,
} from './carouselLogic.ts';
import {
  getContrastRatio,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  type TypographySettings,
} from './typographyLogic.ts';
import {
  detectInternalContradictions,
  evaluateUniversalInvariants,
} from './editorialInvariants.ts';
import { extractFactualClaims } from './factualIntegrity.ts';
import { runVisualExportQa } from './visualExportQa.ts';
import { detectDeadlySins, type CarouselDecisionReport } from './decisionLogic.ts';
import type { DesignCopilotPlan } from './designCopilotLogic.ts';

export type AuditProfileId =
  | 'editorial_universal'
  | 'cientifico_tecnico'
  | 'growth_conversao'
  | 'direcao_arte_luxo'
  | 'jornalismo_checagem';

export type AuditDisciplineId =
  | 'linguistica'
  | 'logica'
  | 'matematica_ritmo'
  | 'design_wcag'
  | 'engenharia_web'
  | 'retorica_estrategia'
  | 'epistemologia_factual'
  | 'arte_semiotica';

export interface AuditProfileSpec {
  id: AuditProfileId;
  label: string;
  shortLabel: string;
  description: string;
  weights: Record<AuditDisciplineId, number>; // Strictly sums to 1.00
}

export interface AuditFindingItem {
  id: string;
  disciplineId: AuditDisciplineId;
  severity: 'critico' | 'alerta' | 'info' | 'positivo';
  title: string;
  detail: string;
  metric?: string;
  affectedSlideNumbers: number[];
  recommendation?: string;
}

export interface DisciplineAuditResult {
  id: AuditDisciplineId;
  label: string;
  shortLabel: string;
  fieldSummary: string;
  score: number; // 0..100 integer
  weight: number; // 0..1
  weightedContribution: number; // score * weight
  weightedDeficit: number; // (100 - score) * weight
  status: 'excelente' | 'solido' | 'atencao' | 'critico';
  keyMetrics: Array<{ label: string; value: string; ideal?: string }>;
  findings: AuditFindingItem[];
}

export interface SlideSimilarityPair {
  slideA: number;
  slideB: number;
  cosineSimilarity: number; // 0..1
  sharedTerms: string[];
  isRedundant: boolean;
}

export interface SlideMathProfile {
  slideId: string;
  slideNumber: number;
  headlineWords: number;
  bodyWords: number;
  totalWords: number;
  totalChars: number;
  fleschPtBr: number;
  readingSeconds: number;
  estimatedRetentionPercent: number;
  schemaHeadroomPercent: number;
  alertCount: number;
}

export interface RhetoricBalance {
  ethosPercent: number;
  pathosPercent: number;
  logosPercent: number;
  dominantAxis: 'Ethos (Autoridade)' | 'Pathos (Conexão Humana)' | 'Logos (Lógica & Prova)' | 'Equilibrado';
  diagnosis: string;
}

export interface TypographyScaleAudit {
  headingScale: number;
  bodyScale: number;
  effectiveRatio: number;
  nearestClassicalRatioName: string;
  nearestClassicalRatioValue: number;
  deviationPercent: number;
  wcagTextBgRatio: number;
  wcagAccentBgRatio: number;
  wcagLevel: 'AAA' | 'AA' | 'AA Grande' | 'Insuficiente';
}

export interface SchemaBudgetCheck {
  field: string;
  maxUsed: number;
  limit: number;
  utilizationPercent: number;
  withinContract: boolean;
}

export interface WhatIfGainSimulation {
  disciplineId: AuditDisciplineId;
  disciplineLabel: string;
  currentScore: number;
  targetScore: number;
  projectedGlobalGainPoints: number;
  primaryAction: string;
}

export interface MultidisciplinaryAuditReport {
  generatedAtIso: string;
  profile: AuditProfileSpec;
  compositeScore: number; // 0..100 exact weighted sum rounded to 1 decimal
  compositeScoreRounded: number;
  gradeLabel: 'S · Excelência Inquestionável' | 'A · Alto Padrão Editorial' | 'B · Sólido com Oportunidades' | 'C · Requer Refatoração' | 'D · Crítico';
  disciplines: DisciplineAuditResult[];
  // Exact mathematical & statistical telemetry
  mathTelemetry: {
    totalWords: number;
    meanWordsPerSlide: number;
    stdDevWords: number;
    coefficientOfVariation: number; // sigma / mu
    minWordsSlide: number;
    maxWordsSlide: number;
    fleschPtBrIndex: number;
    fleschBandLabel: string;
    lexicalRichnessTtr: number; // 0..1
    shannonEntropyBits: number;
    estimatedTotalReadSeconds: number;
    informationRateBitsPerSec: number;
    averageRetentionPercent: number;
    maxPairwiseSimilarity: number;
  };
  similarityMatrix: number[][]; // N x N cosine similarity matrix (0..1)
  redundantPairs: SlideSimilarityPair[];
  slideProfiles: SlideMathProfile[];
  rhetoricBalance: RhetoricBalance;
  typographyAudit: TypographyScaleAudit;
  schemaChecks: SchemaBudgetCheck[];
  whatIfSimulations: WhatIfGainSimulation[];
  topPriorities: AuditFindingItem[];
  formulaSummary: string;
}

export const AUDIT_PROFILES: Record<AuditProfileId, AuditProfileSpec> = {
  editorial_universal: {
    id: 'editorial_universal',
    label: 'Editorial Universal 360°',
    shortLabel: 'Universal 360°',
    description:
      'Equilíbrio completo entre linguística PT-BR, lógica formal, ritmo matemático, design WCAG, engenharia web, retórica, rigor factual e direção de arte.',
    weights: {
      linguistica: 0.15,
      logica: 0.15,
      matematica_ritmo: 0.12,
      design_wcag: 0.14,
      engenharia_web: 0.10,
      retorica_estrategia: 0.14,
      epistemologia_factual: 0.12,
      arte_semiotica: 0.08,
    },
  },
  cientifico_tecnico: {
    id: 'cientifico_tecnico',
    label: 'Rigor Científico, Lógica & Engenharia',
    shortLabel: 'Científico & Técnico',
    description:
      'Prioriza formalização lógica, rastreabilidade epistêmica, matemática aplicada, precisão terminológica e contratos técnicos.',
    weights: {
      linguistica: 0.14,
      logica: 0.22,
      matematica_ritmo: 0.14,
      design_wcag: 0.08,
      engenharia_web: 0.12,
      retorica_estrategia: 0.05,
      epistemologia_factual: 0.22,
      arte_semiotica: 0.03,
    },
  },
  growth_conversao: {
    id: 'growth_conversao',
    label: 'Alta Conversão, Retórica & Mobile',
    shortLabel: 'Growth & Conversão',
    description:
      'Foco em persuasão ética (Ethos/Pathos/Logos), retenção mobile em 3 segundos, ritmo de leitura e legibilidade em feed.',
    weights: {
      linguistica: 0.16,
      logica: 0.12,
      matematica_ritmo: 0.18,
      design_wcag: 0.14,
      engenharia_web: 0.03,
      retorica_estrategia: 0.24,
      epistemologia_factual: 0.05,
      arte_semiotica: 0.08,
    },
  },
  direcao_arte_luxo: {
    id: 'direcao_arte_luxo',
    label: 'Direção de Arte, Semiótica & Estética',
    shortLabel: 'Arte & Design',
    description:
      'Maximiza rigor visual, proporção modular tipográfica, contraste WCAG, coerência semiótica e direção criativa.',
    weights: {
      linguistica: 0.16,
      logica: 0.06,
      matematica_ritmo: 0.10,
      design_wcag: 0.22,
      engenharia_web: 0.04,
      retorica_estrategia: 0.14,
      epistemologia_factual: 0.04,
      arte_semiotica: 0.24,
    },
  },
  jornalismo_checagem: {
    id: 'jornalismo_checagem',
    label: 'Jornalismo, Checagem & Precisão',
    shortLabel: 'Jornalismo & Fatos',
    description:
      'Auditoria severa de integridade factual, ausência de falácias, consistência de prazos/números e clareza vernacular.',
    weights: {
      linguistica: 0.18,
      logica: 0.20,
      matematica_ritmo: 0.05,
      design_wcag: 0.08,
      engenharia_web: 0.10,
      retorica_estrategia: 0.10,
      epistemologia_factual: 0.26,
      arte_semiotica: 0.03,
    },
  },
};

export const AUDIT_PROFILE_LIST: AuditProfileSpec[] = Object.values(AUDIT_PROFILES);

// Unified mobile readability & cognitive load mathematical constants (single source of truth)
export const MOBILE_READ_WORDS_PER_SEC = 3.3;
export const MOBILE_BASE_SCAN_SEC = 0.8;
export const MOBILE_IDEAL_MAX_WORDS = 24; // ~8.1s mobile scan
export const MOBILE_HEAVY_MAX_WORDS = 28; // ~9.3s threshold
export const MOBILE_HEAVY_READ_SECONDS = Math.round((MOBILE_HEAVY_MAX_WORDS / MOBILE_READ_WORDS_PER_SEC + MOBILE_BASE_SCAN_SEC) * 10) / 10;

const PT_BR_STOPWORDS = new Set([
  'a', 'o', 'as', 'os', 'um', 'uma', 'uns', 'umas', 'de', 'do', 'da', 'dos', 'das',
  'em', 'no', 'na', 'nos', 'nas', 'por', 'para', 'com', 'sem', 'sob', 'sobre', 'entre',
  'e', 'ou', 'mas', 'que', 'se', 'ao', 'aos', 'pelo', 'pela', 'pelos', 'pelas', 'seu',
  'sua', 'seus', 'suas', 'meu', 'minha', 'este', 'esta', 'isso', 'isto', 'esse', 'essa',
  'como', 'mais', 'menos', 'muito', 'muita', 'tambem', 'ja', 'nao', 'sim', 'ser', 'estar',
  'ter', 'fazer', 'foi', 'sao', 'era', 'pode', 'voce', 'voces', 'nosso', 'nossa', 'cada',
  'todo', 'toda', 'todos', 'todas', 'onde', 'quando', 'porque', 'pois', 'ate', 'so', 'bem',
]);

const LINGUISTIC_VICES_PATTERNS: Array<{ pattern: RegExp; label: string; tip: string }> = [
  {
    pattern: /\b(vou|vai|vamos|iremos|estarei|estaremos|pode|podemos)\s+estar\s+\w+ndo\b/i,
    label: 'Gerundismo detectado',
    tip: 'Substitua "vai estar fazendo" pela forma verbal direta no futuro ou presente ("fará" / "faz").',
  },
  {
    pattern: /\b(elo de liga[cç][aã]o|subir para cima|descer para baixo|entrar para dentro|sair para fora|h[aá]\s+\d+\s+(?:anos?|meses?|dias?)\s+atr[aá]s|acabamento final|consenso geral|encarar de frente)\b/i,
    label: 'Pleonasmo vicioso / redundância',
    tip: 'Elimine o termo redundante para elevar concisão e autoridade estilística.',
  },
  {
    pattern: /\b(a n[ií]vel de|atrav[eé]s de um processo|no que tange|venho por meio deste|face ao exposto|diante do cen[aá]rio atual)\b/i,
    label: 'Vício burocrático / clichê de relatório',
    tip: 'Use sintaxe ativa e direta em português claro.',
  },
];

const INFORMAL_FALLACY_PATTERNS: Array<{ pattern: RegExp; label: string; severity: 'critico' | 'alerta' }> = [
  {
    pattern: /\b(todo mundo sabe|ningu[eé]m consegue|todos os casos|sempre funciona|nunca falha|100%\s+garantido|infal[ií]vel)\b/i,
    label: 'Generalização apressada / absolutismo epistêmico',
    severity: 'alerta',
  },
  {
    pattern: /\b(ou voc[eê]\s+.{3,45}\s+ou\s+(?:vai\s+)?(?:fracassar|perder|ficar para tr[aá]s|quebrar))\b/i,
    label: 'Falso dilema (bifurcação artificial)',
    severity: 'alerta',
  },
  {
    pattern: /\b(estudos?\s+(?:mostram|provam|comprovam)|especialistas\s+afirmam|a\s+ci[eê]ncia\s+prova)\b/i,
    label: 'Apelo à autoridade anônima sem citação verificável',
    severity: 'alerta',
  },
];

const ETHOS_SIGNALS = /\b(m[eé]todo|estudo|pesquisa|dados|anos?|experi[eê]ncia|pr[aá]tica|caso|cliente|fonte|evid[eê]ncia|crit[eé]rio|padr[aã]o|norma|wcag|auditoria|benchmark|sistema|arquitetura|processo|autor|especialista|profissional)\b/gi;
const PATHOS_SIGNALS = /\b(voc[eê]|dor|cansad[oa]|frustra|medo|tempo|vida|rotina|sonho|al[ií]vio|clareza|confian[cç]a|sentir|imagina|hist[oó]ria|realidade|aten[cç][aã]o|erro|perde|ganha|liberdade|foco|calma|coragem|pessoa|humano)\b/gi;
const LOGOS_SIGNALS = /\b(\d+%|\d+x|\d+\s*(?:passos?|etapas?|min|horas?|dias?|segundos?|regras?|pilares?)|porque|portanto|logo|assim|resultado|causa|efeito|prova|medir|calcular|comparar|reduz|aumenta|estrutura|f[oó]rmula|passo|etapa|checklist|mecanismo)\b/gi;

const CLASSICAL_MODULAR_SCALES = [
  { name: 'Segunda Maior', value: 1.125 },
  { name: 'Terça Menor', value: 1.2 },
  { name: 'Terça Maior', value: 1.25 },
  { name: 'Quarta Perfeita', value: 1.333 },
  { name: 'Quinta Perfeita', value: 1.5 },
  { name: 'Proporção Áurea (φ)', value: 1.618 },
];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function normalizeWordToken(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function tokenizeWords(text: string): string[] {
  if (!text) return [];
  return text
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter((w) => w.length > 0);
}

/**
 * Estimates syllable count for a Brazilian Portuguese word using vowel-cluster heuristics
 * tuned for PT-BR diphthongs and hiatuses.
 */
export function countSyllablesPtBr(word: string): number {
  const clean = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
  if (!clean) {
    // Pure numeric tokens (e.g. "2026", "5", "100%") still take at least 1 spoken syllable
    return /\d/.test(word) ? 1 : 0;
  }
  if (clean.length <= 3) return 1;
  const groups = clean.match(/[aeiouy]+/g);
  if (!groups) return 1;
  let syllables = groups.length;
  // Common PT-BR hiatuses like "ia", "io", "ua", "ue", "ao" in certain positions
  const hiatusMatches = clean.match(/(?:i[aeo]|u[aeo]|e[ao]|o[ae])/g);
  if (hiatusMatches && clean.length >= 6) {
    syllables += Math.min(1, hiatusMatches.length);
  }
  return Math.max(1, syllables);
}

/**
 * Flesch Reading Ease adapted to Brazilian Portuguese (Martins et al., NILC/USP):
 * F = 248.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)
 */
export function computeFleschPtBr(text: string): number {
  const words = tokenizeWords(text);
  if (words.length === 0) return 100;
  const sentences = text
    .split(/[.!?;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  const totalSyllables = words.reduce((acc, w) => acc + countSyllablesPtBr(w), 0);
  const asl = words.length / sentenceCount;
  const asw = totalSyllables / words.length;
  const raw = 248.835 - 1.015 * asl - 84.6 * asw;
  return round1(clamp(raw, 0, 100));
}

/**
 * Hamilton Largest-Remainder apportionment guaranteeing exact integer sum === 100
 * with minimum L1 rounding error and zero systematic bias toward any single axis.
 */
function apportionPercentagesTo100(values: [number, number, number]): [number, number, number] {
  const total = values[0] + values[1] + values[2];
  if (total <= 0) return [33, 34, 33];
  const exact = values.map((v) => (v / total) * 100);
  const floors = exact.map((e) => Math.floor(e));
  let remainder = 100 - (floors[0] + floors[1] + floors[2]);
  const order = exact
    .map((e, idx) => ({ idx, frac: e - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < remainder; i++) {
    floors[order[i % order.length].idx] += 1;
  }
  return [floors[0], floors[1], floors[2]];
}

export function classifyFleschPtBrBand(score: number): string {
  if (score >= 75) return 'Muito Fácil (Escaneabilidade Instantânea)';
  if (score >= 55) return 'Fácil / Fluido (Ideal para Carrosséis)';
  if (score >= 40) return 'Médio / Editorial Profundo';
  if (score >= 25) return 'Difícil / Técnico Denso';
  return 'Muito Denso (Risco de Abandono Mobile)';
}

/**
 * Computes Shannon Information Entropy (in bits/token) across normalized tokens:
 * H = -sum(p_i * log2(p_i))
 */
export function computeShannonEntropy(tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const t of tokens) {
    const norm = normalizeWordToken(t);
    if (!norm) continue;
    counts.set(norm, (counts.get(norm) || 0) + 1);
  }
  const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / total;
    entropy -= p * Math.log2(p);
  }
  return round2(entropy);
}

/**
 * Computes an N x N TF-IDF Cosine Similarity Matrix across slides to detect semantic redundancy.
 */
export function computeInterSlideSimilarity(slides: SlideItem[]): {
  matrix: number[][];
  pairs: SlideSimilarityPair[];
  maxSimilarity: number;
} {
  const n = slides.length;
  if (n === 0) return { matrix: [], pairs: [], maxSimilarity: 0 };

  const docTerms: string[][] = slides.map((s) =>
    tokenizeWords(`${s.kicker} ${s.headline} ${s.body}`)
      .map(normalizeWordToken)
      .filter((t) => t.length >= 3 && !PT_BR_STOPWORDS.has(t))
  );

  // Document frequency
  const df = new Map<string, number>();
  for (const terms of docTerms) {
    for (const uniqueTerm of new Set(terms)) {
      df.set(uniqueTerm, (df.get(uniqueTerm) || 0) + 1);
    }
  }

  // TF-IDF vectors
  const vectors: Map<string, number>[] = docTerms.map((terms) => {
    const tf = new Map<string, number>();
    for (const term of terms) {
      tf.set(term, (tf.get(term) || 0) + 1);
    }
    const vec = new Map<string, number>();
    for (const [term, freq] of tf.entries()) {
      const idf = Math.log((n + 1) / ((df.get(term) || 1) + 0.5)) + 1;
      vec.set(term, (freq / Math.max(1, terms.length)) * idf);
    }
    return vec;
  });

  const cosine = (a: Map<string, number>, b: Map<string, number>): { score: number; shared: string[] } => {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    const shared: string[] = [];
    for (const [k, v] of a.entries()) {
      magA += v * v;
      const bv = b.get(k);
      if (bv !== undefined) {
        dot += v * bv;
        shared.push(k);
      }
    }
    for (const v of b.values()) {
      magB += v * v;
    }
    if (magA === 0 || magB === 0) return { score: 0, shared: [] };
    return { score: round2(dot / (Math.sqrt(magA) * Math.sqrt(magB))), shared };
  };

  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const pairs: SlideSimilarityPair[] = [];
  let maxSimilarity = 0;

  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const { score, shared } = cosine(vectors[i], vectors[j]);
      matrix[i][j] = score;
      matrix[j][i] = score;
      if (score > maxSimilarity) maxSimilarity = score;
      if (score >= 0.35) {
        pairs.push({
          slideA: slides[i].slideNumber,
          slideB: slides[j].slideNumber,
          cosineSimilarity: score,
          sharedTerms: shared.slice(0, 6),
          isRedundant: score >= 0.48,
        });
      }
    }
  }

  pairs.sort((a, b) => b.cosineSimilarity - a.cosineSimilarity);
  return { matrix, pairs, maxSimilarity: round2(maxSimilarity) };
}

function classifyDisciplineStatus(score: number): DisciplineAuditResult['status'] {
  if (score >= 90) return 'excelente';
  if (score >= 78) return 'solido';
  if (score >= 62) return 'atencao';
  return 'critico';
}

function classifyGlobalGrade(score: number): MultidisciplinaryAuditReport['gradeLabel'] {
  if (score >= 92) return 'S · Excelência Inquestionável';
  if (score >= 84) return 'A · Alto Padrão Editorial';
  if (score >= 72) return 'B · Sólido com Oportunidades';
  if (score >= 58) return 'C · Requer Refatoração';
  return 'D · Crítico';
}

/**
 * Executes a full 8-Discipline Multidisciplinary, Mathematical, Logical, Linguistic,
 * Visual/WCAG, Web-Engineering, Rhetorical, Epistemic, and Artistic Audit with
 * transparent weighted factorization S = sum(w_k * s_k).
 */
export function runMultidisciplinaryAudit(params: {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  caption?: string;
  hashtags?: string[];
  typography?: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  decisionReport?: CarouselDecisionReport | null;
  profileId?: AuditProfileId;
  cognitiveSummaryLabel?: string;
}): MultidisciplinaryAuditReport {
  const {
    briefing,
    slides,
    caption = '',
    hashtags = [],
    typography = DEFAULT_TYPOGRAPHY_SETTINGS,
    designPlan = null,
    decisionReport = null,
    profileId = 'editorial_universal',
    cognitiveSummaryLabel,
  } = params;

  const profile = AUDIT_PROFILES[profileId] || AUDIT_PROFILES.editorial_universal;
  const safeSlides = slides || [];
  // Consistent textual scope across Flesch, TTR, Entropy, and Word Counts (headline + body)
  const allSlideText = safeSlides.map((s) => `${s.headline}. ${s.body}`).join('\n');
  const allContentText = `${safeSlides.map((s) => `${s.kicker} ${s.headline}. ${s.body}`).join('\n')}\n${caption}`.trim();
  const allWords = tokenizeWords(allSlideText);
  const contentTokens = allWords
    .map(normalizeWordToken)
    .filter((t) => t.length >= 2);
  const uniqueContentTokens = new Set(contentTokens);
  const ttr = contentTokens.length > 0 ? round2(uniqueContentTokens.size / contentTokens.length) : 0;
  const shannonEntropy = computeShannonEntropy(allWords);
  const globalFlesch = computeFleschPtBr(allSlideText);

  // Inter-slide TF-IDF cosine similarity
  const { matrix: similarityMatrix, pairs: similarPairs, maxSimilarity } =
    computeInterSlideSimilarity(safeSlides);
  const redundantPairs = similarPairs.filter((p) => p.isRedundant);

  // Per-slide descriptive statistics computed from exact unrounded mean (zero rounding bias)
  const slideWordCounts = safeSlides.map((s) => tokenizeWords(`${s.headline} ${s.body}`).length);
  const totalWords = slideWordCounts.reduce((a, b) => a + b, 0);
  const exactMeanWords = safeSlides.length > 0 ? totalWords / safeSlides.length : 0;
  const exactVariance =
    safeSlides.length > 0
      ? slideWordCounts.reduce((acc, w) => acc + Math.pow(w - exactMeanWords, 2), 0) / safeSlides.length
      : 0;
  const exactStdDevWords = Math.sqrt(exactVariance);
  const meanWords = round1(exactMeanWords);
  const stdDevWords = round1(exactStdDevWords);
  const cv = exactMeanWords > 0 ? round2(exactStdDevWords / exactMeanWords) : 0;
  const minWordsSlide = slideWordCounts.length > 0 ? Math.min(...slideWordCounts) : 0;
  const maxWordsSlide = slideWordCounts.length > 0 ? Math.max(...slideWordCounts) : 0;

  // Existing domain validators composed cleanly
  const contradictions = detectInternalContradictions(briefing, safeSlides, caption);
  const claimRegistry = extractFactualClaims(safeSlides, caption);
  const invariants = evaluateUniversalInvariants({
    briefing,
    slides: safeSlides,
    caption,
    hashtags,
    modelReport: decisionReport,
    resolvedClaims: claimRegistry.claims,
  });
  const deadlySins = detectDeadlySins(briefing, safeSlides);
  const visualQa = runVisualExportQa({
    briefing,
    slides: safeSlides,
    typography,
  });

  // =========================================================================
  // D1. LINGUÍSTICA & ESTILÍSTICA COMPUTACIONAL (base 100 — zero phantom deductions)
  // =========================================================================
  const linguisticFindings: AuditFindingItem[] = [];
  let linguisticScore = 100;

  if (globalFlesch < 40) {
    linguisticScore -= 18;
    linguisticFindings.push({
      id: 'ling-flesch-low',
      disciplineId: 'linguistica',
      severity: 'alerta',
      title: 'Índice Flesch PT-BR abaixo da faixa fluida',
      detail: `Leiturabilidade estimada em ${globalFlesch}/100 (${classifyFleschPtBrBand(globalFlesch)}). Frases longas ou polissilábicas reduzem escaneabilidade mobile.`,
      metric: `Flesch ${globalFlesch}`,
      affectedSlideNumbers: safeSlides
        .filter((s) => computeFleschPtBr(`${s.headline}. ${s.body}`) < 40)
        .map((s) => s.slideNumber),
      recommendation: 'Divida períodos compostos em frases curtas (8–14 palavras) com verbos de ação.',
    });
  } else if (globalFlesch >= 55) {
    linguisticFindings.push({
      id: 'ling-flesch-good',
      disciplineId: 'linguistica',
      severity: 'positivo',
      title: 'Fluidez verbal PT-BR validada',
      detail: `Índice Flesch PT-BR em ${globalFlesch}/100 — excelente equilíbrio entre sofisticação e leitura instantânea.`,
      metric: `Flesch ${globalFlesch}`,
      affectedSlideNumbers: [],
    });
  } else {
    linguisticScore -= 4;
    linguisticFindings.push({
      id: 'ling-flesch-medium',
      disciplineId: 'linguistica',
      severity: 'info',
      title: 'Leiturabilidade PT-BR moderada (editorial profundo)',
      detail: `Índice Flesch PT-BR em ${globalFlesch}/100 (${classifyFleschPtBrBand(globalFlesch)}). Adequado para nichos técnicos; encurte frases para elevar velocidade no mobile.`,
      metric: `Flesch ${globalFlesch}`,
      affectedSlideNumbers: safeSlides
        .filter((s) => computeFleschPtBr(`${s.headline}. ${s.body}`) < 55)
        .map((s) => s.slideNumber),
      recommendation: 'Simplifique termos polissilábicos nos slides mais densos para atingir Flesch ≥ 55.',
    });
  }

  if (ttr < 0.45 && contentTokens.length >= 40) {
    linguisticScore -= 12;
    linguisticFindings.push({
      id: 'ling-ttr-low',
      disciplineId: 'linguistica',
      severity: 'alerta',
      title: 'Baixa diversidade lexical (TTR)',
      detail: `Type-Token Ratio de ${Math.round(ttr * 100)}% indica repetição excessiva do mesmo vocabulário entre slides.`,
      metric: `TTR ${Math.round(ttr * 100)}%`,
      affectedSlideNumbers: [],
      recommendation: 'Varie substantivos e verbos-chave usando sinônimos precisos do nicho.',
    });
  }

  let vicesFoundCount = 0;
  for (const slide of safeSlides) {
    const combined = `${slide.kicker} ${slide.headline} ${slide.body}`;
    for (const vice of LINGUISTIC_VICES_PATTERNS) {
      const m = vice.pattern.exec(combined);
      if (m) {
        vicesFoundCount += 1;
        linguisticScore -= 8;
        linguisticFindings.push({
          id: `ling-vice-${slide.slideNumber}-${vicesFoundCount}`,
          disciplineId: 'linguistica',
          severity: 'alerta',
          title: `${vice.label} no Slide ${String(slide.slideNumber).padStart(2, '0')}`,
          detail: `Trecho detectado: "${m[0]}".`,
          affectedSlideNumbers: [slide.slideNumber],
          recommendation: vice.tip,
        });
      }
    }
  }

  const clicheSins = deadlySins.filter((s) => s.category === 'cliche' || s.category === 'tom_robotico');
  if (clicheSins.length > 0) {
    linguisticScore -= Math.min(24, clicheSins.length * 8);
    linguisticFindings.push({
      id: 'ling-cliches',
      disciplineId: 'linguistica',
      severity: 'critico',
      title: `${clicheSins.length} clichê(s) ou jargão(ões) robótico(s)`,
      detail: clicheSins.slice(0, 3).map((s) => `Slide ${String(s.slideNumber).padStart(2, '0')}: "${s.excerpt}"`).join(' · '),
      affectedSlideNumbers: Array.from(new Set(clicheSins.map((s) => s.slideNumber))),
      recommendation: 'Troque expressões gastas por verbos concretos e vocabulário autoral.',
    });
  }

  if (shannonEntropy < 4.2 && contentTokens.length >= 35) {
    linguisticScore -= 8;
    linguisticFindings.push({
      id: 'ling-entropy-low',
      disciplineId: 'linguistica',
      severity: 'info',
      title: 'Entropia informacional moderada',
      detail: `Entropia de Shannon em ${shannonEntropy} bits/token — há espaço para aumentar densidade de conceitos inéditos.`,
      metric: `H = ${shannonEntropy} bits`,
      affectedSlideNumbers: [],
    });
  }

  linguisticScore = Math.round(clamp(linguisticScore, 15, 100));

  // =========================================================================
  // D2. LÓGICA MATEMÁTICA, FORMALIZAÇÃO & DECOMPOSIÇÃO ARGUMENTATIVA
  // =========================================================================
  const logicFindings: AuditFindingItem[] = [];
  let logicScore = 100;

  if (contradictions.length > 0) {
    const blockerCount = contradictions.filter((c) => c.severity === 'bloqueador').length;
    logicScore -= Math.min(40, blockerCount * 20 + (contradictions.length - blockerCount) * 10);
    for (const c of contradictions) {
      logicFindings.push({
        id: `logic-${c.id}`,
        disciplineId: 'logica',
        severity: c.severity === 'bloqueador' ? 'critico' : 'alerta',
        title: 'Quebra de coerência lógico-numérica',
        detail: c.summary,
        affectedSlideNumbers: c.affectedSlideNumbers,
        recommendation: c.recommendation,
      });
    }
  } else {
    logicFindings.push({
      id: 'logic-coherence-ok',
      disciplineId: 'logica',
      severity: 'positivo',
      title: 'Consistência numérica e temporal preservada',
      detail: 'Zero contradições detectadas entre promessa da capa, desenvolvimento dos slides e legenda.',
      affectedSlideNumbers: [],
    });
  }

  if (redundantPairs.length > 0) {
    logicScore -= Math.min(28, redundantPairs.length * 10);
    for (const pair of redundantPairs.slice(0, 3)) {
      logicFindings.push({
        id: `logic-redundancy-${pair.slideA}-${pair.slideB}`,
        disciplineId: 'logica',
        severity: 'alerta',
        title: `Sobreposição semântica entre Slides ${String(pair.slideA).padStart(2, '0')} e ${String(pair.slideB).padStart(2, '0')}`,
        detail: `Similaridade de cosseno TF-IDF = ${Math.round(pair.cosineSimilarity * 100)}% (termos em comum: ${pair.sharedTerms.join(', ') || 'estrutura próxima'}).`,
        metric: `cos(θ) = ${pair.cosineSimilarity.toFixed(2)}`,
        affectedSlideNumbers: [pair.slideA, pair.slideB],
        recommendation: 'Diferencie a tese de cada slide garantindo que cada lâmina traga uma premissa ortogonal.',
      });
    }
  }

  // Formal deductive progression: Cover premise -> Middle proof -> Closing synthesis
  const hasStrongCover = safeSlides.length > 0 && tokenizeWords(safeSlides[0].headline).length >= 3;
  const hasClosing = safeSlides.length > 1 && tokenizeWords(safeSlides[safeSlides.length - 1].headline).length >= 2;
  const emptySlides = safeSlides
    .filter((s) => !s.headline.trim() || !s.body.trim())
    .map((s) => s.slideNumber);
  if (emptySlides.length > 0) {
    logicScore -= Math.min(30, emptySlides.length * 15);
    logicFindings.push({
      id: 'logic-incomplete-slides',
      disciplineId: 'logica',
      severity: 'critico',
      title: 'Lacuna estrutural na cadeia argumentativa',
      detail: `Slide(s) ${emptySlides.join(', ')} sem título ou texto de apoio completo.`,
      affectedSlideNumbers: emptySlides,
      recommendation: 'Preencha toda a cadeia premissa → evidência → conclusão antes de publicar.',
    });
  } else if (!hasStrongCover || (safeSlides.length > 1 && !hasClosing)) {
    logicScore -= 12;
    const frameSlides: number[] = [];
    if (!hasStrongCover && safeSlides[0]) frameSlides.push(safeSlides[0].slideNumber);
    if (safeSlides.length > 1 && !hasClosing && safeSlides[safeSlides.length - 1]) {
      frameSlides.push(safeSlides[safeSlides.length - 1].slideNumber);
    }
    logicFindings.push({
      id: 'logic-weak-frame',
      disciplineId: 'logica',
      severity: 'alerta',
      title: 'Tese de abertura ou fechamento sintético subdesenvolvido',
      detail: !hasStrongCover
        ? 'O título da capa (Slide 01) tem menos de 3 palavras — pode não estabelecer uma premissa clara.'
        : 'O slide final tem título excessivamente curto para fechar a cadeia dedutiva.',
      affectedSlideNumbers: frameSlides,
      recommendation: 'Garanta uma tese clara na capa (4–11 palavras) e síntese conclusiva no fechamento.',
    });
  }

  logicScore = Math.round(clamp(logicScore, 15, 100));

  // =========================================================================
  // D3. MATEMÁTICA APLICADA, ESTATÍSTICA & DINÂMICA DE RITMO
  // =========================================================================
  const mathFindings: AuditFindingItem[] = [];
  let mathScore = 100;

  // Scale natural swipe decay inversely with deck length so clean 5..12 slide decks aren't unfairly penalized
  const basePerSlideDecay =
    safeSlides.length > 1 ? Math.min(3.0, 14 / Math.max(4, safeSlides.length - 1)) : 0;

  // Build per-slide math profiles and retention curve with unified constants
  let cumulativeRetention = 100;
  const slideProfiles: SlideMathProfile[] = safeSlides.map((slide, idx) => {
    const hWords = tokenizeWords(slide.headline).length;
    const bWords = tokenizeWords(slide.body).length;
    const tWords = hWords + bWords;
    const tChars = (slide.kicker?.length || 0) + (slide.headline?.length || 0) + (slide.body?.length || 0);
    const sFlesch = computeFleschPtBr(`${slide.headline}. ${slide.body}`);
    const readSec = round1(tWords / MOBILE_READ_WORDS_PER_SEC + MOBILE_BASE_SCAN_SEC);

    if (idx > 0) {
      const overloadPenalty = tWords > MOBILE_HEAVY_MAX_WORDS ? (tWords - MOBILE_HEAVY_MAX_WORDS) * 0.65 : 0;
      const shallowPenalty = tWords < 8 ? 2.5 : 0;
      const prevSim = similarityMatrix[idx]?.[idx - 1] ?? 0;
      const repeatPenalty = prevSim >= 0.45 ? 5.5 : 0;
      cumulativeRetention = clamp(
        cumulativeRetention - basePerSlideDecay - overloadPenalty - shallowPenalty - repeatPenalty,
        28,
        99
      );
    } else {
      cumulativeRetention = hWords >= 4 && hWords <= 11 ? 96 : 88;
    }

    const headroomHeadline = 1 - (slide.headline?.length || 0) / 300;
    const headroomBody = 1 - (slide.body?.length || 0) / 800;
    const schemaHeadroomPercent = Math.round(clamp(Math.min(headroomHeadline, headroomBody) * 100, 0, 100));

    let alertCount = 0;
    if (tWords > MOBILE_HEAVY_MAX_WORDS) alertCount += 1;
    if (sFlesch < 40) alertCount += 1;
    if (deadlySins.some((s) => s.slideNumber === slide.slideNumber)) alertCount += 1;

    return {
      slideId: slide.id,
      slideNumber: slide.slideNumber,
      headlineWords: hWords,
      bodyWords: bWords,
      totalWords: tWords,
      totalChars: tChars,
      fleschPtBr: sFlesch,
      readingSeconds: readSec,
      estimatedRetentionPercent: Math.round(cumulativeRetention),
      schemaHeadroomPercent,
      alertCount,
    };
  });

  const estimatedTotalReadSeconds = round1(
    slideProfiles.reduce((acc, sp) => acc + sp.readingSeconds, 0)
  );
  const averageRetentionPercent =
    slideProfiles.length > 0
      ? Math.round(
          slideProfiles.reduce((acc, sp) => acc + sp.estimatedRetentionPercent, 0) /
            slideProfiles.length
        )
      : 0;
  // Dimensionally exact Shannon information rate: R = (H [bits/token] * N_tokens) / T_total [s]
  const informationRateBitsPerSec =
    estimatedTotalReadSeconds > 0
      ? round1((shannonEntropy * allWords.length) / estimatedTotalReadSeconds)
      : 0;

  const heavyReadSlides = slideProfiles.filter((sp) => sp.totalWords > MOBILE_HEAVY_MAX_WORDS);

  if (cv > 0.48 && safeSlides.length >= 3) {
    mathScore -= 14;
    mathFindings.push({
      id: 'math-cv-high',
      disciplineId: 'matematica_ritmo',
      severity: 'alerta',
      title: 'Alta dispersão estatística de densidade (CV elevado)',
      detail: `Coeficiente de variação CV = ${(cv * 100).toFixed(0)}% (μ = ${meanWords} pal., σ = ${stdDevWords} pal., faixa ${minWordsSlide}–${maxWordsSlide}). Saltos abruptos quebram o ritmo de deslize.`,
      metric: `CV = ${(cv * 100).toFixed(0)}%`,
      affectedSlideNumbers: slideProfiles
        .filter((sp) => Math.abs(sp.totalWords - exactMeanWords) > exactStdDevWords * 1.1)
        .map((sp) => sp.slideNumber),
      recommendation: 'Uniformize a carga textual mantendo CV abaixo de 40% entre os slides intermediários.',
    });
  } else if (safeSlides.length >= 3 && heavyReadSlides.length === 0) {
    mathFindings.push({
      id: 'math-cv-ok',
      disciplineId: 'matematica_ritmo',
      severity: 'positivo',
      title: 'Ritmo cadenciado e carga mobile equilibrados',
      detail: `Média μ = ${meanWords} palavras/slide com σ = ${stdDevWords} (CV = ${(cv * 100).toFixed(0)}%), leitura total estimada em ~${estimatedTotalReadSeconds}s.`,
      metric: `μ = ${meanWords} · σ = ${stdDevWords}`,
      affectedSlideNumbers: [],
    });
  } else if (safeSlides.length >= 3) {
    // Low dispersion, yet slides are uniformly heavy — explain clearly without contradicting Finding #2
    mathFindings.push({
      id: 'math-cv-uniform-heavy',
      disciplineId: 'matematica_ritmo',
      severity: 'info',
      title: 'Dispersão estável, porém com patamar de palavras elevado',
      detail: `O ritmo entre slides é uniforme (CV = ${(cv * 100).toFixed(0)}%, μ = ${meanWords} pal.), mas ${heavyReadSlides.length} slide(s) excedem a faixa mobile ideal (≤ ${MOBILE_IDEAL_MAX_WORDS} pal.).`,
      metric: `CV = ${(cv * 100).toFixed(0)}% · μ = ${meanWords}`,
      affectedSlideNumbers: [],
    });
  } else if (heavyReadSlides.length === 0) {
    mathFindings.push({
      id: 'math-short-deck-ok',
      disciplineId: 'matematica_ritmo',
      severity: 'positivo',
      title: 'Carga textual dentro da janela mobile',
      detail: `Média de ${meanWords} palavras/slide (~${estimatedTotalReadSeconds}s totais).`,
      metric: `μ = ${meanWords} pal.`,
      affectedSlideNumbers: [],
    });
  }

  if (heavyReadSlides.length > 0) {
    mathScore -= Math.min(24, heavyReadSlides.length * 6);
    mathFindings.push({
      id: 'math-read-budget',
      disciplineId: 'matematica_ritmo',
      severity: 'alerta',
      title: `${heavyReadSlides.length} slide(s) excedem o limite mobile (>${MOBILE_HEAVY_MAX_WORDS} pal. / >${MOBILE_HEAVY_READ_SECONDS}s)`,
      detail: `Slides ${heavyReadSlides.map((s) => `${String(s.slideNumber).padStart(2, '0')} (${s.totalWords} pal. · ~${s.readingSeconds}s)`).join(', ')} ultrapassam o limite rápido no feed (faixa ideal ≤ ${MOBILE_IDEAL_MAX_WORDS} palavras / ~8s).`,
      metric: `>${MOBILE_HEAVY_MAX_WORDS} pal.`,
      affectedSlideNumbers: heavyReadSlides.map((s) => s.slideNumber),
      recommendation: `Comprima os slides sinalizados para 14–${MOBILE_IDEAL_MAX_WORDS} palavras totais (título + apoio) por lâmina.`,
    });
  }

  if (averageRetentionPercent < 78) {
    mathScore -= 12;
    const dropSlides = slideProfiles
      .filter((sp) => sp.estimatedRetentionPercent < 75)
      .map((sp) => sp.slideNumber);
    mathFindings.push({
      id: 'math-retention-low',
      disciplineId: 'matematica_ritmo',
      severity: 'alerta',
      title: `Curva de retenção média estimada abaixo da meta (${averageRetentionPercent}%)`,
      detail: `Sobrecarga textual ou repetição acumulada derrubou a retenção projetada para ${averageRetentionPercent}% (meta ≥ 78%).`,
      metric: `Retenção ${averageRetentionPercent}%`,
      affectedSlideNumbers: dropSlides.length > 0 ? dropSlides : heavyReadSlides.map((s) => s.slideNumber),
      recommendation: 'Alivie a carga de palavras nos slides intermediários e elimine sobreposições entre lâminas vizinhas.',
    });
  }

  mathScore = Math.round(clamp(mathScore, 15, 100));

  // =========================================================================
  // D4. DESIGN, GEOMETRIA VISUAL, TIPOGRAFIA & WCAG 2.1
  // =========================================================================
  const designFindings: AuditFindingItem[] = [];
  let designScore = 100;
  const activeColors = getActiveColors(briefing);
  const wcagTextBgRatio = round2(getContrastRatio(activeColors.text, activeColors.bg));
  const wcagAccentBgRatio = round2(getContrastRatio(activeColors.accent, activeColors.bg));
  const wcagLevel: TypographyScaleAudit['wcagLevel'] =
    wcagTextBgRatio >= 7
      ? 'AAA'
      : wcagTextBgRatio >= 4.5
      ? 'AA'
      : wcagTextBgRatio >= 3
      ? 'AA Grande'
      : 'Insuficiente';

  // Modular typographic scale ratio (base headline ~48px vs body ~26px scaled by active typography settings)
  const headingScale = typography.headingSizeScale ?? 1;
  const bodyScale = typography.bodySizeScale ?? 1;
  const effectiveRatio = round2((48 * headingScale) / Math.max(12, 26 * bodyScale));
  let nearestScale = CLASSICAL_MODULAR_SCALES[0];
  let smallestDiff = Infinity;
  for (const scale of CLASSICAL_MODULAR_SCALES) {
    const diff = Math.abs(effectiveRatio - scale.value);
    if (diff < smallestDiff) {
      smallestDiff = diff;
      nearestScale = scale;
    }
  }
  const deviationPercent = round1((smallestDiff / nearestScale.value) * 100);

  if (wcagTextBgRatio < 4.5) {
    designScore -= wcagTextBgRatio < 3 ? 35 : 18;
    designFindings.push({
      id: 'design-wcag-contrast',
      disciplineId: 'design_wcag',
      severity: wcagTextBgRatio < 3 ? 'critico' : 'alerta',
      title: `Contraste WCAG insuficiente (${wcagTextBgRatio}:1 · ${wcagLevel})`,
      detail: `A razão de luminância entre texto (${activeColors.text}) e fundo (${activeColors.bg}) está abaixo do mínimo WCAG AA (4.5:1).`,
      metric: `${wcagTextBgRatio}:1`,
      affectedSlideNumbers: safeSlides.map((s) => s.slideNumber),
      recommendation: 'Ajuste a paleta ou clique em "Corrigir" na barra de Correção Pontual acima.',
    });
  } else {
    designFindings.push({
      id: 'design-wcag-ok',
      disciplineId: 'design_wcag',
      severity: 'positivo',
      title: `Acessibilidade cromática WCAG ${wcagLevel} aprovada`,
      detail: `Razão de contraste primário ${wcagTextBgRatio}:1 e destaque ${wcagAccentBgRatio}:1 no formato ${getImageFormatSpec(briefing.imageFormat).ratioLabel}.`,
      metric: `${wcagTextBgRatio}:1 (${wcagLevel})`,
      affectedSlideNumbers: [],
    });
  }

  if (wcagAccentBgRatio < 3.0) {
    designScore -= 8;
    designFindings.push({
      id: 'design-accent-contrast',
      disciplineId: 'design_wcag',
      severity: 'alerta',
      title: `Contraste da cor de destaque baixo (${wcagAccentBgRatio}:1)`,
      detail: `A cor de destaque (${activeColors.accent}) sobre o fundo (${activeColors.bg}) está abaixo de 3.0:1 para elementos gráficos e kickers.`,
      metric: `${wcagAccentBgRatio}:1`,
      affectedSlideNumbers: [],
      recommendation: 'Use um tom de destaque mais luminoso/escuro para garantir leitura em telas sob sol.',
    });
  }

  if (effectiveRatio < 1.35 || effectiveRatio > 2.4) {
    designScore -= 12;
    designFindings.push({
      id: 'design-scale-ratio',
      disciplineId: 'design_wcag',
      severity: 'alerta',
      title: 'Razão modular tipográfica fora da zona harmônica',
      detail: `Proporção título/corpo em ${effectiveRatio}x (referência mais próxima: ${nearestScale.name} = ${nearestScale.value}x).`,
      metric: `${effectiveRatio}x`,
      affectedSlideNumbers: [],
      recommendation: 'Mantenha razão entre 1.45x e 2.05x para hierarquia clara sem colisão.',
    });
  }

  const visualOverflowCheck = visualQa.checks.find((c) => c.id === 'qa-ratio-safe-zone');
  if (visualOverflowCheck && visualOverflowCheck.status !== 'ok') {
    designScore -= 14;
    designFindings.push({
      id: 'design-safe-zone',
      disciplineId: 'design_wcag',
      severity: 'alerta',
      title: 'Risco geométrico na área segura do formato',
      detail: visualOverflowCheck.detail,
      affectedSlideNumbers: visualOverflowCheck.affectedSlideNumbers,
      recommendation: 'Ative a guia de Zona Segura no Estúdio de Slides e reduza linhas excedentes.',
    });
  }

  designScore = Math.round(clamp(designScore, 15, 100));

  // =========================================================================
  // D5. ENGENHARIA WEB, CONTRATOS DE SCHEMA & PERFORMANCE DE EXPORTAÇÃO
  // =========================================================================
  const engFindings: AuditFindingItem[] = [];
  let engScore = 100;

  const maxKicker = Math.max(0, ...safeSlides.map((s) => (s.kicker || '').length));
  const maxHeadline = Math.max(0, ...safeSlides.map((s) => (s.headline || '').length));
  const maxBody = Math.max(0, ...safeSlides.map((s) => (s.body || '').length));
  const maxVisualPrompt = Math.max(0, ...safeSlides.map((s) => (s.visualPrompt || '').length));
  const maxDesignTip = Math.max(0, ...safeSlides.map((s) => (s.designTip || '').length));

  const schemaChecks: SchemaBudgetCheck[] = [
    { field: 'kicker (etiqueta)', maxUsed: maxKicker, limit: 140, utilizationPercent: Math.round((maxKicker / 140) * 100), withinContract: maxKicker <= 140 },
    { field: 'headline (título)', maxUsed: maxHeadline, limit: 300, utilizationPercent: Math.round((maxHeadline / 300) * 100), withinContract: maxHeadline <= 300 },
    { field: 'body (apoio)', maxUsed: maxBody, limit: 800, utilizationPercent: Math.round((maxBody / 800) * 100), withinContract: maxBody <= 800 },
    { field: 'visualPrompt', maxUsed: maxVisualPrompt, limit: 500, utilizationPercent: Math.round((maxVisualPrompt / 500) * 100), withinContract: maxVisualPrompt <= 500 },
    { field: 'designTip', maxUsed: maxDesignTip, limit: 350, utilizationPercent: Math.round((maxDesignTip / 350) * 100), withinContract: maxDesignTip <= 350 },
    { field: 'slides[] (contagem)', maxUsed: safeSlides.length, limit: 12, utilizationPercent: Math.round((safeSlides.length / 12) * 100), withinContract: safeSlides.length >= 1 && safeSlides.length <= 12 },
    { field: 'hashtags[] (contagem)', maxUsed: hashtags.length, limit: 30, utilizationPercent: Math.round((hashtags.length / 30) * 100), withinContract: hashtags.length <= 30 },
  ];

  const violatedSchemas = schemaChecks.filter((c) => !c.withinContract);
  if (violatedSchemas.length > 0) {
    engScore -= Math.min(40, violatedSchemas.length * 16);
    engFindings.push({
      id: 'eng-schema-violation',
      disciplineId: 'engenharia_web',
      severity: 'critico',
      title: 'Teto do contrato de persistência Firestore excedido',
      detail: violatedSchemas.map((v) => `${v.field}: ${v.maxUsed}/${v.limit}`).join(' · '),
      affectedSlideNumbers: [],
      recommendation: 'Reduza os campos excedentes para manter sincronização em nuvem 100% válida.',
    });
  } else {
    engFindings.push({
      id: 'eng-schema-ok',
      disciplineId: 'engenharia_web',
      severity: 'positivo',
      title: 'Contratos de dados, UTF-8 e segurança íntegros',
      detail: `Todos os 7 limites de schema Firestore/Sync respeitados. Peso estimado de exportação: ~${visualQa.estimatedTotalSizeKb >= 1024 ? `${(visualQa.estimatedTotalSizeKb / 1024).toFixed(1)} MB` : `${visualQa.estimatedTotalSizeKb} KB`}.`,
      metric: `7/7 contratos OK`,
      affectedSlideNumbers: [],
    });
  }

  // Raw HTML/markup residue or corrupted UTF-8
  const htmlResidueSlides = safeSlides
    .filter((s) => /<\/?[a-z][\s\S]*?>/i.test(`${s.kicker} ${s.headline} ${s.body}`))
    .map((s) => s.slideNumber);
  if (htmlResidueSlides.length > 0) {
    engScore -= 18;
    engFindings.push({
      id: 'eng-html-residue',
      disciplineId: 'engenharia_web',
      severity: 'critico',
      title: 'Marcação HTML residual encontrada no texto do slide',
      detail: `Slides ${htmlResidueSlides.join(', ')} contêm tags HTML que podem quebrar a renderização em canvas.`,
      affectedSlideNumbers: htmlResidueSlides,
      recommendation: 'Remova tags HTML brutas deixando texto puro limpo.',
    });
  }

  const accentCheck = visualQa.checks.find((c) => c.id === 'qa-accents');
  if (accentCheck && accentCheck.status !== 'ok') {
    engScore -= 25;
    engFindings.push({
      id: 'eng-utf8-corruption',
      disciplineId: 'engenharia_web',
      severity: 'critico',
      title: 'Corrupção de codificação UTF-8 / acentuação',
      detail: accentCheck.detail,
      affectedSlideNumbers: accentCheck.affectedSlideNumbers,
      recommendation: 'Reescreva os caracteres acentuados corrompidos nos slides sinalizados.',
    });
  }

  engScore = Math.round(clamp(engScore, 15, 100));

  // =========================================================================
  // D6. ESTRATÉGIA, RETÓRICA ARISTOTÉLICA & FILOSOFIA
  // =========================================================================
  const rhetoricFindings: AuditFindingItem[] = [];
  let rhetoricScore = 100;

  const ethosHits = (allContentText.match(ETHOS_SIGNALS) || []).length;
  const pathosHits = (allContentText.match(PATHOS_SIGNALS) || []).length;
  const logosHits = (allContentText.match(LOGOS_SIGNALS) || []).length;
  const rhetoricHitsTotal = ethosHits + pathosHits + logosHits;
  const [ethosPercent, pathosPercent, logosPercent] = apportionPercentagesTo100([
    ethosHits,
    pathosHits,
    logosHits,
  ]);

  let dominantAxis: RhetoricBalance['dominantAxis'] = 'Equilibrado';
  if (rhetoricHitsTotal > 0) {
    if (ethosPercent >= 50) dominantAxis = 'Ethos (Autoridade)';
    else if (pathosPercent >= 50) dominantAxis = 'Pathos (Conexão Humana)';
    else if (logosPercent >= 50) dominantAxis = 'Logos (Lógica & Prova)';
  }

  const minRhetoricAxis = Math.min(ethosPercent, pathosPercent, logosPercent);
  let rhetoricDiagnosis =
    'Triângulo retórico equilibrado (Ethos + Pathos + Logos sustentam autoridade, empatia e prova).';
  if (rhetoricHitsTotal === 0) {
    rhetoricScore -= 10;
    rhetoricDiagnosis =
      'Baixa densidade de marcadores retóricos explícitos (nenhum sinal de autoridade, conexão ou prova detectado).';
    rhetoricFindings.push({
      id: 'rhet-low-density',
      disciplineId: 'retorica_estrategia',
      severity: 'alerta',
      title: 'Baixa densidade de marcadores persuasivos (Ethos / Pathos / Logos)',
      detail: 'O texto ainda não evidencia sinais claros de autoridade, conexão humana ou prova lógica.',
      metric: '0 sinais',
      affectedSlideNumbers: safeSlides.slice(0, 2).map((s) => s.slideNumber),
      recommendation: 'Incorpore pelo menos 1 evidência concreta (Logos), 1 referência prática (Ethos) e 1 conexão direta com o leitor (Pathos).',
    });
  } else if (minRhetoricAxis < 12) {
    rhetoricScore -= 14;
    const missingAxis =
      ethosPercent === minRhetoricAxis
        ? 'Ethos (autoridade/critério)'
        : pathosPercent === minRhetoricAxis
        ? 'Pathos (conexão humana/dor real)'
        : 'Logos (mecanismo lógico/prova)';
    rhetoricDiagnosis = `Desequilíbrio retórico: eixo ${missingAxis} sub-representado (${minRhetoricAxis}%).`;
    rhetoricFindings.push({
      id: 'rhet-imbalance',
      disciplineId: 'retorica_estrategia',
      severity: 'alerta',
      title: `Desequilíbrio na Tríade Aristotélica (${missingAxis})`,
      detail: `Distribuição atual: Ethos ${ethosPercent}% · Pathos ${pathosPercent}% · Logos ${logosPercent}%.`,
      metric: `E:${ethosPercent} P:${pathosPercent} L:${logosPercent}`,
      affectedSlideNumbers: [],
      recommendation: `Reforce ${missingAxis} em pelo menos 1 slide intermediário para elevar persuasão ética.`,
    });
  } else {
    rhetoricFindings.push({
      id: 'rhet-balance-ok',
      disciplineId: 'retorica_estrategia',
      severity: 'positivo',
      title: 'Tríade Retórica (Ethos / Pathos / Logos) harmônica',
      detail: `Ethos ${ethosPercent}% · Pathos ${pathosPercent}% · Logos ${logosPercent}%${cognitiveSummaryLabel ? ` · Matriz: ${cognitiveSummaryLabel}` : ''}.`,
      metric: `E:${ethosPercent} P:${pathosPercent} L:${logosPercent}`,
      affectedSlideNumbers: [],
    });
  }

  const briefingFidelityInv = invariants.invariants.find((i) => i.id === 'briefing_fidelity');
  if (briefingFidelityInv && briefingFidelityInv.status !== 'ok') {
    rhetoricScore -= 16;
    rhetoricFindings.push({
      id: 'rhet-briefing-drift',
      disciplineId: 'retorica_estrategia',
      severity: 'alerta',
      title: 'Desvio estratégico em relação ao Briefing',
      detail: briefingFidelityInv.summary,
      affectedSlideNumbers: briefingFidelityInv.affectedSlideNumbers,
      recommendation: briefingFidelityInv.recommendedAction || undefined,
    });
  }

  const ctaSins = deadlySins.filter((s) => s.category === 'cta_fraco' || s.category === 'capa_anuncio');
  if (ctaSins.length > 0) {
    rhetoricScore -= Math.min(20, ctaSins.length * 10);
    rhetoricFindings.push({
      id: 'rhet-cta-cover',
      disciplineId: 'retorica_estrategia',
      severity: 'alerta',
      title: 'Abertura ou fechamento estratégico com fricção',
      detail: ctaSins.map((s) => `Slide ${String(s.slideNumber).padStart(2, '0')}: ${s.label}`).join(' · '),
      affectedSlideNumbers: Array.from(new Set(ctaSins.map((s) => s.slideNumber))),
      recommendation: 'Alinhe capa e fechamento ao objetivo e canal definidos no briefing.',
    });
  }

  rhetoricScore = Math.round(clamp(rhetoricScore, 15, 100));

  // =========================================================================
  // D7. CIÊNCIAS EXATAS, EPISTEMOLOGIA & INTEGRIDADE FACTUAL
  // =========================================================================
  const epistemicFindings: AuditFindingItem[] = [];
  let epistemicScore = 100;

  if (claimRegistry.contradictoryCount > 0) {
    epistemicScore -= Math.min(40, claimRegistry.contradictoryCount * 20);
    epistemicFindings.push({
      id: 'epi-contradictory',
      disciplineId: 'epistemologia_factual',
      severity: 'critico',
      title: `${claimRegistry.contradictoryCount} afirmação(ões) marcada(s) como contraditória(s)`,
      detail: 'Existem afirmações fáticas em conflito que precisam ser reconciliadas antes da publicação.',
      affectedSlideNumbers: claimRegistry.claims
        .filter((c) => c.status === 'contraditoria' && c.slideNumber > 0)
        .map((c) => c.slideNumber),
      recommendation: 'Concilie os dados conflitantes na seção Integridade Factual.',
    });
  }

  if (claimRegistry.highRiskPendingCount > 0) {
    epistemicScore -= Math.min(28, claimRegistry.highRiskPendingCount * 8);
    epistemicFindings.push({
      id: 'epi-unsourced',
      disciplineId: 'epistemologia_factual',
      severity: 'alerta',
      title: `${claimRegistry.highRiskPendingCount} dado(s) ou garantia(s) sem fonte declarada`,
      detail: claimRegistry.claims
        .filter((c) => c.status === 'pendente')
        .slice(0, 3)
        .map((c) => `${c.slideNumber === 0 ? 'Legenda' : `Slide ${String(c.slideNumber).padStart(2, '0')}`}: "${c.excerpt}"`)
        .join(' · '),
      affectedSlideNumbers: Array.from(
        new Set(
          claimRegistry.claims
            .filter((c) => c.status === 'pendente' && c.slideNumber > 0)
            .map((c) => c.slideNumber)
        )
      ),
      recommendation: 'Adicione fonte/ano verificável ou reformule em tom qualitativo preciso.',
    });
  } else {
    epistemicFindings.push({
      id: 'epi-claims-clean',
      disciplineId: 'epistemologia_factual',
      severity: 'positivo',
      title: 'Rigor epistêmico e lastro factual em conformidade',
      detail:
        claimRegistry.totalClaims === 0
          ? 'Nenhuma estatística ou garantia absoluta sem fonte detectada.'
          : `${claimRegistry.totalClaims} afirmação(ões) rastreada(s) sem pendências de alto risco.`,
      metric: `${claimRegistry.highRiskPendingCount} pendentes`,
      affectedSlideNumbers: [],
    });
  }

  // Informal fallacies check
  let fallacyCount = 0;
  for (const slide of safeSlides) {
    const combined = `${slide.headline} ${slide.body}`;
    for (const rule of INFORMAL_FALLACY_PATTERNS) {
      const m = rule.pattern.exec(combined);
      if (m) {
        fallacyCount += 1;
        epistemicScore -= 9;
        epistemicFindings.push({
          id: `epi-fallacy-${slide.slideNumber}-${fallacyCount}`,
          disciplineId: 'epistemologia_factual',
          severity: rule.severity,
          title: `${rule.label} (Slide ${String(slide.slideNumber).padStart(2, '0')})`,
          detail: `Expressão sinalizada: "${m[0]}".`,
          affectedSlideNumbers: [slide.slideNumber],
          recommendation: 'Substitua afirmações absolutas por condições de contorno, escopo e evidência concreta.',
        });
      }
    }
  }

  epistemicScore = Math.round(clamp(epistemicScore, 15, 100));

  // =========================================================================
  // D8. ARTE, DIREÇÃO CRIATIVA & SEMIÓTICA VISUAL
  // =========================================================================
  const artFindings: AuditFindingItem[] = [];
  let artScore = 100;

  const slidesWithVisualPrompt = safeSlides.filter((s) => (s.visualPrompt || '').trim().length >= 16).length;
  const slidesWithDesignTip = safeSlides.filter((s) => (s.designTip || '').trim().length >= 12).length;
  const promptCoverage = safeSlides.length > 0 ? Math.round((slidesWithVisualPrompt / safeSlides.length) * 100) : 0;
  const tipCoverage = safeSlides.length > 0 ? Math.round((slidesWithDesignTip / safeSlides.length) * 100) : 0;

  if (promptCoverage < 80) {
    artScore -= 18;
    artFindings.push({
      id: 'art-prompt-gap',
      disciplineId: 'arte_semiotica',
      severity: 'alerta',
      title: 'Cobertura incompleta de Direção Visual por slide',
      detail: `Apenas ${promptCoverage}% dos slides possuem direção visual detalhada (visualPrompt).`,
      metric: `${promptCoverage}% cobertura`,
      affectedSlideNumbers: safeSlides
        .filter((s) => (s.visualPrompt || '').trim().length < 16)
        .map((s) => s.slideNumber),
      recommendation: 'Complete o prompt visual ou rode o Copiloto de Design para unificar a direção de arte.',
    });
  } else {
    artFindings.push({
      id: 'art-semiotics-ok',
      disciplineId: 'arte_semiotica',
      severity: 'positivo',
      title: 'Direção de arte e semiótica visual estruturadas',
      detail: `${promptCoverage}% dos slides com direção visual e ${tipCoverage}% com nota de composição${designPlan ? ` · Plano ativo: "${designPlan.artDirectionName}"` : ''}.`,
      metric: `${promptCoverage}% visual`,
      affectedSlideNumbers: [],
    });
  }

  if (tipCoverage < 80) {
    artScore -= 8;
    artFindings.push({
      id: 'art-tip-gap',
      disciplineId: 'arte_semiotica',
      severity: 'alerta',
      title: 'Notas de composição visual incompletas',
      detail: `Apenas ${tipCoverage}% dos slides trazem orientação composicional (designTip) para o estúdio.`,
      metric: `${tipCoverage}% notas`,
      affectedSlideNumbers: safeSlides
        .filter((s) => (s.designTip || '').trim().length < 12)
        .map((s) => s.slideNumber),
      recommendation: 'Use "Completar direção visual" na Correção Pontual ou execute o Copiloto de Design.',
    });
  }

  const repeatedHeadlineCheck = visualQa.checks.find((c) => c.id === 'qa-repetition');
  if (repeatedHeadlineCheck && repeatedHeadlineCheck.status !== 'ok') {
    artScore -= 16;
    artFindings.push({
      id: 'art-duplicate-headlines',
      disciplineId: 'arte_semiotica',
      severity: 'alerta',
      title: 'Repetição visual/editorial de títulos entre slides',
      detail: repeatedHeadlineCheck.detail,
      affectedSlideNumbers: repeatedHeadlineCheck.affectedSlideNumbers,
      recommendation: 'Dê identidade única a cada lâmina para preservar impacto visual.',
    });
  }

  artScore = Math.round(clamp(artScore, 15, 100));

  // =========================================================================
  // COMPOSE 8 DISCIPLINES + EXACT FACTORIZATION S = sum(w_k * s_k)
  // =========================================================================
  const rawDisciplines: Array<Omit<DisciplineAuditResult, 'weight' | 'weightedContribution' | 'weightedDeficit' | 'status'>> = [
    {
      id: 'linguistica',
      label: 'Linguística & Estilística PT-BR',
      shortLabel: 'Linguística',
      fieldSummary: 'Flesch PT-BR, riqueza lexical (TTR), entropia de Shannon, vícios e fluidez.',
      score: linguisticScore,
      keyMetrics: [
        { label: 'Flesch PT-BR', value: `${globalFlesch}/100`, ideal: '55–85' },
        { label: 'Riqueza (TTR)', value: `${Math.round(ttr * 100)}%`, ideal: '≥ 48%' },
        { label: 'Entropia H', value: `${shannonEntropy} bits`, ideal: '≥ 4.5' },
      ],
      findings: linguisticFindings,
    },
    {
      id: 'logica',
      label: 'Lógica Formal & Decomposição',
      shortLabel: 'Lógica Formal',
      fieldSummary: 'Coerência numérica/temporal, matriz TF-IDF inter-slide e cadeia dedutiva.',
      score: logicScore,
      keyMetrics: [
        { label: 'Contradições', value: `${contradictions.length}`, ideal: '0' },
        { label: 'Max cos(θ)', value: `${Math.round(maxSimilarity * 100)}%`, ideal: '< 45%' },
        { label: 'Pares Redund.', value: `${redundantPairs.length}`, ideal: '0' },
      ],
      findings: logicFindings,
    },
    {
      id: 'matematica_ritmo',
      label: 'Matemática Aplicada & Ritmo',
      shortLabel: 'Matemática',
      fieldSummary: 'Estatística descritiva (μ, σ, CV), janela de leitura e curva de retenção.',
      score: mathScore,
      keyMetrics: [
        { label: 'μ ± σ pal.', value: `${meanWords} ± ${stdDevWords}`, ideal: '14–24' },
        { label: 'Dispersão CV', value: `${Math.round(cv * 100)}%`, ideal: '≤ 40%' },
        { label: 'Retenção Est.', value: `${averageRetentionPercent}%`, ideal: '≥ 82%' },
      ],
      findings: mathFindings,
    },
    {
      id: 'design_wcag',
      label: 'Design, Geometria & WCAG 2.1',
      shortLabel: 'Design & WCAG',
      fieldSummary: 'Luminância relativa WCAG, razão modular tipográfica e área segura do formato.',
      score: designScore,
      keyMetrics: [
        { label: 'Contraste', value: `${wcagTextBgRatio}:1 (${wcagLevel})`, ideal: '≥ 4.5:1' },
        { label: 'Escala Tipo', value: `${effectiveRatio}x`, ideal: nearestScale.name },
        { label: 'Formato', value: getImageFormatSpec(briefing.imageFormat).ratioLabel },
      ],
      findings: designFindings,
    },
    {
      id: 'engenharia_web',
      label: 'Engenharia Web & Contratos',
      shortLabel: 'Eng. Web',
      fieldSummary: 'Tetos de schema Firestore, UTF-8, sanitização HTML e orçamento de exportação.',
      score: engScore,
      keyMetrics: [
        { label: 'Contratos', value: `${schemaChecks.filter((c) => c.withinContract).length}/${schemaChecks.length}`, ideal: '7/7' },
        { label: 'Peso Est.', value: visualQa.estimatedTotalSizeKb >= 1024 ? `${(visualQa.estimatedTotalSizeKb / 1024).toFixed(1)} MB` : `${visualQa.estimatedTotalSizeKb} KB` },
        { label: 'Canal', value: getPlatformSpec(briefing.platform).name },
      ],
      findings: engFindings,
    },
    {
      id: 'retorica_estrategia',
      label: 'Retórica, Filosofia & Estratégia',
      shortLabel: 'Retórica',
      fieldSummary: 'Equilíbrio Ethos/Pathos/Logos, aderência ao briefing e força de abertura/fechamento.',
      score: rhetoricScore,
      keyMetrics: [
        { label: 'Ethos / Pathos / Logos', value: `${ethosPercent}/${pathosPercent}/${logosPercent}%` },
        { label: 'Eixo Dominante', value: dominantAxis },
      ],
      findings: rhetoricFindings,
    },
    {
      id: 'epistemologia_factual',
      label: 'Ciências Exatas & Epistemologia',
      shortLabel: 'Epistemologia',
      fieldSummary: 'Rastreabilidade factual, detector de falácias informais e precisão epistêmica.',
      score: epistemicScore,
      keyMetrics: [
        { label: 'Afirmações', value: `${claimRegistry.totalClaims}` },
        { label: 'Sem Fonte', value: `${claimRegistry.highRiskPendingCount}`, ideal: '0' },
        { label: 'Falácias', value: `${fallacyCount}`, ideal: '0' },
      ],
      findings: epistemicFindings,
    },
    {
      id: 'arte_semiotica',
      label: 'Arte, Semiótica & Direção Visual',
      shortLabel: 'Arte & Semiótica',
      fieldSummary: 'Riqueza de direção visual, originalidade composicional e alinhamento estético.',
      score: artScore,
      keyMetrics: [
        { label: 'Dir. Visual', value: `${promptCoverage}%`, ideal: '100%' },
        { label: 'Notas Comp.', value: `${tipCoverage}%`, ideal: '100%' },
        { label: 'Plano Arte', value: designPlan ? 'Sincronizado' : 'Base' },
      ],
      findings: artFindings,
    },
  ];

  const disciplines: DisciplineAuditResult[] = rawDisciplines.map((d) => {
    const weight = profile.weights[d.id];
    const weightedContribution = round2(d.score * weight);
    const weightedDeficit = round2((100 - d.score) * weight);
    return {
      ...d,
      weight,
      weightedContribution,
      weightedDeficit,
      status: classifyDisciplineStatus(d.score),
    };
  });

  // Exact floating-point factorization S = sum(w_k * s_k) without accumulated rounding drift
  const exactCompositeSum = disciplines.reduce((sum, d) => sum + d.score * d.weight, 0);
  const compositeScore = round1(clamp(exactCompositeSum, 0, 100));
  const compositeScoreRounded = Math.round(compositeScore);

  // What-If Sensitivity Simulation: ranked by largest weighted deficit gain when raised to 95
  const whatIfSimulations: WhatIfGainSimulation[] = disciplines
    .filter((d) => d.score < 95)
    .map((d) => {
      const targetScore = 95;
      const gain = round1((targetScore - d.score) * d.weight);
      const firstActionable = d.findings.find((f) => f.recommendation)?.recommendation ||
        `Elevar ${d.shortLabel} de ${d.score} para ${targetScore} pontos.`;
      return {
        disciplineId: d.id,
        disciplineLabel: d.label,
        currentScore: d.score,
        targetScore,
        projectedGlobalGainPoints: gain,
        primaryAction: firstActionable,
      };
    })
    .filter((sim) => sim.projectedGlobalGainPoints >= 0.3)
    .sort((a, b) => b.projectedGlobalGainPoints - a.projectedGlobalGainPoints)
    .slice(0, 5);

  const severityRank: Record<AuditFindingItem['severity'], number> = {
    critico: 0,
    alerta: 1,
    info: 2,
    positivo: 3,
  };

  const topPriorities = disciplines
    .flatMap((d) => d.findings)
    .filter((f) => f.severity === 'critico' || f.severity === 'alerta')
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
    .slice(0, 8);

  const formulaSummary =
    `S = Σ(wₖ · sₖ) = ` +
    disciplines.map((d) => `${d.weight.toFixed(2)}×${d.score}`).join(' + ') +
    ` = ${compositeScore.toFixed(1)}/100`;

  return {
    generatedAtIso: new Date().toISOString(),
    profile,
    compositeScore,
    compositeScoreRounded,
    gradeLabel: classifyGlobalGrade(compositeScore),
    disciplines,
    mathTelemetry: {
      totalWords,
      meanWordsPerSlide: meanWords,
      stdDevWords,
      coefficientOfVariation: cv,
      minWordsSlide,
      maxWordsSlide,
      fleschPtBrIndex: globalFlesch,
      fleschBandLabel: classifyFleschPtBrBand(globalFlesch),
      lexicalRichnessTtr: ttr,
      shannonEntropyBits: shannonEntropy,
      estimatedTotalReadSeconds,
      informationRateBitsPerSec,
      averageRetentionPercent,
      maxPairwiseSimilarity: maxSimilarity,
    },
    similarityMatrix,
    redundantPairs,
    slideProfiles,
    rhetoricBalance: {
      ethosPercent,
      pathosPercent,
      logosPercent,
      dominantAxis,
      diagnosis: rhetoricDiagnosis,
    },
    typographyAudit: {
      headingScale,
      bodyScale,
      effectiveRatio,
      nearestClassicalRatioName: nearestScale.name,
      nearestClassicalRatioValue: nearestScale.value,
      deviationPercent,
      wcagTextBgRatio,
      wcagAccentBgRatio,
      wcagLevel,
    },
    schemaChecks,
    whatIfSimulations,
    topPriorities,
    formulaSummary,
  };
}

export interface NeuralMultidisciplinaryVerdict {
  source: 'gemini_interactions';
  modelUsed: string;
  profileId: AuditProfileId;
  executedAtIso: string;
  executiveVerdict: string;
  logicalDecomposition: {
    corePremises: string[];
    inferentialChain: string;
    logicalGaps: string[];
    devilsAdvocateCritique: string;
  };
  linguisticAndRhetoricalInsights: string[];
  artAndDesignCritique: string[];
  scientificAndEpistemicReview: string[];
  rootCauseRemediationPlan: Array<{
    slideNumber: number | null;
    discipline: string;
    priority: 'critica' | 'alta' | 'media';
    diagnosis: string;
    surgicalAction: string;
  }>;
}

/**
 * Generates a structured Markdown technical dossier combining the 8-discipline deterministic
 * mathematical factorization and the optional deep neural multidisciplinary verdict.
 */
export function exportMultidisciplinaryAuditMarkdown(
  audit: MultidisciplinaryAuditReport,
  briefing: CarouselBriefing,
  neuralVerdict?: NeuralMultidisciplinaryVerdict | null
): string {
  const lines: string[] = [];
  lines.push(`# Dossiê Técnico de Auditoria Multidisciplinar`);
  lines.push('');
  lines.push(`- **Tema:** ${briefing.theme || 'Sem tema'}`);
  lines.push(`- **Perfil de Rigor:** ${audit.profile.label}`);
  lines.push(`- **Índice Composto:** **${audit.compositeScore.toFixed(1)}/100** (${audit.gradeLabel})`);
  lines.push(`- **Fórmula Auditável:** \`${audit.formulaSummary}\``);
  lines.push('');
  lines.push(`## 1. Decomposição & Fatoração nas 8 Disciplinas`);
  lines.push('');
  lines.push(`| Disciplina | Nota | Peso (wₖ) | Contribuição (wₖ·sₖ) | Déficit Ponderado | Status |`);
  lines.push(`| :--- | :---: | :---: | :---: | :---: | :---: |`);
  for (const d of audit.disciplines) {
    lines.push(
      `| **${d.label}** | ${d.score}/100 | ${(d.weight * 100).toFixed(0)}% | ${d.weightedContribution.toFixed(2)} | -${d.weightedDeficit.toFixed(2)} | ${d.status} |`
    );
  }
  lines.push('');
  lines.push(`## 2. Telemetria Matemática, Linguística & Semiótica`);
  lines.push('');
  lines.push(`- **Palavras Totais:** ${audit.mathTelemetry.totalWords} (μ = ${audit.mathTelemetry.meanWordsPerSlide} · σ = ${audit.mathTelemetry.stdDevWords} · CV = ${Math.round(audit.mathTelemetry.coefficientOfVariation * 100)}%)`);
  lines.push(`- **Flesch PT-BR:** ${audit.mathTelemetry.fleschPtBrIndex}/100 (${audit.mathTelemetry.fleschBandLabel})`);
  lines.push(`- **Riqueza Lexical (TTR):** ${Math.round(audit.mathTelemetry.lexicalRichnessTtr * 100)}% · **Entropia de Shannon:** ${audit.mathTelemetry.shannonEntropyBits} bits/token`);
  lines.push(`- **Tempo Estimado de Leitura Mobile:** ~${audit.mathTelemetry.estimatedTotalReadSeconds}s · **Retenção Média Estimada:** ${audit.mathTelemetry.averageRetentionPercent}%`);
  lines.push(`- **Tríade Retórica:** Ethos ${audit.rhetoricBalance.ethosPercent}% · Pathos ${audit.rhetoricBalance.pathosPercent}% · Logos ${audit.rhetoricBalance.logosPercent}%`);
  lines.push(`- **Contraste WCAG 2.1:** ${audit.typographyAudit.wcagTextBgRatio}:1 (${audit.typographyAudit.wcagLevel}) · **Razão Tipográfica:** ${audit.typographyAudit.effectiveRatio}x`);
  lines.push('');

  if (audit.whatIfSimulations.length > 0) {
    lines.push(`## 3. Simulação de Alavancagem (Análise de Sensibilidade)`);
    lines.push('');
    for (const sim of audit.whatIfSimulations) {
      lines.push(
        `- **${sim.disciplineLabel}** (${sim.currentScore} → ${sim.targetScore}): **+${sim.projectedGlobalGainPoints.toFixed(1)} pts no índice global** — ${sim.primaryAction}`
      );
    }
    lines.push('');
  }

  if (neuralVerdict) {
    lines.push(`## 4. Parecer Neural Multidisciplinar (${neuralVerdict.modelUsed})`);
    lines.push('');
    lines.push(neuralVerdict.executiveVerdict);
    lines.push('');
    lines.push(`### Decomposição Lógica & Advogado do Diabo`);
    lines.push(`- **Cadeia Inferencial:** ${neuralVerdict.logicalDecomposition.inferentialChain}`);
    lines.push(`- **Contra-Argumento Crítico:** ${neuralVerdict.logicalDecomposition.devilsAdvocateCritique}`);
    if (neuralVerdict.rootCauseRemediationPlan.length > 0) {
      lines.push('');
      lines.push(`### Plano Cirúrgico por Causa Raiz`);
      for (const item of neuralVerdict.rootCauseRemediationPlan) {
        const loc = item.slideNumber ? `Slide ${String(item.slideNumber).padStart(2, '0')}` : 'Geral';
        lines.push(`- **[${item.priority.toUpperCase()} · ${loc} · ${item.discipline}]** ${item.diagnosis} → _${item.surgicalAction}_`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

export type SurgicalAuditFixKind =
  | 'fix_wcag_contrast'
  | 'fix_typography_scale'
  | 'fix_html_and_vices'
  | 'fix_missing_visual_direction'
  | 'fix_schema_ceilings'
  | 'fix_all_safe';

export interface SurgicalAuditFixOption {
  kind: SurgicalAuditFixKind;
  disciplineId: AuditDisciplineId;
  label: string;
  impactPreview: string;
  safeDeterministic: true;
}

export interface SurgicalAuditFixPatch {
  summary: string;
  appliedCount: number;
  briefingPatch?: Partial<CarouselBriefing>;
  typographyPatch?: Partial<TypographySettings>;
  updatedSlides?: SlideItem[];
}

function cleanTextHtmlAndVices(text: string): string {
  if (!text) return '';
  return text
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\b(vou|vai|vamos|iremos|estarei|estaremos)\s+estar\s+([a-zà-ú]+)ando\b/gi, (_, _aux, stem) => `${stem}ar`)
    .replace(/\b(vou|vai|vamos|iremos|estarei|estaremos)\s+estar\s+([a-zà-ú]+)endo\b/gi, (_, _aux, stem) => `${stem}er`)
    .replace(/\b(vou|vai|vamos|iremos|estarei|estaremos)\s+estar\s+([a-zà-ú]+)indo\b/gi, (_, _aux, stem) => `${stem}ir`)
    .replace(/\belo de liga[cç][aã]o\b/gi, 'elo')
    .replace(/\bsubir para cima\b/gi, 'subir')
    .replace(/\bdescer para baixo\b/gi, 'descer')
    .replace(/\bentrar para dentro\b/gi, 'entrar')
    .replace(/\bsair para fora\b/gi, 'sair')
    .replace(/\b(h[aá]\s+\d+\s+(?:anos?|meses?|dias?))\s+atr[aá]s\b/gi, '$1')
    .replace(/\ba n[ií]vel de\b/gi, 'em termos de')
    .replace(/\bno que tange\b/gi, 'sobre')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function safeTruncateAtWord(text: string, limit: number): string {
  if (!text || text.length <= limit) return text;
  const sliced = text.slice(0, Math.max(1, limit - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > limit * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:\s]+$/, '')}.`;
}

/**
 * Lists all immediately actionable, 100% deterministic, reversible surgical fixes
 * detected by the Multidisciplinary Audit Engine.
 */
export function listAvailableSurgicalFixes(
  audit: MultidisciplinaryAuditReport,
  slides: SlideItem[]
): SurgicalAuditFixOption[] {
  const options: SurgicalAuditFixOption[] = [];

  if (audit.typographyAudit.wcagTextBgRatio < 4.5) {
    options.push({
      kind: 'fix_wcag_contrast',
      disciplineId: 'design_wcag',
      label: 'Corrigir Contraste para WCAG AAA',
      impactPreview: `Eleva contraste de ${audit.typographyAudit.wcagTextBgRatio}:1 para ≥ 11:1 preservando a identidade escura/clara.`,
      safeDeterministic: true,
    });
  }

  if (audit.typographyAudit.effectiveRatio < 1.35 || audit.typographyAudit.effectiveRatio > 2.4) {
    options.push({
      kind: 'fix_typography_scale',
      disciplineId: 'design_wcag',
      label: 'Calibrar Escala Tipográfica Modular',
      impactPreview: `Ajusta proporção título/corpo de ${audit.typographyAudit.effectiveRatio}x para ~1.85x (zona áurea legível).`,
      safeDeterministic: true,
    });
  }

  const hasHtmlOrVice = slides.some((s) => {
    const raw = `${s.kicker} ${s.headline} ${s.body}`;
    return cleanTextHtmlAndVices(raw) !== raw.replace(/\s{2,}/g, ' ').trim();
  });
  if (hasHtmlOrVice) {
    options.push({
      kind: 'fix_html_and_vices',
      disciplineId: 'linguistica',
      label: 'Limpar HTML Residual & Vícios PT-BR',
      impactPreview: 'Remove tags HTML acidentais, gerundismos e pleonasmos mantendo o sentido exato.',
      safeDeterministic: true,
    });
  }

  const missingVisualCount = slides.filter(
    (s) => (s.visualPrompt || '').trim().length < 16 || (s.designTip || '').trim().length < 12
  ).length;
  if (missingVisualCount > 0) {
    options.push({
      kind: 'fix_missing_visual_direction',
      disciplineId: 'arte_semiotica',
      label: `Completar Direção Visual (${missingVisualCount} slide${missingVisualCount > 1 ? 's' : ''})`,
      impactPreview: 'Preenche prompts visuais e notas de composição faltantes sem alterar o texto dos slides.',
      safeDeterministic: true,
    });
  }

  const violatedSchema = audit.schemaChecks.some(
    (c) => !c.withinContract && c.field !== 'slides[] (contagem)' && c.field !== 'hashtags[] (contagem)'
  );
  if (violatedSchema) {
    options.push({
      kind: 'fix_schema_ceilings',
      disciplineId: 'engenharia_web',
      label: 'Ajustar Campos aos Tetos do Contrato',
      impactPreview: 'Enquadra campos excedentes nos limites exatos do Firestore sem perda brusca de frase.',
      safeDeterministic: true,
    });
  }

  return options;
}

/**
 * Executes a deterministic, pure, side-effect-free surgical correction patch
 * that the UI applies with an automatic Undo snapshot.
 */
export function executeSurgicalAuditFix(params: {
  kind: SurgicalAuditFixKind;
  briefing: CarouselBriefing;
  slides: SlideItem[];
  typography: TypographySettings;
}): SurgicalAuditFixPatch {
  const { kind, briefing, slides, typography } = params;
  const actionsDone: string[] = [];
  let briefingPatch: Partial<CarouselBriefing> | undefined;
  let typographyPatch: Partial<TypographySettings> | undefined;
  let workingSlides = slides.map((s) => ({ ...s }));
  let slidesModified = false;

  const shouldRun = (target: SurgicalAuditFixKind) => kind === target || kind === 'fix_all_safe';

  if (shouldRun('fix_wcag_contrast')) {
    const activeColors = getActiveColors(briefing);
    const ratio = getContrastRatio(activeColors.text, activeColors.bg);
    if (ratio < 4.5) {
      // Pick high-contrast text against current bg (dark vs light luminance)
      const contrastWithLight = getContrastRatio('#F8FAFC', activeColors.bg);
      const contrastWithDark = getContrastRatio('#0F172A', activeColors.bg);
      const useLightText = contrastWithLight >= contrastWithDark;
      const safeBg = useLightText
        ? contrastWithLight >= 7 ? activeColors.bg : '#0F172A'
        : contrastWithDark >= 7 ? activeColors.bg : '#F8FAFC';
      const safeText = useLightText ? '#F8FAFC' : '#0F172A';
      const safeAccent = useLightText ? '#FBBF24' : '#B45309';

      briefingPatch = {
        ...briefingPatch,
        paletteId: 'custom',
        customColors: {
          bg: safeBg,
          text: safeText,
          accent: safeAccent,
        },
      };
      actionsDone.push(`Contraste WCAG corrigido para ${getContrastRatio(safeText, safeBg).toFixed(1)}:1`);
    }
  }

  if (shouldRun('fix_typography_scale')) {
    const effectiveRatio = (48 * (typography.headingSizeScale ?? 1)) / Math.max(12, 26 * (typography.bodySizeScale ?? 1));
    if (effectiveRatio < 1.35 || effectiveRatio > 2.4) {
      typographyPatch = {
        ...typographyPatch,
        headingSizeScale: 1.0,
        bodySizeScale: 1.0,
      };
      actionsDone.push('Escala tipográfica calibrada para proporção harmônica (1.85x)');
    }
  }

  if (shouldRun('fix_html_and_vices')) {
    let cleanedSlides = 0;
    workingSlides = workingSlides.map((s) => {
      const nextKicker = cleanTextHtmlAndVices(s.kicker);
      const nextHeadline = cleanTextHtmlAndVices(s.headline);
      const nextBody = cleanTextHtmlAndVices(s.body);
      if (nextKicker !== s.kicker || nextHeadline !== s.headline || nextBody !== s.body) {
        cleanedSlides += 1;
        slidesModified = true;
        return { ...s, kicker: nextKicker, headline: nextHeadline, body: nextBody };
      }
      return s;
    });
    if (cleanedSlides > 0) {
      actionsDone.push(`HTML residual e vícios PT-BR limpos em ${cleanedSlides} slide(s)`);
    }
  }

  if (shouldRun('fix_missing_visual_direction')) {
    let completedCount = 0;
    workingSlides = workingSlides.map((s) => {
      let changed = false;
      let visualPrompt = s.visualPrompt || '';
      let designTip = s.designTip || '';
      if (visualPrompt.trim().length < 16) {
        visualPrompt = `Composição editorial limpa de alto contraste ilustrando "${(s.headline || briefing.theme || 'tema central').slice(0, 85)}", com espaço negativo amplo para tipografia.`;
        changed = true;
      }
      if (designTip.trim().length < 12) {
        designTip = 'Preserve zona segura mobile, contraste WCAG ≥ 7:1 e foco único por lâmina.';
        changed = true;
      }
      if (changed) {
        completedCount += 1;
        slidesModified = true;
        return { ...s, visualPrompt: visualPrompt.slice(0, 500), designTip: designTip.slice(0, 350) };
      }
      return s;
    });
    if (completedCount > 0) {
      actionsDone.push(`Direção visual e notas de composição completadas em ${completedCount} slide(s)`);
    }
  }

  if (shouldRun('fix_schema_ceilings')) {
    let trimmedCount = 0;
    workingSlides = workingSlides.map((s) => {
      const nextKicker = safeTruncateAtWord(s.kicker || '', 140);
      const nextHeadline = safeTruncateAtWord(s.headline || '', 300);
      const nextBody = safeTruncateAtWord(s.body || '', 800);
      const nextVisual = safeTruncateAtWord(s.visualPrompt || '', 500);
      const nextTip = safeTruncateAtWord(s.designTip || '', 350);
      if (
        nextKicker !== (s.kicker || '') ||
        nextHeadline !== (s.headline || '') ||
        nextBody !== (s.body || '') ||
        nextVisual !== (s.visualPrompt || '') ||
        nextTip !== (s.designTip || '')
      ) {
        trimmedCount += 1;
        slidesModified = true;
        return {
          ...s,
          kicker: nextKicker,
          headline: nextHeadline,
          body: nextBody,
          visualPrompt: nextVisual,
          designTip: nextTip,
        };
      }
      return s;
    });
    if (trimmedCount > 0) {
      actionsDone.push(`Tetos de contrato Firestore enquadrados em ${trimmedCount} slide(s)`);
    }
  }

  return {
    summary:
      actionsDone.length > 0
        ? `Auditoria aplicou ${actionsDone.length} correção(ões) pontual(is): ${actionsDone.join(' · ')}.`
        : 'Nenhuma correção determinística pendente — todos os indicadores automáticos já estão conformes.',
    appliedCount: actionsDone.length,
    briefingPatch,
    typographyPatch,
    updatedSlides: slidesModified ? workingSlides : undefined,
  };
}

export type AuditHandoffTargetStep = 'briefing' | 'copy' | 'design' | 'studio';

export interface AuditHandoffPacket {
  targetStep: AuditHandoffTargetStep;
  stepOrder: 1 | 2 | 3 | 4;
  stageLabel: string;
  copilotName: string;
  stageScore: number;
  compositeAuditScore: number;
  profileLabel: string;
  directives: string[];
  affectedSlideNumbers: number[];
  promptInjectionText: string;
  generatedAtIso: string;
}

/**
 * Orchestrates cross-copilot communication strictly following the 4-step Editorial Hierarchy:
 * 1. Briefing -> 2. Copy -> 3. Design -> 4. Slides.
 * Maps each discipline's score, findings, and optional Neural Council recommendations to the
 * exact upstream copilot responsible for solving it without gaps or regressions.
 */
export function buildEditorialHierarchyHandoffs(
  audit: MultidisciplinaryAuditReport,
  neuralVerdict?: NeuralMultidisciplinaryVerdict | null
): AuditHandoffPacket[] {
  const byId = new Map(audit.disciplines.map((d) => [d.id, d]));
  const avg = (ids: AuditDisciplineId[]) => {
    const vals = ids.map((id) => byId.get(id)?.score ?? 100);
    return Math.round(vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length));
  };

  const collectStage = (
    ids: AuditDisciplineId[],
    neuralDisciplineRegex: RegExp
  ): { directives: string[]; slides: number[] } => {
    const directives: string[] = [];
    const slideSet = new Set<number>();

    for (const id of ids) {
      const disc = byId.get(id);
      if (!disc) continue;
      for (const f of disc.findings) {
        if (f.severity === 'critico' || f.severity === 'alerta') {
          directives.push(
            `[${disc.shortLabel}] ${f.title}${f.recommendation ? ` — ${f.recommendation}` : ''}`
          );
          f.affectedSlideNumbers.forEach((n) => slideSet.add(n));
        }
      }
    }

    if (neuralVerdict) {
      for (const item of neuralVerdict.rootCauseRemediationPlan) {
        if (neuralDisciplineRegex.test(item.discipline)) {
          const loc = item.slideNumber ? `Slide ${String(item.slideNumber).padStart(2, '0')}` : 'Geral';
          directives.push(`[Conselho Neural · ${loc}] ${item.diagnosis} -> ${item.surgicalAction}`);
          if (item.slideNumber) slideSet.add(item.slideNumber);
        }
      }
    }

    return {
      directives: Array.from(new Set(directives)).slice(0, 6),
      slides: Array.from(slideSet).sort((a, b) => a - b),
    };
  };

  const buildPacket = (
    targetStep: AuditHandoffTargetStep,
    stepOrder: 1 | 2 | 3 | 4,
    stageLabel: string,
    copilotName: string,
    ids: AuditDisciplineId[],
    neuralRegex: RegExp,
    fallbackDirective: string
  ): AuditHandoffPacket => {
    const stageScore = avg(ids);
    const { directives, slides } = collectStage(ids, neuralRegex);
    const effectiveDirectives = directives.length > 0 ? directives : [fallbackDirective];
    const promptInjectionText = [
      `[DIRETRIZES DA AUDITORIA MULTIDISCIPLINAR (${audit.compositeScore.toFixed(1)}/100 · ${audit.profile.shortLabel})]:`,
      ...effectiveDirectives.map((d, idx) => `${idx + 1}. ${d}`),
    ].join('\n');

    return {
      targetStep,
      stepOrder,
      stageLabel,
      copilotName,
      stageScore,
      compositeAuditScore: audit.compositeScore,
      profileLabel: audit.profile.label,
      directives,
      affectedSlideNumbers: slides,
      promptInjectionText,
      generatedAtIso: audit.generatedAtIso,
    };
  };

  return [
    buildPacket(
      'briefing',
      1,
      '01. Briefing',
      'Copiloto de Briefing',
      ['retorica_estrategia', 'epistemologia_factual'],
      /(estrat|brief|ret[oó]r|filosof|epistem|factual)/i,
      'Briefing alinhado: mantenha promessa central, público, sensibilidade e rigor factual consistentes.'
    ),
    buildPacket(
      'copy',
      2,
      '02. Copy',
      'Copiloto de Copy',
      ['linguistica', 'logica', 'matematica_ritmo'],
      /(lingu|copy|l[oó]gic|matem|ritmo|redac|texto|narrat)/i,
      'Copy sólida: preserve fluidez PT-BR, ortogonalidade entre slides e janela mobile de 3 segundos.'
    ),
    buildPacket(
      'design',
      3,
      '03. Design',
      'Copiloto de Design',
      ['design_wcag', 'arte_semiotica'],
      /(design|arte|visual|wcag|tipograf|semi[oó]t|est[eé]t)/i,
      'Direção de arte íntegra: preserve contraste WCAG, proporção modular e hierarquia tipográfica.'
    ),
    buildPacket(
      'studio',
      4,
      '04. Slides',
      'Estúdio de Slides',
      ['engenharia_web', 'matematica_ritmo'],
      /(engenharia|schema|slide|layout|composi|export)/i,
      'Estúdio em conformidade: contratos de schema, acentuação UTF-8 e área segura validados.'
    ),
  ];
}


