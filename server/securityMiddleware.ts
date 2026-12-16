import crypto from 'crypto';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from './firebaseTokenVerifier.ts';

/**
 * Applies defensive HTTP security headers compatible with AI Studio iframe previews.
 * Deliberately omits X-Frame-Options so authorized preview embedding remains functional.
 */
export function applySecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
}

function buildAllowedOrigins(extraOrigins: string[] = []): Set<string> {
  const allowed = new Set<string>();
  const envOrigins = [
    process.env.APP_URL,
    ...(process.env.ALLOWED_ORIGINS || '').split(','),
    ...extraOrigins,
  ];
  for (const raw of envOrigins) {
    const cleaned = (raw || '').trim().replace(/\/$/, '');
    if (cleaned) {
      try {
        const parsed = new URL(cleaned);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          allowed.add(parsed.origin);
        }
      } catch {
        // Ignore malformed origin entries
      }
    }
  }
  return allowed;
}

/**
 * Strict CORS middleware: never emits wildcard '*' with credentials.
 * Allows same-origin requests, configured APP_URL / ALLOWED_ORIGINS, and local dev origins.
 */
export function createCorsMiddleware(extraAllowedOrigins: string[] = []) {
  const configuredOrigins = buildAllowedOrigins(extraAllowedOrigins);

  return (req: Request, res: Response, next: NextFunction) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (!origin) {
      return next();
    }

    const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
      .toString()
      .split(',')[0]
      .trim();

    let isAllowed = false;
    try {
      const parsedOrigin = new URL(origin);
      const sameHost = Boolean(host) && parsedOrigin.host === host;
      const isLocalDev =
        process.env.NODE_ENV !== 'production' &&
        (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1');
      isAllowed = sameHost || isLocalDev || configuredOrigins.has(parsedOrigin.origin);
    } catch {
      isAllowed = false;
    }

    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With, X-Backend-Edge-Token'
      );
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
      return next();
    }

    if (req.method === 'OPTIONS') {
      return res.status(403).json({
        error: 'Origem não autorizada pela política de CORS.',
        code: 'CORS_ORIGIN_DENIED',
      });
    }

    return next();
  };
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare against dummy buffer of equal length to keep timing flat
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Service-to-service edge protection (Cloudflare Worker -> Express Backend).
 * Strictly separated from user identity tokens (Authorization: Bearer).
 * - Inactive when BACKEND_EDGE_TOKEN is unset (preserving local & AI Studio preview).
 * - Enforced via timing-safe verification on X-Backend-Edge-Token when configured.
 */
export function createEdgeTokenMiddleware(configuredSecretOverride?: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const expectedSecret = (
      configuredSecretOverride !== undefined
        ? configuredSecretOverride
        : process.env.BACKEND_EDGE_TOKEN || ''
    ).trim();

    if (!expectedSecret) {
      return next();
    }

    // Keep /api/health accessible for platform health probes
    if (req.path === '/health' || req.originalUrl === '/api/health') {
      return next();
    }

    const providedRaw = req.headers['x-backend-edge-token'];
    const provided = typeof providedRaw === 'string' ? providedRaw.trim() : '';

    if (!provided || !timingSafeStringEqual(provided, expectedSecret)) {
      return res.status(403).json({
        error: 'Acesso direto bloqueado: credencial de borda (edge) ausente ou inválida.',
        code: 'EDGE_TOKEN_INVALID',
      });
    }

    return next();
  };
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequestsAuthenticated: number;
  maxRequestsAnonymous: number;
  bucketName: string;
}

interface RateBucketEntry {
  timestamps: number[];
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * Sliding-window rate limiter keyed by verified Firebase UID (or IP for anonymous requests).
 * Automatically prunes stale buckets so memory stays bounded.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, RateBucketEntry>();
  const MAX_TRACKED_KEYS = 2000;

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const isAuthed = Boolean(req.authUser?.uid);
    const key = isAuthed
      ? `${options.bucketName}:uid:${req.authUser!.uid}`
      : `${options.bucketName}:ip:${extractClientIp(req)}`;
    const limit = isAuthed ? options.maxRequestsAuthenticated : options.maxRequestsAnonymous;

    let entry = buckets.get(key);
    if (!entry) {
      if (buckets.size >= MAX_TRACKED_KEYS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey) buckets.delete(oldestKey);
      }
      entry = { timestamps: [] };
      buckets.set(key, entry);
    }

    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limit - entry.timestamps.length)));

    if (entry.timestamps.length >= limit) {
      const oldestActive = entry.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldestActive + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `Limite temporário de requisições atingido. Aguarde ${retryAfterSec}s e tente novamente.`,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSec,
      });
    }

    entry.timestamps.push(now);
    return next();
  };
}

export interface ConcurrencyLimiterOptions {
  maxPerSubjectAuthenticated: number;
  maxPerSubjectAnonymous: number;
  maxGlobalInFlight: number;
}

/**
 * Phase 10 Concurrency Guard: caps simultaneous in-flight AI requests per subject (UID/IP)
 * and globally so concurrent bursts cannot exhaust server memory or Gemini quota.
 */
export function createConcurrencyLimiter(options: ConcurrencyLimiterOptions) {
  const activeBySubject = new Map<string, number>();
  let globalActive = 0;

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const isAuthed = Boolean(req.authUser?.uid);
    const subjectKey = isAuthed
      ? `uid:${req.authUser!.uid}`
      : `ip:${extractClientIp(req)}`;
    const subjectLimit = isAuthed
      ? options.maxPerSubjectAuthenticated
      : options.maxPerSubjectAnonymous;
    const currentForSubject = activeBySubject.get(subjectKey) ?? 0;

    if (globalActive >= options.maxGlobalInFlight || currentForSubject >= subjectLimit) {
      res.setHeader('Retry-After', '2');
      return res.status(429).json({
        error: 'Muitas operações de IA simultâneas em andamento. Aguarde alguns segundos e tente novamente.',
        code: 'CONCURRENCY_LIMIT_EXCEEDED',
      });
    }

    globalActive += 1;
    activeBySubject.set(subjectKey, currentForSubject + 1);

    let released = false;
    const releaseOnce = () => {
      if (released) return;
      released = true;
      globalActive = Math.max(0, globalActive - 1);
      const nextCount = (activeBySubject.get(subjectKey) ?? 1) - 1;
      if (nextCount <= 0) {
        activeBySubject.delete(subjectKey);
      } else {
        activeBySubject.set(subjectKey, nextCount);
      }
    };

    res.on('finish', releaseOnce);
    res.on('close', releaseOnce);
    return next();
  };
}

/**
 * Safely resolves a filename strictly inside baseDir using path.resolve + trailing path.sep boundary check.
 */
export function safeResolveConfinementPath(baseDir: string, filename: string): string | null {
  if (!filename || typeof filename !== 'string') return null;
  if (filename.includes('\0') || filename.includes('/') || filename.includes('\\')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

/**
 * Global Express JSON error handler: converts malformed JSON, oversized payloads,
 * and unexpected route errors into clean JSON without leaking stack traces or secrets.
 */
export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const errorObj = err as { status?: number; type?: string; message?: string };
  if (errorObj?.type === 'entity.too.large' || errorObj?.status === 413) {
    res.status(413).json({
      error: 'O tamanho da requisição excede o limite permitido pelo servidor.',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  if (err instanceof SyntaxError && errorObj?.status === 400) {
    res.status(400).json({
      error: 'Corpo JSON inválido na requisição.',
      code: 'INVALID_JSON',
    });
    return;
  }

  console.error('[Server Error]', errorObj?.message || 'Unexpected error');
  res.status(500).json({
    error: 'Erro interno temporário no servidor. Tente novamente em instantes.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
