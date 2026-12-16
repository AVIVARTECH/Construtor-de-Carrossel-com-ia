import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING } from './carouselLogic.ts';
import { buildAdaptiveEditorialProposal } from './adaptiveOrchestrator.ts';
import { BIBLICAL_READING_7_SLIDE_FIXTURE } from './editorialFixtures.ts';

test('adaptiveOrchestrator adapts structure per genre and never forces Marketing 4.0 or commercial CTA on devotional/sensitive content', () => {
  const devotional = buildAdaptiveEditorialProposal({
    briefing: BIBLICAL_READING_7_SLIDE_FIXTURE.briefing,
  });
  assert.equal(devotional.diagnosedGenre, 'reflexao_devocional');
  assert.equal(devotional.ctaPolicy, 'sem_cta_comercial');
  assert.equal(devotional.frameworkMandated, false);
  assert.ok(!devotional.optionalFrameworksSuggested.some((f) => /Marketing 4\.0/i.test(f)));
  assert.ok(devotional.selectedModules.length < 8, 'Should activate only needed modules, not all 8 blindly');

  const campaign = buildAdaptiveEditorialProposal({
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'Lançamento da mentoria de vendas B2B com turma aberta',
      objective: 'Gerar inscrições qualificadas para a nova turma',
    },
  });
  assert.equal(campaign.diagnosedGenre, 'campanha');
  assert.equal(campaign.ctaPolicy, 'comercial_proporcional');
  assert.ok(campaign.selectedModules.some((m) => m.id === 'pesquisador_verificador'));
  assert.ok(campaign.selectedModules.some((m) => m.id === 'estrategista'));

  const currentNews = buildAdaptiveEditorialProposal({
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'Novo algoritmo de busca anunciado hoje em 2026: o que muda',
    },
  });
  assert.equal(currentNews.diagnosedGenre, 'assunto_atual');
  assert.ok(currentNews.selectedModules.some((m) => m.id === 'pesquisador_verificador'));
  assert.ok(currentNews.requiredSources.length >= 1);
});

test('adaptiveOrchestrator offers 3 non-cramming resolution options when N-item promise exceeds middle slides', () => {
  const proposal = buildAdaptiveEditorialProposal({
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: '5 passos práticos para melhorar reuniões remotas',
      slideCount: 6, // only 4 middle slides available
    },
  });

  assert.equal(proposal.numericalPromiseOptions.length, 3);
  assert.ok(proposal.numericalPromiseOptions.some((o) => o.id === 'aumentar_slides' && o.targetSlideCount === 7));
  assert.ok(proposal.numericalPromiseOptions.some((o) => o.id === 'reduzir_promessa'));
  assert.ok(proposal.numericalPromiseOptions.some((o) => o.id === 'agrupamento_legivel'));
});
