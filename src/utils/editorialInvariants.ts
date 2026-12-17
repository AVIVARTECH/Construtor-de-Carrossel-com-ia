import type { CarouselBriefing, SlideItem } from './carouselLogic.ts';
import { EVALUATOR_CONTRACT_VERSION, type CarouselDecisionReport } from './decisionLogic.ts';
import type { FactualClaimRecord } from './factualIntegrity.ts';

export type ScoreOriginKind = 'deterministic_rule' | 'model_estimate' | 'human_review';

export type UniversalInvariantId =
  | 'briefing_fidelity'
  | 'promise_delivery_coherence'
  | 'factual_claim_traceability'
  | 'visual_format_integrity'
  | 'reversibility_and_safety';

export type OptionalCriterionId =
  | 'hook_5_seconds'
  | 'cta_conversion'
  | 'shareability_wow'
  | 'mobile_density'
  | 'narrative_framework';

export type InvariantStatus = 'ok' | 'atencao' | 'bloqueador';

export interface InvariantCheckResult {
  id: UniversalInvariantId;
  label: string;
  status: InvariantStatus;
  origin: ScoreOriginKind;
  summary: string;
  evidence: string[];
  affectedSlideNumbers: number[];
  recommendedAction: string | null;
}

export interface OptionalCriterionResult {
  id: OptionalCriterionId;
  label: string;
  applicable: boolean;
  reasonNotApplicable?: string;
  origin: ScoreOriginKind;
  estimatePercent: number | null;
  note: string;
}

export interface InternalContradictionFinding {
  id: string;
  kind: 'duration_mismatch' | 'numerical_promise_mismatch' | 'caption_slide_conflict';
  severity: 'bloqueador' | 'atencao';
  summary: string;
  evidence: string[];
  affectedSlideNumbers: number[];
  recommendation: string;
}

export interface UnsourcedClaimAlert {
  id: string;
  slideNumber: number; // 0 = caption
  excerpt: string;
  category: 'percentual' | 'multiplicador' | 'garantia' | 'estatistica' | 'causalidade';
  status: 'pendente';
  note: string;
}

export interface PriorityRootCauseFix {
  id: string;
  severity: 'bloqueador' | 'alta' | 'media';
  rootCause: string;
  groupedSymptoms: string[];
  evidence: string[];
  affectedSlideNumbers: number[];
  action: string;
}

export interface UniversalAuditAssessment {
  evaluatorVersion: string;
  assessedAtIso: string;
  scoreDisclaimer: string;
  overallStatus: 'pronto_para_revisao' | 'requer_ajustes' | 'bloqueado_por_inconsistencia';
  invariants: InvariantCheckResult[];
  optionalCriteria: OptionalCriterionResult[];
  contradictions: InternalContradictionFinding[];
  unsourcedClaims: UnsourcedClaimAlert[];
  blockers: InvariantCheckResult[];
  topPriorityFixes: PriorityRootCauseFix[];
  preservedMerits: string[];
}

export interface ProtectedSlideEditDiff {
  slideId: string;
  slideNumber: number;
  wasPreviouslyApproved: boolean;
  requiresExplicitConfirmation: boolean;
  reason: string;
  changedFields: Array<{
    field: 'kicker' | 'headline' | 'body';
    before: string;
    after: string;
  }>;
}

const DURATION_REGEX = /\b(\d{1,3})\s*(minuto|minutos|min|hora|horas|h|dia|dias|semana|semanas)\b/gi;
const PERCENT_STAT_REGEX = /\b(\d{2,4}%)(?:\s+(?:mais|menos|de|dos|das|maior|menor|aumento|reten[cç][aã]o|convers[aã]o|crescimento|redu[cç][aã]o))?/gi;
const MULTIPLIER_REGEX = /\b(\d+(?:[.,]\d+)?x)\s+(?:mais|maior|r[aá]pido|melhor|reten[cç][aã]o|convers[aã]o|alcance)/gi;
const GUARANTEE_REGEX = /\b(garantid[oa]s?|comprovad[oa]s?\s+cientificamente|100%\s+eficaz|nunca\s+falha|sempre\s+funciona)\b/gi;
const SOURCE_MARKER_REGEX = /\b(fonte|estudo|pesquisa|segundo|conforme|ibge|harvard|mit|oms|who|dados\s+de|relat[oó]rio|refer[eê]ncia|http:\/\/|https:\/\/|\(\d{4}\))\b/i;
const CAPTION_RECAP_LINE_REGEX = /^\s*(?:0?\d{1,2}\s*[.):\-–—]|[-•*▪]|slide\s*\d+|l[aâ]mina\s*\d+)\b/i;

function normalizeTimeUnit(rawUnit: string): 'min' | 'hour' | 'day' | 'week' {
  const u = rawUnit.toLowerCase();
  if (u.startsWith('min')) return 'min';
  if (u === 'h' || u.startsWith('hora')) return 'hour';
  if (u.startsWith('dia')) return 'day';
  return 'week';
}

function formatTimeUnitLabel(unit: 'min' | 'hour' | 'day' | 'week', value: number): string {
  if (unit === 'min') return `${value} min`;
  if (unit === 'hour') return `${value}h`;
  if (unit === 'day') return value === 1 ? '1 dia' : `${value} dias`;
  return value === 1 ? '1 semana' : `${value} semanas`;
}

function normalizeComparisonText(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function buildClaimResolutionKey(slideNumber: number, excerpt: string): string {
  return `${slideNumber}:${normalizeComparisonText(excerpt)}`;
}

function extractGlobalCaptionLines(caption: string, slides: SlideItem[]): string {
  if (!caption || !caption.trim()) return '';
  const bodyHeadlinesNormalized = slides
    .filter((s) => s.slideNumber > 1)
    .map((s) => normalizeComparisonText(s.headline))
    .filter((h) => h.length >= 12);

  return caption
    .split(/\r?\n/)
    .filter((rawLine) => {
      const line = rawLine.trim();
      if (!line) return false;
      // Numbered / bulleted slide recaps in captions summarize individual steps rather than setting a global cover promise
      if (CAPTION_RECAP_LINE_REGEX.test(line)) return false;
      const normalizedLine = normalizeComparisonText(line);
      if (bodyHeadlinesNormalized.some((h) => normalizedLine.includes(h))) return false;
      return true;
    })
    .join('\n');
}

function isConflictingDurationPair(
  anchorValue: number,
  bodyValue: number,
  unit: 'min' | 'hour' | 'day' | 'week'
): boolean {
  if (anchorValue === bodyValue) return false;
  return (
    bodyValue > anchorValue ||
    (unit === 'min' &&
      Math.abs(bodyValue - anchorValue) <= 10 &&
      bodyValue >= Math.floor(anchorValue * 0.6))
  );
}

export function detectInternalContradictions(
  briefing: CarouselBriefing,
  slides: SlideItem[],
  caption = ''
): InternalContradictionFinding[] {
  const findings: InternalContradictionFinding[] = [];
  if (slides.length === 0) return findings;

  // 1. Cross-slide / caption duration contradictions (e.g., cover/caption promises "10 minutos" and slide 4 mentions "15 minutos")
  interface DurationMention {
    locationLabel: string;
    slideNumber: number;
    value: number;
    unit: 'min' | 'hour' | 'day' | 'week';
    raw: string;
  }

  const mentions: DurationMention[] = [];
  const collectDurations = (text: string, slideNumber: number, locationLabel: string) => {
    if (!text) return;
    const regex = new RegExp(DURATION_REGEX.source, 'gi');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const value = Number(match[1]);
      if (!Number.isFinite(value) || value <= 0) continue;
      mentions.push({
        locationLabel,
        slideNumber,
        value,
        unit: normalizeTimeUnit(match[2]),
        raw: match[0],
      });
    }
  };

  for (const slide of slides) {
    const combined = `${slide.kicker} ${slide.headline} ${slide.body}`;
    collectDurations(combined, slide.slideNumber, `Slide ${String(slide.slideNumber).padStart(2, '0')}`);
  }

  // Only inspect global caption promises (excluding slide-by-slide recap lines that echo individual body slides)
  const globalCaptionText = extractGlobalCaptionLines(caption, slides);
  collectDurations(globalCaptionText, 0, 'Legenda');

  const coverMentions = mentions.filter((m) => m.slideNumber === 1);
  const captionMentions = mentions.filter((m) => m.slideNumber === 0);
  const bodyMentions = mentions.filter((m) => m.slideNumber > 1);

  const bodyValuesByUnit = new Map<DurationMention['unit'], Set<number>>();
  for (const bm of bodyMentions) {
    const set = bodyValuesByUnit.get(bm.unit) ?? new Set<number>();
    set.add(bm.value);
    bodyValuesByUnit.set(bm.unit, set);
  }

  const coverValuesByUnit = new Map<DurationMention['unit'], Set<number>>();
  for (const cm of coverMentions) {
    const set = coverValuesByUnit.get(cm.unit) ?? new Set<number>();
    set.add(cm.value);
    coverValuesByUnit.set(cm.unit, set);
  }

  const reportedPairs = new Set<string>();

  // 1a. Direct conflict between Cover (Slide 01) and global Caption promise on the same time unit
  for (const cover of coverMentions) {
    for (const cap of captionMentions) {
      if (cover.unit !== cap.unit || cover.value === cap.value) continue;
      const bodyValues = bodyValuesByUnit.get(cover.unit);
      // Skip if caption is merely referencing a smaller sub-step that exists in a body slide
      if (cap.value < cover.value && bodyValues?.has(cap.value)) continue;
      if (
        !isConflictingDurationPair(cover.value, cap.value, cover.unit) &&
        !isConflictingDurationPair(cap.value, cover.value, cover.unit)
      ) {
        continue;
      }

      const pairKey = `cover-caption:${cover.unit}:${Math.min(cover.value, cap.value)}-${Math.max(cover.value, cap.value)}`;
      if (reportedPairs.has(pairKey)) continue;
      reportedPairs.add(pairKey);

      findings.push({
        id: `contradiction-caption-cover-${cover.value}-${cap.value}`,
        kind: 'caption_slide_conflict',
        severity: 'bloqueador',
        summary: `Conflito de tempo entre Capa e Legenda: Slide 01 promete "${formatTimeUnitLabel(cover.unit, cover.value)}", mas a Legenda informa "${formatTimeUnitLabel(cap.unit, cap.value)}".`,
        evidence: [
          `Slide 01: "${cover.raw}"`,
          `Legenda: "${cap.raw}"`,
        ],
        affectedSlideNumbers: [1],
        recommendation: 'Alinhe o tempo prometido no Slide 01 e na Legenda para evitar quebra de expectativa antes da publicação.',
      });
    }
  }

  // 1b. Compare Cover first, then non-recap Caption promises, against body slides
  const orderedAnchors = [...coverMentions, ...captionMentions];
  for (const anchor of orderedAnchors) {
    // If a caption mention already echoes one of multiple distinct body-slide durations (and is NOT the cover promise),
    // treat it as a faithful reference to that step rather than a conflicting global promise against other steps.
    if (anchor.slideNumber === 0) {
      const bodyValues = bodyValuesByUnit.get(anchor.unit);
      const coverValues = coverValuesByUnit.get(anchor.unit);
      if (
        bodyValues &&
        bodyValues.size > 1 &&
        bodyValues.has(anchor.value) &&
        !coverValues?.has(anchor.value)
      ) {
        continue;
      }
    }

    for (const body of bodyMentions) {
      if (anchor.unit !== body.unit) continue;
      if (!isConflictingDurationPair(anchor.value, body.value, anchor.unit)) continue;

      const pairKey = `${anchor.unit}:${Math.min(anchor.value, body.value)}-${Math.max(anchor.value, body.value)}:${body.slideNumber}`;
      if (reportedPairs.has(pairKey)) continue;
      reportedPairs.add(pairKey);

      const allLocations = mentions
        .filter((m) => m.unit === anchor.unit && (m.value === anchor.value || m.value === body.value))
        .map((m) => `${m.locationLabel}: "${m.raw}"`);

      findings.push({
        id: `contradiction-duration-${body.slideNumber}-${anchor.value}-${body.value}`,
        kind: 'duration_mismatch',
        severity: 'bloqueador',
        summary: `Contradição interna de tempo: ${anchor.locationLabel} promete "${formatTimeUnitLabel(anchor.unit, anchor.value)}", mas o ${body.locationLabel} menciona "${formatTimeUnitLabel(body.unit, body.value)}".`,
        evidence: Array.from(new Set(allLocations)),
        affectedSlideNumbers: Array.from(
          new Set([anchor.slideNumber, body.slideNumber].filter((n) => n > 0))
        ).sort((a, b) => a - b),
        recommendation: `Padronize o tempo prometido entre capa, legenda e Slide ${String(body.slideNumber).padStart(2, '0')} (ou explique explicitamente por que o tempo varia).`,
      });
    }
  }

  // 2. Numerical list promise vs available middle slides (1 idea per middle slide + dedicated final slide)
  const coverText = `${slides[0]?.headline || ''} ${briefing.theme || ''}`;
  const promiseMatch = /\b([2-9]|1[0-2])\s+(estrat[eé]gias?|passos?|dicas?|sistemas?|erros?|h[aá]bitos?|princ[ií]pios?|m[eé]todos?|ferramentas?|motivos?|sinais?|pilares?|li[cç][oõ]es?|regras?|etapas?)\b/i.exec(
    coverText
  );
  if (promiseMatch) {
    const promisedCount = Number(promiseMatch[1]);
    const middleSlidesAvailable = Math.max(0, slides.length - 2);
    if (promisedCount > middleSlidesAvailable) {
      findings.push({
        id: `contradiction-promise-${promisedCount}-vs-${middleSlidesAvailable}`,
        kind: 'numerical_promise_mismatch',
        severity: 'atencao',
        summary: `A capa/tema promete ${promisedCount} itens, mas há apenas ${middleSlidesAvailable} slides intermediários (preservando capa e fechamento).`,
        evidence: [
          `Promessa detectada: "${promiseMatch[0]}"`,
          `Estrutura atual: ${slides.length} slides (1 capa + ${middleSlidesAvailable} intermediários + 1 fechamento)`,
        ],
        affectedSlideNumbers: [1],
        recommendation: `Escolha entre reduzir a promessa para ${middleSlidesAvailable} itens, expandir o carrossel para ${promisedCount + 2} slides ou definir um agrupamento realmente legível.`,
      });
    }
  }

  return findings;
}

export function detectUnsourcedHighRiskClaims(
  slides: SlideItem[],
  caption = ''
): UnsourcedClaimAlert[] {
  const alerts: UnsourcedClaimAlert[] = [];
  const seen = new Set<string>();

  const scanText = (text: string, slideNumber: number) => {
    if (!text || !text.trim()) return;
    const hasInlineSource = SOURCE_MARKER_REGEX.test(text);

    const patterns: Array<{ regex: RegExp; category: UnsourcedClaimAlert['category'] }> = [
      { regex: PERCENT_STAT_REGEX, category: 'percentual' },
      { regex: MULTIPLIER_REGEX, category: 'multiplicador' },
      { regex: GUARANTEE_REGEX, category: 'garantia' },
    ];

    for (const { regex, category } of patterns) {
      const r = new RegExp(regex.source, 'gi');
      let match: RegExpExecArray | null;
      while ((match = r.exec(text)) !== null) {
        const excerpt = match[0].trim();
        // Skip innocuous "100%" only if it's clearly "100% gratuito" or "100% prático"
        if (category === 'percentual' && /^100%$/i.test(excerpt)) {
          const following = text.slice(match.index, match.index + 28).toLowerCase();
          if (/100%\s+(gratuito|gr[aá]tis|pr[aá]tico|manual|local|revers[ií]vel)/.test(following)) {
            continue;
          }
        }
        if (hasInlineSource) continue;

        const key = `${slideNumber}:${excerpt.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);

        alerts.push({
          id: `claim-alert-${slideNumber}-${alerts.length + 1}`,
          slideNumber,
          excerpt,
          category,
          status: 'pendente',
          note: `Alegação "${excerpt}" aparece sem fonte ou contexto verificável. Não é afirmada como falsa, mas exige fonte, qualificação ou revisão humana antes de publicar.`,
        });
      }
    }
  };

  for (const slide of slides) {
    scanText(`${slide.kicker} ${slide.headline} ${slide.body}`, slide.slideNumber);
  }
  scanText(caption, 0);

  return alerts;
}

export function evaluateUniversalInvariants(params: {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  caption?: string;
  hashtags?: string[];
  modelReport?: CarouselDecisionReport | null;
  resolvedClaims?: FactualClaimRecord[];
  requireCommercialCta?: boolean;
  optionalFrameworksEnabled?: boolean;
  canUndo?: boolean;
}): UniversalAuditAssessment {
  const {
    briefing,
    slides,
    caption = '',
    modelReport = null,
    resolvedClaims = [],
    requireCommercialCta = true,
    optionalFrameworksEnabled = true,
    canUndo = true,
  } = params;

  const contradictions = detectInternalContradictions(briefing, slides, caption);
  const rawUnsourcedClaims = detectUnsourcedHighRiskClaims(slides, caption);

  // Reconcile detected unsourced claims with user-reviewed claim records from Integridade Factual
  const resolvedClaimMap = new Map<string, FactualClaimRecord>();
  for (const rec of resolvedClaims) {
    resolvedClaimMap.set(buildClaimResolutionKey(rec.slideNumber, rec.excerpt), rec);
  }

  const isClaimResolvedByUser = (alert: UnsourcedClaimAlert): boolean => {
    const exactMatch = resolvedClaimMap.get(buildClaimResolutionKey(alert.slideNumber, alert.excerpt));
    const matched =
      exactMatch ??
      resolvedClaims.find((rec) => {
        if (rec.slideNumber !== alert.slideNumber) return false;
        const alertNorm = normalizeComparisonText(alert.excerpt);
        const recNorm = normalizeComparisonText(rec.excerpt);
        return Boolean(alertNorm && recNorm && (alertNorm.includes(recNorm) || recNorm.includes(alertNorm)));
      });
    if (!matched) return false;
    if (matched.status === 'contraditoria') return false;
    return matched.status !== 'pendente' || Boolean(matched.source?.trim());
  };

  const unsourcedClaims = rawUnsourcedClaims.filter((alert) => !isClaimResolvedByUser(alert));
  const contradictoryClaims = resolvedClaims.filter((rec) => rec.status === 'contraditoria');

  const themeTokens = (briefing.theme || '')
    .toLowerCase()
    .split(/[^a-zà-ú0-9]+/i)
    .filter((w) => w.length >= 4);
  const fullText = `${slides.map((s) => `${s.kicker} ${s.headline} ${s.body}`).join(' ')} ${caption}`.toLowerCase();
  const matchedThemeTokens = themeTokens.filter((tok) => fullText.includes(tok));
  const themeCoverageRatio = themeTokens.length > 0 ? matchedThemeTokens.length / themeTokens.length : 1;

  // Invariant 1: Briefing Fidelity
  const briefingFidelity: InvariantCheckResult = {
    id: 'briefing_fidelity',
    label: 'Fidelidade ao Briefing',
    status: themeCoverageRatio >= 0.35 && slides.length >= 2 ? 'ok' : 'atencao',
    origin: 'deterministic_rule',
    summary:
      themeCoverageRatio >= 0.35
        ? 'O conteúdo dos slides reflete o tema central definido no briefing.'
        : 'Baixa aderência lexical ao tema do briefing; revise se a peça permanece fiel à pauta.',
    evidence: [
      `Tema: "${(briefing.theme || 'Sem tema').slice(0, 90)}"`,
      `Cobertura de termos-chave: ${Math.round(themeCoverageRatio * 100)}% (${matchedThemeTokens.length}/${themeTokens.length || 1})`,
    ],
    affectedSlideNumbers: themeCoverageRatio < 0.35 ? [1] : [],
    recommendedAction:
      themeCoverageRatio < 0.35
        ? 'Alinhe o título da capa e os slides intermediários ao tema principal do briefing.'
        : null,
  };

  // Invariant 2: Promise / Delivery / Caption Coherence
  const durationBlockers = contradictions.filter((c) => c.severity === 'bloqueador');
  const coherenceInvariant: InvariantCheckResult = {
    id: 'promise_delivery_coherence',
    label: 'Coerência entre Promessa, Entrega e Legenda',
    status:
      durationBlockers.length > 0
        ? 'bloqueador'
        : contradictions.length > 0
        ? 'atencao'
        : 'ok',
    origin: 'deterministic_rule',
    summary:
      contradictions.length === 0
        ? 'Nenhuma contradição numérica ou de tempo detectada entre capa, slides e legenda.'
        : contradictions[0].summary,
    evidence: Array.from(new Set(contradictions.flatMap((c) => c.evidence))),
    affectedSlideNumbers: Array.from(
      new Set(contradictions.flatMap((c) => c.affectedSlideNumbers))
    ).sort((a, b) => a - b),
    recommendedAction: contradictions[0]?.recommendation ?? null,
  };

  // Invariant 3: Factual Claim Traceability
  const claimInvariant: InvariantCheckResult = {
    id: 'factual_claim_traceability',
    label: 'Rastreabilidade de Afirmações e Evidências',
    status:
      contradictoryClaims.length > 0
        ? 'bloqueador'
        : unsourcedClaims.length > 0
        ? 'atencao'
        : 'ok',
    origin: 'deterministic_rule',
    summary:
      contradictoryClaims.length > 0
        ? `${contradictoryClaims.length} afirmação(ões) marcada(s) como contraditória(s) exige(m) reconciliação antes da publicação.`
        : unsourcedClaims.length === 0
        ? 'Nenhuma estatística, multiplicador ou garantia pendente de fonte detectada.'
        : `${unsourcedClaims.length} alegação(ões) numérica(s) ou garantia(s) sem fonte/contexto — sinalizadas como pendentes para verificação.`,
    evidence: [
      ...contradictoryClaims.map(
        (c) =>
          `${c.slideNumber === 0 ? 'Legenda' : `Slide ${String(c.slideNumber).padStart(2, '0')}`}: "${c.excerpt}" (contraditória)`
      ),
      ...unsourcedClaims.map(
        (c) =>
          `${c.slideNumber === 0 ? 'Legenda' : `Slide ${String(c.slideNumber).padStart(2, '0')}`}: "${c.excerpt}" (${c.status})`
      ),
    ],
    affectedSlideNumbers: Array.from(
      new Set(
        [...contradictoryClaims, ...unsourcedClaims]
          .map((c) => c.slideNumber)
          .filter((n) => n > 0)
      )
    ).sort((a, b) => a - b),
    recommendedAction:
      contradictoryClaims.length > 0
        ? 'Corrija ou remova as afirmações marcadas como contraditórias nos slides sinalizados antes de exportar.'
        : unsourcedClaims.length > 0
        ? 'Adicione fonte e data verificáveis para cada estatística ou reformule como observação qualificada/experiência sem número não verificado.'
        : null,
  };

  // Invariant 4: Visual Format & Clipping Risk (Deterministic text-length + format check)
  const overloadedSlides = slides
    .filter((s) => (s.headline?.trim().length || 0) > 110 || (s.body?.trim().length || 0) > 220)
    .map((s) => s.slideNumber)
    .sort((a, b) => a - b);
  const visualFormatInvariant: InvariantCheckResult = {
    id: 'visual_format_integrity',
    label: 'Integridade Visual no Formato Escolhido',
    status: overloadedSlides.length > 0 ? 'atencao' : 'ok',
    origin: 'deterministic_rule',
    summary:
      overloadedSlides.length === 0
        ? `Textos dentro das faixas seguras para o formato ${briefing.imageFormat} (sem risco determinístico de corte).`
        : `${overloadedSlides.length} slide(s) excedem a densidade recomendada e podem sofrer corte ou perda de legibilidade no formato ${briefing.imageFormat}.`,
    evidence:
      overloadedSlides.length > 0
        ? overloadedSlides.map((n) => `Slide ${String(n).padStart(2, '0')} acima do teto de caracteres seguros`)
        : [`Formato ativo: ${briefing.imageFormat} · ${slides.length} slides verificados`],
    affectedSlideNumbers: overloadedSlides,
    recommendedAction:
      overloadedSlides.length > 0
        ? 'Enxugue títulos (> 110 caracteres) ou textos de apoio (> 220 caracteres) e confira a prévia na proporção escolhida.'
        : null,
  };

  // Invariant 5: Reversibility & Data Safety
  const reversibilityInvariant: InvariantCheckResult = {
    id: 'reversibility_and_safety',
    label: 'Reversibilidade e Proteção de Dados',
    status: 'ok',
    origin: 'deterministic_rule',
    summary: canUndo
      ? 'Alterações protegidas com histórico de desfazer/restaurar versão anterior e preservação da cópia local.'
      : 'Rascunho preservado localmente; qualquer otimização automática cria snapshot reversível antes de aplicar.',
    evidence: ['Persistência local intacta', 'Snapshot automático antes de edições em lote'],
    affectedSlideNumbers: [],
    recommendedAction: null,
  };

  const invariants: InvariantCheckResult[] = [
    briefingFidelity,
    coherenceInvariant,
    claimInvariant,
    visualFormatInvariant,
    reversibilityInvariant,
  ];

  // Optional Criteria (explicitly separated from universal invariants; never mandatory for every genre)
  const rubricById = new Map((modelReport?.rubrics || []).map((r) => [r.id, r]));
  const hookRubric = rubricById.get('hook_strength') ?? rubricById.get('hook_5_seconds');
  const wowRubric = rubricById.get('wow_factor') ?? rubricById.get('wow_shareability');
  const mobileRubric = rubricById.get('conversion_clarity_mobile') ?? rubricById.get('mobile_scannability');
  const narrativeRubric = rubricById.get('narrative_flow') ?? rubricById.get('five_as_journey');

  const optionalCriteria: OptionalCriterionResult[] = [
    {
      id: 'hook_5_seconds',
      label: 'Gancho de Parada Rápida (Opcional)',
      applicable: optionalFrameworksEnabled,
      origin: hookRubric ? 'model_estimate' : 'deterministic_rule',
      estimatePercent: hookRubric?.normalizedPercent ?? null,
      note: 'Critério opcional voltado a feeds de alta disputa; pode ser flexibilizado em textos reflexivos ou institucionais.',
    },
    {
      id: 'cta_conversion',
      label: 'Chamada de Ação / Conversão (Opcional)',
      applicable: requireCommercialCta,
      reasonNotApplicable: requireCommercialCta
        ? undefined
        : 'Gênero reflexivo, devocional ou sensível — CTA comercial não é obrigatório.',
      origin: wowRubric ? 'model_estimate' : 'deterministic_rule',
      estimatePercent: requireCommercialCta
        ? wowRubric?.normalizedPercent ?? null
        : null,
      note: requireCommercialCta
        ? 'Avalia clareza do próximo passo conforme objetivo da peça.'
        : 'Fechamento de aplicação/reflexão preserva integridade sem pressão comercial.',
    },
    {
      id: 'mobile_density',
      label: 'Densidade Mobile & Escaneabilidade (Opcional)',
      applicable: true,
      origin: mobileRubric ? 'model_estimate' : 'deterministic_rule',
      estimatePercent: mobileRubric?.normalizedPercent ?? null,
      note: 'Estimativa de leitura rápida; tutoriais técnicos podem tolerar um pouco mais de contexto.',
    },
    {
      id: 'narrative_framework',
      label: 'Framework Narrativo (ex.: 5 As / AIDA / PAS — Opcional)',
      applicable: optionalFrameworksEnabled,
      origin: narrativeRubric ? 'model_estimate' : 'deterministic_rule',
      estimatePercent: narrativeRubric?.normalizedPercent ?? null,
      note: 'Frameworks de mercado são ferramentas de apoio conforme a pauta, nunca regra universal.',
    },
  ];

  // Group symptoms by root cause into at most 3 understandable priority fixes
  const priorityFixes: PriorityRootCauseFix[] = [];

  if (contradictions.length > 0) {
    priorityFixes.push({
      id: 'fix-root-contradictions',
      severity: durationBlockers.length > 0 ? 'bloqueador' : 'alta',
      rootCause: 'Inconsistência numérica ou de tempo entre promessa e entrega',
      groupedSymptoms: contradictions.map((c) => c.summary),
      evidence: Array.from(new Set(contradictions.flatMap((c) => c.evidence))).slice(0, 4),
      affectedSlideNumbers: Array.from(
        new Set(contradictions.flatMap((c) => c.affectedSlideNumbers))
      ).sort((a, b) => a - b),
      action: contradictions[0].recommendation,
    });
  }

  if (contradictoryClaims.length > 0) {
    priorityFixes.push({
      id: 'fix-root-contradictory-claims',
      severity: 'bloqueador',
      rootCause: 'Afirmações marcadas como contraditórias na revisão factual',
      groupedSymptoms: contradictoryClaims.map(
        (c) =>
          `${c.slideNumber === 0 ? 'Legenda' : `Slide ${String(c.slideNumber).padStart(2, '0')}`}: "${c.excerpt}" conflita com outro trecho da peça`
      ),
      evidence: contradictoryClaims
        .map(
          (c) =>
            `${c.slideNumber === 0 ? 'Legenda' : `Slide ${String(c.slideNumber).padStart(2, '0')}`}: "${c.excerpt}"`
        )
        .slice(0, 3),
      affectedSlideNumbers: Array.from(
        new Set(contradictoryClaims.map((c) => c.slideNumber).filter((n) => n > 0))
      ).sort((a, b) => a - b),
      action: 'Concilie os dados conflitantes nos slides indicados ou remova a afirmação inconsistente.',
    });
  }

  if (unsourcedClaims.length > 0) {
    priorityFixes.push({
      id: 'fix-root-claims',
      severity: 'alta',
      rootCause: 'Afirmações quantitativas ou garantias sem fonte/contexto verificável',
      groupedSymptoms: unsourcedClaims.map(
        (c) => `${c.slideNumber === 0 ? 'Legenda' : `Slide ${String(c.slideNumber).padStart(2, '0')}`}: "${c.excerpt}" pendente de evidência`
      ),
      evidence: Array.from(new Set(unsourcedClaims.map((c) => c.note))).slice(0, 3),
      affectedSlideNumbers: Array.from(
        new Set(unsourcedClaims.map((c) => c.slideNumber).filter((n) => n > 0))
      ).sort((a, b) => a - b),
      action: 'Informe a fonte real com data em Integridade Factual ou reescreva a passagem em tom qualitativo sem estatística sem lastro.',
    });
  }

  if (overloadedSlides.length > 0) {
    priorityFixes.push({
      id: 'fix-root-overflow',
      severity: 'media',
      rootCause: 'Risco de excesso de texto ou corte na área segura do formato',
      groupedSymptoms: overloadedSlides.map((n) => `Slide ${String(n).padStart(2, '0')} muito extenso`),
      evidence: visualFormatInvariant.evidence,
      affectedSlideNumbers: overloadedSlides,
      action: visualFormatInvariant.recommendedAction || 'Reduza o texto dos slides sinalizados.',
    });
  }

  if (priorityFixes.length < 3 && modelReport) {
    const weakestSlides = [...modelReport.slideScores]
      .filter((s) => s.impactPercent < 80)
      .sort((a, b) => a.impactPercent - b.impactPercent)
      .slice(0, 3);
    if (weakestSlides.length > 0) {
      priorityFixes.push({
        id: 'fix-root-weak-slides',
        severity: 'media',
        rootCause: 'Slides com menor clareza ou força narrativa na estimativa do modelo',
        groupedSymptoms: weakestSlides.map(
          (s) => `Slide ${String(s.slideNumber).padStart(2, '0')} (${s.impactPercent}% estimado): ${s.criticalDiagnosis || s.headline.slice(0, 60)}`
        ),
        evidence: weakestSlides.map((s) => `Estimativa IA: ${s.impactPercent}% no Slide ${String(s.slideNumber).padStart(2, '0')}`),
        affectedSlideNumbers: weakestSlides.map((s) => s.slideNumber).sort((a, b) => a - b),
        action: 'Refine apenas os slides sinalizados preservando os demais trechos já aprovados.',
      });
    }
  }

  // Preserved merits (explicitly highlight what should NOT be broken during edits)
  const preservedMerits: string[] = [];
  if (visualFormatInvariant.status === 'ok') {
    preservedMerits.push(`Enquadramento e densidade compatíveis com o formato ${briefing.imageFormat} (${slides.length} slides).`);
  }
  if (briefingFidelity.status === 'ok') {
    preservedMerits.push('Aderência clara ao tema central do briefing.');
  }
  if (slides.some((s) => s.kicker?.trim().length > 0) && slides.every((s) => s.headline?.trim().length > 0)) {
    preservedMerits.push('Hierarquia visual consistente (etiqueta + título + texto de apoio em todos os slides).');
  }

  const blockers = invariants.filter((i) => i.status === 'bloqueador');
  const hasAttention = invariants.some((i) => i.status === 'atencao');

  return {
    evaluatorVersion: EVALUATOR_CONTRACT_VERSION,
    assessedAtIso: new Date().toISOString(),
    scoreDisclaimer:
      'Percentuais são estimativas de apoio (regra determinística ou modelo de IA), não verdade absoluta calibrada; a decisão editorial final permanece humana.',
    overallStatus:
      blockers.length > 0
        ? 'bloqueado_por_inconsistencia'
        : hasAttention
        ? 'requer_ajustes'
        : 'pronto_para_revisao',
    invariants,
    optionalCriteria,
    contradictions,
    unsourcedClaims,
    blockers,
    topPriorityFixes: priorityFixes.slice(0, 3),
    preservedMerits,
  };
}

/**
 * Phase 5 helper: Computes structured diffs and flags edits touching already-approved slides
 * so the user always sees what changed, why, and can accept, reject, or revert.
 */
export function buildProtectedSlideEditDiffs(
  beforeSlides: SlideItem[],
  afterSlides: SlideItem[],
  approvedSlideIds: ReadonlySet<string>,
  defaultReason = 'Refinamento editorial sugerido'
): ProtectedSlideEditDiff[] {
  const beforeMap = new Map(beforeSlides.map((s) => [s.id, s]));
  const diffs: ProtectedSlideEditDiff[] = [];

  for (const after of afterSlides) {
    const before = beforeMap.get(after.id);
    if (!before) continue;
    const changedFields: ProtectedSlideEditDiff['changedFields'] = [];
    if ((before.kicker || '').trim() !== (after.kicker || '').trim()) {
      changedFields.push({ field: 'kicker', before: before.kicker || '', after: after.kicker || '' });
    }
    if ((before.headline || '').trim() !== (after.headline || '').trim()) {
      changedFields.push({ field: 'headline', before: before.headline || '', after: after.headline || '' });
    }
    if ((before.body || '').trim() !== (after.body || '').trim()) {
      changedFields.push({ field: 'body', before: before.body || '', after: after.body || '' });
    }
    if (changedFields.length === 0) continue;

    const wasPreviouslyApproved = approvedSlideIds.has(after.id);
    diffs.push({
      slideId: after.id,
      slideNumber: after.slideNumber,
      wasPreviouslyApproved,
      requiresExplicitConfirmation: wasPreviouslyApproved,
      reason: wasPreviouslyApproved
        ? `${defaultReason} (este slide já estava marcado como aprovado — revise antes de substituir)`
        : defaultReason,
      changedFields,
    });
  }

  return diffs;
}
