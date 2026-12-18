import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLOR_PALETTES,
  DEFAULT_BRIEFING,
  IMAGE_FORMATS,
  VISUAL_STYLES,
  buildDeterministicCarousel,
  getActiveColors,
} from './carouselLogic.ts';
import { DEFAULT_TYPOGRAPHY_SETTINGS, getContrastRatio } from './typographyLogic.ts';
import {
  EDITORIAL_NICHE_TEMPLATES,
  applyNicheTemplateToWorkspace,
  evaluateStagePilotReadiness,
} from './editorialNicheTemplates.ts';

test('EDITORIAL_NICHE_TEMPLATES exposes 8 complete niche templates passing Firestore limits and WCAG AA contrast', () => {
  assert.equal(EDITORIAL_NICHE_TEMPLATES.length, 8);

  const validPalettes = new Set(COLOR_PALETTES.map((p) => p.id));
  const validFormats = new Set(IMAGE_FORMATS.map((f) => f.id));
  const validStyles = new Set(VISUAL_STYLES.map((s) => s.id));

  for (const tpl of EDITORIAL_NICHE_TEMPLATES) {
    assert.ok(validPalettes.has(tpl.paletteId), `Invalid paletteId in ${tpl.id}`);
    assert.ok(validFormats.has(tpl.imageFormat), `Invalid imageFormat in ${tpl.id}`);
    assert.ok(validStyles.has(tpl.visualStyle), `Invalid visualStyle in ${tpl.id}`);
    assert.ok(tpl.slides.length >= 6, `Expected >= 6 slides in ${tpl.id}`);

    const colors = getActiveColors({ ...DEFAULT_BRIEFING, paletteId: tpl.paletteId });
    const ratio = getContrastRatio(colors.bg, colors.text);
    assert.ok(ratio >= 4.5, `WCAG contrast too low (${ratio.toFixed(2)}) for template ${tpl.id}`);

    for (const s of tpl.slides) {
      assert.ok(s.kicker.length <= 140, `kicker overflow in ${tpl.id}`);
      assert.ok(s.headline.length <= 300, `headline overflow in ${tpl.id}`);
      assert.ok(s.body.length <= 800, `body overflow in ${tpl.id}`);
      assert.ok(s.visualPrompt.length <= 500, `visualPrompt overflow in ${tpl.id}`);
      assert.ok(s.designTip.length <= 350, `designTip overflow in ${tpl.id}`);
    }
  }
});

test('applyNicheTemplateToWorkspace supports style_only without overwriting user slides and full_template with full structure', () => {
  const baseResult = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const template = EDITORIAL_NICHE_TEMPLATES[1]; // Marketing Esmeralda

  const styleOnly = applyNicheTemplateToWorkspace(
    template,
    DEFAULT_BRIEFING,
    DEFAULT_TYPOGRAPHY_SETTINGS,
    baseResult,
    'style_only'
  );
  assert.equal(styleOnly.briefing.paletteId, template.paletteId);
  assert.equal(styleOnly.briefing.visualStyle, template.visualStyle);
  assert.equal(styleOnly.typography.headingFont, template.typographyPatch.headingFont);
  assert.deepEqual(styleOnly.carouselResult.slides, baseResult.slides);

  const full = applyNicheTemplateToWorkspace(
    template,
    DEFAULT_BRIEFING,
    DEFAULT_TYPOGRAPHY_SETTINGS,
    baseResult,
    'full_template'
  );
  assert.equal(full.carouselResult.slides.length, template.slides.length);
  assert.equal(full.carouselResult.slides[0].headline, template.slides[0].headline);
  assert.equal(full.briefing.cta, template.cta);
});

test('evaluateStagePilotReadiness guides users sequentially from 01 briefing through 06 publish', () => {
  const baseResult = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const step1 = evaluateStagePilotReadiness('briefing', DEFAULT_BRIEFING, baseResult.slides, false, null);
  assert.equal(step1.nextStepId, 'copy');
  assert.equal(step1.order, 1);

  const step3 = evaluateStagePilotReadiness('design', DEFAULT_BRIEFING, baseResult.slides, true, null);
  assert.equal(step3.isReady, true);
  assert.equal(step3.nextStepId, 'studio');

  const step5 = evaluateStagePilotReadiness('audit', DEFAULT_BRIEFING, baseResult.slides, true, 92);
  assert.equal(step5.isReady, true);
  assert.equal(step5.nextStepId, 'publish');

  const step6 = evaluateStagePilotReadiness('publish', DEFAULT_BRIEFING, baseResult.slides, true, 92);
  assert.equal(step6.nextStepId, null);
});
