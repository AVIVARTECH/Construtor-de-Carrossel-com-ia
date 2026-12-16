import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_FONTS_CATALOG,
  DEFAULT_TYPOGRAPHY_SETTINGS,
  TYPOGRAPHY_HIERARCHY_PRESETS,
  buildGoogleFontsUrl,
  filterGoogleFonts,
  parseGoogleFontsMetadata,
  adjustColorTonality,
  getContrastRatio,
  getContrastLabel,
  buildFallbackTypographySuggestions,
  buildFallbackBodyTypographySuggestions,
  BODY_SIZE_PRESETS,
  BODY_COLOR_PRESETS,
  getGroupedGoogleFonts,
  normalizeCustomFontName,
} from './typographyLogic';

test('Google Fonts catalog provides rich free fonts across all categories and generates valid CSS2 URLs', () => {
  assert.ok(GOOGLE_FONTS_CATALOG.length >= 25);

  const serifFonts = filterGoogleFonts('', 'Serif');
  assert.ok(serifFonts.length >= 5);

  const searchPlay = filterGoogleFonts('playfair', 'Todas');
  assert.equal(searchPlay.length, 1);
  assert.equal(searchPlay[0].family, 'Playfair Display');

  const url = buildGoogleFontsUrl(['Playfair Display', 'Plus Jakarta Sans', 'Playfair Display']);
  assert.ok(url.startsWith('https://fonts.googleapis.com/css2?'));
  assert.ok(url.includes('family=Playfair+Display:wght@'));
  assert.ok(url.includes('family=Plus+Jakarta+Sans:wght@'));
  // Deduplicates repeated families
  assert.equal(url.match(/Playfair\+Display/g)?.length, 1);
});

test('adjustColorTonality preserves color at zero deltas and shifts lightness, saturation, hue, and warmth accurately', () => {
  const unchanged = adjustColorTonality('#F59E0B', {
    hueShift: 0,
    saturation: 0,
    lightness: 0,
    warmth: 0,
  });
  assert.equal(unchanged, '#F59E0B');

  const lighter = adjustColorTonality('#1E293B', {
    hueShift: 0,
    saturation: 0,
    lightness: 25,
    warmth: 0,
  });
  assert.notEqual(lighter, '#1E293B');

  const warmer = adjustColorTonality('#38BDF8', {
    hueShift: 0,
    saturation: 0,
    lightness: 0,
    warmth: 25,
  });
  assert.notEqual(warmer, '#38BDF8');

  const hueShifted = adjustColorTonality('#F59E0B', {
    hueShift: 35,
    saturation: 10,
    lightness: 0,
    warmth: 0,
  });
  assert.notEqual(hueShifted, '#F59E0B');
});

test('getContrastRatio calculates accurate WCAG 2.1 contrast ratios and legibility labels', () => {
  const bw = getContrastRatio('#FFFFFF', '#000000');
  assert.equal(bw, 21);
  assert.equal(getContrastLabel(bw).tone, 'good');

  const low = getContrastRatio('#334155', '#1E293B');
  assert.ok(low < 3);
  assert.equal(getContrastLabel(low).tone, 'low');

  const defaultRatio = getContrastRatio(
    DEFAULT_TYPOGRAPHY_SETTINGS.headingColor,
    '#090D16'
  );
  assert.ok(defaultRatio >= 15);
});

test('AI typography fallback engine generates 3 harmonious pairings with valid catalog fonts per visual style', () => {
  const styles = [
    'editorial_dark',
    'minimal_clean',
    'bold_statement',
    'glass_modern',
    'magazine_serif',
    'studio_blueprint',
    'luxury_minimal_quiet',
    'high_contrast_monolith',
    'chromatic_luxury_atelier',
  ] as const;

  const catalogFamilies = new Set(GOOGLE_FONTS_CATALOG.map((f) => f.family));

  for (const style of styles) {
    const pairings = buildFallbackTypographySuggestions(style, 'Estratégias com IA', 'Didático');
    assert.equal(pairings.length, 3);
    for (const p of pairings) {
      assert.ok(catalogFamilies.has(p.headingFont), `Unknown heading font: ${p.headingFont}`);
      assert.ok(catalogFamilies.has(p.bodyFont), `Unknown body font: ${p.bodyFont}`);
      assert.ok(p.rationale.length > 15);
      assert.ok(p.suggestedColors.heading.startsWith('#'));
    }
  }
});

test('getGroupedGoogleFonts covers all catalog fonts and normalizeCustomFontName sanitizes manual input', () => {
  const groups = getGroupedGoogleFonts();
  assert.equal(groups.length, 6);
  const totalCount = groups.reduce((acc, g) => acc + g.fonts.length, 0);
  assert.equal(totalCount, GOOGLE_FONTS_CATALOG.length);

  assert.equal(normalizeCustomFontName('  space   grotesk  '), 'Space Grotesk');
  assert.equal(normalizeCustomFontName('playfair display'), 'Playfair Display');
  assert.equal(normalizeCustomFontName('Roboto Slab!!!'), 'Roboto Slab');
  assert.equal(normalizeCustomFontName('   '), '');
});

test('BODY_SIZE_PRESETS and buildFallbackBodyTypographySuggestions provide multiple sizes and high-contrast colors on dark and light backgrounds', () => {
  assert.equal(BODY_SIZE_PRESETS.length, 6);
  assert.ok(BODY_COLOR_PRESETS.length >= 6);

  const catalogFamilies = new Set(GOOGLE_FONTS_CATALOG.map((f) => f.family));

  const darkSuggestions = buildFallbackBodyTypographySuggestions(
    'editorial_dark',
    'Playfair Display',
    '#090D16',
    'Didático'
  );
  assert.equal(darkSuggestions.length, 3);
  for (const s of darkSuggestions) {
    assert.ok(catalogFamilies.has(s.bodyFont), `Unknown body font: ${s.bodyFont}`);
    assert.ok(getContrastRatio(s.bodyColor, '#090D16') >= 7, `Low dark contrast for ${s.bodyColor}`);
  }

  const lightSuggestions = buildFallbackBodyTypographySuggestions(
    'magazine_serif',
    'Bodoni Moda',
    '#F8FAFC',
    'Executivo'
  );
  assert.equal(lightSuggestions.length, 3);
  for (const s of lightSuggestions) {
    assert.ok(catalogFamilies.has(s.bodyFont));
    assert.ok(getContrastRatio(s.bodyColor, '#F8FAFC') >= 7, `Low light contrast for ${s.bodyColor}`);
    assert.ok(s.bodySizeScale >= 1.1, 'AI body suggestions should provide generous mobile legibility');
  }
});

test('BODY_EMPHASIS_STYLES, tokenizeBodyWithEmphasis, and getHighContrastBodyColor support high-visibility supporting copy', async () => {
  const { BODY_EMPHASIS_STYLES, tokenizeBodyWithEmphasis, getHighContrastBodyColor } = await import('./typographyLogic');
  assert.equal(BODY_EMPHASIS_STYLES.length, 4);

  const tokens = tokenizeBodyWithEmphasis(
    'Agrupe versículos sobre ética, finanças e liderança em 5 pastas inteligentes para consulta instantânea.'
  );
  assert.ok(tokens.length >= 10);
  const highlighted = tokens.filter((t) => t.emphasized);
  assert.ok(highlighted.length >= 1 && highlighted.length <= 4, 'Highlights 1..4 high-signal tokens without clutter');
  assert.ok(highlighted.some((t) => t.word.includes('5')), 'Numeric metric should be emphasized');

  const darkBgColor = getHighContrastBodyColor('#090D16', 'warm');
  assert.ok(getContrastRatio(darkBgColor, '#090D16') >= 10);

  const lightBgColor = getHighContrastBodyColor('#F8F3E6', 'cool');
  assert.ok(getContrastRatio(lightBgColor, '#F8F3E6') >= 7);
});

test('Global Google Fonts integration: parses full Google metadata safely, protects single-weight CSS2 URLs, and exposes asymmetric hierarchy presets', () => {
  assert.ok(GOOGLE_FONTS_CATALOG.length >= 90, 'Built-in flagship fallback should have 90+ Google Fonts');
  assert.equal(TYPOGRAPHY_HIERARCHY_PRESETS.length, 4);

  // Single-weight display fonts and arbitrary external Google Fonts must omit :wght@ to prevent CSS2 HTTP 400
  const safeUrl = buildGoogleFontsUrl(['Italiana', 'DM Serif Display', 'Baskervville SC', 'Inter']);
  assert.ok(safeUrl.includes('family=Italiana&') || safeUrl.endsWith('family=Italiana&display=swap'));
  assert.ok(!safeUrl.includes('Italiana:wght@'), 'Single-weight font Italiana should omit :wght@');
  assert.ok(!safeUrl.includes('DM+Serif+Display:wght@'), 'Single-weight font DM Serif Display should omit :wght@');
  assert.ok(!safeUrl.includes('Baskervville+SC:wght@'), 'External uncatalogued font should omit :wght@');
  assert.ok(safeUrl.includes('family=Inter:wght@'), 'Multi-weight font Inter should include :wght@');

  // Parse simulated Google Fonts metadata payload with XSSI prefix
  const mockPayload = `)]}'\n${JSON.stringify({
    familyMetadataList: [
      { family: 'Playfair Display', category: 'Serif', fonts: { '400': {}, '700': {} } },
      { family: 'Baskervville SC', category: 'Serif', fonts: { '400': {} } },
      { family: 'Meow Script', category: 'Handwriting', fonts: { '400': {} } },
      { family: 'JetBrains Mono', category: 'Monospace', fonts: { '400': {}, '700': {} } },
    ],
  })}`;

  const merged = parseGoogleFontsMetadata(mockPayload);
  assert.equal(merged.length, 4);
  assert.equal(merged[0].family, 'Playfair Display', 'Curated flagship fonts appear first');
  const baskervville = merged.find((f) => f.family === 'Baskervville SC');
  assert.ok(baskervville);
  assert.equal(baskervville.category, 'Serif');
  assert.deepEqual(baskervville.weights, [400]);

  const meow = merged.find((f) => f.family === 'Meow Script');
  assert.ok(meow);
  assert.equal(meow.category, 'Manuscrita');

  // Luxury fallback pairings carry asymmetric hierarchy & fine kerning metadata
  const luxuryPairs = buildFallbackTypographySuggestions('luxury_minimal_quiet', 'Relógios Suíços', 'Elegante');
  assert.equal(luxuryPairs.length, 3);
  assert.ok(typeof luxuryPairs[0].headingSizeScale === 'number' && luxuryPairs[0].headingSizeScale > 1.05);
  assert.ok(typeof luxuryPairs[0].letterSpacingPx === 'number');
  assert.ok(Boolean(luxuryPairs[0].hierarchyLabel));
  assert.ok(Boolean(luxuryPairs[0].kerningNote));
});

test('evaluateHeadingContrastAtOpacity tests WCAG compliance accurately across heading colors and background opacity', async () => {
  const { blendHexWithOpacity, evaluateHeadingContrastAtOpacity } = await import('./typographyLogic');

  assert.equal(blendHexWithOpacity('#000000', 1, '#FFFFFF').toUpperCase(), '#000000');
  assert.equal(blendHexWithOpacity('#000000', 0, '#FFFFFF').toUpperCase(), '#FFFFFF');

  const highOpacity = evaluateHeadingContrastAtOpacity({
    headingHex: '#FFFFFF',
    backgroundHex: '#0F172A',
    opacity: 0.9,
  });
  assert.equal(highOpacity.passAAA, true);
  assert.equal(highOpacity.passAANormal, true);
  assert.equal(highOpacity.passAALarge, true);
  assert.ok(highOpacity.ratio >= 10);

  const lowOpacity = evaluateHeadingContrastAtOpacity({
    headingHex: '#FFFFFF',
    backgroundHex: '#0F172A',
    opacity: 0.25,
  });
  assert.ok(lowOpacity.ratio < highOpacity.ratio, 'Lower dark scrim opacity over bright photo underlay reduces contrast');
  assert.equal(lowOpacity.passAAA, false);
});

test('CURATED_HEADLINE_FONT_PRESETS cycle and apply headline font settings cleanly while preserving body font', async () => {
  const {
    CURATED_HEADLINE_FONT_PRESETS,
    DEFAULT_TYPOGRAPHY_SETTINGS,
    applyCuratedHeadlineFontPreset,
    getNextCuratedHeadlineFontPreset,
  } = await import('./typographyLogic');

  assert.equal(CURATED_HEADLINE_FONT_PRESETS.length, 6);
  const catalogSet = new Set(GOOGLE_FONTS_CATALOG.map((f) => f.family));
  for (const preset of CURATED_HEADLINE_FONT_PRESETS) {
    assert.ok(catalogSet.has(preset.headingFont), `Preset font missing from catalog: ${preset.headingFont}`);
  }

  const nextFromDefault = getNextCuratedHeadlineFontPreset(DEFAULT_TYPOGRAPHY_SETTINGS.headingFont);
  assert.notEqual(nextFromDefault.headingFont, DEFAULT_TYPOGRAPHY_SETTINGS.headingFont);

  const applied = applyCuratedHeadlineFontPreset(DEFAULT_TYPOGRAPHY_SETTINGS, nextFromDefault);
  assert.equal(applied.headingFont, nextFromDefault.headingFont);
  assert.equal(applied.headingWeight, nextFromDefault.headingWeight);
  assert.equal(applied.headingSizeScale, nextFromDefault.headingSizeScale);
  assert.equal(applied.bodyFont, DEFAULT_TYPOGRAPHY_SETTINGS.bodyFont, 'Body font must remain preserved');
});



