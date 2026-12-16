export interface StudioFeatureFlags {
  adaptiveEditorialSystem: boolean;
  qualityLabBenchmark: boolean;
  workspaceCollaborationLocal: boolean;
  promptInjectionFraming: boolean;
  strictAiCostUnitBudget: boolean;
}

/**
 * Wave 15 — Environment-driven feature flags with instant safe rollback via process.env.
 */
export function resolveStudioFeatureFlags(env: Record<string, string | undefined> = process.env): StudioFeatureFlags {
  const boolFlag = (key: string, defaultVal: boolean): boolean => {
    const raw = env[key]?.trim().toLowerCase();
    if (!raw) return defaultVal;
    if (raw === 'false' || raw === '0' || raw === 'off') return false;
    if (raw === 'true' || raw === '1' || raw === 'on') return true;
    return defaultVal;
  };

  return {
    adaptiveEditorialSystem: boolFlag('FF_ADAPTIVE_EDITORIAL', true),
    qualityLabBenchmark: boolFlag('FF_QUALITY_LAB', true),
    workspaceCollaborationLocal: boolFlag('FF_WORKSPACE_COLLAB', true),
    promptInjectionFraming: boolFlag('FF_PROMPT_INJECTION_FRAMING', true),
    strictAiCostUnitBudget: boolFlag('FF_STRICT_AI_COST_BUDGET', true),
  };
}

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const BEARER_REGEX = /Bearer\s+[A-Za-z0-9\-_.]+/gi;
const API_KEY_REGEX = /(?:AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z]{16,})/g;
const DATA_URL_REGEX = /data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]{32,}/g;

/**
 * Wave 15 — PII- and secret-safe structured log sanitizer.
 * Strips email addresses, Bearer tokens, API keys, and heavy base64 image payloads before logging.
 */
export function sanitizeLogValue(value: unknown): string {
  const raw = typeof value === 'string' ? value : JSON.stringify(value ?? '');
  return raw
    .replace(EMAIL_REGEX, '[EMAIL_REDACTED]')
    .replace(BEARER_REGEX, 'Bearer [TOKEN_REDACTED]')
    .replace(API_KEY_REGEX, '[KEY_REDACTED]')
    .replace(DATA_URL_REGEX, '[IMAGE_DATA_URL_REDACTED]')
    .slice(0, 800);
}

export interface RedactedStructuredLog {
  timestampIso: string;
  level: 'info' | 'warn' | 'error';
  event: string;
  route?: string;
  statusCode?: number;
  durationMs?: number;
  message: string;
}

export function createRedactedLogEntry(input: {
  level: 'info' | 'warn' | 'error';
  event: string;
  route?: string;
  statusCode?: number;
  durationMs?: number;
  message: string;
}): RedactedStructuredLog {
  return {
    timestampIso: new Date().toISOString(),
    level: input.level,
    event: input.event.slice(0, 80),
    route: input.route,
    statusCode: input.statusCode,
    durationMs: typeof input.durationMs === 'number' ? Number(input.durationMs.toFixed(2)) : undefined,
    message: sanitizeLogValue(input.message),
  };
}

export interface OperationalMetricsSnapshot {
  sampleCount: number;
  errorCount: number;
  throttled429Count: number;
  errorRatePercent: number;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
  alertsTriggered: string[];
  measurementNote: string;
}

/**
 * Wave 15 — Observed-measurement operational metrics collector (p50/p95 latency, error rate,
 * 429 throttle rate). Computes alerts solely from real observed samples — never hardcoded fake SLAs.
 */
export class OperationalMetricsTracker {
  private readonly latenciesMs: number[] = [];
  private totalCount = 0;
  private errorCount = 0;
  private throttled429Count = 0;
  private readonly maxWindowSize: number;

  constructor(maxWindowSize = 500) {
    this.maxWindowSize = Math.max(20, maxWindowSize);
  }

  record(statusCode: number, durationMs: number): void {
    this.totalCount += 1;
    if (statusCode >= 500) this.errorCount += 1;
    if (statusCode === 429) this.throttled429Count += 1;
    if (this.latenciesMs.length >= this.maxWindowSize) {
      this.latenciesMs.shift();
    }
    this.latenciesMs.push(Math.max(0, durationMs));
  }

  private percentile(sorted: number[], pct: number): number | null {
    if (sorted.length === 0) return null;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
    return Number(sorted[idx].toFixed(2));
  }

  getSnapshot(): OperationalMetricsSnapshot {
    const sorted = [...this.latenciesMs].sort((a, b) => a - b);
    const p50 = this.percentile(sorted, 50);
    const p95 = this.percentile(sorted, 95);
    const errorRatePercent =
      this.totalCount > 0 ? Number(((this.errorCount / this.totalCount) * 100).toFixed(2)) : 0;

    const alertsTriggered: string[] = [];
    if (this.totalCount >= 10 && errorRatePercent >= 5) {
      alertsTriggered.push(`Taxa de erro 5xx elevada: ${errorRatePercent}% em ${this.totalCount} requisições.`);
    }
    if (this.totalCount >= 10 && this.throttled429Count / this.totalCount >= 0.2) {
      alertsTriggered.push(`Saturação de limites (429): ${this.throttled429Count}/${this.totalCount} requisições.`);
    }

    return {
      sampleCount: this.totalCount,
      errorCount: this.errorCount,
      throttled429Count: this.throttled429Count,
      errorRatePercent,
      p50LatencyMs: p50,
      p95LatencyMs: p95,
      alertsTriggered,
      measurementNote:
        this.totalCount < 10
          ? 'Amostra operacional ainda pequena (< 10 requisições); limites de alerta dependem de volume observado.'
          : 'Percentis e alertas calculados a partir das medições reais desta instância.',
    };
  }
}
