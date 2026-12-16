import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyRightsGovernanceState,
  evaluateAssetRightsGate,
  purgeExpiredOrDeletedRightsRecords,
  upsertAssetRightsRecord,
} from './rightsAndConsent.ts';

test('Wave 11 rights & consent gate blocks unknown third-party/expired/revoked assets and honors retention purge', () => {
  let state = createEmptyRightsGovernanceState();

  state = upsertAssetRightsRecord(state, {
    id: 'r-own',
    workspaceId: 'workspace-padrao',
    assetName: 'Foto autoral estúdio',
    slideNumber: 1,
    originCategory: 'material_usuario',
    licenseStatus: 'proprio',
    consentStatus: 'nao_aplicavel',
    creditAttribution: 'Autoral',
    permittedUses: ['organico', 'pago', 'download_pdf'],
    expiresAtIso: null,
    approvedBy: 'u-owner',
    approvedAtIso: '2026-12-01T10:00:00Z',
    retentionDays: 365,
  });

  const cleanGate = evaluateAssetRightsGate(state.records, {
    isCommercialCampaign: true,
    now: new Date('2026-12-15T12:00:00Z'),
  });
  assert.equal(cleanGate.status, 'liberado');
  assert.match(cleanGate.disclaimer, /não substitui aconselhamento jurídico/i);

  state = upsertAssetRightsRecord(state, {
    id: 'r-unknown',
    workspaceId: 'workspace-padrao',
    assetName: 'Imagem encontrada na web',
    slideNumber: 2,
    originCategory: 'terceiros',
    licenseStatus: 'desconhecida',
    consentStatus: 'pendente_autorizacao',
    creditAttribution: '',
    permittedUses: ['organico'],
    expiresAtIso: '2026-11-01T00:00:00Z',
    approvedBy: null,
    approvedAtIso: null,
    retentionDays: 10,
  });

  const riskyGate = evaluateAssetRightsGate(state.records, {
    isCommercialCampaign: true,
    now: new Date('2026-12-15T12:00:00Z'),
  });
  assert.equal(riskyGate.status, 'bloqueado');
  assert.ok(riskyGate.blockers.length >= 2);

  // Retention / explicit deletion purge works cleanly
  const purged = purgeExpiredOrDeletedRightsRecords(state, {
    removeIds: ['r-unknown'],
    now: new Date('2026-12-15T12:00:00Z'),
  });
  assert.equal(purged.removedCount, 1);
  assert.equal(purged.state.records.length, 1);
});
