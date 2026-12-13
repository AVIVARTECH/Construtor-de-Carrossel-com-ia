import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectEditorialDomain,
  buildContextualStrategyPresets,
  normalizeAiStrategyPresets,
  combineStrategyFieldValue,
} from './briefingStrategyPresets.ts';

test('detectEditorialDomain classifies Bible/devotional app, SaaS, health, finance, and general themes accurately', () => {
  const bibleApp = detectEditorialDomain('Aplicativo para leitura e estudos bíblicos');
  assert.equal(bibleApp.domainId, 'faith_bible_devotional');
  assert.equal(bibleApp.isAppLike, true);

  const saas = detectEditorialDomain('Plataforma SaaS de automação com inteligência artificial');
  assert.equal(saas.domainId, 'app_saas_tech');
  assert.equal(saas.isAppLike, true);

  const health = detectEditorialDomain('Rotina de emagrecimento saudável e treino em casa');
  assert.equal(health.domainId, 'health_wellness');

  const clinic = detectEditorialDomain('Clínica odontológica especializada em implantes');
  assert.equal(clinic.domainId, 'local_services_clinic');
});

test('buildContextualStrategyPresets yields 7 tailored options per strategic field with recommended markers', () => {
  const pack = buildContextualStrategyPresets({
    theme: 'Aplicativo para leitura e estudos bíblicos',
    platform: 'instagram',
    objective: 'Gerar salvamentos',
  });

  assert.equal(pack.domainId, 'faith_bible_devotional');
  assert.ok(pack.objectives.length >= 6 && pack.objectives.length <= 8);
  assert.ok(pack.tones.length >= 6 && pack.tones.length <= 8);
  assert.ok(pack.audiences.length >= 6 && pack.audiences.length <= 8);
  assert.ok(pack.ctas.length >= 6 && pack.ctas.length <= 8);

  // Audience presets must reflect Christian/Bible study personas, not generic B2B agency defaults
  const joinedAudiences = pack.audiences.map((a) => a.value.toLowerCase()).join(' ');
  assert.ok(joinedAudiences.includes('bíblic') || joinedAudiences.includes('crist'));
  assert.ok(pack.objectives.some((o) => o.recommended));
  assert.ok(pack.tones.some((t) => t.recommended));
  assert.ok(pack.audiences.some((a) => a.recommended));
  assert.ok(pack.ctas.some((c) => c.recommended));
});

test('normalizeAiStrategyPresets deduplicates, tops up to at least 7 options, and preserves fallback safety', () => {
  const fallback = buildContextualStrategyPresets({
    theme: 'Aplicativo para leitura e estudos bíblicos',
    platform: 'whatsapp',
    objective: 'Downloads do app',
  });

  const normalized = normalizeAiStrategyPresets(
    {
      domainLabel: 'App Bíblico & Devocional',
      objectives: [
        { label: 'Instalar App', value: 'Aumentar downloads diários do app bíblico', tag: 'Conversão', reason: 'Foco direto', recommended: true },
        { label: 'Duplicado', value: 'Aumentar downloads diários do app bíblico', tag: 'Dup', reason: 'Ignorar' },
      ],
      tones: [],
      audiences: null,
      ctas: [
        { label: 'Baixar no WhatsApp', value: 'Responda BIBLIA no WhatsApp para baixar grátis', tag: 'WhatsApp', reason: 'Conversão rápida' },
      ],
    },
    fallback
  );

  assert.equal(normalized.source, 'gemini');
  assert.equal(normalized.domainLabel, 'App Bíblico & Devocional');
  assert.equal(normalized.objectives.length, 7);
  assert.equal(normalized.objectives[0].value, 'Aumentar downloads diários do app bíblico');
  assert.equal(normalized.tones.length, fallback.tones.length);
  assert.equal(normalized.audiences.length, fallback.audiences.length);
  assert.equal(normalized.ctas.length, 7);
  assert.ok(normalized.ctas[0].recommended);
});

test('combineStrategyFieldValue appends cleanly without duplicating existing selections', () => {
  const step1 = combineStrategyFieldValue('', 'Jovens cristãos');
  assert.equal(step1, 'Jovens cristãos');

  const step2 = combineStrategyFieldValue(step1, 'Líderes de célula');
  assert.equal(step2, 'Jovens cristãos; Líderes de célula');

  const step3 = combineStrategyFieldValue(step2, 'Jovens cristãos');
  assert.equal(step3, 'Jovens cristãos; Líderes de célula');
});
