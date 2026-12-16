import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_DNA_MAX_FILE_SIZE_BYTES,
  BRAND_DNA_MAX_IMAGES,
  formatFileSize,
  validateBrandDnaFiles,
  validateBrandDnaUrl,
} from './brandDnaValidation.ts';

test('validateBrandDnaFiles accepts valid images up to the 5-image limit and rejects invalid formats or oversized files', () => {
  const result = validateBrandDnaFiles(
    [
      { name: 'logo.png', size: 120_000, type: 'image/png' },
      { name: 'banner.webp', size: 800_000, type: 'image/webp' },
      { name: 'documento.pdf', size: 50_000, type: 'application/pdf' },
      { name: 'gigante.jpg', size: BRAND_DNA_MAX_FILE_SIZE_BYTES + 1, type: 'image/jpeg' },
      { name: 'vazio.png', size: 0, type: 'image/png' },
    ],
    0
  );

  assert.deepEqual(result.validIndices, [0, 1]);
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0], /formato não suportado/i);
  assert.match(result.errors[1], /excede o limite/i);
  assert.match(result.errors[2], /vazio ou corrompido/i);
});

test('validateBrandDnaFiles enforces the 5-image cap across multiple uploads', () => {
  const batch = Array.from({ length: 4 }, (_, i) => ({
    name: `ref-${i + 1}.jpg`,
    size: 200_000,
    type: 'image/jpeg',
  }));

  const result = validateBrandDnaFiles(batch, 3);
  assert.deepEqual(result.validIndices, [0, 1]);
  assert.equal(result.validIndices.length + 3, BRAND_DNA_MAX_IMAGES);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /máximo 5 imagens/i);

  const fullResult = validateBrandDnaFiles(
    [{ name: 'extra.png', size: 100_000, type: 'image/png' }],
    BRAND_DNA_MAX_IMAGES
  );
  assert.deepEqual(fullResult.validIndices, []);
  assert.equal(fullResult.errors.length, 1);
});

test('validateBrandDnaUrl accepts empty or valid public URLs and rejects unsafe schemes', () => {
  assert.equal(validateBrandDnaUrl('').valid, true);
  assert.equal(validateBrandDnaUrl('https://minhamarca.com.br').valid, true);
  assert.equal(validateBrandDnaUrl('minhamarca.com.br').normalizedUrl, 'https://minhamarca.com.br/');
  assert.equal(validateBrandDnaUrl('javascript:alert(1)').valid, false);
  assert.equal(validateBrandDnaUrl('localhost').valid, false);
});

test('formatFileSize formats bytes cleanly in KB and MB', () => {
  assert.equal(formatFileSize(0), '0 KB');
  assert.equal(formatFileSize(256 * 1024), '256 KB');
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.5 MB');
});
