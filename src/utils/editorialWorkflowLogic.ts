import type { CarouselBriefing, ImageFormatId, PlatformId, SlideItem } from './carouselLogic';
import type { CarouselDecisionReport } from './decisionLogic';
import type { CopyCopilotResult } from './copyCopilotLogic';
import type { DesignCopilotPlan } from './designCopilotLogic';

export type EditorialStepId =
  | 'briefing'
  | 'copy'
  | 'design'
  | 'studio'
  | 'audit'
  | 'publish';

export interface EditorialStepSpec {
  id: EditorialStepId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  nextCtaLabel: string | null;
}

export const EDITORIAL_STEPS: EditorialStepSpec[] = [
  {
    id: 'briefing',
    order: 1,
    title: 'Briefing',
    shortTitle: 'Briefing',
    subtitle: 'Tema, rede social, formato, público, tom e objetivo estratégico.',
    nextCtaLabel: 'Avançar para Roteiro & Copy',
  },
  {
    id: 'copy',
    order: 2,
    title: 'Roteiro & Copy',
    shortTitle: 'Copy',
    subtitle: 'Redação exata slide a slide, estrutura do carrossel e legenda pronta.',
    nextCtaLabel: 'Avançar para Direção de Arte',
  },
  {
    id: 'design',
    order: 3,
    title: 'Direção de Arte',
    shortTitle: 'Arte',
    subtitle: 'Identidade visual, fundos inteligentes, fotos locais, fontes e contraste.',
    nextCtaLabel: 'Abrir Estúdio de Slides',
  },
  {
    id: 'studio',
    order: 4,
    title: 'Estúdio de Slides',
    shortTitle: 'Slides',
    subtitle: 'Edição fina no palco, posição 9-zonas, foto por slide, zona segura e swipe.',
    nextCtaLabel: 'Ir para Auditoria de Qualidade',
  },
  {
    id: 'audit',
    order: 5,
    title: 'Auditoria QA',
    shortTitle: 'Auditoria',
    subtitle: 'Pontuação calibrada Nível 100, teste de ganchos e correção fechada.',
    nextCtaLabel: 'Avançar para Publicar & Exportar',
  },
  {
    id: 'publish',
    order: 6,
    title: 'Publicar & Exportar',
    shortTitle: 'Publicar',
    subtitle: 'Compartilhamento multi-rede e exportação em PNG, JPEG, WebP, PDF e ZIP.',
    nextCtaLabel: null,
  },
];

export function getEditorialStepSpec(stepId: EditorialStepId): EditorialStepSpec {
  return EDITORIAL_STEPS.find((s) => s.id === stepId) || EDITORIAL_STEPS[0];
}

export function getNextEditorialStepId(stepId: EditorialStepId): EditorialStepId | null {
  const idx = EDITORIAL_STEPS.findIndex((s) => s.id === stepId);
  if (idx === -1 || idx >= EDITORIAL_STEPS.length - 1) return null;
  return EDITORIAL_STEPS[idx + 1].id;
}

export function getPrevEditorialStepId(stepId: EditorialStepId): EditorialStepId | null {
  const idx = EDITORIAL_STEPS.findIndex((s) => s.id === stepId);
  if (idx <= 0) return null;
  return EDITORIAL_STEPS[idx - 1].id;
}

export interface EditorialProgressMap {
  briefing: boolean;
  copy: boolean;
  design: boolean;
  studio: boolean;
  audit: boolean;
  publish: boolean;
}

export function computeEditorialProgress(params: {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  copyResult: CopyCopilotResult | null;
  designPlan: DesignCopilotPlan | null;
  isDesignPlanApplied: boolean;
  decisionReport: CarouselDecisionReport | null;
  hasExportedOnce: boolean;
}): EditorialProgressMap {
  const {
    briefing,
    slides,
    copyResult,
    designPlan,
    isDesignPlanApplied,
    decisionReport,
    hasExportedOnce,
  } = params;

  const briefingDone =
    briefing.theme.trim().length >= 6 &&
    briefing.objective.trim().length >= 3 &&
    briefing.targetAudience.trim().length >= 3;

  const copyDone =
    Boolean(copyResult) ||
    (slides.length >= 2 && slides.every((s) => s.headline.trim().length > 0 && s.body.trim().length > 0));

  const designDone =
    Boolean(isDesignPlanApplied && designPlan) ||
    Boolean(briefing.globalBackgroundImageDataUrl) ||
    slides.some((s) => Boolean(s.customImageDataUrl));

  const studioDone =
    slides.some((s) => Boolean(s.textPlacement)) || slides.some((s) => Boolean(s.customImageDataUrl));

  const auditDone = Boolean(decisionReport && decisionReport.overallScorePercent >= 80);

  return {
    briefing: briefingDone,
    copy: copyDone,
    design: designDone,
    studio: studioDone,
    audit: auditDone,
    publish: hasExportedOnce,
  };
}

export interface SafeZoneGuideSpec {
  label: string;
  topPercent: number;
  bottomPercent: number;
  rightPercent: number;
  leftPercent: number;
  hint: string;
}

/**
 * Returns realistic UI safe-zone inset percentages for preview overlays
 * (shows where social app icons, captions, and status bars sit; never baked into exports).
 */
export function getSocialSafeZoneGuide(
  platform: PlatformId,
  format: ImageFormatId
): SafeZoneGuideSpec {
  if (format === 'stories_vertical') {
    if (platform === 'tiktok') {
      return {
        label: 'Zona Segura TikTok (9:16)',
        topPercent: 12,
        bottomPercent: 22,
        leftPercent: 6,
        rightPercent: 18,
        hint: 'Evite texto nos botões laterais à direita e na legenda inferior do TikTok.',
      };
    }
    return {
      label: 'Zona Segura Stories / Reels / Status (9:16)',
      topPercent: 14,
      bottomPercent: 18,
      leftPercent: 6,
      rightPercent: 12,
      hint: 'Mantém a copy livre da barra de perfil superior e do campo de resposta inferior.',
    };
  }

  if (format === 'feed_portrait') {
    return {
      label: 'Zona Segura Feed Carrossel (4:5)',
      topPercent: 7,
      bottomPercent: 9,
      leftPercent: 7,
      rightPercent: 7,
      hint: 'Margem editorial segura contra cortes do indicador de slides (1/7) no topo direito.',
    };
  }

  if (format === 'google_site_wide' || format === 'google_discover_landscape') {
    return {
      label: 'Zona Segura Widescreen / Web',
      topPercent: 8,
      bottomPercent: 10,
      leftPercent: 7,
      rightPercent: 7,
      hint: 'Protege títulos e textos de apoio contra sobreposição de players e miniaturas web.',
    };
  }

  return {
    label: 'Zona Segura Universal',
    topPercent: 8,
    bottomPercent: 8,
    leftPercent: 8,
    rightPercent: 8,
    hint: 'Margem equilibrada de respiro para exibição nítida em celular, computador e TV.',
  };
}
