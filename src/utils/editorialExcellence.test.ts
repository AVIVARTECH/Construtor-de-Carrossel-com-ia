import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countWords,
  extractPromisedNumberFromText,
  analyzeCarouselHeuristics,
  selectBestCarouselCandidate,
  needsExcellenceRefinement,
  type EvaluatedCarouselCandidate,
} from './editorialExcellence.ts';
import { DEFAULT_BRIEFING, buildDeterministicCarousel } from './carouselLogic.ts';
import type { CarouselDecisionReport } from './decisionLogic.ts';

function makeReport(overrides: Partial<CarouselDecisionReport>): CarouselDecisionReport {
  return {
    evaluatedAt: new Date().toISOString(),
    overallScorePercent: 71,
    usedVisualImage: false,
    voiceSummary: 'Resumo',
    checks: [
      { id: 'hook_stops_scroll', label: 'Gancho', description: '', answer: 'yes', yesProbability: 0.78, noProbability: 0.22, confidence: 0.78, passed: true, threshold: 0.6 },
      { id: 'has_clear_cta', label: 'CTA', description: '', answer: 'yes', yesProbability: 0.97, noProbability: 0.03, confidence: 0.97, passed: true, threshold: 0.6 },
      { id: 'scannable_mobile_copy', label: 'Mobile', description: '', answer: 'yes', yesProbability: 0.75, noProbability: 0.25, confidence: 0.75, passed: true, threshold: 0.55 },
      { id: 'tone_matches_audience', label: 'Tom', description: '', answer: 'yes', yesProbability: 0.93, noProbability: 0.07, confidence: 0.93, passed: true, threshold: 0.55 },
      { id: 'ready_to_publish', label: 'Pronto', description: '', answer: 'yes', yesProbability: 0.9, noProbability: 0.1, confidence: 0.9, passed: true, threshold: 0.65 },
    ],
    categories: [],
    rubrics: [
      { id: 'hook_strength', label: 'Gancho', description: '', score: 2.36, maxScore: 4, normalizedPercent: 59, topKey: 'adequado', topLabel: 'Adequado', confidence: 0.4, levels: [] },
      { id: 'narrative_flow', label: 'Narrativa', description: '', score: 2.81, maxScore: 4, normalizedPercent: 70, topKey: 'forte', topLabel: 'Forte', confidence: 0.4, levels: [] },
      { id: 'clarity_scannability', label: 'Clareza', description: '', score: 2.89, maxScore: 4, normalizedPercent: 72, topKey: 'forte', topLabel: 'Alta', confidence: 0.48, levels: [] },
      { id: 'conversion_potential', label: 'Conversão', description: '', score: 3.22, maxScore: 4, normalizedPercent: 81, topKey: 'forte', topLabel: 'Alto', confidence: 0.47, levels: [] },
    ],
    slideScores: [
      { slideId: 'slide-1', slideNumber: 1, headline: 'Capa', impactScore: 2.28, maxImpactScore: 3, impactPercent: 76, impactLabel: 'Destaque', impactConfidence: 0.6, roleKey: 'capa_gancho', roleLabel: 'Capa', roleConfidence: 0.9 },
      { slideId: 'slide-5', slideNumber: 5, headline: 'Fraco', impactScore: 1.28, maxImpactScore: 3, impactPercent: 43, impactLabel: 'Regular', impactConfidence: 0.6, roleKey: 'insight_valor', roleLabel: 'Insight', roleConfidence: 0.9 },
      { slideId: 'slide-6', slideNumber: 6, headline: 'Final', impactScore: 2.0, maxImpactScore: 3, impactPercent: 67, impactLabel: 'Forte', impactConfidence: 0.6, roleKey: 'chamada_acao', roleLabel: 'CTA', roleConfidence: 0.9 },
    ],
    ...overrides,
  };
}

test('countWords and extractPromisedNumberFromText parse Brazilian Portuguese copy accurately', () => {
  assert.equal(countWords('Você perde 10h por semana fazendo isso'), 7);
  assert.equal(extractPromisedNumberFromText('5 Estratégias com IA para Dobrar Produtividade'), 5);
  assert.equal(extractPromisedNumberFromText('7 passos práticos para vender mais'), 7);
  assert.equal(extractPromisedNumberFromText('Tema sem número específico'), null);
});

test('analyzeCarouselHeuristics flags weak cover patterns, abstract middle clichés, and generic final CTA slides', () => {
  const analysis = analyzeCarouselHeuristics(DEFAULT_BRIEFING, [
    {
      id: 'slide-1',
      slideNumber: 1,
      kicker: 'CAPA',
      headline: 'Como dobrar sua entrega sem somar nenhuma hora extra',
      body: 'Veja dicas interessantes neste carrossel feito para você melhorar seus resultados reais com clareza.',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 'slide-2',
      slideNumber: 2,
      kicker: 'PASSO 01',
      headline: 'Sistematize reuniões e fluxos de vendas',
      body: 'Use IA para organizar tudo com eficiência.',
      visualPrompt: '',
      designTip: '',
    },
    {
      id: 'slide-3',
      slideNumber: 3,
      kicker: 'CTA',
      headline: 'Salve agora e aplique hoje mesmo',
      body: 'Objetivo: gerar autoridade e seguidores.',
      visualPrompt: '',
      designTip: '',
    },
  ]);

  assert.equal(analysis.hasWeakCoverPattern, true);
  assert.equal(analysis.hasGenericFinalSlide, true);
  assert.ok(analysis.clicheCount >= 3);
  assert.ok(analysis.priorityFixes.length >= 3);
});

test('selectBestCarouselCandidate picks the higher-scoring refined pass and needsExcellenceRefinement triggers below 86%', () => {
  const demo = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const weak = makeReport({});
  const strong = makeReport({
    overallScorePercent: 91,
    rubrics: [
      { id: 'hook_strength', label: 'Gancho', description: '', score: 3.6, maxScore: 4, normalizedPercent: 90, topKey: 'excelente', topLabel: 'Excelente', confidence: 0.7, levels: [] },
      { id: 'narrative_flow', label: 'Narrativa', description: '', score: 3.6, maxScore: 4, normalizedPercent: 90, topKey: 'excelente', topLabel: 'Excelente', confidence: 0.7, levels: [] },
      { id: 'clarity_scannability', label: 'Clareza', description: '', score: 3.7, maxScore: 4, normalizedPercent: 93, topKey: 'excelente', topLabel: 'Exemplar', confidence: 0.7, levels: [] },
      { id: 'conversion_potential', label: 'Conversão', description: '', score: 3.6, maxScore: 4, normalizedPercent: 90, topKey: 'excelente', topLabel: 'Excepcional', confidence: 0.7, levels: [] },
    ],
    slideScores: [
      { slideId: 'slide-1', slideNumber: 1, headline: 'Capa', impactScore: 2.8, maxImpactScore: 3, impactPercent: 93, impactLabel: 'Destaque', impactConfidence: 0.8, roleKey: 'capa_gancho', roleLabel: 'Capa', roleConfidence: 0.9 },
      { slideId: 'slide-5', slideNumber: 5, headline: 'Forte', impactScore: 2.7, maxImpactScore: 3, impactPercent: 90, impactLabel: 'Destaque', impactConfidence: 0.8, roleKey: 'insight_valor', roleLabel: 'Insight', roleConfidence: 0.9 },
      { slideId: 'slide-6', slideNumber: 6, headline: 'Final', impactScore: 2.8, maxImpactScore: 3, impactPercent: 93, impactLabel: 'Destaque', impactConfidence: 0.8, roleKey: 'chamada_acao', roleLabel: 'CTA', roleConfidence: 0.9 },
    ],
  });

  assert.equal(needsExcellenceRefinement(weak), true);
  assert.equal(needsExcellenceRefinement(strong), false);

  const candidates: EvaluatedCarouselCandidate[] = [
    { result: demo, report: weak, passNumber: 1 },
    { result: demo, report: strong, passNumber: 2 },
  ];
  const winner = selectBestCarouselCandidate(candidates);
  assert.equal(winner.passNumber, 2);
});
