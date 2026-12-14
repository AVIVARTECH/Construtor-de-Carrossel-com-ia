export interface UsageSnapshot {
  subjectKey: string;
  windowDateUtc: string;
  totalCalls: number;
  dailyLimit: number;
  remainingCalls: number;
  byEndpoint: Record<string, number>;
  lastCallAtIso: string | null;
}

interface InternalUsageRecord {
  windowDateUtc: string;
  totalCalls: number;
  byEndpoint: Record<string, number>;
  lastCallAtIso: string | null;
}

const MAX_USAGE_RECORDS = 1500;

function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export class AiUsageTracker {
  private readonly records = new Map<string, InternalUsageRecord>();
  private readonly authenticatedDailyLimit: number;
  private readonly anonymousDailyLimit: number;

  constructor(options?: { authenticatedDailyLimit?: number; anonymousDailyLimit?: number }) {
    this.authenticatedDailyLimit = options?.authenticatedDailyLimit ?? 300;
    this.anonymousDailyLimit = options?.anonymousDailyLimit ?? 120;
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
    now = new Date()
  ): { allowed: boolean; snapshot: UsageSnapshot } {
    const rec = this.getOrResetRecord(subjectKey, now);
    const dailyLimit = isAuthenticated ? this.authenticatedDailyLimit : this.anonymousDailyLimit;

    if (rec.totalCalls >= dailyLimit) {
      return {
        allowed: false,
        snapshot: {
          subjectKey,
          windowDateUtc: rec.windowDateUtc,
          totalCalls: rec.totalCalls,
          dailyLimit,
          remainingCalls: 0,
          byEndpoint: { ...rec.byEndpoint },
          lastCallAtIso: rec.lastCallAtIso,
        },
      };
    }

    rec.totalCalls += 1;
    rec.byEndpoint[endpoint] = (rec.byEndpoint[endpoint] || 0) + 1;
    rec.lastCallAtIso = now.toISOString();

    return {
      allowed: true,
      snapshot: {
        subjectKey,
        windowDateUtc: rec.windowDateUtc,
        totalCalls: rec.totalCalls,
        dailyLimit,
        remainingCalls: Math.max(0, dailyLimit - rec.totalCalls),
        byEndpoint: { ...rec.byEndpoint },
        lastCallAtIso: rec.lastCallAtIso,
      },
    };
  }

  getSnapshot(subjectKey: string, isAuthenticated: boolean, now = new Date()): UsageSnapshot {
    const rec = this.getOrResetRecord(subjectKey, now);
    const dailyLimit = isAuthenticated ? this.authenticatedDailyLimit : this.anonymousDailyLimit;
    return {
      subjectKey,
      windowDateUtc: rec.windowDateUtc,
      totalCalls: rec.totalCalls,
      dailyLimit,
      remainingCalls: Math.max(0, dailyLimit - rec.totalCalls),
      byEndpoint: { ...rec.byEndpoint },
      lastCallAtIso: rec.lastCallAtIso,
    };
  }
}
