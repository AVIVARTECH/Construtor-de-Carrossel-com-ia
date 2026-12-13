import type { SlideItem } from './carouselLogic';
import {
  clampOffsetPercent,
  type PlacementAlignOverride,
  type SlideTextPlacement,
  type TextBackdropMode,
  type TextBoxWidthPreset,
} from './textPlacementLogic';

export interface NormalizedSlidePlacement {
  zone: SlideTextPlacement['zone'];
  textAlign: PlacementAlignOverride;
  boxWidth: TextBoxWidthPreset;
  backdropMode: TextBackdropMode;
  offsetXPercent: number;
  offsetYPercent: number;
}

/**
 * Normalizes a SlideTextPlacement so equivalent configs (e.g. undefined vs 'auto', undefined vs 0)
 * compare cleanly when checking whether all slides are synchronized.
 */
export function normalizeSlidePlacement(
  placement: SlideTextPlacement | undefined | null
): NormalizedSlidePlacement | null {
  if (!placement) return null;
  return {
    zone: placement.zone,
    textAlign: placement.textAlign ?? 'auto',
    boxWidth: placement.boxWidth ?? 'auto',
    backdropMode: placement.backdropMode ?? 'auto',
    offsetXPercent: clampOffsetPercent(placement.offsetXPercent),
    offsetYPercent: clampOffsetPercent(placement.offsetYPercent),
  };
}

export function arePlacementsEqual(
  a: SlideTextPlacement | undefined | null,
  b: SlideTextPlacement | undefined | null
): boolean {
  const na = normalizeSlidePlacement(a);
  const nb = normalizeSlidePlacement(b);
  if (!na && !nb) return true;
  if (!na || !nb) return false;
  return (
    na.zone === nb.zone &&
    na.textAlign === nb.textAlign &&
    na.boxWidth === nb.boxWidth &&
    na.backdropMode === nb.backdropMode &&
    na.offsetXPercent === nb.offsetXPercent &&
    na.offsetYPercent === nb.offsetYPercent
  );
}

/**
 * Applies a placement (or undefined to restore default studio positioning) across every slide
 * with isolated object clones so subsequent single-slide edits never mutate sibling slides.
 */
export function applyPlacementToAllSlides(
  slides: SlideItem[],
  placement: SlideTextPlacement | undefined
): SlideItem[] {
  const normalized = normalizeSlidePlacement(placement);
  return slides.map((slide) => ({
    ...slide,
    textPlacement: normalized ? { ...normalized } : undefined,
  }));
}

export function countSlidesMatchingPlacement(
  slides: SlideItem[],
  placement: SlideTextPlacement | undefined
): number {
  return slides.filter((slide) => arePlacementsEqual(slide.textPlacement, placement)).length;
}

/**
 * Applies a local uploaded image exclusively to a single slide.
 */
export function applyLocalImageToSingleSlide(
  slides: SlideItem[],
  slideId: string,
  dataUrl: string,
  imageName: string
): SlideItem[] {
  return slides.map((slide) =>
    slide.id === slideId
      ? {
          ...slide,
          customImageDataUrl: dataUrl,
          customImageName: imageName,
        }
      : slide
  );
}

/**
 * Applies a local uploaded image to all slides in the carousel.
 */
export function applyLocalImageToAllSlides(
  slides: SlideItem[],
  dataUrl: string,
  imageName: string
): SlideItem[] {
  return slides.map((slide) => ({
    ...slide,
    customImageDataUrl: dataUrl,
    customImageName: imageName,
  }));
}

export function clearLocalImageFromSingleSlide(
  slides: SlideItem[],
  slideId: string
): SlideItem[] {
  return slides.map((slide) =>
    slide.id === slideId
      ? {
          ...slide,
          customImageDataUrl: null,
          customImageName: null,
        }
      : slide
  );
}

export function clearLocalImageFromAllSlides(slides: SlideItem[]): SlideItem[] {
  return slides.map((slide) => ({
    ...slide,
    customImageDataUrl: null,
    customImageName: null,
  }));
}

export function countSlidesWithLocalImage(
  slides: SlideItem[],
  dataUrl: string | null | undefined
): number {
  if (!dataUrl) return 0;
  return slides.filter((slide) => slide.customImageDataUrl === dataUrl).length;
}
