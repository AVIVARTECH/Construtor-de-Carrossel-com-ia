import fs from 'node:fs';
import path from 'node:path';

export interface UsageSnapshot {
  subjectKey: string;
  windowDateUtc: string;
  totalCalls: number;
  dailyLimit: number;
  remainingCalls: number;
  totalCostUnits: number;
  dailyCostUnitLimit: number;
  remainingCostUnits: number;
  byEndpoint: Record<string, number>;
  lastCallAtIso: string | null;
}

interface InternalUsageRecord {
  windowDateUtc: string;
  totalCalls: number;
  totalCostUnits: number;
  byEndpoint: Record<string, number>;
  lastCallAtIso: string | null;
}

interface PersistedUsagePayload {
  version: 1;
  records: Record<string, InternalUsageRecord>;
}

const MAX_USAGE_RECORDS = 1500;

export const ENDPOINT_COST_UNITS: Readonly<Record<string, number>> = {
  '/api/carousel/optimize': 5,
  '/api/carousel/polish-slides-batch': 5,
  '/api/carousel/generate': 3,
  '/api/carousel/evaluate': 3,
  '/api/brand-dna/analyze': 3,
  '/api/design/generate': 2,
  '/api/copy/generate': 2,
  '/api/carousel/polish-slide': 2,
};

export function getEndpointCostUnits(endpoint: string, estimatedInputChars = 0): number {
  const base = ENDPOINT_COST_UNITS[endpoint] ?? 1;
  // Add +1 unit per ~40k characters (~10k tokens) so unusually large text payloads reflect real token cost
  const tokenSurcharge = estimatedInputChars > 40_000 ? Math.min(4, Math.floor(estimatedInputChars / 40_000)) : 0;
  return base + tokenSurcharge;
}

function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export class AiUsageTracker {
  private readonly records = new Map<string, InternalUsageRecord>();
  private readonly authenticatedDailyLimit: number;
  private readonly anonymousDailyLimit: number;
  private readonly authenticatedDailyCostUnitLimit: number;
  private readonly anonymousDailyCostUnitLimit: number;
  private readonly storageFilePath: string | null;

  constructor(options?: {
    authenticatedDailyLimit?: number;
    anonymousDailyLimit?: number;
    authenticatedDailyCostUnitLimit?: number;
    anonymousDailyCostUnitLimit?: number;
    storageFilePath?: string | null;
  }) {
    this.authenticatedDailyLimit = options?.authenticatedDailyLimit ?? 300;
    this.anonymousDailyLimit = options?.anonymousDailyLimit ?? 120;
    this.authenticatedDailyCostUnitLimit =
      options?.authenticatedDailyCostUnitLimit ?? this.authenticatedDailyLimit * 3;
    this.anonymousDailyCostUnitLimit =
      options?.anonymousDailyCostUnitLimit ?? this.anonymousDailyLimit * 2;
    const rawPath = options?.storageFilePath?.trim() || '';
    this.storageFilePath = rawPath ? path.resolve(rawPath) : null;
    if (this.storageFilePath) {
      this.loadFromDisk();
    }
  }

  private loadFromDisk(): void {
    if (!this.storageFilePath) return;
    try {
      if (!fs.existsSync(this.storageFilePath)) return;
      const raw = fs.readFileSync(this.storageFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedUsagePayload>;
      if (!parsed || typeof parsed !== 'object' || !parsed.records || typeof parsed.records !== 'object') {
        return;
      }
      const today = getUtcDateKey();
      let count = 0;
      for (const [key, value] of Object.entries(parsed.records)) {
        if (count >= MAX_USAGE_RECORDS) break;
        if (
          value &&
          typeof value === 'object' &&
          value.windowDateUtc === today &&
          typeof value.totalCalls === 'number' &&
          value.totalCalls >= 0
        ) {
          const cleanByEndpoint: Record<string, number> = {};
          if (value.byEndpoint && typeof value.byEndpoint === 'object') {
            for (const [ep, epCount] of Object.entries(value.byEndpoint)) {
              if (typeof epCount === 'number' && epCount > 0) {
                cleanByEndpoint[ep] = Math.floor(epCount);
              }
            }
          }
          const safeTotalCalls = Math.floor(value.totalCalls);
          const safeCostUnits =
            typeof value.totalCostUnits === 'number' && value.totalCostUnits >= 0
              ? Math.floor(value.totalCostUnits)
              : safeTotalCalls;
          this.records.set(key, {
            windowDateUtc: today,
            totalCalls: safeTotalCalls,
            totalCostUnits: safeCostUnits,
            byEndpoint: cleanByEndpoint,
            lastCallAtIso: typeof value.lastCallAtIso === 'string' ? value.lastCallAtIso : null,
          });
          count += 1;
        }
      }
    } catch {
      // Non-fatal: start cleanly in memory if state file is missing or unreadable
    }
  }

  private persistToDisk(): void {
    if (!this.storageFilePath) return;
    try {
      const today = getUtcDateKey();
      const serializable: Record<string, InternalUsageRecord> = {};
      for (const [key, rec] of this.records.entries()) {
        if (rec.windowDateUtc === today && rec.totalCalls > 0) {
          serializable[key] = rec;
        }
      }
      const payload: PersistedUsagePayload = { version: 1, records: serializable };
      const dir = path.dirname(this.storageFilePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.storageFilePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmpPath, this.storageFilePath);
    } catch {
      // Non-fatal on read-only containers: keep working in memory without disrupting requests
    }
  }

  private getOrResetRecord(subjectKey: string, now = new Date()): InternalUsageRecord {
    const today = getUtcDateKey(now);
    const existing = this.records.get(subjectKey);
    if (existing && existing.windowDateUtc === today) {
      return existing;
    }

    if (!existing && this.records.size >= MAX_USAGE_RECORDS) {
      const oldestKey = this.records.keys().next().value;
      if (oldestKey) this.records.delete(oldestKey);
    }

    const fresh: InternalUsageRecord = {
      windowDateUtc: today,
      totalCalls: 0,
      totalCostUnits: 0,
      byEndpoint: {},
      lastCallAtIso: null,
    };
    this.records.set(subjectKey, fresh);
    return fresh;
  }

  recordCall(
    subjectKey: string,
    endpoint: string,
    isAuthenticated: boolean,
    now = new Date(),
    costUnitsOverride?: number
  ): { allowed: boolean; snapshot: UsageSnapshot } {
    const rec = this.getOrResetRecord(subjectKey, now);
    const dailyLimit = isAuthenticated ? this.authenticatedDailyLimit : this.anonymousDailyLimit;
    const dailyCostUnitLimit = isAuthenticated
      ? this.authenticatedDailyCostUnitLimit
      : this.anonymousDailyCostUnitLimit;
    const costUnits = Math.max(1, Math.floor(costUnitsOverride ?? getEndpointCostUnits(endpoint)));

    if (rec.totalCalls >= dailyLimit || rec.totalCostUnits + costUnits > dailyCostUnitLimit) {
      return {
        allowed: false,
        snapshot: {
          subjectKey,
          windowDateUtc: rec.windowDateUtc,
          totalCalls: rec.totalCalls,
          dailyLimit,
          remainingCalls: Math.max(0, dailyLimit - rec.totalCalls),
          totalCostUnits: rec.totalCostUnits,
          dailyCostUnitLimit,
          remainingCostUnits: Math.max(0, dailyCostUnitLimit - rec.totalCostUnits),
          byEndpoint: { ...rec.byEndpoint },
          lastCallAtIso: rec.lastCallAtIso,
        },
      };
    }

    rec.totalCalls += 1;
    rec.totalCostUnits += costUnits;
    rec.byEndpoint[endpoint] = (rec.byEndpoint[endpoint] || 0) + 1;
    rec.lastCallAtIso = now.toISOString();
    this.persistToDisk();

    return {
      allowed: true,
      snapshot: {
        subjectKey,
        windowDateUtc: rec.windowDateUtc,
        totalCalls: rec.totalCalls,
        dailyLimit,
        remainingCalls: Math.max(0, dailyLimit - rec.totalCalls),
        totalCostUnits: rec.totalCostUnits,
        dailyCostUnitLimit,
        remainingCostUnits: Math.max(0, dailyCostUnitLimit - rec.totalCostUnits),
        byEndpoint: { ...rec.byEndpoint },
        lastCallAtIso: rec.lastCallAtIso,
      },
    };
  }

  refundCall(subjectKey: string, endpoint: string, now = new Date(), costUnitsOverride?: number): void {
    const today = getUtcDateKey(now);
    const existing = this.records.get(subjectKey);
    if (!existing || existing.windowDateUtc !== today || existing.totalCalls <= 0) {
      return;
    }
    const costUnits = Math.max(1, Math.floor(costUnitsOverride ?? getEndpointCostUnits(endpoint)));
    existing.totalCalls = Math.max(0, existing.totalCalls - 1);
    existing.totalCostUnits = Math.max(0, existing.totalCostUnits - costUnits);
    const currentEndpointCount = existing.byEndpoint[endpoint] || 0;
    if (currentEndpointCount <= 1) {
      delete existing.byEndpoint[endpoint];
    } else {
      existing.byEndpoint[endpoint] = currentEndpointCount - 1;
    }
    this.persistToDisk();
  }

  getSnapshot(subjectKey: string, isAuthenticated: boolean, now = new Date()): UsageSnapshot {
    const rec = this.getOrResetRecord(subjectKey, now);
    const dailyLimit = isAuthenticated ? this.authenticatedDailyLimit : this.anonymousDailyLimit;
    const dailyCostUnitLimit = isAuthenticated
      ? this.authenticatedDailyCostUnitLimit
      : this.anonymousDailyCostUnitLimit;
    return {
      subjectKey,
      windowDateUtc: rec.windowDateUtc,
      totalCalls: rec.totalCalls,
      dailyLimit,
      remainingCalls: Math.max(0, dailyLimit - rec.totalCalls),
      totalCostUnits: rec.totalCostUnits,
      dailyCostUnitLimit,
      remainingCostUnits: Math.max(0, dailyCostUnitLimit - rec.totalCostUnits),
      byEndpoint: { ...rec.byEndpoint },
      lastCallAtIso: rec.lastCallAtIso,
    };
  }
}
