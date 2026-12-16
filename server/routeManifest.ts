export type ApiRouteCategory = 'health' | 'catalog' | 'auth' | 'download' | 'ai_text' | 'ai_multimodal';

export interface ApiRouteDescriptor {
  method: 'GET' | 'POST';
  path: string;
  category: ApiRouteCategory;
  bodyLimit: 'none' | '1mb' | '15mb';
  authPolicy: 'public' | 'firebase_required' | 'ai_policy';
  summary: string;
}

/**
 * Single source of truth for all /api/* routes exposed by server.ts.
 * Kept synchronized with Express route registrations and docs/MAESTRO_STUDIO_AI_ARCHITECTURE.md.
 */
export const API_ROUTE_MANIFEST: readonly ApiRouteDescriptor[] = [
  // 5 GET endpoints (health, catalog, identity, usage, build artifact)
  {
    method: 'GET',
    path: '/api/health',
    category: 'health',
    bodyLimit: 'none',
    authPolicy: 'public',
    summary: 'Minimal liveness probe without internal configuration flags',
  },
  {
    method: 'GET',
    path: '/api/fonts/google-catalog',
    category: 'catalog',
    bodyLimit: 'none',
    authPolicy: 'public',
    summary: 'Cached Google Fonts metadata catalog for the typography picker',
  },
  {
    method: 'GET',
    path: '/api/auth/me',
    category: 'auth',
    bodyLimit: 'none',
    authPolicy: 'firebase_required',
    summary: 'Returns server-verified Firebase ID token identity, role, and permissions',
  },
  {
    method: 'GET',
    path: '/api/usage/me',
    category: 'auth',
    bodyLimit: 'none',
    authPolicy: 'firebase_required',
    summary: 'Returns daily AI quota consumption snapshot for the authenticated user',
  },
  {
    method: 'GET',
    path: '/api/download/app-package',
    category: 'download',
    bodyLimit: 'none',
    authPolicy: 'public',
    summary: 'Serves pre-built offline ZIP bundle with path confinement and rate limiting',
  },

  // 7 POST AI text/audio routes (1 MB JSON cap)
  {
    method: 'POST',
    path: '/api/copilot/suggest',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Contextual per-field briefing suggestion and voice mentor guidance',
  },
  {
    method: 'POST',
    path: '/api/briefing/strategy-presets',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Generates niche-adapted objective, audience, tone, and CTA quick presets',
  },
  {
    method: 'POST',
    path: '/api/copilot/ask',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Interactive Q&A mentor for carousel strategy and briefing clarity',
  },
  {
    method: 'POST',
    path: '/api/copilot/tts',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Server-side Gemini TTS voice synthesis with bounded in-memory audio cache',
  },
  {
    method: 'POST',
    path: '/api/typography/suggest',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Heading + body typography pairing recommendations',
  },
  {
    method: 'POST',
    path: '/api/typography/suggest-body',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Body font and size recommendations matched to the chosen heading font',
  },
  {
    method: 'POST',
    path: '/api/copy/generate',
    category: 'ai_text',
    bodyLimit: '1mb',
    authPolicy: 'ai_policy',
    summary: 'Dedicated slide-by-slide copywriting script generator',
  },

  // 7 POST AI multimodal/image-capable routes (15 MB JSON cap)
  {
    method: 'POST',
    path: '/api/carousel/generate',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Full carousel generation with calibrated audit and optional refinement loop',
  },
  {
    method: 'POST',
    path: '/api/carousel/evaluate',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Calibrated Marketing 4.0 Decisions API evaluation (text + optional background visual)',
  },
  {
    method: 'POST',
    path: '/api/carousel/optimize',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Multi-cycle Marketing 4.0 optimization and before/after comparison',
  },
  {
    method: 'POST',
    path: '/api/carousel/polish-slide',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Surgical single-slide AI polish preserving carousel narrative continuity',
  },
  {
    method: 'POST',
    path: '/api/carousel/polish-slides-batch',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Batch surgical AI polish for all slides below the canonical 80% threshold',
  },
  {
    method: 'POST',
    path: '/api/design/generate',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Art direction, layout archetype, and visual composition plan generator',
  },
  {
    method: 'POST',
    path: '/api/brand-dna/analyze',
    category: 'ai_multimodal',
    bodyLimit: '15mb',
    authPolicy: 'ai_policy',
    summary: 'Extracts Brand DNA from pinned-IP public site metadata and/or uploaded reference images',
  },
] as const;

export const AI_ENDPOINT_PATHS: readonly string[] = API_ROUTE_MANIFEST.filter(
  (r) => r.authPolicy === 'ai_policy'
).map((r) => r.path);

export const MULTIMODAL_AI_PATHS: readonly string[] = API_ROUTE_MANIFEST.filter(
  (r) => r.bodyLimit === '15mb'
).map((r) => r.path);

export const MULTIMODAL_AI_PATH_SET: ReadonlySet<string> = new Set(MULTIMODAL_AI_PATHS);
