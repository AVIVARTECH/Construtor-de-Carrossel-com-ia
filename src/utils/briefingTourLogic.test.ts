import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING } from './carouselLogic';
import {
  BRIEFING_TOUR_STEPS,
  BRIEFING_TOUR_STORAGE_KEY,
  applyGuidedExampleToBriefing,
  computeBriefingTourProgress,
  createDefaultBriefingTourState,
  evaluateBriefingStepReadiness,
  loadBriefingTourState,
  markTourStepCompleted,
  sanitizeBriefingTourState,
  saveBriefingTourState,
} from './briefingTourLogic';

test('BRIEFING_TOUR_STEPS defines 5 ordered steps with valid target selectors', () => {
  assert.equal(BRIEFING_TOUR_STEPS.length, 5);
  BRIEFING_TOUR_STEPS.forEach((step, idx) => {
    assert.equal(step.order, idx + 1);
    assert.ok(step.title.length > 5);
    assert.ok(step.targetSelector.length > 1);
  });
});

test('sanitizeBriefingTourState safely handles corrupt, null, or out-of-range persisted payloads', () => {
  assert.deepEqual(sanitizeBriefingTourState(null), createDefaultBriefingTourState());
  assert.deepEqual(sanitizeBriefingTourState('invalid'), createDefaultBriefingTourState());

  const sanitized = sanitizeBriefingTourState({
    displayMode: 'minimized',
    activeStepIndex: 99,
    completedStepIds: ['theme', 'not-a-real-step', 'theme', 'strategy'],
    completedAt: '2026-12-14T10:00:00.000Z',
  });
  assert.equal(sanitized.displayMode, 'minimized');
  assert.equal(sanitized.activeStepIndex, BRIEFING_TOUR_STEPS.length - 1);
  assert.deepEqual(sanitized.completedStepIds, ['theme', 'strategy']);
  assert.equal(sanitized.completedAt, '2026-12-14T10:00:00.000Z');
});

test('loadBriefingTourState and saveBriefingTourState persist safely and fall back when storage throws', () => {
  const memory = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, val: string) => {
      memory.set(key, val);
    },
  };

  const state = markTourStepCompleted(
    { ...createDefaultBriefingTourState(), displayMode: 'minimized', activeStepIndex: 2 },
    'theme'
  );
  assert.equal(saveBriefingTourState(state, mockStorage), true);
  assert.ok(memory.has(BRIEFING_TOUR_STORAGE_KEY));

  const reloaded = loadBriefingTourState(mockStorage);
  assert.equal(reloaded.displayMode, 'minimized');
  assert.equal(reloaded.activeStepIndex, 2);
  assert.deepEqual(reloaded.completedStepIds, ['theme']);

  const throwingStorage = {
    getItem: () => {
      throw new Error('Quota or private mode blocked');
    },
    setItem: () => {
      throw new Error('Quota or private mode blocked');
    },
  };
  assert.deepEqual(loadBriefingTourState(throwingStorage), createDefaultBriefingTourState());
  assert.equal(saveBriefingTourState(state, throwingStorage), false);
});

test('evaluateBriefingStepReadiness and computeBriefingTourProgress reflect real briefing completeness', () => {
  const emptyBriefing = {
    ...DEFAULT_BRIEFING,
    theme: 'AI',
    objective: '',
    tone: '',
    targetAudience: '',
    cta: '',
  };
  const emptyReadiness = evaluateBriefingStepReadiness(emptyBriefing);
  assert.equal(emptyReadiness.theme.isReady, false);
  assert.equal(emptyReadiness.strategy.isReady, false);
  assert.equal(emptyReadiness.cta_narrative.isReady, false);
  assert.equal(emptyReadiness.preview_launch.isReady, false);

  const fullProgress = computeBriefingTourProgress(createDefaultBriefingTourState(), DEFAULT_BRIEFING);
  assert.equal(fullProgress.readyCount, 5);
  assert.equal(fullProgress.percent, 100);
});

test('applyGuidedExampleToBriefing returns an immutable rollback snapshot and preserves profileHandle', () => {
  const customBriefing = {
    ...DEFAULT_BRIEFING,
    theme: 'Meu tema original',
    profileHandle: '@minhamarca',
    customColors: { bg: '#111111', text: '#ffffff', accent: '#ff9900' },
  };
  const { previousBriefing, nextBriefing } = applyGuidedExampleToBriefing(customBriefing);

  assert.equal(previousBriefing.theme, 'Meu tema original');
  assert.equal(nextBriefing.profileHandle, '@minhamarca');
  assert.notEqual(nextBriefing.theme, previousBriefing.theme);

  // Mutating nextBriefing customColors must not affect rollback snapshot
  nextBriefing.customColors.bg = '#000000';
  assert.equal(previousBriefing.customColors.bg, '#111111');
});
