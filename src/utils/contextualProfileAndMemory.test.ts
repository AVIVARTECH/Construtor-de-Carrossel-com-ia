import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING } from './carouselLogic.ts';
import {
  buildAdvisoryBrandMemoryContext,
  buildContextProfileFromBriefing,
  createEmptyBrandMemoryStore,
  removeBrandMemoryEntry,
  toggleBrandMemoryEntryActive,
  upsertBrandMemoryEntry,
} from './contextualProfileAndMemory.ts';

test('buildContextProfileFromBriefing derives sensitivity, timeliness, declared assumptions, and only asks material questions', () => {
  const normal = buildContextProfileFromBriefing({
    ...DEFAULT_BRIEFING,
    theme: '3 passos para organizar projetos de design com clareza',
  });
  assert.equal(normal.sensitivity, 'padrao');
  assert.equal(normal.timeliness, 'atemporal');
  assert.equal(normal.materialQuestions.length, 0);
  assert.ok(normal.declaredAssumptions.length >= 2);

  const regulated = buildContextProfileFromBriefing({
    ...DEFAULT_BRIEFING,
    theme: 'Mudanças recentes da LGPD e impacto tributário em 2026',
  });
  assert.equal(regulated.sensitivity, 'regulado');
  assert.equal(regulated.timeliness, 'recente');
  assert.equal(regulated.evidencePolicy, 'alta_exigencia_fontes');
  assert.ok(regulated.materialQuestions.some((q) => q.id === 'q-regulated-disclaimer'));
});

test('BrandMemoryStore supports versioned add, edit, toggle, remove, and advisory context formatting without immutable lock-in', () => {
  let store = createEmptyBrandMemoryStore();

  store = upsertBrandMemoryEntry(store, {
    id: 'mem-pos-1',
    category: 'posicionamento',
    title: 'Voz Editorial Humana',
    content: 'Explicar tecnologia com clareza prática e sem promessas milagrosas.',
    origin: 'manual',
  });
  assert.equal(store.entries.length, 1);
  assert.equal(store.entries[0].version, 1);
  assert.equal(store.entries[0].editable, true);

  // Edit increments version cleanly
  store = upsertBrandMemoryEntry(store, {
    id: 'mem-pos-1',
    category: 'posicionamento',
    title: 'Voz Editorial Humana',
    content: 'Explicar IA com exemplos verificáveis e respeito ao contexto da pauta.',
    origin: 'manual',
  });
  assert.equal(store.entries[0].version, 2);

  const advisory = buildAdvisoryBrandMemoryContext(store);
  assert.match(advisory, /v2/);
  assert.match(advisory, /origem: manual/);

  // Toggle disables from advisory context without deleting
  store = toggleBrandMemoryEntryActive(store, 'mem-pos-1');
  assert.equal(store.entries[0].active, false);
  assert.equal(store.entries[0].version, 3);
  assert.equal(buildAdvisoryBrandMemoryContext(store), '');

  // Removal works cleanly
  store = removeBrandMemoryEntry(store, 'mem-pos-1');
  assert.equal(store.entries.length, 0);
});

test('Wave 3 BrandMemoryStore isolates workspaces strictly and separates user-provided docs from generated inferences', async () => {
  const {
    getBrandMemoryForWorkspace,
    upsertKnowledgeDocument,
    removeKnowledgeDocument,
  } = await import('./contextualProfileAndMemory.ts');

  let store = createEmptyBrandMemoryStore();
  store = upsertBrandMemoryEntry(store, {
    workspaceId: 'ws-alpha',
    category: 'tom',
    title: 'Tom Marca Alpha',
    content: 'Direto e técnico.',
    origin: 'manual',
    provenanceKind: 'fornecido_pelo_usuario',
  });
  store = upsertBrandMemoryEntry(store, {
    workspaceId: 'ws-beta',
    category: 'tom',
    title: 'Tom Marca Beta',
    content: 'Poético e contemplativo.',
    origin: 'inferencia_gerada',
    provenanceKind: 'inferencia_gerada',
  });
  store = upsertKnowledgeDocument(store, {
    workspaceId: 'ws-alpha',
    title: 'Manual Interno Alpha 2026',
    excerpt: 'Não usar promessas de retorno garantido.',
    origin: 'PDF Institucional',
    sourceDate: '2026-06-01',
    context: 'Compliance',
    provenanceKind: 'fornecido_pelo_usuario',
  });

  const alpha = getBrandMemoryForWorkspace(store, 'ws-alpha');
  assert.equal(alpha.entries.length, 1);
  assert.equal(alpha.documents.length, 1);

  const ctxAlpha = buildAdvisoryBrandMemoryContext(store, 'ws-alpha');
  assert.match(ctxAlpha, /FORNECIDO PELO USUÁRIO/);
  assert.match(ctxAlpha, /Manual Interno Alpha 2026/);
  assert.ok(!ctxAlpha.includes('Marca Beta'), 'Workspace Beta data must never leak into Workspace Alpha');

  const ctxBeta = buildAdvisoryBrandMemoryContext(store, 'ws-beta');
  assert.match(ctxBeta, /INFERÊNCIA GERADA/);
  assert.ok(!ctxBeta.includes('Marca Alpha'));

  store = removeKnowledgeDocument(store, alpha.documents[0].id);
  assert.equal(getBrandMemoryForWorkspace(store, 'ws-alpha').documents.length, 0);
});

test('Planning dimensions expose 7 concrete options per axis and 7 cognitive focus modes', async () => {
  const {
    AUDIENCE_FAMILIARITY_OPTIONS,
    CONTENT_SENSITIVITY_OPTIONS,
    CONTENT_TIMELINESS_OPTIONS,
    COGNITIVE_REASONING_FOCUS_OPTIONS,
  } = await import('./contextualProfileAndMemory.ts');

  assert.equal(AUDIENCE_FAMILIARITY_OPTIONS.length, 7);
  assert.equal(CONTENT_SENSITIVITY_OPTIONS.length, 7);
  assert.equal(CONTENT_TIMELINESS_OPTIONS.length, 7);
  assert.equal(COGNITIVE_REASONING_FOCUS_OPTIONS.length, 7);
});

test('Intelligent auto-inference adapts Familiarity, Sensitivity, and Timeliness across diverse themes and builds 6 cognitive layers', async () => {
  const {
    buildCognitiveReasoningMatrix,
    inferAudienceFamiliarity,
    inferContentSensitivity,
    inferContentTimeliness,
  } = await import('./contextualProfileAndMemory.ts');

  assert.equal(inferAudienceFamiliarity('ROI e margem para CEO e diretores B2B'), 'decisor_executivo');
  assert.equal(inferAudienceFamiliarity('Guia do zero para iniciantes em fotografia'), 'iniciante');
  assert.equal(inferAudienceFamiliarity('O que é energia solar explicado para leigos'), 'leigo_curioso');
  assert.equal(inferAudienceFamiliarity('Artigo científico para pesquisadores de imunologia'), 'especialista_autoridade');

  assert.equal(inferContentSensitivity('Alerta de segurança pública contra golpe bancário'), 'alto_risco_publico');
  assert.equal(inferContentSensitivity('Manifesto e debate filosófico sobre produtividade tóxica'), 'opinativo_debate');
  assert.equal(inferContentSensitivity('Comunicado institucional de governança corporativa ESG'), 'institucional_reputacional');
  assert.equal(inferContentSensitivity('Oferta especial de Black Friday com turma aberta'), 'comercial_persuasivo');

  assert.equal(inferContentTimeliness('Plantão urgente ao vivo sobre nova regra'), 'tempo_real');
  assert.equal(inferContentTimeliness('Campanha sazonal de Natal e virada de ano'), 'sazonal_calendario');
  assert.equal(inferContentTimeliness('Visão de longo prazo para a próxima década até 2035'), 'prospectivo_estrategico');
  assert.equal(inferContentTimeliness('Origem histórica e legado do design suíço no século XX'), 'historico_referencia');

  const profile = buildContextProfileFromBriefing({
    ...DEFAULT_BRIEFING,
    theme: 'Manifesto filosófico para diretores B2B sobre estratégia até 2035',
  });
  assert.equal(profile.familiarity, 'decisor_executivo');
  assert.equal(profile.sensitivity, 'opinativo_debate');
  assert.equal(profile.timeliness, 'prospectivo_estrategico');

  const matrix = buildCognitiveReasoningMatrix(profile, 'Voz sóbria e rigorosa');
  assert.equal(matrix.layers.length, 6);
  assert.match(matrix.serverPromptDirective, /<MATRIZ_COGNITIVA_MULTICAMADAS>/);
  assert.match(matrix.serverPromptDirective, /Executivo/);
  assert.match(matrix.serverPromptDirective, /Opinativo/);
});


