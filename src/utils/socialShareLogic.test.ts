import test from 'node:test';
import assert from 'node:assert/strict';
import { PLATFORMS, IMAGE_FORMATS } from './carouselLogic.ts';
import {
  EXPORT_FILE_FORMATS,
  SOCIAL_SHARE_PROFILES,
  getExportFormatSpec,
  getSocialShareProfile,
  buildFullCaptionText,
  buildSmartExportFilename,
  buildSocialComposerUrl,
  formatFileSizeLabel,
} from './socialShareLogic.ts';

test('SOCIAL_SHARE_PROFILES covers all 11 supported platforms with valid image formats and export types', () => {
  const validFormatIds = new Set(IMAGE_FORMATS.map((f) => f.id));
  const validExportIds = new Set(EXPORT_FILE_FORMATS.map((e) => e.id));

  for (const platform of PLATFORMS) {
    const profile = getSocialShareProfile(platform.id);
    assert.equal(profile.platformId, platform.id);
    assert.ok(validFormatIds.has(profile.recommendedFormat), `Invalid format for ${platform.id}`);
    assert.ok(validExportIds.has(profile.recommendedExportType), `Invalid export for ${platform.id}`);
    assert.ok(profile.nativeCarouselNote.length > 10);
    assert.ok(profile.publishStepHint.length > 10);
  }

  assert.equal(SOCIAL_SHARE_PROFILES.length, PLATFORMS.length);
  // LinkedIn specifically recommends native multi-page PDF carousel export
  assert.equal(getSocialShareProfile('linkedin').recommendedExportType, 'pdf');
  // Google & Website recommend WebP HD for web performance
  assert.equal(getSocialShareProfile('google').recommendedExportType, 'webp');
  assert.equal(getSocialShareProfile('website').recommendedExportType, 'webp');
});

test('EXPORT_FILE_FORMATS includes PNG lossless, JPEG 95%, WebP HD, and Multi-Page PDF', () => {
  const ids = EXPORT_FILE_FORMATS.map((f) => f.id);
  assert.deepEqual(ids, ['png', 'jpeg', 'webp', 'pdf']);
  assert.equal(getExportFormatSpec('png').mimeType, 'image/png');
  assert.equal(getExportFormatSpec('jpeg').mimeType, 'image/jpeg');
  assert.equal(getExportFormatSpec('jpeg').quality, 0.95);
  assert.equal(getExportFormatSpec('webp').mimeType, 'image/webp');
  assert.equal(getExportFormatSpec('pdf').mimeType, 'application/pdf');
});

test('buildSmartExportFilename generates clean, network- and ratio-tagged filenames for single slides and full carousels', () => {
  const single = buildSmartExportFilename(
    '5 Estratégias com IA!',
    'instagram',
    'feed_portrait',
    'png',
    3
  );
  assert.equal(single, '5-estrategias-com-ia-instagram-4x5-slide-03.png');

  const pdf = buildSmartExportFilename(
    'Liderança B2B 2026',
    'linkedin',
    'feed_portrait',
    'pdf'
  );
  assert.equal(pdf, 'lideranca-b2b-2026-linkedin-4x5-completo.pdf');

  const zip = buildSmartExportFilename(
    'Guia Rápido WhatsApp',
    'whatsapp',
    'stories_vertical',
    'zip'
  );
  assert.equal(zip, 'guia-rapido-whatsapp-whatsapp-9x16-completo.zip');
});

test('buildSocialComposerUrl returns valid direct URLs for social networks and null for generic website', () => {
  const wa = buildSocialComposerUrl('whatsapp', 'Confira nosso guia!');
  assert.ok(wa && wa.startsWith('https://api.whatsapp.com/send?text='));

  const x = buildSocialComposerUrl('x_twitter', 'Novo carrossel!');
  assert.ok(x && x.startsWith('https://twitter.com/intent/tweet?text='));

  const li = buildSocialComposerUrl('linkedin', 'Carrossel PDF');
  assert.ok(li && li.includes('linkedin.com'));

  assert.equal(buildSocialComposerUrl('website', 'Artigo'), null);
});

test('buildFullCaptionText and formatFileSizeLabel format output cleanly', () => {
  assert.equal(
    buildFullCaptionText('Legenda principal.', ['#IA', '#Carrossel']),
    'Legenda principal.\n\n#IA #Carrossel'
  );
  assert.equal(formatFileSizeLabel(450 * 1024), '450 KB');
  assert.equal(formatFileSizeLabel(2.5 * 1024 * 1024), '2.50 MB');
});
