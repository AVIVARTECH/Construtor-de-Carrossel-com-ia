import { createVerifiedBackupEnvelope } from './offlineContinuityAndSync.ts';

export type PlanTierId = 'preview_gratuito' | 'criador' | 'estudio_equipe';

export interface SustainablePlanTier {
  id: PlanTierId;
  name: string;
  dailyAiCallsCap: number;
  dailyCostUnitsCap: number;
  maxWorkspaces: number;
  maxLocalStorageMbAdvisory: number;
  includesFullDataPortability: true;
  hasHiddenUnlimitedPromises: false;
  summary: string;
}

export const SUSTAINABLE_PLAN_TIERS: readonly SustainablePlanTier[] = [
  {
    id: 'preview_gratuito',
    name: 'Preview Local / Gratuito',
    dailyAiCallsCap: 120,
    dailyCostUnitsCap: 240,
    maxWorkspaces: 1,
    maxLocalStorageMbAdvisory: 50,
    includesFullDataPortability: true,
    hasHiddenUnlimitedPromises: false,
    summary: 'Ideal para testar criação editorial com limites claros e exportação completa.',
  },
  {
    id: 'criador',
    name: 'Criador Profissional',
    dailyAiCallsCap: 300,
    dailyCostUnitsCap: 900,
    maxWorkspaces: 3,
    maxLocalStorageMbAdvisory: 250,
    includesFullDataPortability: true,
    hasHiddenUnlimitedPromises: false,
    summary: 'Operação recorrente de linha editorial, memória de marca e exportação multicanal.',
  },
  {
    id: 'estudio_equipe',
    name: 'Estúdio & Equipe',
    dailyAiCallsCap: 900,
    dailyCostUnitsCap: 2700,
    maxWorkspaces: 15,
    maxLocalStorageMbAdvisory: 1000,
    includesFullDataPortability: true,
    hasHiddenUnlimitedPromises: false,
    summary: 'Múltiplos espaços isolados com revisão, aprovação, governança de direitos e auditoria.',
  },
];

/**
 * Mirrors server/usageTracker.ts ENDPOINT_COST_UNITS so users see transparent pre-action cost previews.
 */
export const FLOW_ACTION_COST_MODEL: Readonly<
  Record<
    string,
    {
      endpoint: string;
      label: string;
      baseCostUnits: number;
      includesMultimodal: boolean;
      explanation: string;
    }
  >
> = {
  generate_carousel: {
    endpoint: '/api/carousel/generate',
    label: 'Gerar Carrossel Completo',
    baseCostUnits: 3,
    includesMultimodal: true,
    explanation: 'Cria roteiro, slides e legenda estruturados (~3 unidades de cota diária).',
  },
  evaluate_audit: {
    endpoint: '/api/carousel/evaluate',
    label: 'Auditoria IA por Rubricas',
    baseCostUnits: 3,
    includesMultimodal: true,
    explanation: 'Avalia coerência e rubricas editoriais (~3 unidades de cota diária).',
  },
  optimize_carousel: {
    endpoint: '/api/carousel/optimize',
    label: 'Otimização Multi-Ciclo IA',
    baseCostUnits: 5,
    includesMultimodal: true,
    explanation: 'Fluxo de refinamento iterativo com comparativo Antes × Depois (~5 unidades).',
  },
  polish_batch: {
    endpoint: '/api/carousel/polish-slides-batch',
    label: 'Polimento Cirúrgico em Lote',
    baseCostUnits: 5,
    includesMultimodal: true,
    explanation: 'Refina slides abaixo de 80% preservando os demais (~5 unidades).',
  },
  polish_slide: {
    endpoint: '/api/carousel/polish-slide',
    label: 'Polimento Cirúrgico (1 Slide)',
    baseCostUnits: 2,
    includesMultimodal: true,
    explanation: 'Ajuste pontual de um único slide (~2 unidades).',
  },
  brand_dna: {
    endpoint: '/api/brand-dna/analyze',
    label: 'Análise de Brand DNA',
    baseCostUnits: 3,
    includesMultimodal: true,
    explanation: 'Extrai paleta e diretrizes visuais de URL pública ou imagens (~3 unidades).',
  },
  export_local: {
    endpoint: 'local_browser',
    label: 'Exportação Local (PNG/JPEG/WebP/PDF/ZIP/JSON)',
    baseCostUnits: 0,
    includesMultimodal: false,
    explanation: 'Processada 100% no navegador — zero consumo da cota de IA.',
  },
};

export interface PreActionConsumptionPreview {
  actionKey: string;
  label: string;
  estimatedCostUnits: number;
  remainingUnitsBefore: number;
  remainingUnitsAfter: number;
  withinBudget: boolean;
  explanation: string;
}

export function estimateActionConsumption(params: {
  actionKey: keyof typeof FLOW_ACTION_COST_MODEL;
  estimatedInputChars?: number;
  remainingCostUnits: number;
}): PreActionConsumptionPreview {
  const spec = FLOW_ACTION_COST_MODEL[params.actionKey] ?? FLOW_ACTION_COST_MODEL.export_local;
  const chars = Math.max(0, params.estimatedInputChars ?? 0);
  const surcharge = spec.baseCostUnits > 0 && chars > 40_000 ? Math.min(4, Math.floor(chars / 40_000)) : 0;
  const estimatedCostUnits = spec.baseCostUnits + surcharge;
  const remainingUnitsAfter = params.remainingCostUnits - estimatedCostUnits;

  return {
    actionKey: String(params.actionKey),
    label: spec.label,
    estimatedCostUnits,
    remainingUnitsBefore: params.remainingCostUnits,
    remainingUnitsAfter: Math.max(0, remainingUnitsAfter),
    withinBudget: remainingUnitsAfter >= 0,
    explanation:
      estimatedCostUnits === 0
        ? spec.explanation
        : `${spec.explanation}${surcharge > 0 ? ` (+${surcharge} por entrada longa)` : ''} Restarão ${Math.max(0, remainingUnitsAfter)} unidade(s).`,
  };
}

export interface WorkspaceUnitEconomicsSummary {
  workspaceId: string;
  localStorageEstimatedKb: number;
  trackedPiecesCount: number;
  completedPiecesCount: number;
  loggedObservationsCount: number;
  estimatedAiUnitsPerPiece: number;
  invasiveTrackingEnabled: false;
  portabilityReady: true;
}

/**
 * Wave 16 — Measures local footprint and non-invasive delivered value metrics per workspace
 * (zero third-party telemetry or invasive user tracking).
 */
export function computeWorkspaceUnitEconomics(params: {
  workspaceId: string;
  serializedStateChunks: string[];
  trackedPiecesCount: number;
  completedPiecesCount: number;
  loggedObservationsCount: number;
  aiUnitsUsedInSession?: number;
}): WorkspaceUnitEconomicsSummary {
  const totalBytes = params.serializedStateChunks.reduce((acc, s) => acc + new Blob([s]).size, 0);
  const localStorageEstimatedKb = Number((totalBytes / 1024).toFixed(2));
  const aiUnits = Math.max(0, params.aiUnitsUsedInSession ?? 0);
  const denominator = Math.max(1, params.trackedPiecesCount);

  return {
    workspaceId: params.workspaceId,
    localStorageEstimatedKb,
    trackedPiecesCount: params.trackedPiecesCount,
    completedPiecesCount: params.completedPiecesCount,
    loggedObservationsCount: params.loggedObservationsCount,
    estimatedAiUnitsPerPiece: Number((aiUnits / denominator).toFixed(2)),
    invasiveTrackingEnabled: false,
    portabilityReady: true,
  };
}

/**
 * Wave 16 — Full workspace data portability bundle wrapped in a checksum-verified envelope
 * so users can always export all their editorial data without lock-in.
 */
export function buildCompleteWorkspacePortabilityBundle(input: {
  workspaceId: string;
  brandMemory: unknown;
  editorialLine: unknown;
  learning: unknown;
  collaboration: unknown;
  rightsRegistry: unknown;
  syncQueue: unknown;
}): string {
  const envelope = createVerifiedBackupEnvelope({
    bundleType: 'carrossel-ia-complete-portability-v1',
    workspaceId: input.workspaceId,
    exportedAtIso: new Date().toISOString(),
    data: {
      brandMemory: input.brandMemory,
      editorialLine: input.editorialLine,
      learning: input.learning,
      collaboration: input.collaboration,
      rightsRegistry: input.rightsRegistry,
      syncQueue: input.syncQueue,
    },
  });
  return JSON.stringify(envelope, null, 2);
}
