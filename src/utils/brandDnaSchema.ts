import {
  hexToRgb,
  rgbToHex,
  type ExtractedBrandColor,
} from './brandDnaColorExtractor.ts';

export type BrandColorRole = 'primaria' | 'secundaria' | 'fundo' | 'texto' | 'destaque';
export type BrandColorOrigin = 'imagem' | 'site' | 'inferido';

export interface BrandDnaColorEntry {
  hex: string;
  rgb: [number, number, number];
  papel: BrandColorRole;
  origem: BrandColorOrigin;
}

export interface BrandDnaProfile {
  marca: {
    nome: string;
    segmento: string;
    publico_alvo: string;
  };
  cores: BrandDnaColorEntry[];
  tipografia: {
    titulo: string;
    corpo: string;
    estimado: boolean;
  };
  estilo_visual: {
    descricao: string;
    tom: string;
    layout: string;
    uso_de_imagens: string;
  };
  dna: {
    valores: string[];
    missao: string;
    objetivo: string;
    metas: string[];
    tom_de_voz: string;
  };
  confianca: Record<string, number>;
  nao_encontrado: string[];
}

const VALID_ROLES: readonly BrandColorRole[] = [
  'primaria',
  'secundaria',
  'fundo',
  'texto',
  'destaque',
];

const VALID_ORIGINS: readonly BrandColorOrigin[] = ['imagem', 'site', 'inferido'];

export function stripJsonMarkdownFences(raw: string): string {
  const trimmed = (raw || '').trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export function normalizeHexStrict(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const rgb = hexToRgb(raw);
  if (!rgb) return null;
  return rgbToHex(rgb[0], rgb[1], rgb[2]);
}

function cleanString(value: unknown, maxLen = 280): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems = 10, maxItemLen = 140): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const cleaned = cleanString(item, maxItemLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

function normalizeRole(value: unknown, fallback: BrandColorRole): BrandColorRole {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase() as BrandColorRole;
    if ((VALID_ROLES as readonly string[]).includes(lower)) {
      return lower;
    }
  }
  return fallback;
}

function normalizeOrigin(value: unknown, fallback: BrandColorOrigin): BrandColorOrigin {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase() as BrandColorOrigin;
    if ((VALID_ORIGINS as readonly string[]).includes(lower)) {
      return lower;
    }
  }
  return fallback;
}

function relativeLuminance(rgb: readonly [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);
}

function colorSaturation(rgb: readonly [number, number, number]): number {
  const max = Math.max(rgb[0], rgb[1], rgb[2]);
  const min = Math.min(rgb[0], rgb[1], rgb[2]);
  return max === 0 ? 0 : (max - min) / max;
}

function rgbPerceptualDistance(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  const rMean = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
  );
}

export function createEmptyBrandDnaProfile(): BrandDnaProfile {
  return {
    marca: {
      nome: '',
      segmento: '',
      publico_alvo: '',
    },
    cores: [],
    tipografia: {
      titulo: '',
      corpo: '',
      estimado: true,
    },
    estilo_visual: {
      descricao: '',
      tom: '',
      layout: '',
      uso_de_imagens: '',
    },
    dna: {
      valores: [],
      missao: '',
      objetivo: '',
      metas: [],
      tom_de_voz: '',
    },
    confianca: {},
    nao_encontrado: [],
  };
}

export function normalizeBrandDnaPayload(rawInput: unknown): BrandDnaProfile {
  const base = createEmptyBrandDnaProfile();
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return base;
  }

  const raw = rawInput as Record<string, any>;
  const rawMarca = raw.marca && typeof raw.marca === 'object' ? raw.marca : {};
  const rawTipografia = raw.tipografia && typeof raw.tipografia === 'object' ? raw.tipografia : {};
  const rawEstilo = raw.estilo_visual && typeof raw.estilo_visual === 'object' ? raw.estilo_visual : {};
  const rawDna = raw.dna && typeof raw.dna === 'object' ? raw.dna : {};
  const rawConfianca = raw.confianca && typeof raw.confianca === 'object' ? raw.confianca : {};

  const cores: BrandDnaColorEntry[] = [];
  const seenHex = new Set<string>();
  const defaultRoles: BrandColorRole[] = ['primaria', 'secundaria', 'fundo', 'texto', 'destaque'];

  if (Array.isArray(raw.cores)) {
    for (let i = 0; i < raw.cores.length; i++) {
      const item = raw.cores[i];
      if (!item || typeof item !== 'object') continue;

      let hex = normalizeHexStrict(item.hex);
      if (!hex && Array.isArray(item.rgb) && item.rgb.length === 3) {
        const [r, g, b] = item.rgb.map((v: unknown) => Number(v));
        if ([r, g, b].every((n) => Number.isFinite(n) && n >= 0 && n <= 255)) {
          hex = rgbToHex(r, g, b);
        }
      }
      if (!hex || seenHex.has(hex)) continue;
      seenHex.add(hex);

      const rgb = hexToRgb(hex)!;
      cores.push({
        hex,
        rgb,
        papel: normalizeRole(item.papel, defaultRoles[i % defaultRoles.length]),
        origem: normalizeOrigin(item.origem, 'inferido'),
      });
    }
  }

  const confianca: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawConfianca)) {
    const key = cleanString(k, 40);
    const num = Number(v);
    if (key && Number.isFinite(num)) {
      const clamped = num > 1 && num <= 100 ? Math.round(num) / 100 : Math.max(0, Math.min(1, num));
      confianca[key] = Math.round(clamped * 100) / 100;
    }
  }

  return {
    marca: {
      nome: cleanString(rawMarca.nome, 120),
      segmento: cleanString(rawMarca.segmento, 160),
      publico_alvo: cleanString(rawMarca.publico_alvo, 220),
    },
    cores,
    tipografia: {
      titulo: cleanString(rawTipografia.titulo, 80),
      corpo: cleanString(rawTipografia.corpo, 80),
      estimado: typeof rawTipografia.estimado === 'boolean' ? rawTipografia.estimado : true,
    },
    estilo_visual: {
      descricao: cleanString(rawEstilo.descricao, 320),
      tom: cleanString(rawEstilo.tom, 160),
      layout: cleanString(rawEstilo.layout, 220),
      uso_de_imagens: cleanString(rawEstilo.uso_de_imagens, 220),
    },
    dna: {
      valores: cleanStringArray(rawDna.valores, 8, 80),
      missao: cleanString(rawDna.missao, 280),
      objetivo: cleanString(rawDna.objetivo, 280),
      metas: cleanStringArray(rawDna.metas, 8, 140),
      tom_de_voz: cleanString(rawDna.tom_de_voz, 220),
    },
    confianca,
    nao_encontrado: cleanStringArray(raw.nao_encontrado, 20, 120),
  };
}

export function parseBrandDnaJson(rawText: string): BrandDnaProfile {
  const cleaned = stripJsonMarkdownFences(rawText);
  const parsed = JSON.parse(cleaned);
  return normalizeBrandDnaPayload(parsed);
}

function inferRoleForUnmatchedLocalColor(
  rgb: readonly [number, number, number],
  usedRoles: Set<BrandColorRole>
): BrandColorRole {
  const lum = relativeLuminance(rgb);
  const sat = colorSaturation(rgb);

  if (!usedRoles.has('fundo') && (lum < 0.16 || lum > 0.86)) {
    return 'fundo';
  }
  if (!usedRoles.has('texto') && (lum > 0.78 || lum < 0.12)) {
    return 'texto';
  }
  if (!usedRoles.has('primaria') && sat >= 0.3) {
    return 'primaria';
  }
  if (!usedRoles.has('destaque') && sat >= 0.35) {
    return 'destaque';
  }
  if (!usedRoles.has('secundaria')) {
    return 'secundaria';
  }

  for (const role of VALID_ROLES) {
    if (!usedRoles.has(role)) return role;
  }
  return sat >= 0.35 ? 'destaque' : 'secundaria';
}

/**
 * Merges AI-inferred Brand DNA colors with locally measured Canvas colors (Etapa 2).
 * Locally measured HEX/RGB values ALWAYS prevail over AI-estimated image HEX values.
 */
export function mergeBrandDnaWithLocalColors(
  aiProfile: BrandDnaProfile,
  localColors: readonly ExtractedBrandColor[]
): BrandDnaProfile {
  const validLocal = localColors
    .map((c) => {
      const hex = normalizeHexStrict(c.hex);
      if (!hex) return null;
      const rgb = hexToRgb(hex)!;
      return { ...c, hex, rgb };
    })
    .filter((c): c is ExtractedBrandColor => c !== null);

  if (validLocal.length === 0) {
    return aiProfile;
  }

  const usedLocalIndices = new Set<number>();
  const usedRoles = new Set<BrandColorRole>();
  const mergedColors: BrandDnaColorEntry[] = [];
  const seenHex = new Set<string>();

  // Step 1: Assign AI semantic roles onto the closest locally measured colors (local HEX/RGB prevail!)
  for (const aiColor of aiProfile.cores) {
    let bestLocalIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < validLocal.length; i++) {
      if (usedLocalIndices.has(i)) continue;
      const dist = rgbPerceptualDistance(aiColor.rgb, validLocal[i].rgb);
      if (dist < bestDist) {
        bestDist = dist;
        bestLocalIdx = i;
      }
    }

    // Match if close perceptually, or if AI explicitly claimed origem === 'imagem'
    const shouldBindLocal =
      bestLocalIdx !== -1 && (bestDist <= 110 || aiColor.origem === 'imagem');

    if (shouldBindLocal) {
      const local = validLocal[bestLocalIdx];
      usedLocalIndices.add(bestLocalIdx);
      if (!seenHex.has(local.hex)) {
        seenHex.add(local.hex);
        usedRoles.add(aiColor.papel);
        mergedColors.push({
          hex: local.hex,
          rgb: local.rgb,
          papel: aiColor.papel,
          origem: 'imagem',
        });
      }
    } else if (aiColor.origem === 'site' && !seenHex.has(aiColor.hex)) {
      seenHex.add(aiColor.hex);
      usedRoles.add(aiColor.papel);
      mergedColors.push({
        hex: aiColor.hex,
        rgb: aiColor.rgb,
        papel: aiColor.papel,
        origem: 'site',
      });
    }
  }

  // Step 2: Preserve every remaining locally measured color so no measured swatch is lost
  for (let i = 0; i < validLocal.length; i++) {
    if (usedLocalIndices.has(i)) continue;
    const local = validLocal[i];
    if (seenHex.has(local.hex)) continue;
    seenHex.add(local.hex);
    const role = inferRoleForUnmatchedLocalColor(local.rgb, usedRoles);
    usedRoles.add(role);
    mergedColors.push({
      hex: local.hex,
      rgb: local.rgb,
      papel: role,
      origem: 'imagem',
    });
  }

  return {
    ...aiProfile,
    cores: mergedColors.slice(0, 8),
  };
}
