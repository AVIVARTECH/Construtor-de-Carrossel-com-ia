import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFactualClaims, updateClaimRecord } from './factualIntegrity.ts';
import { BIBLICAL_READING_7_SLIDE_FIXTURE } from './editorialFixtures.ts';

test('extractFactualClaims flags unsourced high-risk statistics as pending without marking them confirmed', () => {
  const summary = extractFactualClaims(
    BIBLICAL_READING_7_SLIDE_FIXTURE.slides,
    BIBLICAL_READING_7_SLIDE_FIXTURE.caption
  );

  assert.ok(summary.totalClaims >= 1);
  assert.ok(summary.highRiskPendingCount >= 1);
  assert.equal(summary.requiresHumanReview, true);

  const statClaim = summary.claims.find((c) => c.excerpt.includes('300%'));
  assert.ok(statClaim);
  assert.equal(statClaim.claimType, 'numero_estatistica');
  assert.equal(statClaim.status, 'pendente');
  assert.equal(statClaim.source, null);
});

test('extractFactualClaims recognizes inline sourced statements and supports user annotation updates', () => {
  const summary = extractFactualClaims(
    [
      {
        id: 's1',
        slideNumber: 1,
        kicker: 'DADOS',
        headline: 'Relatório anual aponta crescimento de 42% no uso mobile',
        body: 'Segundo relatório interno da equipe (2026), leitores móveis cresceram 42%.',
        visualPrompt: '',
        designTip: '',
      },
      {
        id: 's2',
        slideNumber: 2,
        kicker: 'PROMESSA',
        headline: 'Resultado garantido para qualquer equipe',
        body: 'É o único método que sempre funciona.',
        visualPrompt: '',
        designTip: '',
      },
    ],
    ''
  );

  const sourced = summary.claims.find((c) => c.slideNumber === 1 && c.excerpt.includes('42%'));
  assert.equal(sourced?.status, 'sustentada');
  assert.equal(sourced?.date, '2026');

  const unsourcedGuarantee = summary.claims.find((c) => c.slideNumber === 2 && c.claimType === 'garantia');
  assert.ok(unsourcedGuarantee);
  assert.equal(unsourcedGuarantee.status, 'pendente');

  const updated = updateClaimRecord(summary.claims, unsourcedGuarantee.id, {
    status: 'opiniao',
    source: 'Experiência interna do autor',
  });
  const after = updated.find((c) => c.id === unsourcedGuarantee.id);
  assert.equal(after?.status, 'opiniao');
  assert.equal(after?.source, 'Experiência interna do autor');
});
