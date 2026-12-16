import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUSTAINABLE_PLAN_TIERS,
  buildCompleteWorkspacePortabilityBundle,
  computeWorkspaceUnitEconomics,
  estimateActionConsumption,
} from './unitEconomicsAndPlans.ts';
import { verifyAndRestoreBackupEnvelope } from './offlineContinuityAndSync.ts';

test('Wave 16 unit economics explains pre-action consumption, avoids hidden unlimited claims, and exports verifiable portability bundle', () => {
  assert.ok(SUSTAINABLE_PLAN_TIERS.every((p) => p.includesFullDataPortability && !p.hasHiddenUnlimitedPromises));

  const previewOk = estimateActionConsumption({
    actionKey: 'optimize_carousel',
    estimatedInputChars: 85_000, // base 5 + 2 surcharge = 7
    remainingCostUnits: 20,
  });
  assert.equal(previewOk.estimatedCostUnits, 7);
  assert.equal(previewOk.withinBudget, true);
  assert.equal(previewOk.remainingUnitsAfter, 13);

  const previewOver = estimateActionConsumption({
    actionKey: 'polish_batch',
    remainingCostUnits: 2,
  });
  assert.equal(previewOver.withinBudget, false);

  const exportFree = estimateActionConsumption({
    actionKey: 'export_local',
    remainingCostUnits: 0,
  });
  assert.equal(exportFree.estimatedCostUnits, 0);
  assert.equal(exportFree.withinBudget, true);

  const econ = computeWorkspaceUnitEconomics({
    workspaceId: 'workspace-padrao',
    serializedStateChunks: ['{"hello":"world"}', '{"slides":[1,2,3]}'],
    trackedPiecesCount: 4,
    completedPiecesCount: 3,
    loggedObservationsCount: 2,
    aiUnitsUsedInSession: 12,
  });
  assert.equal(econ.estimatedAiUnitsPerPiece, 3);
  assert.equal(econ.invasiveTrackingEnabled, false);
  assert.equal(econ.portabilityReady, true);
  assert.ok(econ.localStorageEstimatedKb > 0);

  const bundleJson = buildCompleteWorkspacePortabilityBundle({
    workspaceId: 'workspace-padrao',
    brandMemory: { entries: [] },
    editorialLine: { items: [] },
    learning: { observations: [] },
    collaboration: { workspaces: [] },
    rightsRegistry: { records: [] },
    syncQueue: { operations: [] },
  });
  const verified = verifyAndRestoreBackupEnvelope<{ bundleType: string; workspaceId: string }>(bundleJson);
  assert.equal(verified.ok, true);
  if (verified.ok) {
    assert.equal(verified.payload.bundleType, 'carrossel-ia-complete-portability-v1');
    assert.equal(verified.payload.workspaceId, 'workspace-padrao');
  }
});
