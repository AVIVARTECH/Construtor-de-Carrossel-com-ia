import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultQrUrlFromBriefing,
  buildQrMatrix,
  createDefaultSlideQrConfig,
  normalizeQrPayload,
} from './qrCodeLogic';

test('normalizeQrPayload adds https:// for bare domains and preserves explicit URLs', () => {
  assert.equal(normalizeQrPayload('https://maestrosdaia.com/oferta'), 'https://maestrosdaia.com/oferta');
  assert.equal(normalizeQrPayload('maestrosdaia.com/link'), 'https://maestrosdaia.com/link');
  assert.equal(normalizeQrPayload('wa.me/5511999999999'), 'https://wa.me/5511999999999');
  assert.equal(normalizeQrPayload('   '), '');
});

test('buildDefaultQrUrlFromBriefing derives clean platform destination URLs from profile handles', () => {
  assert.equal(
    buildDefaultQrUrlFromBriefing('@maestrosdaia', 'instagram'),
    'https://instagram.com/maestrosdaia'
  );
  assert.equal(
    buildDefaultQrUrlFromBriefing('@executivo', 'linkedin'),
    'https://linkedin.com/in/executivo'
  );
  assert.equal(
    buildDefaultQrUrlFromBriefing('meusite.com.br', 'instagram'),
    'https://meusite.com.br'
  );
});

test('buildQrMatrix generates a valid scannable QR module matrix with finder patterns', () => {
  const matrix = buildQrMatrix('https://instagram.com/maestrosdaia');
  assert.ok(matrix, 'Expected a non-null QR matrix');
  assert.ok(matrix.size >= 21, 'Standard QR Version 1+ has at least 21x21 modules');
  assert.equal(matrix.data.length, matrix.size * matrix.size);
  // Top-left 7x7 finder pattern corner (0,0) must be dark (1)
  assert.equal(matrix.data[0], 1);
  assert.equal(buildQrMatrix(''), null);

  const defaults = createDefaultSlideQrConfig('@maestrosdaia', 'instagram');
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.position, 'bottom-right');
  assert.equal(defaults.sizeScale, 1.0);
});
