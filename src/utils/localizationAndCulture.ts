import type { SlideItem } from './carouselLogic.ts';

export type SupportedLocaleId = 'pt-BR' | 'pt-PT' | 'en-US' | 'es-ES';
export type LinguisticRegister = 'formal' | 'neutro' | 'conversacional';

export interface LocaleEditorialProfile {
  id: SupportedLocaleId;
  label: string;
  currency: 'BRL' | 'EUR' | 'USD';
  direction: 'ltr';
  typicalExpansionFactorVsEn: number;
  registerExamples: Record<LinguisticRegister, string>;
  regionalNotes: string;
}

export const SUPPORTED_LOCALES: Record<SupportedLocaleId, LocaleEditorialProfile> = {
  'pt-BR': {
    id: 'pt-BR',
    label: 'Português (Brasil)',
    currency: 'BRL',
    direction: 'ltr',
    typicalExpansionFactorVsEn: 1.22,
    registerExamples: {
      formal: 'Confira os três passos essenciais para estruturar seu processo.',
      neutro: 'Veja 3 passos práticos para organizar sua rotina com clareza.',
      conversacional: 'Bora simplificar isso em 3 passos diretos para o seu dia?',
    },
    regionalNotes: 'Use "você", vocabulário brasileiro ("celular", "equipe", "planejamento") e formato DD/MM/AAAA.',
  },
  'pt-PT': {
    id: 'pt-PT',
    label: 'Português (Portugal)',
    currency: 'EUR',
    direction: 'ltr',
    typicalExpansionFactorVsEn: 1.24,
    registerExamples: {
      formal: 'Consulte os três passos essenciais para estruturar o seu processo.',
      neutro: 'Veja 3 passos práticos para organizar a sua rotina com clareza.',
      conversacional: 'Vamos simplificar isto em 3 passos práticos para o seu dia?',
    },
    regionalNotes: 'Prefira "telemóvel", "equipa", "planeamento" e construção pronominal europeia.',
  },
  'en-US': {
    id: 'en-US',
    label: 'English (US)',
    currency: 'USD',
    direction: 'ltr',
    typicalExpansionFactorVsEn: 1.0,
    registerExamples: {
      formal: 'Review three essential steps to structure your editorial workflow.',
      neutro: '3 practical steps to organize your daily workflow clearly.',
      conversacional: 'Here is a simple 3-step way to keep your week on track.',
    },
    regionalNotes: 'Use concise active verbs, US spelling ("organize", "color"), and MM/DD/YYYY dates.',
  },
  'es-ES': {
    id: 'es-ES',
    label: 'Español (España / Neutro)',
    currency: 'EUR',
    direction: 'ltr',
    typicalExpansionFactorVsEn: 1.25,
    registerExamples: {
      formal: 'Consulte los tres pasos esenciales para estructurar su proceso.',
      neutro: '3 pasos prácticos para organizar tu rutina con claridad.',
      conversacional: 'Simplifiquemos tu semana con estos 3 pasos claros.',
    },
    regionalNotes: 'Verifique voseo/tuteo conforme país-alvo e preveja ~25% de expansão textual frente ao inglês.',
  },
};

export function formatLocalizedValues(
  locale: SupportedLocaleId,
  params: { date: Date; amount: number; numberValue: number }
): { formattedDate: string; formattedCurrency: string; formattedNumber: string } {
  const spec = SUPPORTED_LOCALES[locale] ?? SUPPORTED_LOCALES['pt-BR'];
  return {
    formattedDate: new Intl.DateTimeFormat(spec.id, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    }).format(params.date),
    formattedCurrency: new Intl.NumberFormat(spec.id, {
      style: 'currency',
      currency: spec.currency,
    }).format(params.amount),
    formattedNumber: new Intl.NumberFormat(spec.id).format(params.numberValue),
  };
}

export interface CulturalLocalizationReview {
  targetLocale: SupportedLocaleId;
  idiomWarnings: Array<{ slideNumber: number; expression: string; guidance: string }>;
  culturalSensitivityFlags: Array<{ slideNumber: number; topic: string; guidance: string }>;
  textExpansionRiskSlides: number[];
  requiresNativeOrCulturalReview: boolean;
}

const IDIOM_PATTERNS: Array<{ regex: RegExp; guidance: string }> = [
  {
    regex: /\b(dar\s+um\s+jeitinho|p[eé]\s+na\s+porta|chutar\s+o\s+balde|tirar\s+de\s+letra|puxar\s+o\s+tapete|a\s+todo\s+vapor)\b/gi,
    guidance: 'Expressão idiomática brasileira: não traduza literalmente; adapte para um equivalente natural no idioma-alvo.',
  },
  {
    regex: /\b(break\s+a\s+leg|hit\s+the\s+ground\s+running|ballpark\s+figure|piece\s+of\s+cake)\b/gi,
    guidance: 'Expressão idiomática em inglês: evite tradução literal e reescreva pelo sentido pragmático.',
  },
];

const CULTURAL_SENSITIVITY_PATTERNS: Array<{ label: string; regex: RegExp; guidance: string }> = [
  {
    label: 'Religião / Espiritualidade',
    regex: /\b(b[ií]blia|devocional|igreja|f[eé]|ora[cç][aã]o|espiritual|evangelho)\b/i,
    guidance: 'Tema religioso/devocional varia por tradição e região: revise vocabulário, tradução textual e tom acolhedor.',
  },
  {
    label: 'Saúde / Bem-estar / Crise',
    regex: /\b(cvv|188|sus|anvisa|sa[uú]de\s+emocional|depress[aã]o|ansiedade|m[eé]dico)\b/i,
    guidance: 'Referências locais de saúde/apoio (ex.: 188/CVV/SUS) não valem em outros países — substitua por recursos locais verificados.',
  },
  {
    label: 'Feriados / Regulação Local',
    regex: /\b(lgpd|pix|cpf|cnpj|black\s+friday|carnaval|s[aã]o\s+jo[aã]o|imposto\s+de\s+renda)\b/i,
    guidance: 'Conceito regulatório ou cultural regional: explique o contexto ou adapte ao equivalente do país-alvo.',
  },
];

/**
 * Wave 10 — Inspects slides for idiom literal-translation traps, cultural/regional sensitivities,
 * and layout text-expansion risk when localizing across supported languages/variants.
 */
export function reviewLocalizationAndCulture(params: {
  slides: SlideItem[];
  sourceLocale?: SupportedLocaleId;
  targetLocale: SupportedLocaleId;
}): CulturalLocalizationReview {
  const sourceLocale = params.sourceLocale ?? 'pt-BR';
  const targetSpec = SUPPORTED_LOCALES[params.targetLocale] ?? SUPPORTED_LOCALES['pt-BR'];
  const sourceSpec = SUPPORTED_LOCALES[sourceLocale] ?? SUPPORTED_LOCALES['pt-BR'];
  const expansionRatio = targetSpec.typicalExpansionFactorVsEn / sourceSpec.typicalExpansionFactorVsEn;

  const idiomWarnings: CulturalLocalizationReview['idiomWarnings'] = [];
  const culturalSensitivityFlags: CulturalLocalizationReview['culturalSensitivityFlags'] = [];
  const textExpansionRiskSlides: number[] = [];

  for (const slide of params.slides) {
    const combined = `${slide.kicker} ${slide.headline} ${slide.body}`;

    for (const idiom of IDIOM_PATTERNS) {
      const re = new RegExp(idiom.regex.source, idiom.regex.flags);
      let m: RegExpExecArray | null;
      while ((m = re.exec(combined)) !== null) {
        idiomWarnings.push({
          slideNumber: slide.slideNumber,
          expression: m[0],
          guidance: idiom.guidance,
        });
      }
    }

    for (const sens of CULTURAL_SENSITIVITY_PATTERNS) {
      if (sens.regex.test(combined)) {
        culturalSensitivityFlags.push({
          slideNumber: slide.slideNumber,
          topic: sens.label,
          guidance: sens.guidance,
        });
      }
    }

    const projectedHeadlineChars = Math.round((slide.headline?.length || 0) * Math.max(1, expansionRatio));
    const projectedBodyChars = Math.round((slide.body?.length || 0) * Math.max(1, expansionRatio));
    if (projectedHeadlineChars > 95 || projectedBodyChars > 205) {
      textExpansionRiskSlides.push(slide.slideNumber);
    }
  }

  return {
    targetLocale: params.targetLocale,
    idiomWarnings,
    culturalSensitivityFlags,
    textExpansionRiskSlides,
    requiresNativeOrCulturalReview:
      idiomWarnings.length > 0 || culturalSensitivityFlags.length > 0 || textExpansionRiskSlides.length > 0,
  };
}
