import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

import {
  createAiAccessPolicyMiddleware,
  createAttachFirebaseIdentityMiddleware,
  requireAuthenticatedUser,
  requirePermission,
  TokenVerificationError,
  verifyFirebaseIdToken,
  type AuthenticatedRequest,
} from './firebaseTokenVerifier.ts';
import {
  applySecurityHeaders,
  createConcurrencyLimiter,
  createCorsMiddleware,
  createEdgeTokenMiddleware,
  createRateLimiter,
  globalErrorHandler,
  safeResolveConfinementPath,
} from './securityMiddleware.ts';
import { AiUsageTracker, getEndpointCostUnits } from './usageTracker.ts';
import {
  AI_ENDPOINT_PATHS,
  API_ROUTE_MANIFEST,
  MULTIMODAL_AI_PATHS,
} from './routeManifest.ts';

const TEST_PROJECT_ID = 'maestro-test-project';
const TEST_KID = 'test-key-1';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function toBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function signTestJwt(
  payloadOverrides: Record<string, unknown> = {},
  headerOverrides: Record<string, unknown> = {}
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT', kid: TEST_KID, ...headerOverrides };
  const payload = {
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
    aud: TEST_PROJECT_ID,
    auth_time: now - 30,
    user_id: 'user_abc_123',
    sub: 'user_abc_123',
    iat: now - 30,
    exp: now + 3600,
    email: 'creator@example.com',
    email_verified: true,
    name: 'Maestro Creator',
    firebase: { sign_in_provider: 'google.com' },
    ...payloadOverrides,
  };
  const headerSeg = toBase64Url(JSON.stringify(header));
  const payloadSeg = toBase64Url(JSON.stringify(payload));
  const signingInput = `${headerSeg}.${payloadSeg}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(signingInput, 'utf8'), privateKey);
  return `${signingInput}.${toBase64Url(sig)}`;
}

async function httpRequest(
  port: number,
  method: string,
  reqPath: string,
  options: { headers?: Record<string, string>; body?: string } = {}
): Promise<{ status: number; headers: http.IncomingHttpHeaders; text: string; json: any }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: options.headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json: any = null;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode || 0, headers: res.headers, text, json });
        });
      }
    );
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

test('verifyFirebaseIdToken validates real RS256 signed JWT and rejects expired/tampered/wrong-aud/alg-none tokens', async () => {
  const keys = { [TEST_KID]: publicKey };

  // 1. Valid token
  const validToken = signTestJwt();
  const verified = await verifyFirebaseIdToken(validToken, {
    projectId: TEST_PROJECT_ID,
    publicKeys: keys,
  });
  assert.equal(verified.uid, 'user_abc_123');
  assert.equal(verified.email, 'creator@example.com');
  assert.equal(verified.emailVerified, true);
  assert.equal(verified.role, 'verified_creator');
  assert.ok(verified.permissions.includes('ai:generate'));
  assert.ok(verified.permissions.includes('account:manage'));

  // 2. Expired token
  const expiredToken = signTestJwt({ exp: Math.floor(Date.now() / 1000) - 300 });
  await assert.rejects(
    verifyFirebaseIdToken(expiredToken, { projectId: TEST_PROJECT_ID, publicKeys: keys }),
    (err: unknown) =>
      err instanceof TokenVerificationError && err.code === 'AUTH_TOKEN_EXPIRED'
  );

  // 3. Wrong audience
  const wrongAudToken = signTestJwt({ aud: 'other-project-id' });
  await assert.rejects(
    verifyFirebaseIdToken(wrongAudToken, { projectId: TEST_PROJECT_ID, publicKeys: keys }),
    (err: unknown) =>
      err instanceof TokenVerificationError && err.code === 'AUTH_TOKEN_CLAIMS'
  );

  // 4. Wrong issuer
  const wrongIssToken = signTestJwt({ iss: 'https://evil.example.com/fake' });
  await assert.rejects(
    verifyFirebaseIdToken(wrongIssToken, { projectId: TEST_PROJECT_ID, publicKeys: keys }),
    (err: unknown) =>
      err instanceof TokenVerificationError && err.code === 'AUTH_TOKEN_CLAIMS'
  );

  // 5. Tampered payload (signature mismatch)
  const parts = validToken.split('.');
  const tamperedPayload = toBase64Url(
    JSON.stringify({
      iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
      aud: TEST_PROJECT_ID,
      sub: 'admin_hijack',
      iat: Math.floor(Date.now() / 1000) - 10,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  );
  await assert.rejects(
    verifyFirebaseIdToken(`${parts[0]}.${tamperedPayload}.${parts[2]}`, {
      projectId: TEST_PROJECT_ID,
      publicKeys: keys,
    }),
    (err: unknown) =>
      err instanceof TokenVerificationError && err.code === 'AUTH_TOKEN_SIGNATURE'
  );

  // 6. Algorithm downgrade attack ("alg": "none")
  const algNoneToken = signTestJwt({}, { alg: 'none' });
  await assert.rejects(
    verifyFirebaseIdToken(algNoneToken, { projectId: TEST_PROJECT_ID, publicKeys: keys }),
    (err: unknown) =>
      err instanceof TokenVerificationError && err.code === 'AUTH_TOKEN_ALGORITHM'
  );

  // 7. Path-traversal UID injection in sub
  const badSubToken = signTestJwt({ sub: '../admin' });
  await assert.rejects(
    verifyFirebaseIdToken(badSubToken, { projectId: TEST_PROJECT_ID, publicKeys: keys }),
    (err: unknown) =>
      err instanceof TokenVerificationError && err.code === 'AUTH_TOKEN_CLAIMS'
  );
});

test('safeResolveConfinementPath prevents directory traversal and confines filenames to baseDir', () => {
  const baseDir = path.resolve('/tmp/maestro-downloads');
  assert.equal(safeResolveConfinementPath(baseDir, '../../etc/passwd'), null);
  assert.equal(safeResolveConfinementPath(baseDir, '../server.ts'), null);
  assert.equal(safeResolveConfinementPath(baseDir, 'sub/file.zip'), null);
  assert.equal(safeResolveConfinementPath(baseDir, 'file\0.zip'), null);
  assert.equal(
    safeResolveConfinementPath(baseDir, 'carrossel-ia-build-html.zip'),
    path.join(baseDir, 'carrossel-ia-build-html.zip')
  );
});

test('HTTP Integration: Auth, RBAC, Cloudflare Edge Token, Rate Limiting, Usage Tracking, and Safe JSON Errors', async () => {
  const keys = { [TEST_KID]: publicKey };
  const usageTracker = new AiUsageTracker({
    authenticatedDailyLimit: 5,
    anonymousDailyLimit: 2,
  });

  const app = express();
  app.disable('x-powered-by');
  app.use(applySecurityHeaders);
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', createCorsMiddleware(['https://trusted.maestrostudio.ai']));
  app.use('/api', createEdgeTokenMiddleware('super-secret-edge-token'));
  app.use(
    '/api',
    createAttachFirebaseIdentityMiddleware({ projectId: TEST_PROJECT_ID, publicKeys: keys })
  );

  const strictRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequestsAuthenticated: 2,
    maxRequestsAnonymous: 1,
    bucketName: 'test-ai',
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.get(
    '/api/auth/me',
    requireAuthenticatedUser(),
    requirePermission('account:read'),
    (req: AuthenticatedRequest, res) => {
      res.json({ uid: req.authUser!.uid, role: req.authUser!.role });
    }
  );

  app.post(
    '/api/account/manage-test',
    requireAuthenticatedUser(),
    requirePermission('account:manage'),
    (_req, res) => res.json({ managed: true })
  );

  app.post(
    '/api/account/verified-only-test',
    requireAuthenticatedUser({ requireEmailVerified: true }),
    (_req, res) => res.json({ verifiedOnly: true })
  );

  app.post(
    '/api/ai/strict-test',
    createAiAccessPolicyMiddleware(true),
    strictRateLimiter,
    (req: AuthenticatedRequest, res) => {
      const result = usageTracker.recordCall(`uid:${req.authUser!.uid}`, '/api/ai/strict-test', true);
      res.json({ ok: true, usage: result.snapshot });
    }
  );

  app.use('/api', globalErrorHandler);

  const server = await new Promise<http.Server>((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  const port = (server.address() as { port: number }).port;

  try {
    // 1. /api/health remains open for health probes even with edge token enabled, with security headers
    const healthRes = await httpRequest(port, 'GET', '/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers['x-content-type-options'], 'nosniff');
    assert.equal(healthRes.headers['x-powered-by'], undefined);

    // 2. Missing Cloudflare edge token -> 403
    const noEdgeRes = await httpRequest(port, 'GET', '/api/auth/me');
    assert.equal(noEdgeRes.status, 403);
    assert.equal(noEdgeRes.json?.code, 'EDGE_TOKEN_INVALID');

    // 3. Valid edge token, missing user Bearer token -> 401
    const noAuthRes = await httpRequest(port, 'GET', '/api/auth/me', {
      headers: { 'X-Backend-Edge-Token': 'super-secret-edge-token' },
    });
    assert.equal(noAuthRes.status, 401);
    assert.equal(noAuthRes.json?.code, 'AUTH_REQUIRED');

    // 4. Invalid Bearer token -> 401
    const badAuthRes = await httpRequest(port, 'GET', '/api/auth/me', {
      headers: {
        'X-Backend-Edge-Token': 'super-secret-edge-token',
        Authorization: 'Bearer invalid.jwt.token',
      },
    });
    assert.equal(badAuthRes.status, 401);

    // 5. Valid verified user token -> 200 with exact server-verified UID
    const validToken = signTestJwt({ sub: 'uid_verified_01', email_verified: true });
    const meRes = await httpRequest(port, 'GET', '/api/auth/me', {
      headers: {
        'X-Backend-Edge-Token': 'super-secret-edge-token',
        Authorization: `Bearer ${validToken}`,
      },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json?.uid, 'uid_verified_01');
    assert.equal(meRes.json?.role, 'verified_creator');

    // 6. Unverified email user lacks account:manage permission -> 403
    const unverifiedToken = signTestJwt({ sub: 'uid_unverified_02', email_verified: false });
    const forbiddenRes = await httpRequest(port, 'POST', '/api/account/manage-test', {
      headers: {
        'X-Backend-Edge-Token': 'super-secret-edge-token',
        Authorization: `Bearer ${unverifiedToken}`,
      },
    });
    assert.equal(forbiddenRes.status, 403);
    assert.equal(forbiddenRes.json?.code, 'FORBIDDEN_PERMISSION');

    // 6b. Unverified email user blocked by requireEmailVerified guard -> 403; verified user -> 200
    const unverifiedOnlyRes = await httpRequest(port, 'POST', '/api/account/verified-only-test', {
      headers: {
        'X-Backend-Edge-Token': 'super-secret-edge-token',
        Authorization: `Bearer ${unverifiedToken}`,
      },
    });
    assert.equal(unverifiedOnlyRes.status, 403);
    assert.equal(unverifiedOnlyRes.json?.code, 'EMAIL_VERIFICATION_REQUIRED');

    const verifiedOnlyRes = await httpRequest(port, 'POST', '/api/account/verified-only-test', {
      headers: {
        'X-Backend-Edge-Token': 'super-secret-edge-token',
        Authorization: `Bearer ${validToken}`,
      },
    });
    assert.equal(verifiedOnlyRes.status, 200);
    assert.equal(verifiedOnlyRes.json?.verifiedOnly, true);

    // 7. Strict AI endpoint: 2 requests succeed, 3rd hits sliding-window 429 rate limit
    const aiHeaders = {
      'X-Backend-Edge-Token': 'super-secret-edge-token',
      Authorization: `Bearer ${validToken}`,
      'Content-Type': 'application/json',
    };
    const ai1 = await httpRequest(port, 'POST', '/api/ai/strict-test', {
      headers: aiHeaders,
      body: JSON.stringify({ prompt: 'test 1' }),
    });
    assert.equal(ai1.status, 200);
    assert.equal(ai1.json?.usage?.totalCalls, 1);

    const ai2 = await httpRequest(port, 'POST', '/api/ai/strict-test', {
      headers: aiHeaders,
      body: JSON.stringify({ prompt: 'test 2' }),
    });
    assert.equal(ai2.status, 200);
    assert.equal(ai2.json?.usage?.totalCalls, 2);

    const ai3 = await httpRequest(port, 'POST', '/api/ai/strict-test', {
      headers: aiHeaders,
      body: JSON.stringify({ prompt: 'test 3' }),
    });
    assert.equal(ai3.status, 429);
    assert.equal(ai3.json?.code, 'RATE_LIMIT_EXCEEDED');
    assert.ok(Number(ai3.headers['retry-after']) >= 1);

    // 8. Malformed JSON -> clean JSON 400 (no HTML stack trace)
    const badJsonRes = await httpRequest(port, 'POST', '/api/ai/strict-test', {
      headers: aiHeaders,
      body: '{invalid-json',
    });
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonRes.json?.code, 'INVALID_JSON');

    // 9. Untrusted CORS preflight denied (never wildcard '*')
    const badCorsRes = await httpRequest(port, 'OPTIONS', '/api/auth/me', {
      headers: { Origin: 'https://evil-attacker.example' },
    });
    assert.equal(badCorsRes.status, 403);
    assert.equal(badCorsRes.headers['access-control-allow-origin'], undefined);

    // 10. Trusted CORS preflight returns exact origin (not '*')
    const okCorsRes = await httpRequest(port, 'OPTIONS', '/api/auth/me', {
      headers: { Origin: 'https://trusted.maestrostudio.ai' },
    });
    assert.equal(okCorsRes.status, 204);
    assert.equal(
      okCorsRes.headers['access-control-allow-origin'],
      'https://trusted.maestrostudio.ai'
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('AiUsageTracker persists daily counters atomically to disk and supports refundCall on rejected 400 requests', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maestro-usage-test-'));
  const statePath = path.join(tmpDir, 'usage-state.json');
  try {
    const trackerA = new AiUsageTracker({
      authenticatedDailyLimit: 10,
      anonymousDailyLimit: 3,
      storageFilePath: statePath,
    });

    const first = trackerA.recordCall('uid:user_persist', '/api/carousel/generate', true);
    assert.equal(first.allowed, true);
    assert.equal(first.snapshot.totalCalls, 1);

    const second = trackerA.recordCall('uid:user_persist', '/api/copilot/ask', true);
    assert.equal(second.snapshot.totalCalls, 2);

    // Refund the second call (simulating a 400 validation failure)
    trackerA.refundCall('uid:user_persist', '/api/copilot/ask');
    assert.equal(trackerA.getSnapshot('uid:user_persist', true).totalCalls, 1);

    // Simulate process restart by constructing a new tracker pointed at the same file
    const trackerB = new AiUsageTracker({
      authenticatedDailyLimit: 10,
      anonymousDailyLimit: 3,
      storageFilePath: statePath,
    });
    const restored = trackerB.getSnapshot('uid:user_persist', true);
    assert.equal(restored.totalCalls, 1);
    assert.equal(restored.byEndpoint['/api/carousel/generate'], 1);
    assert.equal(restored.byEndpoint['/api/copilot/ask'], undefined);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('API_ROUTE_MANIFEST stays synchronized with every /api/* handler in server.ts', () => {
  const serverCode = fs.readFileSync(path.resolve('server.ts'), 'utf8');
  assert.equal(API_ROUTE_MANIFEST.length, 19);
  assert.equal(AI_ENDPOINT_PATHS.length, 14);
  assert.equal(MULTIMODAL_AI_PATHS.length, 7);

  for (const route of API_ROUTE_MANIFEST) {
    const methodLower = route.method.toLowerCase();
    const pattern = new RegExp(`app\\.${methodLower}\\(\\s*['"]${route.path.replace(/\//g, '\\/')}['"]`);
    assert.ok(
      pattern.test(serverCode),
      `Route ${route.method} ${route.path} declared in routeManifest.ts was not found in server.ts`
    );
  }
});

test('Phase 10: weighted cost units cap heavy AI routes and concurrency limiter blocks excessive parallel bursts cleanly', async () => {
  assert.ok(getEndpointCostUnits('/api/carousel/optimize') > getEndpointCostUnits('/api/copilot/suggest'));
  assert.ok(getEndpointCostUnits('/api/copilot/ask', 90_000) > getEndpointCostUnits('/api/copilot/ask', 500));

  const tracker = new AiUsageTracker({
    authenticatedDailyLimit: 50,
    authenticatedDailyCostUnitLimit: 8,
  });
  const r1 = tracker.recordCall('uid:cost_user', '/api/carousel/optimize', true); // 5 units
  assert.equal(r1.allowed, true);
  assert.equal(r1.snapshot.totalCostUnits, 5);
  // Second optimize (5 + 5 = 10 > 8) must be blocked by cost-unit budget even though totalCalls < 50
  const r2 = tracker.recordCall('uid:cost_user', '/api/carousel/optimize', true);
  assert.equal(r2.allowed, false);
  // Lightweight call (1 unit, 5 + 1 = 6 <= 8) still succeeds
  const r3 = tracker.recordCall('uid:cost_user', '/api/copilot/suggest', true);
  assert.equal(r3.allowed, true);

  // Concurrency limiter HTTP integration test
  const app = express();
  app.use(
    '/api/slow',
    createConcurrencyLimiter({
      maxPerSubjectAuthenticated: 1,
      maxPerSubjectAnonymous: 1,
      maxGlobalInFlight: 5,
    })
  );
  let releaseFirst!: () => void;
  const firstStarted = new Promise<void>((resolve) => {
    app.get('/api/slow', async (_req, res) => {
      resolve();
      await new Promise<void>((r) => {
        releaseFirst = r;
      });
      res.json({ ok: true });
    });
  });

  const srv = await new Promise<http.Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (srv.address() as { port: number }).port;
  try {
    const req1Promise = httpRequest(port, 'GET', '/api/slow');
    await firstStarted;
    const req2 = await httpRequest(port, 'GET', '/api/slow');
    assert.equal(req2.status, 429);
    assert.equal(req2.json?.code, 'CONCURRENCY_LIMIT_EXCEEDED');
    releaseFirst();
    const req1 = await req1Promise;
    assert.equal(req1.status, 200);
  } finally {
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  }
});
