import {
  buildDeterministicCarousel,
  getImageFormatSpec,
  type CarouselBriefing,
  type PlatformId,
  type SlideItem,
} from './carouselLogic.ts';

export type CopySlideStage = 'gancho' | 'desenvolvimento' | 'cta';

export type CopyFrameworkId =
  | 'auto'
  | 'value_ladder_open_loops'
  | 'pas_editorial'
  | 'aida_narrative'
  | 'bab_transformation'
  | 'four_ps'
  | 'contrarian_myth'
  | 'storytelling_case';

export type CopyNicheId =
  | 'auto'
  | 'negocios_b2b'
  | 'marketing_criadores'
  | 'saude_bem_estar'
  | 'financas_investimentos'
  | 'direito_consultoria'
  | 'educacao_infoprodutos'
  | 'luxo_editorial_arte'
  | 'ecommerce_varejo'
  | 'tecnologia_ia';

export type AwarenessLevelId =
  | 'inconsciente'
  | 'problema'
  | 'solucao'
  | 'produto'
  | 'mais_consciente';

export type CopyRegisterId =
  | 'editorial_premium'
  | 'conversacional_direto'
  | 'executivo_analitico'
  | 'persuasivo_conversao';

export type CopySlideRewriteIntent =
  | 'mais_persuasivo'
  | 'mais_editorial'
  | 'encurtar_mobile'
  | 'quebrar_cliche'
  | 'mais_tecnico';

export interface CopyDirectorConfig {
  frameworkId: CopyFrameworkId;
  nicheId: CopyNicheId;
  awarenessLevel: AwarenessLevelId;
  registerId: CopyRegisterId;
  brandVoiceNotes: string;
}

export const DEFAULT_COPY_DIRECTOR_CONFIG: CopyDirectorConfig = {
  frameworkId: 'auto',
  nicheId: 'auto',
  awarenessLevel: 'problema',
  registerId: 'editorial_premium',
  brandVoiceNotes: '',
};

export interface CopyFrameworkSpec {
  id: CopyFrameworkId;
  label: string;
  shortLabel: string;
  description: string;
  structuralGuidance: string;
}

export const COPY_FRAMEWORKS: CopyFrameworkSpec[] = [
  {
    id: 'auto',
    label: 'Direção Inteligente (Automático)',
    shortLabel: 'Automático',
    description: 'O Diretor de Copy escolhe a arquitetura persuasiva ideal para o tema, rede e nível de consciência.',
    structuralGuidance:
      'Escolha e declare a estrutura persuasiva mais eficaz para o briefing (ex.: PAS, Tese Contrária, Escada de Valor ou Storytelling), combinando gancho magnético, progressão lógica sem redundância e fechamento sem fricção.',
  },
  {
    id: 'value_ladder_open_loops',
    label: 'Escada de Valor + Open Loops',
    shortLabel: 'Escada + Open Loops',
    description: 'Cada slide eleva o valor prático em degraus ascendentes com pontes de curiosidade abertas.',
    structuralGuidance:
      'Slide 1: Gancho de alta retenção. Slides intermediários: degraus ascendentes de valor prático (1 mecanismo concreto por slide) conectados por open loops naturais. Último slide: síntese da transformação + CTA tangível.',
  },
  {
    id: 'pas_editorial',
    label: 'PAS (Problema → Agitação → Solução)',
    shortLabel: 'PAS Editorial',
    description: 'Expõe a dor real com precisão empática, amplifica o custo oculto e entrega o mecanismo resolutivo.',
    structuralGuidance:
      'Slide 1: Dor específica e reconhecível. Slides iniciais: custo real da inação e erro invisível (sem sensacionalismo barato). Slides centrais: mecanismo prático de solução passo a passo. Último slide: ação imediata.',
  },
  {
    id: 'aida_narrative',
    label: 'AIDA Editorial (Atenção → Interesse → Desejo → Ação)',
    shortLabel: 'AIDA Editorial',
    description: 'Conduz o leitor da interrupção de padrão até o desejo tangível e a conversão limpa.',
    structuralGuidance:
      'Slide 1: Atenção por contraste ou dado concreto. Slides 2-3: Interesse aprofundando o mecanismo pouco óbvio. Slides seguintes: Desejo mostrando cenário transformado e aplicação prática. Último slide: Ação sem fricção.',
  },
  {
    id: 'bab_transformation',
    label: 'BAB (Antes → Depois → Ponte)',
    shortLabel: 'Antes · Depois · Ponte',
    description: 'Contrasta o cenário atual travado com o estado desejado e revela a ponte executável.',
    structuralGuidance:
      'Slide 1: Contraste nítido entre o Antes e o Depois. Slides iniciais: retrato fiel do cenário atual com fricções reais. Meio: visão clara do estado futuro. Reta final: a ponte prática em passos replicáveis + CTA.',
  },
  {
    id: 'four_ps',
    label: '4Ps (Promessa → Prova → Proposta → Próximo Passo)',
    shortLabel: '4Ps Autoridade',
    description: 'Foco em autoridade editorial: promessa realista, evidência verificável e proposta cristalina.',
    structuralGuidance:
      'Slide 1: Promessa específica e crível. Slides iniciais: demonstração lógica, critério técnico ou estudo ilustrativo honesto (sem inventar estatísticas). Meio: proposta prática de execução. Último slide: próximo passo direto.',
  },
  {
    id: 'contrarian_myth',
    label: 'Tese Contrária (Quebra de Mito)',
    shortLabel: 'Quebra de Mito',
    description: 'Desafia um senso comum desgastado do nicho e apresenta um modelo mental superior.',
    structuralGuidance:
      'Slide 1: Contraponto inteligente a uma crença popular do nicho. Slide 2: Por que o conselho convencional falha na prática. Slides centrais: novo modelo mental + aplicação concreta. Último slide: síntese memorável + CTA.',
  },
  {
    id: 'storytelling_case',
    label: 'Storytelling & Bastidor Editorial',
    shortLabel: 'Storytelling',
    description: 'Arco narrativo humano com conflito real, virada de chave e lição transferível ao leitor.',
    structuralGuidance:
      'Slide 1: Cena de abertura in media res (tensão imediata). Slides 2-3: contexto do impasse e erro cometido. Slides centrais: ponto de virada e método extraído. Último slide: convite à reflexão/ação alinhado ao CTA.',
  },
];

export interface CopyNicheSpec {
  id: CopyNicheId;
  label: string;
  lexiconGuidance: string;
  complianceRule: string;
}

export const COPY_NICHES: CopyNicheSpec[] = [
  {
    id: 'auto',
    label: 'Detectar pelo Briefing (Automático)',
    lexiconGuidance:
      'Adapte vocabulário, repertório técnico, nível de profundidade e exemplos ao segmento implícito no tema e no público-alvo.',
    complianceRule:
      'Nunca invente estatísticas, estudos, percentuais ou depoimentos que não estejam no briefing/resumo do usuário; prefira mecanismos verificáveis e linguagem honesta.',
  },
  {
    id: 'negocios_b2b',
    label: 'Negócios, B2B & SaaS',
    lexiconGuidance:
      'Vocabulário de decisão executiva (margem, CAC, LTV, gargalo operacional, previsibilidade, governança). Zero jargão vazio de palco; foco em ROI realista e clareza de processo.',
    complianceRule:
      'Não fabrique cases ou métricas financeiras fictícias; use hipóteses claramente marcadas ou métricas fornecidas pelo usuário.',
  },
  {
    id: 'marketing_criadores',
    label: 'Marketing, Conteúdo & Criadores',
    lexiconGuidance:
      'Foco em retenção, posicionamento, diferenciação editorial, distribuição orgânica, psicologia do consumo e narrativa autoral. Elimine fórmulas desgastadas de "hack viral".',
    complianceRule:
      'Evite promessas irreais de viralização garantida ou ganhos fáceis; enfatize método replicável e consistência.',
  },
  {
    id: 'saude_bem_estar',
    label: 'Saúde, Medicina & Bem-Estar',
    lexiconGuidance:
      'Linguagem acolhedora, precisa e baseada em evidência clínica compreensível ao paciente. Equilibre rigor científico com acessibilidade humana.',
    complianceRule:
      'Compliance ético (CFM/Conselhos de Saúde): PROIBIDO prometer cura garantida, resultado estético padronizado, sensacionalismo ou substituir avaliação profissional individual.',
  },
  {
    id: 'financas_investimentos',
    label: 'Finanças, Contabilidade & Investimentos',
    lexiconGuidance:
      'Clareza patrimonial, gestão de risco, fluxo de caixa, planejamento tributário e alocação racional. Linguagem sóbria, transparente e didática.',
    complianceRule:
      'Compliance financeiro (CVM/boas práticas): PROIBIDO prometer rentabilidade garantida, "dinheiro fácil" ou recomendação individual de compra/venda de ativos.',
  },
  {
    id: 'direito_consultoria',
    label: 'Direito, Advocacia & Consultoria',
    lexiconGuidance:
      'Traduzir "juridiquês" para clareza estratégica sem perder precisão conceitual. Tom informativo, educativo e de autoridade serena.',
    complianceRule:
      'Compliance ético (OAB): conteúdo estritamente informativo e educativo; PROIBIDO captação mercantilista agressiva, promessa de causa ganha ou apelo comercial ostensivo.',
  },
  {
    id: 'educacao_infoprodutos',
    label: 'Educação, Mentoria & Infoprodutos',
    lexiconGuidance:
      'Didática em camadas, frameworks memoráveis, diagnóstico de erro comum e exercícios de aplicação imediata que demonstrem valor antes da oferta.',
    complianceRule:
      'Evite exageros de "fique rico rápido" ou resultados sem esforço; destaque método, prática e critério.',
  },
  {
    id: 'luxo_editorial_arte',
    label: 'Luxo, Editorial, Arquitetura & Arte',
    lexiconGuidance:
      'Prosa refinada, sensorial e precisa (como direção editorial de revista de arte/arquitetura). Menos adjetivos inflados, mais substantivos concretos, ritmo, silêncio e repertório estético.',
    complianceRule:
      'PROIBIDO linguagem de liquidação, urgência artificial ("corre agora!") ou clichês promocionais que rebaixem a percepção de marca.',
  },
  {
    id: 'ecommerce_varejo',
    label: 'E-commerce, D2C & Varejo',
    lexiconGuidance:
      'Benefício tangível no cotidiano, diferenciais de material/uso, quebra de objeções de compra e prova social orgânica.',
    complianceRule:
      'Não invente avaliações, descontos ou escassez falsa que não estejam no briefing.',
  },
  {
    id: 'tecnologia_ia',
    label: 'Tecnologia, Engenharia & IA',
    lexiconGuidance:
      'Precisão técnica traduzida em impacto prático: fluxos, arquitetura, prompts estruturados, trade-offs reais e limites claros da tecnologia.',
    complianceRule:
      'Evite hype vazio ("vai substituir tudo amanhã"); destaque aplicabilidade concreta e critérios de qualidade.',
  },
];

export interface AwarenessLevelSpec {
  id: AwarenessLevelId;
  label: string;
  guidance: string;
}

export const AWARENESS_LEVELS: AwarenessLevelSpec[] = [
  {
    id: 'inconsciente',
    label: '1. Inconsciente do Problema',
    guidance:
      'Comece por uma cena cotidiana, sintoma reconhecível ou contradição intrigante — nunca fale de produto ou jargão técnico logo na capa.',
  },
  {
    id: 'problema',
    label: '2. Consciente do Problema',
    guidance:
      'Nomeie a dor exata com empatia e precisão, revele a causa raiz invisível e apresente um caminho lógico que alivie a fricção.',
  },
  {
    id: 'solucao',
    label: '3. Consciente da Solução',
    guidance:
      'Compare abordagens, diferencie o mecanismo superior e mostre critérios objetivos para executar sem desperdiçar tempo.',
  },
  {
    id: 'produto',
    label: '4. Consciente da Oferta / Método',
    guidance:
      'Elimine objeções práticas, demonstre funcionamento passo a passo e dê clareza total sobre o que o leitor ganha ao agir agora.',
  },
  {
    id: 'mais_consciente',
    label: '5. Mais Consciente (Decisão)',
    guidance:
      'Seja direto, respeite o repertório avançado do leitor, reforce diferenciais concretos e conduza a um CTA claro e imediato.',
  },
];

export interface CopyRegisterSpec {
  id: CopyRegisterId;
  label: string;
  guidance: string;
}

export const COPY_REGISTERS: CopyRegisterSpec[] = [
  {
    id: 'editorial_premium',
    label: 'Editorial Premium (Revista de Arte)',
    guidance:
      'Ritmo elegante, frases cortantes, vocabulário preciso sem pedantismo, forte presença autoral e acabamento digno de direção editorial.',
  },
  {
    id: 'conversacional_direto',
    label: 'Conversacional Direto & Humano',
    guidance:
      'Voz horizontal de especialista falando de igual para igual, frases curtas, zero rigidez corporativa e máxima clareza em leitura rápida.',
  },
  {
    id: 'executivo_analitico',
    label: 'Executivo & Analítico',
    guidance:
      'Tese clara, estrutura lógica, critérios objetivos e objetividade cirúrgica para decisores e profissionais exigentes.',
  },
  {
    id: 'persuasivo_conversao',
    label: 'Persuasivo de Alta Conversão',
    guidance:
      'Tensão bem dosada, benefícios concretos, quebra de objeções e condução magnética para salvamento, comentário ou clique.',
  },
];

export interface PlatformCopyPlaybook {
  platformId: PlatformId;
  cadenceRule: string;
  headlineWordRange: [number, number];
  bodyWordRange: [number, number];
  engagementTrigger: string;
}

export function getPlatformCopyPlaybook(platformId: PlatformId): PlatformCopyPlaybook {
  switch (platformId) {
    case 'linkedin':
      return {
        platformId,
        cadenceRule:
          'Carrossel PDF B2B: tese forte na capa, 1 argumento ou framework executivo por slide, linguagem de repertório profissional sem corporativês vazio.',
        headlineWordRange: [4, 10],
        bodyWordRange: [12, 26],
        engagementTrigger: 'Provocar comentário qualificado ou salvamento como material de referência de equipe.',
      };
    case 'tiktok':
      return {
        platformId,
        cadenceRule:
          'Modo Foto / Carrossel rápido: frases ultracurtas, ritmo falado e punch imediato para leitura em menos de 2,5 segundos por tela.',
        headlineWordRange: [3, 8],
        bodyWordRange: [8, 16],
        engagementTrigger: 'Curiosidade acelerada para deslizar até o final e comentar/compartilhar no DM.',
      };
    case 'x_twitter':
    case 'threads':
      return {
        platformId,
        cadenceRule:
          'Sequência conversacional e afiada: tese opinativa bem fundamentada, frases com densidade de ideia e contraste memorável.',
        headlineWordRange: [4, 9],
        bodyWordRange: [10, 22],
        engagementTrigger: 'Estimular republicação com comentário e debate inteligente.',
      };
    case 'pinterest':
      return {
        platformId,
        cadenceRule:
          'Guia visual evergreen: títulos pesquisáveis, clareza de checklist e utilidade atemporal que incentiva salvar na pasta.',
        headlineWordRange: [4, 9],
        bodyWordRange: [10, 20],
        engagementTrigger: 'Salvamento imediato como guia prático para consultar depois.',
      };
    case 'youtube':
      return {
        platformId,
        cadenceRule:
          'Comunidade e Shorts/Aulas: proximidade autoral, síntese visual de aula ou insight e pergunta direta no encerramento.',
        headlineWordRange: [4, 9],
        bodyWordRange: [10, 22],
        engagementTrigger: 'Gerar resposta nos comentários e continuidade com vídeos ou aulas.',
      };
    case 'whatsapp':
      return {
        platformId,
        cadenceRule:
          'Status e listas de transmissão: leitura instantânea em vertical, proximidade humana direta e CTA claro para resposta imediata.',
        headlineWordRange: [3, 8],
        bodyWordRange: [8, 18],
        engagementTrigger: 'Motivar resposta direta na conversa ou encaminhamento.',
      };
    case 'facebook':
      return {
        platformId,
        cadenceRule:
          'Feed e grupos: narrativa acessível, benefício claro logo no primeiro card e convite natural para debate nos comentários.',
        headlineWordRange: [4, 10],
        bodyWordRange: [12, 24],
        engagementTrigger: 'Incentivar compartilhamento e discussão construtiva nos comentários.',
      };
    case 'google':
    case 'website':
      return {
        platformId,
        cadenceRule:
          'Editorial web / Google Discover: clareza informativa, semântica forte, zero clickbait barato e estrutura de leitura escaneável.',
        headlineWordRange: [5, 11],
        bodyWordRange: [12, 26],
        engagementTrigger: 'Conduzir clique qualificado para leitura aprofundada ou contato.',
      };
    case 'instagram':
    default:
      return {
        platformId: 'instagram',
        cadenceRule:
          'Feed 4:5 mobile-first: capa que trava o scroll em 3 segundos, 1 ideia central por slide, microcopy escaneável sem blocos densos e open loops suaves.',
        headlineWordRange: [4, 9],
        bodyWordRange: [10, 20],
        engagementTrigger: 'Maximizar salvamentos, envios no direct e comentários espontâneos.',
      };
  }
}

export function getCopyFrameworkSpec(id: CopyFrameworkId): CopyFrameworkSpec {
  return COPY_FRAMEWORKS.find((f) => f.id === id) || COPY_FRAMEWORKS[0];
}

export function getCopyNicheSpec(id: CopyNicheId): CopyNicheSpec {
  return COPY_NICHES.find((n) => n.id === id) || COPY_NICHES[0];
}

export function getAwarenessLevelSpec(id: AwarenessLevelId): AwarenessLevelSpec {
  return AWARENESS_LEVELS.find((a) => a.id === id) || AWARENESS_LEVELS[1];
}

export function getCopyRegisterSpec(id: CopyRegisterId): CopyRegisterSpec {
  return COPY_REGISTERS.find((r) => r.id === id) || COPY_REGISTERS[0];
}

export interface CopyCopilotSlide {
  slideNumber: number;
  stage: CopySlideStage;
  kicker: string;
  headline: string;
  body: string;
  copyNote: string;
  ladderStepLabel?: string;
  openLoopBridge?: string;
}

export interface CopyHookVariant {
  id: string;
  angleLabel: string;
  kicker: string;
  headline: string;
  body: string;
  rationale: string;
}

export interface CopyDirectorStrategy {
  frameworkLabel: string;
  nicheLabel: string;
  awarenessLabel: string;
  registerLabel: string;
  editorialThesis: string;
  complianceNote?: string;
}

export type CopyProofreadCategory =
  | 'ortografia'
  | 'gramatica'
  | 'concordancia'
  | 'crase_regencia'
  | 'pontuacao'
  | 'coesao_contextual'
  | 'estilo_clareza'
  | 'adequacao_nicho';

export interface CopyProofreadIssue {
  slideNumber: number; // 0 for caption, 1..N for slide
  field: 'kicker' | 'headline' | 'body' | 'openLoopBridge' | 'caption';
  category: CopyProofreadCategory;
  severity: 'alta' | 'media' | 'leve';
  original: string;
  suggested: string;
  explanation: string;
}

export interface CopyProofreadReport {
  reviewedAt: string;
  overallLinguisticScore: number;
  orthographyStatus: 'excelente' | 'ajustes_leves' | 'requer_revisao';
  grammarStatus: 'excelente' | 'ajustes_leves' | 'requer_revisao';
  cohesionStatus: 'excelente' | 'ajustes_leves' | 'requer_revisao';
  toneFitStatus: 'excelente' | 'ajustes_leves' | 'requer_revisao';
  summary: string;
  issues: CopyProofreadIssue[];
  correctedSlides: CopyCopilotSlide[];
  correctedCaption?: string;
  modelUsed?: string;
}

export interface CopyCopilotResult {
  generatedAt: string;
  slideCount: number;
  summaryUsed: string;
  slides: CopyCopilotSlide[];
  numberedScript: string;
  voiceSummary: string;
  modelUsed?: string;
  hookVariants?: CopyHookVariant[];
  editorialCaption?: string;
  firstCommentSuggestion?: string;
  directorStrategy?: CopyDirectorStrategy;
  proofreadReport?: CopyProofreadReport | null;
}

export interface LocalCopyIssue {
  slideNumber: number;
  field: 'kicker' | 'headline' | 'body';
  category: 'ortografia' | 'estilo' | 'clareza' | 'densidade';
  severity: 'alta' | 'media' | 'leve';
  excerpt: string;
  suggestion: string;
  autoFixable: boolean;
}

export interface LocalCopyDiagnostics {
  readabilityScore: number;
  totalWords: number;
  avgHeadlineWords: number;
  avgBodyWords: number;
  estimatedReadSeconds: number;
  issues: LocalCopyIssue[];
  autoFixableCount: number;
}

const PT_PLEONASM_RULES: Array<{ pattern: RegExp; label: string; tip: string }> = [
  { pattern: /\belo de liga[çc][ãa]o\b/i, label: 'elo de ligação', tip: 'Use apenas "elo" ou "ligação".' },
  { pattern: /\bsubir para cima\b/i, label: 'subir para cima', tip: 'Use apenas "subir".' },
  { pattern: /\bdescer para baixo\b/i, label: 'descer para baixo', tip: 'Use apenas "descer".' },
  { pattern: /\bencarar de frente\b/i, label: 'encarar de frente', tip: 'Use apenas "encarar" ou "enfrentar".' },
  { pattern: /\bh[áa]\s+\w+\s+atr[áa]s\b/i, label: 'há ... atrás', tip: 'Use apenas "há ..." ou "... atrás" (nunca ambos).' },
  { pattern: /\babsoluta certeza\b/i, label: 'absoluta certeza', tip: 'Use apenas "certeza" (certeza já é absoluta).' },
  { pattern: /\bgrande maioria\b/i, label: 'grande maioria', tip: 'Prefira "maioria" ou "quase todos".' },
  { pattern: /\bjuntamente com\b/i, label: 'juntamente com', tip: 'Simplifique para "com" ou "junto de".' },
  { pattern: /\bcriar (?:um )?novo\b/i, label: 'criar novo', tip: 'Simplifique para "criar" ou "lançar".' },
  { pattern: /\bdetalhes minuciosos\b/i, label: 'detalhes minuciosos', tip: 'Use apenas "detalhes" ou "minúcias".' },
];

const PT_GERUNDISM_PATTERN =
  /\b(?:vai|vou|vamos|v[ãa]o|pode|podem|podemos|deve|devem|devemos)\s+estar\s+[a-záàâãéêíóôõúç]+ndo\b/i;

const PT_CLICHE_PATTERNS: Array<{ pattern: RegExp; tip: string }> = [
  { pattern: /\bsolu[çc][ãa]o inovadora\b/i, tip: 'Troque "solução inovadora" pelo mecanismo concreto que resolve a dor.' },
  { pattern: /\bno mundo atual\b|\bnos dias de hoje\b/i, tip: 'Corte aberturas genéricas e vá direto ao fato ou tensão real.' },
  { pattern: /\bdestrave seu potencial\b|\bmude sua vida\b/i, tip: 'Substitua promessa vaga por resultado verificável e específico.' },
  { pattern: /\brevolucione\s+(?:seu|sua|o|a)\b/i, tip: 'Troque "revolucione" por um verbo de ação tangível.' },
  { pattern: /\balavanque seus resultados\b/i, tip: 'Especifique qual resultado muda e por qual método.' },
  { pattern: /\bsegredo revelado\b/i, tip: 'Substitua por critério técnico ou descoberta prática.' },
];

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/**
 * Deterministic, zero-latency PT-BR linguistic, orthographic hygiene, style, and mobile-cadence analyzer.
 */
export function analyzeCopyQualityLocal(
  slides: CopyCopilotSlide[],
  platformId: PlatformId = 'instagram'
): LocalCopyDiagnostics {
  const playbook = getPlatformCopyPlaybook(platformId);
  const issues: LocalCopyIssue[] = [];
  let totalWords = 0;
  let totalHeadlineWords = 0;
  let totalBodyWords = 0;

  for (const slide of slides) {
    const hWords = countWords(slide.headline);
    const bWords = countWords(slide.body);
    totalHeadlineWords += hWords;
    totalBodyWords += bWords;
    totalWords += hWords + bWords;

    const fields: Array<{ key: 'kicker' | 'headline' | 'body'; value: string }> = [
      { key: 'kicker', value: slide.kicker || '' },
      { key: 'headline', value: slide.headline || '' },
      { key: 'body', value: slide.body || '' },
    ];

    for (const { key, value } of fields) {
      if (!value.trim()) continue;

      // Double spaces
      if (/\s{2,}/.test(value)) {
        issues.push({
          slideNumber: slide.slideNumber,
          field: key,
          category: 'ortografia',
          severity: 'leve',
          excerpt: value.slice(0, 60),
          suggestion: 'Remover espaços duplos para manter acabamento tipográfico limpo.',
          autoFixable: true,
        });
      }

      // Duplicated punctuation (!!, ??, ,,)
      if (/([!?,;])\1+/.test(value)) {
        issues.push({
          slideNumber: slide.slideNumber,
          field: key,
          category: 'ortografia',
          severity: 'media',
          excerpt: value.match(/([!?,;])\1+/)?.[0] || value.slice(0, 40),
          suggestion: 'Evite pontuação repetida ("!!", "??"); use precisão vocabular para dar ênfase editorial.',
          autoFixable: true,
        });
      }

      // Missing space after punctuation (excluding numbers/URLs/decimals like 3,5 or 2.0)
      if (/[,;:!?][A-Za-zÀ-ÖØ-öø-ÿ]/.test(value)) {
        issues.push({
          slideNumber: slide.slideNumber,
          field: key,
          category: 'ortografia',
          severity: 'media',
          excerpt: value.match(/[,;:!?][A-Za-zÀ-ÖØ-öø-ÿ]\w*/)?.[0] || value.slice(0, 40),
          suggestion: 'Inserir espaço após vírgula ou sinal de pontuação.',
          autoFixable: true,
        });
      }

      // Pleonasms
      for (const rule of PT_PLEONASM_RULES) {
        const m = value.match(rule.pattern);
        if (m) {
          issues.push({
            slideNumber: slide.slideNumber,
            field: key,
            category: 'estilo',
            severity: 'media',
            excerpt: m[0],
            suggestion: `Pleonasmo detectado ("${m[0]}"). ${rule.tip}`,
            autoFixable: false,
          });
        }
      }

      // Gerundism
      const gerMatch = value.match(PT_GERUNDISM_PATTERN);
      if (gerMatch) {
        issues.push({
          slideNumber: slide.slideNumber,
          field: key,
          category: 'estilo',
          severity: 'media',
          excerpt: gerMatch[0],
          suggestion: `Gerundismo detectado ("${gerMatch[0]}"). Prefira forma verbal direta (ex.: "fará", "aplica", "envia").`,
          autoFixable: false,
        });
      }

      // Clichés
      for (const cliche of PT_CLICHE_PATTERNS) {
        const m = value.match(cliche.pattern);
        if (m) {
          issues.push({
            slideNumber: slide.slideNumber,
            field: key,
            category: 'clareza',
            severity: 'alta',
            excerpt: m[0],
            suggestion: cliche.tip,
            autoFixable: false,
          });
        }
      }

      // Excessive ALL CAPS in body text (shouty, hard to read on mobile)
      if (key === 'body' && value.length >= 24) {
        const letters = value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
        const upper = letters.replace(/[^A-ZÀ-ÖØ-Þ]/g, '');
        if (letters.length > 10 && upper.length / letters.length > 0.65) {
          issues.push({
            slideNumber: slide.slideNumber,
            field: 'body',
            category: 'clareza',
            severity: 'media',
            excerpt: value.slice(0, 50),
            suggestion: 'Evite texto de apoio todo em CAIXA ALTA; prejudica a escaneabilidade mobile.',
            autoFixable: false,
          });
        }
      }
    }

    // Mobile cadence density checks
    if (hWords > playbook.headlineWordRange[1] + 4) {
      issues.push({
        slideNumber: slide.slideNumber,
        field: 'headline',
        category: 'densidade',
        severity: 'media',
        excerpt: `${hWords} palavras no título`,
        suggestion: `Reduza para ${playbook.headlineWordRange[0]}–${playbook.headlineWordRange[1]} palavras para impacto instantâneo.`,
        autoFixable: false,
      });
    }

    if (bWords > playbook.bodyWordRange[1] + 8) {
      issues.push({
        slideNumber: slide.slideNumber,
        field: 'body',
        category: 'densidade',
        severity: 'media',
        excerpt: `${bWords} palavras no apoio`,
        suggestion: `Enxugue para ${playbook.bodyWordRange[0]}–${playbook.bodyWordRange[1]} palavras para leitura fluida no celular.`,
        autoFixable: false,
      });
    }
  }

  const count = Math.max(1, slides.length);
  const avgHeadlineWords = Number((totalHeadlineWords / count).toFixed(1));
  const avgBodyWords = Number((totalBodyWords / count).toFixed(1));
  // Average Portuguese mobile reading speed ~180 words/min (~3 words/sec)
  const estimatedReadSeconds = Math.max(4, Math.round(totalWords / 3));

  const penalty = issues.reduce(
    (acc, item) => acc + (item.severity === 'alta' ? 12 : item.severity === 'media' ? 6 : 3),
    0
  );
  const readabilityScore = Math.max(35, Math.min(100, 100 - penalty));

  return {
    readabilityScore,
    totalWords,
    avgHeadlineWords,
    avgBodyWords,
    estimatedReadSeconds,
    issues,
    autoFixableCount: issues.filter((i) => i.autoFixable).length,
  };
}

/**
 * Pure mechanical typography hygiene fixer: cleans double spaces, duplicated punctuation,
 * and missing spaces after punctuation without altering author meaning.
 */
export function applySafeLocalTypographyFixes(slides: CopyCopilotSlide[]): CopyCopilotSlide[] {
  const cleanText = (raw: string): string =>
    raw
      .replace(/([!?,;])\1+/g, '$1')
      .replace(/([,;:!?])([A-Za-zÀ-ÖØ-öø-ÿ])/g, '$1 $2')
      .replace(/\s{2,}/g, ' ')
      .trim();

  return slides.map((slide) => ({
    ...slide,
    kicker: cleanText(slide.kicker),
    headline: cleanText(slide.headline),
    body: cleanText(slide.body),
    ...(slide.openLoopBridge ? { openLoopBridge: cleanText(slide.openLoopBridge) } : {}),
  }));
}

/**
 * Determines the structural role of each slide in an X-slide carousel:
 * Slide 1 -> gancho, last slide -> cta, intermediate slides -> desenvolvimento.
 */
export function getCopyStageForIndex(index: number, total: number): CopySlideStage {
  if (index <= 0) return 'gancho';
  if (total > 1 && index >= total - 1) return 'cta';
  return 'desenvolvimento';
}

export function getCopyStageLabel(stage: CopySlideStage): string {
  switch (stage) {
    case 'gancho':
      return 'Gancho (Abertura)';
    case 'cta':
      return 'Chamada para Ação (CTA)';
    default:
      return 'Desenvolvimento Prático';
  }
}

/**
 * Builds the enumerated plain-text copy script strictly numbered from Slide 1 to Slide X.
 */
export function formatNumberedCopyScript(slides: CopyCopilotSlide[]): string {
  return slides
    .map((slide) => {
      const stageLabel = getCopyStageLabel(slide.stage);
      const ladderSuffix = slide.ladderStepLabel ? ` (${slide.ladderStepLabel})` : '';
      const lines = [
        `Slide ${slide.slideNumber} — ${stageLabel}${ladderSuffix}`,
        slide.kicker ? `[${slide.kicker}]` : '',
        slide.headline,
        slide.body,
        slide.openLoopBridge ? `↳ Gancho p/ próximo slide: ${slide.openLoopBridge}` : '',
      ].filter(Boolean);
      return lines.join('\n');
    })
    .join('\n\n');
}

/**
 * Ensures the returned array always has the exact slideCount requested by the user,
 * with clean numbering (1..X) and accurate stage metadata.
 */
export function normalizeCopyCopilotSlides(
  rawSlides: Array<Partial<CopyCopilotSlide>>,
  slideCount: number,
  briefing: CarouselBriefing
): CopyCopilotSlide[] {
  const safeCount = Math.max(2, Math.min(12, Math.round(Number(slideCount) || briefing.slideCount || 6)));
  const fallbackCarousel = buildDeterministicCarousel({ ...briefing, slideCount: safeCount });
  const result: CopyCopilotSlide[] = [];

  for (let i = 0; i < safeCount; i++) {
    const raw = rawSlides[i] || {};
    const fb = fallbackCarousel.slides[i];
    const stage = getCopyStageForIndex(i, safeCount);
    const defaultKicker =
      stage === 'gancho'
        ? 'ATENÇÃO'
        : stage === 'cta'
        ? 'PRÓXIMO PASSO'
        : `PASSO ${String(i).padStart(2, '0')}`;

    const kicker =
      typeof raw.kicker === 'string' && raw.kicker.trim()
        ? raw.kicker.trim().slice(0, 60)
        : fb?.kicker || defaultKicker;

    const headline =
      typeof raw.headline === 'string' && raw.headline.trim()
        ? raw.headline.trim().slice(0, 220)
        : fb?.headline || briefing.theme;

    const body =
      typeof raw.body === 'string' && raw.body.trim()
        ? raw.body.trim().slice(0, 420)
        : fb?.body || '';

    const copyNote =
      typeof raw.copyNote === 'string' && raw.copyNote.trim()
        ? raw.copyNote.trim().slice(0, 220)
        : stage === 'gancho'
        ? 'Abertura projetada para interromper a rolagem e incentivar o deslize.'
        : stage === 'cta'
        ? 'Fechamento direto conduzindo o leitor à ação principal do briefing.'
        : 'Desenvolvimento objetivo e escaneável para retenção em telas móveis.';

    const defaultLadderLabel =
      stage === 'gancho'
        ? 'Capa · Gancho Visual'
        : stage === 'cta'
        ? `Degrau Final · Conversão`
        : `Degrau ${i} · Valor em Escada`;

    const ladderStepLabel =
      typeof raw.ladderStepLabel === 'string' && raw.ladderStepLabel.trim()
        ? raw.ladderStepLabel.trim().slice(0, 64)
        : defaultLadderLabel;

    const openLoopBridge =
      typeof raw.openLoopBridge === 'string' && raw.openLoopBridge.trim()
        ? raw.openLoopBridge.trim().slice(0, 140)
        : stage === 'cta'
        ? ''
        : stage === 'gancho'
        ? 'Deslize para descobrir o primeiro degrau que destrava esse resultado.'
        : i === safeCount - 2
        ? 'No próximo slide, veja como consolidar tudo em uma ação prática hoje.'
        : `No Slide ${i + 2}, subimos mais um degrau com o próximo mecanismo prático.`;

    result.push({
      slideNumber: i + 1,
      stage,
      kicker,
      headline,
      body,
      copyNote,
      ladderStepLabel,
      ...(openLoopBridge ? { openLoopBridge } : {}),
    });
  }

  return result;
}

/**
 * Non-destructively merges generated exact copy slides into the active carousel slides,
 * preserving per-slide uploaded local photos while keeping visual prompts aligned to the new copy.
 */
export function mergeCopyIntoCarouselSlides(
  existingSlides: SlideItem[],
  copySlides: CopyCopilotSlide[],
  briefing: CarouselBriefing
): SlideItem[] {
  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const templateCarousel = buildDeterministicCarousel({
    ...briefing,
    slideCount: copySlides.length,
  });
  const themeAnchor = briefing.theme?.trim() || 'tema do carrossel';

  return copySlides.map((copySlide, idx) => {
    const prev = existingSlides[idx];
    const tpl = templateCarousel.slides[idx];
    const stageVisual =
      copySlide.stage === 'gancho'
        ? `Capa editorial de alto impacto para "${copySlide.headline}" (${themeAnchor}), composição limpa com área de respiro tipográfico e iluminação de estúdio, formato ${formatSpec.ratioLabel}.`
        : copySlide.stage === 'cta'
        ? `Cena editorial de fechamento e conversão para "${copySlide.headline}" (${themeAnchor}), foco luminoso sutil que conduz o olhar ao CTA, formato ${formatSpec.ratioLabel}.`
        : `Composição visual editorial ilustrando "${copySlide.headline}" dentro do tema "${themeAnchor}", alto contraste e atmosfera coerente, formato ${formatSpec.ratioLabel}.`;

    return {
      id: prev?.id || `slide-${idx + 1}`,
      slideNumber: idx + 1,
      kicker: copySlide.kicker,
      headline: copySlide.headline,
      body: copySlide.body,
      visualPrompt: stageVisual,
      designTip: copySlide.copyNote || tpl?.designTip || prev?.designTip || '',
      customImageDataUrl: prev?.customImageDataUrl ?? null,
      customImageName: prev?.customImageName ?? null,
      ...(prev?.textPlacement ? { textPlacement: prev.textPlacement } : {}),
    };
  });
}
