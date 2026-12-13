import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  toPdfSafeText,
  buildAuditExportFilename,
  buildAuditPlainText,
  buildAuditMarkdown,
  buildAuditHtmlDocument,
  type AuditExportInput,
} from './auditExportLogic.ts';
import type { CarouselDecisionReport } from './decisionLogic.ts';
import type { CarouselBriefing, SlideItem } from './carouselLogic.ts';
import { analyzeCarouselHeuristics } from './editorialExcellence.ts';

const MOCK_BRIEFING: CarouselBriefing = {
  theme: '5 Erros de <script>alert(1)</script> Copy no Instagram',
  objective: 'Gerar salvamentos',
  targetAudience: 'Criadores digitais',
  tone: 'Direto e prático',
  cta: 'Salve e comente GUIA',
  platform: 'instagram',
  imageFormat: 'feed_portrait',
  visualStyle: 'editorial_dark',
  overlayTextOnImage: true,
  scriptModel: 'aida_conversion',
  paletteId: 'obsidian_gold',
  customColors: { bg: '#090D16', text: '#F8FAFC', accent: '#FBBF24' },
  globalBackgroundImageDataUrl: null,
  globalBackgroundImageName: null,
  slideCount: 3,
  profileHandle: '@estudio.editorial',
};

const MOCK_SLIDES: SlideItem[] = [
  {
    id: 'slide-1',
    slideNumber: 1,
    kicker: 'CAPA',
    headline: 'Por que seus carrosséis perdem atenção no 2º slide',
    body: 'Corrija 3 falhas invisíveis de ritmo que derrubam salvamentos.',
    visualPrompt: 'editorial dark desk',
    designTip: 'Contraste alto',
  },
  {
    id: 'slide-2',
    slideNumber: 2,
    kicker: 'DIAGNÓSTICO',
    headline: 'Títulos genéricos não travam a rolagem',
    body: 'Troque promessas vagas por números reais e contraste imediato.',
    visualPrompt: 'typography poster',
    designTip: 'Foco no título',
  },
  {
    id: 'slide-3',
    slideNumber: 3,
    kicker: 'AÇÃO',
    headline: 'Comente GUIA para receber o checklist',
    body: 'Salve este carrossel e aplique na sua próxima publicação hoje.',
    visualPrompt: 'minimalist desk',
    designTip: 'CTA em destaque',
  },
];

const MOCK_REPORT: CarouselDecisionReport = {
  evaluatedAt: '2026-12-12T15:30:00.000Z',
  overallScorePercent: 86,
  usedVisualImage: false,
  voiceSummary: 'Carrossel forte com ótimo gancho; apenas o Slide 02 merece polimento.',
  checks: [
    {
      id: 'hook_stops_scroll',
      label: 'Gancho Forte na Capa',
      description: 'Slide 1 prende a atenção imediatamente.',
      answer: 'yes',
      yesProbability: 0.91,
      noProbability: 0.09,
      confidence: 0.91,
      passed: true,
      threshold: 0.6,
    },
    {
      id: 'scannable_mobile_copy',
      label: 'Leitura Escaneável Mobile',
      description: 'Textos rápidos no celular.',
      answer: 'no',
      yesProbability: 0.48,
      noProbability: 0.52,
      confidence: 0.52,
      passed: false,
      threshold: 0.55,
    },
  ],
  categories: [
    {
      id: 'recommended_next_action',
      label: 'Próxima Ação Recomendada',
      description: 'Ajuste prioritário.',
      selectedKey: 'enxugar_texto_mobile',
      selectedLabel: 'Enxugar Texto Mobile',
      confidence: 0.78,
      probabilities: [
        { key: 'enxugar_texto_mobile', label: 'Enxugar Texto Mobile', probability: 0.78 },
        { key: 'pronto_para_exportar', label: 'Exportar e Publicar', probability: 0.22 },
      ],
    },
  ],
  rubrics: [
    {
      id: 'hook_strength',
      label: 'Força do Gancho (Capa)',
      description: 'Curiosidade imediata.',
      score: 3.6,
      maxScore: 4,
      normalizedPercent: 90,
      topKey: 'excelente',
      topLabel: 'Excelente',
      confidence: 0.85,
      levels: [],
    },
    {
      id: 'clarity_scannability',
      label: 'Clareza & Escaneabilidade',
      description: 'Hierarquia de leitura.',
      score: 3.2,
      maxScore: 4,
      normalizedPercent: 80,
      topKey: 'forte',
      topLabel: 'Alta',
      confidence: 0.77,
      levels: [],
    },
  ],
  slideScores: [
    {
      slideId: 'slide-1',
      slideNumber: 1,
      headline: MOCK_SLIDES[0].headline,
      impactScore: 2.8,
      maxImpactScore: 3,
      impactPercent: 93,
      impactLabel: 'Destaque',
      impactConfidence: 0.88,
      roleKey: 'capa_gancho',
      roleLabel: 'Capa / Gancho',
      roleConfidence: 0.94,
    },
    {
      slideId: 'slide-2',
      slideNumber: 2,
      headline: MOCK_SLIDES[1].headline,
      impactScore: 1.5,
      maxImpactScore: 3,
      impactPercent: 50,
      impactLabel: 'Regular',
      impactConfidence: 0.71,
      roleKey: 'insight_valor',
      roleLabel: 'Insight / Valor',
      roleConfidence: 0.82,
    },
    {
      slideId: 'slide-3',
      slideNumber: 3,
      headline: MOCK_SLIDES[2].headline,
      impactScore: 2.4,
      maxImpactScore: 3,
      impactPercent: 80,
      impactLabel: 'Forte',
      impactConfidence: 0.81,
      roleKey: 'chamada_acao',
      roleLabel: 'Chamada p/ Ação',
      roleConfidence: 0.91,
    },
  ],
};

test('escapeHtml & toPdfSafeText sanitize special characters safely', () => {
  assert.equal(escapeHtml('<script>"x" & \'y\'</script>'), '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;');
  assert.equal(toPdfSafeText('Ação → Média · 100% — “ótimo”'), 'Ação -> Média - 100% - "ótimo"');
  assert.equal(buildAuditExportFilename('Estratégias de IA 2026!', 'pdf'), 'auditoria-estrategias-de-ia-2026.pdf');
});

test('buildAuditPlainText respects active slide sort order across score_asc, score_desc, and original', () => {
  const heuristics = analyzeCarouselHeuristics(MOCK_BRIEFING, MOCK_SLIDES);

  const ascText = buildAuditPlainText({
    report: MOCK_REPORT,
    sortMode: 'score_asc',
    briefing: MOCK_BRIEFING,
    slides: MOCK_SLIDES,
    heuristics,
  });
  assert.ok(ascText.includes('Índice Geral Calibrado: 86%'));
  assert.ok(ascText.includes('1. Slide 02 | 50%'));
  assert.ok(ascText.indexOf('Slide 02 | 50%') < ascText.indexOf('Slide 01 | 93%'));

  const descText = buildAuditPlainText({
    report: MOCK_REPORT,
    sortMode: 'score_desc',
    briefing: MOCK_BRIEFING,
    slides: MOCK_SLIDES,
  });
  assert.ok(descText.includes('1. Slide 01 | 93%'));
  assert.ok(descText.indexOf('Slide 01 | 93%') < descText.indexOf('Slide 02 | 50%'));

  const origText = buildAuditPlainText({
    report: MOCK_REPORT,
    sortMode: 'original',
    briefing: MOCK_BRIEFING,
    slides: MOCK_SLIDES,
  });
  assert.ok(origText.includes('1. Slide 01 | 93%'));
  assert.ok(origText.includes('2. Slide 02 | 50%'));
  assert.ok(origText.includes('3. Slide 03 | 80%'));
  assert.ok(origText.indexOf('1. Slide 01 | 93%') < origText.indexOf('2. Slide 02 | 50%'));
  assert.ok(origText.indexOf('2. Slide 02 | 50%') < origText.indexOf('3. Slide 03 | 80%'));
});

test('buildAuditMarkdown emits structured checklists and ranked tables', () => {
  const md = buildAuditMarkdown({
    report: MOCK_REPORT,
    sortMode: 'score_asc',
    briefing: MOCK_BRIEFING,
    slides: MOCK_SLIDES,
  });

  assert.ok(md.includes('# Relatório de Auditoria, Pontuação & Ordenação de Slides'));
  assert.ok(md.includes('- [x] **Gancho Forte na Capa**'));
  assert.ok(md.includes('- [ ] **Leitura Escaneável Mobile**'));
  assert.ok(md.includes('| #1 | **Slide 02** |'));
  assert.ok(md.includes('| **Força do Gancho (Capa)** | 3.60/4.00 | **90%** |'));
});

test('buildAuditHtmlDocument escapes untrusted HTML/XSS and renders full standalone document', () => {
  const html = buildAuditHtmlDocument({
    report: MOCK_REPORT,
    sortMode: 'score_desc',
    briefing: MOCK_BRIEFING,
    slides: MOCK_SLIDES,
  });

  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('Ranking &amp; Ordenação por Slide'));
  assert.ok(html.includes('86%'));
});

test('heuristic-only export works cleanly before AI calibrated evaluation is executed', () => {
  const heuristics = analyzeCarouselHeuristics(MOCK_BRIEFING, MOCK_SLIDES);
  const input: AuditExportInput = {
    report: null,
    sortMode: 'original',
    briefing: MOCK_BRIEFING,
    slides: MOCK_SLIDES,
    heuristics,
  };

  const txt = buildAuditPlainText(input);
  const md = buildAuditMarkdown(input);
  const html = buildAuditHtmlDocument(input);

  assert.ok(txt.includes('Raio-X Editorial Heurístico'));
  assert.ok(txt.includes('Slide 01'));
  assert.ok(md.includes('## Diagnóstico Heurístico por Slide'));
  assert.ok(html.includes('Diagnóstico Heurístico por Slide'));
});
