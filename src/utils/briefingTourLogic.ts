import type { CarouselBriefing } from './carouselLogic';

export const BRIEFING_TOUR_STORAGE_KEY = 'carrossel_ia_briefing_tour_v1';

export type BriefingTourStepId =
  | 'theme'
  | 'platform_format'
  | 'strategy'
  | 'cta_narrative'
  | 'preview_launch';

export type BriefingTourDisplayMode = 'expanded' | 'minimized' | 'dismissed';

export interface BriefingTourStepSpec {
  id: BriefingTourStepId;
  order: number;
  shortTitle: string;
  title: string;
  description: string;
  actionLabel: string;
  tip: string;
  targetSelector: string;
  focusSelector?: string;
}

export interface BriefingTourPersistedState {
  version: 1;
  displayMode: BriefingTourDisplayMode;
  activeStepIndex: number;
  completedStepIds: BriefingTourStepId[];
  completedAt: string | null;
}

export interface BriefingTourStepReadiness {
  stepId: BriefingTourStepId;
  isReady: boolean;
  summary: string;
}

export const BRIEFING_TOUR_STEPS: BriefingTourStepSpec[] = [
  {
    id: 'theme',
    order: 1,
    shortTitle: 'Tema',
    title: '01. Defina o tema central do carrossel',
    description:
      'Escreva uma promessa específica, dor real ou método prático. Quanto mais claro o tema, mais afiados ficam os ganchos da capa e o roteiro de cada slide.',
    actionLabel: 'Ir para o campo Tema',
    tip: 'Use números concretos ou benefícios mensuráveis (ex.: "5 ajustes práticos para reduzir custos em 30 dias").',
    targetSelector: '#field-theme',
    focusSelector: '#field-theme',
  },
  {
    id: 'platform_format',
    order: 2,
    shortTitle: 'Canal e Formato',
    title: '02. Escolha a rede social e a proporção ideal',
    description:
      'Selecione onde o carrossel será publicado. A proporção (4:5, 9:16, 1:1 ou 16:9) e a contagem sugerida de slides se ajustam automaticamente para cada canal.',
    actionLabel: 'Ir para Plataforma e Formato',
    tip: 'Instagram Feed e LinkedIn convertem melhor em 4:5 (1080×1350 px); Stories, Reels e WhatsApp Status pedem 9:16.',
    targetSelector: '#field-platform',
    focusSelector: '#field-platform',
  },
  {
    id: 'strategy',
    order: 3,
    shortTitle: 'Estratégia',
    title: '03. Alinhe objetivo, tom de voz e público-alvo',
    description:
      'Use os combos rápidos coerentes ao tema ou personalize cada campo manualmente. Você pode somar múltiplas personas e acionar "IA Sugerir" em qualquer campo.',
    actionLabel: 'Ir para Estratégia e Público',
    tip: 'Clique em "Aplicar Combo Ideal" para preencher Objetivo, Tom, Público e CTA em coerência imediata com o tema.',
    targetSelector: '[data-testid="strategy-presets-toolbar"]',
    focusSelector: '#field-objective',
  },
  {
    id: 'cta_narrative',
    order: 4,
    shortTitle: 'CTA e Roteiro',
    title: '04. Configure a chamada para ação e o modelo narrativo',
    description:
      'Defina o que o leitor deve fazer no último slide, informe o @ do seu perfil ou site e escolha a estrutura narrativa (AIDA, Passo a Passo, PAS ou Mito vs. Verdade).',
    actionLabel: 'Ir para CTA e Roteiro',
    tip: 'CTAs com uma única ação clara ("Salve e comente GUIA") geram mais resposta do que pedidos genéricos.',
    targetSelector: '#field-cta',
    focusSelector: '#field-cta',
  },
  {
    id: 'preview_launch',
    order: 5,
    shortTitle: 'Gerar Carrossel',
    title: '05. Confira a prévia da capa e gere seu carrossel',
    description:
      'Acompanhe a prévia ao vivo do Slide 01 ao lado. Quando o briefing estiver pronto, clique em "Gerar Carrossel Completo com IA" ou avance para a etapa de Roteiro & Copy.',
    actionLabel: 'Ir para Prévia e Geração',
    tip: 'Todo ajuste é salvo localmente e você pode desfazer alterações a qualquer momento pelo botão Desfazer no topo.',
    targetSelector: '[data-testid="briefing-generate-cta"]',
    focusSelector: '[data-testid="briefing-generate-cta"]',
  },
];

export const GUIDED_EXAMPLE_BRIEFING_PATCH: Partial<CarouselBriefing> = {
  theme: '5 Erros Silenciosos que Fazem Bons Carrosséis Perderem Alcance no Instagram (e Como Corrigir Hoje)',
  platform: 'instagram',
  imageFormat: 'feed_portrait',
  slideCount: 7,
  objective: 'Gerar salvamentos, compartilhamentos e autoridade imediata com diagnóstico prático',
  tone: 'Direto, didático e baseado em evidências reais',
  targetAudience: 'Criadores de conteúdo, especialistas e pequenos negócios que querem crescer organicamente',
  cta: 'Salve este checklist para revisar antes de publicar e comente "CHECKLIST" para receber o modelo editável',
  scriptModel: 'step_by_step_tutorial',
};

export function createDefaultBriefingTourState(): BriefingTourPersistedState {
  return {
    version: 1,
    displayMode: 'expanded',
    activeStepIndex: 0,
    completedStepIds: [],
    completedAt: null,
  };
}

function isValidStepId(value: unknown): value is BriefingTourStepId {
  return (
    typeof value === 'string' &&
    BRIEFING_TOUR_STEPS.some((step) => step.id === value)
  );
}

function clampStepIndex(index: unknown): number {
  if (typeof index !== 'number' || !Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(BRIEFING_TOUR_STEPS.length - 1, Math.trunc(index)));
}

export function sanitizeBriefingTourState(raw: unknown): BriefingTourPersistedState {
  const fallback = createDefaultBriefingTourState();
  if (!raw || typeof raw !== 'object') return fallback;

  const candidate = raw as Partial<BriefingTourPersistedState>;
  const displayMode: BriefingTourDisplayMode =
    candidate.displayMode === 'expanded' ||
    candidate.displayMode === 'minimized' ||
    candidate.displayMode === 'dismissed'
      ? candidate.displayMode
      : fallback.displayMode;

  const completedStepIds = Array.isArray(candidate.completedStepIds)
    ? Array.from(new Set(candidate.completedStepIds.filter(isValidStepId)))
    : [];

  const completedAt =
    typeof candidate.completedAt === 'string' && candidate.completedAt.trim().length > 0
      ? candidate.completedAt
      : null;

  return {
    version: 1,
    displayMode,
    activeStepIndex: clampStepIndex(candidate.activeStepIndex),
    completedStepIds,
    completedAt,
  };
}

export function loadBriefingTourState(storage?: Pick<Storage, 'getItem'> | null): BriefingTourPersistedState {
  try {
    const targetStorage =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
          ? window.localStorage
          : null;
    if (!targetStorage) return createDefaultBriefingTourState();
    const raw = targetStorage.getItem(BRIEFING_TOUR_STORAGE_KEY);
    if (!raw) return createDefaultBriefingTourState();
    const parsed = JSON.parse(raw);
    return sanitizeBriefingTourState(parsed);
  } catch {
    return createDefaultBriefingTourState();
  }
}

export function saveBriefingTourState(
  state: BriefingTourPersistedState,
  storage?: Pick<Storage, 'setItem'> | null
): boolean {
  try {
    const targetStorage =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
          ? window.localStorage
          : null;
    if (!targetStorage) return false;
    const clean = sanitizeBriefingTourState(state);
    targetStorage.setItem(BRIEFING_TOUR_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function markTourStepCompleted(
  state: BriefingTourPersistedState,
  stepId: BriefingTourStepId,
  nowIso?: string
): BriefingTourPersistedState {
  const nextCompleted = state.completedStepIds.includes(stepId)
    ? state.completedStepIds
    : [...state.completedStepIds, stepId];
  const allDone = nextCompleted.length >= BRIEFING_TOUR_STEPS.length;

  return {
    ...state,
    completedStepIds: nextCompleted,
    completedAt: allDone ? state.completedAt || nowIso || new Date().toISOString() : state.completedAt,
  };
}

export function evaluateBriefingStepReadiness(
  briefing: CarouselBriefing
): Record<BriefingTourStepId, BriefingTourStepReadiness> {
  const themeLen = briefing.theme.trim().length;
  const hasTheme = themeLen >= 8;
  const hasPlatformFormat = Boolean(briefing.platform && briefing.imageFormat);
  const hasStrategy =
    briefing.objective.trim().length >= 4 &&
    briefing.tone.trim().length >= 3 &&
    briefing.targetAudience.trim().length >= 4;
  const hasCtaAndNarrative =
    briefing.cta.trim().length >= 4 &&
    briefing.profileHandle.trim().length >= 2 &&
    Boolean(briefing.scriptModel);
  const isLaunchReady = hasTheme && hasPlatformFormat && hasStrategy && hasCtaAndNarrative;

  return {
    theme: {
      stepId: 'theme',
      isReady: hasTheme,
      summary: hasTheme ? 'Tema definido' : 'Preencha um tema claro (mín. 8 caracteres)',
    },
    platform_format: {
      stepId: 'platform_format',
      isReady: hasPlatformFormat,
      summary: hasPlatformFormat ? `${briefing.slideCount} slides configurados` : 'Selecione rede e formato',
    },
    strategy: {
      stepId: 'strategy',
      isReady: hasStrategy,
      summary: hasStrategy ? 'Objetivo, tom e público prontos' : 'Defina objetivo, tom e público',
    },
    cta_narrative: {
      stepId: 'cta_narrative',
      isReady: hasCtaAndNarrative,
      summary: hasCtaAndNarrative ? 'CTA e roteiro configurados' : 'Complete CTA e @ do perfil',
    },
    preview_launch: {
      stepId: 'preview_launch',
      isReady: isLaunchReady,
      summary: isLaunchReady ? 'Briefing pronto para gerar' : 'Complete os passos anteriores',
    },
  };
}

export function computeBriefingTourProgress(
  state: BriefingTourPersistedState,
  briefing: CarouselBriefing
): {
  completedCount: number;
  readyCount: number;
  totalSteps: number;
  percent: number;
  readinessMap: Record<BriefingTourStepId, BriefingTourStepReadiness>;
} {
  const readinessMap = evaluateBriefingStepReadiness(briefing);
  const totalSteps = BRIEFING_TOUR_STEPS.length;
  const readyCount = BRIEFING_TOUR_STEPS.filter((s) => readinessMap[s.id].isReady).length;
  const completedCount = state.completedStepIds.length;
  const effectiveDone = Math.max(completedCount, Math.min(readyCount, totalSteps));
  const percent = Math.round((effectiveDone / totalSteps) * 100);

  return {
    completedCount,
    readyCount,
    totalSteps,
    percent,
    readinessMap,
  };
}

export function applyGuidedExampleToBriefing(
  current: CarouselBriefing
): {
  previousBriefing: CarouselBriefing;
  nextBriefing: CarouselBriefing;
} {
  const previousBriefing: CarouselBriefing = {
    ...current,
    customColors: { ...current.customColors },
  };
  const nextBriefing: CarouselBriefing = {
    ...current,
    ...GUIDED_EXAMPLE_BRIEFING_PATCH,
    profileHandle: current.profileHandle.trim() || '@maestrosdaia',
    customColors: { ...current.customColors },
  };
  return { previousBriefing, nextBriefing };
}
