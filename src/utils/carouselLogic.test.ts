import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLOR_PALETTES,
  VISUAL_STYLES,
  PLATFORMS,
  IMAGE_FORMATS,
  DEFAULT_BRIEFING,
  getPlatformSpec,
  getImageFormatSpec,
  getContextualFieldCopilotGuide,
  buildDeterministicCarousel,
  formatSlideFilename,
  validateBriefing,
  type BriefingFieldId,
} from './carouselLogic';

test('supports all requested platforms including Instagram, WhatsApp, Pinterest, Google, Sites and top 4+ platforms', () => {
  const platformIds = PLATFORMS.map((p) => p.id);
  assert.ok(platformIds.includes('instagram'));
  assert.ok(platformIds.includes('whatsapp'));
  assert.ok(platformIds.includes('pinterest'));
  assert.ok(platformIds.includes('google'));
  assert.ok(platformIds.includes('website'));
  assert.ok(platformIds.includes('tiktok'));
  assert.ok(platformIds.includes('youtube'));
  assert.ok(platformIds.includes('linkedin'));
  assert.ok(platformIds.includes('facebook'));
  assert.ok(platformIds.includes('threads'));
  assert.ok(platformIds.includes('x_twitter'));
  assert.ok(PLATFORMS.length >= 11);
});

test('supports diverse image formats (Stories 9:16, Feed 4:5, Pinterest 2:3, Square 1:1, Widescreen 16:9, Google 1.91:1)', () => {
  const stories = getImageFormatSpec('stories_vertical');
  assert.equal(stories.width, 1080);
  assert.equal(stories.height, 1920);

  const pinterest = getImageFormatSpec('pinterest_pin');
  assert.equal(pinterest.width, 1000);
  assert.equal(pinterest.height, 1500);

  const googleWide = getImageFormatSpec('google_site_wide');
  assert.equal(googleWide.width, 1920);
  assert.equal(googleWide.height, 1080);

  const googleDiscover = getImageFormatSpec('google_discover_landscape');
  assert.equal(googleDiscover.width, 1200);
  assert.equal(googleDiscover.height, 628);

  assert.equal(IMAGE_FORMATS.length, 6);
});

test('every briefing field provides AI Copilot voice guidance and contextual suggestions', () => {
  const allFields: BriefingFieldId[] = [
    'theme',
    'platform',
    'objective',
    'slideCount',
    'tone',
    'targetAudience',
    'cta',
    'profileHandle',
    'imageFormat',
    'visualStyle',
    'scriptModel',
    'backgroundImage',
    'colorPalette',
  ];

  for (const fieldId of allFields) {
    const guide = getContextualFieldCopilotGuide(fieldId, DEFAULT_BRIEFING);
    assert.equal(guide.fieldId, fieldId);
    assert.ok(guide.voiceExplanation.length > 20, `Missing voice explanation for ${fieldId}`);
    assert.ok(guide.suggestions.length >= 2, `Expected at least 2 suggestions for ${fieldId}`);
  }
});

test('deterministic carousel builder generates exact requested number of slides, caption, and hashtags', () => {
  const customBriefing = {
    ...DEFAULT_BRIEFING,
    platform: 'whatsapp' as const,
    imageFormat: 'stories_vertical' as const,
    slideCount: 5,
  };
  const result = buildDeterministicCarousel(customBriefing);
  assert.equal(result.slides.length, 5);
  assert.equal(result.slides[0].slideNumber, 1);
  assert.equal(result.slides[4].slideNumber, 5);
  assert.ok(!result.slides[4].body.includes('Objetivo:'));
  assert.ok(result.slides[0].headline.split(/\s+/).length <= 10);
  assert.ok(result.caption.includes(DEFAULT_BRIEFING.theme));
  assert.ok(result.hashtags.length >= 5);
});

test('validateBriefing enforces required theme and slide count bounds', () => {
  assert.equal(validateBriefing(DEFAULT_BRIEFING).valid, true);
  assert.equal(validateBriefing({ ...DEFAULT_BRIEFING, theme: 'ab' }).valid, false);
  assert.equal(validateBriefing({ ...DEFAULT_BRIEFING, slideCount: 1 }).valid, false);
});

test('formatSlideFilename generates clean slugified filenames for batch and zip export', () => {
  const name = formatSlideFilename('IA para Negócios Locais!', 'whatsapp', 'stories_vertical', 3);
  assert.equal(name, 'ia-para-negocios-locais-whatsapp-stories_vertical-slide-03.png');
});

test('BLINDAGEM ESTRUTURAL: preserves all 8 exclusive studio color palettes intact', () => {
  const expectedIds = [
    'maestro_gold',
    'swiss_ivory',
    'emerald_authority',
    'google_studio',
    'pinterest_terracotta',
    'clean_light_pro',
    'royal_malbec_champagne',
    'midnight_platinum',
  ];
  assert.equal(COLOR_PALETTES.length, 8);
  for (const id of expectedIds) {
    const pal = COLOR_PALETTES.find((p) => p.id === id);
    assert.ok(pal, `Expected protected palette "${id}" to exist`);
    assert.match(pal.bg, /^#[0-9A-Fa-f]{6}$/);
    assert.match(pal.text, /^#[0-9A-Fa-f]{6}$/);
    assert.match(pal.accent, /^#[0-9A-Fa-f]{6}$/);
  }
});

test('VISUAL_STYLES preserves all 6 core styles and adds 3 luxury and high-contrast editorial categories', () => {
  const styleIds = VISUAL_STYLES.map((s) => s.id);
  assert.equal(VISUAL_STYLES.length, 9);
  for (const id of [
    'editorial_dark',
    'minimal_clean',
    'bold_statement',
    'glass_modern',
    'magazine_serif',
    'studio_blueprint',
    'luxury_minimal_quiet',
    'high_contrast_monolith',
    'chromatic_luxury_atelier',
  ]) {
    assert.ok(styleIds.includes(id as (typeof styleIds)[number]), `Missing visual style ${id}`);
  }
});

