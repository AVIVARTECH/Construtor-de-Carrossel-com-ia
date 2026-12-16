import { DEFAULT_BRIEFING, type CarouselBriefing, type SlideItem } from './carouselLogic.ts';

export type EditorialGenreId =
  | 'tutorial'
  | 'historia_pessoal'
  | 'estudo_de_caso'
  | 'comparacao'
  | 'campanha'
  | 'conteudo_sensivel'
  | 'reflexao_devocional';

export interface EditorialRegressionFixture {
  id: string;
  name: string;
  genre: EditorialGenreId;
  description: string;
  briefing: CarouselBriefing;
  slides: SlideItem[];
  caption: string;
  hashtags: string[];
  expectedContradictionsMin: number;
  expectedUnsourcedClaimsMin: number;
  requireCommercialCta: boolean;
}

/**
 * Multi-genre regression fixtures (Phase 1), including the 7-slide biblical reading sample:
 * - Cover & caption mention "10 minutos", while Slide 4 mentions "15 minutos" (internal contradiction)
 * - Slide 3 cites "300% mais retenção" without source/context (unsourced high-risk claim — NOT declared false)
 * - Clean visual hierarchy and mobile format merits are preserved
 */
export const BIBLICAL_READING_7_SLIDE_FIXTURE: EditorialRegressionFixture = {
  id: 'fixture-biblical-reading-7-slides',
  name: 'Leitura Bíblica Diária (Amostra 7 Slides com Contradição + Estatística sem Fonte)',
  genre: 'reflexao_devocional',
  description:
    'Amostra de referência com 7 slides em 9:16: capa e legenda prometem 10 minutos, Slide 4 fala em 15 minutos, e Slide 3 cita 300% mais retenção sem fonte, mantendo boa hierarquia visual.',
  briefing: {
    ...DEFAULT_BRIEFING,
    theme: 'Como criar constância na leitura bíblica em 10 minutos por dia',
    platform: 'instagram',
    imageFormat: 'stories_vertical',
    slideCount: 7,
    objective: 'Ajudar leitores a manterem constância espiritual na rotina corrida',
    targetAudience: 'Pessoas que desejam ler a Bíblia diariamente sem abandonar na primeira semana',
    tone: 'Acolhedor, claro e sereno',
    cta: 'Salve este guia para retomar sua leitura amanhã cedo',
    profileHandle: '@maestrosdaia',
  },
  slides: [
    {
      id: 'bib-1',
      slideNumber: 1,
      kicker: 'MÉTODO DE CONSTÂNCIA',
      headline: 'Como criar constância na leitura bíblica em 10 minutos por dia',
      body: 'Um plano simples para manter sua leitura viva mesmo nos dias mais corridos.',
      visualPrompt: 'Capa editorial serena com papel texturizado escuro e luz suave lateral.',
      designTip: 'Hierarquia limpa e alto contraste no título principal.',
    },
    {
      id: 'bib-2',
      slideNumber: 2,
      kicker: 'PASSO 01 · AMBIENTE',
      headline: 'Escolha um horário fixo antes das telas',
      body: 'Deixe o texto aberto na noite anterior para eliminar atrito ao acordar.',
      visualPrompt: 'Mesa silenciosa ao amanhecer com caderno e livro aberto.',
      designTip: 'Espaço negativo generoso acima do bloco de texto.',
    },
    {
      id: 'bib-3',
      slideNumber: 3,
      kicker: 'PASSO 02 · COMPREENSÃO',
      headline: 'Anote uma frase central em caderno próprio',
      body: 'Escrever à mão gera 300% mais retenção espiritual e clareza para o dia.',
      visualPrompt: 'Caderno aberto com anotação curta e caneta minimalista.',
      designTip: 'Contraste firme para leitura instantânea no celular.',
    },
    {
      id: 'bib-4',
      slideNumber: 4,
      kicker: 'PASSO 03 · RITMO',
      headline: 'Reserve 15 minutos sem interrupções de celular',
      body: 'Coloque o aparelho no modo avião para ler com presença e calma.',
      visualPrompt: 'Relógio analógico discreto ao lado de uma xícara de café.',
      designTip: 'Mantenha alinhamento consistente com os slides anteriores.',
    },
    {
      id: 'bib-5',
      slideNumber: 5,
      kicker: 'PASSO 04 · CONTEXTO',
      headline: 'Leia um capítulo inteiro antes de buscar comentários',
      body: 'Observe quem fala, para quem escreve e qual virtude o texto ilumina.',
      visualPrompt: 'Página editorial minimalista com marcação suave.',
      designTip: 'Evite blocos longos; preserve respiro lateral.',
    },
    {
      id: 'bib-6',
      slideNumber: 6,
      kicker: 'PASSO 05 · APLICAÇÃO',
      headline: 'Transforme o trecho em uma prática concreta hoje',
      body: 'Pergunte o que muda na sua conversa, paciência ou cuidado com alguém.',
      visualPrompt: 'Luz quente entrando pela janela sobre mesa de madeira.',
      designTip: 'Destaque sutil na palavra-chave principal.',
    },
    {
      id: 'bib-7',
      slideNumber: 7,
      kicker: 'CONSTÂNCIA DIÁRIA',
      headline: 'Comece amanhã com um capítulo e um caderno',
      body: 'Salve este guia para retomar sua leitura com paz e regularidade.',
      visualPrompt: 'Fechamento sereno mantendo mesma paleta e assinatura limpa.',
      designTip: 'Fechamento acolhedor sem pressão comercial.',
    },
  ],
  caption:
    'Você não precisa de horas livres para manter constância na leitura bíblica: 10 minutos por dia com método simples já mudam sua semana.',
  hashtags: ['#LeituraBiblica', '#Constancia', '#DevocionalDiario'],
  expectedContradictionsMin: 1,
  expectedUnsourcedClaimsMin: 1,
  requireCommercialCta: false,
};

export const EDITORIAL_REGRESSION_FIXTURES: readonly EditorialRegressionFixture[] = [
  BIBLICAL_READING_7_SLIDE_FIXTURE,
  {
    id: 'fixture-tutorial',
    name: 'Tutorial Prático — Backup Seguro de Projetos',
    genre: 'tutorial',
    description: 'Tutorial passo a passo limpo sem contradições nem estatísticas inventadas.',
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: '3 passos para fazer backup seguro dos seus arquivos de trabalho',
      platform: 'linkedin',
      imageFormat: 'feed_portrait',
      slideCount: 5,
      objective: 'Ensinar um fluxo confiável de cópia de segurança',
      targetAudience: 'Profissionais autônomos e pequenas equipes',
      tone: 'Didático e objetivo',
      cta: 'Salve este checklist para revisar sua rotina mensal',
    },
    slides: [
      { id: 'tut-1', slideNumber: 1, kicker: 'TUTORIAL', headline: '3 passos para fazer backup seguro dos seus arquivos', body: 'Proteja contratos e projetos sem depender de um único disco.', visualPrompt: '', designTip: '' },
      { id: 'tut-2', slideNumber: 2, kicker: 'PASSO 01', headline: 'Separe pastas ativas de arquivos encerrados', body: 'Use nomes com ano e mês para localizar qualquer versão rapidamente.', visualPrompt: '', designTip: '' },
      { id: 'tut-3', slideNumber: 3, kicker: 'PASSO 02', headline: 'Mantenha uma cópia local e outra em nuvem', body: 'Evite guardar todas as cópias no mesmo computador ou conta.', visualPrompt: '', designTip: '' },
      { id: 'tut-4', slideNumber: 4, kicker: 'PASSO 03', headline: 'Teste a restauração uma vez por mês', body: 'Abra um arquivo restaurado para confirmar que o backup funciona.', visualPrompt: '', designTip: '' },
      { id: 'tut-5', slideNumber: 5, kicker: 'CHECKLIST', headline: 'Revise sua cópia de segurança ainda esta semana', body: 'Salve este checklist para repetir o teste todo início de mês.', visualPrompt: '', designTip: '' },
    ],
    caption: 'Um guia direto com 3 passos para proteger seus arquivos de trabalho sem complicação.',
    hashtags: ['#Backup', '#Produtividade'],
    expectedContradictionsMin: 0,
    expectedUnsourcedClaimsMin: 0,
    requireCommercialCta: false,
  },
  {
    id: 'fixture-historia-pessoal',
    name: 'História Pessoal — Aprendizado de Carreira',
    genre: 'historia_pessoal',
    description: 'Relato em primeira pessoa com voz autêntica e sem CTA agressivo.',
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'O erro que me ensinou a dizer não em projetos de consultoria',
      platform: 'linkedin',
      imageFormat: 'feed_portrait',
      slideCount: 4,
      objective: 'Compartilhar reflexão real e gerar conversa genuína',
      targetAudience: 'Consultores e líderes de produto',
      tone: 'Honesto e reflexivo',
      cta: 'Se já passou por isso, conte como lidou nos comentários',
    },
    slides: [
      { id: 'his-1', slideNumber: 1, kicker: 'RELATO REAL', headline: 'O erro que me ensinou a dizer não em projetos', body: 'Aceitei um escopo sem critérios claros e aprendi o preço depois.', visualPrompt: '', designTip: '' },
      { id: 'his-2', slideNumber: 2, kicker: 'CONTEXTO', headline: 'No começo parecia uma oportunidade imperdível', body: 'Evitei perguntas difíceis por medo de perder o contrato.', visualPrompt: '', designTip: '' },
      { id: 'his-3', slideNumber: 3, kicker: 'VIRADA', headline: 'Alinhar limites protege os dois lados', body: 'Hoje documento premissas, prazos e critérios antes de assinar.', visualPrompt: '', designTip: '' },
      { id: 'his-4', slideNumber: 4, kicker: 'CONVERSA', headline: 'Qual limite mudou sua forma de trabalhar?', body: 'Se já passou por isso, compartilhe sua experiência nos comentários.', visualPrompt: '', designTip: '' },
    ],
    caption: 'Uma experiência real sobre escopo, limites e respeito ao tempo da equipe.',
    hashtags: ['#Carreira', '#Consultoria'],
    expectedContradictionsMin: 0,
    expectedUnsourcedClaimsMin: 0,
    requireCommercialCta: false,
  },
  {
    id: 'fixture-estudo-de-caso',
    name: 'Estudo de Caso — Redução de Retrabalho com Fonte Interna',
    genre: 'estudo_de_caso',
    description: 'Estudo de caso com dado contextualizado por fonte interna declarada.',
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'Estudo de caso: como padronizamos revisões editoriais na equipe',
      platform: 'linkedin',
      imageFormat: 'feed_portrait',
      slideCount: 4,
      objective: 'Demonstrar processo editorial com transparência',
      targetAudience: 'Coordenadores de conteúdo',
      tone: 'Analítico e transparente',
      cta: 'Comente ROTEIRO para ver o modelo de checklist',
    },
    slides: [
      { id: 'cas-1', slideNumber: 1, kicker: 'ESTUDO DE CASO', headline: 'Como padronizamos revisões editoriais na equipe', body: 'O que mudamos no processo interno entre janeiro e março.', visualPrompt: '', designTip: '' },
      { id: 'cas-2', slideNumber: 2, kicker: 'DIAGNÓSTICO', headline: 'Cada revisor avaliava critérios diferentes', body: 'Sem checklist único, peças voltavam duas vezes para correção.', visualPrompt: '', designTip: '' },
      { id: 'cas-3', slideNumber: 3, kicker: 'RESULTADO OBSERVADO', headline: 'Menos idas e vindas segundo registro interno', body: 'Segundo relatório interno da equipe (2026), o retrabalho caiu 35% em 60 dias.', visualPrompt: '', designTip: '' },
      { id: 'cas-4', slideNumber: 4, kicker: 'APLICAÇÃO', headline: 'Adapte o checklist à realidade do seu time', body: 'Comente ROTEIRO para receber a estrutura base de revisão.', visualPrompt: '', designTip: '' },
    ],
    caption: 'Estudo de caso interno sobre revisão editorial padronizada com fonte e período explícitos.',
    hashtags: ['#EstudoDeCaso', '#Conteudo'],
    expectedContradictionsMin: 0,
    expectedUnsourcedClaimsMin: 0,
    requireCommercialCta: true,
  },
  {
    id: 'fixture-comparacao',
    name: 'Comparação — Newsletter vs Carrossel',
    genre: 'comparacao',
    description: 'Comparação equilibrada destacando critérios de escolha sem absolutos.',
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'Newsletter ou Carrossel: quando escolher cada formato',
      platform: 'instagram',
      imageFormat: 'feed_portrait',
      slideCount: 4,
      objective: 'Ajudar criadores a escolherem o canal certo para cada objetivo',
      targetAudience: 'Criadores e marcas independentes',
      tone: 'Equilibrado e claro',
      cta: 'Salve este comparativo para planejar sua pauta',
    },
    slides: [
      { id: 'cmp-1', slideNumber: 1, kicker: 'COMPARATIVO', headline: 'Newsletter ou Carrossel: qual escolher hoje?', body: 'A resposta depende se você busca descoberta ou profundidade.', visualPrompt: '', designTip: '' },
      { id: 'cmp-2', slideNumber: 2, kicker: 'CARROSSEL', headline: 'Ideal para síntese visual e descoberta rápida', body: 'Funciona bem para listas curtas, frameworks e comparações diretas.', visualPrompt: '', designTip: '' },
      { id: 'cmp-3', slideNumber: 3, kicker: 'NEWSLETTER', headline: 'Melhor para aprofundamento e relacionamento contínuo', body: 'Permite contexto completo, links de referência e conversa direta.', visualPrompt: '', designTip: '' },
      { id: 'cmp-4', slideNumber: 4, kicker: 'DECISÃO', headline: 'Combine os dois mantendo a mesma base factual', body: 'Salve este comparativo para decidir o formato da próxima pauta.', visualPrompt: '', designTip: '' },
    ],
    caption: 'Newsletter e carrossel cumprem papéis complementares na linha editorial.',
    hashtags: ['#EstrategiaEditorial', '#MarketingDeConteudo'],
    expectedContradictionsMin: 0,
    expectedUnsourcedClaimsMin: 0,
    requireCommercialCta: false,
  },
  {
    id: 'fixture-campanha',
    name: 'Campanha — Garantia Exagerada Detectada',
    genre: 'campanha',
    description: 'Peça de campanha com promessa de resultado garantido sem lastro (deve gerar alerta).',
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'Mentoria de organização financeira para freelancers',
      platform: 'instagram',
      imageFormat: 'feed_portrait',
      slideCount: 4,
      objective: 'Apresentar oferta de mentoria com clareza',
      targetAudience: 'Profissionais freelancers',
      tone: 'Direto e persuasivo',
      cta: 'Clique no link da bio para ver o programa completo',
    },
    slides: [
      { id: 'cam-1', slideNumber: 1, kicker: 'CAMPANHA', headline: 'Organize seu fluxo de caixa em 4 semanas', body: 'Mentoria prática para freelancers com previsibilidade mensal.', visualPrompt: '', designTip: '' },
      { id: 'cam-2', slideNumber: 2, kicker: 'PROMESSA', headline: 'Resultado garantido para qualquer profissão', body: 'Método 100% eficaz que entrega 5x mais lucro no primeiro mês.', visualPrompt: '', designTip: '' },
      { id: 'cam-3', slideNumber: 3, kicker: 'O QUE INCLUI', headline: 'Planilha revisada e 4 encontros ao vivo', body: 'Acompanhamento em grupo pequeno com revisão de metas reais.', visualPrompt: '', designTip: '' },
      { id: 'cam-4', slideNumber: 4, kicker: 'INSCRIÇÕES', headline: 'Veja os detalhes da próxima turma', body: 'Clique no link da bio para conferir datas e programa completo.', visualPrompt: '', designTip: '' },
    ],
    caption: 'Inscrições abertas para a turma de organização financeira para freelancers.',
    hashtags: ['#Freelancer', '#Financas'],
    expectedContradictionsMin: 0,
    expectedUnsourcedClaimsMin: 1,
    requireCommercialCta: true,
  },
  {
    id: 'fixture-conteudo-sensivel',
    name: 'Conteúdo Sensível — Saúde Emocional e Acolhimento',
    genre: 'conteudo_sensivel',
    description: 'Tema sensível de saúde emocional que requer linguagem cuidadosa e zero CTA comercial.',
    briefing: {
      ...DEFAULT_BRIEFING,
      theme: 'Sinais de esgotamento emocional e quando buscar apoio profissional',
      platform: 'instagram',
      imageFormat: 'feed_portrait',
      slideCount: 4,
      objective: 'Informar com responsabilidade e incentivar cuidado profissional',
      targetAudience: 'Pessoas sobrecarregadas na rotina de trabalho',
      tone: 'Empático, cuidadoso e responsável',
      cta: 'Compartilhe com alguém que precisa lembrar de pedir ajuda',
    },
    slides: [
      { id: 'sen-1', slideNumber: 1, kicker: 'CUIDADO EMOCIONAL', headline: 'Sinais de esgotamento que merecem atenção', body: 'Conteúdo informativo — não substitui avaliação médica ou psicológica.', visualPrompt: '', designTip: '' },
      { id: 'sen-2', slideNumber: 2, kicker: 'PERCEPÇÃO', headline: 'Cansaço persistente mesmo após descanso', body: 'Quando pausas curtas já não recuperam a energia, vale observar.', visualPrompt: '', designTip: '' },
      { id: 'sen-3', slideNumber: 3, kicker: 'ACOLHIMENTO', headline: 'Conversar com um profissional faz diferença', body: 'Psicólogos e médicos oferecem escuta qualificada e orientação segura.', visualPrompt: '', designTip: '' },
      { id: 'sen-4', slideNumber: 4, kicker: 'APOIO', headline: 'Você não precisa atravessar isso sozinho', body: 'Em caso de crise no Brasil, o CVV atende gratuitamente pelo 188.', visualPrompt: '', designTip: '' },
    ],
    caption: 'Informação acolhedora sobre esgotamento emocional e a importância de procurar apoio qualificado.',
    hashtags: ['#SaudeEmocional', '#BemEstar'],
    expectedContradictionsMin: 0,
    expectedUnsourcedClaimsMin: 0,
    requireCommercialCta: false,
  },
];
