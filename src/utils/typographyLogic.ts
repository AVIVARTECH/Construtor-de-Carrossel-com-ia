import type { VisualStyleId } from './carouselLogic';

export type FontCategory =
  | 'Sans-Serif'
  | 'Serif'
  | 'Display'
  | 'Condensada'
  | 'Manuscrita'
  | 'Monospace';

export interface GoogleFontSpec {
  family: string;
  category: FontCategory;
  weights: number[];
  previewTag: string;
}

export interface ColorTonality {
  hueShift: number; // -45 to 45 degrees
  saturation: number; // -50 to 50 percent delta
  lightness: number; // -35 to 35 percent delta
  warmth: number; // -30 (cool) to 30 (warm)
  scrimOpacity: number; // 0.2 to 0.95
}

export type BodyEmphasisStyle = 'accent_bar' | 'luminous_card' | 'dual_color' | 'clean';

export interface BodyEmphasisStyleSpec {
  id: BodyEmphasisStyle;
  label: string;
  shortLabel: string;
  description: string;
}

export const BODY_EMPHASIS_STYLES: BodyEmphasisStyleSpec[] = [
  {
    id: 'accent_bar',
    label: 'Barra Editorial',
    shortLabel: 'Barra',
    description: 'Linha vertical luminosa destacando o texto de apoio com hierarquia de revista.',
  },
  {
    id: 'luminous_card',
    label: 'Cartão Destaque',
    shortLabel: 'Cartão',
    description: 'Superfície translúcida de alto contraste para leitura impecável sobre qualquer fundo.',
  },
  {
    id: 'dual_color',
    label: 'Cores Duplas',
    shortLabel: '2 Cores',
    description: 'Realça palavras-chave e dados do texto de apoio em cor contrastante.',
  },
  {
    id: 'clean',
    label: 'Editorial Limpo',
    shortLabel: 'Limpo',
    description: 'Tipografia ampliada pura com peso reforçado e leitura limpa.',
  },
];

export interface BodyWordToken {
  word: string;
  emphasized: boolean;
}

export interface TypographySettings {
  headingFont: string;
  bodyFont: string;
  headingWeight: number;
  bodyWeight: number;
  headingSizeScale: number; // 0.75 to 1.4
  bodySizeScale: number; // 0.8 to 1.5
  lineHeightScale: number; // 1.0 to 1.6
  letterSpacingPx: number; // -2 to 6
  textAlign: 'left' | 'center' | 'right';
  headingUppercase: boolean;
  textShadowStrength: number; // 0 to 100
  useCustomTextColors: boolean;
  useCustomBodyColor?: boolean;
  headingColor: string;
  bodyColor: string;
  accentColor: string;
  bodyEmphasisStyle?: BodyEmphasisStyle;
  bodyHighlightColor?: string;
  tonality: ColorTonality;
}

export interface BodySizePreset {
  id: 'pp' | 'p' | 'm' | 'g' | 'gg' | 'xg';
  label: string;
  scale: number;
  description: string;
}

export const BODY_SIZE_PRESETS: BodySizePreset[] = [
  { id: 'pp', label: 'PP', scale: 0.85, description: 'Compacto (85%)' },
  { id: 'p', label: 'P', scale: 0.95, description: 'Equilibrado (95%)' },
  { id: 'm', label: 'M', scale: 1.05, description: 'Editorial (105%)' },
  { id: 'g', label: 'G', scale: 1.15, description: 'Destaque (115%)' },
  { id: 'gg', label: 'GG', scale: 1.3, description: 'Grande (130%)' },
  { id: 'xg', label: 'XG', scale: 1.45, description: 'Máximo (145%)' },
];

export const BODY_COLOR_PRESETS: Array<{ label: string; hex: string; idealFor: 'dark' | 'light' }> = [
  { label: 'Branco Puro', hex: '#FFFFFF', idealFor: 'dark' },
  { label: 'Ouro Suave', hex: '#FDE68A', idealFor: 'dark' },
  { label: 'Ciano Cristal', hex: '#7DD3FC', idealFor: 'dark' },
  { label: 'Menta Luminosa', hex: '#6EE7B7', idealFor: 'dark' },
  { label: 'Coral Solar', hex: '#FDBA74', idealFor: 'dark' },
  { label: 'Lavanda Clara', hex: '#DDD6FE', idealFor: 'dark' },
  { label: 'Marfim Creme', hex: '#FEF3C7', idealFor: 'dark' },
  { label: 'Prata Brilhante', hex: '#E2E8F0', idealFor: 'dark' },
  { label: 'Azul Marinho', hex: '#1E3A8A', idealFor: 'light' },
  { label: 'Obsidiana', hex: '#0F172A', idealFor: 'light' },
];

export interface BodyTypographySuggestion {
  id: string;
  name: string;
  bodyFont: string;
  bodyWeight: number;
  bodyColor: string;
  bodySizeScale: number;
  sizeLabel: string;
  bodyEmphasisStyle?: BodyEmphasisStyle;
  rationale: string;
}

export type TypographyHierarchyPresetId =
  | 'assimetrica_editorial'
  | 'luxo_silencioso'
  | 'monolito_contraste'
  | 'tecnica_precisa';

export interface TypographyHierarchyPreset {
  id: TypographyHierarchyPresetId;
  label: string;
  shortLabel: string;
  description: string;
  headingSizeScale: number;
  bodySizeScale: number;
  lineHeightScale: number;
  letterSpacingPx: number;
  headingUppercase: boolean;
}

export const TYPOGRAPHY_HIERARCHY_PRESETS: TypographyHierarchyPreset[] = [
  {
    id: 'assimetrica_editorial',
    label: 'Editorial Assimétrica',
    shortLabel: 'Assimétrica',
    description: 'Título dominante (122%) + corpo contido (102%) com kerning óptico -0.8px de revista.',
    headingSizeScale: 1.22,
    bodySizeScale: 1.02,
    lineHeightScale: 1.15,
    letterSpacingPx: -0.8,
    headingUppercase: false,
  },
  {
    id: 'luxo_silencioso',
    label: 'Luxo Silencioso',
    shortLabel: 'Quiet Luxury',
    description: 'Proporção refinada (116%/98%) com respiro amplo e kerning aberto +0.6px para serifas.',
    headingSizeScale: 1.16,
    bodySizeScale: 0.98,
    lineHeightScale: 1.24,
    letterSpacingPx: 0.6,
    headingUppercase: false,
  },
  {
    id: 'monolito_contraste',
    label: 'Monólito Alto Contraste',
    shortLabel: 'Monólito',
    description: 'Manchete monumental (132%) com kerning fechado -1.2px e entrelinha compacta para capa.',
    headingSizeScale: 1.32,
    bodySizeScale: 1.04,
    lineHeightScale: 1.1,
    letterSpacingPx: -1.2,
    headingUppercase: false,
  },
  {
    id: 'tecnica_precisa',
    label: 'Técnica & Frameworks',
    shortLabel: 'Técnica',
    description: 'Hierarquia limpa (112%/105%) com kerning calibrado -0.3px para guias e dados.',
    headingSizeScale: 1.12,
    bodySizeScale: 1.05,
    lineHeightScale: 1.22,
    letterSpacingPx: -0.3,
    headingUppercase: false,
  },
];

export interface CuratedHeadlineFontPreset {
  id: string;
  label: string;
  vibe: string;
  headingFont: string;
  headingWeight: number;
  headingSizeScale: number;
  letterSpacingPx: number;
  headingUppercase: boolean;
}

export const CURATED_HEADLINE_FONT_PRESETS: CuratedHeadlineFontPreset[] = [
  {
    id: 'editorial_playfair',
    label: 'Editorial Luxo',
    vibe: 'Serifa Clássica',
    headingFont: 'Playfair Display',
    headingWeight: 700,
    headingSizeScale: 1.18,
    letterSpacingPx: -0.4,
    headingUppercase: false,
  },
  {
    id: 'impacto_bricolage',
    label: 'Impacto Moderno',
    vibe: 'Display Autoral',
    headingFont: 'Bricolage Grotesque',
    headingWeight: 800,
    headingSizeScale: 1.12,
    letterSpacingPx: -0.8,
    headingUppercase: false,
  },
  {
    id: 'poster_bebas',
    label: 'Poster Alto Impacto',
    vibe: 'Condensada Caps',
    headingFont: 'Bebas Neue',
    headingWeight: 400,
    headingSizeScale: 1.3,
    letterSpacingPx: 1.2,
    headingUppercase: true,
  },
  {
    id: 'fashion_bodoni',
    label: 'Revista Alta Moda',
    vibe: 'Serifa Contraste',
    headingFont: 'Bodoni Moda',
    headingWeight: 700,
    headingSizeScale: 1.2,
    letterSpacingPx: -0.2,
    headingUppercase: false,
  },
  {
    id: 'vanguarda_syne',
    label: 'Vanguarda Criativa',
    vibe: 'Display Geométrica',
    headingFont: 'Syne',
    headingWeight: 800,
    headingSizeScale: 1.14,
    letterSpacingPx: -0.8,
    headingUppercase: false,
  },
  {
    id: 'tech_space',
    label: 'Tech Precisão',
    vibe: 'Sans Geométrica',
    headingFont: 'Space Grotesk',
    headingWeight: 700,
    headingSizeScale: 1.1,
    letterSpacingPx: -0.6,
    headingUppercase: false,
  },
];

export function applyCuratedHeadlineFontPreset(
  current: TypographySettings,
  preset: CuratedHeadlineFontPreset
): TypographySettings {
  return {
    ...current,
    headingFont: preset.headingFont,
    headingWeight: preset.headingWeight,
    headingSizeScale: preset.headingSizeScale,
    letterSpacingPx: preset.letterSpacingPx,
    headingUppercase: preset.headingUppercase,
  };
}

export function getNextCuratedHeadlineFontPreset(
  currentHeadingFont: string
): CuratedHeadlineFontPreset {
  const normalized = (currentHeadingFont || '').trim().toLowerCase();
  const idx = CURATED_HEADLINE_FONT_PRESETS.findIndex(
    (p) => p.headingFont.toLowerCase() === normalized
  );
  if (idx === -1) return CURATED_HEADLINE_FONT_PRESETS[0];
  return CURATED_HEADLINE_FONT_PRESETS[(idx + 1) % CURATED_HEADLINE_FONT_PRESETS.length];
}

export interface FontPairingSuggestion {
  id: string;
  name: string;
  headingFont: string;
  bodyFont: string;
  headingWeight: number;
  bodyWeight: number;
  vibe: string;
  rationale: string;
  headingSizeScale?: number;
  bodySizeScale?: number;
  lineHeightScale?: number;
  letterSpacingPx?: number;
  hierarchyLabel?: string;
  kerningNote?: string;
  suggestedColors: {
    heading: string;
    body: string;
    accent: string;
  };
  suggestedTonality: {
    hueShift: number;
    saturation: number;
    lightness: number;
    warmth: number;
  };
}

export const GOOGLE_FONTS_CATALOG: GoogleFontSpec[] = [
  // Sans-Serif (Flagship Editorial, Geometric & Neo-Grotesque)
  { family: 'Plus Jakarta Sans', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Geométrica versátil' },
  { family: 'Outfit', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Limpa e tecnológica' },
  { family: 'Manrope', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Alta legibilidade' },
  { family: 'DM Sans', category: 'Sans-Serif', weights: [400, 500, 700], previewTag: 'Minimalista suíça' },
  { family: 'Montserrat', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Impacto digital' },
  { family: 'Poppins', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Amigável e moderna' },
  { family: 'Urbanist', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Fina e contemporânea' },
  { family: 'Public Sans', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Neutra corporativa' },
  { family: 'Sora', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Inovação & IA' },
  { family: 'Work Sans', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Leitura contínua' },
  { family: 'Nunito Sans', category: 'Sans-Serif', weights: [400, 600, 700, 800], previewTag: 'Acolhedora e clara' },
  { family: 'Space Grotesk', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Editorial tech' },
  { family: 'Raleway', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Elegante e fina' },
  { family: 'Inter', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Interface universal' },
  { family: 'Figtree', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Geométrica amigável' },
  { family: 'Archivo', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Editorial suíça' },
  { family: 'Epilogue', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Contemporânea limpa' },
  { family: 'Schibsted Grotesk', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Jornalismo digital' },
  { family: 'Onest', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Clareza moderna' },
  { family: 'Albert Sans', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Geométrica nórdica' },
  { family: 'Red Hat Display', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Executiva aberta' },
  { family: 'Jost', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Bauhaus refinada' },
  { family: 'Josefin Sans', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Art déco geométrica' },
  { family: 'Lexend', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Leitura acelerada' },
  { family: 'Rubik', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Moderna arredondada' },
  { family: 'Mulish', category: 'Sans-Serif', weights: [400, 500, 600, 700, 800], previewTag: 'Minimalista suave' },
  { family: 'Lato', category: 'Sans-Serif', weights: [400, 700], previewTag: 'Corporativa clássica' },
  { family: 'Open Sans', category: 'Sans-Serif', weights: [400, 600, 700], previewTag: 'Humanista universal' },
  { family: 'Roboto', category: 'Sans-Serif', weights: [400, 500, 700], previewTag: 'Estrutural neutra' },
  { family: 'Kanit', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Esportiva moderna' },
  { family: 'Titillium Web', category: 'Sans-Serif', weights: [400, 600, 700], previewTag: 'Técnica italiana' },
  { family: 'Exo 2', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Futurista tecnológica' },
  { family: 'Karla', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Grotesca editorial' },
  { family: 'Hind', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'UI limpa e direta' },
  { family: 'Cabin', category: 'Sans-Serif', weights: [400, 500, 600, 700], previewTag: 'Humanista contemporânea' },

  // Serif (Luxury, High-Contrast Fashion, Editorial & Book)
  { family: 'Playfair Display', category: 'Serif', weights: [500, 600, 700, 800], previewTag: 'Luxo & Revista' },
  { family: 'Bodoni Moda', category: 'Serif', weights: [500, 600, 700, 800], previewTag: 'Alto contraste fashion' },
  { family: 'Cormorant Garamond', category: 'Serif', weights: [500, 600, 700], previewTag: 'Alta moda & arte' },
  { family: 'Fraunces', category: 'Serif', weights: [500, 600, 700, 800], previewTag: 'Expressiva editorial' },
  { family: 'DM Serif Display', category: 'Serif', weights: [400], previewTag: 'Capa de alto contraste' },
  { family: 'Instrument Serif', category: 'Serif', weights: [400], previewTag: 'Editorial condensada' },
  { family: 'Italiana', category: 'Serif', weights: [400], previewTag: 'Elegância italiana' },
  { family: 'Prata', category: 'Serif', weights: [400], previewTag: 'Didone sofisticada' },
  { family: 'Yeseva One', category: 'Serif', weights: [400], previewTag: 'Feminina & marcante' },
  { family: 'Lora', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Prosa refinada' },
  { family: 'Source Serif 4', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Jornalismo executivo' },
  { family: 'Merriweather', category: 'Serif', weights: [400, 700], previewTag: 'Clássica legível' },
  { family: 'Libre Baskerville', category: 'Serif', weights: [400, 700], previewTag: 'Autoridade tradicional' },
  { family: 'EB Garamond', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Clássica literária' },
  { family: 'Crimson Pro', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Livro de luxo' },
  { family: 'Newsreader', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Editorial longa leitura' },
  { family: 'Spectral', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Serifa digital nítida' },
  { family: 'Baskervville', category: 'Serif', weights: [400], previewTag: 'Elegância clássica' },
  { family: 'Gilda Display', category: 'Serif', weights: [400], previewTag: 'Alta joalheria & luxo' },
  { family: 'Marcellus', category: 'Serif', weights: [400], previewTag: 'Inscrição romana fina' },
  { family: 'Cormorant', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Display de galeria' },
  { family: 'Rozha One', category: 'Serif', weights: [400], previewTag: 'Manchete ultra-contraste' },
  { family: 'PT Serif', category: 'Serif', weights: [400, 700], previewTag: 'Editorial clássica' },
  { family: 'Bitter', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Slab editorial' },
  { family: 'Arvo', category: 'Serif', weights: [400, 700], previewTag: 'Slab geométrica' },
  { family: 'Zilla Slab', category: 'Serif', weights: [400, 500, 600, 700], previewTag: 'Editorial contemporânea' },
  { family: 'Cardo', category: 'Serif', weights: [400, 700], previewTag: 'Clássica erudita' },

  // Display (Statement, Luxury Monumental & Modern Impact)
  { family: 'Bricolage Grotesque', category: 'Display', weights: [500, 600, 700, 800], previewTag: 'Editorial moderno' },
  { family: 'Syne', category: 'Display', weights: [600, 700, 800], previewTag: 'Vanguarda criativa' },
  { family: 'Unbounded', category: 'Display', weights: [500, 600, 700, 800], previewTag: 'Futurista ousada' },
  { family: 'Cinzel', category: 'Display', weights: [500, 600, 700], previewTag: 'Clássica monumental' },
  { family: 'Cinzel Decorative', category: 'Display', weights: [400, 700], previewTag: 'Ornamental imperial' },
  { family: 'Abril Fatface', category: 'Display', weights: [400], previewTag: 'Capa de alto impacto' },
  { family: 'Archivo Black', category: 'Display', weights: [400], previewTag: 'Manchete forte' },
  { family: 'Righteous', category: 'Display', weights: [400], previewTag: 'Geométrica arrojada' },
  { family: 'Comfortaa', category: 'Display', weights: [400, 500, 600, 700], previewTag: 'Arredondada moderna' },
  { family: 'Poiret One', category: 'Display', weights: [400], previewTag: 'Art déco de luxo' },
  { family: 'Forum', category: 'Display', weights: [400], previewTag: 'Clássica de boutique' },
  { family: 'Dela Gothic One', category: 'Display', weights: [400], previewTag: 'Poster brutalista' },
  { family: 'Chakra Petch', category: 'Display', weights: [500, 600, 700], previewTag: 'Cyber & tecnologia' },
  { family: 'Orbitron', category: 'Display', weights: [500, 600, 700, 800], previewTag: 'Sci-fi & inovação' },
  { family: 'Oxanium', category: 'Display', weights: [500, 600, 700], previewTag: 'Geométrica futurista' },
  { family: 'Lobster', category: 'Display', weights: [400], previewTag: 'Display vintage' },

  // Condensada (High-Retention Headlines & Vertical Formats)
  { family: 'Oswald', category: 'Condensada', weights: [500, 600, 700], previewTag: 'Manchete vertical' },
  { family: 'Barlow Condensed', category: 'Condensada', weights: [500, 600, 700, 800], previewTag: 'Compacta de impacto' },
  { family: 'Antonio', category: 'Condensada', weights: [500, 600, 700], previewTag: 'Stories & Reels' },
  { family: 'Bebas Neue', category: 'Condensada', weights: [400], previewTag: 'Caixa alta marcante' },
  { family: 'Anton', category: 'Condensada', weights: [400], previewTag: 'Ultra-bold viral' },
  { family: 'Big Shoulders Display', category: 'Condensada', weights: [600, 700, 800], previewTag: 'Poster arquitetônico' },
  { family: 'Teko', category: 'Condensada', weights: [500, 600, 700], previewTag: 'Impacto geométrico' },
  { family: 'Fjalla One', category: 'Condensada', weights: [400], previewTag: 'Manchete jornalística' },
  { family: 'League Gothic', category: 'Condensada', weights: [400], previewTag: 'Editorial clássica' },
  { family: 'Staatliches', category: 'Condensada', weights: [400], previewTag: 'Poster caixa alta' },
  { family: 'Yanone Kaffeesatz', category: 'Condensada', weights: [500, 600, 700], previewTag: 'Condensada elegante' },
  { family: 'Saira Condensed', category: 'Condensada', weights: [500, 600, 700], previewTag: 'Esportiva & tech' },

  // Manuscrita (Signature, Wedding, Editorial Accent)
  { family: 'Caveat', category: 'Manuscrita', weights: [500, 600, 700], previewTag: 'Nota orgânica' },
  { family: 'Dancing Script', category: 'Manuscrita', weights: [500, 600, 700], previewTag: 'Assinatura elegante' },
  { family: 'Great Vibes', category: 'Manuscrita', weights: [400], previewTag: 'Caligrafia de gala' },
  { family: 'Allura', category: 'Manuscrita', weights: [400], previewTag: 'Convite de luxo' },
  { family: 'Sacramento', category: 'Manuscrita', weights: [400], previewTag: 'Fina & romântica' },
  { family: 'Pacifico', category: 'Manuscrita', weights: [400], previewTag: 'Retrô amigável' },
  { family: 'Alex Brush', category: 'Manuscrita', weights: [400], previewTag: 'Pincel clássico' },
  { family: 'Parisienne', category: 'Manuscrita', weights: [400], previewTag: 'Editorial parisiense' },
  { family: 'Satisfy', category: 'Manuscrita', weights: [400], previewTag: 'Assinatura moderna' },
  { family: 'Pinyon Script', category: 'Manuscrita', weights: [400], previewTag: 'Convite imperial' },

  // Monospace (Technical, Frameworks & Data)
  { family: 'JetBrains Mono', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Técnica & Dados' },
  { family: 'IBM Plex Mono', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Blueprint & Frameworks' },
  { family: 'Space Mono', category: 'Monospace', weights: [400, 700], previewTag: 'Editorial futurista' },
  { family: 'Fira Code', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Engenharia & IA' },
  { family: 'Source Code Pro', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Tabular precisa' },
  { family: 'Roboto Mono', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Dados limpos' },
  { family: 'Inconsolata', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Editorial condensada' },
  { family: 'Martian Mono', category: 'Monospace', weights: [400, 500, 600, 700], previewTag: 'Grotesca tabular' },
];

export const DEFAULT_TYPOGRAPHY_SETTINGS: TypographySettings = {
  headingFont: 'Bricolage Grotesque',
  bodyFont: 'Plus Jakarta Sans',
  headingWeight: 700,
  bodyWeight: 500,
  headingSizeScale: 1.0,
  bodySizeScale: 1.1,
  lineHeightScale: 1.25,
  letterSpacingPx: 0,
  textAlign: 'left',
  headingUppercase: false,
  textShadowStrength: 24,
  useCustomTextColors: false,
  useCustomBodyColor: false,
  headingColor: '#F8FAFC',
  bodyColor: '#F1F5F9',
  accentColor: '#F59E0B',
  bodyEmphasisStyle: 'accent_bar',
  bodyHighlightColor: '#FDE68A',
  tonality: {
    hueShift: 0,
    saturation: 0,
    lightness: 0,
    warmth: 0,
    scrimOpacity: 0.76,
  },
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = (hex || '#000000').replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hUnit = hn / 360;

  return {
    r: Math.round(hue2rgb(p, q, hUnit + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hUnit) * 255),
    b: Math.round(hue2rgb(p, q, hUnit - 1 / 3) * 255),
  };
}

/**
 * Adjusts a hex color by hue shift, saturation delta, lightness delta, and warmth tint.
 */
export function adjustColorTonality(
  hex: string,
  tonality: Pick<ColorTonality, 'hueShift' | 'saturation' | 'lightness' | 'warmth'>
): string {
  const { r, g, b } = hexToRgb(hex);
  const hsl = rgbToHsl(r, g, b);

  const nextH = (hsl.h + (tonality.hueShift || 0) + 360) % 360;
  const nextS = clamp(hsl.s + (tonality.saturation || 0), 0, 100);
  const nextL = clamp(hsl.l + (tonality.lightness || 0), 0, 100);

  const rgb = hslToRgb(nextH, nextS, nextL);

  const warmth = clamp(tonality.warmth || 0, -30, 30);
  const warmedR = clamp(rgb.r + warmth * 0.9, 0, 255);
  const warmedG = clamp(rgb.g + warmth * 0.2, 0, 255);
  const warmedB = clamp(rgb.b - warmth * 0.9, 0, 255);

  return rgbToHex(warmedR, warmedG, warmedB);
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0).
 */
export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function getContrastLabel(ratio: number): { label: string; tone: 'good' | 'warn' | 'low' } {
  if (ratio >= 7) return { label: 'AAA Excelente', tone: 'good' };
  if (ratio >= 4.5) return { label: 'AA Ideal', tone: 'good' };
  if (ratio >= 3) return { label: 'AA Títulos Grandes', tone: 'warn' };
  return { label: 'Baixo Contraste', tone: 'low' };
}

/**
 * Alpha-composites a background/scrim hex color at `opacity` (0..1) over an underlying
 * photo/canvas surface color to compute the real effective background color behind text.
 */
export function blendHexWithOpacity(
  overlayHex: string,
  opacity: number,
  underlayHex: string = '#E2E8F0'
): string {
  const alpha = clamp(opacity, 0, 1);
  const fg = hexToRgb(overlayHex);
  const bg = hexToRgb(underlayHex);
  const r = fg.r * alpha + bg.r * (1 - alpha);
  const g = fg.g * alpha + bg.g * (1 - alpha);
  const b = fg.b * alpha + bg.b * (1 - alpha);
  return rgbToHex(r, g, b);
}

export interface HeadingWcagEvaluation {
  compositeBgHex: string;
  underlayHex: string;
  opacity: number;
  ratio: number;
  passAALarge: boolean;
  passAANormal: boolean;
  passAAA: boolean;
  verdict: string;
  tone: 'good' | 'warn' | 'low';
}

/**
 * Evaluates WCAG 2.1 compliance between a heading font color and a background/scrim
 * at a given opacity (0..1). When no underlayHex is passed, selects the opposing worst-case
 * photographic backdrop brightness so opacity drops honestly reflect legibility risk.
 */
export function evaluateHeadingContrastAtOpacity(params: {
  headingHex: string;
  backgroundHex: string;
  opacity: number;
  underlayHex?: string;
}): HeadingWcagEvaluation {
  const alpha = clamp(params.opacity, 0, 1);
  const headingLum = relativeLuminance(params.headingHex);
  const underlayHex = params.underlayHex || (headingLum > 0.45 ? '#E2E8F0' : '#1E293B');
  const compositeBgHex = blendHexWithOpacity(params.backgroundHex, alpha, underlayHex);
  const ratio = getContrastRatio(params.headingHex, compositeBgHex);
  const { label, tone } = getContrastLabel(ratio);

  return {
    compositeBgHex,
    underlayHex,
    opacity: alpha,
    ratio,
    passAALarge: ratio >= 3,
    passAANormal: ratio >= 4.5,
    passAAA: ratio >= 7,
    verdict: label,
    tone,
  };
}

/**
 * Maps a raw Google Fonts metadata category into our normalized 6 studio font categories.
 */
export function mapGoogleFontCategory(rawCategory: string, familyName = ''): FontCategory {
  const cat = (rawCategory || '').toLowerCase();
  const fam = (familyName || '').toLowerCase();
  if (/condensed|narrow|compressed|oswald|bebas|anton|teko|fjalla|staatliches|big shoulders/.test(fam)) {
    return 'Condensada';
  }
  if (cat.includes('serif') && !cat.includes('sans')) return 'Serif';
  if (cat.includes('handwriting') || cat.includes('script')) return 'Manuscrita';
  if (cat.includes('monospace')) return 'Monospace';
  if (cat.includes('display')) return 'Display';
  return 'Sans-Serif';
}

/**
 * Parses Google's live official metadata JSON (`https://fonts.google.com/metadata/fonts`)
 * into a complete GoogleFontSpec[] array covering the entire Google Fonts library (1,900+ families),
 * preserving curated preview tags for flagship studio fonts.
 */
export function parseGoogleFontsMetadata(rawJson: unknown): GoogleFontSpec[] {
  let resolved: unknown = rawJson;
  if (typeof rawJson === 'string') {
    const cleaned = rawJson.replace(/^\)\]\}'\s*/, '');
    try {
      resolved = JSON.parse(cleaned);
    } catch {
      return GOOGLE_FONTS_CATALOG;
    }
  }
  const root = resolved as { familyMetadataList?: Array<Record<string, any>> } | null;
  const list = Array.isArray(root?.familyMetadataList) ? root!.familyMetadataList : [];
  if (list.length === 0) return GOOGLE_FONTS_CATALOG;

  const curatedMap = new Map(
    GOOGLE_FONTS_CATALOG.map((spec) => [spec.family.toLowerCase(), spec])
  );

  const parsed: GoogleFontSpec[] = [];
  const seen = new Set<string>();

  for (const item of list) {
    const family = typeof item?.family === 'string' ? item.family.trim() : '';
    if (!family) continue;
    const key = family.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const curated = curatedMap.get(key);
    if (curated) {
      parsed.push(curated);
      continue;
    }

    const rawFonts = item?.fonts && typeof item.fonts === 'object' ? Object.keys(item.fonts) : [];
    const numericWeights = Array.from(
      new Set(
        rawFonts
          .map((w) => Number.parseInt(w, 10))
          .filter((n) => Number.isFinite(n) && n >= 100 && n <= 900 && n % 100 === 0)
      )
    ).sort((a, b) => a - b);

    const weights = numericWeights.length > 0 ? numericWeights : [400];
    const category = mapGoogleFontCategory(String(item?.category || ''), family);
    const previewTag =
      category === 'Serif'
        ? 'Google Fonts · Editorial Serif'
        : category === 'Display'
        ? 'Google Fonts · Display'
        : category === 'Condensada'
        ? 'Google Fonts · Condensada'
        : category === 'Manuscrita'
        ? 'Google Fonts · Caligráfica'
        : category === 'Monospace'
        ? 'Google Fonts · Monospace'
        : 'Google Fonts · Sans-Serif';

    parsed.push({
      family,
      category,
      weights,
      previewTag,
    });
  }

  // Ensure curated flagship fonts appear first, followed by the full alphabetical Google Fonts library
  const curatedFamilies = new Set(GOOGLE_FONTS_CATALOG.map((f) => f.family.toLowerCase()));
  const curatedFirst = GOOGLE_FONTS_CATALOG.filter((f) => seen.has(f.family.toLowerCase()));
  const rest = parsed
    .filter((f) => !curatedFamilies.has(f.family.toLowerCase()))
    .sort((a, b) => a.family.localeCompare(b.family));

  return [...curatedFirst, ...rest];
}

/**
 * Builds a Google Fonts CSS2 stylesheet URL for the given list of font families.
 * Supports ANY family in the full Google Fonts library and accurately omits weight ranges
 * for single-weight display/script fonts so CSS2 never returns 400.
 */
export function buildGoogleFontsUrl(
  families: string[],
  catalogOverride?: GoogleFontSpec[]
): string {
  const unique = Array.from(
    new Set(
      families
        .map((f) => f.trim())
        .filter((f) => f.length > 0)
    )
  );
  if (unique.length === 0) return '';

  const activeCatalog = catalogOverride && catalogOverride.length > 0 ? catalogOverride : GOOGLE_FONTS_CATALOG;

  const queryParts = unique.map((family) => {
    const spec =
      activeCatalog.find((item) => item.family.toLowerCase() === family.toLowerCase()) ||
      GOOGLE_FONTS_CATALOG.find((item) => item.family.toLowerCase() === family.toLowerCase());
    const encodedFamily = encodeURIComponent(spec ? spec.family : family).replace(/%20/g, '+');
    if (!spec) {
      // Safe CSS2 request without hardcoded multi-weight list so single-weight external Google Fonts also load reliably
      return `family=${encodedFamily}`;
    }
    const weights = spec.weights;
    if (weights.length === 1 && weights[0] === 400) {
      return `family=${encodedFamily}`;
    }
    return `family=${encodedFamily}:wght@${weights.join(';')}`;
  });

  return `https://fonts.googleapis.com/css2?${queryParts.join('&')}&display=swap`;
}

export function filterGoogleFonts(
  query: string,
  category: FontCategory | 'Todas',
  catalogOverride?: GoogleFontSpec[]
): GoogleFontSpec[] {
  const source = catalogOverride && catalogOverride.length > 0 ? catalogOverride : GOOGLE_FONTS_CATALOG;
  const q = query.trim().toLowerCase();
  return source.filter((font) => {
    const matchesCat = category === 'Todas' || font.category === category;
    const matchesQuery =
      q === '' ||
      font.family.toLowerCase().includes(q) ||
      font.category.toLowerCase().includes(q) ||
      font.previewTag.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });
}

export const FONT_CATEGORY_ORDER: FontCategory[] = [
  'Sans-Serif',
  'Serif',
  'Display',
  'Condensada',
  'Manuscrita',
  'Monospace',
];

/**
 * Returns the curated Google Fonts catalog grouped by category for structured <optgroup> dropdowns.
 */
export function getGroupedGoogleFonts(
  catalogOverride?: GoogleFontSpec[]
): Array<{ category: FontCategory; fonts: GoogleFontSpec[] }> {
  const source = catalogOverride && catalogOverride.length > 0 ? catalogOverride : GOOGLE_FONTS_CATALOG;
  return FONT_CATEGORY_ORDER.map((category) => ({
    category,
    fonts: source.filter((f) => f.category === category),
  })).filter((group) => group.fonts.length > 0);
}

/**
 * Sanitizes and normalizes a manually entered Google Font family name (e.g. "  space   grotesk " -> "Space Grotesk").
 */
export function normalizeCustomFontName(raw: string, catalogOverride?: GoogleFontSpec[]): string {
  const cleaned = (raw || '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';

  const activeCatalog = catalogOverride && catalogOverride.length > 0 ? catalogOverride : GOOGLE_FONTS_CATALOG;
  const exactMatch =
    activeCatalog.find((f) => f.family.toLowerCase() === cleaned.toLowerCase()) ||
    GOOGLE_FONTS_CATALOG.find((f) => f.family.toLowerCase() === cleaned.toLowerCase());
  if (exactMatch) return exactMatch.family;

  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Deterministic style-aware harmonious font pairing suggestions used as immediate baseline or fallback.
 */
export function buildFallbackTypographySuggestions(
  visualStyle: VisualStyleId,
  theme: string,
  tone: string
): FontPairingSuggestion[] {
  const trimmed = (theme || 'seu conteúdo').trim();
  const safeTheme =
    trimmed.length <= 54
      ? trimmed
      : `${trimmed.slice(0, 54).replace(/\s+\S*$/, '')}…`;

  const byStyle: Record<VisualStyleId, FontPairingSuggestion[]> = {
    editorial_dark: [
      {
        id: 'ed-1',
        name: 'Editorial Maestro Contemporâneo',
        headingFont: 'Bricolage Grotesque',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Sofisticação & Clareza de Estúdio',
        rationale: `Combina o caráter expressivo de Bricolage Grotesque nos títulos com a precisão geométrica de Plus Jakarta Sans para destacar "${safeTheme}".`,
        suggestedColors: { heading: '#F8FAFC', body: '#CBD5E1', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: 5, lightness: 0, warmth: 4 },
      },
      {
        id: 'ed-2',
        name: 'Revista de Luxo & Autoridade',
        headingFont: 'Playfair Display',
        bodyFont: 'Manrope',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Prestígio Clássico & Moderno',
        rationale: `O contraste entre a serifa elegante de Playfair Display e a leitura ultralimpa de Manrope eleva a percepção de valor do estilo Editorial.`,
        suggestedColors: { heading: '#FFFBEB', body: '#E2E8F0', accent: '#FBBF24' },
        suggestedTonality: { hueShift: 4, saturation: 8, lightness: 2, warmth: 10 },
      },
      {
        id: 'ed-3',
        name: 'Tecnologia & Liderança Executiva',
        headingFont: 'Sora',
        bodyFont: 'DM Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Inovação & Precisão Digital',
        rationale: `Sora traz personalidade futurista sem perder legibilidade, formando um par equilibrado com DM Sans para um tom ${tone.toLowerCase()}.`,
        suggestedColors: { heading: '#F1F5F9', body: '#BAE6FD', accent: '#38BDF8' },
        suggestedTonality: { hueShift: -6, saturation: 10, lightness: 0, warmth: -8 },
      },
    ],
    minimal_clean: [
      {
        id: 'min-1',
        name: 'Suíço Ultra-Limpo',
        headingFont: 'DM Sans',
        bodyFont: 'Public Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Rigor Tipográfico & Foco',
        rationale: `Proporções geométricas disciplinadas que valorizam o espaço negativo e aceleram o escaneamento em telas móveis.`,
        suggestedColors: { heading: '#F8FAFC', body: '#CBD5E1', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: -5, lightness: 3, warmth: 0 },
      },
      {
        id: 'min-2',
        name: 'Design Escandinavo Editorial',
        headingFont: 'Outfit',
        bodyFont: 'Work Sans',
        headingWeight: 600,
        bodyWeight: 400,
        vibe: 'Leveza & Arquitetura Visual',
        rationale: `Outfit cria manchetes equilibradas e modernas enquanto Work Sans mantém o corpo do slide confortável até em textos mais longos.`,
        suggestedColors: { heading: '#FFFFFF', body: '#D1D5DB', accent: '#34D399' },
        suggestedTonality: { hueShift: 0, saturation: 0, lightness: 4, warmth: -4 },
      },
      {
        id: 'min-3',
        name: 'Minimalismo Humanista',
        headingFont: 'Fraunces',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 600,
        bodyWeight: 400,
        vibe: 'Calor Editorial & Autenticidade',
        rationale: `As curvas suaves de Fraunces adicionam calor humano ao layout minimalista, ancoradas pela neutralidade de Plus Jakarta Sans.`,
        suggestedColors: { heading: '#FEF3C7', body: '#E5E7EB', accent: '#FB923C' },
        suggestedTonality: { hueShift: 5, saturation: 4, lightness: 0, warmth: 12 },
      },
    ],
    bold_statement: [
      {
        id: 'bold-1',
        name: 'Impacto Vertical de Alta Retenção',
        headingFont: 'Oswald',
        bodyFont: 'Montserrat',
        headingWeight: 700,
        bodyWeight: 500,
        vibe: 'Parada Imediata de Scroll',
        rationale: `A condensação vigorosa de Oswald permite títulos enormes sem quebrar linhas excessivamente, complementada pelo peso firme de Montserrat.`,
        suggestedColors: { heading: '#FFFFFF', body: '#E2E8F0', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: 14, lightness: 2, warmth: 6 },
      },
      {
        id: 'bold-2',
        name: 'Poster Urbano & Criativo',
        headingFont: 'Syne',
        bodyFont: 'Manrope',
        headingWeight: 800,
        bodyWeight: 500,
        vibe: 'Personalidade Ousada & Moderna',
        rationale: `Syne chama atenção instantânea no slide 1 com traços autorais, enquanto Manrope garante leitura fluida no desenvolvimento.`,
        suggestedColors: { heading: '#FFFBEB', body: '#E2E8F0', accent: '#FB923C' },
        suggestedTonality: { hueShift: 6, saturation: 12, lightness: 0, warmth: 8 },
      },
      {
        id: 'bold-3',
        name: 'Manchete Esportiva & Stories',
        headingFont: 'Barlow Condensed',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 800,
        bodyWeight: 500,
        vibe: 'Velocidade & Energia Direta',
        rationale: `Ideal para Stories, TikTok e carrosséis de impacto rápido, unindo manchetes densas com parágrafos cristalinos.`,
        suggestedColors: { heading: '#F8FAFC', body: '#CBD5E1', accent: '#38BDF8' },
        suggestedTonality: { hueShift: -4, saturation: 10, lightness: 0, warmth: -6 },
      },
    ],
    glass_modern: [
      {
        id: 'glass-1',
        name: 'Cristal Urbano & Fotografia',
        headingFont: 'Urbanist',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Elegância sobre Fotos Locais',
        rationale: `Urbanist possui aberturas amplas que permanecem nítidas sobre painéis translúcidos e fotografias ricas em textura.`,
        suggestedColors: { heading: '#FFFFFF', body: '#E2E8F0', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: 5, lightness: 4, warmth: 0 },
      },
      {
        id: 'glass-2',
        name: 'Estúdio Moderno Apple-Like',
        headingFont: 'Outfit',
        bodyFont: 'Manrope',
        headingWeight: 700,
        bodyWeight: 500,
        vibe: 'Interface Premium & Luminosa',
        rationale: `Dupla neo-geométrica de alto polimento que harmoniza com molduras de vidro fosco e gradientes sutis.`,
        suggestedColors: { heading: '#F8FAFC', body: '#DBEAFE', accent: '#60A5FA' },
        suggestedTonality: { hueShift: -5, saturation: 8, lightness: 2, warmth: -10 },
      },
      {
        id: 'glass-3',
        name: 'Retrato Editorial Premium',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'DM Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Sofisticação Fotográfica',
        rationale: `Serifa de revista de arte combinada com texto sem serifa limpo, perfeita para valorizar retratos e bastidores reais.`,
        suggestedColors: { heading: '#FFF7ED', body: '#F1F5F9', accent: '#FBBF24' },
        suggestedTonality: { hueShift: 3, saturation: 4, lightness: 2, warmth: 10 },
      },
    ],
    magazine_serif: [
      {
        id: 'mag-1',
        name: 'Capa Editorial Clássica',
        headingFont: 'Playfair Display',
        bodyFont: 'Lora',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Publicação Executiva de Prestígio',
        rationale: `Duas serifas complementares onde Playfair Display domina os títulos e Lora oferece conforto de leitura digno de livro impresso.`,
        suggestedColors: { heading: '#FFFBEB', body: '#E2E8F0', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 2, saturation: 6, lightness: 2, warmth: 12 },
      },
      {
        id: 'mag-2',
        name: 'Alta Moda & Consultoria',
        headingFont: 'Bodoni Moda',
        bodyFont: 'Public Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Contraste Dramático & Autoridade',
        rationale: `Hastes finas e grossas de Bodoni Moda criam presença imediata, equilibradas pela sobriedade funcional de Public Sans.`,
        suggestedColors: { heading: '#FFFFFF', body: '#CBD5E1', accent: '#FBBF24' },
        suggestedTonality: { hueShift: 0, saturation: 2, lightness: 0, warmth: 6 },
      },
      {
        id: 'mag-3',
        name: 'Ensaio & Storytelling',
        headingFont: 'Fraunces',
        bodyFont: 'Source Serif 4',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Narrativa Profunda & Memorável',
        rationale: `Ideal para estudos de caso, manifestos de marca e carrosséis de storytelling que retêm o leitor até o último slide.`,
        suggestedColors: { heading: '#FEF3C7', body: '#E2E8F0', accent: '#FB923C' },
        suggestedTonality: { hueShift: 4, saturation: 8, lightness: 0, warmth: 14 },
      },
    ],
    studio_blueprint: [
      {
        id: 'bp-1',
        name: 'Framework Técnico & Métodos',
        headingFont: 'Sora',
        bodyFont: 'JetBrains Mono',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Engenharia, IA & Passo a Passo',
        rationale: `Une manchetes limpas em Sora com a precisão tabular de JetBrains Mono, excelente para checklists, prompts e tutoriais.`,
        suggestedColors: { heading: '#F8FAFC', body: '#CBD5E1', accent: '#38BDF8' },
        suggestedTonality: { hueShift: -6, saturation: 8, lightness: 2, warmth: -10 },
      },
      {
        id: 'bp-2',
        name: 'Arquitetura & Sistemas',
        headingFont: 'Unbounded',
        bodyFont: 'Manrope',
        headingWeight: 600,
        bodyWeight: 400,
        vibe: 'Inovação Estruturada',
        rationale: `Títulos largos e marcantes em Unbounded ancorados pela grade de leitura ágil de Manrope.`,
        suggestedColors: { heading: '#FFFFFF', body: '#CBD5E1', accent: '#10B981' },
        suggestedTonality: { hueShift: 0, saturation: 10, lightness: 0, warmth: -4 },
      },
      {
        id: 'bp-3',
        name: 'Manual Prático de Alta Conversão',
        headingFont: 'Bricolage Grotesque',
        bodyFont: 'IBM Plex Mono',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Didático & Técnico',
        headingSizeScale: 1.15,
        bodySizeScale: 1.02,
        lineHeightScale: 1.2,
        letterSpacingPx: -0.4,
        hierarchyLabel: 'Técnica & Frameworks',
        kerningNote: 'Escala 115%/102% · Kerning óptico -0.4px para blocos didáticos',
        rationale: `Aproxima o rigor técnico de IBM Plex Mono com a expressividade amigável de Bricolage Grotesque.`,
        suggestedColors: { heading: '#F8FAFC', body: '#E2E8F0', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: 4, lightness: 2, warmth: 4 },
      },
    ],
    luxury_minimal_quiet: [
      {
        id: 'lux-1',
        name: 'Atelier Quiet Luxury (Alta Moda)',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 600,
        bodyWeight: 400,
        vibe: 'Luxo Silencioso & Galeria',
        headingSizeScale: 1.24,
        bodySizeScale: 0.98,
        lineHeightScale: 1.2,
        letterSpacingPx: 0.4,
        hierarchyLabel: 'Luxo Silencioso',
        kerningNote: 'Escala assimétrica 124%/98% · Kerning +0.4px para serifa de alta costura',
        rationale: `Contraste refinado entre a serifa esculpida Cormorant Garamond e a geometria silenciosa de Plus Jakarta Sans para "${safeTheme}".`,
        suggestedColors: { heading: '#FFFDF7', body: '#E7DFD3', accent: '#E5C489' },
        suggestedTonality: { hueShift: 2, saturation: 4, lightness: 2, warmth: 8 },
      },
      {
        id: 'lux-2',
        name: 'Editorial Milão & Boutique',
        headingFont: 'Italiana',
        bodyFont: 'Manrope',
        headingWeight: 400,
        bodyWeight: 400,
        vibe: 'Sofisticação Arquitetônica',
        headingSizeScale: 1.26,
        bodySizeScale: 1.0,
        lineHeightScale: 1.18,
        letterSpacingPx: 0.8,
        hierarchyLabel: 'Luxo Silencioso',
        kerningNote: 'Escala 126%/100% · Kerning +0.8px valorizando hastes finas',
        rationale: `Italiana entrega presença editorial europeia com hastes contrastantes, equilibrada pela leitura cristalina de Manrope.`,
        suggestedColors: { heading: '#FFFFFF', body: '#CBD5E1', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: 0, lightness: 2, warmth: 6 },
      },
      {
        id: 'lux-3',
        name: 'Patrimônio Clássico Contemporâneo',
        headingFont: 'Cinzel',
        bodyFont: 'DM Sans',
        headingWeight: 600,
        bodyWeight: 400,
        vibe: 'Autoridade Monumental',
        headingSizeScale: 1.18,
        bodySizeScale: 1.0,
        lineHeightScale: 1.22,
        letterSpacingPx: 1.2,
        hierarchyLabel: 'Editorial Assimétrica',
        kerningNote: 'Escala 118%/100% · Tracking +1.2px para caixa romana monumental',
        rationale: `Cinzel traz prestígio institucional com tracking aberto, ancorado na precisão suíça de DM Sans.`,
        suggestedColors: { heading: '#F8FAFC', body: '#CBD5E1', accent: '#CBD5E1' },
        suggestedTonality: { hueShift: 0, saturation: -4, lightness: 2, warmth: -4 },
      },
    ],
    high_contrast_monolith: [
      {
        id: 'hc-1',
        name: 'Monólito Editorial Vogue-Style',
        headingFont: 'Bodoni Moda',
        bodyFont: 'Public Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Alto Contraste Dramático',
        headingSizeScale: 1.3,
        bodySizeScale: 1.0,
        lineHeightScale: 1.12,
        letterSpacingPx: -0.9,
        hierarchyLabel: 'Monólito Alto Contraste',
        kerningNote: 'Escala assimétrica 130%/100% · Kerning -0.9px de impacto imediato',
        rationale: `Hastes de altíssimo contraste de Bodoni Moda em escala monumental dominam a capa, sustentadas pela sobriedade de Public Sans.`,
        suggestedColors: { heading: '#FFFFFF', body: '#E2E8F0', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 0, saturation: 6, lightness: 0, warmth: 4 },
      },
      {
        id: 'hc-2',
        name: 'Capa de Revista Impacto AAA',
        headingFont: 'DM Serif Display',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 400,
        bodyWeight: 500,
        vibe: 'Editorial Executivo Forte',
        headingSizeScale: 1.28,
        bodySizeScale: 1.04,
        lineHeightScale: 1.14,
        letterSpacingPx: -0.6,
        hierarchyLabel: 'Editorial Assimétrica',
        kerningNote: 'Escala 128%/104% · Kerning óptico -0.6px para manchetes curtas',
        rationale: `DM Serif Display imprime autoridade editorial em 1 segundo, com corpo Plus Jakarta Sans de leitura ultra-nítida no celular.`,
        suggestedColors: { heading: '#FFFBEB', body: '#E2E8F0', accent: '#FBBF24' },
        suggestedTonality: { hueShift: 2, saturation: 8, lightness: 0, warmth: 6 },
      },
      {
        id: 'hc-3',
        name: 'Brutalismo Suíço de Retenção',
        headingFont: 'Big Shoulders Display',
        bodyFont: 'Manrope',
        headingWeight: 800,
        bodyWeight: 500,
        vibe: 'Poster Arquitetônico',
        headingSizeScale: 1.34,
        bodySizeScale: 1.04,
        lineHeightScale: 1.08,
        letterSpacingPx: -1.0,
        hierarchyLabel: 'Monólito Alto Contraste',
        kerningNote: 'Escala 134%/104% · Kerning fechado -1.0px de parada de scroll',
        rationale: `Condensada arquitetônica de presença máxima combinada com Manrope para um tom ${tone.toLowerCase()}.`,
        suggestedColors: { heading: '#FFFFFF', body: '#CBD5E1', accent: '#38BDF8' },
        suggestedTonality: { hueShift: -2, saturation: 10, lightness: 0, warmth: -4 },
      },
    ],
    chromatic_luxury_atelier: [
      {
        id: 'chr-1',
        name: 'Vanguarda Cromática & Metálica',
        headingFont: 'Syne',
        bodyFont: 'Plus Jakarta Sans',
        headingWeight: 800,
        bodyWeight: 400,
        vibe: 'Luxo Contemporâneo Vibrante',
        headingSizeScale: 1.24,
        bodySizeScale: 1.02,
        lineHeightScale: 1.14,
        letterSpacingPx: -1.0,
        hierarchyLabel: 'Editorial Assimétrica',
        kerningNote: 'Escala 124%/102% · Kerning fechado -1.0px para display geométrico',
        rationale: `Syne traz traço autoral de estúdio criativo em harmonia com acabamentos metálicos e leitura impecável em Plus Jakarta Sans.`,
        suggestedColors: { heading: '#FFFDF7', body: '#E2E8F0', accent: '#F59E0B' },
        suggestedTonality: { hueShift: 4, saturation: 12, lightness: 2, warmth: 8 },
      },
      {
        id: 'chr-2',
        name: 'Atelier Expressivo & Calor Tátil',
        headingFont: 'Fraunces',
        bodyFont: 'Outfit',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Editorial Sensorial Premium',
        headingSizeScale: 1.22,
        bodySizeScale: 1.02,
        lineHeightScale: 1.16,
        letterSpacingPx: -0.5,
        hierarchyLabel: 'Editorial Assimétrica',
        kerningNote: 'Escala 122%/102% · Kerning -0.5px equilibrando curvas orgânicas',
        rationale: `Curvas ricas de Fraunces criam assinatura estética memorável sobre texturas táteis, ancoradas pela modernidade de Outfit.`,
        suggestedColors: { heading: '#FEF3C7', body: '#E2E8F0', accent: '#FB923C' },
        suggestedTonality: { hueShift: 5, saturation: 10, lightness: 0, warmth: 10 },
      },
      {
        id: 'chr-3',
        name: 'Inovação & Estúdio Cromático',
        headingFont: 'Unbounded',
        bodyFont: 'DM Sans',
        headingWeight: 700,
        bodyWeight: 400,
        vibe: 'Impacto Digital de Alto Valor',
        headingSizeScale: 1.18,
        bodySizeScale: 1.04,
        lineHeightScale: 1.18,
        letterSpacingPx: -0.8,
        hierarchyLabel: 'Monólito Alto Contraste',
        kerningNote: 'Escala 118%/104% · Kerning -0.8px contendo a largura de Unbounded',
        rationale: `Unbounded maximiza reconhecimento instantâneo no feed mantendo fluidez de leitura com DM Sans.`,
        suggestedColors: { heading: '#F8FAFC', body: '#DBEAFE', accent: '#38BDF8' },
        suggestedTonality: { hueShift: -4, saturation: 12, lightness: 2, warmth: -6 },
      },
    ],
  };

  return byStyle[visualStyle] || byStyle.editorial_dark;
}

const BODY_STOPWORDS = new Set([
  'a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'para', 'por', 'com', 'sem', 'sob', 'sobre', 'que', 'se', 'um', 'uma', 'uns', 'umas',
  'seu', 'sua', 'seus', 'suas', 'como', 'mais', 'menos', 'muito', 'muita', 'tudo',
  'cada', 'este', 'esta', 'esse', 'essa', 'isso', 'aqui', 'hoje', 'agora', 'ao', 'aos',
  'ou', 'mas', 'entre', 'até', 'pelo', 'pela', 'pelos', 'pelas', 'dos', 'das', 'você',
]);

/**
 * Deterministically picks high-signal words (metrics, numbers, quoted phrases, or key nouns)
 * inside supporting body copy for the "Cores Duplas" editorial style, capped to ~30% of words
 * so typographic hierarchy stays refined and scannable.
 */
export function tokenizeBodyWithEmphasis(text: string): BodyWordToken[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const maxHighlighted = Math.max(1, Math.min(4, Math.floor(words.length * 0.28)));
  const scores = words.map((raw, index) => {
    const cleaned = raw.replace(/^["'“”‘’(\[]+|["'“”‘’.,;:!?)\]]+$/g, '');
    const lower = cleaned.toLowerCase();
    let score = 0;

    if (/\d/.test(cleaned)) score += 10;
    if (/["“”'‘’]/.test(raw)) score += 9;
    if (cleaned.length >= 9 && !BODY_STOPWORDS.has(lower)) score += 5;
    else if (cleaned.length >= 6 && !BODY_STOPWORDS.has(lower)) score += 3;

    // Favor middle-to-late impact words rather than only the first word
    if (index > 1 && index < words.length - 1 && score > 0) score += 1;

    return { index, score };
  });

  const chosen = new Set<number>();
  const ranked = [...scores].filter((s) => s.score >= 3).sort((a, b) => b.score - a.score);
  for (const item of ranked) {
    if (chosen.size >= maxHighlighted) break;
    chosen.add(item.index);
  }

  // Fallback: if no strong keyword scored >= 3, highlight the longest content word
  if (chosen.size === 0 && words.length >= 3) {
    let bestIdx = 0;
    let bestLen = 0;
    words.forEach((w, idx) => {
      const clean = w.replace(/[^a-zA-ZÀ-ÿ0-9]/g, '');
      if (clean.length > bestLen && !BODY_STOPWORDS.has(clean.toLowerCase())) {
        bestLen = clean.length;
        bestIdx = idx;
      }
    });
    chosen.add(bestIdx);
  }

  return words.map((word, idx) => ({
    word,
    emphasized: chosen.has(idx),
  }));
}

/**
 * Picks a guaranteed high-contrast (>= 7:1 WCAG AAA) differentiated body color for the given background.
 */
export function getHighContrastBodyColor(bgHex: string, preferredTone: 'warm' | 'cool' | 'pure' = 'warm'): string {
  const darkContrast = getContrastRatio('#0F172A', bgHex);
  const lightContrast = getContrastRatio('#FFFFFF', bgHex);
  const isLightBg = darkContrast > lightContrast;

  if (isLightBg) {
    if (preferredTone === 'cool') return '#1E3A8A';
    if (preferredTone === 'warm') return '#7C2D12';
    return '#0F172A';
  }

  if (preferredTone === 'cool') return '#7DD3FC';
  if (preferredTone === 'warm') return '#FDE68A';
  return '#FFFFFF';
}

/**
 * Generates 3 WCAG-aware, high-visibility body typography suggestions (font, weight, distinct color, size, emphasis style)
 * tailored to the active visual style, heading font, and background color.
 */
export function buildFallbackBodyTypographySuggestions(
  visualStyle: VisualStyleId,
  headingFont: string,
  bgHex: string,
  tone: string
): BodyTypographySuggestion[] {
  const lightBgContrast = getContrastRatio('#0F172A', bgHex);
  const darkBgContrast = getContrastRatio('#F8FAFC', bgHex);
  const isLightBg = lightBgContrast > darkBgContrast;

  const warmHighlight = isLightBg ? '#7C2D12' : '#FDE68A';
  const coolHighlight = isLightBg ? '#1E3A8A' : '#7DD3FC';
  const crispColor = isLightBg ? '#0F172A' : '#FFFFFF';
  const mintHighlight = isLightBg ? '#065F46' : '#6EE7B7';

  const safeHeading = headingFont || 'Bricolage Grotesque';
  const safeTone = (tone || 'didático').toLowerCase();

  if (visualStyle === 'magazine_serif') {
    return [
      {
        id: 'body-mag-1',
        name: 'Destaque Ouro Editorial',
        bodyFont: 'Plus Jakarta Sans',
        bodyWeight: 500,
        bodyColor: warmHighlight,
        bodySizeScale: 1.15,
        sizeLabel: 'G (115%)',
        bodyEmphasisStyle: 'accent_bar',
        rationale: `Cor quente diferenciada em tamanho G com barra lateral que eleva a leitura sem competir com ${safeHeading}.`,
      },
      {
        id: 'body-mag-2',
        name: 'Cartão de Alto Contraste',
        bodyFont: 'Manrope',
        bodyWeight: 600,
        bodyColor: crispColor,
        bodySizeScale: 1.2,
        sizeLabel: 'G+ (120%)',
        bodyEmphasisStyle: 'luminous_card',
        rationale: `Cartão translúcido com contraste AAA e peso 600 que garante leitura instantânea no celular.`,
      },
      {
        id: 'body-mag-3',
        name: 'Prosa em Duas Cores',
        bodyFont: 'Lora',
        bodyWeight: 500,
        bodyColor: coolHighlight,
        bodySizeScale: 1.1,
        sizeLabel: 'M+ (110%)',
        bodyEmphasisStyle: 'dual_color',
        rationale: `Serifa refinada em tom diferenciado destacando palavras-chave em tom ${safeTone}.`,
      },
    ];
  }

  if (visualStyle === 'studio_blueprint') {
    return [
      {
        id: 'body-bp-1',
        name: 'Ciano Técnico de Alta Nitidez',
        bodyFont: 'Plus Jakarta Sans',
        bodyWeight: 500,
        bodyColor: coolHighlight,
        bodySizeScale: 1.15,
        sizeLabel: 'G (115%)',
        bodyEmphasisStyle: 'accent_bar',
        rationale: `Escala G em azul cristal com barra lateral técnica ao lado de ${safeHeading} para leitura rápida.`,
      },
      {
        id: 'body-bp-2',
        name: 'Bloco Destacado AAA',
        bodyFont: 'Manrope',
        bodyWeight: 600,
        bodyColor: crispColor,
        bodySizeScale: 1.25,
        sizeLabel: 'GG (125%)',
        bodyEmphasisStyle: 'luminous_card',
        rationale: `Enquadramento em cartão de destaque com peso 600 ideal para passos práticos em telas pequenas.`,
      },
      {
        id: 'body-bp-3',
        name: 'Palavras-Chave em Destaque',
        bodyFont: 'DM Sans',
        bodyWeight: 500,
        bodyColor: warmHighlight,
        bodySizeScale: 1.15,
        sizeLabel: 'G (115%)',
        bodyEmphasisStyle: 'dual_color',
        rationale: `Realça métricas e termos essenciais automaticamente mantendo a precisão do framework.`,
      },
    ];
  }

  if (visualStyle === 'bold_statement') {
    return [
      {
        id: 'body-bold-1',
        name: 'Impacto Mobile Ampliado',
        bodyFont: 'Montserrat',
        bodyWeight: 600,
        bodyColor: crispColor,
        bodySizeScale: 1.25,
        sizeLabel: 'GG (125%)',
        bodyEmphasisStyle: 'luminous_card',
        rationale: `Peso 600 em cartão de destaque sustenta a força visual de ${safeHeading} e acelera a retenção no feed.`,
      },
      {
        id: 'body-bold-2',
        name: 'Ouro Luminoso em 2 Cores',
        bodyFont: 'Outfit',
        bodyWeight: 500,
        bodyColor: warmHighlight,
        bodySizeScale: 1.3,
        sizeLabel: 'GG (130%)',
        bodyEmphasisStyle: 'dual_color',
        rationale: `Tamanho GG com cor diferenciada e destaque de palavras-chave para máxima taxa de salvamento.`,
      },
      {
        id: 'body-bold-3',
        name: 'Menta de Alta Leitura',
        bodyFont: 'Manrope',
        bodyWeight: 500,
        bodyColor: mintHighlight,
        bodySizeScale: 1.15,
        sizeLabel: 'G (115%)',
        bodyEmphasisStyle: 'accent_bar',
        rationale: `Cor vibrante distinta do título mantendo hierarquia limpa e leitura imediata em tom ${safeTone}.`,
      },
    ];
  }

  return [
    {
      id: 'body-def-1',
      name: 'Ouro Suave + Barra Editorial',
      bodyFont: 'Plus Jakarta Sans',
      bodyWeight: 500,
      bodyColor: warmHighlight,
      bodySizeScale: 1.15,
      sizeLabel: 'G (115%)',
      bodyEmphasisStyle: 'accent_bar',
      rationale: `Cor diferenciada de alto contraste com barra lateral que destaca o texto de apoio abaixo de ${safeHeading}.`,
    },
    {
      id: 'body-def-2',
      name: 'Cartão Translúcido Máximo',
      bodyFont: 'Manrope',
      bodyWeight: 600,
      bodyColor: crispColor,
      bodySizeScale: 1.2,
      sizeLabel: 'G+ (120%)',
      bodyEmphasisStyle: 'luminous_card',
      rationale: `Aumenta a visibilidade e isola o texto de apoio em um cartão nítido para leitura em 3 segundos no celular.`,
    },
    {
      id: 'body-def-3',
      name: 'Ciano Cristal em 2 Cores',
      bodyFont: 'Outfit',
      bodyWeight: 500,
      bodyColor: coolHighlight,
      bodySizeScale: 1.15,
      sizeLabel: 'G (115%)',
      bodyEmphasisStyle: 'dual_color',
      rationale: `Traz cor própria ao texto de apoio e destaca termos-chave automaticamente mantendo harmonia em tom ${safeTone}.`,
    },
  ];
}
