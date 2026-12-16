import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProtectedSlideEditDiffs,
  detectInternalContradictions,
  detectUnsourcedHighRiskClaims,
  evaluateUniversalInvariants,
} from './editorialInvariants.ts';
import {
  BIBLICAL_READING_7_SLIDE_FIXTURE,
  EDITORIAL_REGRESSION_FIXTURES,
} from './editorialFixtures.ts';

test('Phase 1 fixture: 7-slide biblical reading sample detects 10min vs 15min contradiction and unsourced 300% stat without claiming it is false, preserving visual merits', () => {
  const f = BIBLICAL_READING_7_SLIDE_FIXTURE;
  const assessment = evaluateUniversalInvariants({
    briefing: f.briefing,
    slides: f.slides,
    caption: f.caption,
    hashtags: f.hashtags,
    requireCommercialCta: f.requireCommercialCta,
  });

  // Contradiction detected: 10 minutos (capa/legenda) vs 15 minutos (Slide 04)
  assert.ok(assessment.contradictions.length >= 1);
  const durationConflict = assessment.contradictions.find((c) => c.kind === 'duration_mismatch');
  assert.ok(durationConflict, 'Expected duration_mismatch contradiction');
  assert.equal(durationConflict.severity, 'bloqueador');
  assert.ok(durationConflict.affectedSlideNumbers.includes(4));
  assert.equal(assessment.overallStatus, 'bloqueado_por_inconsistencia');

  // Unsourced stat detected: "300% mais retenção" flagged as pending, never declared false
  assert.ok(assessment.unsourcedClaims.length >= 1);
  const retentionAlert = assessment.unsourcedClaims.find((c) => c.excerpt.includes('300%'));
  assert.ok(retentionAlert, 'Expected unsourced claim alert for 300%');
  assert.equal(retentionAlert.slideNumber, 3);
  assert.equal(retentionAlert.status, 'pendente');
  assert.match(retentionAlert.note, /não é afirmada como falsa/i);

  // Visual merits preserved
  const visualInv = assessment.invariants.find((i) => i.id === 'visual_format_integrity');
  assert.equal(visualInv?.status, 'ok');
  assert.ok(assessment.preservedMerits.length >= 2);

  // Optional commercial CTA is marked non-applicable for devotional/reflective genre
  const ctaOpt = assessment.optionalCriteria.find((c) => c.id === 'cta_conversion');
  assert.equal(ctaOpt?.applicable, false);

  // Top priority fixes are capped at 3 and carry deterministic origin & disclaimer
  assert.ok(assessment.topPriorityFixes.length >= 2 && assessment.topPriorityFixes.length <= 3);
  assert.match(assessment.scoreDisclaimer, /estimativas/i);
});

test('Phase 1 multi-genre fixtures cover 7 distinct genres with expected contradiction and claim expectations', () => {
  assert.equal(EDITORIAL_REGRESSION_FIXTURES.length, 7);
  const genres = new Set(EDITORIAL_REGRESSION_FIXTURES.map((f) => f.genre));
  assert.equal(genres.size, 7);

  for (const fixture of EDITORIAL_REGRESSION_FIXTURES) {
    const contradictions = detectInternalContradictions(fixture.briefing, fixture.slides, fixture.caption);
    const claims = detectUnsourcedHighRiskClaims(fixture.slides, fixture.caption);

    assert.ok(
      contradictions.length >= fixture.expectedContradictionsMin,
      `Fixture ${fixture.id}: expected >= ${fixture.expectedContradictionsMin} contradictions, got ${contradictions.length}`
    );
    assert.ok(
      claims.length >= fixture.expectedUnsourcedClaimsMin,
      `Fixture ${fixture.id}: expected >= ${fixture.expectedUnsourcedClaimsMin} unsourced claims, got ${claims.length}`
    );

    // Clean case study WITH declared internal source ("Segundo relatório interno da equipe (2026)") must not false-positive
    if (fixture.id === 'fixture-estudo-de-caso') {
      assert.equal(claims.length, 0, 'Sourced internal case study should not trigger unsourced claim alert');
    }
    // Campaign with "garantido" / "5x mais lucro" must trigger unsourced claim alerts
    if (fixture.id === 'fixture-campanha') {
      assert.ok(claims.length >= 2, 'Campaign with guarantee and 5x multiplier without source should be flagged');
    }
  }
});

test('buildProtectedSlideEditDiffs flags modifications to previously approved slides with explicit confirmation', () => {
  const before = BIBLICAL_READING_7_SLIDE_FIXTURE.slides;
  const after = before.map((s) =>
    s.slideNumber === 1
      ? { ...s, headline: 'Novo título ajustado na capa' }
      : s.slideNumber === 4
      ? { ...s, headline: 'Reserve 10 minutos sem interrupções de celular' }
      : s
  );

  const diffs = buildProtectedSlideEditDiffs(before, after, new Set(['bib-1']), 'Correção de coerência de tempo');
  assert.equal(diffs.length, 2);

  const coverDiff = diffs.find((d) => d.slideId === 'bib-1');
  assert.equal(coverDiff?.wasPreviouslyApproved, true);
  assert.equal(coverDiff?.requiresExplicitConfirmation, true);

  const slide4Diff = diffs.find((d) => d.slideId === 'bib-4');
  assert.equal(slide4Diff?.wasPreviouslyApproved, false);
  assert.equal(slide4Diff?.requiresExplicitConfirmation, false);
});
