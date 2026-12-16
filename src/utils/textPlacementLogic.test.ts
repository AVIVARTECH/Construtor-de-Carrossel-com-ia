import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEXT_PLACEMENT_ZONES,
  TEXT_BOX_WIDTH_PRESETS,
  TEXT_BACKDROP_MODES,
  QUICK_TEXT_PLACEMENT_CYCLE,
  getTextPlacementZoneSpec,
  getNextQuickTextPlacement,
  computeTextPlacementHorizontalGeometry,
  computeClampedPlacementY,
  type TextPlacementZoneId,
} from './textPlacementLogic';

test('TEXT_PLACEMENT_ZONES defines all 9 spatial zones including all corners, top-center, center, and bottom', () => {
  assert.equal(TEXT_PLACEMENT_ZONES.length, 9);
  const expectedIds: TextPlacementZoneId[] = [
    'top-left',
    'top-center',
    'top-right',
    'middle-left',
    'middle-center',
    'middle-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ];
  for (const id of expectedIds) {
    const spec = getTextPlacementZoneSpec(id);
    assert.equal(spec.id, id);
    assert.ok(spec.label.length > 4);
    assert.ok(spec.photoTip.length > 10);
  }
  assert.equal(TEXT_BOX_WIDTH_PRESETS.length, 4);
  assert.equal(TEXT_BACKDROP_MODES.length, 3);
});

test('computeTextPlacementHorizontalGeometry adapts column width and anchors cleanly to left, center, and right zones', () => {
  const safeLeft = 92;
  const safeWidth = 896;

  const topRight = computeTextPlacementHorizontalGeometry({
    placement: { zone: 'top-right' },
    safeLeft,
    safeWidth,
    isLandscape: false,
  });
  assert.equal(topRight.textAlign, 'right');
  assert.equal(topRight.verticalAnchor, 'top');
  assert.ok(topRight.boxWidth < safeWidth, 'Auto corner width leaves breathing room for the photo');
  assert.equal(topRight.boxLeft + topRight.boxWidth, safeLeft + safeWidth);
  assert.equal(topRight.anchorX, safeLeft + safeWidth);
  assert.ok(topRight.scrimFocalXRatio > 0.7 && topRight.scrimFocalYRatio < 0.3);

  // Supports independent text alignment override (e.g. bottom-right box with left-aligned text)
  const bottomRightLeftAlign = computeTextPlacementHorizontalGeometry({
    placement: { zone: 'bottom-right', textAlign: 'left', boxWidth: 'compact' },
    safeLeft,
    safeWidth,
    isLandscape: false,
  });
  assert.equal(bottomRightLeftAlign.textAlign, 'left');
  assert.equal(bottomRightLeftAlign.verticalAnchor, 'bottom');
  assert.equal(bottomRightLeftAlign.anchorX, bottomRightLeftAlign.boxLeft);
  assert.ok(bottomRightLeftAlign.boxLeft > safeLeft + 200);

  const centered = computeTextPlacementHorizontalGeometry({
    placement: { zone: 'middle-center', boxWidth: 'full' },
    safeLeft,
    safeWidth,
    isLandscape: false,
  });
  assert.equal(centered.textAlign, 'center');
  assert.equal(centered.boxWidth, safeWidth);
  assert.equal(centered.anchorX, Math.round(safeLeft + safeWidth / 2));
});

test('computeClampedPlacementY never overflows header or footer safe bounds even with extreme offsets', () => {
  const availableTop = 180;
  const availableBottom = 1150;
  const totalBlockHeight = 320;

  const topY = computeClampedPlacementY({
    verticalAnchor: 'top',
    availableTop,
    availableBottom,
    totalBlockHeight,
    offsetYPercent: -15,
    scale: 1,
  });
  assert.ok(topY >= availableTop, 'Top placement must never invade header');

  const bottomY = computeClampedPlacementY({
    verticalAnchor: 'bottom',
    availableTop,
    availableBottom,
    totalBlockHeight,
    offsetYPercent: 15,
    scale: 1,
  });
  assert.ok(bottomY + totalBlockHeight <= availableBottom, 'Bottom placement must never invade footer');

  const centerY = computeClampedPlacementY({
    verticalAnchor: 'center',
    availableTop,
    availableBottom,
    totalBlockHeight,
    offsetYPercent: 0,
    scale: 1,
  });
  assert.ok(centerY > topY && centerY < bottomY);
});

test('getNextQuickTextPlacement cycles cleanly through key zones, preserves backdrop/width, and resets to default', () => {
  let current = getNextQuickTextPlacement(undefined);
  assert.equal(current?.zone, QUICK_TEXT_PLACEMENT_CYCLE[0]);

  // Preserve custom backdropMode and boxWidth while resetting manual offsets
  current = getNextQuickTextPlacement({
    zone: QUICK_TEXT_PLACEMENT_CYCLE[0],
    backdropMode: 'glass',
    boxWidth: 'compact',
    offsetXPercent: 10,
    offsetYPercent: -8,
  });
  assert.equal(current?.zone, QUICK_TEXT_PLACEMENT_CYCLE[1]);
  assert.equal(current?.backdropMode, 'glass');
  assert.equal(current?.boxWidth, 'compact');
  assert.equal(current?.offsetXPercent, 0);
  assert.equal(current?.offsetYPercent, 0);

  // Cycling past the last quick preset returns undefined (default studio layout)
  const lastZone = QUICK_TEXT_PLACEMENT_CYCLE[QUICK_TEXT_PLACEMENT_CYCLE.length - 1];
  assert.equal(getNextQuickTextPlacement({ zone: lastZone }), undefined);

  // Non-cycle zone jumps cleanly to the start of the quick cycle
  const fromCorner = getNextQuickTextPlacement({ zone: 'middle-right', backdropMode: 'none' });
  assert.equal(fromCorner?.zone, QUICK_TEXT_PLACEMENT_CYCLE[0]);
  assert.equal(fromCorner?.backdropMode, 'none');
});
