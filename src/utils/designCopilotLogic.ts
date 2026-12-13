import {
  GOOGLE_FONTS_CATALOG,
  clamp,
  getContrastRatio,
  normalizeCustomFontName,
  type TypographySettings,
} from './typographyLogic';
import type { ColorPaletteSpec, ImageFormatId, SlideItem } from './carouselLogic';

export type LuxuryAestheticCategoryId =
  | 'minimalismo_sofisticado'
  | 'editorial_alto_contraste'
  | 'cromatico_impacto'
  | 'luxo_nocturno_metalico'
  | 'organico_tatil_editorial';

export type PremiumTextureFinishId =
  | 'papel_algodao_fino'
  | 'linho_editorial'
  | 'brilho_metalico_acetinado'
  | 'vidro_fosco_atelier'
  | 'veludo_fosco_profundo'
  | 'puro_sem_textura';

export type DesignSpecialtyFocus =
  | 'completo'
  | 'redes_sociais'
  | 'design_grafico'
  | 'design_web'
  | 'publicacoes';

export type DesignLayoutArchetype =
  | 'editorial_split'
  | 'poster_center'
  | 'framed_card'
  | 'asymmetric_bottom'
  | 'magazine_cover'
  | 'swiss_band';

export type DesignShapeMotif =
  | 'editorial_arch'
  | 'diagonal_ribbon'
  | 'corner_brackets'
  | 'geometric_blocks'
  | 'concentric_rings'
  | 'floating_orbs'
  | 'clean_swiss_rules';

export type DesignVerticalAnchor = 'top' | 'center' | 'bottom';
export type DesignKickerStyle = 'minimal_text' | 'accent_bar' | 'editorial_badge';
export type DesignBackgroundMode = 'curated_photo' | 'generative_art' | 'keep_user_photo';

export type ThemeCategoryId =
  | 'aplicativo'
  | 'evento'
  | 'livro'
  | 'campanha'
  | 'aniversario'
  | 'casamento'
  | 'papiro';

export type PapyrusCategory =
  | 'classico'
  | 'moderno'
  | 'executivo'
  | 'horizontal'
  | 'vertical';

export type BackdropOrientation = 'vertical' | 'horizontal' | 'versatil';

export type DesignBackdropId =
  // 1. Aplicativos & Tech
  | 'tema_app_tech_neon'
  | 'tema_app_clean_minimal'
  | 'tema_app_grid_saas'
  // 2. Eventos & Palestras
  | 'tema_evento_palco_cinema'
  | 'tema_evento_gala_moderno'
  | 'tema_evento_conferencia_luz'
  // 3. Livros & Editorial
  | 'tema_livro_editorial_atelier'
  | 'tema_livro_noturno_classico'
  | 'tema_livro_edicao_clean'
  // 4. Campanhas Publicitárias
  | 'tema_campanha_impacto_studio'
  | 'tema_campanha_varejo_luxo'
  | 'tema_campanha_oferta_bold'
  // 5. Festas & Aniversários
  | 'tema_festa_aniversario_glamour'
  | 'tema_festa_colorida_alegre'
  | 'tema_festa_neon_pop'
  // 6. Casamentos & Romance
  | 'tema_casamento_floral_elegante'
  | 'tema_casamento_noite_romantica'
  | 'tema_casamento_botanico_seda'
  // 7. Coleção de Papiros (Clássicos, Modernos, Executivos, Verticais & Horizontais)
  | 'papiro_classico_antigo'
  | 'papiro_moderno_editorial'
  | 'papiro_executivo_ouro'
  | 'papiro_horizontal_pergaminho'
  | 'papiro_vertical_pergaminho'
  | 'papiro_imperial_sagrado'
  | 'papiro_executivo_grafite'
  | 'papiro_moderno_botanico'
  | 'papiro_horizontal_executivo'
  | 'papiro_noturno_dourado';

export interface DesignBackdropSpec {
  id: DesignBackdropId;
  name: string;
  themeCategory: ThemeCategoryId;
  subCategory?: PapyrusCategory;
  categoryLabel: string;
  orientation: BackdropOrientation;
  orientationLabel: string;
  renderType: 'photo' | 'procedural_papyrus' | 'procedural_theme';
  mood: string;
  surfaceTone: 'light' | 'dark';
  recommendedFor: string;
  previewGradient: string;
  defaultScrimHex: string;
  defaultPalette: {
    bgColor: string;
    surfaceColor: string;
    headingColor: string;
    highlightColor: string;
    bodyColor: string;
    kickerColor: string;
    shapeColor: string;
    secondaryShapeColor: string;
    scrimColor: string;
    scrimOpacity: number;
  };
}

export interface DesignColorSystem {
  bgColor: string;
  surfaceColor: string;
  headingColor: string;
  highlightColor: string;
  bodyColor: string;
  kickerColor: string;
  shapeColor: string;
  secondaryShapeColor: string;
  scrimColor: string;
  scrimOpacity: number;
}

export interface DesignTypographyDirective {
  headingFont: string;
  bodyFont: string;
  headingWeight: number;
  bodyWeight: number;
  headingSizeScale: number;
  bodySizeScale: number;
  lineHeightScale: number;
  letterSpacingPx: number;
  headingUppercase: boolean;
  textShadowStrength: number;
  hierarchyLabel?: string;
  kerningNote?: string;
}

export interface DesignThemeOption {
  backdropId: DesignBackdropId;
  optionTitle: string;
  moodTag: string;
  reason: string;
}

export interface SlideDesignOverride {
  slideNumber: number;
  layoutArchetype: DesignLayoutArchetype;
  shapeMotif: DesignShapeMotif;
  verticalAnchor: DesignVerticalAnchor;
  textAlign: 'left' | 'center' | 'right';
  kickerStyle: DesignKickerStyle;
  highlightPhrase: string;
  headlineScaleMultiplier: number;
  accentColorOverride: string | null;
  backdropIdOverride: DesignBackdropId | null;
  visualPrompt: string;
  designRationale: string;
}

export interface DesignCopilotPlan {
  artDirectionName: string;
  detectedThemeCategory: ThemeCategoryId;
  detectedThemeLabel: string;
  luxuryAestheticCategory: LuxuryAestheticCategoryId;
  luxuryAestheticLabel: string;
  premiumTextureFinish: PremiumTextureFinishId;
  premiumTextureLabel: string;
  protectedPaletteId?: string | null;
  themeInsight: string;
  recommendedOptions: DesignThemeOption[];
  specialtyFocus: DesignSpecialtyFocus;
  trendReference: string;
  creativeConcept: string;
  framingStrategy: string;
  contrastAuditNote: string;
  voiceScript: string;
  backgroundMode: DesignBackgroundMode;
  recommendedBackdropId: DesignBackdropId | null;
  colors: DesignColorSystem;
  typography: DesignTypographyDirective;
  globalLayout: {
    layoutArchetype: DesignLayoutArchetype;
    shapeMotif: DesignShapeMotif;
    verticalAnchor: DesignVerticalAnchor;
    textAlign: 'left' | 'center' | 'right';
    kickerStyle: DesignKickerStyle;
  };
  slideOverrides: SlideDesignOverride[];
  source: 'gemini';
}

export const VALID_LUXURY_AESTHETICS: LuxuryAestheticCategoryId[] = [
  'minimalismo_sofisticado',
  'editorial_alto_contraste',
  'cromatico_impacto',
  'luxo_nocturno_metalico',
  'organico_tatil_editorial',
];

export const LUXURY_AESTHETIC_CATALOG: Record<
  LuxuryAestheticCategoryId,
  {
    id: LuxuryAestheticCategoryId;
    label: string;
    description: string;
    defaultTexture: PremiumTextureFinishId;
  }
> = {
  minimalismo_sofisticado: {
    id: 'minimalismo_sofisticado',
    label: 'Minimalismo Sofisticado',
    description: 'Respiro arquitetônico, luxo silencioso e tipografia limpa de alta precisão.',
    defaultTexture: 'papel_algodao_fino',
  },
  editorial_alto_contraste: {
    id: 'editorial_alto_contraste',
    label: 'Editorial de Alto Contraste',
    description: 'Estética de revista executiva com contraste dramático e autoridade imediata.',
    defaultTexture: 'veludo_fosco_profundo',
  },
  cromatico_impacto: {
    id: 'cromatico_impacto',
    label: 'Cromático de Impacto',
    description: 'Acentos cromáticos vibrantes calibrados para retenção máxima no feed.',
    defaultTexture: 'vidro_fosco_atelier',
  },
  luxo_nocturno_metalico: {
    id: 'luxo_nocturno_metalico',
    label: 'Luxo Noturno & Metálico',
    description: 'Fundos profundos obsidiana, malbec ou azul noturno com brilho ouro/champagne/platina.',
    defaultTexture: 'brilho_metalico_acetinado',
  },
  organico_tatil_editorial: {
    id: 'organico_tatil_editorial',
    label: 'Orgânico & Textura Tátil',
    description: 'Calor artesanal de papel nobre, pergaminho, linho e tons terrosos refinados.',
    defaultTexture: 'linho_editorial',
  },
};

export const VALID_TEXTURE_FINISHES: PremiumTextureFinishId[] = [
  'papel_algodao_fino',
  'linho_editorial',
  'brilho_metalico_acetinado',
  'vidro_fosco_atelier',
  'veludo_fosco_profundo',
  'puro_sem_textura',
];

export const PREMIUM_TEXTURE_CATALOG: Record<
  PremiumTextureFinishId,
  { id: PremiumTextureFinishId; label: string; hint: string }
> = {
  papel_algodao_fino: {
    id: 'papel_algodao_fino',
    label: 'Papel Algodão 300g',
    hint: 'Grão tátil ultra-fino de papel editorial nobre',
  },
  linho_editorial: {
    id: 'linho_editorial',
    label: 'Linho Editorial',
    hint: 'Trama delicada de tecido artesanal e encadernação de luxo',
  },
  brilho_metalico_acetinado: {
    id: 'brilho_metalico_acetinado',
    label: 'Metálico Acetinado',
    hint: 'Reflexo diagonal suave em folha metálica ouro/champagne/platina',
  },
  vidro_fosco_atelier: {
    id: 'vidro_fosco_atelier',
    label: 'Vidro Fosco & Luz',
    hint: 'Halo luminoso difuso com acabamento acetinado moderno',
  },
  veludo_fosco_profundo: {
    id: 'veludo_fosco_profundo',
    label: 'Veludo Fosco',
    hint: 'Vinheta profunda com moldura hairline de galeria editorial',
  },
  puro_sem_textura: {
    id: 'puro_sem_textura',
    label: 'Puro Digital',
    hint: 'Acabamento limpo de máxima nitidez sem camada de textura',
  },
};

export function inferDefaultLuxuryAesthetic(
  themeCategory: ThemeCategoryId,
  surfaceTone: 'light' | 'dark'
): LuxuryAestheticCategoryId {
  if (themeCategory === 'papiro' || themeCategory === 'casamento') {
    return 'organico_tatil_editorial';
  }
  if (themeCategory === 'campanha' || themeCategory === 'aniversario') {
    return 'cromatico_impacto';
  }
  if (themeCategory === 'evento') {
    return 'luxo_nocturno_metalico';
  }
  if (surfaceTone === 'light') {
    return 'minimalismo_sofisticado';
  }
  return 'editorial_alto_contraste';
}

export const VALID_THEME_CATEGORIES: ThemeCategoryId[] = [
  'aplicativo',
  'evento',
  'livro',
  'campanha',
  'aniversario',
  'casamento',
  'papiro',
];

export const THEME_CATEGORY_LABELS: Record<ThemeCategoryId, string> = {
  aplicativo: 'Aplicativo & Tecnologia',
  evento: 'Evento & Palestra',
  livro: 'Livro & Editorial',
  campanha: 'Campanha Publicitária',
  aniversario: 'Festa & Aniversário',
  casamento: 'Casamento & Romance',
  papiro: 'Papiro & Clássico',
};

export const THEME_FILTER_OPTIONS: Array<{
  id: 'sugeridos' | 'todos' | ThemeCategoryId;
  label: string;
}> = [
  { id: 'sugeridos', label: 'Sugeridos p/ Tema' },
  { id: 'todos', label: 'Todos (28)' },
  { id: 'aplicativo', label: 'Aplicativos' },
  { id: 'evento', label: 'Eventos' },
  { id: 'livro', label: 'Livros' },
  { id: 'campanha', label: 'Campanhas' },
  { id: 'aniversario', label: 'Aniversários' },
  { id: 'casamento', label: 'Casamentos' },
  { id: 'papiro', label: 'Papiros' },
];

export const PAPYRUS_FILTER_OPTIONS: Array<{
  id: 'todos' | PapyrusCategory;
  label: string;
}> = [
  { id: 'todos', label: 'Todos os Papiros' },
  { id: 'classico', label: 'Clássico & Antigo' },
  { id: 'moderno', label: 'Moderno' },
  { id: 'executivo', label: 'Executivo' },
  { id: 'vertical', label: 'Vertical (9:16 / 4:5)' },
  { id: 'horizontal', label: 'Horizontal (16:9)' },
];

export const DESIGN_SPECIALTY_OPTIONS: Array<{
  id: DesignSpecialtyFocus;
  label: string;
  description: string;
}> = [
  {
    id: 'completo',
    label: 'Direção Completa',
    description: 'Adapta fundo, cores, tipografia e formas exatamente ao tema do carrossel',
  },
  {
    id: 'redes_sociais',
    label: 'Redes Sociais',
    description: 'Foco em parada de scroll, contraste mobile e retenção',
  },
  {
    id: 'design_grafico',
    label: 'Design Gráfico',
    description: 'Geometria suíça, formas expressivas e ritmo de pôster',
  },
  {
    id: 'design_web',
    label: 'Design Web & UI',
    description: 'Grade modular, cartões translúcidos e hierarquia limpa',
  },
  {
    id: 'publicacoes',
    label: 'Publicações & Editorial',
    description: 'Estética editorial, livros, convites e serifas refinadas',
  },
];

export const DESIGN_LAYOUT_LABELS: Record<DesignLayoutArchetype, string> = {
  editorial_split: 'Editorial Assimétrico',
  poster_center: 'Pôster Centralizado',
  framed_card: 'Cartão Emoldurado',
  asymmetric_bottom: 'Foco Visual (Base)',
  magazine_cover: 'Capa Editorial',
  swiss_band: 'Faixa Suíça Moderna',
};

export const DESIGN_SHAPE_LABELS: Record<DesignShapeMotif, string> = {
  editorial_arch: 'Arco Editorial',
  diagonal_ribbon: 'Faixa Diagonal',
  corner_brackets: 'Cantoneiras Finas',
  geometric_blocks: 'Blocos Geométricos',
  concentric_rings: 'Anéis Concêntricos',
  floating_orbs: 'Luzes Atmosféricas',
  clean_swiss_rules: 'Moldura Limpa',
};

export const DESIGN_BACKDROPS_CATALOG: DesignBackdropSpec[] = [
  // ================= 1. APLICATIVOS & TECH =================
  {
    id: 'tema_app_tech_neon',
    name: 'App Tech & Vidro Neon',
    themeCategory: 'aplicativo',
    categoryLabel: 'Aplicativo · Escuro',
    orientation: 'versatil',
    orientationLabel: 'Tech 4:5 · 9:16',
    renderType: 'photo',
    mood: 'Vidro obsidiana futurista com refrações ciano e violeta',
    surfaceTone: 'dark',
    recommendedFor: 'Divulgação de aplicativos, SaaS, software, IA, startups e lançamentos digitais',
    previewGradient: 'linear-gradient(135deg, #070B18 0%, #10203E 62%, #6D28D9 100%)',
    defaultScrimHex: '#070C1A',
    defaultPalette: {
      bgColor: '#070C1A',
      surfaceColor: '#101A33',
      headingColor: '#F8FAFC',
      highlightColor: '#38BDF8',
      bodyColor: '#CBD5E1',
      kickerColor: '#38BDF8',
      shapeColor: '#38BDF8',
      secondaryShapeColor: '#A78BFA',
      scrimColor: '#070C1A',
      scrimOpacity: 0.56,
    },
  },
  {
    id: 'tema_app_clean_minimal',
    name: 'App Clean & Vidro Claro',
    themeCategory: 'aplicativo',
    categoryLabel: 'Aplicativo · Claro',
    orientation: 'versatil',
    orientationLabel: 'UI Clean · Todos',
    renderType: 'photo',
    mood: 'Planos arquitetônicos translúcidos em branco-gelo e azul-céu',
    surfaceTone: 'light',
    recommendedFor: 'Apps de produtividade, finanças, saúde digital, fintechs e UX minimalista',
    previewGradient: 'linear-gradient(135deg, #F8FAFC 0%, #E0F2FE 65%, #BAE6FD 100%)',
    defaultScrimHex: '#F4F8FB',
    defaultPalette: {
      bgColor: '#F2F7FB',
      surfaceColor: '#FFFFFF',
      headingColor: '#0F172A',
      highlightColor: '#0284C7',
      bodyColor: '#334155',
      kickerColor: '#0369A1',
      shapeColor: '#0284C7',
      secondaryShapeColor: '#0EA5E9',
      scrimColor: '#F4F8FB',
      scrimOpacity: 0.58,
    },
  },
  {
    id: 'tema_app_grid_saas',
    name: 'Blueprint SaaS & Ciber-Grade',
    themeCategory: 'aplicativo',
    categoryLabel: 'Aplicativo · Arte',
    orientation: 'versatil',
    orientationLabel: 'Digital · Todos',
    renderType: 'procedural_theme',
    mood: 'Grade modular de interface com feixes esmeralda e ciano',
    surfaceTone: 'dark',
    recommendedFor: 'Recursos de app, passo a passo de plataforma, APIs, dashboards e software',
    previewGradient: 'linear-gradient(135deg, #06131D 0%, #0D2638 65%, #10B981 100%)',
    defaultScrimHex: '#07141F',
    defaultPalette: {
      bgColor: '#07141F',
      surfaceColor: '#0E2233',
      headingColor: '#F8FAFC',
      highlightColor: '#34D399',
      bodyColor: '#CBD5E1',
      kickerColor: '#38BDF8',
      shapeColor: '#34D399',
      secondaryShapeColor: '#38BDF8',
      scrimColor: '#07141F',
      scrimOpacity: 0.44,
    },
  },

  // ================= 2. EVENTOS & PALESTRAS =================
  {
    id: 'tema_evento_palco_cinema',
    name: 'Palco de Evento & Holofotes',
    themeCategory: 'evento',
    categoryLabel: 'Evento · Palco',
    orientation: 'versatil',
    orientationLabel: 'Palco · Todos',
    renderType: 'photo',
    mood: 'Holofotes dourados e safira sobre auditório cinematográfico',
    surfaceTone: 'dark',
    recommendedFor: 'Congressos, palestras, shows, seminários, imersões presenciais e conferências',
    previewGradient: 'linear-gradient(135deg, #090C18 0%, #1F1B33 55%, #D97706 100%)',
    defaultScrimHex: '#0B0D18',
    defaultPalette: {
      bgColor: '#0B0D18',
      surfaceColor: '#181A2E',
      headingColor: '#FFFBEB',
      highlightColor: '#FBBF24',
      bodyColor: '#E2E8F0',
      kickerColor: '#FBBF24',
      shapeColor: '#F59E0B',
      secondaryShapeColor: '#6366F1',
      scrimColor: '#0B0D18',
      scrimOpacity: 0.62,
    },
  },
  {
    id: 'tema_evento_gala_moderno',
    name: 'Summit & Arquitetura Noturna',
    themeCategory: 'evento',
    categoryLabel: 'Evento · Summit',
    orientation: 'versatil',
    orientationLabel: 'Executivo · Todos',
    renderType: 'photo',
    mood: 'Galeria de vidro ao entardecer com colunas de luz cobre e petróleo',
    surfaceTone: 'dark',
    recommendedFor: 'Encontros empresariais, networking, workshops VIP, feiras e summits',
    previewGradient: 'linear-gradient(135deg, #08151E 0%, #113244 60%, #C27838 100%)',
    defaultScrimHex: '#09151E',
    defaultPalette: {
      bgColor: '#09151E',
      surfaceColor: '#122636',
      headingColor: '#F8FAFC',
      highlightColor: '#F59E0B',
      bodyColor: '#D6E4EE',
      kickerColor: '#38BDF8',
      shapeColor: '#F59E0B',
      secondaryShapeColor: '#14B8A6',
      scrimColor: '#09151E',
      scrimOpacity: 0.6,
    },
  },
  {
    id: 'tema_evento_conferencia_luz',
    name: 'Conferência Diurna & Arcos',
    themeCategory: 'evento',
    categoryLabel: 'Evento · Claro',
    orientation: 'versatil',
    orientationLabel: 'Workshop · Todos',
    renderType: 'procedural_theme',
    mood: 'Composição clara editorial com arcos geométricos e destaque vibrante',
    surfaceTone: 'light',
    recommendedFor: 'Workshops criativos, feiras culturais, encontros acadêmicos e manhãs de conteúdo',
    previewGradient: 'linear-gradient(135deg, #FAF7F2 0%, #EFE4D4 65%, #EA580C 100%)',
    defaultScrimHex: '#FAF7F2',
    defaultPalette: {
      bgColor: '#F8F4EC',
      surfaceColor: '#FFFFFF',
      headingColor: '#1C1917',
      highlightColor: '#C2410C',
      bodyColor: '#44403C',
      kickerColor: '#C2410C',
      shapeColor: '#EA580C',
      secondaryShapeColor: '#0F766E',
      scrimColor: '#FAF7F2',
      scrimOpacity: 0.45,
    },
  },

  // ================= 3. LIVROS & EDITORIAL =================
  {
    id: 'tema_livro_editorial_atelier',
    name: 'Ateliê Literário & Capa Linho',
    themeCategory: 'livro',
    categoryLabel: 'Livro · Editorial',
    orientation: 'versatil',
    orientationLabel: 'Literário · 4:5',
    renderType: 'photo',
    mood: 'Capa em linho creme sob luz de janela e biblioteca em nogueira',
    surfaceTone: 'light',
    recommendedFor: 'Divulgação de livros, e-books, pré-vendas literárias, autores e clubes do livro',
    previewGradient: 'linear-gradient(135deg, #F5EFE2 0%, #DFCFAF 60%, #5B3E26 100%)',
    defaultScrimHex: '#F5EFE2',
    defaultPalette: {
      bgColor: '#F3EBDC',
      surfaceColor: '#FBF8F1',
      headingColor: '#1E160F',
      highlightColor: '#9A3412',
      bodyColor: '#3B2D22',
      kickerColor: '#854D0E',
      shapeColor: '#A16207',
      secondaryShapeColor: '#6B4E35',
      scrimColor: '#F5EFE2',
      scrimOpacity: 0.6,
    },
  },
  {
    id: 'tema_livro_noturno_classico',
    name: 'Biblioteca Clássica & Abajur',
    themeCategory: 'livro',
    categoryLabel: 'Livro · Noturno',
    orientation: 'versatil',
    orientationLabel: 'Clássico · Todos',
    renderType: 'photo',
    mood: 'Estante em mogno profundo com luz quente de leitura e latão antigo',
    surfaceTone: 'dark',
    recommendedFor: 'Lançamentos de best-sellers, biografias, estudos profundos e obras premium',
    previewGradient: 'linear-gradient(135deg, #16100C 0%, #2D1D14 60%, #D4A14B 100%)',
    defaultScrimHex: '#150F0B',
    defaultPalette: {
      bgColor: '#16100C',
      surfaceColor: '#251B14',
      headingColor: '#FAF5EB',
      highlightColor: '#EAB308',
      bodyColor: '#DFD3C3',
      kickerColor: '#F5C451',
      shapeColor: '#D4A14B',
      secondaryShapeColor: '#8B6843',
      scrimColor: '#150F0B',
      scrimOpacity: 0.64,
    },
  },
  {
    id: 'tema_livro_edicao_clean',
    name: 'Edição Algodão & Filetes',
    themeCategory: 'livro',
    categoryLabel: 'Livro · Minimal',
    orientation: 'versatil',
    orientationLabel: 'Editorial · Todos',
    renderType: 'procedural_theme',
    mood: 'Papel editorial de algodão marfim com filetes tipográficos finos',
    surfaceTone: 'light',
    recommendedFor: 'Trechos de livros, citações de autores, resenhas e lançamentos minimalistas',
    previewGradient: 'linear-gradient(135deg, #FBF9F4 0%, #EFE8DA 70%, #8C3B2B 100%)',
    defaultScrimHex: '#FAF7F0',
    defaultPalette: {
      bgColor: '#FAF7F0',
      surfaceColor: '#FFFFFF',
      headingColor: '#1C1917',
      highlightColor: '#991B1B',
      bodyColor: '#44403C',
      kickerColor: '#991B1B',
      shapeColor: '#B45309',
      secondaryShapeColor: '#78716C',
      scrimColor: '#FAF7F0',
      scrimOpacity: 0.42,
    },
  },

  // ================= 4. CAMPANHAS PUBLICITÁRIAS =================
  {
    id: 'tema_campanha_impacto_studio',
    name: 'Campanha Estúdio Cobalto & Laranja',
    themeCategory: 'campanha',
    categoryLabel: 'Campanha · Impacto',
    orientation: 'versatil',
    orientationLabel: 'Anúncio · Todos',
    renderType: 'photo',
    mood: 'Fitas arquitetônicas iluminadas em azul cobalto e laranja vibrante',
    surfaceTone: 'dark',
    recommendedFor: 'Campanhas publicitárias, anúncios pagos, lançamentos comerciais e ofertas',
    previewGradient: 'linear-gradient(135deg, #0D1321 0%, #1D4ED8 55%, #F97316 100%)',
    defaultScrimHex: '#0F1522',
    defaultPalette: {
      bgColor: '#0F1522',
      surfaceColor: '#1A2438',
      headingColor: '#FFFFFF',
      highlightColor: '#FB923C',
      bodyColor: '#E2E8F0',
      kickerColor: '#60A5FA',
      shapeColor: '#F97316',
      secondaryShapeColor: '#3B82F6',
      scrimColor: '#0F1522',
      scrimOpacity: 0.56,
    },
  },
  {
    id: 'tema_campanha_varejo_luxo',
    name: 'Vitrine Esmeralda & Ouro',
    themeCategory: 'campanha',
    categoryLabel: 'Campanha · Premium',
    orientation: 'versatil',
    orientationLabel: 'Marca · Todos',
    renderType: 'photo',
    mood: 'Arcos em veludo verde-esmeralda com contornos de ouro champanhe',
    surfaceTone: 'dark',
    recommendedFor: 'Campanhas de marca premium, moda, joias, imobiliário, gastronomia e varejo',
    previewGradient: 'linear-gradient(135deg, #062118 0%, #0F4634 62%, #D4AF37 100%)',
    defaultScrimHex: '#071F17',
    defaultPalette: {
      bgColor: '#071F17',
      surfaceColor: '#0F3629',
      headingColor: '#FBF8EF',
      highlightColor: '#F2C96B',
      bodyColor: '#D6E7DF',
      kickerColor: '#F2C96B',
      shapeColor: '#D4AF37',
      secondaryShapeColor: '#34D399',
      scrimColor: '#071F17',
      scrimOpacity: 0.58,
    },
  },
  {
    id: 'tema_campanha_oferta_bold',
    name: 'Oferta Relâmpago & Contraste',
    themeCategory: 'campanha',
    categoryLabel: 'Campanha · Vendas',
    orientation: 'versatil',
    orientationLabel: 'Promoção · Todos',
    renderType: 'procedural_theme',
    mood: 'Faixas diagonais dinâmicas de alta conversão em grafite, carmim e âmbar',
    surfaceTone: 'dark',
    recommendedFor: 'Black Friday, liquidações, promoções relâmpago, cupons e tráfego pago',
    previewGradient: 'linear-gradient(135deg, #140910 0%, #9F1239 58%, #F59E0B 100%)',
    defaultScrimHex: '#140910',
    defaultPalette: {
      bgColor: '#140910',
      surfaceColor: '#29111E',
      headingColor: '#FFFFFF',
      highlightColor: '#FBBF24',
      bodyColor: '#F1E4EA',
      kickerColor: '#FB7185',
      shapeColor: '#F43F5E',
      secondaryShapeColor: '#FBBF24',
      scrimColor: '#140910',
      scrimOpacity: 0.44,
    },
  },

  // ================= 5. FESTAS & ANIVERSÁRIOS =================
  {
    id: 'tema_festa_aniversario_glamour',
    name: 'Aniversário Glamour & Bokeh',
    themeCategory: 'aniversario',
    categoryLabel: 'Aniversário · Gala',
    orientation: 'versatil',
    orientationLabel: 'Festa · 4:5 · 9:16',
    renderType: 'photo',
    mood: 'Veludo ameixa-noturno com luzes bokeh douradas e confetes rosé',
    surfaceTone: 'dark',
    recommendedFor: 'Festas de aniversário adultas, 15 anos, 30/40/50 anos, formaturas e celebrações',
    previewGradient: 'linear-gradient(135deg, #1E0A1D 0%, #3E1238 58%, #EAB308 100%)',
    defaultScrimHex: '#1C091B',
    defaultPalette: {
      bgColor: '#1C091B',
      surfaceColor: '#30112E',
      headingColor: '#FFFDF7',
      highlightColor: '#F6C453',
      bodyColor: '#F2E4EC',
      kickerColor: '#F9A8D4',
      shapeColor: '#EAB308',
      secondaryShapeColor: '#F472B6',
      scrimColor: '#1C091B',
      scrimOpacity: 0.56,
    },
  },
  {
    id: 'tema_festa_colorida_alegre',
    name: 'Festa Alegre & Balões Pastéis',
    themeCategory: 'aniversario',
    categoryLabel: 'Aniversário · Claro',
    orientation: 'versatil',
    orientationLabel: 'Festivo · Todos',
    renderType: 'photo',
    mood: 'Creme luminoso emoldurado por balões coral, lilás, dourado e confetes',
    surfaceTone: 'light',
    recommendedFor: 'Aniversários infantis, festas alegres, chás revelação, comemorações diurnas',
    previewGradient: 'linear-gradient(135deg, #FFF8EC 0%, #FDE68A 48%, #FB7185 100%)',
    defaultScrimHex: '#FFF8ED',
    defaultPalette: {
      bgColor: '#FFF7EB',
      surfaceColor: '#FFFFFF',
      headingColor: '#2B182E',
      highlightColor: '#C2410C',
      bodyColor: '#4A334D',
      kickerColor: '#9D174D',
      shapeColor: '#EC4899',
      secondaryShapeColor: '#F59E0B',
      scrimColor: '#FFF8ED',
      scrimOpacity: 0.58,
    },
  },
  {
    id: 'tema_festa_neon_pop',
    name: 'Balada Neon & Confetes',
    themeCategory: 'aniversario',
    categoryLabel: 'Aniversário · Neon',
    orientation: 'versatil',
    orientationLabel: 'Festa · Todos',
    renderType: 'procedural_theme',
    mood: 'Fundo festivo vibrante com brilhos magenta, turquesa e confetes gráficos',
    surfaceTone: 'dark',
    recommendedFor: 'Festas jovens, convites animados, aniversários temáticos e eventos musicais',
    previewGradient: 'linear-gradient(135deg, #130B2E 0%, #4C1D95 55%, #EC4899 100%)',
    defaultScrimHex: '#130B2E',
    defaultPalette: {
      bgColor: '#130B2E',
      surfaceColor: '#22144C',
      headingColor: '#FFFFFF',
      highlightColor: '#F472B6',
      bodyColor: '#E9D5FF',
      kickerColor: '#38BDF8',
      shapeColor: '#EC4899',
      secondaryShapeColor: '#22D3EE',
      scrimColor: '#130B2E',
      scrimOpacity: 0.44,
    },
  },

  // ================= 6. CASAMENTOS & ROMANCE =================
  {
    id: 'tema_casamento_floral_elegante',
    name: 'Casamento Floral & Papel Algodão',
    themeCategory: 'casamento',
    categoryLabel: 'Casamento · Clássico',
    orientation: 'versatil',
    orientationLabel: 'Convite · 4:5 · 9:16',
    renderType: 'photo',
    mood: 'Papel artesanal marfim com rosas em aquarela, eucalipto e folha de ouro',
    surfaceTone: 'light',
    recommendedFor: 'Convites de casamento, save the date, noivados, bodas e cerimônias românticas',
    previewGradient: 'linear-gradient(135deg, #FAF6EE 0%, #E7E9DD 60%, #C5A86E 100%)',
    defaultScrimHex: '#FAF6EE',
    defaultPalette: {
      bgColor: '#F8F4EB',
      surfaceColor: '#FFFFFF',
      headingColor: '#232B24',
      highlightColor: '#8B6528',
      bodyColor: '#434D44',
      kickerColor: '#4D6B53',
      shapeColor: '#B08D4C',
      secondaryShapeColor: '#6B8570',
      scrimColor: '#FAF6EE',
      scrimOpacity: 0.56,
    },
  },
  {
    id: 'tema_casamento_noite_romantica',
    name: 'Casamento Noite & Luzes de Fada',
    themeCategory: 'casamento',
    categoryLabel: 'Casamento · Noturno',
    orientation: 'versatil',
    orientationLabel: 'Gala · Todos',
    renderType: 'photo',
    mood: 'Céu safira ao anoitecer com arco floral e cordões de luzes douradas',
    surfaceTone: 'dark',
    recommendedFor: 'Casamentos noturnos, recepções ao ar livre, jantares românticos e votos',
    previewGradient: 'linear-gradient(135deg, #0A1734 0%, #152D5C 58%, #E6B86A 100%)',
    defaultScrimHex: '#0B1835',
    defaultPalette: {
      bgColor: '#0B1835',
      surfaceColor: '#14274E',
      headingColor: '#FFFDF7',
      highlightColor: '#F3CA7A',
      bodyColor: '#DCE6F5',
      kickerColor: '#F3CA7A',
      shapeColor: '#E6B86A',
      secondaryShapeColor: '#93C5FD',
      scrimColor: '#0B1835',
      scrimOpacity: 0.62,
    },
  },
  {
    id: 'tema_casamento_botanico_seda',
    name: 'Seda Champanhe & Filigrana',
    themeCategory: 'casamento',
    categoryLabel: 'Casamento · Seda',
    orientation: 'versatil',
    orientationLabel: 'Romântico · Todos',
    renderType: 'procedural_theme',
    mood: 'Seda champanhe rosê suave com moldura fina romântica e dourado delicado',
    surfaceTone: 'light',
    recommendedFor: 'História do casal, lista de presentes, programação do casamento e bodas',
    previewGradient: 'linear-gradient(135deg, #FCF5F2 0%, #F3E2DB 65%, #B88B58 100%)',
    defaultScrimHex: '#FCF5F2',
    defaultPalette: {
      bgColor: '#FBF4F0',
      surfaceColor: '#FFFFFF',
      headingColor: '#2D1F1D',
      highlightColor: '#9A5B3E',
      bodyColor: '#523F3C',
      kickerColor: '#8B5A42',
      shapeColor: '#C29564',
      secondaryShapeColor: '#D6A69A',
      scrimColor: '#FCF5F2',
      scrimOpacity: 0.42,
    },
  },

  // ================= 7. COLEÇÃO COMPLETA DE PAPIROS (10 ESTILOS) =================
  {
    id: 'papiro_classico_antigo',
    name: 'Papiro Clássico Antigo',
    themeCategory: 'papiro',
    subCategory: 'classico',
    categoryLabel: 'Papiro Clássico',
    orientation: 'vertical',
    orientationLabel: 'Vertical 3:4 · 4:5',
    renderType: 'photo',
    mood: 'Trama milenar de juncos, mel-ocre e bordas artesanais',
    surfaceTone: 'light',
    recommendedFor: 'Estudos bíblicos, história, filosofia, literatura clássica e sabedoria',
    previewGradient: 'linear-gradient(135deg, #D8B47E 0%, #9E7340 65%, #3A2A1A 100%)',
    defaultScrimHex: '#F3E4C8',
    defaultPalette: {
      bgColor: '#EAD7B5',
      surfaceColor: '#F5E8CE',
      headingColor: '#1E140B',
      highlightColor: '#8C3B12',
      bodyColor: '#362415',
      kickerColor: '#7C3210',
      shapeColor: '#8C4A1C',
      secondaryShapeColor: '#5C4328',
      scrimColor: '#F3E4C8',
      scrimOpacity: 0.62,
    },
  },
  {
    id: 'papiro_moderno_editorial',
    name: 'Papiro Moderno Editorial',
    themeCategory: 'papiro',
    subCategory: 'moderno',
    categoryLabel: 'Papiro Moderno',
    orientation: 'versatil',
    orientationLabel: 'Versátil 4:5 · 1:1',
    renderType: 'photo',
    mood: 'Marfim contemporâneo, fibras delicadas e respiro minimalista',
    surfaceTone: 'light',
    recommendedFor: 'Educação contemporânea, marcas autorais, design editorial e livros',
    previewGradient: 'linear-gradient(135deg, #F5EFE3 0%, #DFD1B8 100%)',
    defaultScrimHex: '#F7F1E5',
    defaultPalette: {
      bgColor: '#F2EAD9',
      surfaceColor: '#FAF5EB',
      headingColor: '#1C1917',
      highlightColor: '#9A4416',
      bodyColor: '#3D352E',
      kickerColor: '#853D14',
      shapeColor: '#A16227',
      secondaryShapeColor: '#78716C',
      scrimColor: '#F7F1E5',
      scrimOpacity: 0.56,
    },
  },
  {
    id: 'papiro_executivo_ouro',
    name: 'Papiro Executivo & Ouro',
    themeCategory: 'papiro',
    subCategory: 'executivo',
    categoryLabel: 'Papiro Executivo',
    orientation: 'versatil',
    orientationLabel: 'Executivo 4:5 · 3:4',
    renderType: 'photo',
    mood: 'Papiro ébano defumado com moldura em folha de ouro escovado',
    surfaceTone: 'dark',
    recommendedFor: 'Negócios, liderança, mentorias premium, consultoria e finanças',
    previewGradient: 'linear-gradient(135deg, #1E1915 0%, #3A2E22 70%, #B8934A 100%)',
    defaultScrimHex: '#15110E',
    defaultPalette: {
      bgColor: '#171310',
      surfaceColor: '#241E18',
      headingColor: '#FBF6EA',
      highlightColor: '#E5B95C',
      bodyColor: '#DDD2BE',
      kickerColor: '#E5B95C',
      shapeColor: '#D4A84F',
      secondaryShapeColor: '#8C7451',
      scrimColor: '#15110E',
      scrimOpacity: 0.56,
    },
  },
  {
    id: 'papiro_horizontal_pergaminho',
    name: 'Papiro Horizontal Panorâmico',
    themeCategory: 'papiro',
    subCategory: 'horizontal',
    categoryLabel: 'Papiro Horizontal',
    orientation: 'horizontal',
    orientationLabel: 'Horizontal 16:9 · Web',
    renderType: 'photo',
    mood: 'Rolo de papiro aberto na horizontal sobre madeira nobre',
    surfaceTone: 'light',
    recommendedFor: 'YouTube, sites, blogs, Google Discover e banners horizontais',
    previewGradient: 'linear-gradient(90deg, #3D2818 0%, #DFBF8A 25%, #E7CBA0 75%, #3D2818 100%)',
    defaultScrimHex: '#F2E2C4',
    defaultPalette: {
      bgColor: '#E8D2AA',
      surfaceColor: '#F4E6CB',
      headingColor: '#1F140A',
      highlightColor: '#8A3810',
      bodyColor: '#362313',
      kickerColor: '#783211',
      shapeColor: '#8F4D1E',
      secondaryShapeColor: '#5C4026',
      scrimColor: '#F2E2C4',
      scrimOpacity: 0.6,
    },
  },
  {
    id: 'papiro_vertical_pergaminho',
    name: 'Papiro Vertical (Stories)',
    themeCategory: 'papiro',
    subCategory: 'vertical',
    categoryLabel: 'Papiro Vertical',
    orientation: 'vertical',
    orientationLabel: 'Vertical 9:16 · Stories',
    renderType: 'photo',
    mood: 'Pergaminho vertical alongado com rolos superior e inferior',
    surfaceTone: 'light',
    recommendedFor: 'Instagram Stories, WhatsApp Status, TikTok e Pinterest Pins',
    previewGradient: 'linear-gradient(180deg, #4B321C 0%, #DFB97E 20%, #D9AE70 80%, #4B321C 100%)',
    defaultScrimHex: '#F1DFBF',
    defaultPalette: {
      bgColor: '#E4C796',
      surfaceColor: '#F3E2C2',
      headingColor: '#1D1208',
      highlightColor: '#8C3511',
      bodyColor: '#352212',
      kickerColor: '#7A3010',
      shapeColor: '#8D491B',
      secondaryShapeColor: '#5B3E22',
      scrimColor: '#F1DFBF',
      scrimOpacity: 0.62,
    },
  },
  {
    id: 'papiro_imperial_sagrado',
    name: 'Papiro Imperial & Manuscrito',
    themeCategory: 'papiro',
    subCategory: 'classico',
    categoryLabel: 'Papiro Imperial',
    orientation: 'vertical',
    orientationLabel: 'Editorial 3:4 · 4:5',
    renderType: 'photo',
    mood: 'Pergaminho real de museu com bordas em dourado iluminado',
    surfaceTone: 'light',
    recommendedFor: 'Publicações solenes, devocionais, estudos profundos e edições especiais',
    previewGradient: 'linear-gradient(135deg, #27211B 0%, #D9B46F 45%, #B88B44 100%)',
    defaultScrimHex: '#F3E5C7',
    defaultPalette: {
      bgColor: '#E9D3A9',
      surfaceColor: '#F5E7CB',
      headingColor: '#1E150B',
      highlightColor: '#8A3B12',
      bodyColor: '#382616',
      kickerColor: '#7C3510',
      shapeColor: '#9A6320',
      secondaryShapeColor: '#5B4527',
      scrimColor: '#F3E5C7',
      scrimOpacity: 0.6,
    },
  },
  {
    id: 'papiro_executivo_grafite',
    name: 'Papiro Executivo Grafite',
    themeCategory: 'papiro',
    subCategory: 'executivo',
    categoryLabel: 'Papiro Grafite',
    orientation: 'versatil',
    orientationLabel: 'Executivo · Todos',
    renderType: 'procedural_papyrus',
    mood: 'Trama fibrosa grafite-ardósia com filetes de cobre e ouro',
    surfaceTone: 'dark',
    recommendedFor: 'Estratégia corporativa, IA para negócios, tecnologia e B2B',
    previewGradient: 'linear-gradient(135deg, #171B21 0%, #2B3038 65%, #B87D4B 100%)',
    defaultScrimHex: '#14181E',
    defaultPalette: {
      bgColor: '#161A20',
      surfaceColor: '#232830',
      headingColor: '#F8F5EE',
      highlightColor: '#E6A960',
      bodyColor: '#D6D2C9',
      kickerColor: '#E6A960',
      shapeColor: '#C88D4B',
      secondaryShapeColor: '#7A8390',
      scrimColor: '#14181E',
      scrimOpacity: 0.45,
    },
  },
  {
    id: 'papiro_moderno_botanico',
    name: 'Papiro Botânico & Marfim',
    themeCategory: 'papiro',
    subCategory: 'moderno',
    categoryLabel: 'Papiro Botânico',
    orientation: 'versatil',
    orientationLabel: 'Moderno · Todos',
    renderType: 'procedural_papyrus',
    mood: 'Papel papiro artesanal marfim-sálvia com fibras orgânicas leves',
    surfaceTone: 'light',
    recommendedFor: 'Saúde, bem-estar, educação moderna, arquitetura e sustentabilidade',
    previewGradient: 'linear-gradient(135deg, #EFECE1 0%, #D9DEC9 70%, #5F7159 100%)',
    defaultScrimHex: '#F2EFE6',
    defaultPalette: {
      bgColor: '#ECE9DE',
      surfaceColor: '#F7F5EE',
      headingColor: '#18241C',
      highlightColor: '#2D6A4F',
      bodyColor: '#36453A',
      kickerColor: '#2D6A4F',
      shapeColor: '#4F775C',
      secondaryShapeColor: '#8B9B87',
      scrimColor: '#F2EFE6',
      scrimOpacity: 0.4,
    },
  },
  {
    id: 'papiro_horizontal_executivo',
    name: 'Papiro Executivo Horizontal',
    themeCategory: 'papiro',
    subCategory: 'horizontal',
    categoryLabel: 'Papiro Horizontal',
    orientation: 'horizontal',
    orientationLabel: 'Horizontal 16:9 · 1.91:1',
    renderType: 'procedural_papyrus',
    mood: 'Pergaminho executivo com barras laterais de nogueira e latão',
    surfaceTone: 'light',
    recommendedFor: 'Apresentações web, capas de blog e carrosséis widescreen',
    previewGradient: 'linear-gradient(90deg, #2B1F16 0%, #EFE2C8 18%, #F4E9D4 82%, #2B1F16 100%)',
    defaultScrimHex: '#F3E7D0',
    defaultPalette: {
      bgColor: '#EFE1C6',
      surfaceColor: '#F8EFE0',
      headingColor: '#1D1610',
      highlightColor: '#8B4513',
      bodyColor: '#3A2E24',
      kickerColor: '#7C3E14',
      shapeColor: '#A06D32',
      secondaryShapeColor: '#4A3625',
      scrimColor: '#F3E7D0',
      scrimOpacity: 0.42,
    },
  },
  {
    id: 'papiro_noturno_dourado',
    name: 'Papiro Noturno & Ouro',
    themeCategory: 'papiro',
    subCategory: 'executivo',
    categoryLabel: 'Papiro Noturno',
    orientation: 'versatil',
    orientationLabel: 'Versátil · Todos',
    renderType: 'procedural_papyrus',
    mood: 'Papiro artesanal tingido em índigo-obsidiana com filamentos dourados',
    surfaceTone: 'dark',
    recommendedFor: 'Inovação, lançamentos digitais, autoridade executiva e alto contraste',
    previewGradient: 'linear-gradient(135deg, #0E1629 0%, #1B2947 68%, #D9A441 100%)',
    defaultScrimHex: '#0C1324',
    defaultPalette: {
      bgColor: '#0F172A',
      surfaceColor: '#19243E',
      headingColor: '#FAF6EC',
      highlightColor: '#F3C15A',
      bodyColor: '#D6DFEE',
      kickerColor: '#F3C15A',
      shapeColor: '#D9A441',
      secondaryShapeColor: '#6082B6',
      scrimColor: '#0C1324',
      scrimOpacity: 0.44,
    },
  },
];

export const VALID_LAYOUT_ARCHETYPES: DesignLayoutArchetype[] = [
  'editorial_split',
  'poster_center',
  'framed_card',
  'asymmetric_bottom',
  'magazine_cover',
  'swiss_band',
];

export const VALID_SHAPE_MOTIFS: DesignShapeMotif[] = [
  'editorial_arch',
  'diagonal_ribbon',
  'corner_brackets',
  'geometric_blocks',
  'concentric_rings',
  'floating_orbs',
  'clean_swiss_rules',
];

export const VALID_BACKDROP_IDS: DesignBackdropId[] = DESIGN_BACKDROPS_CATALOG.map((b) => b.id);

export function getDesignBackdropSpec(
  id: DesignBackdropId | null | undefined
): DesignBackdropSpec | null {
  if (!id) return null;
  return DESIGN_BACKDROPS_CATALOG.find((item) => item.id === id) || null;
}

/**
 * Classifies a Portuguese carousel topic into its natural visual theme universe
 * (used as a safety normalizer if an upstream field is missing or incomplete).
 */
export function inferThemeCategoryFromText(text: string): ThemeCategoryId {
  const norm = (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/\b(casamento|noiva|noivo|noivado|bodas|matrimonio|save the date|alian[cç]a|nupcias)\b/.test(norm)) {
    return 'casamento';
  }
  if (/\b(aniversario|festa|parabens|15 anos|bday|comemoracao|bolo|baloes|cha revelacao|formatura)\b/.test(norm)) {
    return 'aniversario';
  }
  if (/\b(livro|ebook|e-book|leitura|autor|editora|romance|biografia|capitulo|biblioteca|literatura)\b/.test(norm)) {
    return 'livro';
  }
  if (/\b(evento|congresso|palestra|workshop|imersao|summit|conferencia|seminario|show|festival|encontro|webinar|live)\b/.test(norm)) {
    return 'evento';
  }
  if (/\b(aplicativo|app|saas|software|plataforma|sistema|dashboard|startup|ios|android|download|baixar o app)\b/.test(norm)) {
    return 'aplicativo';
  }
  if (/\b(campanha|promocao|oferta|black friday|desconto|vendas|lancamento comercial|loja|produto|varejo|publicidade|anuncio|cupom|off)\b/.test(norm)) {
    return 'campanha';
  }
  if (/\b(papiro|pergaminho|biblia|biblico|devocional|historia|filosofia|manuscrito|sagrado)\b/.test(norm)) {
    return 'papiro';
  }
  return 'campanha';
}

export function getRecommendedBackdropForThemeAndFormat(
  themeCategory: ThemeCategoryId,
  format: ImageFormatId
): DesignBackdropId {
  if (themeCategory === 'papiro') {
    if (format === 'google_site_wide' || format === 'google_discover_landscape') {
      return 'papiro_horizontal_pergaminho';
    }
    if (format === 'stories_vertical' || format === 'pinterest_pin') {
      return 'papiro_vertical_pergaminho';
    }
    return 'papiro_classico_antigo';
  }

  const firstMatch = DESIGN_BACKDROPS_CATALOG.find((b) => b.themeCategory === themeCategory);
  return firstMatch ? firstMatch.id : 'tema_campanha_impacto_studio';
}

export function getRecommendedBackdropForFormat(format: ImageFormatId): DesignBackdropId {
  return getRecommendedBackdropForThemeAndFormat('papiro', format);
}

/**
 * Builds 4 diverse, theme-coherent backdrop options guaranteeing both light/dark or varied moods
 * for the detected carousel theme.
 */
export function buildDefaultThemeOptions(
  themeCategory: ThemeCategoryId,
  primaryId: DesignBackdropId
): DesignThemeOption[] {
  const sameCategory = DESIGN_BACKDROPS_CATALOG.filter((b) => b.themeCategory === themeCategory);

  // Complementary secondary backdrops coherent with each theme so every theme gets at least 4 rich choices
  const companionIdsByCategory: Record<ThemeCategoryId, DesignBackdropId[]> = {
    aplicativo: ['tema_campanha_impacto_studio', 'papiro_executivo_grafite', 'papiro_noturno_dourado'],
    evento: ['tema_campanha_impacto_studio', 'papiro_executivo_ouro', 'tema_festa_aniversario_glamour'],
    livro: ['papiro_classico_antigo', 'papiro_moderno_editorial', 'papiro_imperial_sagrado'],
    campanha: ['tema_app_tech_neon', 'tema_evento_gala_moderno', 'papiro_executivo_ouro'],
    aniversario: ['tema_casamento_noite_romantica', 'tema_evento_palco_cinema', 'papiro_moderno_editorial'],
    casamento: ['papiro_moderno_botanico', 'papiro_moderno_editorial', 'tema_festa_aniversario_glamour'],
    papiro: ['papiro_classico_antigo', 'papiro_moderno_editorial', 'papiro_executivo_ouro', 'papiro_imperial_sagrado'],
  };

  const orderedIds: DesignBackdropId[] = [primaryId];
  for (const item of sameCategory) {
    if (!orderedIds.includes(item.id)) orderedIds.push(item.id);
  }
  for (const compId of companionIdsByCategory[themeCategory] || []) {
    if (!orderedIds.includes(compId)) orderedIds.push(compId);
  }

  return orderedIds.slice(0, 4).map((id, idx) => {
    const spec = getDesignBackdropSpec(id)!;
    return {
      backdropId: spec.id,
      optionTitle: spec.name,
      moodTag:
        idx === 0
          ? `Principal · ${spec.surfaceTone === 'light' ? 'Claro' : 'Escuro'}`
          : `${spec.categoryLabel}`,
      reason: spec.mood,
    };
  });
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

/**
 * Ensures heading, body, and highlight colors maintain WCAG AA readability against the active backdrop surface tone.
 */
export function ensureAccessibleDesignColors(
  raw: Partial<DesignColorSystem>,
  backdropSpec?: DesignBackdropSpec | null
): DesignColorSystem {
  const defaults = backdropSpec?.defaultPalette;

  const bgColor = isValidHexColor(raw.bgColor)
    ? raw.bgColor.trim().toUpperCase()
    : defaults?.bgColor || '#0F1522';
  const surfaceColor = isValidHexColor(raw.surfaceColor)
    ? raw.surfaceColor.trim().toUpperCase()
    : defaults?.surfaceColor || '#1A2438';

  const isLightSurface = backdropSpec
    ? backdropSpec.surfaceTone === 'light'
    : getContrastRatio('#0F172A', bgColor) > getContrastRatio('#F8FAFC', bgColor);

  const effectiveBg =
    backdropSpec &&
    (getContrastRatio('#0F172A', bgColor) > getContrastRatio('#F8FAFC', bgColor)) !== isLightSurface
      ? backdropSpec.defaultPalette.bgColor
      : bgColor;

  const effectiveSurface =
    backdropSpec &&
    (getContrastRatio('#0F172A', surfaceColor) > getContrastRatio('#F8FAFC', surfaceColor)) !==
      isLightSurface
      ? backdropSpec.defaultPalette.surfaceColor
      : surfaceColor;

  const scrimColor =
    backdropSpec &&
    (!isValidHexColor(raw.scrimColor) ||
      (getContrastRatio('#0F172A', raw.scrimColor) > getContrastRatio('#F8FAFC', raw.scrimColor)) !==
        isLightSurface)
      ? backdropSpec.defaultScrimHex
      : isValidHexColor(raw.scrimColor)
      ? raw.scrimColor.trim().toUpperCase()
      : effectiveBg;

  const safeDarkText = defaults?.headingColor || '#1E140B';
  const safeDarkBody = defaults?.bodyColor || '#362415';
  const safeLightText = defaults?.headingColor || '#F8FAFC';
  const safeLightBody = defaults?.bodyColor || '#DCE4F0';

  let headingColor = isValidHexColor(raw.headingColor)
    ? raw.headingColor.trim().toUpperCase()
    : isLightSurface
    ? safeDarkText
    : safeLightText;
  if (getContrastRatio(headingColor, scrimColor) < 4.8) {
    headingColor = isLightSurface ? safeDarkText : safeLightText;
  }

  let bodyColor = isValidHexColor(raw.bodyColor)
    ? raw.bodyColor.trim().toUpperCase()
    : isLightSurface
    ? safeDarkBody
    : safeLightBody;
  if (getContrastRatio(bodyColor, scrimColor) < 4.5) {
    bodyColor = isLightSurface ? safeDarkBody : safeLightBody;
  }

  let highlightColor = isValidHexColor(raw.highlightColor)
    ? raw.highlightColor.trim().toUpperCase()
    : defaults?.highlightColor || (isLightSurface ? '#8C3B12' : '#FBBF24');
  if (getContrastRatio(highlightColor, scrimColor) < 3.5) {
    highlightColor = defaults?.highlightColor || (isLightSurface ? '#8C3B12' : '#FBBF24');
  }

  let kickerColor = isValidHexColor(raw.kickerColor)
    ? raw.kickerColor.trim().toUpperCase()
    : highlightColor;
  if (getContrastRatio(kickerColor, scrimColor) < 3.5) {
    kickerColor = highlightColor;
  }

  const shapeColor = isValidHexColor(raw.shapeColor)
    ? raw.shapeColor.trim().toUpperCase()
    : defaults?.shapeColor || highlightColor;
  const secondaryShapeColor = isValidHexColor(raw.secondaryShapeColor)
    ? raw.secondaryShapeColor.trim().toUpperCase()
    : defaults?.secondaryShapeColor || (isLightSurface ? '#5C4328' : '#8C7451');

  const scrimOpacity = clamp(
    typeof raw.scrimOpacity === 'number' && Number.isFinite(raw.scrimOpacity)
      ? raw.scrimOpacity
      : defaults?.scrimOpacity ?? (isLightSurface ? 0.56 : 0.56),
    0.28,
    0.82
  );

  return {
    bgColor: effectiveBg,
    surfaceColor: effectiveSurface,
    headingColor,
    highlightColor,
    bodyColor,
    kickerColor,
    shapeColor,
    secondaryShapeColor,
    scrimColor,
    scrimOpacity,
  };
}

/**
 * Recalibrates a DesignCopilotPlan's color palette whenever the user switches to any backdrop option.
 */
export function adaptColorsForBackdrop(
  currentColors: DesignColorSystem,
  backdropId: DesignBackdropId
): DesignColorSystem {
  const spec = getDesignBackdropSpec(backdropId);
  if (!spec) return currentColors;
  return ensureAccessibleDesignColors(spec.defaultPalette, spec);
}

/** Backward-compatible alias */
export const adaptColorsForPapyrusBackdrop = adaptColorsForBackdrop;

export interface HeadlineWordToken {
  word: string;
  highlighted: boolean;
}

/**
 * Splits a headline into individual word tokens and marks words belonging to `highlightPhrase`
 * so CanvasSlideRenderer can draw multi-color editorial headlines without breaking line wrapping.
 */
export function tokenizeHeadlineWithHighlight(
  headline: string,
  highlightPhrase?: string | null
): HeadlineWordToken[] {
  const words = (headline || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const cleanHighlight = (highlightPhrase || '').trim();
  if (!cleanHighlight) {
    return words.map((word) => ({ word, highlighted: false }));
  }

  const normalizeToken = (t: string) =>
    t
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

  const targetWords = cleanHighlight
    .split(/\s+/)
    .map(normalizeToken)
    .filter(Boolean);

  if (targetWords.length === 0) {
    return words.map((word) => ({ word, highlighted: false }));
  }

  const normalizedWords = words.map(normalizeToken);
  const highlightedIndices = new Set<number>();

  for (let i = 0; i <= normalizedWords.length - targetWords.length; i++) {
    let allMatch = true;
    for (let j = 0; j < targetWords.length; j++) {
      if (normalizedWords[i + j] !== targetWords[j]) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      for (let j = 0; j < targetWords.length; j++) {
        highlightedIndices.add(i + j);
      }
      break;
    }
  }

  if (highlightedIndices.size === 0) {
    const targetSet = new Set(targetWords.filter((w) => w.length >= 3));
    normalizedWords.forEach((w, idx) => {
      if (targetSet.has(w)) {
        highlightedIndices.add(idx);
      }
    });
  }

  return words.map((word, idx) => ({
    word,
    highlighted: highlightedIndices.has(idx),
  }));
}

export function extractDefaultHighlightPhrase(headline: string): string {
  const words = (headline || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return words[words.length - 1] || '';
  return words.slice(-2).join(' ');
}

function normalizeFontFamily(raw: unknown, fallback: string): string {
  const name = typeof raw === 'string' ? raw.trim() : '';
  if (!name) return fallback;
  const match = GOOGLE_FONTS_CATALOG.find(
    (f) => f.family.toLowerCase() === name.toLowerCase()
  );
  if (match) return match.family;
  const sanitized = normalizeCustomFontName(name);
  return sanitized.length >= 2 && sanitized.length <= 64 ? sanitized : fallback;
}

function normalizeFontWeight(family: string, rawWeight: unknown, fallback: number): number {
  const spec = GOOGLE_FONTS_CATALOG.find((f) => f.family === family);
  const n = Number(rawWeight);
  if (spec) {
    if (Number.isFinite(n) && spec.weights.includes(n)) return n;
    if (spec.weights.includes(fallback)) return fallback;
    return spec.weights[spec.weights.length - 1];
  }
  const allowedGeneric = [300, 400, 500, 600, 700, 800, 900];
  if (Number.isFinite(n) && allowedGeneric.includes(Math.round(n / 100) * 100)) {
    return Math.round(n / 100) * 100;
  }
  return fallback;
}

export function normalizeDesignCopilotPlan(
  raw: Record<string, any>,
  slides: SlideItem[],
  specialtyFocus: DesignSpecialtyFocus,
  hasUserUploadedPhoto: boolean,
  imageFormat: ImageFormatId = 'feed_portrait',
  briefingThemeText = ''
): DesignCopilotPlan {
  const headingFont = normalizeFontFamily(raw?.typography?.headingFont, 'Bricolage Grotesque');
  const bodyFont = normalizeFontFamily(raw?.typography?.bodyFont, 'Plus Jakarta Sans');

  const rawCategory = raw?.detectedThemeCategory;
  const inferredCategory = inferThemeCategoryFromText(
    `${briefingThemeText} ${slides.map((s) => s.headline).join(' ')}`
  );
  const detectedThemeCategory: ThemeCategoryId = VALID_THEME_CATEGORIES.includes(rawCategory)
    ? rawCategory
    : inferredCategory;

  const rawBackdrop = raw?.recommendedBackdropId;
  const recommendedBackdropId: DesignBackdropId = VALID_BACKDROP_IDS.includes(rawBackdrop)
    ? rawBackdrop
    : getRecommendedBackdropForThemeAndFormat(detectedThemeCategory, imageFormat);
  const backdropSpec = getDesignBackdropSpec(recommendedBackdropId);

  // Normalize 4+ AI-recommended theme options, ensuring uniqueness and primary option first
  const defaultOptions = buildDefaultThemeOptions(detectedThemeCategory, recommendedBackdropId);
  const rawOptions: any[] = Array.isArray(raw?.recommendedOptions) ? raw.recommendedOptions : [];
  const seenOptionIds = new Set<DesignBackdropId>();
  const normalizedOptions: DesignThemeOption[] = [];

  for (const item of rawOptions) {
    const id = item?.backdropId as DesignBackdropId;
    if (!VALID_BACKDROP_IDS.includes(id) || seenOptionIds.has(id)) continue;
    const spec = getDesignBackdropSpec(id)!;
    seenOptionIds.add(id);
    normalizedOptions.push({
      backdropId: id,
      optionTitle:
        typeof item?.optionTitle === 'string' && item.optionTitle.trim()
          ? item.optionTitle.trim().slice(0, 64)
          : spec.name,
      moodTag:
        typeof item?.moodTag === 'string' && item.moodTag.trim()
          ? item.moodTag.trim().slice(0, 32)
          : spec.categoryLabel,
      reason:
        typeof item?.reason === 'string' && item.reason.trim()
          ? item.reason.trim().slice(0, 140)
          : spec.mood,
    });
  }

  // Ensure primary recommendedBackdropId is included first
  if (!seenOptionIds.has(recommendedBackdropId) && backdropSpec) {
    seenOptionIds.add(recommendedBackdropId);
    normalizedOptions.unshift({
      backdropId: recommendedBackdropId,
      optionTitle: backdropSpec.name,
      moodTag: `Principal · ${backdropSpec.surfaceTone === 'light' ? 'Claro' : 'Escuro'}`,
      reason: backdropSpec.mood,
    });
  }

  // Top up to 4 diverse options coherent with the detected theme
  for (const fallbackOpt of defaultOptions) {
    if (normalizedOptions.length >= 4) break;
    if (!seenOptionIds.has(fallbackOpt.backdropId)) {
      seenOptionIds.add(fallbackOpt.backdropId);
      normalizedOptions.push(fallbackOpt);
    }
  }

  const headingSizeScale = clamp(Number(raw?.typography?.headingSizeScale) || 1.18, 0.85, 1.36);
  const bodySizeScale = clamp(Number(raw?.typography?.bodySizeScale) || 1.0, 0.85, 1.2);
  const letterSpacingPx =
    Math.round(clamp(Number(raw?.typography?.letterSpacingPx) ?? -0.5, -2, 3.5) * 10) / 10;

  const typography: DesignTypographyDirective = {
    headingFont,
    bodyFont,
    headingWeight: normalizeFontWeight(headingFont, raw?.typography?.headingWeight, 700),
    bodyWeight: normalizeFontWeight(bodyFont, raw?.typography?.bodyWeight, 400),
    headingSizeScale,
    bodySizeScale,
    lineHeightScale: clamp(Number(raw?.typography?.lineHeightScale) || 1.16, 1.06, 1.45),
    letterSpacingPx,
    headingUppercase: Boolean(raw?.typography?.headingUppercase),
    textShadowStrength: clamp(
      Number(raw?.typography?.textShadowStrength) ?? (backdropSpec?.surfaceTone === 'light' ? 0 : 18),
      0,
      65
    ),
    hierarchyLabel:
      typeof raw?.typography?.hierarchyLabel === 'string' && raw.typography.hierarchyLabel.trim()
        ? raw.typography.hierarchyLabel.trim().slice(0, 48)
        : headingSizeScale >= 1.24
        ? 'Hierarquia Assimétrica Monumental'
        : 'Hierarquia Assimétrica Editorial',
    kerningNote:
      typeof raw?.typography?.kerningNote === 'string' && raw.typography.kerningNote.trim()
        ? raw.typography.kerningNote.trim().slice(0, 140)
        : `Escala ${Math.round(headingSizeScale * 100)}%/${Math.round(bodySizeScale * 100)}% · Kerning óptico ${letterSpacingPx > 0 ? `+${letterSpacingPx}` : letterSpacingPx}px`,
  };

  const colors = ensureAccessibleDesignColors(raw?.colors || {}, backdropSpec);

  const globalArchetype: DesignLayoutArchetype = VALID_LAYOUT_ARCHETYPES.includes(
    raw?.globalLayout?.layoutArchetype
  )
    ? raw.globalLayout.layoutArchetype
    : 'editorial_split';

  const globalShape: DesignShapeMotif = VALID_SHAPE_MOTIFS.includes(raw?.globalLayout?.shapeMotif)
    ? raw.globalLayout.shapeMotif
    : 'editorial_arch';

  const globalAnchor: DesignVerticalAnchor =
    raw?.globalLayout?.verticalAnchor === 'top' ||
    raw?.globalLayout?.verticalAnchor === 'bottom' ||
    raw?.globalLayout?.verticalAnchor === 'center'
      ? raw.globalLayout.verticalAnchor
      : 'center';

  const globalAlign: 'left' | 'center' | 'right' =
    raw?.globalLayout?.textAlign === 'center' ||
    raw?.globalLayout?.textAlign === 'right' ||
    raw?.globalLayout?.textAlign === 'left'
      ? raw.globalLayout.textAlign
      : 'left';

  const globalKickerStyle: DesignKickerStyle =
    raw?.globalLayout?.kickerStyle === 'accent_bar' ||
    raw?.globalLayout?.kickerStyle === 'editorial_badge' ||
    raw?.globalLayout?.kickerStyle === 'minimal_text'
      ? raw.globalLayout.kickerStyle
      : 'accent_bar';

  let backgroundMode: DesignBackgroundMode =
    raw?.backgroundMode === 'generative_art' ||
    raw?.backgroundMode === 'curated_photo' ||
    raw?.backgroundMode === 'keep_user_photo'
      ? raw.backgroundMode
      : 'curated_photo';

  if (hasUserUploadedPhoto && raw?.backgroundMode === 'keep_user_photo') {
    backgroundMode = 'keep_user_photo';
  } else if (!hasUserUploadedPhoto && backgroundMode === 'keep_user_photo') {
    backgroundMode = 'curated_photo';
  }

  const rawOverrides: any[] = Array.isArray(raw?.slideOverrides) ? raw.slideOverrides : [];
  const totalSlides = Math.max(1, slides.length);

  const slideOverrides: SlideDesignOverride[] = slides.map((slide, idx) => {
    const match =
      rawOverrides.find((o) => Number(o?.slideNumber) === slide.slideNumber) ||
      rawOverrides[idx] ||
      {};

    const isFirst = idx === 0;
    const isLast = idx === totalSlides - 1;

    const fallbackArchetype: DesignLayoutArchetype = isFirst
      ? 'magazine_cover'
      : isLast
      ? 'poster_center'
      : globalArchetype;

    const layoutArchetype: DesignLayoutArchetype = VALID_LAYOUT_ARCHETYPES.includes(
      match.layoutArchetype
    )
      ? match.layoutArchetype
      : fallbackArchetype;

    const shapeMotif: DesignShapeMotif = VALID_SHAPE_MOTIFS.includes(match.shapeMotif)
      ? match.shapeMotif
      : globalShape;

    const verticalAnchor: DesignVerticalAnchor =
      match.verticalAnchor === 'top' ||
      match.verticalAnchor === 'bottom' ||
      match.verticalAnchor === 'center'
        ? match.verticalAnchor
        : isFirst
        ? 'center'
        : globalAnchor;

    const textAlign: 'left' | 'center' | 'right' =
      match.textAlign === 'center' ||
      match.textAlign === 'right' ||
      match.textAlign === 'left'
        ? match.textAlign
        : layoutArchetype === 'poster_center'
        ? 'center'
        : globalAlign;

    const kickerStyle: DesignKickerStyle =
      match.kickerStyle === 'accent_bar' ||
      match.kickerStyle === 'editorial_badge' ||
      match.kickerStyle === 'minimal_text'
        ? match.kickerStyle
        : globalKickerStyle;

    const highlightPhrase =
      typeof match.highlightPhrase === 'string' && match.highlightPhrase.trim().length > 0
        ? match.highlightPhrase.trim().slice(0, 60)
        : extractDefaultHighlightPhrase(slide.headline);

    const accentColorOverride = isValidHexColor(match.accentColorOverride)
      ? match.accentColorOverride.trim().toUpperCase()
      : null;

    const backdropIdOverride: DesignBackdropId | null = VALID_BACKDROP_IDS.includes(
      match.backdropIdOverride
    )
      ? match.backdropIdOverride
      : null;

    return {
      slideNumber: slide.slideNumber,
      layoutArchetype,
      shapeMotif,
      verticalAnchor,
      textAlign,
      kickerStyle,
      highlightPhrase,
      headlineScaleMultiplier: clamp(
        Number(match.headlineScaleMultiplier) || (isFirst ? 1.06 : 1.0),
        0.85,
        1.2
      ),
      accentColorOverride,
      backdropIdOverride,
      visualPrompt:
        typeof match.visualPrompt === 'string' && match.visualPrompt.trim().length > 0
          ? match.visualPrompt.trim().slice(0, 260)
          : `Fundo temático "${backdropSpec?.name || THEME_CATEGORY_LABELS[detectedThemeCategory]}" alinhado à mensagem do slide.`,
      designRationale:
        typeof match.designRationale === 'string' && match.designRationale.trim().length > 0
          ? match.designRationale.trim().slice(0, 220)
          : `Composição ${DESIGN_LAYOUT_LABELS[layoutArchetype]} com contraste calibrado para ${THEME_CATEGORY_LABELS[detectedThemeCategory]}.`,
    };
  });

  const contrastRatio = getContrastRatio(colors.headingColor, colors.scrimColor);
  const detectedThemeLabel =
    typeof raw?.detectedThemeLabel === 'string' && raw.detectedThemeLabel.trim()
      ? raw.detectedThemeLabel.trim().slice(0, 70)
      : THEME_CATEGORY_LABELS[detectedThemeCategory];

  const surfaceTone = backdropSpec?.surfaceTone || 'dark';
  const luxuryAestheticCategory: LuxuryAestheticCategoryId = VALID_LUXURY_AESTHETICS.includes(
    raw?.luxuryAestheticCategory
  )
    ? raw.luxuryAestheticCategory
    : inferDefaultLuxuryAesthetic(detectedThemeCategory, surfaceTone);

  const luxurySpec = LUXURY_AESTHETIC_CATALOG[luxuryAestheticCategory];
  const premiumTextureFinish: PremiumTextureFinishId = VALID_TEXTURE_FINISHES.includes(
    raw?.premiumTextureFinish
  )
    ? raw.premiumTextureFinish
    : luxurySpec.defaultTexture;

  const textureSpec = PREMIUM_TEXTURE_CATALOG[premiumTextureFinish];
  const protectedPaletteId =
    typeof raw?.protectedPaletteId === 'string' && raw.protectedPaletteId.trim()
      ? raw.protectedPaletteId.trim().slice(0, 48)
      : null;

  return {
    artDirectionName:
      typeof raw?.artDirectionName === 'string' && raw.artDirectionName.trim()
        ? raw.artDirectionName.trim().slice(0, 90)
        : `Direção ${detectedThemeLabel}`,
    detectedThemeCategory,
    detectedThemeLabel,
    luxuryAestheticCategory,
    luxuryAestheticLabel: luxurySpec.label,
    premiumTextureFinish,
    premiumTextureLabel: textureSpec.label,
    protectedPaletteId,
    themeInsight:
      typeof raw?.themeInsight === 'string' && raw.themeInsight.trim()
        ? raw.themeInsight.trim().slice(0, 260)
        : `O Gemini identificou o universo "${detectedThemeLabel}" (${luxurySpec.label}) a partir do seu tema e selecionou fundos, texturas e tipografia coerentes com a proposta.`,
    recommendedOptions: normalizedOptions.slice(0, 5),
    specialtyFocus,
    trendReference:
      typeof raw?.trendReference === 'string' && raw.trendReference.trim()
        ? raw.trendReference.trim().slice(0, 90)
        : `${luxurySpec.label} · ${detectedThemeLabel}`,
    creativeConcept:
      typeof raw?.creativeConcept === 'string' && raw.creativeConcept.trim()
        ? raw.creativeConcept.trim().slice(0, 320)
        : `Sistema visual de luxo (${luxurySpec.label}) com acabamento ${textureSpec.label}, harmonizando imagem temática, tipografia em duas cores e contraste impecável.`,
    framingStrategy:
      typeof raw?.framingStrategy === 'string' && raw.framingStrategy.trim()
        ? raw.framingStrategy.trim().slice(0, 260)
        : 'Enquadramento editorial dinâmico entre capa de impacto, desenvolvimento escaneável e fechamento focado em ação.',
    contrastAuditNote:
      typeof raw?.contrastAuditNote === 'string' && raw.contrastAuditNote.trim()
        ? raw.contrastAuditNote.trim().slice(0, 220)
        : `Contraste validado em ${contrastRatio.toFixed(1)}:1 (WCAG AA+) para o tema ${detectedThemeLabel}.`,
    voiceScript:
      typeof raw?.voiceScript === 'string' && raw.voiceScript.trim()
        ? raw.voiceScript.trim().slice(0, 360)
        : `Direção de arte ${luxurySpec.label} criada para ${detectedThemeLabel}! Selecionei acabamento ${textureSpec.label}, fundo temático principal e mais 3 variações calibradas.`,
    backgroundMode,
    recommendedBackdropId,
    colors,
    typography,
    globalLayout: {
      layoutArchetype: globalArchetype,
      shapeMotif: globalShape,
      verticalAnchor: globalAnchor,
      textAlign: globalAlign,
      kickerStyle: globalKickerStyle,
    },
    slideOverrides,
    source: 'gemini',
  };
}

/**
 * Applies one of the 8 shielded exclusive studio palettes cleanly onto an active DesignCopilotPlan,
 * guaranteeing crisp WCAG AA+ contrast and keeping brand identity intact.
 */
export function applyProtectedPaletteToDesignPlan(
  plan: DesignCopilotPlan,
  palette: ColorPaletteSpec
): DesignCopilotPlan {
  const isLightBg = getContrastRatio('#000000', palette.bg) > 7;
  return {
    ...plan,
    protectedPaletteId: palette.id,
    colors: {
      ...plan.colors,
      bgColor: palette.bg,
      surfaceColor: palette.surface,
      headingColor: palette.text,
      highlightColor: palette.accent,
      bodyColor: palette.text,
      kickerColor: palette.accent,
      shapeColor: palette.accent,
      secondaryShapeColor: palette.muted,
      scrimColor: palette.bg,
      scrimOpacity: isLightBg ? 0.78 : 0.72,
    },
    typography: {
      ...plan.typography,
      textShadowStrength: isLightBg ? 0 : 18,
    },
  };
}

/**
 * Translates a DesignCopilotPlan into synchronized TypographySettings so the Typography Studio stays 100% aligned.
 */
export function buildTypographyFromDesignPlan(
  current: TypographySettings,
  plan: DesignCopilotPlan
): TypographySettings {
  return {
    ...current,
    headingFont: plan.typography.headingFont,
    bodyFont: plan.typography.bodyFont,
    headingWeight: plan.typography.headingWeight,
    bodyWeight: Math.max(500, plan.typography.bodyWeight),
    headingSizeScale: plan.typography.headingSizeScale,
    bodySizeScale: Math.max(1.08, plan.typography.bodySizeScale),
    lineHeightScale: plan.typography.lineHeightScale,
    letterSpacingPx: plan.typography.letterSpacingPx,
    textAlign: plan.globalLayout.textAlign,
    headingUppercase: plan.typography.headingUppercase,
    textShadowStrength: plan.typography.textShadowStrength,
    useCustomTextColors: true,
    useCustomBodyColor: true,
    headingColor: plan.colors.headingColor,
    bodyColor: plan.colors.bodyColor,
    accentColor: plan.colors.highlightColor,
    bodyEmphasisStyle: current.bodyEmphasisStyle || 'accent_bar',
    bodyHighlightColor: plan.colors.highlightColor,
    tonality: {
      ...current.tonality,
      hueShift: 0,
      saturation: 0,
      lightness: 0,
      warmth: 0,
      scrimOpacity: plan.colors.scrimOpacity,
    },
  };
}
