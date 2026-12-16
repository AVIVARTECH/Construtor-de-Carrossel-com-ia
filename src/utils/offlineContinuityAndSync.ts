export type SyncOperationType = 'save_project' | 'save_brand_memory' | 'delete_project';

export interface QueuedSyncOperation {
  idempotencyKey: string;
  operationType: SyncOperationType;
  entityId: string;
  revision: number;
  payloadHash: string;
  enqueuedAtIso: string;
  attempts: number;
  lastError: string | null;
  status: 'pending' | 'completed' | 'conflict' | 'failed';
}

export interface SyncQueueState {
  schemaVersion: 1;
  sourceOfTruth: 'local_indexeddb_primary';
  cloudMirrorPolicy: 'firestore_mirror_non_destructive';
  operations: QueuedSyncOperation[];
  appliedKeys: string[];
  updatedAtIso: string;
}

export interface VersionedEntitySnapshot<T> {
  entityId: string;
  revision: number;
  updatedAtIso: string;
  contentHash: string;
  data: T;
}

export interface SyncConflictResolution<T> {
  hasConflict: boolean;
  strategy: 'no_conflict_fast_forward' | 'conflict_both_preserved';
  activeSnapshot: VersionedEntitySnapshot<T>;
  preservedConflictCopy: VersionedEntitySnapshot<T> | null;
  summary: string;
}

export const SYNC_QUEUE_STORAGE_KEY = 'carrossel-ia-sync-queue-v1';

/**
 * Deterministic lightweight FNV-1a content hash for revision & backup integrity checks.
 */
export function computeDeterministicHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function createEmptySyncQueueState(): SyncQueueState {
  return {
    schemaVersion: 1,
    sourceOfTruth: 'local_indexeddb_primary',
    cloudMirrorPolicy: 'firestore_mirror_non_destructive',
    operations: [],
    appliedKeys: [],
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Wave 13 — Idempotent enqueue: repeating the same operation key NEVER creates duplicate queue items
 * or replays already-applied mutations.
 */
export function enqueueIdempotentSyncOperation(
  state: SyncQueueState,
  input: {
    idempotencyKey: string;
    operationType: SyncOperationType;
    entityId: string;
    revision: number;
    serializedPayload: string;
  }
): { state: SyncQueueState; deduplicated: boolean } {
  const key = input.idempotencyKey.trim();
  if (!key) return { state, deduplicated: true };

  const alreadyApplied = state.appliedKeys.includes(key);
  const alreadyQueued = state.operations.some((op) => op.idempotencyKey === key);
  if (alreadyApplied || alreadyQueued) {
    return { state, deduplicated: true };
  }

  const now = new Date().toISOString();
  const nextOp: QueuedSyncOperation = {
    idempotencyKey: key,
    operationType: input.operationType,
    entityId: input.entityId,
    revision: input.revision,
    payloadHash: computeDeterministicHash(input.serializedPayload),
    enqueuedAtIso: now,
    attempts: 0,
    lastError: null,
    status: 'pending',
  };

  return {
    deduplicated: false,
    state: {
      ...state,
      operations: [...state.operations, nextOp].slice(-200),
      updatedAtIso: now,
    },
  };
}

/**
 * Safe retry processor: executes pending operations sequentially with idempotent replay protection.
 */
export async function flushSyncQueueSafely(
  state: SyncQueueState,
  executor: (op: QueuedSyncOperation) => Promise<{ ok: boolean; conflict?: boolean; error?: string }>
): Promise<SyncQueueState> {
  const nextOps: QueuedSyncOperation[] = [];
  const applied = new Set(state.appliedKeys);

  for (const op of state.operations) {
    if (op.status === 'completed' || applied.has(op.idempotencyKey)) {
      continue;
    }
    if (op.status === 'conflict') {
      nextOps.push(op);
      continue;
    }
    try {
      const result = await executor(op);
      if (result.ok) {
        applied.add(op.idempotencyKey);
      } else if (result.conflict) {
        nextOps.push({
          ...op,
          attempts: op.attempts + 1,
          status: 'conflict',
          lastError: result.error || 'Conflito de revisão detectado; cópia preservada.',
        });
      } else {
        nextOps.push({
          ...op,
          attempts: op.attempts + 1,
          status: op.attempts + 1 >= 5 ? 'failed' : 'pending',
          lastError: result.error || 'Falha temporária de rede.',
        });
      }
    } catch (err) {
      nextOps.push({
        ...op,
        attempts: op.attempts + 1,
        status: op.attempts + 1 >= 5 ? 'failed' : 'pending',
        lastError: err instanceof Error ? err.message : 'Erro de rede durante sincronização.',
      });
    }
  }

  return {
    ...state,
    operations: nextOps,
    appliedKeys: Array.from(applied).slice(-400),
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Wave 13 — Non-silent conflict detector & resolver:
 * If local and remote diverged with different hashes at equal/overlapping revisions,
 * BOTH versions are preserved explicitly (never silent overwrite!).
 */
export function detectAndResolveSyncConflict<T>(params: {
  local: VersionedEntitySnapshot<T>;
  remote: VersionedEntitySnapshot<T>;
  baseRevision: number;
}): SyncConflictResolution<T> {
  const { local, remote, baseRevision } = params;

  if (local.contentHash === remote.contentHash) {
    return {
      hasConflict: false,
      strategy: 'no_conflict_fast_forward',
      activeSnapshot: local.revision >= remote.revision ? local : remote,
      preservedConflictCopy: null,
      summary: 'Versões local e remota possuem conteúdo idêntico.',
    };
  }

  // Only local changed since baseRevision
  if (remote.revision <= baseRevision && local.revision > baseRevision) {
    return {
      hasConflict: false,
      strategy: 'no_conflict_fast_forward',
      activeSnapshot: local,
      preservedConflictCopy: null,
      summary: 'Apenas a cópia local foi alterada desde a última sincronização.',
    };
  }

  // Only remote changed since baseRevision
  if (local.revision <= baseRevision && remote.revision > baseRevision) {
    return {
      hasConflict: false,
      strategy: 'no_conflict_fast_forward',
      activeSnapshot: remote,
      preservedConflictCopy: null,
      summary: 'Apenas a cópia remota avançou desde a última sincronização.',
    };
  }

  // Both diverged: keep local active AND preserve remote as an explicit conflict recovery copy
  return {
    hasConflict: true,
    strategy: 'conflict_both_preserved',
    activeSnapshot: local,
    preservedConflictCopy: {
      ...remote,
      entityId: `${remote.entityId}__conflito_${Date.now()}`,
    },
    summary:
      'Conflito de edição concorrente detectado (local e remoto mudaram). Sua versão local foi mantida e uma cópia de recuperação da versão remota foi preservada sem perda silenciosa.',
  };
}

export interface VerifiedBackupEnvelope<T> {
  schemaVersion: 1;
  exportedAtIso: string;
  sourceOfTruth: 'local_indexeddb_primary';
  checksum: string;
  payload: T;
}

export function createVerifiedBackupEnvelope<T>(payload: T): VerifiedBackupEnvelope<T> {
  const serialized = JSON.stringify(payload);
  return {
    schemaVersion: 1,
    exportedAtIso: new Date().toISOString(),
    sourceOfTruth: 'local_indexeddb_primary',
    checksum: computeDeterministicHash(serialized),
    payload,
  };
}

export function verifyAndRestoreBackupEnvelope<T>(
  rawJson: string
): { ok: true; payload: T } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<VerifiedBackupEnvelope<T>>;
    if (!parsed || parsed.schemaVersion !== 1 || typeof parsed.checksum !== 'string' || parsed.payload === undefined) {
      return { ok: false, error: 'Envelope de backup inválido ou versão não suportada.' };
    }
    const recomputed = computeDeterministicHash(JSON.stringify(parsed.payload));
    if (recomputed !== parsed.checksum) {
      return {
        ok: false,
        error: 'Checksum de integridade do backup não confere (arquivo alterado ou corrompido).',
      };
    }
    return { ok: true, payload: parsed.payload };
  } catch {
    return { ok: false, error: 'Não foi possível ler o JSON de backup.' };
  }
}

export function loadSyncQueueState(): SyncQueueState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createEmptySyncQueueState();
    const raw = window.localStorage.getItem(SYNC_QUEUE_STORAGE_KEY);
    if (!raw) return createEmptySyncQueueState();
    const parsed = JSON.parse(raw) as Partial<SyncQueueState>;
    if (!parsed || !Array.isArray(parsed.operations)) return createEmptySyncQueueState();
    return {
      schemaVersion: 1,
      sourceOfTruth: 'local_indexeddb_primary',
      cloudMirrorPolicy: 'firestore_mirror_non_destructive',
      operations: parsed.operations,
      appliedKeys: Array.isArray(parsed.appliedKeys) ? parsed.appliedKeys : [],
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return createEmptySyncQueueState();
  }
}

export function saveSyncQueueState(state: SyncQueueState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SYNC_QUEUE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal
  }
}
