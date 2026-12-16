import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LOCALES,
  formatLocalizedValues,
  reviewLocalizationAndCulture,
} from './localizationAndCulture.ts';

test('Wave 10 localization formats dates, numbers, and currencies per locale and exposes regional register examples', () => {
  const sampleDate = new Date('2026-12-15T12:00:00Z');
  const br = formatLocalizedValues('pt-BR', { date: sampleDate, amount: 1299.5, numberValue: 12345.6 });
  const us = formatLocalizedValues('en-US', { date: sampleDate, amount: 1299.5, numberValue: 12345.6 });
  const pt = formatLocalizedValues('pt-PT', { date: sampleDate, amount: 1299.5, numberValue: 12345.6 });

  assert.equal(br.formattedDate, '15/12/2026');
  assert.equal(us.formattedDate, '12/15/2026');
  assert.match(br.formattedCurrency, /R\$/);
  assert.match(us.formattedCurrency, /\$/);
  assert.match(pt.formattedCurrency, /€/);
  assert.ok(SUPPORTED_LOCALES['es-ES'].registerExamples.formal.length > 10);
});

test('Wave 10 cultural review flags idioms, regional references (CVV/Pix/LGPD), and text-expansion overflow risk', () => {
  const review = reviewLocalizationAndCulture({
    sourceLocale: 'en-US',
    targetLocale: 'es-ES',
    slides: [
      {
        id: '1',
        slideNumber: 1,
        kicker: 'CULTURA',
        headline: 'Vamos dar um jeitinho e resolver via Pix ou LGPD',
        body: 'Em caso de crise ligue 188 (CVV) — texto muito longo '.repeat(5),
        visualPrompt: '',
        designTip: '',
      },
    ],
  });

  assert.equal(review.requiresNativeOrCulturalReview, true);
  assert.ok(review.idiomWarnings.some((w) => /jeitinho/i.test(w.expression)));
  assert.ok(review.culturalSensitivityFlags.length >= 2);
  assert.ok(review.textExpansionRiskSlides.includes(1));
});
