import {
  buildDeterministicCarousel,
  getImageFormatSpec,
  type CarouselBriefing,
  type SlideItem,
} from './carouselLogic.ts';

export type CopySlideStage = 'gancho' | 'desenvolvimento' | 'cta';

export interface CopyCopilotSlide {
  slideNumber: number;
  stage: CopySlideStage;
  kicker: string;
  headline: string;
  body: string;
  copyNote: string;
  ladderStepLabel?: string;
  openLoopBridge?: string;
}

export interface CopyCopilotResult {
  generatedAt: string;
  slideCount: number;
  summaryUsed: string;
  slides: CopyCopilotSlide[];
  numberedScript: string;
  voiceSummary: string;
  modelUsed?: string;
}

/**
 * Determines the structural role of each slide in an X-slide carousel:
 * Slide 1 -> gancho, last slide -> cta, intermediate slides -> desenvolvimento.
 */
export function getCopyStageForIndex(index: number, total: number): CopySlideStage {
  if (index <= 0) return 'gancho';
  if (total > 1 && index >= total - 1) return 'cta';
  return 'desenvolvimento';
}

export function getCopyStageLabel(stage: CopySlideStage): string {
  switch (stage) {
    case 'gancho':
      return 'Gancho (Abertura)';
    case 'cta':
      return 'Chamada para Ação (CTA)';
    default:
      return 'Desenvolvimento Prático';
  }
}

/**
 * Builds the enumerated plain-text copy script strictly numbered from Slide 1 to Slide X.
 */
export function formatNumberedCopyScript(slides: CopyCopilotSlide[]): string {
  return slides
    .map((slide) => {
      const stageLabel = getCopyStageLabel(slide.stage);
      const ladderSuffix = slide.ladderStepLabel ? ` (${slide.ladderStepLabel})` : '';
      const lines = [
        `Slide ${slide.slideNumber} — ${stageLabel}${ladderSuffix}`,
        slide.kicker ? `[${slide.kicker}]` : '',
        slide.headline,
        slide.body,
        slide.openLoopBridge ? `↳ Gancho p/ próximo slide: ${slide.openLoopBridge}` : '',
      ].filter(Boolean);
      return lines.join('\n');
    })
    .join('\n\n');
}

/**
 * Ensures the returned array always has the exact slideCount requested by the user,
 * with clean numbering (1..X) and accurate stage metadata.
 */
export function normalizeCopyCopilotSlides(
  rawSlides: Array<Partial<CopyCopilotSlide>>,
  slideCount: number,
  briefing: CarouselBriefing
): CopyCopilotSlide[] {
  const safeCount = Math.max(2, Math.min(12, Math.round(Number(slideCount) || briefing.slideCount || 6)));
  const fallbackCarousel = buildDeterministicCarousel({ ...briefing, slideCount: safeCount });
  const result: CopyCopilotSlide[] = [];

  for (let i = 0; i < safeCount; i++) {
    const raw = rawSlides[i] || {};
    const fb = fallbackCarousel.slides[i];
    const stage = getCopyStageForIndex(i, safeCount);
    const defaultKicker =
      stage === 'gancho'
        ? 'ATENÇÃO'
        : stage === 'cta'
        ? 'PRÓXIMO PASSO'
        : `PASSO ${String(i).padStart(2, '0')}`;

    const kicker =
      typeof raw.kicker === 'string' && raw.kicker.trim()
        ? raw.kicker.trim().slice(0, 60)
        : fb?.kicker || defaultKicker;

    const headline =
      typeof raw.headline === 'string' && raw.headline.trim()
        ? raw.headline.trim().slice(0, 220)
        : fb?.headline || briefing.theme;

    const body =
      typeof raw.body === 'string' && raw.body.trim()
        ? raw.body.trim().slice(0, 420)
        : fb?.body || '';

    const copyNote =
      typeof raw.copyNote === 'string' && raw.copyNote.trim()
        ? raw.copyNote.trim().slice(0, 220)
        : stage === 'gancho'
        ? 'Abertura projetada para interromper a rolagem e incentivar o deslize.'
        : stage === 'cta'
        ? 'Fechamento direto conduzindo o leitor à ação principal do briefing.'
        : 'Desenvolvimento objetivo e escaneável para retenção em telas móveis.';

    const defaultLadderLabel =
      stage === 'gancho'
        ? 'Capa · Gancho Visual'
        : stage === 'cta'
        ? `Degrau Final · Conversão`
        : `Degrau ${i} · Valor em Escada`;

    const ladderStepLabel =
      typeof raw.ladderStepLabel === 'string' && raw.ladderStepLabel.trim()
        ? raw.ladderStepLabel.trim().slice(0, 64)
        : defaultLadderLabel;

    const openLoopBridge =
      typeof raw.openLoopBridge === 'string' && raw.openLoopBridge.trim()
        ? raw.openLoopBridge.trim().slice(0, 140)
        : stage === 'cta'
        ? ''
        : stage === 'gancho'
        ? 'Deslize para descobrir o primeiro degrau que destrava esse resultado.'
        : i === safeCount - 2
        ? 'No próximo slide, veja como consolidar tudo em uma ação prática hoje.'
        : `No Slide ${i + 2}, subimos mais um degrau com o próximo mecanismo prático.`;

    result.push({
      slideNumber: i + 1,
      stage,
      kicker,
      headline,
      body,
      copyNote,
      ladderStepLabel,
      ...(openLoopBridge ? { openLoopBridge } : {}),
    });
  }

  return result;
}

/**
 * Non-destructively merges generated exact copy slides into the active carousel slides,
 * preserving per-slide uploaded local photos while keeping visual prompts aligned to the new copy.
 */
export function mergeCopyIntoCarouselSlides(
  existingSlides: SlideItem[],
  copySlides: CopyCopilotSlide[],
  briefing: CarouselBriefing
): SlideItem[] {
  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const templateCarousel = buildDeterministicCarousel({
    ...briefing,
    slideCount: copySlides.length,
  });
  const themeAnchor = briefing.theme?.trim() || 'tema do carrossel';

  return copySlides.map((copySlide, idx) => {
    const prev = existingSlides[idx];
    const tpl = templateCarousel.slides[idx];
    const stageVisual =
      copySlide.stage === 'gancho'
        ? `Capa editorial de alto impacto para "${copySlide.headline}" (${themeAnchor}), composição limpa com área de respiro tipográfico e iluminação de estúdio, formato ${formatSpec.ratioLabel}.`
        : copySlide.stage === 'cta'
        ? `Cena editorial de fechamento e conversão para "${copySlide.headline}" (${themeAnchor}), foco luminoso sutil que conduz o olhar ao CTA, formato ${formatSpec.ratioLabel}.`
        : `Composição visual editorial ilustrando "${copySlide.headline}" dentro do tema "${themeAnchor}", alto contraste e atmosfera coerente, formato ${formatSpec.ratioLabel}.`;

    return {
      id: prev?.id || `slide-${idx + 1}`,
      slideNumber: idx + 1,
      kicker: copySlide.kicker,
      headline: copySlide.headline,
      body: copySlide.body,
      visualPrompt: stageVisual,
      designTip: copySlide.copyNote || tpl?.designTip || prev?.designTip || '',
      customImageDataUrl: prev?.customImageDataUrl ?? null,
      customImageName: prev?.customImageName ?? null,
      ...(prev?.textPlacement ? { textPlacement: prev.textPlacement } : {}),
    };
  });
}
