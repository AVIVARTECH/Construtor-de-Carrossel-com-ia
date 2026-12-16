import {
  DEFAULT_BRIEFING,
} from './carouselLogic.ts';
import {
  createProjectId,
  readStudioKv,
  writeStudioKv,
  type StorageBackendUsed,
} from './projectStorageLogic.ts';
import {
  normalizeBrandDnaPayload,
  normalizeHexStrict,
  type BrandDnaProfile,
} from './brandDnaSchema.ts';
import {
  buildBrandPaletteId,
  buildBrandPaletteName,
  resolvePaletteTripletFromBrandDna,
  type BrandDnaCustomPalette,
} from './brandDnaApplication.ts';

export const BRAND_DNA_STORAGE_KEY = 'carrossel_ia_saved_brand_dnas_v1';
export const MAX_SAVED_BRAND_DNAS = 30;
export const MAX_BRAND_DNA_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB

export interface SavedBrandDnaRecord {
  id: string;
  name: string;
  sourceUrl?: string;
  createdAt: string;
  updatedAt: string;
  dna: BrandDnaProfile;
  palette: BrandDnaCustomPalette;
}

export interface BrandDnaExportBundle {
  schemaVersion: 1;
  type: 'carrossel_ia_brand_dna_bundle';
  exportedAt: string;
  brands: SavedBrandDnaRecord[];
}

export interface BrandDnaImportResult {
  brands: SavedBrandDnaRecord[];
  error: string | null;
}

function cleanBrandName(raw: string): string {
  const trimmed = (raw || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  return trimmed || 'Marca Personalizada';
}

export function buildPaletteForBrandRecord(
  dna: BrandDnaProfile,
  explicitName?: string
): BrandDnaCustomPalette {
  const brandName = cleanBrandName(explicitName || dna.marca.nome);
  const triplet = resolvePaletteTripletFromBrandDna(dna, DEFAULT_BRIEFING.customColors);
  return {
    id: buildBrandPaletteId(brandName),
    name: buildBrandPaletteName(brandName),
    brandName,
    bg: triplet.bg,
    text: triplet.text,
    accent: triplet.accent,
  };
}

export function createSavedBrandDnaRecord(
  dnaInput: BrandDnaProfile,
  options?: {
    existingId?: string;
    sourceUrl?: string;
    createdAt?: string;
    nameOverride?: string;
  }
): SavedBrandDnaRecord {
  const now = new Date().toISOString();
  const normalizedDna = normalizeBrandDnaPayload(dnaInput);
  const name = cleanBrandName(options?.nameOverride || normalizedDna.marca.nome);
  const syncedDna: BrandDnaProfile = {
    ...normalizedDna,
    marca: {
      ...normalizedDna.marca,
      nome: name,
    },
  };

  return {
    id: options?.existingId?.trim() || createProjectId('brand'),
    name,
    sourceUrl: options?.sourceUrl?.trim().slice(0, 400) || undefined,
    createdAt: options?.createdAt || now,
    updatedAt: now,
    dna: syncedDna,
    palette: buildPaletteForBrandRecord(syncedDna, name),
  };
}

export function sanitizeSavedBrandDnaRecord(raw: unknown): SavedBrandDnaRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  // Support both full SavedBrandDnaRecord (wrapper with dna.marca/dna.cores) and bare BrandDnaProfile JSON
  const isWrapperRecord =
    Boolean(obj.dna) &&
    typeof obj.dna === 'object' &&
    !Array.isArray(obj.dna) &&
    ('marca' in (obj.dna as Record<string, unknown>) ||
      'cores' in (obj.dna as Record<string, unknown>));
  const candidateDna = isWrapperRecord
    ? obj.dna
    : obj.marca && typeof obj.marca === 'object'
      ? obj
      : null;
  if (!candidateDna) return null;

  const normalizedDna = normalizeBrandDnaPayload(candidateDna);
  const name = cleanBrandName(
    (typeof obj.name === 'string' && obj.name.trim()) || normalizedDna.marca.nome
  );
  const syncedDna: BrandDnaProfile = {
    ...normalizedDna,
    marca: {
      ...normalizedDna.marca,
      nome: name,
    },
  };

  const now = new Date().toISOString();
  const rawPalette =
    obj.palette && typeof obj.palette === 'object' && !Array.isArray(obj.palette)
      ? (obj.palette as Record<string, unknown>)
      : null;

  const computedPalette = buildPaletteForBrandRecord(syncedDna, name);
  const bg = normalizeHexStrict(rawPalette?.bg) || computedPalette.bg;
  const text = normalizeHexStrict(rawPalette?.text) || computedPalette.text;
  const accent = normalizeHexStrict(rawPalette?.accent) || computedPalette.accent;

  const safeId =
    typeof obj.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(obj.id.trim())
      ? obj.id.trim()
      : createProjectId('brand');

  return {
    id: safeId,
    name,
    sourceUrl:
      typeof obj.sourceUrl === 'string' && obj.sourceUrl.trim()
        ? obj.sourceUrl.trim().slice(0, 400)
        : undefined,
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt.trim() ? obj.createdAt.trim() : now,
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt.trim() ? obj.updatedAt.trim() : now,
    dna: syncedDna,
    palette: {
      id: buildBrandPaletteId(name),
      name: buildBrandPaletteName(name),
      brandName: name,
      bg,
      text,
      accent,
    },
  };
}

export function upsertSavedBrandDna(
  list: readonly SavedBrandDnaRecord[],
  record: SavedBrandDnaRecord
): SavedBrandDnaRecord[] {
  const withoutExisting = list.filter((item) => item.id !== record.id);
  return [record, ...withoutExisting].slice(0, MAX_SAVED_BRAND_DNAS);
}

export function deleteSavedBrandDna(
  list: readonly SavedBrandDnaRecord[],
  brandId: string
): SavedBrandDnaRecord[] {
  return list.filter((item) => item.id !== brandId);
}

export function serializeBrandDnaExport(records: readonly SavedBrandDnaRecord[]): string {
  const bundle: BrandDnaExportBundle = {
    schemaVersion: 1,
    type: 'carrossel_ia_brand_dna_bundle',
    exportedAt: new Date().toISOString(),
    brands: [...records],
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseBrandDnaImportJson(rawJsonText: string): BrandDnaImportResult {
  if (typeof rawJsonText !== 'string' || !rawJsonText.trim()) {
    return { brands: [], error: 'O arquivo JSON está vazio.' };
  }

  if (rawJsonText.length > MAX_BRAND_DNA_IMPORT_BYTES) {
    return {
      brands: [],
      error: 'O arquivo JSON excede o tamanho máximo permitido (2 MB).',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return {
      brands: [],
      error: 'Arquivo JSON inválido ou corrompido. Verifique a formatação do arquivo.',
    };
  }

  const rawList: unknown[] = (() => {
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.brands)) return obj.brands;
      return [obj];
    }
    return [];
  })();

  const validBrands: SavedBrandDnaRecord[] = [];
  const seenIds = new Set<string>();

  for (const item of rawList.slice(0, MAX_SAVED_BRAND_DNAS)) {
    const clean = sanitizeSavedBrandDnaRecord(item);
    if (!clean) continue;
    let uniqueId = clean.id;
    if (seenIds.has(uniqueId)) {
      uniqueId = createProjectId('brand');
    }
    seenIds.add(uniqueId);
    validBrands.push({ ...clean, id: uniqueId });
  }

  if (validBrands.length === 0) {
    return {
      brands: [],
      error: 'Nenhuma marca válida foi encontrada no arquivo JSON importado.',
    };
  }

  return { brands: validBrands, error: null };
}

export function mergeImportedBrandDnas(
  existing: readonly SavedBrandDnaRecord[],
  incoming: readonly SavedBrandDnaRecord[]
): { merged: SavedBrandDnaRecord[]; importedCount: number } {
  let next = [...existing];
  let importedCount = 0;

  for (const item of incoming) {
    // Match by id or exact case-insensitive brand name to avoid accidental duplicates
    const existingById = next.find((b) => b.id === item.id);
    const existingByName = next.find(
      (b) => b.name.toLowerCase() === item.name.toLowerCase()
    );
    const target = existingById || existingByName;
    const recordToSave: SavedBrandDnaRecord = target
      ? { ...item, id: target.id, createdAt: target.createdAt, updatedAt: new Date().toISOString() }
      : item;
    next = upsertSavedBrandDna(next, recordToSave);
    importedCount += 1;
  }

  return { merged: next, importedCount };
}

export async function loadSavedBrandDnas(): Promise<SavedBrandDnaRecord[]> {
  const raw = await readStudioKv<unknown[]>(BRAND_DNA_STORAGE_KEY);
  if (!Array.isArray(raw)) return [];
  return raw
    .map(sanitizeSavedBrandDnaRecord)
    .filter((item): item is SavedBrandDnaRecord => item !== null)
    .slice(0, MAX_SAVED_BRAND_DNAS);
}

export async function saveSavedBrandDnas(
  records: readonly SavedBrandDnaRecord[]
): Promise<StorageBackendUsed> {
  return writeStudioKv(BRAND_DNA_STORAGE_KEY, records.slice(0, MAX_SAVED_BRAND_DNAS));
}
