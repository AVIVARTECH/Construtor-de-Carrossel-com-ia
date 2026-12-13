import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeterministicCarousel, DEFAULT_BRIEFING } from './carouselLogic';
import {
  applyLocalImageToAllSlides,
  applyLocalImageToSingleSlide,
  applyPlacementToAllSlides,
  arePlacementsEqual,
  clearLocalImageFromAllSlides,
  clearLocalImageFromSingleSlide,
  countSlidesMatchingPlacement,
  countSlidesWithLocalImage,
} from './slideBulkSyncLogic';
import type { SlideTextPlacement } from './textPlacementLogic';

test('arePlacementsEqual normalizes optional defaults and detects differences accurately', () => {
  assert.equal(arePlacementsEqual(undefined, undefined), true);
  assert.equal(arePlacementsEqual(undefined, { zone: 'bottom-right' }), false);

  assert.equal(
    arePlacementsEqual(
      { zone: 'bottom-right' },
      {
        zone: 'bottom-right',
        textAlign: 'auto',
        boxWidth: 'auto',
        backdropMode: 'auto',
        offsetXPercent: 0,
        offsetYPercent: 0,
      }
    ),
    true
  );

  assert.equal(
    arePlacementsEqual(
      { zone: 'bottom-right', boxWidth: 'full', backdropMode: 'none', offsetYPercent: 15 },
      { zone: 'bottom-right', boxWidth: 'full', backdropMode: 'glass', offsetYPercent: 15 }
    ),
    false
  );
});

test('applyPlacementToAllSlides clones placement cleanly across all slides and supports resetting to default', () => {
  const carousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const customPlacement: SlideTextPlacement = {
    zone: 'bottom-right',
    textAlign: 'auto',
    boxWidth: 'full',
    backdropMode: 'none',
    offsetXPercent: 0,
    offsetYPercent: 15,
  };

  const applied = applyPlacementToAllSlides(carousel.slides, customPlacement);
  assert.equal(applied.length, carousel.slides.length);
  assert.equal(countSlidesMatchingPlacement(applied, customPlacement), applied.length);

  // Verify independent clones (mutating one slide does not mutate others)
  applied[0].textPlacement!.zone = 'top-left';
  assert.equal(applied[1].textPlacement?.zone, 'bottom-right');

  // Verify resetting all slides back to studio default (undefined)
  const reset = applyPlacementToAllSlides(applied, undefined);
  assert.equal(countSlidesMatchingPlacement(reset, undefined), reset.length);
  assert.equal(reset.every((s) => s.textPlacement === undefined), true);
});

test('local image helpers apply to single slide or all slides and clear cleanly', () => {
  const carousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const sampleDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';

  // Single slide application
  const singleApplied = applyLocalImageToSingleSlide(
    carousel.slides,
    carousel.slides[0].id,
    sampleDataUrl,
    'foto-capa.png'
  );
  assert.equal(countSlidesWithLocalImage(singleApplied, sampleDataUrl), 1);
  assert.equal(singleApplied[0].customImageName, 'foto-capa.png');
  assert.equal(singleApplied[1].customImageDataUrl ?? null, null);

  // Apply to all slides
  const allApplied = applyLocalImageToAllSlides(singleApplied, sampleDataUrl, 'foto-capa.png');
  assert.equal(countSlidesWithLocalImage(allApplied, sampleDataUrl), allApplied.length);
  assert.equal(
    allApplied.every((s) => s.customImageDataUrl === sampleDataUrl && s.customImageName === 'foto-capa.png'),
    true
  );

  // Clear single slide preserves others
  const oneCleared = clearLocalImageFromSingleSlide(allApplied, allApplied[2].id);
  assert.equal(countSlidesWithLocalImage(oneCleared, sampleDataUrl), allApplied.length - 1);
  assert.equal(oneCleared[2].customImageDataUrl, null);

  // Clear all slides
  const allCleared = clearLocalImageFromAllSlides(oneCleared);
  assert.equal(countSlidesWithLocalImage(allCleared, sampleDataUrl), 0);
});
