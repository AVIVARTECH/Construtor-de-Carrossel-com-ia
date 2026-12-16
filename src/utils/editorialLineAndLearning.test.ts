import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addEditorialBacklogItem,
  createDefaultEditorialLineState,
  createEmptyLearningState,
  recordPublicationObservation,
  removeEditorialBacklogItem,
  removePublicationObservation,
  repurposeBacklogItemForChannel,
  updateEditorialBacklogStatus,
} from './editorialLineAndLearning.ts';

test('Editorial line tracks pillars, backlog workflow from planning to approval, and preserves sources on channel repurposing', () => {
  let line = createDefaultEditorialLineState();
  assert.ok(line.pillars.length >= 3);

  line = addEditorialBacklogItem(line, {
    title: 'Guia de Backup Seguro',
    pillarId: 'pilar-educacao',
    seriesOrCampaign: 'Série Produtividade Q4',
    channel: 'instagram',
    sources: ['Checklist interno v2 (2026)'],
    linkedProjectId: 'proj-1',
  });
  assert.equal(line.items.length, 1);
  const itemId = line.items[0].id;
  assert.equal(line.items[0].status, 'planejamento');

  line = updateEditorialBacklogStatus(line, itemId, 'aprovado');
  assert.equal(line.items[0].status, 'aprovado');

  // Repurpose for LinkedIn preserving facts/sources and adapting channel/format
  line = repurposeBacklogItemForChannel(line, itemId, 'linkedin');
  assert.equal(line.items.length, 2);
  const repurposed = line.items[0];
  assert.equal(repurposed.channel, 'linkedin');
  assert.equal(repurposed.repurposedFromId, itemId);
  assert.deepEqual(repurposed.sources, ['Checklist interno v2 (2026)']);

  line = removeEditorialBacklogItem(line, repurposed.id);
  assert.equal(line.items.length, 1);
});

test('Publication learning records origin/period, compares against objective cautiously, and never auto-mutates brand memory', () => {
  let learning = createEmptyLearningState();
  learning = recordPublicationObservation(learning, {
    projectId: 'proj-1',
    title: 'Guia de Backup Seguro',
    channel: 'instagram',
    origin: 'manual',
    periodStartIso: '2026-12-01',
    periodEndIso: '2026-12-07',
    objective: 'salvamentos',
    impressions: 2000,
    saves: 84,
    clicks: 12,
    shares: 30,
    comments: 9,
  });

  assert.equal(learning.observations.length, 1);
  const obs = learning.observations[0];
  assert.equal(obs.origin, 'manual');
  assert.equal(obs.appliedToBrandMemory, false);
  assert.match(obs.revisableHypothesis, /4\.2%/);
  assert.match(obs.revisableHypothesis, /Hipótese revisável/i);
  assert.match(obs.causalityDisclaimer, /não implica causalidade/i);

  learning = removePublicationObservation(learning, obs.id);
  assert.equal(learning.observations.length, 0);
});

test('Wave 2 campaigns, item linking, filtering, and Wave 8 aggregated signals with human accept/ignore controls', async () => {
  const {
    addEditorialCampaignOrSeries,
    buildAggregatedLearningSignals,
    filterEditorialBacklogItems,
    linkRelatedBacklogItems,
    reviewLearningSignal,
    summarizeEditorialPipeline,
  } = await import('./editorialLineAndLearning.ts');

  let line = createDefaultEditorialLineState();
  line = addEditorialCampaignOrSeries(line, {
    name: 'Série Segurança Editorial',
    kind: 'serie',
    objective: 'Aumentar salvamentos em guias práticos',
    targetAudience: 'Criadores digitais',
  });
  assert.equal(line.campaigns?.length, 1);

  line = addEditorialBacklogItem(line, {
    title: 'Parte 1 — Checklist de Fontes',
    pillarId: 'pilar-educacao',
    seriesOrCampaign: 'Série Segurança Editorial',
    channel: 'instagram',
  });
  line = addEditorialBacklogItem(line, {
    title: 'Parte 2 — Revisão Visual',
    pillarId: 'pilar-bastidores',
    seriesOrCampaign: 'Série Segurança Editorial',
    channel: 'linkedin',
  });
  const [itemB, itemA] = line.items;
  line = linkRelatedBacklogItems(line, itemA.id, itemB.id);
  assert.ok(line.items.find((i) => i.id === itemA.id)?.relatedItemIds?.includes(itemB.id));

  const filteredLinkedin = filterEditorialBacklogItems(line.items, { channel: 'linkedin' });
  assert.equal(filteredLinkedin.length, 1);
  assert.equal(filteredLinkedin[0].title, 'Parte 2 — Revisão Visual');

  const summary = summarizeEditorialPipeline(line.items);
  assert.equal(summary.planejamento, 2);

  // Wave 8 aggregated signals
  let learning = createEmptyLearningState();
  learning = recordPublicationObservation(learning, {
    title: 'Peça 1',
    channel: 'instagram',
    origin: 'manual',
    periodStartIso: '2026-12-01',
    periodEndIso: '2026-12-07',
    objective: 'salvamentos',
    impressions: 1000,
    saves: 40,
    clicks: 5,
    shares: 10,
    comments: 4,
  });
  const signals = buildAggregatedLearningSignals(learning);
  assert.equal(signals.length, 1);
  assert.equal(signals[0].isCausal, false);
  assert.equal(signals[0].lowSampleWarning, true);
  assert.equal(signals[0].decision, 'pendente');

  learning = reviewLearningSignal(learning, signals[0].id, 'ignorada');
  const after = buildAggregatedLearningSignals(learning);
  assert.equal(after[0].decision, 'ignorada');
});

