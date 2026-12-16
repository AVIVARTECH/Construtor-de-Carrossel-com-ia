import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDeterministicHash,
  createEmptySyncQueueState,
  createVerifiedBackupEnvelope,
  detectAndResolveSyncConflict,
  enqueueIdempotentSyncOperation,
  flushSyncQueueSafely,
  verifyAndRestoreBackupEnvelope,
} from './offlineContinuityAndSync.ts';

test('Wave 13 offline sync queue prevents duplicate operations on retries and recovers after transient network error', async () => {
  let queue = createEmptySyncQueueState();

  const first = enqueueIdempotentSyncOperation(queue, {
    idempotencyKey: 'proj-1:rev-2',
    operationType: 'save_project',
    entityId: 'proj-1',
    revision: 2,
    serializedPayload: '{"title":"Carrossel A"}',
  });
  assert.equal(first.deduplicated, false);
  queue = first.state;

  // Duplicate enqueue with same key is deduplicated
  const dup = enqueueIdempotentSyncOperation(queue, {
    idempotencyKey: 'proj-1:rev-2',
    operationType: 'save_project',
    entityId: 'proj-1',
    revision: 2,
    serializedPayload: '{"title":"Carrossel A"}',
  });
  assert.equal(dup.deduplicated, true);
  assert.equal(dup.state.operations.length, 1);

  // First flush fails transiently (offline); item stays queued for safe retry
  queue = await flushSyncQueueSafely(queue, async () => ({ ok: false, error: 'NETWORK_OFFLINE' }));
  assert.equal(queue.operations.length, 1);
  assert.equal(queue.operations[0].attempts, 1);
  assert.equal(queue.operations[0].status, 'pending');

  // Second flush succeeds; operation is marked applied and future replay with same key is ignored
  let executionCount = 0;
  queue = await flushSyncQueueSafely(queue, async () => {
    executionCount += 1;
    return { ok: true };
  });
  assert.equal(executionCount, 1);
  assert.equal(queue.operations.length, 0);
  assert.ok(queue.appliedKeys.includes('proj-1:rev-2'));

  const replay = enqueueIdempotentSyncOperation(queue, {
    idempotencyKey: 'proj-1:rev-2',
    operationType: 'save_project',
    entityId: 'proj-1',
    revision: 2,
    serializedPayload: '{"title":"Carrossel A"}',
  });
  assert.equal(replay.deduplicated, true);
});

test('Wave 13 conflict detector preserves both versions on concurrent edits and backup envelope rejects corrupted payloads', () => {
  const localData = { title: 'Versão Local Editada Offline' };
  const remoteData = { title: 'Versão Remota Editada em Outro Dispositivo' };

  const resolution = detectAndResolveSyncConflict({
    baseRevision: 3,
    local: {
      entityId: 'proj-9',
      revision: 4,
      updatedAtIso: '2026-12-15T12:00:00Z',
      contentHash: computeDeterministicHash(JSON.stringify(localData)),
      data: localData,
    },
    remote: {
      entityId: 'proj-9',
      revision: 4,
      updatedAtIso: '2026-12-15T12:01:00Z',
      contentHash: computeDeterministicHash(JSON.stringify(remoteData)),
      data: remoteData,
    },
  });

  assert.equal(resolution.hasConflict, true);
  assert.equal(resolution.strategy, 'conflict_both_preserved');
  assert.equal(resolution.activeSnapshot.data.title, localData.title);
  assert.equal(resolution.preservedConflictCopy?.data.title, remoteData.title);

  // Backup round-trip + tamper detection
  const envelope = createVerifiedBackupEnvelope({ projects: [localData], version: 1 });
  const restored = verifyAndRestoreBackupEnvelope<typeof envelope.payload>(JSON.stringify(envelope));
  assert.equal(restored.ok, true);
  if (restored.ok) {
    assert.equal(restored.payload.projects[0].title, localData.title);
  }

  const tamperedJson = JSON.stringify({ ...envelope, payload: { projects: [{ title: 'Adulterado' }], version: 1 } });
  const tamperedRes = verifyAndRestoreBackupEnvelope(tamperedJson);
  assert.equal(tamperedRes.ok, false);
});
