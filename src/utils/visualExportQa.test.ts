import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING } from './carouselLogic.ts';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from './typographyLogic.ts';
import { runVisualExportQa } from './visualExportQa.ts';
import { BIBLICAL_READING_7_SLIDE_FIXTURE } from './editorialFixtures.ts';

test('runVisualExportQa validates format dimensions, safe zone, WCAG contrast, and marks manual visual review explicitly', () => {
  const report = runVisualExportQa({
    briefing: BIBLICAL_READING_7_SLIDE_FIXTURE.briefing,
    slides: BIBLICAL_READING_7_SLIDE_FIXTURE.slides,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
    formatId: 'stories_vertical',
    exportType: 'png',
    resolutionScale: 1,
  });

  assert.equal(report.outputWidthPx, 1080);
  assert.equal(report.outputHeightPx, 1920);
  assert.ok(report.aspectRatioLabel.startsWith('9:16'));
  assert.equal(report.preservesHighResOriginals, true);
  assert.equal(report.overallStatus, 'aprovado');
  assert.ok(report.checks.some((c) => c.method === 'revisao_manual_recomendada'));
});

test('runVisualExportQa detects low contrast, duplicate headlines, and text overflow risks', () => {
  const report = runVisualExportQa({
    briefing: {
      ...DEFAULT_BRIEFING,
      paletteId: 'custom',
      customColors: { bg: '#222222', text: '#333333', accent: '#444444' },
    },
    slides: [
      { id: 's1', slideNumber: 1, kicker: 'A', headline: 'Mesmo título repetido', body: 'X'.repeat(260), visualPrompt: '', designTip: '' },
      { id: 's2', slideNumber: 2, kicker: 'B', headline: 'Mesmo título repetido', body: 'Texto normal', visualPrompt: '', designTip: '' },
    ],
    typography: { ...DEFAULT_TYPOGRAPHY_SETTINGS, bodySizeScale: 0.7 },
    formatId: 'google_discover_landscape',
  });

  assert.equal(report.overallStatus, 'risco_visual');
  assert.equal(report.checks.find((c) => c.id === 'qa-contrast')?.status, 'bloqueador');
  assert.equal(report.checks.find((c) => c.id === 'qa-ratio-safe-zone')?.status, 'atencao');
  assert.equal(report.checks.find((c) => c.id === 'qa-repetition')?.status, 'atencao');
  assert.equal(report.checks.find((c) => c.id === 'qa-font-size-hierarchy')?.status, 'atencao');
});

test('Wave 5 verifyChannelAdaptationPreservesMeaning flags dropped numbers or sources across channels', async () => {
  const { verifyChannelAdaptationPreservesMeaning } = await import('./visualExportQa.ts');
  const original = [
    { id: '1', slideNumber: 1, kicker: 'A', headline: 'Plano de 10 minutos', body: 'Reduziu 35% do retrabalho.', visualPrompt: '', designTip: '' },
  ];
  const faithful = [
    { id: '1', slideNumber: 1, kicker: 'A', headline: 'Rotina de 10 minutos no LinkedIn', body: 'Resultado observado: 35% menos retrabalho.', visualPrompt: '', designTip: '' },
  ];
  const mutated = [
    { id: '1', slideNumber: 1, kicker: 'A', headline: 'Rotina rápida', body: 'Reduziu bastante o retrabalho.', visualPrompt: '', designTip: '' },
  ];

  const okRes = verifyChannelAdaptationPreservesMeaning({
    originalSlides: original,
    adaptedSlides: faithful,
    originalSources: ['Relatório Interno 2026'],
    adaptedSources: ['Relatório Interno 2026'],
  });
  assert.equal(okRes.preservesFacts, true);

  const badRes = verifyChannelAdaptationPreservesMeaning({
    originalSlides: original,
    adaptedSlides: mutated,
    originalSources: ['Relatório Interno 2026'],
    adaptedSources: [],
  });
  assert.equal(badRes.preservesFacts, false);
  assert.ok(badRes.missingNumbers.length >= 1);
  assert.equal(badRes.droppedSources.length, 1);
});

