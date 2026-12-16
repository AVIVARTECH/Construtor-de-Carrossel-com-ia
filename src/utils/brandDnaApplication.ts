import type { CarouselBriefing, VisualStyleId } from './carouselLogic.ts';
import {
  GOOGLE_FONTS_CATALOG,
  getContrastRatio,
  normalizeCustomFontName,
  type TypographySettings,
} from './typographyLogic.ts';
import { hexToRgb } from './brandDnaColorExtractor.ts';
import { normalizeHexStrict, type BrandDnaProfile } from './brandDnaSchema.ts';

export interface BrandDnaCustomPalette {
  id: string;
  name: string;
  brandName: string;
  bg: string;
  text: string;
  accent: string;
}

export interface BrandDnaRollbackSnapshot {
  paletteId: string;
  customColors: CarouselBriefing['customColors'];
  visualStyle: VisualStyleId;
  tone: string;
  typography: TypographySettings;
  isDesignPlanApplied: boolean;
}

export interface BrandDnaWcagAlert {
  ratio: number;
  bg: string;
  text: string;
  message: string;
}

export interface BrandDnaArtApplicationResult {
  palette: BrandDnaCustomPalette;
  visualStyle: VisualStyleId;
  tone: string;
  headingFont: string;
  bodyFont: string;
  contrastRatio: number;
  wcagPassAA: boolean;
  wcagAlert: BrandDnaWcagAlert | null;
  voiceSummary: string;
}

export interface BrandDnaCopilotContext {
  brandName: string;
  segment: string;
  targetAudience: string;
  paletteId: string;
  paletteName: string;
  colors: Array<{ hex: string; papel: string }>;
  headingFont: string;
  bodyFont: string;
  visualTone: string;
  visualDescription: string;
  voiceTone: string;
  values: string[];
}

export function buildBrandPaletteSlug(brandName: string): string {
  const cleaned = brandName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned || 'personalizada';
}

export function buildBrandPaletteId(brandName: string): string {
  return `brand-dna-${buildBrandPaletteSlug(brandName)}`;
}

export function buildBrandPaletteName(brandName: string): string {
  const trimmed = brandName.trim();
  return `Marca: ${trimmed || 'Personalizada'}`;
}

function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);
}

export function suggestHighContrastTextForBg(bgHex: string): string {
  const lum = getRelativeLuminance(bgHex);
  return lum > 0.36 ? '#0F172A' : '#F8FAFC';
}

function getColorSaturation(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const max = Math.max(rgb[0], rgb[1], rgb[2]);
  const min = Math.min(rgb[0], rgb[1], rgb[2]);
  return max === 0 ? 0 : (max - min) / max;
}

function isNeutralSurfaceColor(hex: string): boolean {
  const lum = getRelativeLuminance(hex);
  const sat = getColorSaturation(hex);
  return sat <= 0.22 && (lum >= 0.72 || lum <= 0.16);
}

export function resolvePaletteTripletFromBrandDna(
  dna: BrandDnaProfile,
  fallbackColors: { bg: string; text: string; accent: string }
): { bg: string; text: string; accent: string } {
  const validColors = dna.cores
    .map((c) => {
      const hex = normalizeHexStrict(c.hex);
      return hex ? { ...c, hex } : null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  const findByRole = (roles: readonly string[]) =>
    validColors.find((c) => roles.includes(c.papel))?.hex;

  // 1. Background: prefer explicit 'fundo'; otherwise pick a neutral surface color from DNA before falling back.
  // Never blindly turn a vibrant 'primaria'/'destaque' brand accent into the entire slide background.
  const explicitBg = findByRole(['fundo']);
  const neutralCandidate = validColors.find(
    (c) => c.papel !== 'destaque' && c.papel !== 'primaria' && isNeutralSurfaceColor(c.hex)
  )?.hex;
  const anyNeutralCandidate = validColors.find((c) => isNeutralSurfaceColor(c.hex))?.hex;
  const bg = explicitBg || neutralCandidate || anyNeutralCandidate || fallbackColors.bg;

  // 2. Text: prefer explicit 'texto' (distinct from bg); otherwise pick highest-contrast neutral or safe AA text
  let text = findByRole(['texto']);
  if (!text || text === bg) {
    const candidates = validColors.filter((c) => c.hex !== bg);
    const highContrastCandidate = candidates
      .slice()
      .sort((a, b) => getContrastRatio(b.hex, bg) - getContrastRatio(a.hex, bg))[0];
    if (highContrastCandidate && getContrastRatio(highContrastCandidate.hex, bg) >= 4.5) {
      text = highContrastCandidate.hex;
    } else {
      text = suggestHighContrastTextForBg(bg);
    }
  }

  // 3. Accent: prioritize the brand's signature color ('primaria', then 'destaque', then 'secundaria')
  let accent =
    validColors.find((c) => c.papel === 'primaria' && c.hex !== bg && c.hex !== text)?.hex ||
    validColors.find((c) => c.papel === 'destaque' && c.hex !== bg && c.hex !== text)?.hex ||
    validColors.find((c) => c.papel === 'secundaria' && c.hex !== bg && c.hex !== text)?.hex ||
    findByRole(['primaria', 'destaque', 'secundaria']);

  if (!accent || accent === bg) {
    accent =
      validColors.find((c) => c.hex !== bg && c.hex !== text)?.hex ||
      validColors[0]?.hex ||
      fallbackColors.accent;
  }

  return { bg, text, accent };
}

export function mapBrandDnaToVisualStyle(
  dna: BrandDnaProfile,
  bgHex: string
): VisualStyleId {
  const haystack = [
    dna.estilo_visual.descricao,
    dna.estilo_visual.tom,
    dna.estilo_visual.layout,
    dna.estilo_visual.uso_de_imagens,
    dna.marca.segmento,
  ]
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (/(luxo|quiet|alta moda|sofisticad|premium|joalheria|boutique)/.test(haystack)) {
    return 'luxury_minimal_quiet';
  }
  if (/(blueprint|tecnic|engenharia|arquitetonic|diagrama|grade tecnica)/.test(haystack)) {
    return 'studio_blueprint';
  }
  if (/(glass|vidro|futurist|saas|startup|tech|inovacao)/.test(haystack)) {
    return 'glass_modern';
  }
  if (/(cromatic|atelier|vibrant|artistico|metalico)/.test(haystack)) {
    return 'chromatic_luxury_atelier';
  }
  if (/(revista|magazine|serif|editorial classic|literario)/.test(haystack)) {
    return 'magazine_serif';
  }
  if (/(monolito|alto contraste|brutalist|impacto|dramatic)/.test(haystack)) {
    return 'high_contrast_monolith';
  }
  if (/(bold|forte|ousad|energet|esport)/.test(haystack)) {
    return 'bold_statement';
  }
  if (/(minimal|clean|limp|suico|leve|branco|claro)/.test(haystack)) {
    return 'minimal_clean';
  }

  return getRelativeLuminance(bgHex) > 0.5 ? 'minimal_clean' : 'editorial_dark';
}

export function resolveBrandDnaFont(
  rawFontName: string,
  fallbackFont: string
): string {
  const cleaned = (rawFontName || '').trim();
  if (!cleaned) return fallbackFont;

  const lower = cleaned.toLowerCase();

  // Exact match in curated Google Fonts catalog
  const exact = GOOGLE_FONTS_CATALOG.find((f) => f.family.toLowerCase() === lower);
  if (exact) return exact.family;

  // Partial prefix/contains match (e.g., "Playfair" -> "Playfair Display")
  const partial = GOOGLE_FONTS_CATALOG.find(
    (f) => f.family.toLowerCase().includes(lower) || lower.includes(f.family.toLowerCase())
  );
  if (partial) return partial.family;

  // Generic category hints
  if (/(serif|serifada|georgia|garamond|didot|bodoni)/.test(lower)) {
    return 'Playfair Display';
  }
  if (/(mono|monospace|code|courier)/.test(lower)) {
    return 'JetBrains Mono';
  }
  if (/(condens|display|impact|grotesque)/.test(lower)) {
    return 'Bricolage Grotesque';
  }
  if (/(sans|helvetica|arial|futura|proxima|gotham)/.test(lower)) {
    return 'Plus Jakarta Sans';
  }

  const sanitized = normalizeCustomFontName(cleaned);
  return sanitized || fallbackFont;
}

export function buildBrandDnaArtApplication(
  dna: BrandDnaProfile,
  currentBriefing: CarouselBriefing,
  currentTypography: TypographySettings
): BrandDnaArtApplicationResult {
  const brandName = dna.marca.nome.trim() || 'Personalizada';
  const triplet = resolvePaletteTripletFromBrandDna(dna, currentBriefing.customColors);

  const palette: BrandDnaCustomPalette = {
    id: buildBrandPaletteId(brandName),
    name: buildBrandPaletteName(brandName),
    brandName,
    bg: triplet.bg,
    text: triplet.text,
    accent: triplet.accent,
  };

  const visualStyle = mapBrandDnaToVisualStyle(dna, triplet.bg);
  const tone = dna.dna.tom_de_voz.trim() || currentBriefing.tone;
  const headingFont = resolveBrandDnaFont(dna.tipografia.titulo, currentTypography.headingFont);
  const bodyFont = resolveBrandDnaFont(dna.tipografia.corpo, currentTypography.bodyFont);

  const contrastRatio = getContrastRatio(triplet.text, triplet.bg);
  const wcagPassAA = contrastRatio >= 4.5;

  const wcagAlert: BrandDnaWcagAlert | null = wcagPassAA
    ? null
    : {
        ratio: contrastRatio,
        bg: triplet.bg,
        text: triplet.text,
        message: `Atenção de acessibilidade WCAG: o contraste entre fundo (${triplet.bg}) e texto (${triplet.text}) está em ${contrastRatio.toFixed(1)}:1, abaixo do mínimo recomendado de 4.5:1 (AA). Sugerimos clarear o texto ou escurecer o fundo para garantir leitura nos slides.`,
      };

  const voiceSummary = wcagPassAA
    ? `DNA da marca ${brandName} aplicado à Arte! Criei e selecionei a paleta ${palette.name}, ajustei o estilo visual e configurei a tipografia ${headingFont} com ${bodyFont}. O contraste WCAG entre fundo e texto passou com ${contrastRatio.toFixed(1)} para 1.`
    : `DNA da marca ${brandName} aplicado à Arte com a paleta ${palette.name} e tipografia ${headingFont}. Atenção: o contraste entre fundo e texto ficou em ${contrastRatio.toFixed(1)} para 1, abaixo do padrão WCAG 4.5. Recomendo ajustar o contraste para melhorar a legibilidade.`;

  return {
    palette,
    visualStyle,
    tone,
    headingFont,
    bodyFont,
    contrastRatio,
    wcagPassAA,
    wcagAlert,
    voiceSummary,
  };
}

export function buildBrandDnaCopilotContext(
  dna: BrandDnaProfile,
  palette?: BrandDnaCustomPalette | null
): BrandDnaCopilotContext {
  const brandName = dna.marca.nome.trim() || 'Personalizada';
  return {
    brandName,
    segment: dna.marca.segmento.trim(),
    targetAudience: dna.marca.publico_alvo.trim(),
    paletteId: palette?.id || buildBrandPaletteId(brandName),
    paletteName: palette?.name || buildBrandPaletteName(brandName),
    colors: dna.cores.slice(0, 8).map((c) => ({ hex: c.hex, papel: c.papel })),
    headingFont: dna.tipografia.titulo.trim(),
    bodyFont: dna.tipografia.corpo.trim(),
    visualTone: dna.estilo_visual.tom.trim(),
    visualDescription: dna.estilo_visual.descricao.trim(),
    voiceTone: dna.dna.tom_de_voz.trim(),
    values: dna.dna.valores.slice(0, 6),
  };
}
