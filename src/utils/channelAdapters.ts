import type { CarouselBriefing, ImageFormatId, PlatformId, SlideItem } from './carouselLogic.ts';

export interface CanonicalEditorialPackageV1 {
  schemaVersion: 1;
  packageId: string;
  exportedAtIso: string;
  workspaceId: string;
  locale: string;
  briefing: Pick<
    CarouselBriefing,
    'theme' | 'platform' | 'imageFormat' | 'objective' | 'targetAudience' | 'tone' | 'cta' | 'profileHandle'
  >;
  slides: Array<{
    slideNumber: number;
    kicker: string;
    headline: string;
    body: string;
    altText: string;
  }>;
  caption: string;
  hashtags: string[];
  declaredSources: string[];
}

export interface ChannelCredentialPolicy {
  channelId: PlatformId;
  requiresExternalCredentials: boolean;
  configuredInSession: false;
  leastPrivilegeScopes: string[];
  revocationSupported: true;
  externalPublishStatus: 'somente_exportacao_local';
  blockerNote: string;
}

export interface ChannelAdapterPayload {
  channelId: PlatformId;
  targetFormat: ImageFormatId;
  captionText: string;
  slidePayloads: Array<{ slideNumber: number; heading: string; body: string; altText: string }>;
  portableMarkdown: string;
  warnings: string[];
}

export interface ChannelDispatchOutcome {
  ok: boolean;
  channelId: PlatformId;
  mode: 'export_package_ready' | 'blocked_missing_confirmation' | 'adapter_error_isolated';
  localContentPreserved: true;
  message: string;
  payload?: ChannelAdapterPayload;
}

export function buildCanonicalEditorialPackageV1(params: {
  workspaceId?: string;
  locale?: string;
  briefing: CarouselBriefing;
  slides: SlideItem[];
  caption: string;
  hashtags: string[];
  declaredSources?: string[];
}): CanonicalEditorialPackageV1 {
  return {
    schemaVersion: 1,
    packageId: `pkg-${Date.now()}`,
    exportedAtIso: new Date().toISOString(),
    workspaceId: params.workspaceId || 'workspace-padrao',
    locale: params.locale || 'pt-BR',
    briefing: {
      theme: params.briefing.theme,
      platform: params.briefing.platform,
      imageFormat: params.briefing.imageFormat,
      objective: params.briefing.objective,
      targetAudience: params.briefing.targetAudience,
      tone: params.briefing.tone,
      cta: params.briefing.cta,
      profileHandle: params.briefing.profileHandle,
    },
    slides: params.slides.map((s) => ({
      slideNumber: s.slideNumber,
      kicker: s.kicker,
      headline: s.headline,
      body: s.body,
      altText: s.visualPrompt?.trim() || `${s.headline} — ${s.body}`.slice(0, 180),
    })),
    caption: params.caption,
    hashtags: [...params.hashtags],
    declaredSources: [...(params.declaredSources || [])],
  };
}

export const CHANNEL_CREDENTIAL_POLICIES: Readonly<Record<string, ChannelCredentialPolicy>> = {
  instagram: {
    channelId: 'instagram',
    requiresExternalCredentials: true,
    configuredInSession: false,
    leastPrivilegeScopes: ['instagram_content_publish (não habilitado nesta sessão)'],
    revocationSupported: true,
    externalPublishStatus: 'somente_exportacao_local',
    blockerNote: 'Publicação direta via API Meta exige app aprovado e OAuth autorizado; exportação local PNG/ZIP permanece operacional.',
  },
  linkedin: {
    channelId: 'linkedin',
    requiresExternalCredentials: true,
    configuredInSession: false,
    leastPrivilegeScopes: ['w_member_social (não habilitado nesta sessão)'],
    revocationSupported: true,
    externalPublishStatus: 'somente_exportacao_local',
    blockerNote: 'Publicação direta no LinkedIn exige OAuth externo autorizado; exportação local PDF multi-página permanece operacional.',
  },
  website: {
    channelId: 'website',
    requiresExternalCredentials: false,
    configuredInSession: false,
    leastPrivilegeScopes: [],
    revocationSupported: true,
    externalPublishStatus: 'somente_exportacao_local',
    blockerNote: 'Exportação portátil em JSON v1 / Markdown / HTML pronta sem credenciais externas.',
  },
};

export interface ChannelAdapter {
  id: PlatformId;
  label: string;
  maxCaptionChars: number;
  recommendedFormat: ImageFormatId;
  adapt: (pkg: CanonicalEditorialPackageV1) => ChannelAdapterPayload;
}

function buildPortableMarkdown(pkg: CanonicalEditorialPackageV1): string {
  const lines = [
    `# ${pkg.briefing.theme || 'Carrossel Editorial'}`,
    '',
    ...pkg.slides.flatMap((s) => [
      `## Slide ${String(s.slideNumber).padStart(2, '0')} — ${s.headline}`,
      s.kicker ? `*${s.kicker}*` : '',
      s.body,
      s.altText ? `> Alt: ${s.altText}` : '',
      '',
    ]),
    '---',
    pkg.caption,
    pkg.hashtags.join(' '),
    pkg.declaredSources.length > 0 ? `\nFontes: ${pkg.declaredSources.join('; ')}` : '',
  ];
  return lines.filter((l) => l !== undefined).join('\n').trim();
}

function createExportAdapter(
  id: PlatformId,
  label: string,
  recommendedFormat: ImageFormatId,
  maxCaptionChars: number
): ChannelAdapter {
  return {
    id,
    label,
    recommendedFormat,
    maxCaptionChars,
    adapt(pkg) {
      const fullCaption = [pkg.caption, pkg.hashtags.join(' ')].filter(Boolean).join('\n\n').trim();
      const warnings: string[] = [];
      let captionText = fullCaption;
      if (fullCaption.length > maxCaptionChars) {
        captionText = `${fullCaption.slice(0, Math.max(0, maxCaptionChars - 1))}…`;
        warnings.push(
          `Legenda excedeu o limite de ${maxCaptionChars} caracteres do canal ${label} e foi truncada na adaptação (original intacto).`
        );
      }
      return {
        channelId: id,
        targetFormat: recommendedFormat,
        captionText,
        slidePayloads: pkg.slides.map((s) => ({
          slideNumber: s.slideNumber,
          heading: s.headline,
          body: s.body,
          altText: s.altText,
        })),
        portableMarkdown: buildPortableMarkdown(pkg),
        warnings,
      };
    },
  };
}

export const CHANNEL_ADAPTER_REGISTRY: Readonly<Record<string, ChannelAdapter>> = {
  instagram: createExportAdapter('instagram', 'Instagram', 'feed_portrait', 2200),
  linkedin: createExportAdapter('linkedin', 'LinkedIn (PDF Carrossel)', 'feed_portrait', 3000),
  threads: createExportAdapter('threads', 'Threads', 'feed_portrait', 500),
  x_twitter: createExportAdapter('x_twitter', 'X / Twitter', 'google_discover_landscape', 280),
  website: createExportAdapter('website', 'Site / Blog (Portátil)', 'google_site_wide', 10000),
};

/**
 * Wave 12 — Safe decoupled channel execution:
 * - Always requires explicit human confirmation (`explicitUserConfirmation === true`).
 * - Isolates adapter/provider errors so local content is NEVER mutated or deleted.
 */
export function executeChannelAdapterSafely(params: {
  pkg: CanonicalEditorialPackageV1;
  channelId: PlatformId;
  explicitUserConfirmation: boolean;
  customAdapterOverride?: ChannelAdapter;
}): ChannelDispatchOutcome {
  if (!params.explicitUserConfirmation) {
    return {
      ok: false,
      channelId: params.channelId,
      mode: 'blocked_missing_confirmation',
      localContentPreserved: true,
      message: 'Confirmação explícita do usuário obrigatória antes de preparar/despachar pacote para canal externo.',
    };
  }

  const adapter =
    params.customAdapterOverride ??
    CHANNEL_ADAPTER_REGISTRY[params.channelId] ??
    CHANNEL_ADAPTER_REGISTRY.website;

  try {
    // Deep-freeze defensive clone so a buggy adapter can never mutate caller's package
    const clonedPkg: CanonicalEditorialPackageV1 = JSON.parse(JSON.stringify(params.pkg));
    const payload = adapter.adapt(clonedPkg);
    return {
      ok: true,
      channelId: params.channelId,
      mode: 'export_package_ready',
      localContentPreserved: true,
      message: `Pacote canônico v1 adaptado com segurança para ${adapter.label} (pronto para exportação local).`,
      payload,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'erro desconhecido no adaptador';
    return {
      ok: false,
      channelId: params.channelId,
      mode: 'adapter_error_isolated',
      localContentPreserved: true,
      message: `Falha isolada no conector ${params.channelId} (${reason}). Todo o conteúdo local permanece intacto.`,
    };
  }
}
