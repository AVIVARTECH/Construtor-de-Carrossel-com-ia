import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDominantColorsFromRgbaBuffers,
  formatRgbLabel,
  hexToRgb,
  rgbToHex,
} from './brandDnaColorExtractor.ts';

function buildSyntheticRgba(
  segments: Array<{ rgb: [number, number, number]; pixels: number; alpha?: number }>
): Uint8ClampedArray {
  const totalPixels = segments.reduce((acc, s) => acc + s.pixels, 0);
  const buffer = new Uint8ClampedArray(totalPixels * 4);
  let offset = 0;

  for (const seg of segments) {
    const alpha = seg.alpha ?? 255;
    for (let i = 0; i < seg.pixels; i++) {
      buffer[offset] = seg.rgb[0];
      buffer[offset + 1] = seg.rgb[1];
      buffer[offset + 2] = seg.rgb[2];
      buffer[offset + 3] = alpha;
      offset += 4;
    }
  }
  return buffer;
}

test('rgbToHex, hexToRgb, and formatRgbLabel convert values accurately', () => {
  assert.equal(rgbToHex(15, 23, 42), '#0F172A');
  assert.equal(rgbToHex(245, 158, 11), '#F59E0B');
  assert.deepEqual(hexToRgb('#0F172A'), [15, 23, 42]);
  assert.deepEqual(hexToRgb('#f59e0b'), [245, 158, 11]);
  assert.deepEqual(hexToRgb('#fff'), [255, 255, 255]);
  assert.equal(hexToRgb('invalid'), null);
  assert.equal(formatRgbLabel([245, 158, 11]), 'rgb(245, 158, 11)');
});

test('extractDominantColorsFromRgbaBuffers extracts 6 to 8 dominant colors accurately with percentages', () => {
  const buffer = buildSyntheticRgba([
    { rgb: [15, 23, 42], pixels: 350 },     // #0F172A (35%)
    { rgb: [245, 158, 11], pixels: 200 },   // #F59E0B (20%)
    { rgb: [248, 250, 252], pixels: 150 },  // #F8FAFC (15%)
    { rgb: [16, 185, 129], pixels: 100 },   // #10B981 (10%)
    { rgb: [99, 102, 241], pixels: 80 },    // #6366F1 (8%)
    { rgb: [236, 72, 153], pixels: 70 },    // #EC4899 (7%)
    { rgb: [120, 53, 15], pixels: 50 },     // #78350F (5%)
    { rgb: [0, 0, 0], pixels: 100, alpha: 0 }, // fully transparent (ignored)
  ]);

  const colors = extractDominantColorsFromRgbaBuffers([buffer]);
  assert.ok(colors.length >= 6 && colors.length <= 8, `Expected 6-8 colors, got ${colors.length}`);
  assert.equal(colors[0].hex, '#0F172A');
  assert.deepEqual(colors[0].rgb, [15, 23, 42]);
  assert.equal(colors[0].percentage, 35);
  assert.equal(colors[1].hex, '#F59E0B');
  assert.equal(colors[1].percentage, 20);

  const sumPercentage = colors.reduce((acc, c) => acc + c.percentage, 0);
  assert.ok(sumPercentage >= 98 && sumPercentage <= 102, `Expected ~100%, got ${sumPercentage}`);
});

test('extractDominantColorsFromRgbaBuffers merges multiple images into a unified dominant palette', () => {
  const img1 = buildSyntheticRgba([
    { rgb: [10, 20, 30], pixels: 300 },
    { rgb: [250, 200, 10], pixels: 100 },
    { rgb: [230, 50, 50], pixels: 100 },
  ]);
  const img2 = buildSyntheticRgba([
    { rgb: [10, 20, 30], pixels: 200 },
    { rgb: [30, 180, 140], pixels: 150 },
    { rgb: [90, 60, 220], pixels: 100 },
    { rgb: [245, 245, 245], pixels: 50 },
  ]);

  const colors = extractDominantColorsFromRgbaBuffers([img1, img2]);
  assert.equal(colors.length, 6);
  assert.equal(colors[0].hex, '#0A141E');
  assert.equal(colors[0].percentage, 50);
});

test('extractDominantColorsFromRgbaBuffers returns empty array for fully transparent buffers', () => {
  const transparent = buildSyntheticRgba([{ rgb: [255, 0, 0], pixels: 50, alpha: 0 }]);
  assert.deepEqual(extractDominantColorsFromRgbaBuffers([transparent]), []);
});
