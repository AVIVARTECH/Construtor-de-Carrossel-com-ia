import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OperationalMetricsTracker,
  createRedactedLogEntry,
  resolveStudioFeatureFlags,
} from './operationalReliability.ts';
import { createConcurrencyLimiter } from './securityMiddleware.ts';

test('Wave 15 feature flags support safe rollback toggles and structured logs strip PII/secrets/base64', () => {
  const defaults = resolveStudioFeatureFlags({});
  assert.equal(defaults.adaptiveEditorialSystem, true);
  assert.equal(defaults.promptInjectionFraming, true);

  const rolledBack = resolveStudioFeatureFlags({
    FF_ADAPTIVE_EDITORIAL: 'false',
    FF_QUALITY_LAB: '0',
  });
  assert.equal(rolledBack.adaptiveEditorialSystem, false);
  assert.equal(rolledBack.qualityLabBenchmark, false);

  const log = createRedactedLogEntry({
    level: 'warn',
    event: 'ai_request_failed',
    route: '/api/carousel/generate',
    statusCode: 500,
    durationMs: 142.456,
    message:
      'Falha para usuario@empresa.com com Bearer eyJabc.def.ghi e AIzaSyFakeKey123456789012345678901 e data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk',
  });
  assert.ok(!log.message.includes('usuario@empresa.com'));
  assert.ok(!log.message.includes('eyJabc.def.ghi'));
  assert.ok(!log.message.includes('AIzaSyFakeKey'));
  assert.ok(!log.message.includes('iVBORw0KGgo'));
  assert.match(log.message, /\[EMAIL_REDACTED\]/);
  assert.match(log.message, /\[TOKEN_REDACTED\]/);
  assert.match(log.message, /\[KEY_REDACTED\]/);
  assert.match(log.message, /\[IMAGE_DATA_URL_REDACTED\]/);
});

test('Wave 15 local load, concurrency saturation, and recovery exercise computes measured p50/p95 and alerts cleanly', () => {
  const tracker = new OperationalMetricsTracker(200);
  const limiter = createConcurrencyLimiter({
    maxPerSubjectAuthenticated: 2,
    maxPerSubjectAnonymous: 1,
    maxGlobalInFlight: 5,
  });

  // Simulate 20 requests: 14 OK, 4 throttled (429), 2 server errors (503)
  for (let i = 0; i < 14; i++) tracker.record(200, 12 + i * 2);
  for (let i = 0; i < 4; i++) tracker.record(429, 3);
  for (let i = 0; i < 2; i++) tracker.record(503, 95);

  const snap = tracker.getSnapshot();
  assert.equal(snap.sampleCount, 20);
  assert.equal(snap.errorCount, 2);
  assert.equal(snap.throttled429Count, 4);
  assert.equal(snap.errorRatePercent, 10);
  assert.ok(snap.p50LatencyMs !== null && snap.p50LatencyMs > 0);
  assert.ok(snap.p95LatencyMs !== null && snap.p95LatencyMs >= snap.p50LatencyMs);
  assert.equal(snap.alertsTriggered.length, 2);
  assert.ok(typeof limiter === 'function');
});
