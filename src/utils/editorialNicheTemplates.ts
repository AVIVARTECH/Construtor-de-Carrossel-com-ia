import {
  COLOR_PALETTES,
  getActiveColors,
  type CarouselBriefing,
  type GeneratedCarouselResult,
  type ImageFormatId,
  type PlatformId,
  type ScriptModelId,
  type SlideItem,
  type VisualStyleId,
} from './carouselLogic';
import { getContrastRatio, type BodyEmphasisStyle, type TypographySettings } from './typographyLogic';
import type { EditorialStepId } from './editorialWorkflowLogic';

export type WorkspaceComplexityMode = 'essential' | 'advanced';

export type NicheTemplateCategory =
  | 'ia_tech'
  | 'marketing'
  | 'financas'
  | 'saude'
  | 'educacao'
  | 'luxo'
  | 'direito'
  | 'creator';

export interface EditorialNicheTemplate {
  id: string;
  name: string;
  nicheLabel: string;
  category: NicheTemplateCategory;
  tagline: string;
  platform: PlatformId;
  imageFormat: ImageFormatId;
  visualStyle: VisualStyleId;
  paletteId: string;
  scriptModel: ScriptModelId;
  tone: string;
  objective: string;
  targetAudience: string;
  cta: string;
  typographyPatch: {
    headingFont: string;
    bodyFont: string;
    headingWeight: number;
    bodyWeight: number;
    headingUppercase: boolean;
    bodyEmphasisStyle: BodyEmphasisStyle;
  };
  slides: Array<{
    kicker: string;
    headline: string;
    body: string;
    visualPrompt: string;
    designTip: string;
  }>;
  caption: string;
  hashtags: string[];
}

export const NICHE_TEMPLATE_CATEGORIES: Array<{
  id: 'all' | NicheTemplateCategory;
  label: string;
}> = [
  { id: 'all', label: 'Todos' },
  { id: 'ia_tech', label: 'IA & Tech' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'financas', label: 'Finanças' },
  { id: 'saude', label: 'Saúde' },
  { id: 'educacao', label: 'Educação' },
  { id: 'luxo', label: 'Luxo & Arq' },
  { id: 'direito', label: 'Direito' },
  { id: 'creator', label: 'Creator' },
];

export const EDITORIAL_NICHE_TEMPLATES: EditorialNicheTemplate[] = [
  {
    id: 'ia_tech_obsidian',
    name: 'Dossiê Executivo IA',
    nicheLabel: 'IA & Tecnologia',
    category: 'ia_tech',
    tagline: 'Contraste obsidian & âmbar para autoridade técnica e salvamentos rápidos.',
    platform: 'instagram',
    imageFormat: 'feed_portrait',
    visualStyle: 'editorial_dark',
    paletteId: 'maestro_gold',
    scriptModel: 'step_by_step_tutorial',
    tone: 'Estratégico, claro e direto ao ponto',
    objective: 'Gerar salvamentos qualificados e posicionamento de autoridade em IA aplicada',
    targetAudience: 'Empreendedores, líderes e profissionais digitais buscando produtividade real com IA',
    cta: 'Salve este dossiê e envie para quem ainda usa IA só como chat básico.',
    typographyPatch: {
      headingFont: 'Bricolage Grotesque',
      bodyFont: 'Plus Jakarta Sans',
      headingWeight: 700,
      bodyWeight: 500,
      headingUppercase: false,
      bodyEmphasisStyle: 'accent_bar',
    },
    slides: [
      {
        kicker: 'DOSSIÊ PRÁTICO · IA',
        headline: 'O método em 4 camadas para transformar IA em rotina lucrativa',
        body: 'Pare de pedir prompts soltos e estruture um fluxo repetível em menos de 15 minutos por dia.',
        visualPrompt: 'Cena editorial escura minimalista com luz âmbar sutil e textura arquitetônica limpa',
        designTip: 'Título de impacto com margem lateral ampla e destaque em âmbar no kicker.',
      },
      {
        kicker: '01 · O GARGALO',
        headline: 'Por que 80% das equipes abandonam ferramentas de IA na segunda semana',
        body: 'Sem contexto estruturado, toda resposta sai genérica e exige mais tempo de revisão do que fazer do zero.',
        visualPrompt: 'Composição limpa representando clareza sobre ruído digital em fundo escuro',
        designTip: 'Destaque o número 80% e mantenha o corpo abaixo de 22 palavras.',
      },
      {
        kicker: '02 · CONTEXTO VIVO',
        headline: 'Crie um briefing-mestre de 1 página antes de gerar qualquer texto',
        body: 'Defina público, tom de voz, provas reais e restrições uma única vez para reutilizar em toda produção.',
        visualPrompt: 'Diagrama geométrico minimalista em grafite e dourado',
        designTip: 'Use barra lateral editorial para sustentar a leitura rápida no celular.',
      },
      {
        kicker: '03 · CADEIA DE REVISÃO',
        headline: 'Separe geração de crítica: nunca peça criação e auditoria no mesmo passo',
        body: 'Um ciclo curto de auditoria elimina clichês, equilibra o ritmo e dobra a retenção entre slides.',
        visualPrompt: 'Estética de estúdio editorial com linhas finas de precisão',
        designTip: 'Mantenha ritmo constante entre 16 e 24 palavras por tela.',
      },
      {
        kicker: '04 · ESCALA LIMPA',
        headline: 'Transforme um bom roteiro em 5 formatos com a mesma tese central',
        body: 'Carrossel, legenda, newsletter, roteiro curto e PDF técnico saem da mesma estrutura validada.',
        visualPrompt: 'Blocos modulares alinhados em iluminação de estúdio escura',
        designTip: 'Foco tipográfico limpo com respiro inferior para a barra do app.',
      },
      {
        kicker: 'PRÓXIMO PASSO',
        headline: 'Aplique estas 4 camadas no seu próximo projeto hoje mesmo',
        body: 'Salve este dossiê para consultar depois e compartilhe com quem constrói com IA.',
        visualPrompt: 'Fundo editorial escuro sóbrio com foco total no CTA e assinatura',
        designTip: 'CTA explícito com @handle visível no rodapé.',
      },
    ],
    caption:
      'Usar IA de forma amadora consome tempo; usar com arquitetura editorial multiplica sua velocidade e qualidade.\n\nSalve este dossiê em 4 camadas para aplicar no seu próximo carrossel.',
    hashtags: ['#inteligenciaartificial', '#produtividade', '#estrategiadigital', '#carrosselia'],
  },
  {
    id: 'marketing_conversion_emerald',
    name: 'Conversão Direta Esmeralda',
    nicheLabel: 'Marketing & Vendas',
    category: 'marketing',
    tagline: 'Estrutura PAS + prova prática em paleta esmeralda de alta conversão.',
    platform: 'instagram',
    imageFormat: 'feed_portrait',
    visualStyle: 'bold_statement',
    paletteId: 'emerald_authority',
    scriptModel: 'problem_agitate_solve',
    tone: 'Persuasivo, objetivo e orientado a resultados',
    objective: 'Converter atenção qualificada em comentários, DMs e vendas',
    targetAudience: 'Gestores de tráfego, social medias, infoprodutores e donos de negócios',
    cta: 'Comente "ROTEIRO" ou salve para revisar antes de publicar sua próxima oferta.',
    typographyPatch: {
      headingFont: 'Space Grotesk',
      bodyFont: 'Inter',
      headingWeight: 700,
      bodyWeight: 500,
      headingUppercase: false,
      bodyEmphasisStyle: 'dual_color',
    },
    slides: [
      {
        kicker: 'COPY QUE CONVERTE',
        headline: 'Seu conteúdo educa demais e vende de menos por este motivo simples',
        body: 'Veja o ajuste de 3 slides que transforma leitores silenciosos em pedidos reais no direct.',
        visualPrompt: 'Fundo verde esmeralda profundo com iluminação editorial sofisticada',
        designTip: 'Capa com gancho de tensão imediata e alto contraste.',
      },
      {
        kicker: 'O DIAGNÓSTICO',
        headline: 'Dar aula completa de graça sem criar critério de compra trava a venda',
        body: 'Quando o leitor sente que já anotou tudo, ele salva e vai embora sem precisar dar o próximo passo.',
        visualPrompt: 'Textura editorial minimalista escura em verde petróleo',
        designTip: 'Texto enxuto destacando o contraste entre ensinar e gerar demanda.',
      },
      {
        kicker: 'A VIRADA · PASSO 1',
        headline: 'Mostre o custo invisível do problema antes de apresentar a solução',
        body: 'Pessoas agem quando enxergam exatamente quanto tempo ou receita perdem mantendo o método antigo.',
        visualPrompt: 'Gráfico abstrato limpo em esmeralda e branco',
        designTip: 'Use destaque de cor dupla em palavras-chave estratégicas.',
      },
      {
        kicker: 'A VIRADA · PASSO 2',
        headline: 'Troque promessas vagas por um mecanismo único fácil de visualizar',
        body: 'Dê nome ao seu processo em 3 etapas claras: o cérebro confia naquilo que consegue mapear.',
        visualPrompt: 'Três pilares geométricos minimalistas iluminados',
        designTip: 'Mantenha hierarquia nítida entre título e apoio.',
      },
      {
        kicker: 'A VIRADA · PASSO 3',
        headline: 'Feche com uma micro-conversão de baixo atrito no último slide',
        body: 'Peça uma palavra-chave nos comentários ou um encaminhamento direto para acelerar conversas.',
        visualPrompt: 'Cartão editorial limpo em esmeralda com acento luminoso',
        designTip: 'CTA único sem competir com links secundários.',
      },
      {
        kicker: 'AÇÃO IMEDIATA',
        headline: 'Teste esta estrutura no seu próximo carrossel desta semana',
        body: 'Salve este guia e envie para quem cuida do conteúdo comercial da sua marca.',
        visualPrompt: 'Encerramento limpo de alto contraste esmeralda',
        designTip: 'Assinatura limpa e respiro lateral consistente.',
      },
    ],
    caption:
      'Educar gera respeito, mas estruturar desejo com clareza gera vendas consistentes.\n\nSalve estes 3 ajustes para aplicar na sua próxima sequência.',
    hashtags: ['#marketingdigital', '#copywriting', '#vendas', '#conteudostrategico'],
  },
  {
    id: 'finance_wealth_gold',
    name: 'Relatório Patrimonial',
    nicheLabel: 'Finanças & Negócios',
    category: 'financas',
    tagline: 'Estética executiva de relatório financeiro com dados, lógica e credibilidade.',
    platform: 'linkedin',
    imageFormat: 'feed_portrait',
    visualStyle: 'magazine_serif',
    paletteId: 'midnight_platinum',
    scriptModel: 'listicle_authority',
    tone: 'Analítico, sereno e baseado em números',
    objective: 'Construir autoridade executiva e gerar leads B2B no LinkedIn e Instagram',
    targetAudience: 'Empresários, investidores e gestores financeiros',
    cta: 'Salve este resumo executivo e compartilhe com seus sócios.',
    typographyPatch: {
      headingFont: 'Playfair Display',
      bodyFont: 'Plus Jakarta Sans',
      headingWeight: 700,
      bodyWeight: 400,
      headingUppercase: false,
      bodyEmphasisStyle: 'accent_bar',
    },
    slides: [
      {
        kicker: 'RELATÓRIO EXECUTIVO',
        headline: '5 indicadores de caixa que separam empresas sólidas de negócios frágeis',
        body: 'Faturamento alto sem previsibilidade de margem quebra mais empresas do que falta de clientes.',
        visualPrompt: 'Ambiente arquitetônico noturno sóbrio em azul marinho e platina',
        designTip: 'Tipografia serifada clássica com elegância de relatório anual.',
      },
      {
        kicker: 'INDICADOR 01',
        headline: 'Margem de contribuição real por produto ou contrato',
        body: 'Saiba exatamente quanto sobra após custos variáveis antes de escalar verba de aquisição.',
        visualPrompt: 'Composição geométrica limpa em azul noite e linhas prateadas',
        designTip: 'Mantenha espaços em branco generosos para leitura executiva.',
      },
      {
        kicker: 'INDICADOR 02',
        headline: 'Ciclo de conversão de caixa em dias corridos',
        body: 'Pagar fornecedores em 15 dias e receber em 60 cria aperto estrutural mesmo no lucro contábil.',
        visualPrompt: 'Linhas minimalistas representando fluxo temporal financeiro',
        designTip: 'Destaque números concretos para elevar o pilar Logos.',
      },
      {
        kicker: 'INDICADOR 03',
        headline: 'Reserva de liquidez mínima de 6 meses de custo fixo',
        body: 'Liquidez não é dinheiro parado: é poder de negociação e paz para decidir sem desespero.',
        visualPrompt: 'Superfície metálica escura refinada com luz difusa',
        designTip: 'Contraste AA+ preservado em todo o corpo.',
      },
      {
        kicker: 'INDICADOR 04',
        headline: 'Concentração máxima de receita por único cliente abaixo de 20%',
        body: 'Diversificar carteira reduz o risco sistêmico de uma renegociação abrupta travar o trimestre.',
        visualPrompt: 'Mosaico equilibrado minimalista em tons frios escuros',
        designTip: 'Use alinhamento consistente à esquerda para leitura rápida.',
      },
      {
        kicker: 'FECHAMENTO EXECUTIVO',
        headline: 'Revise estes 4 números toda primeira segunda-feira do mês',
        body: 'Salve este checklist financeiro e envie para quem decide o caixa com você.',
        visualPrompt: 'Fundo noturno limpo com assinatura institucional',
        designTip: 'Rodapé com marca pessoal ou empresarial destacada.',
      },
    ],
    caption:
      'Crescer faturamento é visível; proteger margem e liquidez é o que sustenta o negócio no longo prazo.\n\nSalve estes indicadores para sua próxima reunião de gestão.',
    hashtags: ['#gestaofinanceira', '#negocios', '#lideranca', '#linkedinbrasil'],
  },
  {
    id: 'health_clinical_clean',
    name: 'Editorial Clínico Limpo',
    nicheLabel: 'Saúde & Bem-Estar',
    category: 'saude',
    tagline: 'Fundo claro sereno de alta legibilidade para médicos, nutricionistas e terapeutas.',
    platform: 'instagram',
    imageFormat: 'feed_portrait',
    visualStyle: 'minimal_clean',
    paletteId: 'clean_light_pro',
    scriptModel: 'myth_vs_truth',
    tone: 'Acolhedor, ético e fundamentado em evidência',
    objective: 'Educar pacientes com clareza e fortalecer confiança clínica',
    targetAudience: 'Pacientes e público geral buscando saúde baseada em ciência',
    cta: 'Salve este guia informativo e compartilhe com alguém da sua família.',
    typographyPatch: {
      headingFont: 'Plus Jakarta Sans',
      bodyFont: 'Inter',
      headingWeight: 700,
      bodyWeight: 500,
      headingUppercase: false,
      bodyEmphasisStyle: 'clean',
    },
    slides: [
      {
        kicker: 'SAÚDE COM EVIDÊNCIA',
        headline: '3 mitos sobre sono profundo que sabotam sua energia ao acordar',
        body: 'Dormir 8 horas não garante recuperação se a arquitetura do seu sono estiver fragmentada.',
        visualPrompt: 'Luz natural suave da manhã sobre arquitetura minimalista clara',
        designTip: 'Fundo claro limpo com tipografia escura de alto contraste.',
      },
      {
        kicker: 'MITO 01',
        headline: '“Compensar o sono perdido no fim de semana resolve o cansaço”',
        body: 'Mudar o horário em mais de 2 horas desregula o relógio biológico e piora a segunda-feira.',
        visualPrompt: 'Fotografia editorial clara minimalista de relógio e luz suave',
        designTip: 'Separe claramente o mito da explicação baseada em rotina.',
      },
      {
        kicker: 'MITO 02',
        headline: '“Cair no sono em 2 minutos é sinal de que você dorme bem”',
        body: 'Adormecer rápido demais costuma indicar privação acumulada, e não necessariamente qualidade ideal.',
        visualPrompt: 'Ambiente claro minimalista sereno com tons neutros',
        designTip: 'Evite sobrecarga de texto; limite a 20 palavras no corpo.',
      },
      {
        kicker: 'MITO 03',
        headline: '“Café depois das 15h não afeta quem consegue pegar no sono”',
        body: 'A cafeína reduz a profundidade do sono restaurador mesmo quando você adormece normalmente.',
        visualPrompt: 'Xícara minimalista sobre mesa clara iluminada naturalmente',
        designTip: 'Mantenha hierarquia calma e respiro amplo.',
      },
      {
        kicker: 'ROTINA PRÁTICA',
        headline: 'Luz solar nos primeiros 20 minutos do dia regula a melatonina à noite',
        body: 'Horário fixo para acordar e telas reduzidas 60 minutos antes de deitar trazem resultado em 1 semana.',
        visualPrompt: 'Janela minimalista com luz matinal limpa',
        designTip: 'Destaque números fáceis de lembrar (20 min / 60 min).',
      },
      {
        kicker: 'CUIDADO CONTÍNUO',
        headline: 'Pequenos hábitos consistentes valem mais do que soluções radicais',
        body: 'Salve este resumo e envie para quem reclama de acordar cansado.',
        visualPrompt: 'Cartão editorial claro limpo com assinatura profissional',
        designTip: 'Inclua aviso ético breve na legenda quando necessário.',
      },
    ],
    caption:
      'Qualidade de sono se constrói desde a primeira hora da manhã, não apenas na hora de deitar.\n\nSalve este conteúdo educativo para consultar depois.',
    hashtags: ['#saude', '#sono', '#bemestar', '#medicinabaseadaemevidencias'],
  },
  {
    id: 'education_framework_blueprint',
    name: 'Framework Didático Blueprint',
    nicheLabel: 'Educação & Mentoria',
    category: 'educacao',
    tagline: 'Estilo blueprint didático ideal para professores, mentores e cursos online.',
    platform: 'instagram',
    imageFormat: 'feed_portrait',
    visualStyle: 'studio_blueprint',
    paletteId: 'google_studio',
    scriptModel: 'step_by_step_tutorial',
    tone: 'Didático, estruturado e encorajador',
    objective: 'Ensinar um método memorável que gera compartilhamentos e pedidos de mentoria',
    targetAudience: 'Alunos, profissionais em transição e aprendizes autodidatas',
    cta: 'Salve esta aula rápida e envie para um colega de estudos.',
    typographyPatch: {
      headingFont: 'Space Grotesk',
      bodyFont: 'Plus Jakarta Sans',
      headingWeight: 700,
      bodyWeight: 500,
      headingUppercase: false,
      bodyEmphasisStyle: 'luminous_card',
    },
    slides: [
      {
        kicker: 'AULA VISUAL · MÉTODO',
        headline: 'Como aprender qualquer habilidade complexa 2x mais rápido em 3 ciclos',
        body: 'Um protocolo prático de estudo ativo para sair da teoria passiva e reter de verdade.',
        visualPrompt: 'Grade técnica blueprint moderna escura com traços geométricos limpos',
        designTip: 'Use cartão luminoso no corpo para reforçar sensação de ficha de estudo.',
      },
      {
        kicker: 'CICLO 01 · MAPA',
        headline: 'Domine os 20% essenciais que sustentam 80% da prática real',
        body: 'Antes de abrir 10 livros, mapeie os 5 conceitos centrais que aparecem em todos os projetos.',
        visualPrompt: 'Mapa conceitual minimalista estilo blueprint',
        designTip: 'Números grandes e claros reforçam memorização.',
      },
      {
        kicker: 'CICLO 02 · PRÁTICA DELIBERADA',
        headline: 'Substitua 2 horas de vídeo por 30 minutos construindo um mini-projeto',
        body: 'O cérebro consolida conexões quando precisa resolver erros reais, não quando apenas assiste.',
        visualPrompt: 'Esquema minimalista de laboratório de prática',
        designTip: 'Contraste claro entre passivo e ativo.',
      },
      {
        kicker: 'CICLO 03 · ENSINO ATIVO',
        headline: 'Explique o que aprendeu em 5 linhas simples sem consultar anotações',
        body: 'Onde sua explicação travar é exatamente a lacuna que merece revisão imediata.',
        visualPrompt: 'Caderno minimalista técnico em composição escura limpa',
        designTip: 'Frase curta e acionável com leitura abaixo de 6 segundos.',
      },
      {
        kicker: 'CHECKLIST DA SEMANA',
        headline: 'Escolha 1 habilidade e aplique os 3 ciclos por 7 dias seguidos',
        body: 'Constância curta vence maratonas esporádicas de estudo sem revisão.',
        visualPrompt: 'Checklist geométrico limpo em blueprint',
        designTip: 'Mantenha margens alinhadas ao grid técnico.',
      },
      {
        kicker: 'GUARDE ESTA AULA',
        headline: 'Qual habilidade você vai dominar neste trimestre?',
        body: 'Salve este framework para revisar antes de começar seu próximo curso.',
        visualPrompt: 'Fundo blueprint limpo com CTA e assinatura',
        designTip: 'Pergunta aberta simples estimula comentários orgânicos.',
      },
    ],
    caption:
      'Estudar mais horas não garante aprendizado se o método for 100% passivo.\n\nSalve este protocolo de 3 ciclos para aplicar hoje mesmo.',
    hashtags: ['#aprendizagem', '#estudos', '#mentoria', '#educacao'],
  },
  {
    id: 'luxury_minimal_atelier',
    name: 'Atelier Minimalista Luxo',
    nicheLabel: 'Arquitetura & Luxo',
    category: 'luxo',
    tagline: 'Quiet luxury com serifa refinada, respiro máximo e paleta malbec & champagne.',
    platform: 'instagram',
    imageFormat: 'feed_portrait',
    visualStyle: 'luxury_minimal_quiet',
    paletteId: 'royal_malbec_champagne',
    scriptModel: 'storytelling_hero',
    tone: 'Sofisticado, curatorial e minimalista',
    objective: 'Elevar percepção de valor da marca e atrair clientes de alto padrão',
    targetAudience: 'Clientes premium, arquitetos, designers e marcas autorais',
    cta: 'Salve esta curadoria e conheça nosso portfólio no link da bio.',
    typographyPatch: {
      headingFont: 'Cormorant Garamond',
      bodyFont: 'Plus Jakarta Sans',
      headingWeight: 700,
      bodyWeight: 400,
      headingUppercase: false,
      bodyEmphasisStyle: 'clean',
    },
    slides: [
      {
        kicker: 'CURADORIA · ATELIER',
        headline: 'Por que o verdadeiro luxo contemporâneo se reconhece pelo silêncio visual',
        body: 'Menos excesso, mais proporção, matéria natural e intenção em cada detalhe.',
        visualPrompt: 'Arquitetura contemporânea minimalista com pedra natural e luz quente rasante',
        designTip: 'Respiro máximo em volta do texto; zero poluição visual.',
      },
      {
        kicker: 'PRINCÍPIO 01',
        headline: 'Proporção vem antes de ornamento',
        body: 'Quando o espaço respira, a luz desenha o ambiente sem precisar disputar atenção.',
        visualPrompt: 'Galeria arquitetônica silenciosa com sombras suaves',
        designTip: 'Mantenha frases poéticas curtas abaixo de 16 palavras.',
      },
      {
        kicker: 'PRINCÍPIO 02',
        headline: 'Texturas autênticas envelhecem com nobreza',
        body: 'Madeira, linho, pedra e metal escovado carregam memória tátil impossível de imitar.',
        visualPrompt: 'Detalhe macro editorial de pedra travertino e luz dourada',
        designTip: 'Tipografia serifada elegante com espaçamento generoso.',
      },
      {
        kicker: 'PRINCÍPIO 03',
        headline: 'Iluminação indireta transforma função em atmosfera',
        body: 'Projetar a sombra com o mesmo rigor da luz define o conforto de quem habita o espaço.',
        visualPrompt: 'Ambiente interno minimalista com luz indireta quente',
        designTip: 'Equilíbrio refinado entre título amplo e corpo delicado.',
      },
      {
        kicker: 'ATEMPORALIDADE',
        headline: 'Projetos memoráveis atravessam décadas sem parecer datados',
        body: 'Tendências passam rápido; rigor estético e conforto permanecem.',
        visualPrompt: 'Interior atemporal sofisticado em tons quentes profundos',
        designTip: 'Preservar contraste AA+ entre champagne e malbec.',
      },
      {
        kicker: 'ATELIER',
        headline: 'Guarde esta referência para o seu próximo projeto autoral',
        body: 'Salve esta curadoria e envie para quem valoriza design atemporal.',
        visualPrompt: 'Fundo editorial luxuoso limpo com assinatura discreta',
        designTip: 'Encerramento sóbrio com assinatura elegante.',
      },
    ],
    caption:
      'O luxo silencioso não grita por atenção: ele se revela na proporção, na luz e na escolha honesta dos materiais.\n\nSalve esta curadoria para referência.',
    hashtags: ['#arquitetura', '#designautoral', '#quietluxury', '#interiores'],
  },
  {
    id: 'legal_consulting_ivory',
    name: 'Parecer Estratégico',
    nicheLabel: 'Direito & Consultoria',
    category: 'direito',
    tagline: 'Estética editorial suíça clara para advogados, contadores e consultores.',
    platform: 'linkedin',
    imageFormat: 'feed_portrait',
    visualStyle: 'magazine_serif',
    paletteId: 'swiss_ivory',
    scriptModel: 'aida_conversion',
    tone: 'Formal acessível, técnico e confiável',
    objective: 'Traduzir temas jurídicos ou regulatórios complexos em clareza prática',
    targetAudience: 'Empresários, sócios e gestores que precisam prevenir riscos',
    cta: 'Salve este checklist preventivo e compartilhe com sua diretoria.',
    typographyPatch: {
      headingFont: 'Merriweather',
      bodyFont: 'Inter',
      headingWeight: 700,
      bodyWeight: 500,
      headingUppercase: false,
      bodyEmphasisStyle: 'accent_bar',
    },
    slides: [
      {
        kicker: 'PARECER PREVENTIVO',
        headline: '4 cláusulas que toda empresa precisa revisar antes de assinar contratos B2B',
        body: 'Prevenir litígios custa uma fração do impacto financeiro e reputacional de um conflito.',
        visualPrompt: 'Estética editorial suíça clara com tipografia clássica limpa',
        designTip: 'Paleta marfim suíça com tinta escura de altíssima legibilidade.',
      },
      {
        kicker: 'CLÁUSULA 01',
        headline: 'Escopo detalhado e critérios objetivos de entrega',
        body: 'Evite termos genéricos como “suporte contínuo”; defina limites, prazos e aceites formais.',
        visualPrompt: 'Composição editorial minimalista clara com linhas estruturais',
        designTip: 'Clareza jurídica sem jargão desnecessário.',
      },
      {
        kicker: 'CLÁUSULA 02',
        headline: 'Propriedade intelectual sobre materiais e códigos produzidos',
        body: 'Deixe explícito quem detém direitos de uso, licença e titularidade após a quitação.',
        visualPrompt: 'Detalhe arquitetônico limpo em tons claros e grafite',
        designTip: 'Mantenha foco em uma única cláusula por slide.',
      },
      {
        kicker: 'CLÁUSULA 03',
        headline: 'Confidencialidade e proteção de dados alinhadas à LGPD',
        body: 'Defina responsabilidades claras sobre armazenamento, acesso e descarte de dados sensíveis.',
        visualPrompt: 'Fundo editorial claro minimalista com acento sóbrio',
        designTip: 'Linguagem objetiva transmite segurança institucional.',
      },
      {
        kicker: 'CLÁUSULA 04',
        headline: 'Condições equilibradas de rescisão e aviso prévio',
        body: 'Regras transparentes de saída evitam bloqueios operacionais e multas desproporcionais.',
        visualPrompt: 'Layout editorial estruturado com simetria suíça',
        designTip: 'Ritmo uniforme de 15–20 palavras por corpo.',
      },
      {
        kicker: 'GOVERNANÇA',
        headline: 'Contrato claro protege o relacionamento comercial das duas partes',
        body: 'Salve este checklist e consulte assessoria especializada antes de fechar novos acordos.',
        visualPrompt: 'Cartão claro editorial limpo com assinatura institucional',
        designTip: 'Assinatura profissional discreta no rodapé.',
      },
    ],
    caption:
      'Bons contratos não existem para criar burocracia — existem para dar previsibilidade e proteger quem cumpre o combinado.\n\nSalve este checklist preventivo.',
    hashtags: ['#direitoempresarial', '#governanca', '#contratos', '#consultoria'],
  },
  {
    id: 'creator_contrarian_monolith',
    name: 'Manifesto de Autoridade',
    nicheLabel: 'Creator & Marca Pessoal',
    category: 'creator',
    tagline: 'Alto impacto visual monolítico para opiniões fortes, viralização e comunidade.',
    platform: 'instagram',
    imageFormat: 'feed_portrait',
    visualStyle: 'high_contrast_monolith',
    paletteId: 'pinterest_terracotta',
    scriptModel: 'myth_vs_truth',
    tone: 'Autêntico, firme e memorável',
    objective: 'Gerar compartilhamentos nos Stories, debates saudáveis e novos seguidores',
    targetAudience: 'Criadores de conteúdo, especialistas e fundadores construindo marca pessoal',
    cta: 'Concorda ou discorda? Comente seu ponto de vista e envie para um criador.',
    typographyPatch: {
      headingFont: 'Bricolage Grotesque',
      bodyFont: 'Plus Jakarta Sans',
      headingWeight: 700,
      bodyWeight: 500,
      headingUppercase: false,
      bodyEmphasisStyle: 'luminous_card',
    },
    slides: [
      {
        kicker: 'OPINIÃO EDITORIAL',
        headline: 'Postar todo dia sem ponto de vista só acelera sua invisibilidade',
        body: 'O algoritmo não premia volume genérico: ele amplifica ideias que as pessoas têm orgulho de repostar.',
        visualPrompt: 'Estética editorial de alto contraste com textura orgânica quente e iluminação forte',
        designTip: 'Gancho contrarian direto com máximo impacto tipográfico.',
      },
      {
        kicker: 'A ARMADILHA',
        headline: 'Copiar o que viralizou ontem faz você soar igual a todo mundo hoje',
        body: 'Audiências maduras reconhecem em 2 segundos quando um texto foi reciclado sem vivência própria.',
        visualPrompt: 'Composição monolítica minimalista em tons quentes profundos',
        designTip: 'Mantenha frases secas e rítmicas.',
      },
      {
        kicker: 'O ANTÍDOTO',
        headline: 'Documente decisões reais, erros honestos e critérios próprios',
        body: 'Sua experiência específica é o único ativo editorial que nenhuma cópia consegue replicar.',
        visualPrompt: 'Cena de estúdio criativo minimalista com sombra dramática',
        designTip: 'Destaque o corpo com cartão sutil de contraste.',
      },
      {
        kicker: 'CONSISTÊNCIA REAL',
        headline: '2 carrosséis memoráveis por semana vencem 7 posts esquecíveis',
        body: 'Profundidade constrói fãs fiéis; pressa constrói apenas métricas vazias de alcance.',
        visualPrompt: 'Contraste geométrico minimalista 2 vs 7',
        designTip: 'Números contrastados aumentam retenção visual.',
      },
      {
        kicker: 'IDENTIDADE',
        headline: 'Defina 3 teses pelas quais você quer ser reconhecido neste ano',
        body: 'Repetição inteligente da sua tese sob novos ângulos cria memória de marca duradoura.',
        visualPrompt: 'Três linhas editoriais luminosas em fundo escuro quente',
        designTip: 'Alinhamento consistente reforça assinatura autoral.',
      },
      {
        kicker: 'DEBATE ABERTO',
        headline: 'Você prefere postar mais rápido ou construir repertório memorável?',
        body: 'Comente sua visão abaixo e compartilhe este manifesto nos seus Stories.',
        visualPrompt: 'Fundo editorial limpo de alto impacto com assinatura do criador',
        designTip: 'CTA conversacional impulsiona comentários e compartilhamentos.',
      },
    ],
    caption:
      'Frequência sem identidade vira ruído. Um ponto de vista claro, bem editado e sustentado por prática constrói marca de verdade.\n\nQual tese você defende no seu mercado?',
    hashtags: ['#marcapessoal', '#criacaodeconteudo', '#posicionamento', '#autoridade'],
  },
];

export function applyNicheTemplateToWorkspace(
  template: EditorialNicheTemplate,
  currentBriefing: CarouselBriefing,
  currentTypography: TypographySettings,
  currentResult: GeneratedCarouselResult,
  mode: 'full_template' | 'style_only'
): {
  briefing: CarouselBriefing;
  typography: TypographySettings;
  carouselResult: GeneratedCarouselResult;
} {
  const palette = COLOR_PALETTES.find((p) => p.id === template.paletteId);
  const nextTypography: TypographySettings = {
    ...currentTypography,
    headingFont: template.typographyPatch.headingFont,
    bodyFont: template.typographyPatch.bodyFont,
    headingWeight: template.typographyPatch.headingWeight,
    bodyWeight: template.typographyPatch.bodyWeight,
    headingUppercase: template.typographyPatch.headingUppercase,
    bodyEmphasisStyle: template.typographyPatch.bodyEmphasisStyle,
    useCustomTextColors: false,
    useCustomBodyColor: false,
    ...(palette
      ? {
          headingColor: palette.text,
          bodyColor: palette.text,
          accentColor: palette.accent,
        }
      : {}),
  };

  if (mode === 'style_only') {
    const nextBriefing: CarouselBriefing = {
      ...currentBriefing,
      imageFormat: template.imageFormat,
      visualStyle: template.visualStyle,
      paletteId: template.paletteId,
    };
    return {
      briefing: nextBriefing,
      typography: nextTypography,
      carouselResult: currentResult,
    };
  }

  const nextBriefing: CarouselBriefing = {
    ...currentBriefing,
    theme: template.slides[0]?.headline || currentBriefing.theme,
    platform: template.platform,
    imageFormat: template.imageFormat,
    visualStyle: template.visualStyle,
    paletteId: template.paletteId,
    scriptModel: template.scriptModel,
    tone: template.tone,
    objective: template.objective,
    targetAudience: template.targetAudience,
    cta: template.cta,
    slideCount: template.slides.length,
  };

  const nextSlides: SlideItem[] = template.slides.map((s, idx) => ({
    id: `tpl_${template.id}_s_${idx + 1}`,
    slideNumber: idx + 1,
    kicker: s.kicker,
    headline: s.headline,
    body: s.body,
    visualPrompt: s.visualPrompt,
    designTip: s.designTip,
  }));

  const nextResult: GeneratedCarouselResult = {
    ...currentResult,
    title: template.slides[0]?.headline || template.name,
    slides: nextSlides,
    caption: template.caption,
    hashtags: [...template.hashtags],
    mentorSummary: `Template "${template.name}" (${template.nicheLabel}) aplicado com estrutura editorial validada.`,
  };

  return {
    briefing: nextBriefing,
    typography: nextTypography,
    carouselResult: nextResult,
  };
}

export interface GuidedPilotStepEvaluation {
  stepId: EditorialStepId;
  order: number;
  title: string;
  goal: string;
  isReady: boolean;
  readinessText: string;
  aiActionLabel: string;
  nextStepId: EditorialStepId | null;
  nextStepLabel: string | null;
}

export function evaluateStagePilotReadiness(
  stepId: EditorialStepId,
  briefing: CarouselBriefing,
  slides: SlideItem[],
  hasDesignPlan: boolean,
  auditScore: number | null
): GuidedPilotStepEvaluation {
  const activeColors = getActiveColors(briefing);
  const contrast = getContrastRatio(activeColors.bg, activeColors.text);

  switch (stepId) {
    case 'briefing': {
      const ready =
        briefing.theme.trim().length >= 8 &&
        briefing.targetAudience.trim().length >= 5 &&
        briefing.objective.trim().length >= 5;
      return {
        stepId,
        order: 1,
        title: 'Briefing Estratégico',
        goal: 'Defina tema, público e objetivo — ou aplique um template pronto por nicho.',
        isReady: ready,
        readinessText: ready
          ? 'Briefing pronto para virar roteiro de alta retenção'
          : 'Preencha Tema, Público e Objetivo para liberar o melhor resultado',
        aiActionLabel: 'Gerar Carrossel com IA',
        nextStepId: 'copy',
        nextStepLabel: '02. Copy',
      };
    }
    case 'copy': {
      const filledSlides = slides.filter((s) => s.headline.trim().length > 4 && s.body.trim().length > 8).length;
      const ready = slides.length >= 4 && filledSlides === slides.length;
      return {
        stepId,
        order: 2,
        title: 'Roteiro & Copy',
        goal: 'Refine gancho, progressão narrativa e CTA antes da direção visual.',
        isReady: ready,
        readinessText: ready
          ? `${slides.length} slides com headline e corpo preenchidos`
          : `${filledSlides}/${slides.length} slides completos — gere ou refine o roteiro`,
        aiActionLabel: 'Gerar Copy IA',
        nextStepId: 'design',
        nextStepLabel: '03. Design',
      };
    }
    case 'design': {
      const ready = contrast >= 4.5;
      return {
        stepId,
        order: 3,
        title: 'Direção de Arte & Design',
        goal: 'Valide paleta WCAG AA+, estilo visual e identidade antes do estúdio.',
        isReady: ready,
        readinessText: ready
          ? `Contraste WCAG ${contrast.toFixed(1)}:1 aprovado${hasDesignPlan ? ' · Plano IA ativo' : ''}`
          : `Contraste atual ${contrast.toFixed(1)}:1 abaixo de 4.5:1 — ajuste a paleta`,
        aiActionLabel: 'Planejar Arte IA',
        nextStepId: 'studio',
        nextStepLabel: '04. Slides',
      };
    }
    case 'studio': {
      const ready = slides.length >= 4 && contrast >= 4.5;
      return {
        stepId,
        order: 4,
        title: 'Estúdio de Slides',
        goal: 'Aplique um template por nicho em 1 clique ou ajuste o layout final de cada slide.',
        isReady: ready,
        readinessText: `${slides.length} slides montados · formato pronto para auditoria`,
        aiActionLabel: 'Polir Slide Ativo IA',
        nextStepId: 'audit',
        nextStepLabel: '05. Auditoria',
      };
    }
    case 'audit': {
      const ready = auditScore !== null && auditScore >= 80;
      return {
        stepId,
        order: 5,
        title: 'Auditoria 8D & QA',
        goal: 'Corrija gargalos matemáticos, retóricos e visuais em 1 clique antes de exportar.',
        isReady: ready,
        readinessText:
          auditScore !== null
            ? `Pontuação auditada: ${Math.round(auditScore)}/100`
            : 'Execute a auditoria ou aplique as correções cirúrgicas 8D',
        aiActionLabel: 'Rodar Auditoria IA',
        nextStepId: 'publish',
        nextStepLabel: '06. Publicar',
      };
    }
    case 'publish':
    default:
      return {
        stepId: 'publish',
        order: 6,
        title: 'Publicar & Exportar',
        goal: 'Exporte em PNG/PDF/ZIP de alta resolução e copie a legenda otimizada.',
        isReady: slides.length > 0,
        readinessText: `${slides.length} lâminas prontas para download em lote`,
        aiActionLabel: 'Exportar ZIP Completo',
        nextStepId: null,
        nextStepLabel: null,
      };
  }
}
