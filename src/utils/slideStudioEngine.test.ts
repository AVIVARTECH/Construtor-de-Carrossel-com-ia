import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING, buildDeterministicCarousel } from './carouselLogic.ts';
import {
  SLIDE_ARCHETYPES,
  STUDIO_POLISH_MODES,
  buildSlideFromArchetype,
  countMatchesInSlides,
  evaluateDeckHealth,
  evaluateSlideHealth,
  exportStudioStoryboardMarkdown,
  findAndReplaceInSlides,
  reorderSlidesByIndex,
  standardizeDeckKickers,
} from './slideStudioEngine.ts';

test('SLIDE_ARCHETYPES and STUDIO_POLISH_MODES expose complete editorial options and build valid Firestore-safe slides', () => {
  assert.equal(SLIDE_ARCHETYPES.length, 6);
  assert.equal(STUDIO_POLISH_MODES.length, 5);

  for (const arch of SLIDE_ARCHETYPES) {
    const slide = buildSlideFromArchetype({
      archetypeId: arch.id,
      briefing: DEFAULT_BRIEFING,
      nextSlideNumber: 3,
    });
    assert.equal(slide.slideNumber, 3);
    assert.ok(slide.kicker.length > 0 && slide.kicker.length <= 140);
    assert.ok(slide.headline.length > 0 && slide.headline.length <= 300);
    assert.ok(slide.body.length > 0 && slide.body.length <= 800);
    assert.ok(slide.visualPrompt.length > 0 && slide.visualPrompt.length <= 500);
    assert.ok(slide.designTip.length > 0 && slide.designTip.length <= 350);
  }
});

test('evaluateSlideHealth and evaluateDeckHealth compute reading times, density alerts, duplicate headline detection, and scores', () => {
  const carousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const report = evaluateDeckHealth(carousel.slides, 8.2);
  assert.ok(report.overallScore >= 60 && report.overallScore <= 100);
  assert.ok(report.totalReadingSeconds >= 10);
  assert.equal(report.slideDiagnostics.length, carousel.slides.length);

  // Flag empty headline & low WCAG contrast
  const weakSlide = { ...carousel.slides[1], headline: '', body: 'Texto '.repeat(40) };
  const weakDiag = evaluateSlideHealth(weakSlide, 1, carousel.slides.length, 2.5);
  assert.equal(weakDiag.status, 'critico');
  assert.ok(weakDiag.issues.some((i) => i.includes('Título vazio')));
  assert.ok(weakDiag.issues.some((i) => i.includes('Contraste WCAG')));

  // Flag duplicate headlines across deck
  const dupSlides = carousel.slides.map((s, idx) =>
    idx === 2 ? { ...s, headline: carousel.slides[1].headline } : s
  );
  const dupReport = evaluateDeckHealth(dupSlides, 8);
  assert.ok(dupReport.deckAlerts.some((a) => a.includes('duplicados')));
});

test('findAndReplaceInSlides, standardizeDeckKickers, reorderSlidesByIndex, and exportStudioStoryboardMarkdown work cleanly', () => {
  const carousel = buildDeterministicCarousel({
    ...DEFAULT_BRIEFING,
    theme: '5 Passos para Escalar Vendas em 2025',
  });

  const slidesWith2025 = carousel.slides.map((s, idx) =>
    idx <= 1 ? { ...s, headline: `${s.headline} em 2025` } : s
  );
  assert.ok(countMatchesInSlides(slidesWith2025, '2025') >= 2);

  const replaced = findAndReplaceInSlides(slidesWith2025, '2025', '2026');
  assert.ok(replaced.matchCount >= 2);
  assert.ok(replaced.affectedSlideNumbers.includes(1));
  assert.equal(countMatchesInSlides(replaced.slides, '2025'), 0);

  const standardized = standardizeDeckKickers(replaced.slides, 'SISTEMA');
  assert.match(standardized[1].kicker, /^SISTEMA 01/);
  assert.match(standardized[2].kicker, /^SISTEMA 02/);

  const reordered = reorderSlidesByIndex(standardized, 1, 3);
  assert.equal(reordered[3].id, standardized[1].id);
  assert.deepEqual(
    reordered.map((s) => s.slideNumber),
    reordered.map((_, i) => i + 1)
  );

  const md = exportStudioStoryboardMarkdown(DEFAULT_BRIEFING, {
    ...carousel,
    slides: reordered,
  });
  assert.match(md, /# Storyboard Editorial/);
  assert.match(md, /## Sequência de Slides/);
  assert.match(md, /## Legenda & Hashtags/);
});
