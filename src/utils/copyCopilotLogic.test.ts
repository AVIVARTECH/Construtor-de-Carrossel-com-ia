import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCopyStageForIndex,
  getCopyStageLabel,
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
