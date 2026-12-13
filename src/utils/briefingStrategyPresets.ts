import {
  getPlatformSpec,
  type CarouselBriefing,
  type PlatformId,
} from './carouselLogic.ts';

export type StrategyFieldKey = 'objective' | 'tone' | 'targetAudience' | 'cta';

export type EditorialDomainId =
  | 'faith_bible_devotional'
  | 'app_saas_tech'
  | 'education_courses'
  | 'health_wellness'
  | 'finance_business'
  | 'ecommerce_retail'
  | 'local_services_clinic'
  | 'events_launches'
  | 'marketing_creator'
  | 'general_editorial';

export interface StrategyPresetOption {
  id: string;
  label: string;
  value: string;
  tag: string;
  reason: string;
  recommended?: boolean;
}

export interface StrategyPresetPack {
  domainId: EditorialDomainId;
  domainLabel: string;
  source: 'contextual_engine' | 'gemini';
  themeSignature: string;
  objectives: StrategyPresetOption[];
  tones: StrategyPresetOption[];
  audiences: StrategyPresetOption[];
  ctas: StrategyPresetOption[];
}

function normalizeText(value: string | undefined | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface DomainRule {
  id: EditorialDomainId;
  label: string;
  keywords: RegExp[];
}

const DOMAIN_RULES: DomainRule[] = [
  {
    id: 'faith_bible_devotional',
    label: 'Fé, Bíblia & Devocional',
    keywords: [
      /\bbibli[ac]/i,
      /\bdevocional/i,
      /\bevangelh/i,
      /\bigreja/i,
      /\bcrista[os]?/i,
      /\bjesus\b/i,
      /\bdeus\b/i,
      /\boracao\b/i,
      /\bversicul/i,
      /\bteologia/i,
      /\bcelula/i,
      /\bministerio/i,
      /\bespiritual/i,
      /\bsalmos?\b/i,
      /\bpregacao/i,
    ],
  },
  {
    id: 'app_saas_tech',
    label: 'Aplicativos, SaaS & Tecnologia',
    keywords: [
      /\baplicativo/i,
      /\bapp\b/i,
      /\bsaas\b/i,
      /\bsoftware/i,
      /\bsistema/i,
      /\bplataforma\b/i,
      /\binteligencia artificial\b/i,
      /\bautomacao/i,
      /\bferramenta/i,
      /\bdados\b/i,
      /\bcodigo\b/i,
      /\btecnologia/i,
      /\bprodutividade/i,
    ],
  },
  {
    id: 'health_wellness',
    label: 'Saúde, Bem-Estar & Fitness',
    keywords: [
      /\bsaude\b/i,
      /\btreino/i,
      /\bacademia/i,
      /\bemagrec/i,
      /\bnutri/i,
      /\bdieta/i,
      /\bpsicolog/i,
      /\bansiedade/i,
      /\bsono\b/i,
      /\bmeditac/i,
      /\bbem[\s-]?estar/i,
      /\bfitness/i,
      /\bcorrida\b/i,
    ],
  },
  {
    id: 'finance_business',
    label: 'Finanças, Negócios & Vendas',
    keywords: [
      /\bfinanc/i,
      /\binvestiment/i,
      /\bdinheiro/i,
      /\brenda\b/i,
      /\blucro/i,
      /\bvendas?\b/i,
      /\bfaturamento/i,
      /\bempresa/i,
      /\bgestao\b/i,
      /\bempreend/i,
      /\bnegocio/i,
      /\bb2b\b/i,
      /\bclientes?\b/i,
    ],
  },
  {
    id: 'education_courses',
    label: 'Educação, Estudos & Mentoria',
    keywords: [
      /\bestudo/i,
      /\bcurso/i,
      /\bmentoria/i,
      /\baula/i,
      /\bconcurso/i,
      /\benem\b/i,
      /\bingles\b/i,
      /\bidioma/i,
      /\baprender/i,
      /\bleitura/i,
      /\blivro/i,
      /\bprofessor/i,
      /\bescola/i,
    ],
  },
  {
    id: 'ecommerce_retail',
    label: 'E-commerce, Loja & Produtos',
    keywords: [
      /\bloja\b/i,
      /\be[\s-]?commerce/i,
      /\bproduto/i,
      /\bmoda\b/i,
      /\broupa/i,
      /\bcosmetic/i,
      /\bperfume/i,
      /\bpromocao/i,
      /\bdesconto/i,
      /\bcatalogo/i,
      /\bfrete\b/i,
    ],
  },
  {
    id: 'local_services_clinic',
    label: 'Clínicas, Estética & Serviços Locais',
    keywords: [
      /\bclinica/i,
      /\bodonto/i,
      /\bdentista/i,
      /\bestetica/i,
      /\badvoga/i,
      /\bcontabil/i,
      /\barquitet/i,
      /\bimobili/i,
      /\brestaurante/i,
      /\bcafeteria/i,
      /\bsalao\b/i,
      /\bagendamento/i,
    ],
  },
  {
    id: 'events_launches',
    label: 'Eventos, Workshops & Lançamentos',
    keywords: [
      /\bevento/i,
      /\bworkshop/i,
      /\bpalestra/i,
      /\bcongresso/i,
      /\bimersao/i,
      /\blive\b/i,
      /\bwebinar/i,
      /\blançamento/i,
      /\blancamento/i,
      /\bingresso/i,
      /\binscricao/i,
    ],
  },
  {
    id: 'marketing_creator',
    label: 'Marketing Digital & Conteúdo',
    keywords: [
      /\bcarrossel/i,
      /\binstagram\b/i,
      /\btiktok\b/i,
      /\bmarketing/i,
      /\bcopywriting/i,
      /\bconteudo/i,
      /\bseguidores/i,
      /\bengajamento/i,
      /\bmarca pessoal/i,
      /\btrafego/i,
      /\breels\b/i,
    ],
  },
];

export function detectEditorialDomain(theme: string | undefined | null): {
  domainId: EditorialDomainId;
  domainLabel: string;
  isAppLike: boolean;
} {
  const norm = normalizeText(theme);
  const isAppLike = /\b(aplicativo|app|software|saas|ferramenta|plataforma|sistema)\b/i.test(norm);

  if (!norm) {
    return {
      domainId: 'general_editorial',
      domainLabel: 'Editorial Estratégico Geral',
      isAppLike: false,
    };
  }

  let bestId: EditorialDomainId = 'general_editorial';
  let bestLabel = 'Editorial Estratégico Geral';
  let bestScore = 0;

  for (const rule of DOMAIN_RULES) {
    let score = 0;
    const weight =
      rule.id === 'faith_bible_devotional'
        ? 6
        : rule.id === 'local_services_clinic' || rule.id === 'health_wellness'
        ? 4
        : rule.id === 'education_courses'
        ? 2
        : 3;
    for (const pattern of rule.keywords) {
      if (pattern.test(norm)) {
        score += weight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = rule.id;
      bestLabel = rule.label;
    }
  }

  return { domainId: bestId, domainLabel: bestLabel, isAppLike };
}

function getPlatformActionNoun(platform: PlatformId): {
  surface: string;
  linkAction: string;
  dmAction: string;
  saveAction: string;
} {
  switch (platform) {
    case 'whatsapp':
      return {
        surface: 'WhatsApp',
        linkAction: 'responder esta mensagem para receber o link direto',
        dmAction: 'tocar aqui e chamar no WhatsApp agora',
        saveAction: 'encaminhar este conteúdo para quem precisa ver hoje',
      };
    case 'linkedin':
      return {
        surface: 'LinkedIn',
        linkAction: 'acessar o link no primeiro comentário',
        dmAction: 'enviar uma mensagem direta para conversar',
        saveAction: 'salvar este guia e compartilhar com sua rede profissional',
      };
    case 'youtube':
      return {
        surface: 'YouTube',
        linkAction: 'clicar no link fixado na descrição',
        dmAction: 'comentar abaixo para receber o material completo',
        saveAction: 'salvar na playlist e compartilhar com um amigo',
      };
    case 'pinterest':
      return {
        surface: 'Pinterest',
        linkAction: 'tocar no pin para acessar a página completa',
        dmAction: 'clicar em "Visitar" para ver todos os detalhes',
        saveAction: 'salvar este pin na sua pasta de referências',
      };
    case 'website':
    case 'google':
      return {
        surface: 'Site / Google',
        linkAction: 'clicar no botão da página para começar agora',
        dmAction: 'preencher o formulário rápido e garantir acesso',
        saveAction: 'favoritar este guia e compartilhar com sua equipe',
      };
    case 'tiktok':
      return {
        surface: 'TikTok',
        linkAction: 'clicar no link da bio para testar grátis',
        dmAction: 'comentar "QUERO" para receber no privado',
        saveAction: 'favoritar este carrossel e enviar para alguém que precisa',
      };
    case 'instagram':
    default:
      return {
        surface: 'Instagram',
        linkAction: 'clicar no link da bio agora',
        dmAction: 'comentar a palavra-chave para receber no Direct',
        saveAction: 'salvar este carrossel e enviar para alguém que precisa',
      };
  }
}

interface DomainPresetTemplates {
  objectives: Omit<StrategyPresetOption, 'id'>[];
  tones: Omit<StrategyPresetOption, 'id'>[];
  audiences: Omit<StrategyPresetOption, 'id'>[];
  ctas: (ctx: {
    platform: ReturnType<typeof getPlatformActionNoun>;
    isAppLike: boolean;
  }) => Omit<StrategyPresetOption, 'id'>[];
}

const DOMAIN_TEMPLATES: Record<EditorialDomainId, DomainPresetTemplates> = {
  faith_bible_devotional: {
    objectives: [
      {
        label: 'Downloads & Testes do Aplicativo',
        value: 'Gerar downloads qualificados e primeiros acessos ao aplicativo bíblico com foco em rotina devocional diária',
        tag: 'Conversão',
        reason: 'Converte leitores inspirados diretamente em novos usuários ativos do app.',
        recommended: true,
      },
      {
        label: 'Salvamentos & Leitura Recorrente',
        value: 'Gerar alto volume de salvamentos como guia prático de estudo bíblico para consulta diária',
        tag: 'Retenção',
        reason: 'Conteúdos devocionais salváveis aumentam drasticamente a entrega orgânica.',
        recommended: true,
      },
      {
        label: 'Compartilhamento em Grupos & Células',
        value: 'Estimular compartilhamentos orgânicos em grupos de igreja, células e famílias no WhatsApp e Instagram',
        tag: 'Alcance',
        reason: 'Público cristão compartilha muito recursos edificantes com a comunidade.',
      },
      {
        label: 'Autoridade & Confiança Ministerial',
        value: 'Construir autoridade e credibilidade como ferramenta confiável para estudo profundo das Escrituras',
        tag: 'Autoridade',
        reason: 'Essencial para conquistar líderes, pastores e estudantes sérios da Bíblia.',
      },
      {
        label: 'Engajamento nos Comentários & DM',
        value: 'Gerar conversas genuínas nos comentários e envios do link no Direct com palavra-chave',
        tag: 'Engajamento',
        reason: 'Aumenta a relevância do perfil e cria um funil simples via automação ou DM.',
      },
      {
        label: 'Criar Hábito Devocional (Retenção)',
        value: 'Motivar leitores a manterem constância na leitura bíblica diária usando planos guiados',
        tag: 'Hábito',
        reason: 'Ataca a maior dor do nicho: começar a ler a Bíblia e parar no meio.',
      },
      {
        label: 'Cliques no Link da Bio / Página',
        value: 'Direcionar tráfego qualificado para o link da bio com demonstração dos recursos de estudo',
        tag: 'Tráfego',
        reason: 'Ideal para campanhas de lançamento ou destaque de novas funções.',
      },
    ],
    tones: [
      {
        label: 'Acolhedor, Claro & Inspirador',
        value: 'Acolhedor, claro, respeitoso e inspirador — acessível para qualquer pessoa começar hoje',
        tag: 'Devocional',
        reason: 'Cria conexão emocional imediata sem soar distante ou excessivamente formal.',
        recommended: true,
      },
      {
        label: 'Didático & Aplicável no Dia a Dia',
        value: 'Didático, organizado e altamente prático, conectando a Bíblia à rotina real',
        tag: 'Ensino',
        reason: 'Perfeito para mostrar recursos de estudo, planos de leitura e explicações.',
        recommended: true,
      },
      {
        label: 'Pastoral, Sereno & Confiável',
        value: 'Pastoral, sereno, reverente e confiável, transmitindo solidez espiritual e cuidado',
        tag: 'Confiança',
        reason: 'Excelente para falar com lideranças, famílias e leitores tradicionais.',
      },
      {
        label: 'Jovem, Direto & Contemporâneo',
        value: 'Jovem, contemporâneo, leve e direto ao ponto, sem perder a profundidade bíblica',
        tag: 'Nova Geração',
        reason: 'Aumenta retenção nos Stories/Reels para jovens adultos e universitários.',
      },
      {
        label: 'Expositivo & Profundo (Estudo)',
        value: 'Expositivo, fiel ao texto bíblico e estruturado para quem ama estudar contexto histórico',
        tag: 'Teologia',
        reason: 'Atrai estudantes de teologia, professores de EBD e pregadores.',
      },
      {
        label: 'Motivador & Orientado a Hábito',
        value: 'Encorajador, empático e orientado à ação diária sem culpa ou peso',
        tag: 'Constância',
        reason: 'Vence a objeção de "não tenho tempo" com passos leves de 5 a 10 minutos.',
      },
      {
        label: 'Editorial Moderno & Tecnológico',
        value: 'Editorial moderno, limpo e confiante, unindo fé genuína com praticidade digital',
        tag: 'App / Tech',
        reason: 'Posiciona o aplicativo como uma ferramenta moderna e indispensável.',
      },
    ],
    audiences: [
      {
        label: 'Cristãos em Busca de Rotina Devocional',
        value: 'Jovens e adultos cristãos que desejam criar constância na leitura bíblica diária mesmo com a rotina corrida',
        tag: 'Público Principal',
        reason: 'Maior fatia do mercado e maior urgência por planos guiados no celular.',
        recommended: true,
      },
      {
        label: 'Líderes de Célula, Pastores & EBD',
        value: 'Pastores, líderes de células, pequenos grupos e professores de Escola Bíblica que preparam estudos semanais',
        tag: 'Multiplicadores',
        reason: 'Um único líder influencia e recomenda o app para dezenas de membros.',
        recommended: true,
      },
      {
        label: 'Iniciantes na Leitura da Bíblia',
        value: 'Novos convertidos e iniciantes que querem entender a Bíblia com clareza, sem se perder em termos difíceis',
        tag: 'Iniciantes',
        reason: 'Buscam leitura guiada, explicações simples e linguagem acessível.',
      },
      {
        label: 'Estudantes de Teologia & Aprofundamento',
        value: 'Estudantes de teologia, seminaristas e leitores que buscam referências cruzadas, comentários e contexto histórico',
        tag: 'Estudo Profundo',
        reason: 'Alta valorização de recursos avançados de pesquisa e anotações.',
      },
      {
        label: 'Jovens & Universitários Conectados',
        value: 'Jovens cristãos de 18 a 30 anos que consomem conteúdo espiritual no celular e gostam de planos interativos',
        tag: 'Digital Native',
        reason: 'Forte afinidade com apps mobile, áudio-devocionais e compartilhamento em Stories.',
      },
      {
        label: 'Famílias & Pais Cristãos',
        value: 'Casais e pais cristãos que desejam cultivar momentos de devocional e estudo bíblico em família',
        tag: 'Família',
        reason: 'Excelente aderência a planos temáticos e leitura compartilhada.',
      },
      {
        label: 'Profissionais sem Tempo (Devocional Rápido)',
        value: 'Profissionais e empreendedores cristãos que precisam de devocionais objetivos de 5 a 10 minutos pela manhã',
        tag: 'Rotina Corrida',
        reason: 'Respondem muito bem a benefícios de praticidade, áudio e lembretes diários.',
      },
    ],
    ctas: ({ platform, isAppLike }) => [
      {
        label: isAppLike ? 'Baixar o App Grátis (Link)' : 'Começar Plano de Leitura',
        value: isAppLike
          ? `Toque no link da bio para baixar o app gratuitamente e começar seu plano bíblico de 7 dias hoje`
          : `Clique no link da bio e comece gratuitamente seu plano guiado de leitura bíblica hoje`,
        tag: 'Conversão Direta',
        reason: 'Chamada clara, benefício imediato e baixíssima fricção (grátis + 7 dias).',
        recommended: true,
      },
      {
        label: 'Palavra-Chave nos Comentários / DM',
        value: `Comente "BIBLIA" abaixo para receber o link direto ${isAppLike ? 'do aplicativo' : 'do guia de estudo'} no seu privado`,
        tag: 'Engajamento + Link',
        reason: 'Multiplica o alcance orgânico enquanto entrega o link individualmente.',
        recommended: true,
      },
      {
        label: 'Salvar para o Devocional de Amanhã',
        value: `Salve este conteúdo para aplicar no seu devocional de amanhã cedo e não perder o passo a passo`,
        tag: 'Salvamento',
        reason: 'Sinaliza utilidade prática imediata para o algoritmo de entrega.',
      },
      {
        label: 'Compartilhar com Grupo ou Célula',
        value: `Envie agora para um amigo, familiar ou grupo da sua igreja que deseja ler mais a Bíblia este ano`,
        tag: 'Compartilhamento',
        reason: 'Gera crescimento viral orgânico altamente qualificado.',
      },
      {
        label: 'Testar Recurso de Estudo Hoje',
        value: `Acesse o link em ${platform.surface} e experimente agora as anotações e planos de estudo guiados`,
        tag: 'Experimentação',
        reason: 'Foca na descoberta prática das funcionalidades do aplicativo.',
      },
      {
        label: 'Interação Comunitária (Pergunta)',
        value: `Qual livro da Bíblia você está lendo esta semana? Comente abaixo para trocarmos aprendizados`,
        tag: 'Comunidade',
        reason: 'Constrói vínculo autêntico e aquece a audiência para futuras ofertas.',
      },
      {
        label: 'Seguir para Dicas Diárias',
        value: `Siga o perfil para receber guias práticos de leitura bíblica e devocionais aplicáveis toda semana`,
        tag: 'Crescimento',
        reason: 'Ideal para transformar visitantes frios em seguidores recorrentes.',
      },
    ],
  },

  app_saas_tech: {
    objectives: [
      {
        label: 'Instalações & Cadastros Gratuitos',
        value: 'Gerar downloads, testes gratuitos e novos usuários ativos demonstrando ganho imediato de tempo',
        tag: 'Aquisição',
        reason: 'Converte curiosidade técnica em ativação real no produto.',
        recommended: true,
      },
      {
        label: 'Autoridade & Prova de Valor',
        value: 'Gerar salvamentos e autoridade imediata mostrando como resolver uma dor real em poucos cliques',
        tag: 'Autoridade',
        reason: 'Educa o mercado e posiciona o app como a solução mais inteligente.',
        recommended: true,
      },
      {
        label: 'Cliques no Link / Demonstração',
        value: 'Direcionar leads qualificados para testar o aplicativo ou agendar demonstração pelo link',
        tag: 'Tráfego',
        reason: 'Foco direto em clique e passagem para a página do produto.',
      },
      {
        label: 'Educar sobre Recursos (Adoção)',
        value: 'Ensinar fluxos práticos passo a passo para aumentar retenção e uso diário da plataforma',
        tag: 'Retenção',
        reason: 'Carrosséis tutoriais têm altíssima taxa de salvamento e reenvio.',
      },
      {
        label: 'Quebra de Objeções (Antes vs Depois)',
        value: 'Comparar o método manual lento com a automação do app para acelerar a decisão de teste',
        tag: 'Persuasão',
        reason: 'Contraste visual e numérico convence rapidamente decisores ocupados.',
      },
      {
        label: 'Captura de Leads via Comentário',
        value: 'Gerar comentários com palavra-chave para envio automático do link de acesso ou template',
        tag: 'Funil DM',
        reason: 'Combina sinal forte de engajamento com conversão direta no inbox.',
      },
      {
        label: 'Compartilhamento entre Equipes',
        value: 'Criar um guia prático compartilhável entre colegas, gestores e times de operação',
        tag: 'Viral B2B',
        reason: 'Amplia a descoberta orgânica dentro de empresas e comunidades tech.',
      },
    ],
    tones: [
      {
        label: 'Prático, Direto & Orientado a Resultado',
        value: 'Didático, confiante e altamente prático — foco total em velocidade e resultado real',
        tag: 'Alta Conversão',
        reason: 'Público de tecnologia valoriza clareza, objetividade e zero enrolação.',
        recommended: true,
      },
      {
        label: 'Analítico & Baseado em Dados',
        value: 'Analítico, preciso e orientado a métricas, destacando horas economizadas e ganho mensurável',
        tag: 'Autoridade',
        reason: 'Eleva credibilidade instantânea perante gestores e profissionais.',
        recommended: true,
      },
      {
        label: 'Moderno, Limpo & Editorial',
        value: 'Editorial moderno, minimalista e inteligente, com linguagem simples mesmo para temas técnicos',
        tag: 'Produto',
        reason: 'Traduz recursos complexos em benefícios fáceis de entender no celular.',
      },
      {
        label: 'Provocador & Quebra de Padrão',
        value: 'Assertivo e provocador construtivo, expondo o custo invisível de continuar fazendo tudo manual',
        tag: 'Gancho Forte',
        reason: 'Excelente para travar a rolagem no Slide 01.',
      },
      {
        label: 'Amigável & Guia Passo a Passo',
        value: 'Próximo, acolhedor e passo a passo, removendo o medo de adotar uma nova ferramenta',
        tag: 'Onboarding',
        reason: 'Ideal para públicos iniciantes ou menos técnicos.',
      },
      {
        label: 'Visionário & Inovador',
        value: 'Inovador, estratégico e focado em tendências para posicionar quem adota à frente do mercado',
        tag: 'Tendência',
        reason: 'Desperta senso de oportunidade e diferenciação competitiva.',
      },
      {
        label: 'Consultivo & Executivo (B2B)',
        value: 'Consultivo, sóbrio e estratégico, pensado para tomadores de decisão e líderes de equipe',
        tag: 'Corporativo',
        reason: 'Perfeito para LinkedIn e propostas de alto valor.',
      },
    ],
    audiences: [
      {
        label: 'Profissionais que Buscam Produtividade',
        value: 'Profissionais digitais, autônomos e gestores que querem economizar horas por semana com tecnologia simples',
        tag: 'Público Principal',
        reason: 'Alta dor de falta de tempo e disposição rápida para testar apps.',
        recommended: true,
      },
      {
        label: 'Empreendedores & Pequenas Empresas',
        value: 'Donos de pequenos negócios e empreendedores digitais que precisam organizar processos sem equipe grande',
        tag: 'Decisores',
        reason: 'Tomam decisão de compra/uso no mesmo dia ao ver benefício claro.',
        recommended: true,
      },
      {
        label: 'Criadores de Conteúdo & Freelancers',
        value: 'Criadores, designers, consultores e freelancers que precisam produzir mais mantendo padrão profissional',
        tag: 'Creators',
        reason: 'Adotam novas ferramentas rapidamente e compartilham descobertas.',
      },
      {
        label: 'Líderes de Equipe & Gestores B2B',
        value: 'Coordenadores, gerentes de operação e líderes B2B focados em escala, controle e previsibilidade',
        tag: 'B2B / Gestão',
        reason: 'Alto LTV e interesse em recursos colaborativos e relatórios.',
      },
      {
        label: 'Iniciantes em Tecnologia / IA',
        value: 'Pessoas comuns e profissionais tradicionais que querem usar ferramentas modernas sem complicação técnica',
        tag: 'Sem Fricção',
        reason: 'Mercado gigante que responde bem a demonstrações visuais simples.',
      },
      {
        label: 'Estudantes & Concurseiros Conectados',
        value: 'Estudantes universitários e autodidatas que usam aplicativos mobile para organizar estudos e rotina',
        tag: 'Educação Tech',
        reason: 'Alto engajamento em redes sociais e adoção rápida no smartphone.',
      },
      {
        label: 'Entusiastas & Early Adopters',
        value: 'Early adopters, profissionais de produto e apaixonados por inovação que testam lançamentos em primeira mão',
        tag: 'Inovadores',
        reason: 'Excelentes para validação inicial, feedback e boca a boca.',
      },
    ],
    ctas: ({ platform, isAppLike }) => [
      {
        label: isAppLike ? 'Testar o App Grátis Agora' : 'Acessar Ferramenta pelo Link',
        value: `Toque no link (${platform.surface}) para testar gratuitamente agora e ver o resultado em menos de 2 minutos`,
        tag: 'Conversão Direta',
        reason: 'Reduz risco a zero com teste grátis e promessa de tempo curto.',
        recommended: true,
      },
      {
        label: 'Comentar Palavra-Chave (Link no DM)',
        value: `Comente "APP" agora para receber o link direto e o guia rápido de configuração no seu privado`,
        tag: 'Funil DM',
        reason: 'Impulsiona entrega orgânica e qualifica interessados automaticamente.',
        recommended: true,
      },
      {
        label: 'Salvar Checklist para Aplicar',
        value: `Salve este carrossel para consultar o passo a passo quando for configurar seu fluxo hoje`,
        tag: 'Salvamento',
        reason: 'Aumenta o tempo de retenção e o sinal de valor editorial.',
      },
      {
        label: 'Enviar para Equipe / Sócio',
        value: `Compartilhe este guia com seu time ou sócio que ainda perde horas fazendo esse processo manualmente`,
        tag: 'Viralização',
        reason: 'Gera compartilhamentos qualificados em conversas privadas.',
      },
      {
        label: 'Chamar no Direto para Demo',
        value: `Prefere ver aplicado ao seu cenário? ${platform.dmAction}`,
        tag: 'Consultivo',
        reason: 'Ótimo para soluções de ticket maior ou planos empresariais.',
      },
      {
        label: 'Baixar Template / Guia Complementar',
        value: `Acesse o link da bio para baixar o modelo pronto e começar a usar ainda hoje`,
        tag: 'Isca Digital',
        reason: 'Converte leitores que ainda estão pesquisando antes de assinar.',
      },
      {
        label: 'Seguir para Mais Automações',
        value: `Siga o perfil para receber novos fluxos práticos e ferramentas testadas toda semana`,
        tag: 'Audiência',
        reason: 'Alimenta o topo de funil de forma recorrente.',
      },
    ],
  },

  education_courses: {
    objectives: [
      {
        label: 'Salvamentos como Material de Estudo',
        value: 'Gerar alto índice de salvamentos entregando um resumo estruturado e fácil de revisar',
        tag: 'Retenção',
        reason: 'Carrosséis didáticos são o formato #1 de salvamento orgânico.',
        recommended: true,
      },
      {
        label: 'Inscrições em Curso, Aula ou Mentoria',
        value: 'Converter leitores interessados em inscritos na aula gratuita, lista de espera ou mentoria',
        tag: 'Conversão',
        reason: 'Demonstra didática na prática antes de pedir o cadastro.',
        recommended: true,
      },
      {
        label: 'Autoridade Docente & Confiança',
        value: 'Posicionar a marca como referência didática capaz de simplificar assuntos complexos',
        tag: 'Autoridade',
        reason: 'Quem ensina com clareza vende sem precisar forçar.',
      },
      {
        label: 'Captação de Leads com PDF/Guia',
        value: 'Captar contatos qualificados oferecendo um checklist ou plano de estudos complementar',
        tag: 'Captação',
        reason: 'Constrói base própria no WhatsApp ou e-mail.',
      },
      {
        label: 'Compartilhamento entre Colegas',
        value: 'Estimular envio entre estudantes, grupos de estudo e colegas de profissão',
        tag: 'Alcance',
        reason: 'Multiplica o alcance para pessoas com o mesmo interesse.',
      },
      {
        label: 'Engajamento com Dúvidas Reais',
        value: 'Abrir espaço nos comentários para mapear dúvidas e gerar ideias de novos conteúdos',
        tag: 'Comunidade',
        reason: 'Aumenta interação e revela objeções reais de compra.',
      },
      {
        label: 'Quebra de Mitos de Aprendizado',
        value: 'Corrigir erros comuns de estudo para destacar a eficiência do seu método',
        tag: 'Diferenciação',
        reason: 'Cria contraste imediato entre estudar muito e estudar certo.',
      },
    ],
    tones: [
      {
        label: 'Didático, Estruturado & Claro',
        value: 'Didático, bem estruturado e cristalino — transforma teoria difícil em passos simples',
        tag: 'Ensino',
        reason: 'Maximiza compreensão rápida no celular.',
        recommended: true,
      },
      {
        label: 'Mentor Confiante & Encorajador',
        value: 'Mentor experiente, encorajador e prático, guiando o aluno passo a passo',
        tag: 'Mentoria',
        reason: 'Equilibra autoridade técnica com proximidade humana.',
        recommended: true,
      },
      {
        label: 'Objetivo & Sem Enrolação',
        value: 'Direto ao ponto, objetivo e focado em revisão rápida para quem tem pouco tempo',
        tag: 'Eficiência',
        reason: 'Ótimo para mapas mentais, resumos e checklists.',
      },
      {
        label: 'Inspirador & Orientado a Disciplina',
        value: 'Inspirador, firme e motivador, reforçando consistência e progresso real',
        tag: 'Constância',
        reason: 'Ajuda o leitor a superar procrastinação e retomar os estudos.',
      },
      {
        label: 'Acadêmico Acessível',
        value: 'Rigoroso nas referências, porém explicado em português simples e exemplos cotidianos',
        tag: 'Credibilidade',
        reason: 'Conquista alunos exigentes sem assustar iniciantes.',
      },
      {
        label: 'Conversacional & Empático',
        value: 'Leve, empático e próximo, falando de igual para igual com quem está aprendendo',
        tag: 'Conexão',
        reason: 'Aumenta comentários e compartilhamentos.',
      },
      {
        label: 'Estratégico & Orientado a Prova/Carreira',
        value: 'Estratégico e focado em aprovação, performance e aplicação imediata no mercado',
        tag: 'Performance',
        reason: 'Forte apelo para concurseiros e transição de carreira.',
      },
    ],
    audiences: [
      {
        label: 'Estudantes & Autodidatas Disciplinados',
        value: 'Estudantes, universitários e autodidatas que buscam métodos práticos para aprender mais rápido e reter conteúdo',
        tag: 'Público Principal',
        reason: 'Consomem e salvam carrosséis educacionais diariamente.',
        recommended: true,
      },
      {
        label: 'Iniciantes do Zero no Tema',
        value: 'Iniciantes que desejam um passo a passo seguro e organizado para sair do zero sem confusão',
        tag: 'Topo de Funil',
        reason: 'Maior volume de busca e alta gratidão por conteúdos claros.',
        recommended: true,
      },
      {
        label: 'Profissionais em Atualização de Carreira',
        value: 'Profissionais que querem dominar uma nova habilidade para crescer na carreira ou aumentar a renda',
        tag: 'Carreira',
        reason: 'Maior poder aquisitivo para cursos e mentorias.',
      },
      {
        label: 'Concurseiros & Vestibulandos',
        value: 'Estudantes focados em provas, concursos ou certificações que precisam de revisão objetiva',
        tag: 'Alta Retenção',
        reason: 'Salvam e revisitam materiais bem esquematizados.',
      },
      {
        label: 'Professores, Educadores & Mentores',
        value: 'Professores, instrutores e mentores que buscam referências didáticas e recursos para suas aulas',
        tag: 'Multiplicadores',
        reason: 'Compartilham com turmas inteiras.',
      },
      {
        label: 'Pessoas com Rotina Corrida',
        value: 'Adultos que trabalham o dia todo e têm apenas 20 a 30 minutos diários para estudar com foco',
        tag: 'Tempo Curto',
        reason: 'Respondem muito bem a métodos enxutos e planos diários.',
      },
      {
        label: 'Alunos Intermediários Travados',
        value: 'Praticantes que já conhecem o básico, mas querem destravar o próximo nível com método comprovado',
        tag: 'Fundo de Funil',
        reason: 'Mais próximos da decisão de contratar mentoria ou curso avançado.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Salvar para Revisar Depois',
        value: 'Salve este guia agora para revisar antes da sua próxima sessão de estudos',
        tag: 'Salvamento',
        reason: 'Gatilho natural para qualquer conteúdo educacional.',
        recommended: true,
      },
      {
        label: 'Comentar "GUIA" para Material Grátis',
        value: 'Comente "GUIA" abaixo para receber o resumo completo e o plano de estudos no seu privado',
        tag: 'Captação',
        reason: 'Gera engajamento imediato e inicia conversa qualificada.',
        recommended: true,
      },
      {
        label: 'Garantir Vaga / Aula Gratuita',
        value: `Acesse o link em ${platform.surface} para assistir à aula completa e destravar o método passo a passo`,
        tag: 'Conversão',
        reason: 'Direciona leitores aquecidos para o próximo passo do funil.',
      },
      {
        label: 'Enviar para Amigo de Estudos',
        value: 'Envie este carrossel para o amigo ou grupo de estudos que precisa aplicar isso hoje',
        tag: 'Compartilhamento',
        reason: 'Amplia alcance dentro do público exato.',
      },
      {
        label: 'Tirar Dúvida nos Comentários',
        value: 'Qual desses passos é o maior desafio para você hoje? Escreva nos comentários que eu respondo',
        tag: 'Engajamento',
        reason: 'Cria prova de cuidado e autoridade real.',
      },
      {
        label: 'Conhecer a Mentoria / Curso',
        value: `Quer acelerar sua evolução com acompanhamento? ${platform.linkAction}`,
        tag: 'Oferta',
        reason: 'Claro e direto para fundo de funil.',
      },
      {
        label: 'Seguir para Aulas Semanais',
        value: 'Siga o perfil para receber toda semana guias práticos que economizam meses de tentativa e erro',
        tag: 'Crescimento',
        reason: 'Converte novos visitantes em audiência fiel.',
      },
    ],
  },

  health_wellness: {
    objectives: [
      {
        label: 'Educação & Hábitos Saudáveis (Salvamentos)',
        value: 'Gerar salvamentos ensinando hábitos simples, seguros e aplicáveis imediatamente na rotina',
        tag: 'Retenção',
        reason: 'Conteúdos de rotina e saúde são altamente salvos para consulta.',
        recommended: true,
      },
      {
        label: 'Agendamentos & Consultas / Programas',
        value: 'Gerar mensagens no Direct/WhatsApp para agendamento de avaliação ou entrada no programa',
        tag: 'Conversão',
        reason: 'Transforma confiança técnica em novos pacientes ou alunos.',
        recommended: true,
      },
      {
        label: 'Autoridade Científica Acessível',
        value: 'Construir autoridade explicando saúde e bem-estar com base científica e linguagem simples',
        tag: 'Autoridade',
        reason: 'Diferencia o perfil de dicas genéricas e perigosas.',
      },
      {
        label: 'Compartilhamento com Família & Amigos',
        value: 'Estimular envio para familiares e amigos que convivem com a mesma dor ou meta de saúde',
        tag: 'Alcance',
        reason: 'Saúde e cuidado pessoal têm taxa de compartilhamento altíssima.',
      },
      {
        label: 'Quebra de Mitos & Desinformação',
        value: 'Desmentir crenças comuns com clareza para gerar comentários e confiança imediata',
        tag: 'Engajamento',
        reason: 'Combina curiosidade forte na capa com valor real.',
      },
      {
        label: 'Cliques no Link / Plano Prático',
        value: 'Direcionar interessados para baixar um plano inicial ou conhecer o acompanhamento completo',
        tag: 'Tráfego',
        reason: 'Ideal para programas online, apps de treino ou nutrição.',
      },
      {
        label: 'Constância & Motivação Realista',
        value: 'Ajudar seguidores a manterem a constância sem radicalismos ou promessas irreais',
        tag: 'Fidelização',
        reason: 'Cria comunidade fiel que confia na sua abordagem.',
      },
    ],
    tones: [
      {
        label: 'Acolhedor, Seguro & Embasado',
        value: 'Acolhedor, empático, claro e embasado — orienta com segurança e sem terrorismo',
        tag: 'Confiança',
        reason: 'Gera paz e credibilidade imediata em temas sensíveis de saúde.',
        recommended: true,
      },
      {
        label: 'Prático & Aplicável Hoje',
        value: 'Didático, objetivo e altamente prático para aplicar na alimentação, treino ou rotina ainda hoje',
        tag: 'Rotina',
        reason: 'Facilita leitura rápida e ação imediata.',
        recommended: true,
      },
      {
        label: 'Motivador & Energético',
        value: 'Positivo, motivador e realista, celebrando progresso consistente acima da perfeição',
        tag: 'Motivação',
        reason: 'Ótimo para fitness, emagrecimento saudável e hábitos.',
      },
      {
        label: 'Científico Descomplicado',
        value: 'Baseado em evidências, traduzindo termos técnicos em explicações visuais fáceis',
        tag: 'Autoridade',
        reason: 'Eleva o posicionamento profissional.',
      },
      {
        label: 'Sereno & Consciente (Bem-Estar)',
        value: 'Calmo, reflexivo e equilibrado, ideal para saúde mental, sono e qualidade de vida',
        tag: 'Equilíbrio',
        reason: 'Alinha ritmo de escrita com a sensação que o público busca.',
      },
      {
        label: 'Direto & Desmistificador',
        value: 'Claro, firme e direto ao ponto para corrigir erros comuns que sabotam resultados',
        tag: 'Mito vs Verdade',
        reason: 'Excelente retenção da capa até o último slide.',
      },
      {
        label: 'Consultivo & Humano',
        value: 'Atencioso, humano e personalizado, convidando para acompanhamento individualizado',
        tag: 'Conversão',
        reason: 'Prepara o leitor para chamar no WhatsApp ou Direct.',
      },
    ],
    audiences: [
      {
        label: 'Adultos em Busca de Rotina Saudável',
        value: 'Homens e mulheres de 25 a 50 anos que querem melhorar energia, corpo e saúde sem dietas radicais',
        tag: 'Público Principal',
        reason: 'Maior demanda por soluções sustentáveis e realistas.',
        recommended: true,
      },
      {
        label: 'Pessoas com Rotina Corrida & Estresse',
        value: 'Profissionais ocupados que sofrem com cansaço, falta de tempo e querem hábitos rápidos e eficientes',
        tag: 'Rotina Intensa',
        reason: 'Valorizam estratégias práticas de 10 a 20 minutos.',
        recommended: true,
      },
      {
        label: 'Iniciantes em Treino ou Reeducação',
        value: 'Iniciantes que tentaram começar várias vezes e precisam de um passo a passo acolhedor e possível',
        tag: 'Recomeço',
        reason: 'Respondem muito bem a orientações sem julgamento.',
      },
      {
        label: 'Mulheres 30+ Foco em Bem-Estar',
        value: 'Mulheres acima de 30 anos focadas em disposição, autoestima, equilíbrio hormonal e longevidade',
        tag: 'Segmento Forte',
        reason: 'Altíssimo engajamento e busca por acompanhamento de confiança.',
      },
      {
        label: 'Praticantes que Querem Evoluir',
        value: 'Pessoas que já treinam ou cuidam da saúde, mas estagnaram e buscam ajustes estratégicos',
        tag: 'Performance',
        reason: 'Consomem conteúdo técnico e valorizam protocolos personalizados.',
      },
      {
        label: 'Famílias & Cuidadores',
        value: 'Pais e cuidadores preocupados em criar hábitos mais saudáveis em casa',
        tag: 'Família',
        reason: 'Compartilham dicas práticas com parentes e grupos.',
      },
      {
        label: 'Público Focado em Saúde Mental & Sono',
        value: 'Jovens e adultos buscando reduzir ansiedade, melhorar o foco e dormir melhor',
        tag: 'Mente & Sono',
        reason: 'Alta identificação emocional e taxa de salvamento.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Salvar para Aplicar na Rotina',
        value: 'Salve este guia agora para aplicar esses ajustes simples na sua rotina desta semana',
        tag: 'Salvamento',
        reason: 'Natural e sem pressão para topo/meio de funil.',
        recommended: true,
      },
      {
        label: 'Agendar Avaliação / Chamar no DM',
        value: `Quer um plano adaptado ao seu corpo e rotina? ${platform.dmAction}`,
        tag: 'Agendamento',
        reason: 'Converte leitores prontos para acompanhamento individual.',
        recommended: true,
      },
      {
        label: 'Enviar para Alguém que Você Ama',
        value: 'Compartilhe este conteúdo com alguém querido que precisa desse cuidado hoje',
        tag: 'Compartilhamento',
        reason: 'Alto apelo emocional e alcance orgânico.',
      },
      {
        label: 'Comentar Palavra-Chave (Checklist)',
        value: 'Comente "SAUDE" abaixo para receber o checklist prático da semana no seu privado',
        tag: 'Engajamento',
        reason: 'Eleva comentários e inicia conversa direta.',
      },
      {
        label: 'Acessar Programa / Link da Bio',
        value: `Toque no link em ${platform.surface} para conhecer o programa completo e começar com acompanhamento`,
        tag: 'Conversão',
        reason: 'Ideal para programas digitais, apps e consultorias.',
      },
      {
        label: 'Pergunta de Identificação',
        value: 'Qual desses hábitos você vai colocar em prática primeiro hoje? Me conta nos comentários',
        tag: 'Comunidade',
        reason: 'Gera comprometimento público e interação genuína.',
      },
      {
        label: 'Seguir para Orientações Semanais',
        value: 'Siga o perfil para receber orientações seguras, práticas e sem radicalismo toda semana',
        tag: 'Crescimento',
        reason: 'Constrói audiência qualificada no longo prazo.',
      },
    ],
  },

  finance_business: {
    objectives: [
      {
        label: 'Geração de Leads & Oportunidades Comerciais',
        value: 'Atrair decisores qualificados e gerar conversas comerciais no Direct, WhatsApp ou link da bio',
        tag: 'Vendas',
        reason: 'Conecta clareza estratégica diretamente ao caixa da empresa.',
        recommended: true,
      },
      {
        label: 'Autoridade & Posicionamento de Especialista',
        value: 'Gerar salvamentos e autoridade imediata demonstrando domínio prático de gestão, finanças ou vendas',
        tag: 'Autoridade',
        reason: 'Constrói confiança antes da proposta comercial.',
        recommended: true,
      },
      {
        label: 'Educação Financeira & Retenção',
        value: 'Ensinar decisões inteligentes passo a passo para maximizar salvamentos e recorrência no perfil',
        tag: 'Retenção',
        reason: 'Planilhas mentais e checklists financeiros são amplamente salvos.',
      },
      {
        label: 'Cliques para Diagnóstico / Consultoria',
        value: 'Direcionar empresários e profissionais para agendar diagnóstico ou baixar ferramenta gratuita',
        tag: 'Tráfego',
        reason: 'Excelente para serviços B2B e consultorias.',
      },
      {
        label: 'Compartilhamento entre Sócios & Gestores',
        value: 'Criar análises diretas que empreendedores enviam para sócios, líderes e equipe comercial',
        tag: 'Alcance B2B',
        reason: 'Multiplica alcance entre compradores reais.',
      },
      {
        label: 'Quebra de Erros que Custam Dinheiro',
        value: 'Expor gargalos silenciosos de margem, vendas ou investimento para despertar urgência de ação',
        tag: 'Urgência',
        reason: 'Aversão à perda é um dos gatilhos mais fortes do mercado.',
      },
      {
        label: 'Qualificação via Comentário',
        value: 'Filtrar leads interessados com palavra-chave nos comentários para entrega de material técnico',
        tag: 'Funil DM',
        reason: 'Escalável e de altíssima taxa de resposta.',
      },
    ],
    tones: [
      {
        label: 'Estratégico, Direto & Executivo',
        value: 'Estratégico, confiante, direto ao ponto e orientado a números e lucro real',
        tag: 'Executivo',
        reason: 'Fala exatamente a língua de empreendedores e decisores.',
        recommended: true,
      },
      {
        label: 'Didático & Sem Economês',
        value: 'Didático, claro e acessível, traduzindo finanças e gestão em ações práticas imediatas',
        tag: 'Clareza',
        reason: 'Remove barreiras técnicas e aumenta salvamentos.',
        recommended: true,
      },
      {
        label: 'Analítico & Baseado em Evidências',
        value: 'Analítico, objetivo e estruturado em dados, benchmarks e exemplos concretos',
        tag: 'Credibilidade',
        reason: 'Ideal para LinkedIn e investimentos.',
      },
      {
        label: 'Firme & Provocador Construtivo',
        value: 'Firme, lúcido e provocador na medida certa para tirar o gestor da zona de conforto',
        tag: 'Impacto',
        reason: 'Alta retenção desde o Slide 01.',
      },
      {
        label: 'Consultivo & Parceiro',
        value: 'Consultivo, maduro e colaborativo, mostrando domínio sem arrogância',
        tag: 'B2B',
        reason: 'Facilita o convite para diagnóstico ou reunião.',
      },
      {
        label: 'Prático & Orientado a Vendas',
        value: 'Comercial inteligente, focado em scripts, processos e conversão previsível',
        tag: 'Comercial',
        reason: 'Perfeito para times de vendas e negócios locais.',
      },
      {
        label: 'Editorial Sofisticado',
        value: 'Editorial enxuto e sofisticado, no padrão de grandes publicações de negócios',
        tag: 'Marca Premium',
        reason: 'Eleva percepção de valor e ticket médio.',
      },
    ],
    audiences: [
      {
        label: 'Empreendedores & Donos de PMEs',
        value: 'Empreendedores e donos de pequenas e médias empresas que querem aumentar margem, vendas e previsibilidade',
        tag: 'Decisores',
        reason: 'Têm autonomia imediata para aplicar e contratar.',
        recommended: true,
      },
      {
        label: 'Profissionais Liberais & Autônomos',
        value: 'Médicos, advogados, consultores e prestadores de serviço que querem estruturar finanças e vendas',
        tag: 'Serviços',
        reason: 'Buscam clareza comercial sem perder tempo operacional.',
        recommended: true,
      },
      {
        label: 'Investidores Iniciantes & Pessoas Físicas',
        value: 'Profissionais assalariados e autônomos que querem organizar o orçamento e investir com segurança',
        tag: 'Finanças Pessoais',
        reason: 'Grande volume de audiência e alto salvamento.',
      },
      {
        label: 'Gestores Comerciais & Vendedores',
        value: 'Líderes comerciais, closers e vendedores que buscam mais conversão no WhatsApp e reuniões',
        tag: 'Vendas',
        reason: 'Adoram frameworks práticos e scripts aplicáveis.',
      },
      {
        label: 'Executivos & Líderes B2B',
        value: 'Diretores, gerentes e tomadores de decisão B2B focados em eficiência operacional e ROI',
        tag: 'Corporativo',
        reason: 'Excelente fit com LinkedIn e propostas consultivas.',
      },
      {
        label: 'Infoprodutores & Negócios Digitais',
        value: 'Criadores de produtos digitais, agências e consultores online que buscam escala lucrativa',
        tag: 'Digital',
        reason: 'Rápida adoção de métodos de funil e posicionamento.',
      },
      {
        label: 'Sócios em Fase de Expansão',
        value: 'Empresas faturando bem mas desorganizadas que precisam de processos para crescer sem caos',
        tag: 'Escala',
        reason: 'Alta dor operacional e grande potencial de consultoria.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Agendar Diagnóstico / Conversa',
        value: `Quer aplicar este método no seu negócio? ${platform.dmAction} com a palavra "DIAGNOSTICO"`,
        tag: 'Lead Qualificado',
        reason: 'Gera conversas comerciais de alto valor diretamente no inbox.',
        recommended: true,
      },
      {
        label: 'Salvar Checklist Executivo',
        value: 'Salve este carrossel para revisar com seu sócio ou equipe no planejamento desta semana',
        tag: 'Salvamento',
        reason: 'Excelente para autoridade e distribuição orgânica.',
        recommended: true,
      },
      {
        label: 'Comentar para Receber Planilha / Guia',
        value: 'Comente "PLANO" abaixo para receber o modelo prático completo no seu privado',
        tag: 'Captação',
        reason: 'Alavanca comentários e alimenta o funil.',
      },
      {
        label: 'Clicar no Link da Bio / Página',
        value: `Acesse o link em ${platform.surface} para conhecer nossa metodologia e dar o próximo passo`,
        tag: 'Tráfego',
        reason: 'Direto para landing page ou WhatsApp comercial.',
      },
      {
        label: 'Enviar para Sócio ou Líder',
        value: 'Envie este material agora para o sócio ou gestor que precisa destravar esse gargalo com você',
        tag: 'Compartilhamento',
        reason: 'Coloca sua marca na mesa de decisão.',
      },
      {
        label: 'Debate Estratégico nos Comentários',
        value: 'Qual desses pontos mais trava o resultado da sua operação hoje? Comente abaixo',
        tag: 'Engajamento',
        reason: 'Mapeia dores reais e abre oportunidade de atendimento.',
      },
      {
        label: 'Seguir para Análises Semanais',
        value: 'Siga o perfil para receber análises práticas de gestão, vendas e finanças toda semana',
        tag: 'Audiência',
        reason: 'Constrói ativo recorrente de leads.',
      },
    ],
  },

  ecommerce_retail: {
    objectives: [
      {
        label: 'Vendas Diretas & Cliques no Catálogo',
        value: 'Despertar desejo imediato pelo produto e gerar cliques qualificados para o catálogo ou loja online',
        tag: 'Vendas',
        reason: 'Foco direto em conversão e faturamento.',
        recommended: true,
      },
      {
        label: 'Atendimento Rápido no WhatsApp / DM',
        value: 'Gerar mensagens de clientes interessados perguntando preço, tamanhos, cores ou disponibilidade',
        tag: 'WhatsApp / DM',
        reason: 'Acelera fechamento assistido com alta taxa de conversão.',
        recommended: true,
      },
      {
        label: 'Desejo & Percepção de Qualidade',
        value: 'Destacar diferenciais, acabamento e benefícios de uso para vender sem depender só de desconto',
        tag: 'Valor de Marca',
        reason: 'Protege margem e eleva ticket médio.',
      },
      {
        label: 'Salvamentos para Compra Futura',
        value: 'Gerar salvamentos como guia de combinações, uso ou escolha do produto ideal',
        tag: 'Consideração',
        reason: 'Mantém o produto salvo para o momento da compra.',
      },
      {
        label: 'Lançamento de Coleção / Oferta',
        value: 'Criar antecipação e urgência real para campanha promocional ou estoque limitado',
        tag: 'Campanha',
        reason: 'Gera pico de acessos e pedidos.',
      },
      {
        label: 'Prova Social & Confiança na Compra',
        value: 'Quebrar objeções de entrega, troca e qualidade mostrando bastidores e benefícios reais',
        tag: 'Confiança',
        reason: 'Elimina dúvidas que travam o carrinho.',
      },
      {
        label: 'Compartilhamento (Indireta / Presente)',
        value: 'Estimular envio do carrossel para amigos, parceiros ou familiares como dica ou sugestão de presente',
        tag: 'Alcance',
        reason: 'Excelente para moda, beleza, casa e presentes.',
      },
    ],
    tones: [
      {
        label: 'Desejável, Visual & Envolvente',
        value: 'Envolvente, sensorial e elegante — valoriza detalhes, benefícios e experiência de uso',
        tag: 'Desejo',
        reason: 'Faz o cliente visualizar o produto na própria rotina.',
        recommended: true,
      },
      {
        label: 'Direto, Claro & Orientado a Oferta',
        value: 'Objetivo, claro e persuasivo, destacando diferenciais e facilidade para comprar agora',
        tag: 'Conversão',
        reason: 'Reduz fricção e acelera o clique.',
        recommended: true,
      },
      {
        label: 'Próximo, Leve & Consultivo',
        value: 'Amigável e consultivo, ajudando o cliente a escolher a opção perfeita sem pressão',
        tag: 'Atendimento',
        reason: 'Aumenta mensagens no Direct e WhatsApp.',
      },
      {
        label: 'Sofisticado & Editorial de Marca',
        value: 'Editorial minimalista e sofisticado, elevando o posicionamento premium da coleção',
        tag: 'Premium',
        reason: 'Ideal para marcas autorais e ticket mais alto.',
      },
      {
        label: 'Vibrante & Promocional (Urgência)',
        value: 'Dinâmico, enérgico e focado em oportunidade limitada sem perder clareza',
        tag: 'Campanha',
        reason: 'Perfeito para datas sazonais e queimas de estoque.',
      },
      {
        label: 'Educativo & Guia de Escolha',
        value: 'Didático e comparativo, mostrando como usar, combinar ou conservar o produto',
        tag: 'Utilidade',
        reason: 'Gera salvamentos e reduz devoluções.',
      },
      {
        label: 'Autêntico & Bastidores',
        value: 'Genuíno e transparente, mostrando cuidado na produção, embalagem e entrega',
        tag: 'Conexão',
        reason: 'Diferencia sua loja de marketplaces impessoais.',
      },
    ],
    audiences: [
      {
        label: 'Compradores Online Prontos para Escolher',
        value: 'Consumidores digitais que pesquisam no Instagram e WhatsApp buscando qualidade, confiança e entrega rápida',
        tag: 'Público Principal',
        reason: 'Maior proximidade da compra imediata.',
        recommended: true,
      },
      {
        label: 'Clientes que Valorizam Custo-Benefício',
        value: 'Consumidores exigentes que comparam durabilidade, acabamento e preço justo antes de fechar pedido',
        tag: 'Racional',
        reason: 'Convencidos por detalhes claros e comparativos.',
        recommended: true,
      },
      {
        label: 'Público Feminino 25–45 (Estilo & Rotina)',
        value: 'Mulheres modernas de 25 a 45 anos que buscam praticidade, estética e marcas confiáveis no dia a dia',
        tag: 'Alto Engajamento',
        reason: 'Segmento muito ativo em salvamentos e compras mobile.',
      },
      {
        label: 'Quem Busca Presentes Criativos',
        value: 'Pessoas procurando um presente marcante, bem embalado e com entrega garantida',
        tag: 'Presenteáveis',
        reason: 'Alto potencial de compartilhamento e recompra.',
      },
      {
        label: 'Clientes Recorrentes & VIPs da Loja',
        value: 'Clientes que já compraram antes e querem acesso antecipado a lançamentos e condições especiais',
        tag: 'Recompra',
        reason: 'Menor custo de aquisição e maior taxa de fechamento.',
      },
      {
        label: 'Revendedores & Compras no Atacado',
        value: 'Lojistas, sacoleiras e revendedores buscando catálogo com boa margem e reposição ágil',
        tag: 'B2B / Atacado',
        reason: 'Ticket médio multiplicado por pedido.',
      },
      {
        label: 'Público Local / Entrega no Mesmo Dia',
        value: 'Moradores da região que preferem atendimento próximo e entrega expressa via WhatsApp',
        tag: 'Regional',
        reason: 'Vantagem competitiva imediata contra grandes sites.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Garantir no Link da Loja / Bio',
        value: `Toque no link em ${platform.surface} para ver cores disponíveis e garantir o seu antes de esgotar`,
        tag: 'Compra Direta',
        reason: 'Direciona direto para a página do produto com senso de ação.',
        recommended: true,
      },
      {
        label: 'Comentar "QUERO" (Link no Direct)',
        value: 'Comente "QUERO" abaixo para receber o link direto e cupom de boas-vindas no privado',
        tag: 'Engajamento + Venda',
        reason: 'Combina alcance orgânico com link clicável imediato.',
        recommended: true,
      },
      {
        label: 'Chamar no WhatsApp para Pedido',
        value: 'Chame no WhatsApp pelo link da bio para atendimento personalizado e cálculo rápido de frete',
        tag: 'Atendimento',
        reason: 'Elimina dúvidas de tamanho, prazo e pagamento.',
      },
      {
        label: 'Salvar na Lista de Desejos',
        value: 'Salve este carrossel para lembrar dos modelos favoritos na hora de fechar seu pedido',
        tag: 'Consideração',
        reason: 'Aumenta retorno ao perfil.',
      },
      {
        label: 'Enviar como Dica de Presente',
        value: 'Envie este post para quem precisa ver essa opção hoje (ou como dica sutil de presente)',
        tag: 'Compartilhamento',
        reason: 'Leve, divertido e gera novos compradores.',
      },
      {
        label: 'Votar no Favorito nos Comentários',
        value: 'Qual opção combinou mais com você: 1, 2 ou 3? Comente abaixo!',
        tag: 'Interação',
        reason: 'Dispara comentários e mostra demanda real de estoque.',
      },
      {
        label: 'Entrar na Lista VIP de Lançamentos',
        value: `Acesse o link em ${platform.surface} para entrar no grupo VIP e receber novidades primeiro`,
        tag: 'Fidelização',
        reason: 'Cria canal próprio para futuras coleções.',
      },
    ],
  },

  local_services_clinic: {
    objectives: [
      {
        label: 'Agendamentos pelo WhatsApp / Direct',
        value: 'Gerar agendamentos de avaliação, consulta ou orçamento qualificado diretamente no WhatsApp',
        tag: 'Agendamento',
        reason: 'Objetivo #1 de clínicas, escritórios e negócios locais.',
        recommended: true,
      },
      {
        label: 'Confiança & Autoridade Profissional',
        value: 'Construir autoridade técnica e segurança emocional explicando o procedimento com transparência',
        tag: 'Confiança',
        reason: 'Pacientes e clientes escolhem quem transmite mais segurança.',
        recommended: true,
      },
      {
        label: 'Educação & Quebra de Medos/Objeções',
        value: 'Esclarecer dúvidas frequentes sobre dor, prazo, resultados e cuidados para acelerar a decisão',
        tag: 'Objeções',
        reason: 'Remove barreiras antes mesmo do primeiro contato.',
      },
      {
        label: 'Descoberta Local & Indicação',
        value: 'Aumentar o alcance regional e incentivar indicações para amigos e familiares da cidade',
        tag: 'Alcance Local',
        reason: 'Boca a boca digital multiplica agendamentos orgânicos.',
      },
      {
        label: 'Salvamentos como Guia de Cuidados',
        value: 'Entregar orientações práticas que o público salva para consultar antes ou depois do atendimento',
        tag: 'Retenção',
        reason: 'Mantém a marca sempre lembrada na cidade.',
      },
      {
        label: 'Destaque de Diferenciais da Estrutura',
        value: 'Mostrar atendimento humanizado, tecnologia e cuidado nos detalhes que justificam o valor',
        tag: 'Diferenciação',
        reason: 'Evita competição por menor preço.',
      },
      {
        label: 'Reativação de Clientes Antigos',
        value: 'Lembrar clientes e pacientes da importância do retorno preventivo ou manutenção periódica',
        tag: 'Retorno',
        reason: 'Gera receita rápida com quem já confia no seu trabalho.',
      },
    ],
    tones: [
      {
        label: 'Humanizado, Ético & Acolhedor',
        value: 'Humanizado, ético, acolhedor e transparente — transmite segurança desde a primeira frase',
        tag: 'Confiança',
        reason: 'Essencial para saúde, estética, direito e serviços presenciais.',
        recommended: true,
      },
      {
        label: 'Didático & Tranquilizador',
        value: 'Didático, claro e tranquilizador, explicando cada etapa sem termos complicados',
        tag: 'Clareza',
        reason: 'Reduz ansiedade e aumenta a taxa de agendamento.',
        recommended: true,
      },
      {
        label: 'Especialista Sofisticado',
        value: 'Elegante, seguro e técnico na medida certa, valorizando precisão e qualidade do atendimento',
        tag: 'Premium',
        reason: 'Atrai público disposto a investir em excelência.',
      },
      {
        label: 'Próximo & Comunitário (Local)',
        value: 'Cordial, próximo e regional, criando relação de vizinhança e atendimento pessoal',
        tag: 'Proximidade',
        reason: 'Ideal para negócios físicos e atendimento recorrente.',
      },
      {
        label: 'Objetivo & Orientado a Solução',
        value: 'Direto ao ponto, prático e focado em resolver a dor do cliente com agilidade',
        tag: 'Praticidade',
        reason: 'Bom para serviços urgentes e orçamentos rápidos.',
      },
      {
        label: 'Preventivo & Educativo',
        value: 'Informativo e preventivo, mostrando sinais de alerta que merecem atenção especializada',
        tag: 'Autoridade',
        reason: 'Desperta consciência sem sensacionalismo.',
      },
      {
        label: 'Inspirador & Transformador',
        value: 'Positivo e focado em autoestima, conforto e qualidade de vida após o cuidado profissional',
        tag: 'Benefício',
        reason: 'Ótimo para estética, odontologia e arquitetura.',
      },
    ],
    audiences: [
      {
        label: 'Moradores da Região em Busca de Confiança',
        value: 'Moradores locais de 25 a 55 anos que pesquisam especialistas confiáveis antes de agendar',
        tag: 'Público Principal',
        reason: 'Alta intenção local e decisão baseada em credibilidade.',
        recommended: true,
      },
      {
        label: 'Clientes que Adiam por Medo ou Dúvida',
        value: 'Pessoas que precisam do serviço há meses, mas ainda têm receio sobre como funciona o atendimento',
        tag: 'Quebra de Objeção',
        reason: 'Um bom carrossel educativo destrava o agendamento.',
        recommended: true,
      },
      {
        label: 'Público Premium (Qualidade & Experiência)',
        value: 'Clientes exigentes que priorizam atendimento pontual, estrutura impecável e resultado duradouro',
        tag: 'Alto Ticket',
        reason: 'Valorizam excelência acima de desconto.',
      },
      {
        label: 'Famílias & Responsáveis',
        value: 'Pais, mães e responsáveis buscando atendimento seguro e cuidadoso para toda a família',
        tag: 'Família',
        reason: 'Alta fidelidade e múltiplas indicações.',
      },
      {
        label: 'Empresários & Profissionais Locais',
        value: 'Comerciantes e profissionais da cidade buscando suporte técnico ágil e parceria de confiança',
        tag: 'B2B Local',
        reason: 'Ideal para contabilidade, advocacia, arquitetura e B2B local.',
      },
      {
        label: 'Pacientes/Clientes em Fase de Retorno',
        value: 'Clientes que já conhecem o espaço e precisam retomar a manutenção ou check-up periódico',
        tag: 'Fidelização',
        reason: 'Conversão muito mais rápida.',
      },
      {
        label: 'Pessoas Pesquisando Comparativos',
        value: 'Consumidores avaliando opções na cidade que querem entender o que diferencia seu método',
        tag: 'Decisão',
        reason: 'Respondem bem a clareza de processo e provas de cuidado.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Agendar Avaliação pelo WhatsApp',
        value: `Toque no link em ${platform.surface} para falar com nossa equipe no WhatsApp e reservar seu horário`,
        tag: 'Agendamento',
        reason: 'Caminho mais curto entre interesse e agenda preenchida.',
        recommended: true,
      },
      {
        label: 'Enviar Dúvida no Direct',
        value: 'Ficou com alguma dúvida sobre o seu caso? Envie uma mensagem no Direct que nossa equipe orienta você',
        tag: 'Acolhimento',
        reason: 'Baixa pressão e excelente para iniciar conversa.',
        recommended: true,
      },
      {
        label: 'Salvar Guia de Orientações',
        value: 'Salve este carrossel para consultar estes sinais e cuidados sempre que precisar',
        tag: 'Salvamento',
        reason: 'Reforça utilidade e autoridade ética.',
      },
      {
        label: 'Indicar para Familiar ou Amigo',
        value: 'Compartilhe com alguém da sua cidade que precisa dessa orientação especializada hoje',
        tag: 'Indicação',
        reason: 'Ativa o melhor canal de negócios locais: indicação.',
      },
      {
        label: 'Solicitar Orçamento / Análise',
        value: 'Comente "ATENDIMENTO" abaixo para receber o link direto da nossa recepção no privado',
        tag: 'Funil Rápido',
        reason: 'Organiza interessados e aumenta alcance regional.',
      },
      {
        label: 'Conhecer Nossa Estrutura',
        value: `Acesse o link da bio para ver localização, horários disponíveis e especialidades atendidas`,
        tag: 'Localização',
        reason: 'Prático para quem já decidiu visitar.',
      },
      {
        label: 'Seguir para Dicas Preventivas',
        value: 'Siga o perfil para acompanhar orientações confiáveis e novidades do nosso atendimento',
        tag: 'Relacionamento',
        reason: 'Mantém relacionamento contínuo na região.',
      },
    ],
  },

  events_launches: {
    objectives: [
      {
        label: 'Inscrições & Garantia de Vagas',
        value: 'Maximizar inscrições confirmadas ou vendas de ingressos destacando data, tema e transformação',
        tag: 'Inscrição',
        reason: 'Foco direto em preenchimento de vagas e quorum.',
        recommended: true,
      },
      {
        label: 'Antecipação & Lista de Espera VIP',
        value: 'Aquecer a audiência antes da abertura oficial e captar interessados na lista prioritária',
        tag: 'Aquecimento',
        reason: 'Aumenta a conversão nas primeiras 24 horas do lançamento.',
        recommended: true,
      },
      {
        label: 'Prova de Valor da Programação',
        value: 'Apresentar pilares, palestrantes e entregas práticas para eliminar dúvidas sobre participar',
        tag: 'Desejo',
        reason: 'Mostra claramente o que o participante vai levar na prática.',
      },
      {
        label: 'Compartilhamento & Convite em Grupo',
        value: 'Estimular participantes a convidarem amigos, equipe ou comunidade para irem juntos',
        tag: 'Viralização',
        reason: 'Eventos crescem muito quando pessoas convidam pares.',
      },
      {
        label: 'Urgência de Último Lote / Prazo',
        value: 'Converter indecisos reforçando encerramento de lote, bônus ou vagas limitadas',
        tag: 'Urgência',
        reason: 'Destrava a maioria das inscrições na reta final.',
      },
      {
        label: 'Engajamento com Palavra-Chave',
        value: 'Gerar alto volume de comentários pedindo o link de inscrição no privado',
        tag: 'Funil DM',
        reason: 'Mantém alcance alto durante toda a janela de lançamento.',
      },
      {
        label: 'Autoridade & Bastidores do Projeto',
        value: 'Mostrar preparação e propósito do evento para elevar percepção de grandeza e cuidado',
        tag: 'Posicionamento',
        reason: 'Gera pertencimento e orgulho de participar.',
      },
    ],
    tones: [
      {
        label: 'Envolvente, Vibrante & Claro',
        value: 'Envolvente, energético e cristalino sobre data, benefício e como garantir a vaga',
        tag: 'Lançamento',
        reason: 'Cria ritmo de novidade e entusiasmo imediato.',
        recommended: true,
      },
      {
        label: 'Estratégico & Exclusivo',
        value: 'Sofisticado, exclusivo e direto, destacando o alto nível do encontro e das conexões',
        tag: 'Exclusividade',
        reason: 'Excelente para imersões, congressos e eventos B2B.',
        recommended: true,
      },
      {
        label: 'Urgente & Direto à Ação',
        value: 'Objetivo e com senso real de oportunidade para quem não quer ficar de fora',
        tag: 'Reta Final',
        reason: 'Maximiza cliques nos últimos dias.',
      },
      {
        label: 'Inspirador & Comunitário',
        value: 'Inspirador, acolhedor e focado em transformação coletiva e pertencimento',
        tag: 'Comunidade',
        reason: 'Ótimo para workshops, retiros e conferências.',
      },
      {
        label: 'Didático & Orientado a Entregáveis',
        value: 'Prático e organizado, listando exatamente o que será aprendido e aplicado no dia',
        tag: 'Programação',
        reason: 'Convence perfis analíticos.',
      },
      {
        label: 'Narrativo (Storytelling)',
        value: 'Narrativo e autêntico, contando o porquê de esse encontro nascer agora',
        tag: 'Conexão',
        reason: 'Humaniza a campanha e foge de anúncios frios.',
      },
      {
        label: 'Curto & Impactante (Teaser)',
        value: 'Enxuto, magnético e de alto contraste para gerar curiosidade rápida nos Stories',
        tag: 'Teaser',
        reason: 'Perfeito para 9:16 e aquecimento.',
      },
    ],
    audiences: [
      {
        label: 'Público Quente & Seguidores Ativos',
        value: 'Seguidores engajados e pessoas que já acompanham a marca e aguardam uma oportunidade ao vivo',
        tag: 'Alta Conversão',
        reason: 'Primeiro grupo a se inscrever e gerar prova social.',
        recommended: true,
      },
      {
        label: 'Profissionais Buscando Atualização Rápida',
        value: 'Profissionais e empreendedores que querem aprender em um dia o que levariam meses sozinhos',
        tag: 'Práticos',
        reason: 'Respondem muito bem a workshops e imersões.',
        recommended: true,
      },
      {
        label: 'Líderes, Equipes & Parceiros',
        value: 'Gestores e líderes que podem inscrever a si mesmos e levar seus times juntos',
        tag: 'Grupos',
        reason: 'Multiplica inscrições por contato.',
      },
      {
        label: 'Iniciantes Interessados no Tema',
        value: 'Pessoas curiosas sobre o tema que veem no evento gratuito ou acessível a porta de entrada ideal',
        tag: 'Novo Público',
        reason: 'Expande a base de leads.',
      },
      {
        label: 'Participantes de Edições Anteriores',
        value: 'Ex-alunos e participantes anteriores prontos para a nova edição e para recomendar a amigos',
        tag: 'Embaixadores',
        reason: 'Maior taxa de retorno e indicação.',
      },
      {
        label: 'Pessoas Buscando Networking',
        value: 'Profissionais e criadores interessados em conexões qualificadas e troca de experiências',
        tag: 'Networking',
        reason: 'Valorizam comunidade tanto quanto o conteúdo.',
      },
      {
        label: 'Indecisos da Reta Final',
        value: 'Interessados que já viram o convite antes e só precisam de clareza final sobre agenda e garantia',
        tag: 'Fechamento',
        reason: 'Decidem com lembrete objetivo de data e bônus.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Garantir Minha Vaga Agora',
        value: `Toque no link em ${platform.surface} para garantir sua inscrição agora antes da virada de lote`,
        tag: 'Inscrição Direta',
        reason: 'Ação clara + motivo concreto para agir hoje.',
        recommended: true,
      },
      {
        label: 'Comentar "VAGA" para Link Direto',
        value: 'Comente "VAGA" abaixo para receber o link oficial de inscrição e a programação no privado',
        tag: 'Funil DM',
        reason: 'Aumenta o alcance do anúncio orgânico e simplifica o acesso.',
        recommended: true,
      },
      {
        label: 'Convidar um Amigo / Equipe',
        value: 'Envie este convite para quem precisa estar com você nesse encontro',
        tag: 'Convite',
        reason: 'Crescimento viral natural.',
      },
      {
        label: 'Salvar a Data & Programação',
        value: 'Salve este carrossel para guardar a data, horário e temas principais do evento',
        tag: 'Lembrete',
        reason: 'Aumenta comparecimento (show-up rate).',
      },
      {
        label: 'Entrar no Grupo VIP do Evento',
        value: `Acesse o link da bio para entrar no grupo oficial e receber avisos e materiais exclusivos`,
        tag: 'Grupo VIP',
        reason: 'Mantém inscritos aquecidos até o dia.',
      },
      {
        label: 'Tirar Dúvidas nos Comentários',
        value: 'Tem alguma dúvida sobre horários ou certificado? Comente abaixo que respondemos na hora',
        tag: 'Suporte',
        reason: 'Destrava objeções publicamente para todos os leitores.',
      },
      {
        label: 'Ativar Lembrete / Seguir',
        value: 'Siga o perfil e acompanhe os Stories para não perder a abertura oficial das vagas',
        tag: 'Aquecimento',
        reason: 'Ideal para pré-lançamento.',
      },
    ],
  },

  marketing_creator: {
    objectives: [
      {
        label: 'Salvamentos & Autoridade Imediata',
        value: 'Gerar salvamentos, autoridade imediata e cliques no link da bio com frameworks aplicáveis',
        tag: 'Autoridade',
        reason: 'Combina sinal forte de algoritmo com conversão de perfil.',
        recommended: true,
      },
      {
        label: 'Compartilhamentos & Alcance Orgânico',
        value: 'Maximizar compartilhamentos nos Stories e Direct com insights claros que todo criador quer repassar',
        tag: 'Viralização',
        reason: 'Compartilhamento é o maior motor de novos seguidores.',
        recommended: true,
      },
      {
        label: 'Captação de Leads via Palavra-Chave',
        value: 'Gerar alto volume de comentários com palavra-chave para entregar guia, aula ou oferta no Direct',
        tag: 'Funil DM',
        reason: 'Transforma alcance em conversa comercial previsível.',
      },
      {
        label: 'Crescimento de Seguidores Qualificados',
        value: 'Atrair novos seguidores ideais resolvendo uma dor aguda de conteúdo, alcance ou vendas',
        tag: 'Crescimento',
        reason: 'Atrai audiência compradora em vez de curiosos.',
      },
      {
        label: 'Conversão para Mentoria / Produto',
        value: 'Conduzir seguidores aquecidos para aplicar na mentoria, comprar o produto ou chamar no WhatsApp',
        tag: 'Vendas',
        reason: 'Converte autoridade acumulada em receita.',
      },
      {
        label: 'Posicionamento Editorial Único',
        value: 'Diferenciar sua visão de mercado quebrando fórmulas repetidas e clichês do nicho',
        tag: 'Diferenciação',
        reason: 'Gera fãs fiéis e comentários apaixonados.',
      },
      {
        label: 'Cliques no Link da Bio / Portfólio',
        value: 'Direcionar visitantes qualificados para o portfólio, página de vendas ou material gratuito',
        tag: 'Tráfego',
        reason: 'Ideal para serviços criativos e agências.',
      },
    ],
    tones: [
      {
        label: 'Didático, Confiante & Altamente Prático',
        value: 'Didático, confiante e altamente prático — entrega método aplicável sem rodeios',
        tag: 'Equilibrado',
        reason: 'O equilíbrio ideal entre autoridade e utilidade real.',
        recommended: true,
      },
      {
        label: 'Direto, Afiado & Sem Clichês',
        value: 'Direto, afiado e provocador construtivo, cortando mitos de marketing com clareza',
        tag: 'Retenção',
        reason: 'Trava a rolagem imediatamente em feeds saturados.',
        recommended: true,
      },
      {
        label: 'Editorial Sofisticado & Estratégico',
        value: 'Editorial limpo, estratégico e sofisticado para marcas que querem parecer líderes de categoria',
        tag: 'Premium',
        reason: 'Eleva a percepção de valor da marca.',
      },
      {
        label: 'Storytelling Conversacional',
        value: 'Narrativo, autêntico e próximo, usando bastidores e aprendizados reais de campo',
        tag: 'Conexão',
        reason: 'Gera vínculo profundo e confiança humana.',
      },
      {
        label: 'Analítico & Orientado a Métricas',
        value: 'Analítico e objetivo, conectando cada decisão criativa a retenção, cliques e conversão',
        tag: 'Performance',
        reason: 'Conquista clientes racionais e gestores de marketing.',
      },
      {
        label: 'Inspirador & Criativo',
        value: 'Criativo, leve e inspirador para destravar bloqueios e incentivar produção consistente',
        tag: 'Criatividade',
        reason: 'Ótimo para criadores iniciantes e freelancers.',
      },
      {
        label: 'Consultivo & Comercial',
        value: 'Consultivo e persuasivo, preparando o terreno naturalmente para contratar seu serviço',
        tag: 'Conversão',
        reason: 'Ideal para fundo de funil.',
      },
    ],
    audiences: [
      {
        label: 'Empreendedores & Criadores de Conteúdo',
        value: 'Empreendedores digitais, profissionais liberais e criadores de conteúdo que querem vender mais pelas redes',
        tag: 'Público Principal',
        reason: 'Alta frequência de consumo e necessidade imediata de resultado.',
        recommended: true,
      },
      {
        label: 'Social Medias, Designers & Estrategistas',
        value: 'Social medias, designers, copywriters e freelancers que atendem clientes e querem elevar o padrão das entregas',
        tag: 'Profissionais',
        reason: 'Salvam e compartilham referências técnicas constantemente.',
        recommended: true,
      },
      {
        label: 'Donos de Pequenas Empresas (Presença Digital)',
        value: 'Empresários que sabem que precisam aparecer no digital, mas não têm tempo nem método para postar',
        tag: 'Negócios',
        reason: 'Alto potencial para contratar serviços ou ferramentas práticas.',
      },
      {
        label: 'Infoprodutores & Especialistas',
        value: 'Mentores, professores e especialistas que constroem autoridade para vender cursos e consultorias',
        tag: 'Especialistas',
        reason: 'Valorizam posicionamento e copywriting de conversão.',
      },
      {
        label: 'Criadores Iniciantes Travados',
        value: 'Criadores que postam com esforço mas têm pouco alcance, salvamentos e vendas',
        tag: 'Topo de Funil',
        reason: 'Forte identificação com conteúdos de diagnóstico e correção.',
      },
      {
        label: 'Agências & Times de Marketing',
        value: 'Líderes de agência e analistas de marketing buscando processos mais rápidos e escaláveis',
        tag: 'B2B Marketing',
        reason: 'Interesse alto em produtividade e qualidade editorial.',
      },
      {
        label: 'Marcas Pessoais Executivas (LinkedIn/IG)',
        value: 'Executivos e consultores construindo marca pessoal sólida para atrair oportunidades de alto ticket',
        tag: 'Executivo',
        reason: 'Preferem conteúdo sóbrio, profundo e bem estruturado.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Salvar & Comentar Palavra-Chave',
        value: 'Salve este carrossel para aplicar hoje e comente "ROTEIRO" para receber o checklist no privado',
        tag: 'Duplo Sinal',
        reason: 'Combina salvamento + comentário para máxima distribuição.',
        recommended: true,
      },
      {
        label: 'Clicar no Link da Bio',
        value: `Toque no link em ${platform.surface} para acessar o método completo e transformar seu conteúdo hoje`,
        tag: 'Conversão',
        reason: 'Direciona leitores prontos para a página de oferta.',
        recommended: true,
      },
      {
        label: 'Enviar para Amigo Criador / Sócio',
        value: 'Compartilhe este guia com quem precisa destravar resultados no conteúdo ainda esta semana',
        tag: 'Alcance',
        reason: 'Estimula envios diretos (métrica mais forte de alcance).',
      },
      {
        label: 'Chamar no Direct para Diagnóstico',
        value: `Quer aplicar essa estratégia no seu perfil? ${platform.dmAction}`,
        tag: 'Serviço / Mentoria',
        reason: 'Converte diretamente para propostas personalizadas.',
      },
      {
        label: 'Comentar Maior Desafio',
        value: 'Qual dessas etapas mais trava seus resultados hoje? Comente abaixo para eu te ajudar',
        tag: 'Engajamento',
        reason: 'Gera conversa genuína e autoridade.',
      },
      {
        label: 'Seguir para Frameworks Semanais',
        value: 'Siga o perfil para receber frameworks práticos de copy, design e vendas toda semana',
        tag: 'Crescimento',
        reason: 'Ideal para posts de topo de funil.',
      },
      {
        label: 'Baixar Material Gratuito',
        value: `Acesse o link da bio e baixe grátis o template pronto para aplicar em minutos`,
        tag: 'Isca Digital',
        reason: 'Capta leads qualificados fora do algoritmo.',
      },
    ],
  },

  general_editorial: {
    objectives: [
      {
        label: 'Salvamentos & Utilidade Prática',
        value: 'Gerar alto volume de salvamentos entregando um guia claro, organizado e aplicável hoje',
        tag: 'Retenção',
        reason: 'Garante excelente desempenho orgânico em qualquer nicho.',
        recommended: true,
      },
      {
        label: 'Autoridade & Cliques no Link',
        value: 'Construir autoridade imediata no tema e direcionar cliques qualificados para o link principal',
        tag: 'Autoridade + Clique',
        reason: 'Equilibra posicionamento e ação comercial.',
        recommended: true,
      },
      {
        label: 'Compartilhamentos Orgânicos',
        value: 'Estimular compartilhamentos espontâneos com ideias claras, memoráveis e úteis para outras pessoas',
        tag: 'Alcance',
        reason: 'Expande a marca para novas audiências sem mídia paga.',
      },
      {
        label: 'Conversas no Direct / WhatsApp',
        value: 'Gerar mensagens diretas de pessoas interessadas em saber mais ou contratar a solução',
        tag: 'Conversão',
        reason: 'Encurta o caminho entre descoberta e atendimento.',
      },
      {
        label: 'Engajamento & Comentários',
        value: 'Provocar comentários genuínos com perguntas relevantes e troca de experiências na comunidade',
        tag: 'Comunidade',
        reason: 'Fortalece vínculo e sinaliza relevância ao algoritmo.',
      },
      {
        label: 'Educação & Quebra de Objeções',
        value: 'Esclarecer dúvidas centrais do público e eliminar barreiras antes da tomada de decisão',
        tag: 'Educação',
        reason: 'Prepara leitores frios para se tornarem clientes.',
      },
      {
        label: 'Crescimento de Audiência Qualificada',
        value: 'Atrair novos seguidores realmente interessados na linha editorial e proposta de valor da marca',
        tag: 'Crescimento',
        reason: 'Sustenta a constância de resultados do canal.',
      },
    ],
    tones: [
      {
        label: 'Didático, Confiante & Prático',
        value: 'Didático, confiante e altamente prático — leitura rápida com valor imediato',
        tag: 'Versátil',
        reason: 'Funciona com alta clareza na maioria dos carrosséis.',
        recommended: true,
      },
      {
        label: 'Acolhedor, Humano & Próximo',
        value: 'Acolhedor, humano e conversacional, criando empatia e confiança desde a capa',
        tag: 'Conexão',
        reason: 'Excelente para relacionamento e comunidade.',
        recommended: true,
      },
      {
        label: 'Direto ao Ponto & Objetivo',
        value: 'Direto, enxuto e objetivo — frases curtas feitas para leitura instantânea no celular',
        tag: 'Mobile-First',
        reason: 'Maximiza conclusão até o último slide.',
      },
      {
        label: 'Estratégico & Analítico',
        value: 'Estratégico, estruturado e embasado, reforçando autoridade profissional',
        tag: 'Autoridade',
        reason: 'Eleva credibilidade em temas técnicos ou B2B.',
      },
      {
        label: 'Inspirador & Transformador',
        value: 'Inspirador, positivo e orientado à ação, mostrando caminhos reais de evolução',
        tag: 'Inspiração',
        reason: 'Forte potencial de compartilhamento nos Stories.',
      },
      {
        label: 'Editorial Elegante & Moderno',
        value: 'Editorial limpo, sofisticado e contemporâneo, transmitindo cuidado de marca',
        tag: 'Premium',
        reason: 'Ótimo para posicionamento de alto valor percebido.',
      },
      {
        label: 'Provocador Construtivo',
        value: 'Assertivo e instigante, quebrando o senso comum logo na capa para prender atenção',
        tag: 'Alto Gancho',
        reason: 'Aumenta a taxa de parada no feed.',
      },
    ],
    audiences: [
      {
        label: 'Público Principal Interessado no Tema',
        value: 'Jovens e adultos interessados no tema que buscam orientações claras e práticas no dia a dia',
        tag: 'Geral Qualificado',
        reason: 'Abrange a audiência central com linguagem acessível.',
        recommended: true,
      },
      {
        label: 'Iniciantes Buscando Passo a Passo',
        value: 'Iniciantes que desejam começar do jeito certo com um guia simples e sem complicações',
        tag: 'Iniciantes',
        reason: 'Grande volume de buscas e alta taxa de salvamento.',
        recommended: true,
      },
      {
        label: 'Profissionais & Empreendedores',
        value: 'Empreendedores, profissionais liberais e gestores que buscam eficiência e resultados práticos',
        tag: 'Profissionais',
        reason: 'Valorizam conteúdos objetivos e soluções confiáveis.',
      },
      {
        label: 'Pessoas com Rotina Corrida',
        value: 'Público ocupado que consome conteúdo pelo celular e precisa de ideias aplicáveis em poucos minutos',
        tag: 'Mobile',
        reason: 'Responde muito bem a listas e checklists visuais.',
      },
      {
        label: 'Praticantes que Buscam Evolução',
        value: 'Pessoas que já conhecem o básico do assunto e procuram aprofundamento e boas práticas',
        tag: 'Intermediário',
        reason: 'Alto engajamento e propensão à conversão.',
      },
      {
        label: 'Líderes, Educadores & Multiplicadores',
        value: 'Líderes, professores e formadores de opinião que compartilham bons materiais com seus grupos',
        tag: 'Multiplicadores',
        reason: 'Ampliam o alcance orgânico com credibilidade.',
      },
      {
        label: 'Comunidade & Seguidores Fiéis',
        value: 'Seguidores engajados e clientes atuais prontos para aprofundar o relacionamento com a marca',
        tag: 'Comunidade',
        reason: 'Excelente resposta a convites, lançamentos e comentários.',
      },
    ],
    ctas: ({ platform }) => [
      {
        label: 'Salvar & Compartilhar',
        value: `Salve este carrossel para consultar depois e envie para alguém que precisa ver isso hoje`,
        tag: 'Retenção + Alcance',
        reason: 'Ativa os dois sinais mais fortes de distribuição orgânica.',
        recommended: true,
      },
      {
        label: 'Clicar no Link Principal',
        value: `Toque no link em ${platform.surface} para conhecer todos os detalhes e começar ainda hoje`,
        tag: 'Conversão',
        reason: 'Direto e claro para geração de cliques.',
        recommended: true,
      },
      {
        label: 'Comentar Palavra-Chave (Link no DM)',
        value: 'Comente "QUERO" abaixo para receber o link e o material complementar no seu privado',
        tag: 'Funil DM',
        reason: 'Combina engajamento com entrega direta.',
      },
      {
        label: 'Chamar no Privado / WhatsApp',
        value: `Ficou com alguma dúvida ou quer dar o próximo passo? ${platform.dmAction}`,
        tag: 'Atendimento',
        reason: 'Ideal para ofertas consultivas e atendimento próximo.',
      },
      {
        label: 'Pergunta para Gerar Comentários',
        value: 'Qual destes pontos mais faz sentido para a sua realidade hoje? Comente abaixo!',
        tag: 'Engajamento',
        reason: 'Estimula conversa autêntica na publicação.',
      },
      {
        label: 'Seguir para Mais Conteúdos',
        value: 'Siga o perfil para receber toda semana novos guias práticos e diretos ao ponto',
        tag: 'Crescimento',
        reason: 'Converte novos visitantes em seguidores.',
      },
      {
        label: 'Aplicar o Primeiro Passo Hoje',
        value: 'Escolha apenas 1 passo deste guia para colocar em prática hoje e volte aqui para contar o resultado',
        tag: 'Ação Prática',
        reason: 'Gera comprometimento e retorno ao perfil.',
      },
    ],
  },
};

export function buildThemeSignature(briefing: Pick<CarouselBriefing, 'theme' | 'platform' | 'objective'>): string {
  return `${normalizeText(briefing.theme)}|${briefing.platform}`;
}

/**
 * Generates an instant, zero-latency pack of 7 theme- and platform-coherent presets
 * for Objetivo, Tom de voz, Público-alvo, and Chamada para ação (CTA).
 */
export function buildContextualStrategyPresets(
  briefing: Pick<CarouselBriefing, 'theme' | 'platform' | 'objective'>
): StrategyPresetPack {
  const { domainId, domainLabel, isAppLike } = detectEditorialDomain(briefing.theme);
  const template = DOMAIN_TEMPLATES[domainId] || DOMAIN_TEMPLATES.general_editorial;
  const platformCtx = getPlatformActionNoun(briefing.platform);

  const mapWithIds = (
    prefix: string,
    items: Omit<StrategyPresetOption, 'id'>[]
  ): StrategyPresetOption[] =>
    items.map((item, idx) => ({
      ...item,
      id: `${domainId}-${prefix}-${idx + 1}`,
    }));

  const objectives = mapWithIds('obj', template.objectives);
  const tones = mapWithIds('tone', template.tones);
  const audiences = mapWithIds('aud', template.audiences);
  const ctas = mapWithIds(
    'cta',
    template.ctas({ platform: platformCtx, isAppLike })
  );

  // Dynamically promote CTA that matches the user's current objective intent if applicable
  const normObj = normalizeText(briefing.objective);
  if (normObj) {
    const wantsSaves = /\b(salvament|retencao|guia|estudo)\b/i.test(normObj);
    const wantsShare = /\b(compartilh|alcance|viral|grupos?|celula)\b/i.test(normObj);
    const wantsComments = /\b(comentari|engajamento|direct|dm)\b/i.test(normObj);

    const matchIndex = ctas.findIndex((c) => {
      const hay = normalizeText(`${c.label} ${c.tag} ${c.value}`);
      if (wantsSaves && /salv/.test(hay)) return true;
      if (wantsShare && /(compartilh|envie|indic|convite)/.test(hay)) return true;
      if (wantsComments && /(coment|direct|dm|privado)/.test(hay)) return true;
      return false;
    });

    if (matchIndex > 0) {
      const promoted = { ...ctas[matchIndex], recommended: true };
      ctas.splice(matchIndex, 1);
      ctas.unshift(promoted);
    }
  }

  return {
    domainId,
    domainLabel,
    source: 'contextual_engine',
    themeSignature: buildThemeSignature(briefing),
    objectives,
    tones,
    audiences,
    ctas,
  };
}

function sanitizePresetList(
  rawList: unknown,
  fallbackList: StrategyPresetOption[],
  prefix: string
): StrategyPresetOption[] {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return fallbackList;
  }

  const seen = new Set<string>();
  const cleaned: StrategyPresetOption[] = [];

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const value = typeof item.value === 'string' ? item.value.trim().slice(0, 220) : '';
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 70) : '';
    if (!value) continue;

    const dedupeKey = normalizeText(value);
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    cleaned.push({
      id: `ai-${prefix}-${cleaned.length + 1}`,
      label: label || value.slice(0, 48),
      value,
      tag: typeof item.tag === 'string' && item.tag.trim() ? item.tag.trim().slice(0, 26) : 'IA',
      reason:
        typeof item.reason === 'string' && item.reason.trim()
          ? item.reason.trim().slice(0, 140)
          : 'Sugestão calibrada pela IA para coerência com o tema do briefing.',
      recommended: Boolean(item.recommended) || cleaned.length === 0,
    });

    if (cleaned.length >= 8) break;
  }

  // Top up from contextual fallback if AI returned fewer than 6 items
  for (const fb of fallbackList) {
    if (cleaned.length >= 7) break;
    const key = normalizeText(fb.value);
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push({ ...fb, recommended: false });
    }
  }

  if (cleaned.length > 0 && !cleaned.some((o) => o.recommended)) {
    cleaned[0] = { ...cleaned[0], recommended: true };
  }

  return cleaned;
}

/**
 * Safely validates and normalizes Gemini AI JSON output into a guaranteed 6–8 options-per-field StrategyPresetPack.
 */
export function normalizeAiStrategyPresets(
  raw: unknown,
  fallback: StrategyPresetPack
): StrategyPresetPack {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const domainLabel =
    typeof obj.domainLabel === 'string' && obj.domainLabel.trim()
      ? obj.domainLabel.trim().slice(0, 60)
      : fallback.domainLabel;

  return {
    domainId: fallback.domainId,
    domainLabel,
    source: 'gemini',
    themeSignature: fallback.themeSignature,
    objectives: sanitizePresetList(obj.objectives, fallback.objectives, 'obj'),
    tones: sanitizePresetList(obj.tones, fallback.tones, 'tone'),
    audiences: sanitizePresetList(obj.audiences, fallback.audiences, 'aud'),
    ctas: sanitizePresetList(obj.ctas, fallback.ctas, 'cta'),
  };
}

/**
 * Combines an existing field text with a newly selected preset cleanly without duplication.
 */
export function combineStrategyFieldValue(currentValue: string, addition: string): string {
  const cur = (currentValue || '').trim();
  const add = (addition || '').trim();
  if (!add) return cur;
  if (!cur) return add;

  const normCur = normalizeText(cur);
  const normAdd = normalizeText(add);
  if (normCur.includes(normAdd)) return cur;

  const separator = cur.endsWith(';') || cur.endsWith('.') ? ' ' : '; ';
  return `${cur}${separator}${add}`;
}
