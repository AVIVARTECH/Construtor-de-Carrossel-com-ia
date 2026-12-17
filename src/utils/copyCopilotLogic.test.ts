import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AWARENESS_LEVELS,
  COPY_FRAMEWORKS,
  COPY_NICHES,
  COPY_REGISTERS,
  analyzeCopyQualityLocal,
  applySafeLocalTypographyFixes,
  getCopyStageForIndex,
  getCopyStageLabel,
  getPlatformCopyPlaybook,
  formatNumberedCopyScript,
  normalizeCopyCopilotSlides,
  mergeCopyIntoCarouselSlides,
} from './copyCopilotLogic.ts';
import { DEFAULT_BRIEFING, buildDeterministicCarousel } from './carouselLogic.ts';

test('getCopyStageForIndex assigns gancho to Slide 1, cta to last slide, and desenvolvimento to middle slides', () => {
  assert.equal(getCopyStageForIndex(0, 5), 'gancho');
  assert.equal(getCopyStageForIndex(1, 5), 'desenvolvimento');
  assert.equal(getCopyStageForIndex(3, 5), 'desenvolvimento');
  assert.equal(getCopyStageForIndex(4, 5), 'cta');
  assert.equal(getCopyStageLabel('gancho'), 'Gancho (Abertura)');
  assert.equal(getCopyStageLabel('cta'), 'Chamada para Ação (CTA)');
});

test('normalizeCopyCopilotSlides strictly enforces requested slideCount and numbers slides 1..X', () => {
  const normalized = normalizeCopyCopilotSlides(
    [
      { kicker: 'GANCHO', headline: 'Pare de perder horas criando posts', body: 'Veja como estruturar sua semana em 15 minutos.' },
      { kicker: 'PASSO 01', headline: 'Mapeie 3 dores reais', body: 'Use perguntas frequentes dos seus clientes como pauta.' },
    ],
    4,
    DEFAULT_BRIEFING
  );

  assert.equal(normalized.length, 4);
  assert.deepEqual(
    normalized.map((s) => s.slideNumber),
    [1, 2, 3, 4]
  );
  assert.equal(normalized[0].stage, 'gancho');
  assert.equal(normalized[1].stage, 'desenvolvimento');
  assert.equal(normalized[2].stage, 'desenvolvimento');
  assert.equal(normalized[3].stage, 'cta');
  assert.equal(normalized[0].headline, 'Pare de perder horas criando posts');
});

test('formatNumberedCopyScript produces clean enumerated copy for all slides', () => {
  const slides = normalizeCopyCopilotSlides(
    [
      { kicker: 'CAPA', headline: 'Gancho principal', body: 'Apoio da capa.' },
      { kicker: 'PASSO 01', headline: 'Desenvolvimento prático', body: 'Apoio prático.' },
      { kicker: 'CTA', headline: 'Comente AGORA', body: 'Receba o material no direct.' },
    ],
    3,
    DEFAULT_BRIEFING
  );

  const script = formatNumberedCopyScript(slides);
  assert.ok(script.includes('Slide 1 — Gancho (Abertura)'));
  assert.ok(script.includes('Slide 2 — Desenvolvimento Prático'));
  assert.ok(script.includes('Slide 3 — Chamada para Ação (CTA)'));
  assert.ok(script.includes('Comente AGORA'));
});

test('mergeCopyIntoCarouselSlides updates text non-destructively while preserving per-slide local images', () => {
  const existing = buildDeterministicCarousel({ ...DEFAULT_BRIEFING, slideCount: 3 }).slides;
  existing[0].customImageDataUrl = 'data:image/png;base64,abc123';
  existing[0].customImageName = 'capa-local.png';

  const copySlides = normalizeCopyCopilotSlides(
    [
      { kicker: 'NOVO GANCHO', headline: 'Título novo da capa', body: 'Corpo novo da capa.' },
      { kicker: 'PRÁTICA', headline: 'Título passo 1', body: 'Corpo passo 1.' },
      { kicker: 'AÇÃO', headline: 'Salve agora', body: 'Compartilhe com sua equipe.' },
    ],
    3,
    DEFAULT_BRIEFING
  );

  const merged = mergeCopyIntoCarouselSlides(existing, copySlides, DEFAULT_BRIEFING);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].headline, 'Título novo da capa');
  assert.equal(merged[0].customImageDataUrl, 'data:image/png;base64,abc123');
  assert.equal(merged[0].customImageName, 'capa-local.png');
  assert.equal(merged[2].headline, 'Salve agora');
  assert.ok(merged[0].visualPrompt.includes('Título novo da capa'));
  assert.ok(merged[1].visualPrompt.includes('Título passo 1'));
});

test('normalizeCopyCopilotSlides and formatNumberedCopyScript include ladder steps and open-loop bridges', () => {
  const slides = normalizeCopyCopilotSlides(
    [
      {
        kicker: 'CAPA',
        headline: 'O erro invisível no seu funil',
        body: 'Veja em 30 segundos o que está drenando seus salvamentos.',
        ladderStepLabel: 'Capa · Gancho Visual',
        openLoopBridge: 'No próximo slide, revele o gargalo nº 1.',
      },
      {
        kicker: 'DEGRAU 01',
        headline: 'Diagnostique a promessa inicial',
        body: 'Troque promessas genéricas por mecanismo específico.',
        ladderStepLabel: 'Degrau 1 · Diagnóstico',
        openLoopBridge: 'Agora veja como transformar isso em ação imediata.',
      },
      {
        kicker: 'CTA',
        headline: 'Salve e comente ESCADA',
        body: 'Envio o checklist completo no seu direct.',
        ladderStepLabel: 'Degrau Final · Conversão',
      },
    ],
    3,
    DEFAULT_BRIEFING
  );

  assert.equal(slides[0].ladderStepLabel, 'Capa · Gancho Visual');
  assert.equal(slides[0].openLoopBridge, 'No próximo slide, revele o gargalo nº 1.');
  assert.equal(slides[2].openLoopBridge, undefined);

  const script = formatNumberedCopyScript(slides);
  assert.ok(script.includes('Capa · Gancho Visual'));
  assert.ok(script.includes('↳ Gancho p/ próximo slide: No próximo slide, revele o gargalo nº 1.'));
});

test('Chief Copy Director catalogs cover persuasive frameworks, niche compliance, Schwartz awareness, registers, and platform playbooks', () => {
  assert.ok(COPY_FRAMEWORKS.length >= 8);
  assert.ok(COPY_NICHES.length >= 10);
  assert.equal(AWARENESS_LEVELS.length, 5);
  assert.ok(COPY_REGISTERS.length >= 4);

  const healthNiche = COPY_NICHES.find((n) => n.id === 'saude_bem_estar');
  const lawNiche = COPY_NICHES.find((n) => n.id === 'direito_consultoria');
  const financeNiche = COPY_NICHES.find((n) => n.id === 'financas_investimentos');
  assert.ok(healthNiche?.complianceRule.includes('CFM'));
  assert.ok(lawNiche?.complianceRule.includes('OAB'));
  assert.ok(financeNiche?.complianceRule.includes('CVM'));

  const liPlaybook = getPlatformCopyPlaybook('linkedin');
  const ttPlaybook = getPlatformCopyPlaybook('tiktok');
  assert.ok(liPlaybook.bodyWordRange[1] > ttPlaybook.bodyWordRange[1]);
});

test('analyzeCopyQualityLocal detects PT-BR pleonasms, gerundism, clichés, typography flaws, and applySafeLocalTypographyFixes cleans punctuation safely', () => {
  const flawed = normalizeCopyCopilotSlides(
    [
      {
        kicker: 'ATENÇÃO!!',
        headline: 'Solução inovadora no mundo atual para você',
        body: 'Vamos estar enviando o elo de ligação,sem perder tempo  hoje!!',
      },
      {
        kicker: 'PASSO 01',
        headline: 'Aplique o método direto',
        body: 'Troque promessas genéricas por um critério verificável em 3 etapas claras.',
      },
    ],
    2,
    DEFAULT_BRIEFING
  );

  const diag = analyzeCopyQualityLocal(flawed, 'instagram');
  assert.ok(diag.issues.some((i) => i.suggestion.includes('Pleonasmo')));
  assert.ok(diag.issues.some((i) => i.suggestion.includes('Gerundismo')));
  assert.ok(diag.issues.some((i) => i.category === 'clareza'));
  assert.ok(diag.autoFixableCount >= 3);
  assert.ok(diag.readabilityScore < 85);

  const fixed = applySafeLocalTypographyFixes(flawed);
  assert.equal(fixed[0].kicker, 'ATENÇÃO!');
  assert.equal(fixed[0].body, 'Vamos estar enviando o elo de ligação, sem perder tempo hoje!');

  const clean = normalizeCopyCopilotSlides(
    [
      {
        kicker: 'DIREÇÃO EDITORIAL',
        headline: 'O erro silencioso que trava sua retenção',
        body: 'Veja o critério simples que transforma carrosséis comuns em leitura obrigatória.',
      },
      {
        kicker: 'PRÓXIMO PASSO',
        headline: 'Salve este guia para revisar antes de postar',
        body: 'Comente EDITORIAL para receber o roteiro de revisão completo.',
      },
    ],
    2,
    DEFAULT_BRIEFING
  );

  const cleanDiag = analyzeCopyQualityLocal(clean, 'instagram');
  assert.equal(cleanDiag.issues.length, 0);
  assert.equal(cleanDiag.readabilityScore, 100);
});
