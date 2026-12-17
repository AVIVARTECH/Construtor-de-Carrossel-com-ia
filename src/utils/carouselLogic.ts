import type { SlideTextPlacement } from './textPlacementLogic';
import type { SlideQrCodeConfig } from './qrCodeLogic';

export type PlatformId =
  | 'instagram'
  | 'whatsapp'
  | 'tiktok'
  | 'youtube'
  | 'linkedin'
  | 'pinterest'
  | 'google'
  | 'facebook'
  | 'threads'
  | 'x_twitter'
  | 'website';

export type ImageFormatId =
  | 'feed_portrait'
  | 'stories_vertical'
  | 'square'
  | 'pinterest_pin'
  | 'google_site_wide'
  | 'google_discover_landscape';

export type VisualStyleId =
  | 'editorial_dark'
  | 'minimal_clean'
  | 'bold_statement'
  | 'glass_modern'
  | 'magazine_serif'
  | 'studio_blueprint'
  | 'luxury_minimal_quiet'
  | 'high_contrast_monolith'
  | 'chromatic_luxury_atelier';

export type ScriptModelId =
  | 'aida_conversion'
  | 'storytelling_hero'
  | 'step_by_step_tutorial'
  | 'myth_vs_truth'
  | 'listicle_authority'
  | 'problem_agitate_solve';

export type BriefingFieldId =
  | 'theme'
  | 'platform'
  | 'objective'
  | 'slideCount'
  | 'tone'
  | 'targetAudience'
  | 'cta'
  | 'profileHandle'
  | 'imageFormat'
  | 'visualStyle'
  | 'scriptModel'
  | 'backgroundImage'
  | 'colorPalette';

export interface PlatformSpec {
  id: PlatformId;
  name: string;
  category: 'Social Principal' | 'Mensageria & Vídeo' | 'Busca & Descoberta' | 'Web & Microblog';
  recommendedFormat: ImageFormatId;
  recommendedSlides: number;
  description: string;
  audienceTip: string;
}

export interface ImageFormatSpec {
  id: ImageFormatId;
  name: string;
  ratioLabel: string;
  width: number;
  height: number;
  aspectCss: string;
  bestFor: string;
  platforms: PlatformId[];
}

export interface VisualStyleSpec {
  id: VisualStyleId;
  name: string;
  description: string;
  scrimOpacity: number;
  accentLayout:
    | 'editorial'
    | 'minimal'
    | 'bold'
    | 'glass'
    | 'serif'
    | 'blueprint'
    | 'luxury_minimal'
    | 'high_contrast'
    | 'chromatic_luxury';
}

export interface ScriptModelSpec {
  id: ScriptModelId;
  name: string;
  description: string;
  structureHint: string;
}

export interface ColorPaletteSpec {
  id: string;
  name: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
}

export interface CarouselBriefing {
  theme: string;
  platform: PlatformId;
  objective: string;
  slideCount: number;
  tone: string;
  targetAudience: string;
  cta: string;
  profileHandle: string;
  imageFormat: ImageFormatId;
  visualStyle: VisualStyleId;
  overlayTextOnImage: boolean;
  scriptModel: ScriptModelId;
  paletteId: string;
  customColors: {
    bg: string;
    text: string;
    accent: string;
  };
  globalBackgroundImageDataUrl: string | null;
  globalBackgroundImageName: string | null;
}

export interface SlideItem {
  id: string;
  slideNumber: number;
  kicker: string;
  headline: string;
  body: string;
  visualPrompt: string;
  designTip: string;
  customImageDataUrl?: string | null;
  customImageName?: string | null;
  textPlacement?: SlideTextPlacement;
  ctaQrCode?: SlideQrCodeConfig;
}

export interface GeneratedCarouselResult {
  title: string;
  slides: SlideItem[];
  caption: string;
  hashtags: string[];
  mentorSummary: string;
  voiceIntroScript: string;
}

export interface FieldCopilotGuide {
  fieldId: BriefingFieldId;
  fieldLabel: string;
  mentorTitle: string;
  voiceExplanation: string;
  proTip: string;
  suggestions: Array<{
    label: string;
    value: string;
    reason: string;
  }>;
}

export const PLATFORMS: PlatformSpec[] = [
  {
    id: 'instagram',
    name: 'Instagram (Feed, Carrossel & Stories)',
    category: 'Social Principal',
    recommendedFormat: 'feed_portrait',
    recommendedSlides: 7,
    description: 'Carrosséis de alta retenção no Feed (4:5) ou sequências verticais nos Stories (9:16).',
    audienceTip: 'O primeiro slide decide 80% do alcance; o segundo slide gera o segundo envio pelo algoritmo.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp (Status, Canais & Grupos VIP)',
    category: 'Mensageria & Vídeo',
    recommendedFormat: 'stories_vertical',
    recommendedSlides: 5,
    description: 'Sequências visuais rápidas para Status do WhatsApp (9:16) ou cards quadrados para transmissão.',
    audienceTip: 'Textos diretos e fontes grandes garantem leitura instantânea na tela vertical do celular.',
  },
  {
    id: 'tiktok',
    name: 'TikTok (Photo Mode & Stories)',
    category: 'Mensageria & Vídeo',
    recommendedFormat: 'stories_vertical',
    recommendedSlides: 6,
    description: 'Carrosséis nativos no Photo Mode (9:16) onde o usuário desliza no próprio ritmo.',
    audienceTip: 'Ganchos curiosos ou contra-intuitivos no slide 1 triplicam o tempo de visualização.',
  },
  {
    id: 'youtube',
    name: 'YouTube (Comunidade, Shorts & Capas)',
    category: 'Mensageria & Vídeo',
    recommendedFormat: 'google_site_wide',
    recommendedSlides: 5,
    description: 'Cards para aba Comunidade, roteiros visuais para Shorts (9:16) ou lâminas widescreen (16:9).',
    audienceTip: 'Contraste alto e no máximo 6 palavras em destaque na capa elevam a taxa de clique (CTR).',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn (Carrossel Executivo & B2B)',
    category: 'Social Principal',
    recommendedFormat: 'feed_portrait',
    recommendedSlides: 8,
    description: 'Apresentações densas em valor para decisores, líderes e audiência profissional.',
    audienceTip: 'Traga dados concretos, frameworks práticos e conclusões aplicáveis no trabalho.',
  },
  {
    id: 'pinterest',
    name: 'Pinterest (Pins & Idea Pins)',
    category: 'Busca & Descoberta',
    recommendedFormat: 'pinterest_pin',
    recommendedSlides: 5,
    description: 'Pins verticais (2:3) desenhados para tráfego orgânico perene e salvamentos em pastas.',
    audienceTip: 'Use palavras-chave claras no título do Pin para ranquear nas buscas visuais do Pinterest.',
  },
  {
    id: 'google',
    name: 'Google (Meu Negócio, Discover & Ads)',
    category: 'Busca & Descoberta',
    recommendedFormat: 'google_discover_landscape',
    recommendedSlides: 4,
    description: 'Imagens otimizadas para Google Perfil da Empresa, Google Discover e campanhas Performance Max.',
    audienceTip: 'Imagens nítidas com proposta de valor clara aumentam cliques orgânicos e locais no Google.',
  },
  {
    id: 'website',
    name: 'Sites, Blogs & Web Stories',
    category: 'Web & Microblog',
    recommendedFormat: 'google_site_wide',
    recommendedSlides: 6,
    description: 'Banners hero para páginas de vendas, infográficos para artigos de blog e Google Web Stories.',
    audienceTip: 'Mantenha consistência tipográfica com a identidade do site e foco na escaneabilidade.',
  },
  {
    id: 'facebook',
    name: 'Facebook (Feed, Stories & Comunidades)',
    category: 'Social Principal',
    recommendedFormat: 'feed_portrait',
    recommendedSlides: 6,
    description: 'Posts compartilháveis para páginas, grupos segmentados e Stories integrados.',
    audienceTip: 'Histórias reais e guias passo a passo geram alto volume de compartilhamentos em grupos.',
  },
  {
    id: 'threads',
    name: 'Threads (Sequências Visuais)',
    category: 'Web & Microblog',
    recommendedFormat: 'feed_portrait',
    recommendedSlides: 5,
    description: 'Lâminas visuais anexadas a tópicos conversacionais de rápido engajamento.',
    audienceTip: 'Combine opiniões autênticas com slides visuais limpos que resumem o argumento.',
  },
  {
    id: 'x_twitter',
    name: 'X / Twitter (Threads & Cards Visuais)',
    category: 'Web & Microblog',
    recommendedFormat: 'google_discover_landscape',
    recommendedSlides: 5,
    description: 'Cards horizontais (16:9 / 1.91:1) que aparecem sem corte na timeline de threads.',
    audienceTip: 'Sintetize conceitos complexos em diagramas ou listas diretas fáceis de salvar nos Bookmarks.',
  },
];

export const IMAGE_FORMATS: ImageFormatSpec[] = [
  {
    id: 'feed_portrait',
    name: 'Feed Retrato (4:5)',
    ratioLabel: '4:5 · 1080×1350 px',
    width: 1080,
    height: 1350,
    aspectCss: '4 / 5',
    bestFor: 'Instagram Feed, LinkedIn, Facebook, Threads',
    platforms: ['instagram', 'linkedin', 'facebook', 'threads'],
  },
  {
    id: 'stories_vertical',
    name: 'Stories, Status & Reels (9:16)',
    ratioLabel: '9:16 · 1080×1920 px',
    width: 1080,
    height: 1920,
    aspectCss: '9 / 16',
    bestFor: 'Instagram Stories, WhatsApp Status, TikTok, Shorts, Web Stories',
    platforms: ['instagram', 'whatsapp', 'tiktok', 'youtube', 'website'],
  },
  {
    id: 'pinterest_pin',
    name: 'Pinterest Pin Vertical (2:3)',
    ratioLabel: '2:3 · 1000×1500 px',
    width: 1000,
    height: 1500,
    aspectCss: '2 / 3',
    bestFor: 'Pinterest Pins, Infográficos Verticais, Catálogos',
    platforms: ['pinterest', 'website'],
  },
  {
    id: 'square',
    name: 'Quadrado Universal (1:1)',
    ratioLabel: '1:1 · 1080×1080 px',
    width: 1080,
    height: 1080,
    aspectCss: '1 / 1',
    bestFor: 'WhatsApp Catálogo, Google Meu Negócio, Feed Clássico, LinkedIn',
    platforms: ['instagram', 'whatsapp', 'linkedin', 'google', 'facebook'],
  },
  {
    id: 'google_site_wide',
    name: 'Widescreen Sites, Google & YouTube (16:9)',
    ratioLabel: '16:9 · 1920×1080 px',
    width: 1920,
    height: 1080,
    aspectCss: '16 / 9',
    bestFor: 'Sites, Blogs, Google Display, YouTube Comunidade, Apresentações',
    platforms: ['website', 'google', 'youtube', 'x_twitter'],
  },
  {
    id: 'google_discover_landscape',
    name: 'Google Discover, Ads & Link Card (1.91:1)',
    ratioLabel: '1.91:1 · 1200×628 px',
    width: 1200,
    height: 628,
    aspectCss: '1200 / 628',
    bestFor: 'Google Discover, Google Ads, Banners de Site (OpenGraph), X/Twitter',
    platforms: ['google', 'website', 'x_twitter', 'linkedin'],
  },
];

export const VISUAL_STYLES: VisualStyleSpec[] = [
  {
    id: 'editorial_dark',
    name: 'Editorial Maestro (Alto Contraste)',
    description: 'Tipografia imponente, linhas arquitetônicas finas e iluminação dramática de estúdio.',
    scrimOpacity: 0.76,
    accentLayout: 'editorial',
  },
  {
    id: 'minimal_clean',
    name: 'Minimalista Suíço (Foco em Leitura)',
    description: 'Espaço negativo generoso, alinhamento de grade rigoroso e hierarquia limpa.',
    scrimOpacity: 0.82,
    accentLayout: 'minimal',
  },
  {
    id: 'bold_statement',
    name: 'Impacto Direto (Alta Retenção)',
    description: 'Manchetes dominantes com barra de destaque vibrante para parar o scroll imediatamente.',
    scrimOpacity: 0.78,
    accentLayout: 'bold',
  },
  {
    id: 'glass_modern',
    name: 'Painel Translúcido (Ideal para Fotos)',
    description: 'Quadro central com contraste calibrado que valoriza sua foto de fundo enviada.',
    scrimOpacity: 0.64,
    accentLayout: 'glass',
  },
  {
    id: 'magazine_serif',
    name: 'Revista Executiva Premium',
    description: 'Numeração clássica e estética de publicação editorial de negócios.',
    scrimOpacity: 0.75,
    accentLayout: 'serif',
  },
  {
    id: 'studio_blueprint',
    name: 'Framework & Passo a Passo Técnico',
    description: 'Grade estruturada com marcadores numerados ideais para tutoriais e checklists.',
    scrimOpacity: 0.8,
    accentLayout: 'blueprint',
  },
  {
    id: 'luxury_minimal_quiet',
    name: 'Minimalismo de Luxo (Quiet Luxury)',
    description: 'Respiro arquitetônico de galeria, molduras hairline douradas e serifas refinadas de alta moda.',
    scrimOpacity: 0.78,
    accentLayout: 'luxury_minimal',
  },
  {
    id: 'high_contrast_monolith',
    name: 'Alto Contraste Editorial (Monólito)',
    description: 'Hierarquia assimétrica monumental, contraste AAA dramático e traço forte de capa de revista.',
    scrimOpacity: 0.84,
    accentLayout: 'high_contrast',
  },
  {
    id: 'chromatic_luxury_atelier',
    name: 'Cromático de Impacto & Atelier',
    description: 'Acentos cromáticos luminosos com acabamento metálico acetinado e textura tátil premium.',
    scrimOpacity: 0.74,
    accentLayout: 'chromatic_luxury',
  },
];

export const SCRIPT_MODELS: ScriptModelSpec[] = [
  {
    id: 'aida_conversion',
    name: 'AIDA (Atenção, Interesse, Desejo, Ação)',
    description: 'Clássico de copywriting para transformar leitores curiosos em clientes prontos para agir.',
    structureHint: 'Slide 1: Gancho forte | Meio: Benefícios e provas | Final: Oferta e CTA claro',
  },
  {
    id: 'step_by_step_tutorial',
    name: 'Guia Prático Passo a Passo (Alto Salvamento)',
    description: 'Ensina um método acionável em etapas numeradas que o público salva para consultar depois.',
    structureHint: 'Slide 1: Promessa clara | Meio: Passos 1 a N | Final: Resumo + CTA de salvamento',
  },
  {
    id: 'problem_agitate_solve',
    name: 'PAS (Problema, Agitação e Solução)',
    description: 'Toca na dor principal do público-alvo, mostra o custo de ignorá-la e entrega o caminho.',
    structureHint: 'Slide 1: O erro invisível | Meio: Por que isso trava resultados | Final: A solução prática',
  },
  {
    id: 'myth_vs_truth',
    name: 'Mito vs. Verdade (Quebra de Objeções)',
    description: 'Desconstrói crenças comuns do mercado para posicionar você como autoridade diferenciada.',
    structureHint: 'Slide 1: O que todo mundo diz | Meio: O que realmente funciona | Final: Próximo passo',
  },
  {
    id: 'storytelling_hero',
    name: 'Jornada de Transformação (Storytelling)',
    description: 'Conecta emocionalmente contando um estudo de caso de antes, virada de chave e depois.',
    structureHint: 'Slide 1: O cenário desafiador | Meio: A descoberta e método | Final: Resultado e convite',
  },
  {
    id: 'listicle_authority',
    name: 'Lista de Ouro (Ferramentas / Segredos)',
    description: 'Curadoria direta de dicas, livros, prompts ou estratégias de rápida absorção.',
    structureHint: 'Slide 1: X estratégias essenciais | Meio: Um insight por slide | Final: Qual você vai testar?',
  },
];

export const COLOR_PALETTES: ColorPaletteSpec[] = [
  {
    id: 'maestro_gold',
    name: 'Ouro Maestro & Obsidiana',
    bg: '#090D16',
    surface: '#131B2E',
    text: '#F8FAFC',
    muted: '#94A3B8',
    accent: '#F59E0B',
  },
  {
    id: 'swiss_ivory',
    name: 'Editorial Marfim & Carvão',
    bg: '#FAF8F5',
    surface: '#EFECE6',
    text: '#18181B',
    muted: '#52525B',
    accent: '#EA580C',
  },
  {
    id: 'emerald_authority',
    name: 'Esmeralda Executiva',
    bg: '#06231D',
    surface: '#0C382E',
    text: '#ECFDF5',
    muted: '#A7F3D0',
    accent: '#10B981',
  },
  {
    id: 'google_studio',
    name: 'Azul Studio & Branco Puro',
    bg: '#0B172A',
    surface: '#162844',
    text: '#F1F5F9',
    muted: '#93C5FD',
    accent: '#38BDF8',
  },
  {
    id: 'pinterest_terracotta',
    name: 'Terracota & Areia Quente',
    bg: '#231410',
    surface: '#38201A',
    text: '#FFF7ED',
    muted: '#FDBA74',
    accent: '#FB923C',
  },
  {
    id: 'clean_light_pro',
    name: 'Minimalista Claro & Azul Real',
    bg: '#FFFFFF',
    surface: '#F1F5F9',
    text: '#0F172A',
    muted: '#475569',
    accent: '#2563EB',
  },
  {
    id: 'royal_malbec_champagne',
    name: 'Malbec Real com Champagne',
    bg: '#1D0A12',
    surface: '#30111E',
    text: '#FDF7F2',
    muted: '#E8CCB8',
    accent: '#E6C28B',
  },
  {
    id: 'midnight_platinum',
    name: 'Azul Noturno com Prata Platina',
    bg: '#060C1C',
    surface: '#101B34',
    text: '#F8FAFC',
    muted: '#CBD5E1',
    accent: '#D8E3F0',
  },
];

export const DEFAULT_BRIEFING: CarouselBriefing = {
  theme: '5 Estratégias com Inteligência Artificial para Dobrar sua Produtividade Sem Trabalhar Mais Horas',
  platform: 'instagram',
  objective: 'Gerar salvamentos, autoridade imediata e cliques no link da bio',
  slideCount: 7,
  tone: 'Didático, confiante e altamente prático',
  targetAudience: 'Empreendedores digitais, profissionais liberais e criadores de conteúdo',
  cta: 'Salve este carrossel para aplicar hoje e comente "MAESTRO" para receber o guia completo',
  profileHandle: '@maestrosdaia',
  imageFormat: 'feed_portrait',
  visualStyle: 'editorial_dark',
  overlayTextOnImage: true,
  scriptModel: 'step_by_step_tutorial',
  paletteId: 'maestro_gold',
  customColors: {
    bg: '#090D16',
    text: '#F8FAFC',
    accent: '#F59E0B',
  },
  globalBackgroundImageDataUrl: null,
  globalBackgroundImageName: null,
};

export function getPlatformSpec(id: PlatformId): PlatformSpec {
  return PLATFORMS.find((p) => p.id === id) || PLATFORMS[0];
}

export function getImageFormatSpec(id: ImageFormatId): ImageFormatSpec {
  return IMAGE_FORMATS.find((f) => f.id === id) || IMAGE_FORMATS[0];
}

export function getVisualStyleSpec(id: VisualStyleId): VisualStyleSpec {
  return VISUAL_STYLES.find((s) => s.id === id) || VISUAL_STYLES[0];
}

export function getActiveColors(briefing: CarouselBriefing): {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
} {
  if (briefing.paletteId === 'custom' || briefing.paletteId.startsWith('brand-dna-')) {
    return {
      bg: briefing.customColors.bg,
      surface: briefing.customColors.bg,
      text: briefing.customColors.text,
      muted: briefing.customColors.text,
      accent: briefing.customColors.accent,
    };
  }
  const found = COLOR_PALETTES.find((p) => p.id === briefing.paletteId);
  return found || COLOR_PALETTES[0];
}

export function formatSlideFilename(
  theme: string,
  platform: PlatformId,
  formatId: ImageFormatId,
  slideNumber: number
): string {
  const cleanSlug =
    (theme || 'carrossel')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'carrossel';
  const padded = String(slideNumber).padStart(2, '0');
  return `${cleanSlug}-${platform}-${formatId}-slide-${padded}.png`;
}

export function validateBriefing(briefing: CarouselBriefing): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!briefing.theme || briefing.theme.trim().length < 3) {
    errors.push('Informe o tema ou assunto principal do carrossel (mínimo de 3 caracteres).');
  }
  if (briefing.slideCount < 2 || briefing.slideCount > 12) {
    errors.push('O número de slides deve estar entre 2 e 12.');
  }
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getContextualFieldCopilotGuide(
  fieldId: BriefingFieldId,
  briefing: CarouselBriefing
): FieldCopilotGuide {
  const platformSpec = getPlatformSpec(briefing.platform);
  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const currentTheme = briefing.theme?.trim() || 'Inteligência Artificial e Negócios Digitais';

  switch (fieldId) {
    case 'theme':
      return {
        fieldId: 'theme',
        fieldLabel: 'Tema / assunto do carrossel',
        mentorTitle: 'Como definir um Tema Magnético',
        voiceExplanation: `Olá, Maestro! No campo Tema do Carrossel para ${platformSpec.name}, o segredo é unir uma promessa específica com uma transformação clara. Evite temas genéricos. Selecione abaixo uma das 3 sugestões estratégicas ou fale comigo pelo microfone!`,
        proTip: 'Combine um número específico + benefício claro + quebra de objeção (ex: "Sem gastar com anúncios").',
        suggestions: [
          {
            label: 'Produtividade & IA Prática',
            value: '5 Fluxos de IA para Economizar 10 Horas por Semana no Seu Negócio',
            reason: 'Promessa tangível e mensurável que gera alto índice de salvamento.',
          },
          {
            label: 'Vendas & Posicionamento Digital',
            value: 'O Método em 4 Passos para Transformar Seguidores Silenciosos em Clientes',
            reason: 'Ataca diretamente a dor de conversão de quem produz conteúdo.',
          },
          {
            label: 'Autoridade & Diferenciação',
            value: '3 Erros Invisíveis que Travam Seu Alcance Orgânico e Como Corrigi-los Hoje',
            reason: 'Ativa a curiosidade imediata e incentiva o deslize para o segundo slide.',
          },
        ],
      };

    case 'platform':
      return {
        fieldId: 'platform',
        fieldLabel: 'Plataforma',
        mentorTitle: 'Escolhendo a Plataforma Certa',
        voiceExplanation: `Cada plataforma possui uma psicologia de consumo própria. Hoje você está com ${platformSpec.name} selecionado. Posso ajustar automaticamente a linguagem para Instagram, WhatsApp, Pinterest, Google, TikTok, YouTube, LinkedIn ou Sites.`,
        proTip: platformSpec.audienceTip,
        suggestions: [
          {
            label: 'Instagram (Feed & Stories)',
            value: 'instagram',
            reason: 'Excelente para construção de marca, salvamentos e compartilhamentos no Direct.',
          },
          {
            label: 'WhatsApp (Status & Canais)',
            value: 'whatsapp',
            reason: 'Atenção ultra-qualificada e contato direto para fechamento rápido.',
          },
          {
            label: 'Pinterest & Google Discover',
            value: 'pinterest',
            reason: 'Gera tráfego contínuo por meses através de buscas visuais.',
          },
        ],
      };

    case 'objective':
      return {
        fieldId: 'objective',
        fieldLabel: 'Objetivo',
        mentorTitle: 'Alinhando o Objetivo Estratégico',
        voiceExplanation: `Maestro, um carrossel de alta performance precisa de um único objetivo dominante. Para o tema "${currentTheme}" no ${platformSpec.name}, recomendo focar em uma destas três metas principais.`,
        proTip: 'Quando você define o objetivo com clareza, a IA estrutura o ritmo de cada slide para conduzir o leitor até a ação.',
        suggestions: [
          {
            label: 'Autoridade & Salvamentos',
            value: 'Educar profundamente o público e gerar salvamentos como material de consulta',
            reason: 'Sinaliza alto valor para o algoritmo de recomendação.',
          },
          {
            label: 'Geração de Leads & Direct',
            value: 'Levar o leitor a enviar uma palavra-chave no Direct ou WhatsApp para diagnóstico',
            reason: 'Ideal para iniciar conversas comerciais qualificadas.',
          },
          {
            label: 'Tráfego & Cliques para Site',
            value: 'Despertar desejo imediato e direcionar cliques para a página oficial ou produto',
            reason: 'Focado em conversão direta para ofertas, artigos ou páginas de captura.',
          },
        ],
      };

    case 'slideCount':
      return {
        fieldId: 'slideCount',
        fieldLabel: 'Número de slides',
        mentorTitle: 'Quantidade Ideal de Lâminas',
        voiceExplanation: `Para ${platformSpec.name} no formato ${formatSpec.name}, a densidade ideal equilibra retenção e profundidade. Recomendo ${platformSpec.recommendedSlides} slides para desenvolver o raciocínio sem cansar o leitor.`,
        proTip: 'Stories e WhatsApp funcionam melhor entre 4 e 5 slides; tutoriais de Feed e LinkedIn brilham entre 7 e 9 slides.',
        suggestions: [
          {
            label: '5 Slides (Rápido e Direto)',
            value: '5',
            reason: 'Perfeito para WhatsApp Status, Stories, Google Meu Negócio e dicas rápidas.',
          },
          {
            label: '7 Slides (Equilíbrio Ouro)',
            value: '7',
            reason: 'Estrutura clássica: Capa, Contexto, 4 Pontos de Valor e Conclusão com CTA.',
          },
          {
            label: '9 Slides (Guia Completo)',
            value: '9',
            reason: 'Excelente para LinkedIn e Instagram quando o objetivo é máximo salvamento.',
          },
        ],
      };

    case 'tone':
      return {
        fieldId: 'tone',
        fieldLabel: 'Tom de voz',
        mentorTitle: 'Calibrando a Voz da Sua Marca',
        voiceExplanation: `O tom de voz define como sua audiência sente sua mensagem. Para o seu tema, escolha se prefere soar como um mentor acolhedor, um estrategista executivo ou um criador provocativo.`,
        proTip: 'Frases ativas na segunda pessoa ("você") aumentam a conexão em até 40%.',
        suggestions: [
          {
            label: 'Mentor Didático & Prático',
            value: 'Didático, claro, encorajador e orientado à prática imediata',
            reason: 'Transforma temas complexos em passos simples que qualquer pessoa consegue aplicar.',
          },
          {
            label: 'Executivo & Baseado em Dados',
            value: 'Analítico, sofisticado, direto ao ponto e focado em resultados de negócio',
            reason: 'Gera alta credibilidade para públicos B2B, LinkedIn e clientes premium.',
          },
          {
            label: 'Provocativo & Contra-intuitivo',
            value: 'Enérgico, desafiador de padrões e com ganchos de forte impacto',
            reason: 'Ideal para parar o scroll rapidamente no TikTok, Reels e Instagram.',
          },
        ],
      };

    case 'targetAudience':
      return {
        fieldId: 'targetAudience',
        fieldLabel: 'Público-alvo',
        mentorTitle: 'Especificando com Quem Você Fala',
        voiceExplanation: `Quando você fala com todo mundo, ninguém sente que a mensagem é para si. Vamos detalhar exatamente quem deve ler este carrossel sobre "${currentTheme}".`,
        proTip: 'Inclua o momento atual do público (ex: "que desejam escalar vendas sem depender de indicações").',
        suggestions: [
          {
            label: 'Empreendedores & Prestadores de Serviço',
            value: 'Empreendedores, consultores e profissionais liberais que buscam escalar resultados no digital',
            reason: 'Público com alto poder de decisão e dor clara de tempo e vendas.',
          },
          {
            label: 'Criadores & Social Media',
            value: 'Criadores de conteúdo, infoprodutores e estrategistas digitais focados em retenção',
            reason: 'Valorizam frameworks práticos, prompts e ferramentas prontas para uso.',
          },
          {
            label: 'Gestores & Líderes de Equipe',
            value: 'Gestores, executivos e donos de pequenas e médias empresas em modernização',
            reason: 'Buscam eficiência operacional, clareza estratégica e retorno sobre investimento.',
          },
        ],
      };

    case 'cta':
      return {
        fieldId: 'cta',
        fieldLabel: 'Chamada para ação (CTA)',
        mentorTitle: 'Criando um Fechamento Irresistível',
        voiceExplanation: `O último slide é onde a atenção vira resultado! Nunca termine apenas com "Gostou? Curta". Dê uma instrução única e um motivo claro para a pessoa agir agora.`,
        proTip: 'Ofereça uma micro-recompensa clara ao pedir um comentário ou clique.',
        suggestions: [
          {
            label: 'CTA de Salvamento + Palavra-Chave',
            value: 'Salve este post para consultar depois e comente "IA" para receber o checklist completo',
            reason: 'Combina o sinal mais forte de retenção (salvar) com engajamento nos comentários.',
          },
          {
            label: 'CTA para WhatsApp / Link da Bio',
            value: 'Toque no link do perfil e fale com nossa equipe no WhatsApp para aplicar no seu negócio',
            reason: 'Direciona tráfego quente diretamente para o canal de fechamento.',
          },
          {
            label: 'CTA de Compartilhamento em Equipe',
            value: 'Envie este carrossel para um parceiro de negócios que precisa aplicar isso ainda esta semana',
            reason: 'Expande o alcance orgânico para novos seguidores qualificados.',
          },
        ],
      };

    case 'profileHandle':
      return {
        fieldId: 'profileHandle',
        fieldLabel: '@ do perfil (opcional)',
        mentorTitle: 'Assinatura de Autoridade nos Slides',
        voiceExplanation: `Sua assinatura aparece de forma elegante no topo e rodapé dos slides, garantindo que mesmo quando suas imagens forem compartilhadas no WhatsApp ou Pinterest, todos saibam quem é o autor.`,
        proTip: 'Use seu @ principal ou o domínio curto do seu site (ex: @maestrosdaia ou maestrosdaia.com).',
        suggestions: [
          {
            label: 'Assinatura Maestro',
            value: '@maestrosdaia',
            reason: 'Identidade limpa e memorável em todas as lâminas.',
          },
          {
            label: 'Marca + Especialidade',
            value: '@seunome.estrategia',
            reason: 'Reforça seu posicionamento em cada slide compartilhado.',
          },
          {
            label: 'Domínio Web / Site',
            value: 'www.seunegocio.com.br',
            reason: 'Ideal para formatos de Google Discover, Pinterest e Banners de Site.',
          },
        ],
      };

    case 'imageFormat':
      return {
        fieldId: 'imageFormat',
        fieldLabel: 'Formato da imagem',
        mentorTitle: 'Dimensões Otimizadas para Cada Tela',
        voiceExplanation: `Maestro, escolha a proporção exata para onde seu público vai ver as fotos: 4 por 5 para Feed, 9 por 16 para Stories do Instagram e Status do WhatsApp, 2 por 3 para Pinterest, ou 16 por 9 e 1.91 por 1 para Google e Sites!`,
        proTip: 'Você pode trocar o formato a qualquer instante e todos os slides se adaptam automaticamente no navegador.',
        suggestions: [
          {
            label: 'Stories & WhatsApp Status (9:16)',
            value: 'stories_vertical',
            reason: 'Ocupa 100% da tela vertical do smartphone (1080×1920 px).',
          },
          {
            label: 'Feed Retrato Instagram/LinkedIn (4:5)',
            value: 'feed_portrait',
            reason: 'Maior área vertical permitida no feed clássico (1080×1350 px).',
          },
          {
            label: 'Pinterest Pin (2:3) ou Google/Sites (16:9)',
            value: 'pinterest_pin',
            reason: 'Proporção vertical oficial para domínio visual no Pinterest (1000×1500 px).',
          },
        ],
      };

    case 'visualStyle':
      return {
        fieldId: 'visualStyle',
        fieldLabel: 'Estilo visual',
        mentorTitle: 'Direção de Arte dos Slides',
        voiceExplanation: `O estilo visual controla a composição gráfica, as bordas, o enquadramento e a película de leitura sobre a imagem de fundo.`,
        proTip: 'Se você fizer upload de uma foto local, o estilo "Painel Translúcido" ou "Editorial Maestro" garante leitura perfeita.',
        suggestions: [
          {
            label: 'Editorial Maestro (Alto Contraste)',
            value: 'editorial_dark',
            reason: 'Visual sofisticado de revista digital com destaque dourado.',
          },
          {
            label: 'Painel Translúcido (Ideal para Foto Local)',
            value: 'glass_modern',
            reason: 'Valoriza sua foto enviada mantendo o texto 100% legível.',
          },
          {
            label: 'Framework & Passo a Passo Técnico',
            value: 'studio_blueprint',
            reason: 'Perfeito para conteúdos educativos, listas e tutoriais.',
          },
        ],
      };

    case 'scriptModel':
      return {
        fieldId: 'scriptModel',
        fieldLabel: 'Modelo de texto (roteiro)',
        mentorTitle: 'Arquitetura Narrativa do Carrossel',
        voiceExplanation: `O modelo de roteiro define a sequência lógica do slide 1 até o último slide. Escolha o framework que melhor serve ao seu objetivo hoje.`,
        proTip: 'Tutoriais passo a passo geram mais salvamentos; AIDA e PAS geram mais vendas diretas.',
        suggestions: [
          {
            label: 'Guia Prático Passo a Passo',
            value: 'step_by_step_tutorial',
            reason: 'Campeão de salvamentos e compartilhamentos orgânicos.',
          },
          {
            label: 'AIDA (Foco em Conversão)',
            value: 'aida_conversion',
            reason: 'Conduz o leitor da atenção inicial até a tomada de decisão.',
          },
          {
            label: 'PAS (Problema, Agitação e Solução)',
            value: 'problem_agitate_solve',
            reason: 'Gera identificação imediata com a dor do cliente.',
          },
        ],
      };

    case 'backgroundImage':
      return {
        fieldId: 'backgroundImage',
        fieldLabel: 'Minha imagem de fundo (Upload Local)',
        mentorTitle: 'Personalização com Suas Próprias Fotos',
        voiceExplanation: `Você pode enviar uma foto do seu computador ou celular para servir como fundo de todos os slides, ou ainda enviar fotos individuais diferentes em cada slide! O estúdio aplica ajuste inteligente de corte e contraste.`,
        proTip: 'Fotos autênticas de bastidores, produtos ou retratos profissionais aumentam a conexão humana.',
        suggestions: [
          {
            label: 'Ativar Sobreposição de Texto com Contraste',
            value: 'overlay_on',
            reason: 'Aplica película graduada para leitura cristalina sobre qualquer foto.',
          },
          {
            label: 'Usar Arte Generativa do Estúdio',
            value: 'clear_image',
            reason: 'Desenha fundos geométricos editoriais exclusivos para cada slide.',
          },
        ],
      };

    case 'colorPalette':
      return {
        fieldId: 'colorPalette',
        fieldLabel: 'Paleta de Cores',
        mentorTitle: 'Psicologia das Cores e Contraste',
        voiceExplanation: `As cores comunicam o posicionamento da sua marca antes mesmo da primeira palavra ser lida. Todas as nossas paletas respeitam alto contraste de leitura.`,
        proTip: 'Fundos escuros retêm mais tempo de tela à noite; fundos claros transmitem leveza editorial.',
        suggestions: [
          {
            label: 'Ouro Maestro & Obsidiana',
            value: 'maestro_gold',
            reason: 'Transmite sofisticação, alto valor percebido e foco.',
          },
          {
            label: 'Editorial Marfim & Carvão',
            value: 'swiss_ivory',
            reason: 'Estética limpa de jornal e revista clássica.',
          },
          {
            label: 'Azul Studio & Branco Puro',
            value: 'google_studio',
            reason: 'Excelente para tecnologia, saúde, Google e LinkedIn.',
          },
        ],
      };
  }
}

function buildCleanCtaHeadline(cta: string, theme: string): string {
  const lower = cta.toLowerCase();
  if (theme.trim() === DEFAULT_BRIEFING.theme) {
    return 'Recupere 14h Semanais Começando Hoje';
  }
  if (lower.includes('coment')) return 'Destrave Seu Guia Prático Agora';
  if (lower.includes('link') || lower.includes('bio')) return 'Comece a Aplicar em 5 Minutos';
  if (lower.includes('salv')) return 'Seu Plano Prático Está Pronto';
  if (lower.includes('envi') || lower.includes('compartilh')) return 'Compartilhe Este Atalho Hoje';
  if (lower.includes('dm') || lower.includes('direct') || lower.includes('whatsapp')) {
    return 'Receba o Mapa Completo no Direct';
  }
  const words = cta.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 3 && words.length <= 7) return cta.trim();
  return 'Aplique o Primeiro Passo Hoje';
}

function buildCompactHookHeadline(theme: string): string {
  const cleaned = theme.trim();
  if (cleaned === DEFAULT_BRIEFING.theme) {
    return 'Você Perde 14h/Semana Sem Estes 5 Sistemas de IA';
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= 9) return cleaned;
  return words.slice(0, 9).join(' ');
}

export function buildDeterministicCarousel(briefing: CarouselBriefing): GeneratedCarouselResult {
  const platformSpec = getPlatformSpec(briefing.platform);
  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const count = Math.max(2, Math.min(12, briefing.slideCount || 6));
  const cleanTheme = briefing.theme.trim() || DEFAULT_BRIEFING.theme;
  const handle = briefing.profileHandle?.trim() || '@maestrosdaia';
  const audienceShort = (briefing.targetAudience || 'profissionais e empreendedores')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isDefaultTheme = cleanTheme === DEFAULT_BRIEFING.theme;

  const slides: SlideItem[] = [];

  const defaultMiddleSteps = [
    {
      kicker: 'SISTEMA 01 · CONTEÚDO',
      headline: '5 Dúvidas de Clientes = 15 Posts em 12 Minutos',
      body: 'Jogue 5 perguntas reais do seu WhatsApp no ChatGPT e gere roteiros prontos com o seu tom exato.',
      visualPrompt: `Cena editorial moderna de produtividade criativa com anotações estratégicas e iluminação quente sobre "${cleanTheme}", formato ${formatSpec.ratioLabel}.`,
      designTip: 'Destaque o número 01 e mantenha leitura direta em menos de 3 segundos.',
    },
    {
      kicker: 'SISTEMA 02 · VENDAS',
      headline: 'Proposta Comercial Pronta em 90 Segundos',
      body: 'Alimente um prompt-mestre com 3 dados do lead e entregue propostas irrecusáveis antes do concorrente.',
      visualPrompt: `Composição limpa de escritório executivo contemporâneo com foco em estratégia comercial e tecnologia, formato ${formatSpec.ratioLabel}.`,
      designTip: 'Contraste alto entre o tempo exato (90s) e o mecanismo prático eleva salvamentos.',
    },
    {
      kicker: 'SISTEMA 03 · REUNIÕES',
      headline: 'Transforme 1h de Call em Plano de Ação Automático',
      body: 'Grave a reunião, cole a transcrição na IA e extraia decisões, prazos e responsáveis em 30 segundos.',
      visualPrompt: `Visual minimalista de fluxo de trabalho organizado, luz direcional suave e textura editorial refinada, formato ${formatSpec.ratioLabel}.`,
      designTip: 'Frases curtas em bloco enxuto maximizam retenção no mobile.',
    },
    {
      kicker: 'SISTEMA 04 · DISTRIBUIÇÃO',
      headline: '1 Vídeo Curto Vira 6 Peças Prontas no Dia',
      body: 'Use um prompt de multiplicação para converter 1 áudio em carrossel, e-mail, legenda e 3 stories.',
      visualPrompt: `Estética editorial sofisticada representando conexão multicanal e clareza criativa para ${platformSpec.name}, formato ${formatSpec.ratioLabel}.`,
      designTip: 'Uma única ideia poderosa por slide mantém retenção alta até o fechamento.',
    },
    {
      kicker: 'SISTEMA 05 · ATENDIMENTO',
      headline: 'Zere sua Caixa de Entrada em 7 Minutos',
      body: 'Treine um assistente com suas 10 melhores respostas para qualificar leads e agendar reuniões no piloto automático.',
      visualPrompt: `Composição arquitetônica luminosa simbolizando foco estratégico e liderança criativa, formato ${formatSpec.ratioLabel}.`,
      designTip: 'Clímax de economia de tempo que prepara a conversão imediata no slide final.',
    },
  ];

  const customTopicShort = cleanTheme.split(/\s+/).slice(0, 5).join(' ');
  const customMiddleTemplates = [
    {
      kicker: '01 · O ERRO INVISÍVEL',
      headline: `Por Que ${customTopicShort} Trava na Prática`,
      body: `A maioria de ${audienceShort} executa sem critério claro. Corrija a base em 5 minutos antes de acelerar.`,
    },
    {
      kicker: '02 · MECANISMO DIRETO',
      headline: 'Troque Esforço Solto Por 3 Etapas Fixas',
      body: `Defina 1 meta semanal, corte tarefas sem impacto e valide seu primeiro resultado em ${cleanTheme.toLowerCase()} hoje.`,
    },
    {
      kicker: '03 · PROVA NA PRÁTICA',
      headline: 'O Antes e Depois Que Gera Confiança',
      body: `Mostre 1 exemplo concreto da rotina de ${audienceShort}. Clareza prática convence muito mais que teoria abstrata.`,
    },
    {
      kicker: '04 · RITMO DE 10 MIN',
      headline: 'Checklist Curto Vence Inspiração Aleatória',
      body: `Transforme o que funcionou em um passo a passo de 10 minutos para repetir toda semana sem travar.`,
    },
    {
      kicker: '05 · ESCALA MENSURÁVEL',
      headline: 'Dobre Apenas O Que Já Traz Resposta',
      body: `Analise o que mais gerou salvamentos em ${platformSpec.name} e replique o padrão vencedor no próximo ciclo.`,
    },
  ];

  for (let i = 1; i <= count; i++) {
    if (i === 1) {
      slides.push({
        id: `slide-${i}`,
        slideNumber: 1,
        kicker: isDefaultTheme
          ? 'ALAVANCAGEM COM IA'
          : `${platformSpec.name.split(' ')[0].toUpperCase()} · GUIA PRÁTICO`,
        headline: isDefaultTheme
          ? 'Você Perde 14h/Semana Sem Estes 5 Sistemas de IA'
          : buildCompactHookHeadline(cleanTheme),
        body: isDefaultTheme
          ? 'Enquanto você faz tudo no braço, seus concorrentes automatizam a rotina repetitiva. Deslize e copie os 5.'
          : `Pare de perder tempo no improviso: veja o método prático de ${cleanTheme.toLowerCase()} para ${audienceShort}.`,
        visualPrompt: `Capa editorial de altíssimo impacto visual sobre "${cleanTheme}", composição limpa com área de respiro para tipografia e iluminação cinematográfica, formato ${formatSpec.ratioLabel}.`,
        designTip: 'Capa magnética: dor mensurável + número concreto + promessa rápida garantem deslize imediato.',
      });
    } else if (i === count) {
      const ctaHeadline = isDefaultTheme
        ? 'Recupere 14h Semanais Começando Hoje'
        : buildCleanCtaHeadline(briefing.cta || '', cleanTheme);
      const cleanCtaBody = isDefaultTheme
        ? `Salve este carrossel e comente "MAESTRO" agora para receber grátis os 5 prompts prontos para copiar. ${handle}`
        : briefing.cta?.trim()
        ? `${briefing.cta.trim()} — com checklist prático pronto para aplicar hoje. ${handle}`
        : `Salve este checklist para consultar na semana e siga ${handle} para receber novos sistemas práticos.`;
      slides.push({
        id: `slide-${i}`,
        slideNumber: i,
        kicker: 'PRÓXIMO PASSO · BÔNUS',
        headline: ctaHeadline,
        body: cleanCtaBody,
        visualPrompt: `Cena editorial de fechamento sobre "${cleanTheme}" com ponto focal luminoso sutil que valoriza a chamada para ação, formato ${formatSpec.ratioLabel}.`,
        designTip: 'Slide final nível 100: benefício tangível no título + micro-recompensa concreta e ação sem atrito.',
      });
    } else {
      const stepIndex = i - 1;
      if (isDefaultTheme) {
        const chosen = defaultMiddleSteps[(stepIndex - 1) % defaultMiddleTemplatesLength(defaultMiddleSteps)];
        slides.push({
          id: `slide-${i}`,
          slideNumber: i,
          kicker: chosen.kicker,
          headline: chosen.headline,
          body: chosen.body,
          visualPrompt: chosen.visualPrompt,
          designTip: chosen.designTip,
        });
      } else {
        const chosen = customMiddleTemplates[(stepIndex - 1) % customMiddleTemplates.length];
        slides.push({
          id: `slide-${i}`,
          slideNumber: i,
          kicker: chosen.kicker.replace(/^0\d/, String(stepIndex).padStart(2, '0')),
          headline: chosen.headline,
          body: chosen.body,
          visualPrompt: `Composição editorial moderna ilustrando "${chosen.headline}" dentro do tema "${cleanTheme}", atmosfera coerente e alto contraste, formato ${formatSpec.ratioLabel}.`,
          designTip: 'Hierarquia escaneável em 3 segundos: uma única ideia central por lâmina.',
        });
      }
    }
  }

  const hashtags = [
    '#MaestrosDaIA',
    '#CarrosselIA',
    `#${platformSpec.id.replace(/[^a-z0-9]/gi, '')}`,
    '#EstrategiaDeConteudo',
    '#ProdutividadePratica',
    '#MarketingDeConteudo',
    '#CrescimentoDigital',
  ];

  const caption = [
    `${slides[0].headline} — ${cleanTheme}`,
    '',
    `Montei este guia direto em ${count} lâminas para ${briefing.targetAudience} saírem da teoria e aplicarem ainda hoje:`,
    '',
    ...slides.slice(1, -1).map((s, idx) => `0${idx + 1}. ${s.headline}`),
    '',
    `${briefing.cta || 'Salve este carrossel e aplique o primeiro passo hoje mesmo.'}`,
    `Siga ${handle} para mais guias práticos sem enrolação.`,
  ].join('\n');

  return {
    title: cleanTheme,
    slides,
    caption,
    hashtags,
    mentorSummary: `Carrossel editorial estruturado com ${count} slides para ${platformSpec.name} (${formatSpec.ratioLabel}), com gancho de alta tensão na capa, mecanismos concretos e slide final orientado à conversão.`,
    voiceIntroScript: `Pronto, Maestro! Estruturei seu carrossel de ${count} slides para ${platformSpec.name} com gancho de alto impacto, passos ultra-escaneáveis e fechamento focado em conversão.`,
  };
}

function defaultMiddleTemplatesLength<T>(arr: T[]): number {
  return Math.max(1, arr.length);
}
