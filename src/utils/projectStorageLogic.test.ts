import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeterministicCarousel, DEFAULT_BRIEFING } from './carouselLogic';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from './typographyLogic';
import {
  addSlideToCarousel,
  buildStudioBackupPayload,
  createInitialHistoryState,
  createProjectId,
  deleteSlideFromCarousel,
  duplicateSlideInCarousel,
  moveSlideInCarousel,
  parseAndValidateStudioBackup,
  pushHistorySnapshot,
  stepRedoHistory,
  stepUndoHistory,
  type SavedCarouselProject,
} from './projectStorageLogic';

test('Undo/Redo history engine restores previous and future snapshots cleanly', () => {
  const carouselA = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const snapA = {
    briefing: { ...DEFAULT_BRIEFING, theme: 'Tema A' },
    carouselResult: carouselA,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
    designPlan: null,
    isDesignPlanApplied: false,
  };
  const snapB = {
    ...snapA,
    briefing: { ...DEFAULT_BRIEFING, theme: 'Tema B' },
  };
  const snapC = {
    ...snapA,
    briefing: { ...DEFAULT_BRIEFING, theme: 'Tema C' },
  };

  let history = createInitialHistoryState();
  history = pushHistorySnapshot(history, snapA);
  history = pushHistorySnapshot(history, snapB);
  assert.equal(history.past.length, 2);

  const undo1 = stepUndoHistory(history, snapC);
  assert.equal(undo1.restored?.briefing.theme, 'Tema B');
  assert.equal(undo1.nextHistory.past.length, 1);
  assert.equal(undo1.nextHistory.future.length, 1);

  const redo1 = stepRedoHistory(undo1.nextHistory, undo1.restored!);
  assert.equal(redo1.restored?.briefing.theme, 'Tema C');
  assert.equal(redo1.nextHistory.past.length, 2);
});

test('Slide CRUD helpers add, duplicate, move, and delete while maintaining sequential slideNumbers and min 2 slides', () => {
  const base = buildDeterministicCarousel({ ...DEFAULT_BRIEFING, slideCount: 3 }).slides;
  assert.equal(base.length, 3);

  const added = addSlideToCarousel(base, 0);
  assert.equal(added.slides.length, 4);
  assert.equal(added.createdSlide.slideNumber, 2);
  assert.deepEqual(
    added.slides.map((s) => s.slideNumber),
    [1, 2, 3, 4]
  );

  const duped = duplicateSlideInCarousel(added.slides, added.createdSlide.id);
  assert.equal(duped.slides.length, 5);
  assert.equal(duped.duplicatedSlide?.slideNumber, 3);

  const moved = moveSlideInCarousel(duped.slides, duped.slides[2].id, 'up');
  assert.equal(moved[1].id, duped.slides[2].id);
  assert.deepEqual(
    moved.map((s) => s.slideNumber),
    [1, 2, 3, 4, 5]
  );

  let pruned = deleteSlideFromCarousel(moved, moved[4].id);
  pruned = deleteSlideFromCarousel(pruned, pruned[3].id);
  pruned = deleteSlideFromCarousel(pruned, pruned[2].id);
  assert.equal(pruned.length, 2);

  // Refuses deleting below minimum 2 slides
  const minSafe = deleteSlideFromCarousel(pruned, pruned[0].id);
  assert.equal(minSafe.length, 2);
});

test('Studio JSON backup exports and safely recovers valid projects while rejecting corrupt JSON', () => {
  const project: SavedCarouselProject = {
    id: createProjectId('proj'),
    name: 'Carrossel Teste Backup',
    updatedAt: new Date().toISOString(),
    briefing: DEFAULT_BRIEFING,
    carouselResult: buildDeterministicCarousel(DEFAULT_BRIEFING),
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
    designPlan: null,
    isDesignPlanApplied: false,
  };

  const payload = buildStudioBackupPayload({
    activeProject: project,
    projects: [project],
    brandKits: [
      {
        id: 'brand-1',
        name: 'Identidade Principal',
        createdAt: new Date().toISOString(),
        profileHandle: '@maestrosdaia',
        visualStyle: DEFAULT_BRIEFING.visualStyle,
        paletteId: DEFAULT_BRIEFING.paletteId,
        customColors: DEFAULT_BRIEFING.customColors,
        typography: DEFAULT_TYPOGRAPHY_SETTINGS,
      },
    ],
  });

  const parsed = parseAndValidateStudioBackup(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.backup.activeProject.name, 'Carrossel Teste Backup');
    assert.equal(parsed.backup.brandKits.length, 1);
    assert.equal(parsed.backup.activeProject.carouselResult.slides.length, project.carouselResult.slides.length);
  }

  const corrupt = parseAndValidateStudioBackup('{not valid json');
  assert.equal(corrupt.ok, false);
});
