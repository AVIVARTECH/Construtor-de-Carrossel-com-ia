export type AssetOriginCategory = 'material_usuario' | 'terceiros' | 'gerado_ia';

export type AssetLicenseStatus =
  | 'proprio'
  | 'cc_by'
  | 'licenca_comercial'
  | 'uso_editorial'
  | 'desconhecida';

export type AssetConsentStatus =
  | 'nao_aplicavel'
  | 'autorizado_com_registro'
  | 'pendente_autorizacao'
  | 'revogado';

export interface AssetRightsRecord {
  id: string;
  workspaceId: string;
  assetName: string;
  slideNumber: number | null;
  originCategory: AssetOriginCategory;
  licenseStatus: AssetLicenseStatus;
  consentStatus: AssetConsentStatus;
  creditAttribution: string;
  permittedUses: Array<'organico' | 'pago' | 'download_pdf' | 'reaproveitamento'>;
  expiresAtIso: string | null;
  approvedBy: string | null;
  approvedAtIso: string | null;
  retentionDays: number;
  createdAtIso: string;
}

export interface RightsGateEvaluation {
  status: 'liberado' | 'atencao' | 'bloqueado';
  blockers: string[];
  warnings: string[];
  disclaimer: string;
}

export interface RightsGovernanceState {
  schemaVersion: 1;
  records: AssetRightsRecord[];
  updatedAtIso: string;
}

export const RIGHTS_GOVERNANCE_STORAGE_KEY = 'carrossel-ia-rights-registry-v1';

export function createEmptyRightsGovernanceState(): RightsGovernanceState {
  return {
    schemaVersion: 1,
    records: [],
    updatedAtIso: new Date().toISOString(),
  };
}

export function upsertAssetRightsRecord(
  state: RightsGovernanceState,
  input: Omit<AssetRightsRecord, 'id' | 'createdAtIso'> & { id?: string }
): RightsGovernanceState {
  const now = new Date().toISOString();
  const id = input.id?.trim() || `rights-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const record: AssetRightsRecord = {
    ...input,
    id,
    assetName: input.assetName.trim().slice(0, 140) || 'Material sem nome',
    creditAttribution: input.creditAttribution.trim().slice(0, 180),
    retentionDays: Math.max(1, Math.min(3650, Math.floor(input.retentionDays || 365))),
    createdAtIso: now,
  };
  const rest = state.records.filter((r) => r.id !== id);
  return {
    schemaVersion: 1,
    records: [record, ...rest].slice(0, 200),
    updatedAtIso: now,
  };
}

/**
 * Wave 11 — Evaluates operational rights & consent readiness for a set of assets
 * without fabricating legal advice or jurisdiction-specific statutory requirements.
 */
export function evaluateAssetRightsGate(
  records: AssetRightsRecord[],
  options?: { isCommercialCampaign?: boolean; now?: Date }
): RightsGateEvaluation {
  const now = options?.now ?? new Date();
  const isCommercial = Boolean(options?.isCommercialCampaign);
  const blockers: string[] = [];
  const warnings: string[] = [];

  for (const rec of records) {
    if (rec.consentStatus === 'revogado') {
      blockers.push(`"${rec.assetName}": autorização/consentimento revogado — remova ou substitua o material.`);
      continue;
    }

    if (rec.expiresAtIso) {
      const expTime = Date.parse(rec.expiresAtIso);
      if (!Number.isNaN(expTime) && expTime < now.getTime()) {
        blockers.push(`"${rec.assetName}": licença/autorização expirada em ${rec.expiresAtIso.slice(0, 10)}.`);
      }
    }

    if (rec.licenseStatus === 'desconhecida') {
      if (isCommercial || rec.originCategory === 'terceiros') {
        blockers.push(
          `"${rec.assetName}": origem/licença desconhecida para uso ${isCommercial ? 'comercial' : 'de terceiros'} — regularize ou substitua.`
        );
      } else {
        warnings.push(`"${rec.assetName}": situação de licença não informada; confirme antes de distribuir.`);
      }
    }

    if (rec.licenseStatus === 'cc_by' && !rec.creditAttribution.trim()) {
      warnings.push(`"${rec.assetName}": licença CC-BY requer atribuição/crédito explícito.`);
    }

    if (rec.consentStatus === 'pendente_autorizacao') {
      warnings.push(`"${rec.assetName}": aguardando registro de consentimento de imagem/voz ou terceiros.`);
    }

    if (isCommercial && !rec.permittedUses.includes('pago') && rec.originCategory === 'terceiros') {
      warnings.push(`"${rec.assetName}": uso em mídia paga/comercial não está marcado nos usos permitidos.`);
    }
  }

  return {
    status: blockers.length > 0 ? 'bloqueado' : warnings.length > 0 ? 'atencao' : 'liberado',
    blockers,
    warnings,
    disclaimer:
      'Controle operacional de proveniência, créditos e consentimentos registrados; não substitui aconselhamento jurídico específico.',
  };
}

/**
 * Applies retention policy or explicit user deletion requests cleanly.
 */
export function purgeExpiredOrDeletedRightsRecords(
  state: RightsGovernanceState,
  options?: { now?: Date; removeIds?: string[] }
): { state: RightsGovernanceState; removedCount: number } {
  const nowMs = (options?.now ?? new Date()).getTime();
  const removeSet = new Set(options?.removeIds || []);
  const kept: AssetRightsRecord[] = [];
  let removedCount = 0;

  for (const rec of state.records) {
    if (removeSet.has(rec.id)) {
      removedCount += 1;
      continue;
    }
    const createdMs = Date.parse(rec.createdAtIso);
    const retentionMs = rec.retentionDays * 24 * 60 * 60 * 1000;
    if (!Number.isNaN(createdMs) && createdMs + retentionMs < nowMs) {
      removedCount += 1;
      continue;
    }
    kept.push(rec);
  }

  return {
    removedCount,
    state: {
      schemaVersion: 1,
      records: kept,
      updatedAtIso: new Date(nowMs).toISOString(),
    },
  };
}

export function loadRightsGovernanceState(): RightsGovernanceState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createEmptyRightsGovernanceState();
    const raw = window.localStorage.getItem(RIGHTS_GOVERNANCE_STORAGE_KEY);
    if (!raw) return createEmptyRightsGovernanceState();
    const parsed = JSON.parse(raw) as Partial<RightsGovernanceState>;
    if (!parsed || !Array.isArray(parsed.records)) return createEmptyRightsGovernanceState();
    return {
      schemaVersion: 1,
      records: parsed.records,
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return createEmptyRightsGovernanceState();
  }
}

export function saveRightsGovernanceState(state: RightsGovernanceState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(RIGHTS_GOVERNANCE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal
  }
}
