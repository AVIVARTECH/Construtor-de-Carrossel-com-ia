import type { SlideItem } from './carouselLogic.ts';

export type ClaimKind =
  | 'numero_estatistica'
  | 'data_marco'
  | 'comparacao'
  | 'superlativo'
  | 'garantia'
  | 'causalidade'
  | 'citacao';

export type ClaimVerificationStatus =
  | 'sustentada'
  | 'fornecida_pelo_usuario'
  | 'opiniao'
  | 'hipotese'
  | 'pendente'
  | 'contraditoria';

export interface FactualClaimRecord {
  id: string;
  slideNumber: number; // 0 = caption
  excerpt: string;
  claimType: ClaimKind;
  source: string | null;
  date: string | null;
  context: string;
  status: ClaimVerificationStatus;
  riskLevel: 'alto' | 'medio' | 'baixo';
  note: string;
}

export interface ClaimRegistrySummary {
  totalClaims: number;
  highRiskPendingCount: number;
  contradictoryCount: number;
  supportedCount: number;
  claims: FactualClaimRecord[];
  requiresHumanReview: boolean;
}

const CLAIM_PATTERNS: Array<{
  kind: ClaimKind;
  riskLevel: 'alto' | 'medio' | 'baixo';
  regex: RegExp;
}> = [
  {
    kind: 'numero_estatistica',
    riskLevel: 'alto',
    regex: /\b(?:\d+(?:[.,]\d+)?%|\d+(?:[.,]\d+)?x\s+(?:mais|maior|melhor|r[aá]pido|reten[cç][aã]o|convers[aã]o)\b)/gi,
  },
  {
    kind: 'garantia',
    riskLevel: 'alto',
    regex: /\b(garantid[oa]s?|comprovad[oa]s?\s+cientificamente|nunca\s+falha|sempre\s+funciona|resultado\s+certo)\b/gi,
  },
  {
    kind: 'data_marco',
    riskLevel: 'medio',
    regex: /\b(em\s+20\d{2}|desde\s+20\d{2}|em\s+19\d{2}|no\s+ano\s+passado|neste\s+ano)\b/gi,
  },
  {
    kind: 'comparacao',
    riskLevel: 'medio',
    regex: /\b(melhor\s+que|pior\s+que|superior\s+a|supera\s+em|dobr[ae]\s+a|triplic[ae])\b/gi,
  },
  {
    kind: 'superlativo',
    riskLevel: 'medio',
    regex: /\b(o\s+[uú]nico\s+m[eé]todo|a\s+[uú]nica\s+forma|o\s+melhor\s+do\s+mundo|maior\s+do\s+mercado)\b/gi,
  },
  {
    kind: 'causalidade',
    riskLevel: 'medio',
    regex: /\b(prova\s+que|causa\s+diretamente|gera\s+\d+(?:[.,]\d+)?%|leva\s+inevitavelmente)\b/gi,
  },
  {
    kind: 'citacao',
    riskLevel: 'medio',
    regex: /[“"]([^”"]{12,120})[”"]/g,
  },
];

const INLINE_SOURCE_REGEX =
  /\b(fonte\s*:|segundo\s+[^.,;]{3,50}|conforme\s+[^.,;]{3,50}|relat[oó]rio\s+[^.,;]{3,50}|estudo\s+[^.,;]{3,50}|pesquisa\s+[^.,;]{3,50}|https?:\/\/[^\s)]+)/i;
const INLINE_YEAR_REGEX = /\b(19\d{2}|20\d{2})\b/;

export const CLAIM_STATUS_LABELS: Record<ClaimVerificationStatus, string> = {
  sustentada: 'Sustentada',
  fornecida_pelo_usuario: 'Fornecida pelo usuário',
  opiniao: 'Opinião declarada',
  hipotese: 'Hipótese',
  pendente: 'Pendente de fonte',
  contraditoria: 'Contraditória',
};

export const CLAIM_KIND_LABELS: Record<ClaimKind, string> = {
  numero_estatistica: 'Número / Estatística',
  data_marco: 'Data / Marco Temporal',
  comparacao: 'Comparação',
  superlativo: 'Superlativo',
  garantia: 'Garantia',
  causalidade: 'Causalidade',
  citacao: 'Citação',
};

/**
 * Extracts structured claims across slides and caption (Phase 3), classifying risk and
 * ensuring no unverified claim is ever presented as a confirmed fact.
 */
export function extractFactualClaims(
  slides: SlideItem[],
  caption = '',
  overridesByClaimId: Record<string, Partial<Pick<FactualClaimRecord, 'source' | 'date' | 'status' | 'context'>>> = {}
): ClaimRegistrySummary {
  const claims: FactualClaimRecord[] = [];
  const seen = new Set<string>();

  const scan = (text: string, slideNumber: number) => {
    if (!text || !text.trim()) return;
    const inlineSourceMatch = INLINE_SOURCE_REGEX.exec(text);
    const inlineYearMatch = INLINE_YEAR_REGEX.exec(text);

    for (const spec of CLAIM_PATTERNS) {
      const regex = new RegExp(spec.regex.source, spec.regex.flags);
      let match: RegExpExecArray | null;
      while ((match = regex.exec(text)) !== null) {
        const excerpt = match[0].trim();
        if (spec.kind === 'numero_estatistica' && /^100%$/i.test(excerpt)) {
          const ctx = text.slice(match.index, match.index + 32).toLowerCase();
          if (/100%\s+(gratuito|gr[aá]tis|pr[aá]tico|manual|local|revers[ií]vel)/.test(ctx)) {
            continue;
          }
        }

        const dedupeKey = `${slideNumber}:${spec.kind}:${excerpt.toLowerCase()}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const id = `claim-s${slideNumber}-${spec.kind}-${claims.length + 1}`;
        const stableKey = `${slideNumber}:${excerpt.toLowerCase()}`;
        const hasInlineSource = Boolean(inlineSourceMatch);
        const override = overridesByClaimId[id] ?? overridesByClaimId[stableKey];
        const finalSource = override?.source ?? (inlineSourceMatch ? inlineSourceMatch[0].trim() : null);
        const defaultStatus: ClaimVerificationStatus = hasInlineSource
          ? 'sustentada'
          : finalSource && finalSource.trim().length > 0
          ? 'fornecida_pelo_usuario'
          : 'pendente';

        const finalStatus = override?.status ?? defaultStatus;
        const finalDate = override?.date ?? (inlineYearMatch ? inlineYearMatch[1] : null);
        const snippetStart = Math.max(0, match.index - 28);
        const snippetEnd = Math.min(text.length, match.index + excerpt.length + 42);
        const context = override?.context ?? text.slice(snippetStart, snippetEnd).replace(/\s+/g, ' ').trim();

        claims.push({
          id,
          slideNumber,
          excerpt,
          claimType: spec.kind,
          source: finalSource,
          date: finalDate,
          context,
          status: finalStatus,
          riskLevel: spec.riskLevel,
          note:
            finalStatus === 'pendente'
              ? 'Afirmação detectada sem fonte explícita. Qualifique a linguagem ou anexe origem e data antes de publicar.'
              : finalStatus === 'sustentada'
              ? 'Referência informada no contexto; confirme a exatidão da fonte original.'
              : finalStatus === 'contraditoria'
              ? 'Conflito detectado com outro trecho da mesma peça; exige reconciliação.'
              : `Classificada como "${CLAIM_STATUS_LABELS[finalStatus]}".`,
        });
      }
    }
  };

  for (const slide of slides) {
    scan(`${slide.kicker} ${slide.headline} ${slide.body}`, slide.slideNumber);
  }
  scan(caption, 0);

  const highRiskPendingCount = claims.filter(
    (c) => c.status === 'pendente' && (c.riskLevel === 'alto' || c.riskLevel === 'medio')
  ).length;
  const contradictoryCount = claims.filter((c) => c.status === 'contraditoria').length;
  const supportedCount = claims.filter(
    (c) => c.status === 'sustentada' || c.status === 'fornecida_pelo_usuario'
  ).length;

  return {
    totalClaims: claims.length,
    highRiskPendingCount,
    contradictoryCount,
    supportedCount,
    claims,
    requiresHumanReview: highRiskPendingCount > 0 || contradictoryCount > 0,
  };
}

/**
 * Allows the user to annotate a detected claim with a source/date or reclassify it as
 * user-provided, opinion, hypothesis, or contradictory.
 */
export function updateClaimRecord(
  claims: FactualClaimRecord[],
  claimId: string,
  patch: Partial<Pick<FactualClaimRecord, 'source' | 'date' | 'status' | 'context'>>
): FactualClaimRecord[] {
  return claims.map((claim) => {
    if (claim.id !== claimId) return claim;
    const nextStatus = patch.status ?? claim.status;
    return {
      ...claim,
      ...patch,
      status: nextStatus,
      note:
        nextStatus === 'pendente'
          ? 'Afirmação pendente de fonte ou qualificação editorial.'
          : `Status atualizado para "${CLAIM_STATUS_LABELS[nextStatus]}".`,
    };
  });
}
