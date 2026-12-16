import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING } from './carouselLogic.ts';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from './typographyLogic.ts';
import {
  CONTEXTUAL_HELP_BY_STEP,
  evaluateCarouselAccessibilityReference,
  formatActionableErrorMessage,
} from './onboardingAndAccessibility.ts';
import { BIBLICAL_READING_7_SLIDE_FIXTURE } from './editorialFixtures.ts';

test('Wave 9 onboarding & accessibility provides step help, actionable errors, and honest WCAG reference report', () => {
  assert.ok(CONTEXTUAL_HELP_BY_STEP.briefing.beginnerHint.length > 10);
  assert.ok(CONTEXTUAL_HELP_BY_STEP.publish.advancedShortcut.length > 10);

  const rateErr = formatActionableErrorMessage(new Error('CONCURRENCY_LIMIT_EXCEEDED'), 429);
  assert.equal(rateErr.retryable, true);
  assert.match(rateErr.title, /Limite temporário/i);

  const offlineErr = formatActionableErrorMessage(new Error('Failed to fetch'));
  assert.match(offlineErr.nextStep, /offline/i);

  const report = evaluateCarouselAccessibilityReference({
    briefing: BIBLICAL_READING_7_SLIDE_FIXTURE.briefing,
    slides: BIBLICAL_READING_7_SLIDE_FIXTURE.slides,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
  });
  assert.match(report.referenceStandard, /não constitui certificação automática/i);
  assert.equal(report.passedAutomatedChecks, report.totalAutomatedChecks);
  assert.ok(report.items.some((i) => i.status === 'revisao_manual'));
  assert.ok(report.manualAuditRequired.length >= 3);

  const lowContrast = evaluateCarouselAccessibilityReference({
    briefing: { ...DEFAULT_BRIEFING, paletteId: 'custom', customColors: { bg: '#111111', text: '#222222', accent: '#333333' } },
    slides: [{ id: '1', slideNumber: 1, kicker: '', headline: '', body: '', visualPrompt: '', designTip: '' }],
    typography: { ...DEFAULT_TYPOGRAPHY_SETTINGS, bodySizeScale: 0.75 },
  });
  assert.equal(lowContrast.passedAutomatedChecks, 0);
});
