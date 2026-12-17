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

export type DesignNicheId =
  | 'auto'
  | 'tecnologia_saas'
  | 'saude_clinicas'
  | 'financas_investimentos'
  | 'direito_consultoria'
  | 'arquitetura_imoveis'
  | 'gastronomia_hospitalidade'
  | 'moda_beleza_luxo'
  | 'educacao_infoprodutos'
  | 'esporte_performance'
  | 'arte_cultura_eventos'
  | 'varejo_campanhas';

export type ArtMovementId =
  | 'auto'
  | 'suico_internacional'
  | 'editorial_museu'
  | 'ui_modular_saas'
  | 'poster_contemporaneo'
  | 'noir_cinematografico'
  | 'organico_artesanal'
  | 'pop_editorial_energia';

export type ColorHarmonyMode =
  | 'auto'
  | 'monocromatico_luxo'
  | 'complementar_editorial'
  | 'analogo_harmonico'
  | 'duotone_impacto'
  | 'triade_equilibrada';

export type SlideDesignTacticId =
  | 'capa_magnetica'
  | 'editorial_respiro'
  | 'poster_bold'
  | 'ui_modular'
  | 'cta_conversao';

export interface DesignDirectorConfig {
  nicheId: DesignNicheId;
  artMovementId: ArtMovementId;
  colorHarmonyMode: ColorHarmonyMode;
  surfacePreference: 'auto' | 'dark' | 'light';
  layoutVariety: 'coeso' | 'dinamico' | 'ousado';
}

export interface DesignConceptVariant {
  id: 'A' | 'B' | 'C';
  label: string;
  conceptName: string;
  rationale: string;
  artMovementId: ArtMovementId;
  luxuryAestheticCategory: LuxuryAestheticCategoryId;
  premiumTextureFinish: PremiumTextureFinishId;
  recommendedBackdropId: DesignBackdropId;
  colors: DesignColorSystem;
  typography: DesignTypographyDirective;
  globalLayout: {
    layoutArchetype: DesignLayoutArchetype;
    shapeMotif: DesignShapeMotif;
    verticalAnchor: DesignVerticalAnchor;
    textAlign: 'left' | 'center' | 'right';
    kickerStyle: DesignKickerStyle;
  };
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
  creativeNicheId?: DesignNicheId;
  artMovementId?: ArtMovementId;
  colorHarmonyMode?: ColorHarmonyMode;
  conceptVariants?: DesignConceptVariant[];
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

  const validNicheIds = DESIGN_NICHES.map((n) => n.id);
  const creativeNicheId: DesignNicheId = validNicheIds.includes(raw?.creativeNicheId)
    ? raw.creativeNicheId
    : inferDesignNicheFromText(`${briefingThemeText} ${slides.map((s) => s.headline).join(' ')}`);

  const validMovementIds = ART_MOVEMENTS.map((m) => m.id);
  const artMovementId: ArtMovementId = validMovementIds.includes(raw?.artMovementId)
    ? raw.artMovementId
    : getDesignNicheSpec(creativeNicheId).recommendedMovement;

  const validHarmonyIds = COLOR_HARMONY_MODES.map((h) => h.id);
  const colorHarmonyMode: ColorHarmonyMode = validHarmonyIds.includes(raw?.colorHarmonyMode)
    ? raw.colorHarmonyMode
    : 'complementar_editorial';

  const rawVariants: any[] = Array.isArray(raw?.conceptVariants) ? raw.conceptVariants : [];
  const variantIds: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];
  const normalizedVariants: DesignConceptVariant[] = [];

  for (let i = 0; i < Math.min(3, rawVariants.length); i++) {
    const v = rawVariants[i];
    if (!v || typeof v !== 'object') continue;
    const vBackdropId: DesignBackdropId = VALID_BACKDROP_IDS.includes(v.recommendedBackdropId)
      ? v.recommendedBackdropId
      : normalizedOptions[i]?.backdropId || recommendedBackdropId;
    const vBackdropSpec = getDesignBackdropSpec(vBackdropId);
    const vHeadingFont = normalizeFontFamily(v?.typography?.headingFont, headingFont);
    const vBodyFont = normalizeFontFamily(v?.typography?.bodyFont, bodyFont);
    const vHeadingScale = clamp(Number(v?.typography?.headingSizeScale) || headingSizeScale, 0.85, 1.36);
    const vBodyScale = clamp(Number(v?.typography?.bodySizeScale) || bodySizeScale, 0.85, 1.2);
    const vLetterSpacing =
      Math.round(clamp(Number(v?.typography?.letterSpacingPx) ?? letterSpacingPx, -2, 3.5) * 10) / 10;
    const vLuxury: LuxuryAestheticCategoryId = VALID_LUXURY_AESTHETICS.includes(v.luxuryAestheticCategory)
      ? v.luxuryAestheticCategory
      : luxuryAestheticCategory;
    const vTexture: PremiumTextureFinishId = VALID_TEXTURE_FINISHES.includes(v.premiumTextureFinish)
      ? v.premiumTextureFinish
      : LUXURY_AESTHETIC_CATALOG[vLuxury].defaultTexture;
    const vMovement: ArtMovementId = validMovementIds.includes(v.artMovementId)
      ? v.artMovementId
      : artMovementId;

    normalizedVariants.push({
      id: variantIds[i],
      label:
        typeof v.label === 'string' && v.label.trim()
          ? v.label.trim().slice(0, 48)
          : i === 0
          ? 'Conceito A · Assinatura Principal'
          : i === 1
          ? 'Conceito B · Contraste Ousado'
          : 'Conceito C · Atmosfera Alternativa',
      conceptName:
        typeof v.conceptName === 'string' && v.conceptName.trim()
          ? v.conceptName.trim().slice(0, 80)
          : `${ART_MOVEMENTS.find((m) => m.id === vMovement)?.label || 'Editorial'} · ${vBackdropSpec?.name || 'Arte'}`,
      rationale:
        typeof v.rationale === 'string' && v.rationale.trim()
          ? v.rationale.trim().slice(0, 220)
          : `Rota criativa com ${vHeadingFont} + ${vBodyFont} e acabamento ${PREMIUM_TEXTURE_CATALOG[vTexture].label}.`,
      artMovementId: vMovement,
      luxuryAestheticCategory: vLuxury,
      premiumTextureFinish: vTexture,
      recommendedBackdropId: vBackdropId,
      colors: ensureAccessibleDesignColors(v.colors || vBackdropSpec?.defaultPalette || colors, vBackdropSpec),
      typography: {
        headingFont: vHeadingFont,
        bodyFont: vBodyFont,
        headingWeight: normalizeFontWeight(vHeadingFont, v?.typography?.headingWeight, 700),
        bodyWeight: normalizeFontWeight(vBodyFont, v?.typography?.bodyWeight, 400),
        headingSizeScale: vHeadingScale,
        bodySizeScale: vBodyScale,
        lineHeightScale: clamp(Number(v?.typography?.lineHeightScale) || 1.16, 1.06, 1.45),
        letterSpacingPx: vLetterSpacing,
        headingUppercase: Boolean(v?.typography?.headingUppercase),
        textShadowStrength: clamp(
          Number(v?.typography?.textShadowStrength) ?? (vBackdropSpec?.surfaceTone === 'light' ? 0 : 18),
          0,
          65
        ),
        hierarchyLabel:
          typeof v?.typography?.hierarchyLabel === 'string' && v.typography.hierarchyLabel.trim()
            ? v.typography.hierarchyLabel.trim().slice(0, 48)
            : typography.hierarchyLabel,
        kerningNote:
          typeof v?.typography?.kerningNote === 'string' && v.typography.kerningNote.trim()
            ? v.typography.kerningNote.trim().slice(0, 140)
            : `Escala ${Math.round(vHeadingScale * 100)}%/${Math.round(vBodyScale * 100)}% · Kerning ${vLetterSpacing}px`,
      },
      globalLayout: {
        layoutArchetype: VALID_LAYOUT_ARCHETYPES.includes(v?.globalLayout?.layoutArchetype)
          ? v.globalLayout.layoutArchetype
          : globalArchetype,
        shapeMotif: VALID_SHAPE_MOTIFS.includes(v?.globalLayout?.shapeMotif)
          ? v.globalLayout.shapeMotif
          : globalShape,
        verticalAnchor:
          v?.globalLayout?.verticalAnchor === 'top' ||
          v?.globalLayout?.verticalAnchor === 'bottom' ||
          v?.globalLayout?.verticalAnchor === 'center'
            ? v.globalLayout.verticalAnchor
            : globalAnchor,
        textAlign:
          v?.globalLayout?.textAlign === 'center' ||
          v?.globalLayout?.textAlign === 'right' ||
          v?.globalLayout?.textAlign === 'left'
            ? v.globalLayout.textAlign
            : globalAlign,
        kickerStyle:
          v?.globalLayout?.kickerStyle === 'accent_bar' ||
          v?.globalLayout?.kickerStyle === 'editorial_badge' ||
          v?.globalLayout?.kickerStyle === 'minimal_text'
            ? v.globalLayout.kickerStyle
            : globalKickerStyle,
      },
    });
  }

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
    creativeNicheId,
    artMovementId,
    colorHarmonyMode,
    ...(normalizedVariants.length > 0 ? { conceptVariants: normalizedVariants } : {}),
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

// ============================================================================
// CHIEF CREATIVE DIRECTOR CATALOGS, HEURISTIC DESIGN AUDIT & DESIGN TOKENS
// ============================================================================

export interface DesignNicheSpec {
  id: DesignNicheId;
  label: string;
  visualCodes: string;
  recommendedFonts: string;
  recommendedAesthetic: LuxuryAestheticCategoryId;
  recommendedMovement: ArtMovementId;
  colorPsychology: string;
  avoidCliches: string;
}

export const DESIGN_NICHES: DesignNicheSpec[] = [
  {
    id: 'auto',
    label: 'Detecção Inteligente (Automático)',
    visualCodes: 'Lê tema, público e slides para sintetizar códigos visuais nativos do segmento.',
    recommendedFonts: 'Par de alto contraste adaptado ao setor (Display + Corpo limpo)',
    recommendedAesthetic: 'editorial_alto_contraste',
    recommendedMovement: 'editorial_museu',
    colorPsychology: 'Distribuição 60-30-10 coerente com a emoção central da mensagem.',
    avoidCliches: 'Evitar fundos genéricos desconectados do conteúdo real ou neon sem propósito.',
  },
  {
    id: 'tecnologia_saas',
    label: 'Tech, IA & SaaS',
    visualCodes: 'Grid modular preciso, superfícies escuras ou vidro-gelo limpo, hierarquia de produto digital e micro-estruturas geométricas.',
    recommendedFonts: 'Bricolage Grotesque ou Syne + Plus Jakarta Sans / Manrope',
    recommendedAesthetic: 'cromatico_impacto',
    recommendedMovement: 'ui_modular_saas',
    colorPsychology: 'Obsidiana/Ardósia + Ciano/Esmeralda/Índigo preciso transmitindo clareza técnica e inovação confiável.',
    avoidCliches: 'Evitar cérebros brilhantes caricatos, matriz verde estereotipada e poluição neon roxo/magenta.',
  },
  {
    id: 'saude_clinicas',
    label: 'Saúde, Medicina & Clínicas',
    visualCodes: 'Respiro luminoso, precisão clínica acolhedora, tipografia de alta legibilidade, tons minerais/sálvia/marfim/petróleo sereno.',
    recommendedFonts: 'Fraunces ou DM Serif Display + Plus Jakarta Sans / DM Sans',
    recommendedAesthetic: 'minimalismo_sofisticado',
    recommendedMovement: 'organico_artesanal',
    colorPsychology: 'Off-white mineral, sálvia, azul-petróleo suave e acentos sóbrios que comunicam confiança científica e empatia.',
    avoidCliches: 'Evitar vermelho alarmista excessivo, estética de panfleto de farmácia e fontes infantis.',
  },
  {
    id: 'financas_investimentos',
    label: 'Finanças, Wealth & B2B',
    visualCodes: 'Rigor editorial suíço, proporção arquitetônica, filetes finos, superfícies grafite/marinho/esmeralda-profundo e metálico discreto.',
    recommendedFonts: 'Bodoni Moda ou Cormorant Garamond + Manrope / Public Sans',
    recommendedAesthetic: 'luxo_nocturno_metalico',
    recommendedMovement: 'suico_internacional',
    colorPsychology: 'Marinho profundo, grafite, marfim e ouro-champanhe comunicam solidez patrimonial e clareza analítica.',
    avoidCliches: 'Evitar cifrões gigantes, gráficos de seta verde neon genéricos e promessas visuais sensacionalistas.',
  },
  {
    id: 'direito_consultoria',
    label: 'Direito, Advocacia & Executivo',
    visualCodes: 'Sobriedade de publicação institucional, margens amplas, serifa clássica de autoridade e ritmo calmo.',
    recommendedFonts: 'Playfair Display ou Cinzel + Plus Jakarta Sans / Source Serif 4',
    recommendedAesthetic: 'editorial_alto_contraste',
    recommendedMovement: 'editorial_museu',
    colorPsychology: 'Ébano, borgonha fechado, marfim-algodão e bronze sóbrio reforçam credibilidade e respeito normativo.',
    avoidCliches: 'Evitar martelos/balanças clichês, cores berrantes e estética promocional de varejo.',
  },
  {
    id: 'arquitetura_imoveis',
    label: 'Arquitetura, Interiores & Alto Padrão',
    visualCodes: 'Espaço negativo arquitetônico, composição assimétrica de galeria, texturas minerais (travertino, linho, concreto fino).',
    recommendedFonts: 'Cormorant Garamond ou Bodoni Moda + DM Sans / Outfit',
    recommendedAesthetic: 'minimalismo_sofisticado',
    recommendedMovement: 'editorial_museu',
    colorPsychology: 'Areia, travertino, carvão fosco e bronze quente evocam permanência, materialidade e sofisticação.',
    avoidCliches: 'Evitar caixas coloridas pesadas tampando a atmosfera espacial e selos promocionais agressivos.',
  },
  {
    id: 'gastronomia_hospitalidade',
    label: 'Gastronomia, Cafeterias & Hotelaria',
    visualCodes: 'Calor sensorial, iluminação natural lateral, texturas de papel algodão/linho e tipografia editorial convidativa.',
    recommendedFonts: 'Fraunces ou Playfair Display + DM Sans / Lora',
    recommendedAesthetic: 'organico_tatil_editorial',
    recommendedMovement: 'organico_artesanal',
    colorPsychology: 'Creme quente, espresso, terracota nobre, verde-oliva e âmbar despertam apetite e hospitalidade.',
    avoidCliches: 'Evitar azul frio sintético, brilho plástico artificial e fontes mecânicas sem calor.',
  },
  {
    id: 'moda_beleza_luxo',
    label: 'Moda, Beleza & Editorial de Luxo',
    visualCodes: 'Capa de revista de moda, contraste tipográfico dramático, kerning generoso em subtítulos e luxo silencioso.',
    recommendedFonts: 'Bodoni Moda ou Italiana + Plus Jakarta Sans / Manrope',
    recommendedAesthetic: 'minimalismo_sofisticado',
    recommendedMovement: 'editorial_museu',
    colorPsychology: 'Preto galeria, champanhe, rosé seco, marfim e prata acetinada destacam desejo e assinatura autoral.',
    avoidCliches: 'Evitar rosa chiclete saturado, excesso de ornamentos e fontes cursivas ilegíveis no mobile.',
  },
  {
    id: 'educacao_infoprodutos',
    label: 'Educação, Mentorias & Livros',
    visualCodes: 'Clareza didática de alta escaneabilidade, blocos numerados limpos, contraste confortável para leitura sequencial.',
    recommendedFonts: 'Bricolage Grotesque ou Playfair Display + Plus Jakarta Sans',
    recommendedAesthetic: 'editorial_alto_contraste',
    recommendedMovement: 'suico_internacional',
    colorPsychology: 'Papel quente ou índigo escuro + destaque âmbar/cobalto focado na retenção de aprendizado.',
    avoidCliches: 'Evitar paredes densas de texto sem hierarquia e visuais caricatos de sala de aula.',
  },
  {
    id: 'esporte_performance',
    label: 'Esporte, Fitness & Alta Performance',
    visualCodes: 'Tipografia condensada cinética, faixas diagonais, alto contraste atlético e energia de pôster esportivo.',
    recommendedFonts: 'Oswald ou Barlow Condensed / Antonio + Plus Jakarta Sans / Manrope',
    recommendedAesthetic: 'cromatico_impacto',
    recommendedMovement: 'poster_contemporaneo',
    colorPsychology: 'Carvão/asfalto, branco puro e acento laranja/limão/cobalto expressam tração, ritmo e disciplina.',
    avoidCliches: 'Evitar excesso de filtros escuros que matam a leitura e fontes finas frágeis.',
  },
  {
    id: 'arte_cultura_eventos',
    label: 'Arte, Cultura, Música & Eventos',
    visualCodes: 'Estética de cartaz de exposição e festival, ritmo assimétrico expressivo, luz dramática e identidade memorável.',
    recommendedFonts: 'Syne ou Fraunces / Playfair Display + DM Sans / Manrope',
    recommendedAesthetic: 'luxo_nocturno_metalico',
    recommendedMovement: 'noir_cinematografico',
    colorPsychology: 'Palco noturno, safira, ameixa, dourado ou marfim de museu criam senso de ocasião única.',
    avoidCliches: 'Evitar panfletos lotados de fontes diferentes e falta de ponto focal único.',
  },
  {
    id: 'varejo_campanhas',
    label: 'Varejo, E-commerce & Campanhas',
    visualCodes: 'Hierarquia de oferta cristalina, contraste instantâneo para parada de scroll e enquadramento focado no benefício.',
    recommendedFonts: 'Outfit ou Oswald / Bricolage Grotesque + Plus Jakarta Sans',
    recommendedAesthetic: 'cromatico_impacto',
    recommendedMovement: 'pop_editorial_energia',
    colorPsychology: 'Fundo de alto contraste com acento de conversão concentrado nos 10% críticos (oferta/CTA).',
    avoidCliches: 'Evitar aparência amadora de encarte lotado; manter elegância mesmo em ofertas agressivas.',
  },
];

export interface ArtMovementSpec {
  id: ArtMovementId;
  label: string;
  philosophy: string;
  preferredArchetypes: DesignLayoutArchetype[];
  preferredMotifs: DesignShapeMotif[];
}

export const ART_MOVEMENTS: ArtMovementSpec[] = [
  {
    id: 'auto',
    label: 'Automático (Direção Adaptativa)',
    philosophy: 'Seleciona o movimento artístico ideal conforme nicho, tema e emoção do roteiro.',
    preferredArchetypes: ['magazine_cover', 'editorial_split', 'swiss_band', 'poster_center'],
    preferredMotifs: ['clean_swiss_rules', 'editorial_arch', 'corner_brackets'],
  },
  {
    id: 'suico_internacional',
    label: 'Suíço Internacional & Bauhaus',
    philosophy: 'Grid matemático rigoroso, assimetria funcional, filetes finos e clareza tipográfica absoluta.',
    preferredArchetypes: ['swiss_band', 'editorial_split', 'asymmetric_bottom'],
    preferredMotifs: ['clean_swiss_rules', 'geometric_blocks', 'corner_brackets'],
  },
  {
    id: 'editorial_museu',
    label: 'Editorial de Revista & Museu',
    philosophy: 'Luxo silencioso, amplo espaço negativo, contraste serifa/sans refinado e ritmo de publicação impressa.',
    preferredArchetypes: ['magazine_cover', 'editorial_split', 'asymmetric_bottom'],
    preferredMotifs: ['editorial_arch', 'clean_swiss_rules', 'corner_brackets'],
  },
  {
    id: 'ui_modular_saas',
    label: 'UI/UX Modular & Bento Web',
    philosophy: 'Precisão de interface contemporânea, superfícies em camadas limpas, contraste WCAG rigoroso e ritmo modular.',
    preferredArchetypes: ['framed_card', 'editorial_split', 'swiss_band'],
    preferredMotifs: ['corner_brackets', 'geometric_blocks', 'clean_swiss_rules'],
  },
  {
    id: 'poster_contemporaneo',
    label: 'Pôster Gráfico Contemporâneo',
    philosophy: 'Tipografia como protagonista monumental, impacto instantâneo em 2 segundos e geometria de alta tensão.',
    preferredArchetypes: ['poster_center', 'magazine_cover', 'swiss_band'],
    preferredMotifs: ['diagonal_ribbon', 'geometric_blocks', 'concentric_rings'],
  },
  {
    id: 'noir_cinematografico',
    label: 'Noir de Estúdio & Metálico',
    philosophy: 'Atmosfera profunda, luz direcional dramática, acentos ouro/champanhe/platina e sofisticação noturna.',
    preferredArchetypes: ['magazine_cover', 'asymmetric_bottom', 'poster_center'],
    preferredMotifs: ['floating_orbs', 'editorial_arch', 'concentric_rings'],
  },
  {
    id: 'organico_artesanal',
    label: 'Orgânico Tátil & Botânico',
    philosophy: 'Texturas de papel algodão, linho e papiro, tons minerais/terrosos e elegância acolhedora.',
    preferredArchetypes: ['editorial_split', 'framed_card', 'magazine_cover'],
    preferredMotifs: ['editorial_arch', 'clean_swiss_rules', 'floating_orbs'],
  },
  {
    id: 'pop_editorial_energia',
    label: 'Pop Editorial & Alta Energia',
    philosophy: 'Contraste cromático magnético, ritmo vibrante para campanhas sociais e conversão imediata.',
    preferredArchetypes: ['poster_center', 'swiss_band', 'framed_card'],
    preferredMotifs: ['diagonal_ribbon', 'geometric_blocks', 'floating_orbs'],
  },
];

export interface ColorHarmonySpec {
  id: ColorHarmonyMode;
  label: string;
  rule: string;
}

export const COLOR_HARMONY_MODES: ColorHarmonySpec[] = [
  {
    id: 'auto',
    label: 'Automática (60-30-10)',
    rule: 'Equilibra 60% fundo dominante, 30% superfície estrutural e 10% acento de foco.',
  },
  {
    id: 'monocromatico_luxo',
    label: 'Monocromático Sofisticado',
    rule: 'Variações sutis de luminância na mesma família cromática com contraste tipográfico cirúrgico.',
  },
  {
    id: 'complementar_editorial',
    label: 'Complementar Editorial',
    rule: 'Fundo neutro/profundo contraposto por um acento oposto no círculo cromático para máxima retenção.',
  },
  {
    id: 'analogo_harmonico',
    label: 'Análogo Harmônico',
    rule: 'Cores vizinhas de temperatura coerente que produzem atmosfera fluida de galeria.',
  },
  {
    id: 'duotone_impacto',
    label: 'Duotone de Pôster',
    rule: 'Dois polos de contraste extremo que criam assinatura visual instantânea no feed.',
  },
  {
    id: 'triade_equilibrada',
    label: 'Tríade Equilibrada',
    rule: 'Base neutra com dois acentos secundários equilibrados para energia sem ruído visual.',
  },
];

export const SLIDE_DESIGN_TACTICS: Array<{
  id: SlideDesignTacticId;
  label: string;
  description: string;
}> = [
  {
    id: 'capa_magnetica',
    label: 'Capa Magnética',
    description: 'Escala monumental, foco central/editorial e parada de scroll imediata.',
  },
  {
    id: 'editorial_respiro',
    label: 'Respiro Editorial',
    description: 'Assimetria limpa com espaço negativo generoso e leitura de revista.',
  },
  {
    id: 'poster_bold',
    label: 'Pôster de Impacto',
    description: 'Composição central forte e destaque tipográfico dramático.',
  },
  {
    id: 'ui_modular',
    label: 'Cartão Modular UI',
    description: 'Enquadramento em cartão estruturado para dados, listas e frameworks.',
  },
  {
    id: 'cta_conversao',
    label: 'Fechamento & CTA',
    description: 'Foco absoluto na ação final com moldura limpa e contraste elevado.',
  },
];

export const DEFAULT_DESIGN_DIRECTOR_CONFIG: DesignDirectorConfig = {
  nicheId: 'auto',
  artMovementId: 'auto',
  colorHarmonyMode: 'auto',
  surfacePreference: 'auto',
  layoutVariety: 'dinamico',
};

export function getDesignNicheSpec(id?: DesignNicheId | null): DesignNicheSpec {
  return DESIGN_NICHES.find((n) => n.id === id) || DESIGN_NICHES[0];
}

export function getArtMovementSpec(id?: ArtMovementId | null): ArtMovementSpec {
  return ART_MOVEMENTS.find((m) => m.id === id) || ART_MOVEMENTS[0];
}

export function getColorHarmonySpec(id?: ColorHarmonyMode | null): ColorHarmonySpec {
  return COLOR_HARMONY_MODES.find((h) => h.id === id) || COLOR_HARMONY_MODES[0];
}

export function inferDesignNicheFromText(text: string): DesignNicheId {
  const norm = (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/\b(medic|saude|clinic|nutri|psicolog|odonto|terapia|bem-estar|paciente|exame)\b/.test(norm)) {
    return 'saude_clinicas';
  }
  if (/\b(financ|invest|patrimoni|acao|acoes|bolsa|renda|credito|banco|fintech|imposto|contabil)\b/.test(norm)) {
    return 'financas_investimentos';
  }
  if (/\b(direito|advog|juridic|oab|contrato|processo|tribunal|consultoria empresarial)\b/.test(norm)) {
    return 'direito_consultoria';
  }
  if (/\b(arquitet|interior|imovel|imoveis|decor|apartamento|construtora|paisagismo)\b/.test(norm)) {
    return 'arquitetura_imoveis';
  }
  if (/\b(gastronom|restaurante|cafe|cafeteria|chef|receita|vinho|padaria|hotel|culinaria)\b/.test(norm)) {
    return 'gastronomia_hospitalidade';
  }
  if (/\b(moda|beleza|skincare|estetica|perfume|joia|luxo|colecao|editorial de moda)\b/.test(norm)) {
    return 'moda_beleza_luxo';
  }
  if (/\b(treino|fitness|esporte|academia|corrida|musculacao|atleta|performance fisica)\b/.test(norm)) {
    return 'esporte_performance';
  }
  if (/\b(curso|aula|mentoria|livro|ebook|e-book|escola|professor|estudo|aprenda)\b/.test(norm)) {
    return 'educacao_infoprodutos';
  }
  if (/\b(evento|congresso|show|festival|arte|exposicao|museu|musica|casamento|aniversario)\b/.test(norm)) {
    return 'arte_cultura_eventos';
  }
  if (/\b(black friday|desconto|oferta|loja|ecommerce|e-commerce|varejo|cupom|promocao)\b/.test(norm)) {
    return 'varejo_campanhas';
  }
  if (/\b(ia|inteligencia artificial|app|aplicativo|saas|software|startup|codigo|tech|automacao)\b/.test(norm)) {
    return 'tecnologia_saas';
  }
  return 'auto';
}

/**
 * Applies one of the A/B/C creative concept variants cleanly onto the active DesignCopilotPlan,
 * updating aesthetic, texture, backdrop, accessible colors, typography, and slide rhythm.
 */
export function applyConceptVariantToDesignPlan(
  plan: DesignCopilotPlan,
  variant: DesignConceptVariant
): DesignCopilotPlan {
  const luxurySpec = LUXURY_AESTHETIC_CATALOG[variant.luxuryAestheticCategory];
  const textureSpec = PREMIUM_TEXTURE_CATALOG[variant.premiumTextureFinish];
  const backdropSpec = getDesignBackdropSpec(variant.recommendedBackdropId);
  const safeColors = ensureAccessibleDesignColors(variant.colors, backdropSpec);
  const contrastRatio = getContrastRatio(safeColors.headingColor, safeColors.scrimColor);
  const movementSpec = getArtMovementSpec(variant.artMovementId);

  const total = plan.slideOverrides.length;
  const updatedOverrides = plan.slideOverrides.map((ov, idx) => {
    const isFirst = idx === 0;
    const isLast = total > 1 && idx === total - 1;
    const archCycle = movementSpec.preferredArchetypes;
    const motifCycle = movementSpec.preferredMotifs;
    return {
      ...ov,
      layoutArchetype: isFirst
        ? 'magazine_cover'
        : isLast
        ? 'poster_center'
        : archCycle[idx % archCycle.length] || variant.globalLayout.layoutArchetype,
      shapeMotif: motifCycle[idx % motifCycle.length] || variant.globalLayout.shapeMotif,
      textAlign: isLast ? 'center' : variant.globalLayout.textAlign,
      kickerStyle: variant.globalLayout.kickerStyle,
      backdropIdOverride: null,
    };
  });

  return {
    ...plan,
    artDirectionName: variant.conceptName,
    artMovementId: variant.artMovementId,
    luxuryAestheticCategory: variant.luxuryAestheticCategory,
    luxuryAestheticLabel: luxurySpec.label,
    premiumTextureFinish: variant.premiumTextureFinish,
    premiumTextureLabel: textureSpec.label,
    protectedPaletteId: null,
    recommendedBackdropId: variant.recommendedBackdropId,
    backgroundMode: plan.backgroundMode === 'keep_user_photo' ? 'keep_user_photo' : 'curated_photo',
    colors: safeColors,
    typography: variant.typography,
    globalLayout: variant.globalLayout,
    slideOverrides: updatedOverrides,
    contrastAuditNote: `Conceito ${variant.id} aplicado · Contraste ${contrastRatio.toFixed(1)}:1 (WCAG ${
      contrastRatio >= 7 ? 'AAA' : 'AA+'
    }).`,
  };
}

export interface DesignHeuristicIssue {
  id: string;
  dimension: 'contraste' | 'tipografia' | 'ritmo' | 'destaque' | 'formato';
  severity: 'alta' | 'media' | 'leve';
  title: string;
  recommendation: string;
  autoFixable: boolean;
}

export interface DesignHeuristicAuditReport {
  score: number; // 0..100
  wcagHeadingRatio: number;
  wcagBodyRatio: number;
  wcagHighlightRatio: number;
  passesWcagAA: boolean;
  rhythmDiversityCount: number;
  issues: DesignHeuristicIssue[];
  autoFixableCount: number;
}

/**
 * Deterministic, zero-latency heuristic design auditor (WCAG 2.1 + Typographic Hierarchy + Gestalt Rhythm + Format Orientation).
 */
export function auditDesignPlanHeuristics(
  plan: DesignCopilotPlan,
  slides: SlideItem[],
  imageFormat: ImageFormatId = 'feed_portrait'
): DesignHeuristicAuditReport {
  const issues: DesignHeuristicIssue[] = [];
  const wcagHeadingRatio = getContrastRatio(plan.colors.headingColor, plan.colors.scrimColor);
  const wcagBodyRatio = getContrastRatio(plan.colors.bodyColor, plan.colors.scrimColor);
  const wcagHighlightRatio = getContrastRatio(plan.colors.highlightColor, plan.colors.scrimColor);

  // 1. WCAG 2.1 Contrast
  if (wcagHeadingRatio < 4.5) {
    issues.push({
      id: 'wcag-heading',
      dimension: 'contraste',
      severity: 'alta',
      title: `Contraste do título baixo (${wcagHeadingRatio.toFixed(1)}:1)`,
      recommendation: 'Eleve o contraste do título contra o fundo/scrim para no mínimo 4.8:1 (WCAG AA+).',
      autoFixable: true,
    });
  }
  if (wcagBodyRatio < 4.5) {
    issues.push({
      id: 'wcag-body',
      dimension: 'contraste',
      severity: 'alta',
      title: `Contraste do texto de apoio baixo (${wcagBodyRatio.toFixed(1)}:1)`,
      recommendation: 'Ajuste a cor do texto de apoio para garantir leitura confortável >= 4.5:1 no mobile.',
      autoFixable: true,
    });
  }
  if (wcagHighlightRatio < 3.2) {
    issues.push({
      id: 'wcag-highlight',
      dimension: 'contraste',
      severity: 'media',
      title: `Cor de destaque pouco legível (${wcagHighlightRatio.toFixed(1)}:1)`,
      recommendation: 'Calibre a cor de destaque para >= 3.5:1 garantindo ênfase sem sacrificar legibilidade.',
      autoFixable: true,
    });
  }

  // 2. Typographic Hierarchy & Kerning
  const scaleRatio = plan.typography.headingSizeScale / Math.max(0.7, plan.typography.bodySizeScale);
  if (scaleRatio < 1.12) {
    issues.push({
      id: 'typo-hierarchy',
      dimension: 'tipografia',
      severity: 'media',
      title: `Hierarquia tipográfica comprimida (${scaleRatio.toFixed(2)}×)`,
      recommendation: 'Aumente o contraste entre título e corpo (razão >= 1.15×) para leitura imediata.',
      autoFixable: true,
    });
  }
  if (plan.typography.headingUppercase && plan.typography.letterSpacingPx < -0.4) {
    issues.push({
      id: 'typo-uppercase-kerning',
      dimension: 'tipografia',
      severity: 'leve',
      title: 'Caixa alta com kerning excessivamente fechado',
      recommendation: 'Em títulos em CAIXA ALTA, use kerning >= 0px para evitar colisões entre letras.',
      autoFixable: true,
    });
  }

  // 3. Visual Rhythm & Composition Diversity
  const uniqueArchetypes = new Set(plan.slideOverrides.map((o) => o.layoutArchetype));
  const rhythmDiversityCount = uniqueArchetypes.size;
  if (plan.slideOverrides.length >= 3 && rhythmDiversityCount < 2) {
    issues.push({
      id: 'rhythm-monotony',
      dimension: 'ritmo',
      severity: 'media',
      title: 'Composição monótona (todos os slides com o mesmo enquadramento)',
      recommendation: 'Alterne entre capa editorial, desenvolvimento assimétrico/modular e fechamento centralizado.',
      autoFixable: true,
    });
  }

  // 4. Highlight Phrase Alignment
  let brokenHighlights = 0;
  for (const ov of plan.slideOverrides) {
    const slide = slides.find((s) => s.slideNumber === ov.slideNumber);
    if (!slide) continue;
    const tokens = tokenizeHeadlineWithHighlight(slide.headline, ov.highlightPhrase);
    const highlightedCount = tokens.filter((t) => t.highlighted).length;
    if (tokens.length >= 3 && (highlightedCount === 0 || highlightedCount > Math.ceil(tokens.length * 0.6))) {
      brokenHighlights += 1;
    }
  }
  if (brokenHighlights > 0) {
    issues.push({
      id: 'highlight-mismatch',
      dimension: 'destaque',
      severity: 'leve',
      title: `${brokenHighlights} slide(s) com destaque tipográfico desalinhado do título`,
      recommendation: 'Destaque 1 a 3 palavras exatas do título para concentrar a atenção sem excesso.',
      autoFixable: true,
    });
  }

  // 5. Orientation & Format Compatibility
  const activeBackdrop = getDesignBackdropSpec(plan.recommendedBackdropId);
  const isLandscapeFormat =
    imageFormat === 'google_site_wide' || imageFormat === 'google_discover_landscape';
  const isVerticalFormat =
    imageFormat === 'feed_portrait' ||
    imageFormat === 'stories_vertical' ||
    imageFormat === 'pinterest_pin';

  if (activeBackdrop && plan.backgroundMode === 'curated_photo') {
    if (isVerticalFormat && activeBackdrop.orientation === 'horizontal') {
      issues.push({
        id: 'format-orientation-mismatch',
        dimension: 'formato',
        severity: 'media',
        title: `Fundo horizontal ("${activeBackdrop.name}") em formato vertical`,
        recommendation: 'Troque para um fundo vertical ou versátil para evitar cortes agressivos nas bordas.',
        autoFixable: true,
      });
    } else if (isLandscapeFormat && activeBackdrop.orientation === 'vertical') {
      issues.push({
        id: 'format-orientation-mismatch',
        dimension: 'formato',
        severity: 'media',
        title: `Fundo vertical ("${activeBackdrop.name}") em formato horizontal`,
        recommendation: 'Use um fundo panorâmico ou versátil para preservar a proporção widescreen.',
        autoFixable: true,
      });
    }
  }

  const penalty = issues.reduce(
    (sum, issue) => sum + (issue.severity === 'alta' ? 22 : issue.severity === 'media' ? 12 : 6),
    0
  );
  const score = Math.max(35, Math.min(100, 100 - penalty));

  return {
    score,
    wcagHeadingRatio,
    wcagBodyRatio,
    wcagHighlightRatio,
    passesWcagAA: wcagHeadingRatio >= 4.5 && wcagBodyRatio >= 4.5,
    rhythmDiversityCount,
    issues,
    autoFixableCount: issues.filter((i) => i.autoFixable).length,
  };
}

/**
 * Deterministic 1-click heuristic fixer: repairs WCAG contrast, typographic hierarchy,
 * visual rhythm diversity, highlight alignment, and backdrop orientation compatibility.
 */
export function autoFixDesignPlanHeuristics(
  plan: DesignCopilotPlan,
  slides: SlideItem[],
  imageFormat: ImageFormatId = 'feed_portrait'
): DesignCopilotPlan {
  let nextBackdropId = plan.recommendedBackdropId;
  const activeBackdrop = getDesignBackdropSpec(nextBackdropId);
  const isLandscapeFormat =
    imageFormat === 'google_site_wide' || imageFormat === 'google_discover_landscape';
  const isVerticalFormat =
    imageFormat === 'feed_portrait' ||
    imageFormat === 'stories_vertical' ||
    imageFormat === 'pinterest_pin';

  if (
    activeBackdrop &&
    plan.backgroundMode === 'curated_photo' &&
    ((isVerticalFormat && activeBackdrop.orientation === 'horizontal') ||
      (isLandscapeFormat && activeBackdrop.orientation === 'vertical'))
  ) {
    nextBackdropId = getRecommendedBackdropForThemeAndFormat(plan.detectedThemeCategory, imageFormat);
  }

  const nextBackdropSpec = getDesignBackdropSpec(nextBackdropId);
  const fixedColors = ensureAccessibleDesignColors(plan.colors, nextBackdropSpec);

  // Fix typographic hierarchy & kerning
  const nextBodyScale = clamp(plan.typography.bodySizeScale, 0.92, 1.06);
  const nextHeadingScale = Math.max(plan.typography.headingSizeScale, Number((nextBodyScale * 1.18).toFixed(2)));
  const nextLetterSpacing =
    plan.typography.headingUppercase && plan.typography.letterSpacingPx < 0
      ? 0.6
      : plan.typography.letterSpacingPx;

  const movementSpec = getArtMovementSpec(plan.artMovementId);
  const uniqueArchetypes = new Set(plan.slideOverrides.map((o) => o.layoutArchetype));
  const needsRhythmVariety = plan.slideOverrides.length >= 3 && uniqueArchetypes.size < 2;

  const fixedOverrides = plan.slideOverrides.map((ov, idx) => {
    const slide = slides.find((s) => s.slideNumber === ov.slideNumber);
    const isFirst = idx === 0;
    const isLast = plan.slideOverrides.length > 1 && idx === plan.slideOverrides.length - 1;

    let nextHighlight = ov.highlightPhrase;
    if (slide) {
      const tokens = tokenizeHeadlineWithHighlight(slide.headline, ov.highlightPhrase);
      const count = tokens.filter((t) => t.highlighted).length;
      if (tokens.length >= 3 && (count === 0 || count > Math.ceil(tokens.length * 0.6))) {
        nextHighlight = extractDefaultHighlightPhrase(slide.headline);
      }
    }

    const nextArchetype = needsRhythmVariety
      ? isFirst
        ? 'magazine_cover'
        : isLast
        ? 'poster_center'
        : movementSpec.preferredArchetypes[idx % movementSpec.preferredArchetypes.length] || 'editorial_split'
      : ov.layoutArchetype;

    return {
      ...ov,
      layoutArchetype: nextArchetype,
      highlightPhrase: nextHighlight,
    };
  });

  const contrastRatio = getContrastRatio(fixedColors.headingColor, fixedColors.scrimColor);

  return {
    ...plan,
    recommendedBackdropId: nextBackdropId,
    colors: fixedColors,
    typography: {
      ...plan.typography,
      headingSizeScale: clamp(nextHeadingScale, 0.85, 1.36),
      bodySizeScale: nextBodyScale,
      letterSpacingPx: nextLetterSpacing,
    },
    slideOverrides: fixedOverrides,
    contrastAuditNote: `Heurística calibrada automaticamente · Contraste ${contrastRatio.toFixed(1)}:1 (WCAG ${
      contrastRatio >= 7 ? 'AAA' : 'AA+'
    }).`,
  };
}

/**
 * Generates copy-ready CSS Design Tokens from the active DesignCopilotPlan so the visual identity
 * can be reused across websites, landing pages, apps, and Figma systems.
 */
export function exportDesignPlanTokensCss(plan: DesignCopilotPlan): string {
  const ratio = getContrastRatio(plan.colors.headingColor, plan.colors.scrimColor);
  return [
    `/* Design Tokens — ${plan.artDirectionName} (${plan.luxuryAestheticLabel}) */`,
    `/* Contraste WCAG Título/Fundo: ${ratio.toFixed(1)}:1 · Acabamento: ${plan.premiumTextureLabel} */`,
    `:root {`,
    `  --color-bg: ${plan.colors.bgColor};`,
    `  --color-surface: ${plan.colors.surfaceColor};`,
    `  --color-heading: ${plan.colors.headingColor};`,
    `  --color-body: ${plan.colors.bodyColor};`,
    `  --color-highlight: ${plan.colors.highlightColor};`,
    `  --color-kicker: ${plan.colors.kickerColor};`,
    `  --color-shape-primary: ${plan.colors.shapeColor};`,
    `  --color-shape-secondary: ${plan.colors.secondaryShapeColor};`,
    `  --color-scrim: ${plan.colors.scrimColor};`,
    `  --scrim-opacity: ${plan.colors.scrimOpacity.toFixed(2)};`,
    `  --font-display: '${plan.typography.headingFont}', serif;`,
    `  --font-body: '${plan.typography.bodyFont}', sans-serif;`,
    `  --font-weight-display: ${plan.typography.headingWeight};`,
    `  --font-weight-body: ${plan.typography.bodyWeight};`,
    `  --scale-display: ${plan.typography.headingSizeScale};`,
    `  --scale-body: ${plan.typography.bodySizeScale};`,
    `  --line-height-display: ${plan.typography.lineHeightScale};`,
    `  --letter-spacing-display: ${plan.typography.letterSpacingPx}px;`,
    `}`,
  ].join('\n');
}

