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
  detectDeadlySins,
  getSlidesBelowScoreThreshold,
  assessSlideMarketing40Urgency,
  computeWordDiffSegments,
  buildAuditBeforeAfterComparison,
  buildRoleAwareSlideImpactCriteria,
  mergeBestPolishedSlides,
  type CarouselDecisionReport,
  type SlideDecisionScore,
} from './decisionLogic.ts';
import {
  DEFAULT_BRIEFING,
  buildDeterministicCarousel,
  type SlideItem,
} from './carouselLogic.ts';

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

test('Marketing 4.0 engine exposes 6 professional Kotler rubrics and enforces Golden Publish Rule', async () => {
  const {
    detectDeadlySins,
    enforceGoldenPublishRule,
    resolveFiveAStageForSlide,
    buildSlideCriticalDiagnosis,
    buildAuditBeforeAfterComparison,
  } = await import('./decisionLogic.ts');

  assert.equal(CAROUSEL_RUBRIC_SPECS.length, 6);
  assert.deepEqual(
    CAROUSEL_RUBRIC_SPECS.map((r) => r.id),
    [
      'hook_strength',
      'narrative_flow',
      'human_centricity',
      'wow_factor',
      'conversion_clarity_mobile',
      'deadly_sins_detector',
    ]
  );

  // Detect clichés, robotic corporate tone, and ad-like covers
  const flawedSlides = [
    {
      id: 's1',
      slideNumber: 1,
      kicker: 'CAPA',
      headline: 'Como dobrar vendas com nossa solução inovadora',
      body: 'Aproveite nossa oferta e elimine o ruído hoje.',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 's2',
      slideNumber: 2,
      kicker: 'PASSO 01',
      headline: 'Otimize seus processos',
      body: 'Objetivo: resultados reais com clareza.',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 's3',
      slideNumber: 3,
      kicker: 'FIM',
      headline: 'Conclusão',
      body: 'Obrigado por ler até aqui.',
      visualPrompt: '',
      designTip: '',
    },
  ];

  const sins = detectDeadlySins(DEFAULT_BRIEFING, flawedSlides);
  assert.ok(sins.length >= 4, 'Should flag cover, cliché, robotic tone, briefing label, and weak CTA');

  // Golden Rule MUST prohibit "Exportar e Publicar" if overall < 85% OR any slide < 80%
  const blockedBySlideFloor = enforceGoldenPublishRule({
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 88,
    usedVisualImage: false,
    voiceSummary: '',
    checks: [
      {
        id: 'ready_to_publish',
        label: 'Pronto',
        description: 'Pronto',
        answer: 'yes',
        yesProbability: 0.9,
        noProbability: 0.1,
        confidence: 0.9,
        passed: true,
        threshold: 0.7,
      },
    ],
    categories: [
      {
        id: 'recommended_next_action',
        label: 'Próxima Ação',
        description: 'Ação',
        selectedKey: 'pronto_para_exportar',
        selectedLabel: 'Exportar e Publicar',
        confidence: 0.88,
        probabilities: [{ key: 'pronto_para_exportar', label: 'Exportar e Publicar', probability: 0.88 }],
      },
    ],
    rubrics: CAROUSEL_RUBRIC_SPECS.map((spec) => ({
      id: spec.id,
      label: spec.label,
      description: spec.description,
      score: 3.5,
      maxScore: 4,
      normalizedPercent: 88,
      topKey: 'forte',
      topLabel: 'Forte',
      confidence: 0.85,
      levels: [],
    })),
    slideScores: [
      {
        slideId: 's1',
        slideNumber: 1,
        headline: 'Capa ok',
        impactScore: 2.8,
        maxImpactScore: 3,
        impactPercent: 93,
        impactLabel: 'Destaque',
        impactConfidence: 0.9,
        roleKey: 'capa_gancho',
        roleLabel: 'Capa / Gancho',
        roleConfidence: 0.9,
      },
      {
        slideId: 's2',
        slideNumber: 2,
        headline: 'Slide fraco',
        impactScore: 2.1,
        maxImpactScore: 3,
        impactPercent: 72,
        impactLabel: 'Regular',
        impactConfidence: 0.8,
        roleKey: 'insight_valor',
        roleLabel: 'Insight / Valor',
        roleConfidence: 0.8,
      },
    ],
  });

  assert.equal(blockedBySlideFloor.goldenRuleBlockedExport, true);
  assert.notEqual(
    blockedBySlideFloor.categories[0].selectedKey,
    'pronto_para_exportar',
    'Golden Rule must block Exportar e Publicar when any slide is below 80%'
  );
  assert.equal(blockedBySlideFloor.checks[0].passed, false);

  // 5As progression and critical diagnosis
  assert.equal(resolveFiveAStageForSlide(0, 5, 'capa_gancho').key, 'assimilacao');
  assert.equal(resolveFiveAStageForSlide(1, 5, 'insight_valor').key, 'atracao');
  assert.equal(resolveFiveAStageForSlide(2, 5, 'prova_exemplo').key, 'arguicao');
  assert.equal(resolveFiveAStageForSlide(3, 5, 'chamada_acao').key, 'acao');
  assert.equal(resolveFiveAStageForSlide(4, 5, 'chamada_acao').key, 'apologia');

  const diag = buildSlideCriticalDiagnosis({
    slide: flawedSlides[0],
    slideIndex: 0,
    totalSlides: 3,
    impactPercent: 60,
    fiveAStageKey: 'assimilacao',
    slideSins: sins.filter((s) => s.slideNumber === 1),
  });
  assert.ok(diag.includes('Pecado mortal detectado'));

  const diff = buildAuditBeforeAfterComparison({
    mode: 'full_optimization',
    beforeSlides: flawedSlides,
    afterSlides: [
      { ...flawedSlides[0], headline: 'Novo Gancho Forte em 5 Segundos' },
      flawedSlides[1],
      flawedSlides[2],
    ],
    beforeReport: blockedBySlideFloor,
    afterReport: { ...blockedBySlideFloor, overallScorePercent: 94, deadlySins: [] },
    cycles: [
      {
        cycle: 1,
        focusTitle: 'Eliminação de Pecados Mortais',
        scoreBefore: 72,
        scoreAfter: 94,
        improvements: ['Clichês removidos'],
      },
    ],
  });
  assert.equal(diff.slideDiffs.filter((d) => d.changed).length, 1);
  assert.equal(diff.afterOverallPercent, 94);
});

test('3-cycle orchestration comparison tracks all 3 cycles, weakest-slide progression, and deadly sin elimination', () => {
  const beforeSlides: SlideItem[] = [
    {
      id: 's1',
      slideNumber: 1,
      kicker: 'CAPA',
      headline: 'Como dobrar vendas com nossa solução inovadora',
      body: 'Aproveite hoje mesmo.',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 's2',
      slideNumber: 2,
      kicker: 'PASSO 1',
      headline: 'Otimize processos internos',
      body: 'Gere resultados extraordinários com clareza.',
      visualPrompt: '',
      designTip: '',
    },
  ];
  const afterSlides: SlideItem[] = [
    {
      ...beforeSlides[0],
      headline: 'Você Perde 11h/Semana Por Fazer Orçamento Manual',
      body: 'Veja o fluxo em 3 minutos que corta retrabalho sem perder qualidade.',
    },
    {
      ...beforeSlides[1],
      headline: 'Proposta Pronta em 90 Segundos no Celular',
      body: 'Use um roteiro com 4 perguntas fixas para fechar 3x mais rápido.',
    },
  ];

  const baseReport: CarouselDecisionReport = {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 68,
    checks: [],
    categories: [],
    rubrics: [],
    slideScores: [
      {
        slideId: 's1',
        slideNumber: 1,
        headline: beforeSlides[0].headline,
        impactScore: 1.8,
        maxImpactScore: 3,
        impactPercent: 60,
        impactLabel: 'Regular',
        impactConfidence: 0.8,
        roleKey: 'capa_gancho',
        roleLabel: 'Capa / Gancho',
        roleConfidence: 0.9,
      },
      {
        slideId: 's2',
        slideNumber: 2,
        headline: beforeSlides[1].headline,
        impactScore: 2.0,
        maxImpactScore: 3,
        impactPercent: 67,
        impactLabel: 'Regular',
        impactConfidence: 0.8,
        roleKey: 'insight_valor',
        roleLabel: 'Insight / Valor',
        roleConfidence: 0.8,
      },
    ],
    deadlySins: detectDeadlySins(DEFAULT_BRIEFING, beforeSlides),
    voiceSummary: '',
    usedVisualImage: false,
  };

  const afterReport: CarouselDecisionReport = {
    ...baseReport,
    overallScorePercent: 93,
    slideScores: baseReport.slideScores.map((sc, i) => ({
      ...sc,
      headline: afterSlides[i].headline,
      impactScore: 2.8,
      impactPercent: 93,
      impactLabel: 'Destaque',
    })),
    deadlySins: [],
  };

  const comparison = buildAuditBeforeAfterComparison({
    mode: 'full_optimization',
    beforeSlides,
    afterSlides,
    beforeReport: baseReport,
    afterReport,
    cycles: [
      {
        cycle: 1,
        focusTitle: 'Eliminação de Pecados Mortais e Correção de Slides < 85%',
        scoreBefore: 68,
        scoreAfter: 82,
        improvements: ['Clichês e tom corporativo removidos'],
      },
      {
        cycle: 2,
        focusTitle: 'Injeção de Fator UAU!, Dados/Mecanismos, Gancho 5s e CTA',
        scoreBefore: 82,
        scoreAfter: 90,
        improvements: ['Gancho 5s e mecanismo numérico aplicados'],
      },
      {
        cycle: 3,
        focusTitle: 'Lapidação de Microcopy e Densidade Mobile',
        scoreBefore: 90,
        scoreAfter: 93,
        improvements: ['Microcopy reduzida para leitura em 3s'],
      },
    ],
  });

  assert.equal(comparison.mode, 'full_optimization');
  assert.equal(comparison.cycles.length, 3);
  assert.equal(comparison.beforeOverallPercent, 68);
  assert.equal(comparison.afterOverallPercent, 93);
  assert.equal(comparison.beforeWeakestSlidePercent, 60);
  assert.equal(comparison.afterWeakestSlidePercent, 93);
  assert.ok(comparison.beforeDeadlySinsCount > 0);
  assert.equal(comparison.afterDeadlySinsCount, 0);
  assert.equal(comparison.slideDiffs.filter((d) => d.changed).length, 2);
});

test('getSlidesBelowScoreThreshold returns only slides scoring < 80% ordered weakest-first and supports batch_weak_slides comparison', () => {
  const report: CarouselDecisionReport = {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 77,
    checks: [],
    categories: [],
    rubrics: [],
    slideScores: [
      {
        slideId: 's1',
        slideNumber: 1,
        headline: 'Slide 1',
        impactScore: 2.6,
        maxImpactScore: 3,
        impactPercent: 87,
        impactLabel: 'Forte',
        impactConfidence: 0.9,
        roleKey: 'capa_gancho',
        roleLabel: 'Capa / Gancho',
        roleConfidence: 0.9,
      },
      {
        slideId: 's2',
        slideNumber: 2,
        headline: 'Slide 2 fraco',
        impactScore: 2.1,
        maxImpactScore: 3,
        impactPercent: 72,
        impactLabel: 'Regular',
        impactConfidence: 0.85,
        roleKey: 'insight_valor',
        roleLabel: 'Insight / Valor',
        roleConfidence: 0.85,
      },
      {
        slideId: 's3',
        slideNumber: 3,
        headline: 'Slide 3 no limite',
        impactScore: 2.4,
        maxImpactScore: 3,
        impactPercent: 80,
        impactLabel: 'Forte',
        impactConfidence: 0.85,
        roleKey: 'prova_exemplo',
        roleLabel: 'Prova / Exemplo',
        roleConfidence: 0.85,
      },
      {
        slideId: 's4',
        slideNumber: 4,
        headline: 'Slide 4 critico',
        impactScore: 1.7,
        maxImpactScore: 3,
        impactPercent: 58,
        impactLabel: 'Fraco',
        impactConfidence: 0.9,
        roleKey: 'chamada_acao',
        roleLabel: 'CTA / Fechamento',
        roleConfidence: 0.9,
      },
    ],
    voiceSummary: '',
    usedVisualImage: false,
  };

  const weakSlides = getSlidesBelowScoreThreshold(report);
  assert.deepEqual(
    weakSlides.map((s) => s.slideId),
    ['s4', 's2'],
    'Should include only slides strictly < 80%, sorted lowest-score first'
  );
  assert.deepEqual(getSlidesBelowScoreThreshold(null), []);

  const beforeSlides: SlideItem[] = report.slideScores.map((sc) => ({
    id: sc.slideId,
    slideNumber: sc.slideNumber,
    kicker: `K${sc.slideNumber}`,
    headline: sc.headline,
    body: `Corpo ${sc.slideNumber}`,
    visualPrompt: '',
    designTip: '',
  }));
  const afterSlides: SlideItem[] = beforeSlides.map((s) =>
    s.id === 's2' || s.id === 's4'
      ? { ...s, headline: `${s.headline} (Polido)` }
      : s
  );

  const batchDiff = buildAuditBeforeAfterComparison({
    mode: 'batch_weak_slides',
    beforeSlides,
    afterSlides,
    beforeReport: report,
    afterReport: { ...report, overallScorePercent: 91 },
    cycles: [
      {
        cycle: 1,
        focusTitle: 'Polimento Cirúrgico em Lote (2 slides < 80%)',
        scoreBefore: 77,
        scoreAfter: 91,
        improvements: ['Slides 02 e 04 elevados acima de 80%'],
      },
    ],
  });

  assert.equal(batchDiff.mode, 'batch_weak_slides');
  assert.equal(batchDiff.slideDiffs.filter((d) => d.changed).length, 2);
  assert.ok(batchDiff.summaryHeadline.includes('em lote'));
});

test('assessSlideMarketing40Urgency flags ONLY slides needing urgent attention based on Marketing 4.0 rubrics and keeps healthy slides stable', () => {
  const report: CarouselDecisionReport = {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 78,
    checks: [
      {
        id: 'hook_stops_scroll',
        label: 'Gancho & Regra dos 5s na Capa',
        description: '',
        answer: 'yes',
        yesProbability: 0.88,
        noProbability: 0.12,
        confidence: 0.88,
        passed: true,
        threshold: 0.65,
      },
      {
        id: 'has_clear_cta',
        label: 'CTA Sem Fricção',
        description: '',
        answer: 'no',
        yesProbability: 0.42,
        noProbability: 0.58,
        confidence: 0.82,
        passed: false,
        threshold: 0.65,
      },
    ],
    categories: [],
    rubrics: [
      {
        id: 'hook_5_seconds',
        label: '1. Gancho & Regra dos 5 Segundos (Assimilação)',
        description: '',
        score: 3.5,
        maxScore: 4,
        normalizedPercent: 88,
        topKey: 'forte',
        topLabel: 'Forte',
        confidence: 0.9,
        levels: [],
      },
      {
        id: 'wow_factor_shareability',
        label: '4. Fator UAU! & Compartilhabilidade',
        description: '',
        score: 3.2,
        maxScore: 4,
        normalizedPercent: 80,
        topKey: 'alto',
        topLabel: 'Alto',
        confidence: 0.85,
        levels: [],
      },
      {
        id: 'conversion_mobile_clarity',
        label: '5. Conversão & Clareza Mobile',
        description: '',
        score: 2.6,
        maxScore: 4,
        normalizedPercent: 65,
        topKey: 'regular',
        topLabel: 'Regular',
        confidence: 0.85,
        levels: [],
      },
    ],
    slideScores: [
      {
        slideId: 's1',
        slideNumber: 1,
        headline: 'Você Perde 14h Semanais Sem Este Sistema',
        impactScore: 2.7,
        maxImpactScore: 3,
        impactPercent: 90,
        impactLabel: 'Destaque',
        impactConfidence: 0.9,
        roleKey: 'capa_gancho',
        roleLabel: 'Capa / Gancho',
        roleConfidence: 0.9,
        fiveAStageKey: 'assimilacao',
      },
      {
        slideId: 's2',
        slideNumber: 2,
        headline: 'Método em 3 Passos Diretos',
        impactScore: 2.52,
        maxImpactScore: 3,
        impactPercent: 84,
        impactLabel: 'Forte',
        impactConfidence: 0.88,
        roleKey: 'insight_valor',
        roleLabel: 'Insight / Valor',
        roleConfidence: 0.88,
        fiveAStageKey: 'atracao',
      },
      {
        slideId: 's3',
        slideNumber: 3,
        headline: 'Transforme sua vida com inovação disruptiva',
        impactScore: 1.9,
        maxImpactScore: 3,
        impactPercent: 63,
        impactLabel: 'Regular',
        impactConfidence: 0.85,
        roleKey: 'prova_exemplo',
        roleLabel: 'Prova / Exemplo',
        roleConfidence: 0.85,
        fiveAStageKey: 'arguicao',
        deadlySins: ['Clichê / lugar-comum'],
      },
      {
        slideId: 's4',
        slideNumber: 4,
        headline: 'Confira agora',
        impactScore: 2.46,
        maxImpactScore: 3,
        impactPercent: 82,
        impactLabel: 'Forte',
        impactConfidence: 0.82,
        roleKey: 'chamada_acao',
        roleLabel: 'CTA / Fechamento',
        roleConfidence: 0.82,
        fiveAStageKey: 'apologia',
      },
    ],
    deadlySins: [
      {
        id: 'sin-3',
        slideNumber: 3,
        category: 'cliche',
        label: 'Clichê / lugar-comum',
        excerpt: 'inovação disruptiva',
        severity: 'alta',
      },
    ],
    voiceSummary: '',
    usedVisualImage: false,
  };

  const s1Urgency = assessSlideMarketing40Urgency(report.slideScores[0], report);
  const s2Urgency = assessSlideMarketing40Urgency(report.slideScores[1], report);
  const s3Urgency = assessSlideMarketing40Urgency(report.slideScores[2], report);
  const s4Urgency = assessSlideMarketing40Urgency(report.slideScores[3], report);

  assert.equal(s1Urgency.isUrgent, false, 'Strong cover slide with healthy hook rubric must stay calm');
  assert.equal(s1Urgency.severity, 'estavel');
  assert.equal(s2Urgency.isUrgent, false, 'Healthy >=80% middle slide without deadly sins must stay calm');
  assert.equal(s3Urgency.isUrgent, true, 'Slide < 80% with high-severity deadly sin must be urgent');
  assert.equal(s3Urgency.severity, 'critico');
  assert.ok(s3Urgency.triggeredRubricLabels.includes('Detector de Pecados Mortais'));
  assert.equal(s4Urgency.isUrgent, true, 'CTA slide with critical conversion rubric (<75%) must be flagged urgent');
  assert.ok(s4Urgency.triggeredRubricLabels.includes('Conversão & Clareza Mobile'));
});

test('computeWordDiffSegments and buildAuditBeforeAfterComparison produce accurate word diffs and rubric deltas', () => {
  const { beforeTokens, afterTokens } = computeWordDiffSegments(
    'Proposta comercial pronta rapidamente',
    'Proposta comercial fechada em 90 segundos'
  );

  assert.ok(beforeTokens.some((t) => t.text === 'Proposta' && t.kind === 'same'));
  assert.ok(beforeTokens.some((t) => t.text === 'rapidamente' && t.kind === 'removed'));
  assert.ok(afterTokens.some((t) => t.text === '90' && t.kind === 'added'));
  assert.ok(afterTokens.some((t) => t.text === 'segundos' && t.kind === 'added'));

  const beforeSlides: SlideItem[] = [
    {
      id: 's1',
      slideNumber: 1,
      kicker: 'ANTES',
      headline: 'Proposta comercial pronta rapidamente',
      body: 'Economize tempo hoje.',
      visualPrompt: '',
      designTip: '',
    },
  ];
  const afterSlides: SlideItem[] = [
    {
      ...beforeSlides[0],
      kicker: 'MÉTODO 90S',
      headline: 'Proposta comercial fechada em 90 segundos',
      body: 'Copie o prompt e envie 3x mais propostas hoje.',
    },
  ];

  const beforeReport: CarouselDecisionReport = {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 74,
    checks: [],
    categories: [],
    rubrics: [
      {
        id: 'wow_factor_shareability',
        label: '4. Fator UAU! & Compartilhabilidade',
        description: '',
        score: 2.8,
        maxScore: 4,
        normalizedPercent: 70,
        topKey: 'regular',
        topLabel: 'Regular',
        confidence: 0.85,
        levels: [],
      },
    ],
    slideScores: [
      {
        slideId: 's1',
        slideNumber: 1,
        headline: beforeSlides[0].headline,
        impactScore: 2.2,
        maxImpactScore: 3,
        impactPercent: 73,
        impactLabel: 'Regular',
        impactConfidence: 0.85,
        roleKey: 'capa_gancho',
        roleLabel: 'Capa / Gancho',
        roleConfidence: 0.85,
        criticalDiagnosis: 'Falta número concreto na promessa.',
      },
    ],
    voiceSummary: '',
    usedVisualImage: false,
  };

  const afterReport: CarouselDecisionReport = {
    ...beforeReport,
    overallScorePercent: 90,
    rubrics: [
      {
        ...beforeReport.rubrics[0],
        score: 3.6,
        normalizedPercent: 90,
        topLabel: 'Excepcional',
      },
    ],
    slideScores: [
      {
        ...beforeReport.slideScores[0],
        headline: afterSlides[0].headline,
        impactScore: 2.75,
        impactPercent: 92,
        impactLabel: 'Destaque',
        criticalDiagnosis: 'Excelente especificidade e clareza mobile.',
      },
    ],
  };

  const comparison = buildAuditBeforeAfterComparison({
    mode: 'batch_weak_slides',
    beforeSlides,
    afterSlides,
    beforeReport,
    afterReport,
    cycles: [],
  });

  assert.equal(comparison.rubricDiffs?.length, 1);
  assert.equal(comparison.rubricDiffs?.[0].deltaPercent, 20);
  assert.equal(comparison.slideDiffs[0].beforeKicker, 'ANTES');
  assert.equal(comparison.slideDiffs[0].afterKicker, 'MÉTODO 90S');
  assert.equal(comparison.slideDiffs[0].beforeDiagnosis, 'Falta número concreto na promessa.');
  assert.equal(comparison.slideDiffs[0].afterDiagnosis, 'Excelente especificidade e clareza mobile.');
});

test('buildRoleAwareSlideImpactCriteria returns 5 ordered role-specific criteria for cover, middle, and closing slides', () => {
  const coverCriteria = buildRoleAwareSlideImpactCriteria(1, 6);
  const middleCriteria = buildRoleAwareSlideImpactCriteria(3, 6);
  const closingCriteria = buildRoleAwareSlideImpactCriteria(6, 6);

  assert.equal(coverCriteria.length, 5);
  assert.equal(middleCriteria.length, 5);
  assert.equal(closingCriteria.length, 5);

  assert.ok(coverCriteria.every((c) => c.includes('Slide 1 (capa)')));
  assert.ok(middleCriteria.every((c) => c.includes('Slide 3') && !c.includes('(capa)') && !c.includes('(fechamento)')));
  assert.ok(closingCriteria.every((c) => c.includes('Slide 6 (fechamento)')));

  // Linear 5-level mapping (0..4) matches 0–100% cleanly without 4-level compression
  assert.equal(normalizeRubricScore(2.0, 5), 50);
  assert.equal(normalizeRubricScore(3.2, 5), 80);
  assert.equal(normalizeRubricScore(3.6, 5), 90);
  assert.equal(normalizeRubricScore(4.0, 5), 100);
});

test('mergeBestPolishedSlides strictly locks non-targeted slides, keeps improvements, reverts regressions, and allows safe Deadly Sin clearance', () => {
  const baseSlides: SlideItem[] = [
    {
      id: 's1',
      slideNumber: 1,
      kicker: 'CAPA',
      headline: 'Capa Original Forte',
      body: 'Corpo original 1',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 's2',
      slideNumber: 2,
      kicker: 'PASSO 1',
      headline: 'Slide 2 Fraco Original',
      body: 'Corpo original 2',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 's3',
      slideNumber: 3,
      kicker: 'PASSO 2',
      headline: 'Slide 3 Que Vai Regredir',
      body: 'Corpo original 3',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 's4',
      slideNumber: 4,
      kicker: 'CTA',
      headline: 'Slide 4 Com Pecado Mortal',
      body: 'Aproveite nossa solução inovadora',
      visualPrompt: '',
      designTip: '',
    },
  ];

  const candidateSlides: SlideItem[] = [
    { ...baseSlides[0], headline: 'Tentativa Indevida de Alterar Capa Travada' },
    { ...baseSlides[1], headline: 'Slide 2 Polido com Mecanismo Concreto' },
    { ...baseSlides[2], headline: 'Slide 3 Reescrito Pior' },
    { ...baseSlides[3], headline: 'Slide 4 Limpo Sem Clichê' },
  ];

  const makeScore = (
    slideId: string,
    slideNumber: number,
    impactPercent: number,
    deadlySins?: string[]
  ): SlideDecisionScore => ({
    slideId,
    slideNumber,
    headline: `H${slideNumber}`,
    impactScore: Number(((impactPercent / 100) * 4).toFixed(2)),
    maxImpactScore: 4,
    impactPercent,
    impactLabel: impactPercent >= 80 ? 'Forte' : 'Regular',
    impactConfidence: 0.85,
    roleKey: 'insight_valor',
    roleLabel: 'Insight / Valor',
    roleConfidence: 0.85,
    deadlySins,
  });

  const baseReport: CarouselDecisionReport = {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 78,
    checks: [],
    categories: [],
    rubrics: [],
    slideScores: [
      makeScore('s1', 1, 90),
      makeScore('s2', 2, 68),
      makeScore('s3', 3, 76),
      makeScore('s4', 4, 82, ['Clichê / lugar-comum']),
    ],
    voiceSummary: '',
    usedVisualImage: false,
  };

  const candidateReport: CarouselDecisionReport = {
    ...baseReport,
    overallScorePercent: 84,
    slideScores: [
      makeScore('s1', 1, 95),
      makeScore('s2', 2, 88),
      makeScore('s3', 3, 70),
      makeScore('s4', 4, 80, []),
    ],
  };

  const result = mergeBestPolishedSlides({
    baseSlides,
    candidateSlides,
    baseReport,
    candidateReport,
    targetSlideIds: new Set(['s2', 's3', 's4']),
  });

  assert.equal(result.mergedSlides[0].headline, 'Capa Original Forte', 'Non-targeted slide must remain strictly locked');
  assert.equal(result.mergedSlides[1].headline, 'Slide 2 Polido com Mecanismo Concreto', 'Improved slide must be kept');
  assert.equal(result.mergedSlides[2].headline, 'Slide 3 Que Vai Regredir', 'Regressed slide must be reverted');
  assert.equal(result.mergedSlides[3].headline, 'Slide 4 Limpo Sem Clichê', 'Slide clearing Deadly Sins with <=3% delta must be kept');

  assert.deepEqual(result.keptCandidateIds, ['s2', 's4']);
  assert.deepEqual(result.revertedSlideIds, ['s3']);
});




