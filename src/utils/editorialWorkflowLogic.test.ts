import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeterministicCarousel, DEFAULT_BRIEFING } from './carouselLogic';
import {
  EDITORIAL_STEPS,
  computeEditorialProgress,
  getNextEditorialStepId,
  getPrevEditorialStepId,
  getSocialSafeZoneGuide,
} from './editorialWorkflowLogic';

test('EDITORIAL_STEPS defines an ordered 6-stage end-to-end editorial pipeline', () => {
  assert.equal(EDITORIAL_STEPS.length, 6);
  assert.deepEqual(
    EDITORIAL_STEPS.map((s) => s.id),
    ['briefing', 'copy', 'design', 'studio', 'audit', 'publish']
  );
  assert.equal(getPrevEditorialStepId('briefing'), null);
  assert.equal(getNextEditorialStepId('briefing'), 'copy');
  assert.equal(getNextEditorialStepId('publish'), null);
  assert.equal(getPrevEditorialStepId('publish'), 'audit');
});

test('computeEditorialProgress accurately tracks stage completion', () => {
  const carousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const progress = computeEditorialProgress({
    briefing: DEFAULT_BRIEFING,
    slides: carousel.slides,
    copyResult: null,
    designPlan: null,
    isDesignPlanApplied: false,
    decisionReport: null,
    hasExportedOnce: false,
  });

  assert.equal(progress.briefing, true);
  assert.equal(progress.copy, true);
  assert.equal(progress.design, false);
  assert.equal(progress.studio, false);
  assert.equal(progress.audit, false);
  assert.equal(progress.publish, false);
});

test('getSocialSafeZoneGuide provides network-aware inset ratios for 9:16, 4:5, and widescreen', () => {
  const tiktok916 = getSocialSafeZoneGuide('tiktok', 'stories_vertical');
  assert.ok(tiktok916.rightPercent >= 15);
  assert.ok(tiktok916.bottomPercent >= 20);

  const insta45 = getSocialSafeZoneGuide('instagram', 'feed_portrait');
  assert.ok(insta45.topPercent >= 5 && insta45.bottomPercent >= 5);
});
