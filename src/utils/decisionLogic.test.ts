import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAROUSEL_NOUL_SPECS,
  CAROUSEL_CHOICE_SPECS,
  CAROUSEL_RUBRIC_SPECS,
  SLIDE_IMPACT_CRITERIA,
  SLIDE_ROLE_CRITERIA,
  clampNoulThreshold,
  evaluateNoulGate,
  normalizeRubricScore,
  extractTopProbabilityKey,
  sortSlideDecisions,
  parseDataUrlImageForDecision,
  buildCarouselDecisionInput,
  hasAuditPendingItems,
  buildAuditOptimizationDirectives,
  type CarouselDecisionReport,
  type SlideDecisionScore,
} from './decisionLogic.ts';
import { DEFAULT_BRIEFING, buildDeterministicCarousel } from './carouselLogic.ts';

test('normalizeRubricScore maps 0..maxScore accurately to 0..100', () => {
  assert.equal(normalizeRubricScore(0, 5), 0);
  assert.equal(normalizeRubricScore(2, 5), 50);
  assert.equal(normalizeRubricScore(4, 5), 100);
  assert.equal(normalizeRubricScore(2.7, 4), 90);
  assert.equal(normalizeRubricScore(99, 5), 100);
  assert.equal(normalizeRubricScore(-5, 5), 0);
});

test('evaluateNoulGate enforces calibrated threshold bounds inside (0.01, 0.99)', () => {
  assert.equal(clampNoulThreshold(0.001), 0.05);
  assert.equal(clampNoulThreshold(0.999), 0.95);
  assert.equal(evaluateNoulGate(0.72, 0.6).passed, true);
  assert.equal(evaluateNoulGate(0.58, 0.6).passed, false);
});

test('extractTopProbabilityKey returns highest probability option without mutating', () => {
  const top = extractTopProbabilityKey(
    { a: 0.12, b: 0.67, c: 0.21 },
    'other'
  );
  assert.equal(top.key, 'b');
  assert.equal(top.probability, 0.67);
});

test('sortSlideDecisions sorts by original order, weakest first, and strongest first', () => {
  const slides: SlideDecisionScore[] = [
    {
      slideId: 'slide-1',
      slideNumber: 1,
      headline: 'Capa',
      impactScore: 2.6,
      maxImpactScore: 3,
      impactPercent: 87,
      impactLabel: 'Destaque',
      impactConfidence: 0.8,
      roleKey: 'capa_gancho',
      roleLabel: 'Capa / Gancho',
      roleConfidence: 0.9,
    },
    {
      slideId: 'slide-2',
      slideNumber: 2,
      headline: 'Meio fraco',
      impactScore: 1.1,
      maxImpactScore: 3,
      impactPercent: 37,
      impactLabel: 'Regular',
      impactConfidence: 0.7,
      roleKey: 'insight_valor',
      roleLabel: 'Insight / Valor',
      roleConfidence: 0.75,
    },
    {
      slideId: 'slide-3',
      slideNumber: 3,
      headline: 'CTA forte',
      impactScore: 2.9,
      maxImpactScore: 3,
      impactPercent: 97,
      impactLabel: 'Destaque',
      impactConfidence: 0.85,
      roleKey: 'chamada_acao',
      roleLabel: 'Chamada p/ Ação',
      roleConfidence: 0.92,
    },
  ];

  assert.deepEqual(
    sortSlideDecisions(slides, 'score_asc').map((s) => s.slideNumber),
    [2, 1, 3]
  );
  assert.deepEqual(
    sortSlideDecisions(slides, 'score_desc').map((s) => s.slideNumber),
    [3, 1, 2]
  );
  assert.deepEqual(
    sortSlideDecisions(slides, 'original').map((s) => s.slideNumber),
    [1, 2, 3]
  );
});

test('all choice specs include an explicit other catch-all and never none_of_the_above', () => {
  for (const spec of CAROUSEL_CHOICE_SPECS) {
    assert.ok('other' in spec.criteria, `${spec.id} must have an "other" option`);
    assert.ok(!('none_of_the_above' in spec.criteria), `${spec.id} must not use none_of_the_above`);
  }
  assert.ok('other' in SLIDE_ROLE_CRITERIA);
  assert.ok(CAROUSEL_NOUL_SPECS.length >= 4);
  assert.ok(CAROUSEL_RUBRIC_SPECS.length >= 4);
  assert.equal(Object.keys(SLIDE_IMPACT_CRITERIA).length, 4);
});

test('parseDataUrlImageForDecision validates supported mime types and rejects invalid inputs', () => {
  const validPng = parseDataUrlImageForDecision('data:image/png;base64,iVBORw0KGgo=');
  assert.ok(validPng);
  assert.equal(validPng?.mimeType, 'image/png');
  assert.equal(parseDataUrlImageForDecision('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(parseDataUrlImageForDecision('not-a-data-url'), null);
});

test('buildCarouselDecisionInput includes briefing fields, slides, and caption', () => {
  const demo = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const text = buildCarouselDecisionInput(
    DEFAULT_BRIEFING,
    demo.slides,
    demo.caption,
    demo.hashtags
  );
  assert.ok(text.includes('=== BRIEFING DO CARROSSEL ==='));
  assert.ok(text.includes('[Slide 1]'));
  assert.ok(text.includes('=== LEGENDA E HASHTAGS ==='));
});

test('hasAuditPendingItems and buildAuditOptimizationDirectives detect failing checks, low rubrics, and weak slides', () => {
  const weakReport: CarouselDecisionReport = {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 49,
    usedVisualImage: false,
    voiceSummary: 'Resumo teste',
    checks: [
      {
        id: 'hook_stops_scroll',
        label: 'Gancho Forte na Capa',
        description: 'Capa',
        answer: 'no',
        yesProbability: 0.42,
        noProbability: 0.58,
        confidence: 0.58,
        passed: false,
        threshold: 0.6,
      },
      {
        id: 'ready_to_publish',
        label: 'Pronto para Publicação',
        description: 'Pronto',
        answer: 'no',
        yesProbability: 0.21,
        noProbability: 0.79,
        confidence: 0.79,
        passed: false,
        threshold: 0.65,
      },
    ],
    categories: [
      {
        id: 'recommended_next_action',
        label: 'Próxima Ação Recomendada',
        description: 'Ação',
        selectedKey: 'fortalecer_gancho_capa',
        selectedLabel: 'Fortalecer Gancho da Capa',
        confidence: 0.74,
        probabilities: [],
      },
    ],
    rubrics: [
      {
        id: 'hook_strength',
        label: 'Força do Gancho (Capa)',
        description: 'Curiosidade imediata',
        score: 1.68,
        maxScore: 4,
        normalizedPercent: 42,
        topKey: 'fraco',
        topLabel: 'Fraco',
        confidence: 0.6,
        levels: [],
      },
    ],
    slideScores: [
      {
        slideId: 'slide-6',
        slideNumber: 6,
        headline: 'Slide fraco',
        impactScore: 0.87,
        maxImpactScore: 3,
        impactPercent: 29,
        impactLabel: 'Revisar',
        impactConfidence: 0.7,
        roleKey: 'chamada_acao',
        roleLabel: 'Chamada p/ Ação',
        roleConfidence: 0.8,
      },
    ],
  };

  assert.equal(hasAuditPendingItems(weakReport), true);
  const directives = buildAuditOptimizationDirectives(weakReport);
  assert.ok(directives.some((d) => d.includes('Gancho da Capa reprovado')));
  assert.ok(directives.some((d) => d.includes('Prontidão Editorial reprovada')));
  assert.ok(directives.some((d) => d.includes('REESCREVER SLIDE 06')));

  const strongReport: CarouselDecisionReport = {
    ...weakReport,
    overallScorePercent: 90,
    checks: weakReport.checks.map((c) => ({ ...c, passed: true, yesProbability: 0.92 })),
    categories: [
      {
        ...weakReport.categories[0],
        selectedKey: 'pronto_para_exportar',
        selectedLabel: 'Exportar e Publicar',
      },
    ],
    rubrics: weakReport.rubrics.map((r) => ({ ...r, score: 3.6, normalizedPercent: 90 })),
    slideScores: weakReport.slideScores.map((s) => ({ ...s, impactScore: 2.7, impactPercent: 90 })),
  };
  assert.equal(hasAuditPendingItems(strongReport), false);
});
