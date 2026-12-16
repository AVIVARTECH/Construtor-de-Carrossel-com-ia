import test from 'node:test';
import assert from 'node:assert/strict';
import { compareQualityLabRuns, runQualityLabBenchmark } from './qualityLabEngine.ts';
import { EDITORIAL_REGRESSION_FIXTURES } from './editorialFixtures.ts';

test('Wave 6 Quality Lab evaluates independent gates across all 7 genre fixtures and separates human judgement', () => {
  const run = runQualityLabBenchmark({ versionLabel: 'v1-baseline' });

  assert.equal(run.sampleCount, EDITORIAL_REGRESSION_FIXTURES.length);
  assert.equal(run.summary.editorialGatePassCount, EDITORIAL_REGRESSION_FIXTURES.length);
  assert.equal(run.summary.visualGatePassCount, EDITORIAL_REGRESSION_FIXTURES.length);
  assert.ok(run.summary.factualFlaggedReviewCount >= 2, 'Biblical and campaign fixtures should flag pending claims');
  assert.ok(run.results.every((r) => r.humanJudgementStatus === 'pendente_revisao_humana'));
  assert.ok(run.limitations.length >= 2);
});

test('Wave 6 compareQualityLabRuns detects sample mismatch and computes exact gate deltas without fake global score', () => {
  const base = runQualityLabBenchmark({ versionLabel: 'baseline' });
  const cand = runQualityLabBenchmark({ versionLabel: 'candidate' });
  const cmp = compareQualityLabRuns(base, cand);

  assert.equal(cmp.comparableSampleSize, true);
  assert.equal(cmp.editorialPassDelta, 0);
  assert.equal(cmp.visualPassDelta, 0);
  assert.equal(cmp.estimatedCostUnitsDelta, 0);
  assert.match(cmp.verdictNote, /Sem regressão/i);

  const partial = runQualityLabBenchmark({
    versionLabel: 'partial',
    fixtures: EDITORIAL_REGRESSION_FIXTURES.slice(0, 2),
  });
  const invalidCmp = compareQualityLabRuns(base, partial);
  assert.equal(invalidCmp.comparableSampleSize, false);
  assert.match(invalidCmp.verdictNote, /inválida/i);
});
