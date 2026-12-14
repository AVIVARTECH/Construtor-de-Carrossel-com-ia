import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export type StudioPermission =
  | 'ai:generate'
  | 'account:read'
  | 'account:manage'
  | 'usage:read'
  | 'package:download';

export type StudioRole = 'creator' | 'verified_creator';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
  signInProvider: string | null;
  role: StudioRole;
  permissions: StudioPermission[];
  authTime: number;
  issuedAt: number;
  expiresAt: number;
}

export interface AuthenticatedRequest extends Request {
  authUser?: VerifiedFirebaseUser | null;
}

interface CertCacheState {
  certs: Record<string, string>;
  expiresAtMs: number;
}

let certCache: CertCacheState = {
  certs: {},
  expiresAtMs: 0,
};

let cachedProjectId: string | null = null;

export function getConfiguredFirebaseProjectId(): string | null {
  if (cachedProjectId !== null) return cachedProjectId || null;

  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PROJECT_ID.trim()) {
    cachedProjectId = process.env.FIREBASE_PROJECT_ID.trim();
    return cachedProjectId;
  }

  try {
    const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
      if (raw.projectId && raw.projectId !== 'remixed-project-id') {
        cachedProjectId = raw.projectId.trim();
        return cachedProjectId;
      }
    }
  } catch {
    // Fallback to null if config file cannot be parsed
  }

  cachedProjectId = '';
  return null;
}

function decodeBase64UrlToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

function decodeBase64UrlJson<T = Record<string, unknown>>(segment: string): T {
  const buf = decodeBase64UrlToBuffer(segment);
  return JSON.parse(buf.toString('utf8')) as T;
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 60 ? Math.min(parsed, 24 * 3600) : 3600;
}

export async function fetchFirebasePublicCerts(
  forceRefresh = false
): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache.expiresAtMs > now && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch Firebase public keys (HTTP ${response.status})`);
    }
    const certs = (await response.json()) as Record<string, string>;
    const maxAgeSecs = parseMaxAgeSeconds(response.headers.get('cache-control'));
    certCache = {
      certs,
      expiresAtMs: now + maxAgeSecs * 1000,
    };
    return certs;
  } finally {
    clearTimeout(timeout);
  }
}

export interface VerifyTokenOptions {
  projectId?: string;
  nowSeconds?: number;
  clockSkewSeconds?: number;
  publicKeys?: Record<string, string>;
}

export class TokenVerificationError extends Error {
  readonly code:
    | 'AUTH_TOKEN_MALFORMED'
    | 'AUTH_TOKEN_ALGORITHM'
    | 'AUTH_TOKEN_KEY_NOT_FOUND'
    | 'AUTH_TOKEN_SIGNATURE'
    | 'AUTH_TOKEN_EXPIRED'
    | 'AUTH_TOKEN_CLAIMS'
    | 'AUTH_CONFIG_MISSING';

  constructor(code: TokenVerificationError['code'], message: string) {
    super(message);
    this.name = 'TokenVerificationError';
    this.code = code;
  }
}

export function derivePermissionsForUser(emailVerified: boolean): {
  role: StudioRole;
  permissions: StudioPermission[];
} {
  if (emailVerified) {
    return {
      role: 'verified_creator',
      permissions: [
        'ai:generate',
        'account:read',
        'account:manage',
        'usage:read',
        'package:download',
      ],
    };
  }
  return {
    role: 'creator',
    permissions: ['ai:generate', 'account:read', 'usage:read'],
  };
}

/**
 * Cryptographically verifies a Firebase ID Token (RS256) using Google's official public X.509 certificates.
 * Works across both Google-hosted Starter Tier and User-owned Firebase projects without requiring IAM roles.
 */
export async function verifyFirebaseIdToken(
  rawToken: string,
  options: VerifyTokenOptions = {}
): Promise<VerifiedFirebaseUser> {
  const projectId = options.projectId ?? getConfiguredFirebaseProjectId();
  if (!projectId) {
    throw new TokenVerificationError(
      'AUTH_CONFIG_MISSING',
      'Firebase projectId não configurado no servidor.'
    );
  }

  const trimmed = rawToken.trim();
  const segments = trimmed.split('.');
  if (segments.length !== 3 || segments.some((s) => s.length === 0)) {
    throw new TokenVerificationError('AUTH_TOKEN_MALFORMED', 'Token de autenticação malformado.');
  }

  const [headerSeg, payloadSeg, signatureSeg] = segments;

  let header: { alg?: string; kid?: string; typ?: string };
  let payload: Record<string, unknown>;
  try {
    header = decodeBase64UrlJson(headerSeg);
    payload = decodeBase64UrlJson(payloadSeg);
  } catch {
    throw new TokenVerificationError(
      'AUTH_TOKEN_MALFORMED',
      'Não foi possível decodificar o cabeçalho ou payload do token.'
    );
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.trim() === '') {
    throw new TokenVerificationError(
      'AUTH_TOKEN_ALGORITHM',
      'Algoritmo ou identificador de chave do token inválido.'
    );
  }

  let certPem: string | undefined;
  if (options.publicKeys) {
    certPem = options.publicKeys[header.kid];
  } else {
    const certs = await fetchFirebasePublicCerts(false);
    certPem = certs[header.kid];
    if (!certPem) {
      const refreshedCerts = await fetchFirebasePublicCerts(true);
      certPem = refreshedCerts[header.kid];
    }
  }

  if (!certPem) {
    throw new TokenVerificationError(
      'AUTH_TOKEN_KEY_NOT_FOUND',
      'Chave pública correspondente ao token não encontrada.'
    );
  }

  const signingInput = Buffer.from(`${headerSeg}.${payloadSeg}`, 'utf8');
  const signature = decodeBase64UrlToBuffer(signatureSeg);
  let validSignature = false;
  try {
    validSignature = crypto.verify('RSA-SHA256', signingInput, certPem, signature);
  } catch {
    validSignature = false;
  }

  if (!validSignature) {
    throw new TokenVerificationError(
      'AUTH_TOKEN_SIGNATURE',
      'Assinatura criptográfica do token inválida.'
    );
  }

  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const skew = options.clockSkewSeconds ?? 60;

  const exp = Number(payload.exp);
  const iat = Number(payload.iat);
  const authTime = Number(payload.auth_time ?? iat);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (!Number.isFinite(exp) || exp <= now - skew) {
    throw new TokenVerificationError(
      'AUTH_TOKEN_EXPIRED',
      'Sessão expirada. Renove o login para continuar.'
    );
  }

  if (!Number.isFinite(iat) || iat > now + skew) {
    throw new TokenVerificationError('AUTH_TOKEN_CLAIMS', 'Timestamp de emissão (iat) inválido.');
  }

  if (!Number.isFinite(authTime) || authTime > now + skew) {
    throw new TokenVerificationError(
      'AUTH_TOKEN_CLAIMS',
      'Timestamp de autenticação (auth_time) inválido.'
    );
  }

  if (payload.aud !== projectId) {
    throw new TokenVerificationError(
      'AUTH_TOKEN_CLAIMS',
      'Audiência (aud) do token não pertence a este projeto Firebase.'
    );
  }

  if (payload.iss !== expectedIssuer) {
    throw new TokenVerificationError('AUTH_TOKEN_CLAIMS', 'Emissor (iss) do token inválido.');
  }

  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!sub || sub.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(sub)) {
    throw new TokenVerificationError('AUTH_TOKEN_CLAIMS', 'UID (sub) do token inválido.');
  }

  const emailVerified = Boolean(payload.email_verified);
  const firebaseClaim =
    typeof payload.firebase === 'object' && payload.firebase !== null
      ? (payload.firebase as { sign_in_provider?: string })
      : null;

  const { role, permissions } = derivePermissionsForUser(emailVerified);

  return {
    uid: sub,
    email: typeof payload.email === 'string' ? payload.email : null,
    emailVerified,
    name: typeof payload.name === 'string' ? payload.name : null,
    picture: typeof payload.picture === 'string' ? payload.picture : null,
    signInProvider: firebaseClaim?.sign_in_provider ?? null,
    role,
    permissions,
    authTime,
    issuedAt: iat,
    expiresAt: exp,
  };
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader.trim());
  return match ? match[1] : null;
}

/**
 * Middleware: inspects Authorization: Bearer <idToken>.
 * - If absent: sets req.authUser = null and continues (route-level guards decide whether auth is required).
 * - If present & valid: sets req.authUser to cryptographically verified claims.
 * - If present & invalid/expired: immediately rejects with 401 Unauthorized.
 */
export function createAttachFirebaseIdentityMiddleware(options: VerifyTokenOptions = {}) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      req.authUser = null;
      return next();
    }

    try {
      req.authUser = await verifyFirebaseIdToken(token, options);
      return next();
    } catch (error) {
      const code =
        error instanceof TokenVerificationError ? error.code : 'AUTH_TOKEN_INVALID';
      const message =
        error instanceof TokenVerificationError
          ? error.message
          : 'Credencial de autenticação inválida ou expirada.';
      return res.status(401).json({
        error: message,
        code,
      });
    }
  };
}

/**
 * Middleware: enforces authenticated user identity on protected endpoints.
 */
export function requireAuthenticatedUser(opts: { requireEmailVerified?: boolean } = {}) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({
        error: 'Autenticação obrigatória para acessar este recurso.',
        code: 'AUTH_REQUIRED',
      });
    }
    if (opts.requireEmailVerified && !req.authUser.emailVerified) {
      return res.status(403).json({
        error: 'Verifique seu endereço de e-mail para utilizar este recurso.',
        code: 'EMAIL_VERIFICATION_REQUIRED',
      });
    }
    return next();
  };
}

/**
 * Middleware: centralized permission check (RBAC) separate from authentication.
 */
export function requirePermission(permission: StudioPermission) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({
        error: 'Autenticação obrigatória para verificar permissões.',
        code: 'AUTH_REQUIRED',
      });
    }
    if (!req.authUser.permissions.includes(permission)) {
      return res.status(403).json({
        error: 'Sua conta não possui permissão para executar esta operação.',
        code: 'FORBIDDEN_PERMISSION',
        requiredPermission: permission,
      });
    }
    return next();
  };
}

/**
 * Middleware: enforces AI endpoint access policy.
 * - When REQUIRE_AUTH_FOR_AI=true: mandates valid Firebase Auth + ai:generate permission.
 * - When unset/false (default preview mode): allows authenticated users (with permission check)
 *   and anonymous preview sessions, while still blocking tampered/expired Bearer tokens via
 *   createAttachFirebaseIdentityMiddleware.
 */
export function createAiAccessPolicyMiddleware(requireAuthOverride?: boolean) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const enforceAuth =
      typeof requireAuthOverride === 'boolean'
        ? requireAuthOverride
        : process.env.REQUIRE_AUTH_FOR_AI === 'true';

    if (enforceAuth && !req.authUser) {
      return res.status(401).json({
        error: 'Faça login na sua conta para utilizar os recursos de geração com IA.',
        code: 'AUTH_REQUIRED',
      });
    }

    if (req.authUser && !req.authUser.permissions.includes('ai:generate')) {
      return res.status(403).json({
        error: 'Sua conta não tem permissão para geração com IA.',
        code: 'FORBIDDEN_PERMISSION',
      });
    }

    return next();
  };
}
