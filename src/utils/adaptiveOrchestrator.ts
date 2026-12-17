import type { CarouselBriefing, PlatformId } from './carouselLogic.ts';
import {
  buildContextProfileFromBriefing,
  getFamiliarityOption,
  getSensitivityOption,
  getTimelinessOption,
  isHighSensitivity,
  isTimeSensitiveTimeliness,
  type EditorialContextProfile,
} from './contextualProfileAndMemory.ts';
import { extractPromisedNumberFromText } from './editorialExcellence.ts';

export type CompetenceModuleId =
  | 'estrategista'
  | 'pesquisador_verificador'
  | 'editor_coerencia'
  | 'roteirista'
  | 'guardiao_marca'
  | 'diretor_visual'
  | 'especialista_canal'
  | 'analista';

export type AdaptiveRouteGenre =
  | 'assunto_atual'
  | 'tutorial'
  | 'historia_pessoal'
  | 'estudo_de_caso'
  | 'comparacao'
  | 'campanha'
  | 'reflexao_devocional'
  | 'conteudo_sensivel';

export type CtaPolicyMode =
  | 'comercial_proporcional'
  | 'engajamento_leve'
  | 'aplicacao_reflexiva'
  | 'sem_cta_comercial';

export type NumericalPromiseResolutionOption = {
  id: 'reduzir_promessa' | 'aumentar_slides' | 'agrupamento_legivel';
  label: string;
  targetSlideCount: number;
  description: string;
};

export interface SlideArcSlot {
  slideNumber: number;
  role: string;
  purpose: string;
}

export interface AdaptiveEditorialProposal {
  id: string;
  diagnosedGenre: AdaptiveRouteGenre;
  genreLabel: string;
  goal: string;
  audience: string;
  channel: PlatformId;
  strategyTitle: string;
  rationale: string;
  selectedModules: Array<{
    id: CompetenceModuleId;
    label: string;
    reason: string;
  }>;
  optionalFrameworksSuggested: string[];
  frameworkMandated: false;
  ctaPolicy: CtaPolicyMode;
  densityGuidance: string;
  recommendedSlideCount: number;
  slideArc: SlideArcSlot[];
  requiredSources: string[];
  numericalPromiseOptions: NumericalPromiseResolutionOption[];
  editable: true;
  createdAtIso: string;
}

export const COMPETENCE_MODULE_LABELS: Record<CompetenceModuleId, string> = {
  estrategista: 'Estrategista Editorial',
  pesquisador_verificador: 'Pesquisador / Verificador',
  editor_coerencia: 'Editor de Coerência',
  roteirista: 'Roteirista Narrativo',
  guardiao_marca: 'Guardião da Marca',
  diretor_visual: 'Diretor Visual / QA',
  especialista_canal: 'Especialista de Canal',
  analista: 'Analista de Resultados',
};

export const GENRE_LABELS: Record<AdaptiveRouteGenre, string> = {
  assunto_atual: 'Assunto Atual / Análise de Cenário',
  tutorial: 'Tutorial / Guia Prático',
  historia_pessoal: 'História / Experiência Pessoal',
  estudo_de_caso: 'Estudo de Caso',
  comparacao: 'Comparação / Critérios de Escolha',
  campanha: 'Campanha / Oferta Comercial',
  reflexao_devocional: 'Reflexão / Devocional',
  conteudo_sensivel: 'Conteúdo Sensível / Utilidade Pública',
};

export function diagnoseEditorialGenre(profile: EditorialContextProfile): AdaptiveRouteGenre {
  const text = `${profile.topic} ${profile.goal} ${profile.voice} ${profile.constraints}`.toLowerCase();

  if (/\b(b[ií]blia|devocional|ora[cç][aã]o|evangelho|salmo|espiritual|f[eé]|reflex[aã]o\s+di[aá]ria)\b/i.test(text)) {
    return 'reflexao_devocional';
  }
  if (profile.sensitivity === 'alto_risco_publico') {
    return 'conteudo_sensivel';
  }
  if (isHighSensitivity(profile.sensitivity)) {
    if (/\b(esgotamento|sa[uú]de|ansiedade|depress[aã]o|apoio|acolhimento|luto|terapia|lgpd|lei|m[eé]dic[oa])\b/i.test(text)) {
      return 'conteudo_sensivel';
    }
  }
  if (/\b(mentoria|curso|inscri[cç][oõ]es|turma|oferta|venda|desconto|compre|matr[ií]cula|campanha)\b/i.test(text)) {
    return 'campanha';
  }
  if (isTimeSensitiveTimeliness(profile.timeliness)) {
    return 'assunto_atual';
  }
  if (/\b(estudo\s+de\s+caso|case\s+de|como\s+padronizamos|bastidores\s+do\s+resultado|antes\s+e\s+depois\s+real)\b/i.test(text)) {
    return 'estudo_de_caso';
  }
  if (/\b(vs\.?|versus|ou\s+|comparativo|compara[cç][aã]o|diferen[cç]a\s+entre|qual\s+escolher)\b/i.test(text)) {
    return 'comparacao';
  }
  if (/\b(minha\s+hist[oó]ria|aprendi|o\s+erro\s+que\s+me|relato|experi[eê]ncia\s+pessoal|quando\s+eu)\b/i.test(text)) {
    return 'historia_pessoal';
  }
  return 'tutorial';
}

function buildSlideArcForGenre(genre: AdaptiveRouteGenre, slideCount: number): SlideArcSlot[] {
  const safeCount = Math.max(3, Math.min(12, slideCount));
  const middleCount = safeCount - 2;
  const slots: SlideArcSlot[] = [];

  if (genre === 'reflexao_devocional') {
    slots.push({ slideNumber: 1, role: 'Abertura Serena', purpose: 'Tema central e convite à leitura sem apelo comercial.' });
    for (let i = 1; i <= middleCount; i++) {
      slots.push({
        slideNumber: i + 1,
        role: i === 1 ? 'Referência & Contexto' : i === middleCount ? 'Aplicação Prática' : `Desdobramento 0${i}`,
        purpose: 'Desenvolver 1 ponto com nuance, tradição informada e clareza.',
      });
    }
    slots.push({ slideNumber: safeCount, role: 'Fechamento & Prática', purpose: 'Aplicação serena no cotidiano sem CTA comercial forçado.' });
    return slots;
  }

  if (genre === 'historia_pessoal') {
    slots.push({ slideNumber: 1, role: 'Ponto de Partida', purpose: 'Apresentar a situação real com voz autêntica.' });
    const stages = ['Contexto Real', 'Tensão / Erro', 'Ponto de Virada', 'Aprendizado Prático'];
    for (let i = 1; i <= middleCount; i++) {
      slots.push({
        slideNumber: i + 1,
        role: stages[(i - 1) % stages.length],
        purpose: 'Aprofundar o relato respeitando contexto e consentimento de terceiros.',
      });
    }
    slots.push({ slideNumber: safeCount, role: 'Convite à Conversa', purpose: 'Pergunta genuína de troca com a audiência.' });
    return slots;
  }

  if (genre === 'campanha') {
    slots.push({ slideNumber: 1, role: 'Proposta de Valor', purpose: 'Clareza sobre para quem é e qual problema real resolve.' });
    const stages = ['Diagnóstico da Dor', 'Como Funciona a Oferta', 'Prova / Evidência Verificável', 'Objeções e Limites'];
    for (let i = 1; i <= middleCount; i++) {
      slots.push({
        slideNumber: i + 1,
        role: stages[(i - 1) % stages.length],
        purpose: 'Apresentar argumentos concretos sem garantias absolutas.',
      });
    }
    slots.push({ slideNumber: safeCount, role: 'CTA Proporcional', purpose: 'Próximo passo transparente (datas, link ou detalhes).' });
    return slots;
  }

  if (genre === 'assunto_atual') {
    slots.push({ slideNumber: 1, role: 'Fato & Contexto', purpose: 'O que mudou, quando aconteceu e por que importa.' });
    for (let i = 1; i <= middleCount; i++) {
      slots.push({
        slideNumber: i + 1,
        role: i === 1 ? 'Fontes & Dados Verificados' : `Impacto Prático 0${i}`,
        purpose: 'Separar fato confirmado de interpretação ou cenário em aberto.',
      });
    }
    slots.push({ slideNumber: safeCount, role: 'Síntese & Próximos Sinais', purpose: 'O que acompanhar nos próximos dias com data explícita.' });
    return slots;
  }

  if (genre === 'conteudo_sensivel') {
    slots.push({ slideNumber: 1, role: 'Acolhimento & Escopo', purpose: 'Enquadramento responsável com aviso informativo quando aplicável.' });
    for (let i = 1; i <= middleCount; i++) {
      slots.push({
        slideNumber: i + 1,
        role: `Orientação Responsável 0${i}`,
        purpose: 'Informação verificável e empática, sem sensacionalismo.',
      });
    }
    slots.push({ slideNumber: safeCount, role: 'Recursos & Apoio', purpose: 'Indicação de suporte qualificado sem CTA comercial.' });
    return slots;
  }

  if (genre === 'comparacao') {
    slots.push({ slideNumber: 1, role: 'Pergunta de Decisão', purpose: 'Apresentar as opções comparadas e o critério principal.' });
    for (let i = 1; i <= middleCount; i++) {
      slots.push({
        slideNumber: i + 1,
        role: i === 1 ? 'Opção A (Quando Brilha)' : i === 2 ? 'Opção B (Quando Brilha)' : `Critério 0${i}`,
        purpose: 'Explicar trade-offs reais sem absolutismos.',
      });
    }
    slots.push({ slideNumber: safeCount, role: 'Regra Prática de Escolha', purpose: 'Resumo acionável para decidir conforme contexto.' });
    return slots;
  }

  // Tutorial / Estudo de caso
  slots.push({
    slideNumber: 1,
    role: genre === 'estudo_de_caso' ? 'Contexto & Escopo' : 'Objetivo do Tutorial',
    purpose: 'Deixar claro o que o leitor aprenderá ou observará.',
  });
  for (let i = 1; i <= middleCount; i++) {
    slots.push({
      slideNumber: i + 1,
      role: genre === 'estudo_de_caso' ? `Etapa / Evidência 0${i}` : `Passo 0${i}`,
      purpose: 'Entregar 1 passo ou evidência prática de forma autocontida.',
    });
  }
  slots.push({
    slideNumber: safeCount,
    role: 'Resumo & Aplicação',
    purpose: 'Fechamento útil com próximo passo opcional proporcional ao tema.',
  });
  return slots;
}

/**
 * Phase 4 Adaptive Narrative Orchestrator:
 * Diagnoses the request first, selects ONLY the competence modules needed for this context,
 * never forces a single marketing framework globally, and proposes clean options for N-item promises.
 */
export function buildAdaptiveEditorialProposal(params: {
  briefing: CarouselBriefing;
  contextProfile?: EditorialContextProfile;
  hasActiveBrandMemory?: boolean;
  hasHistoricalMetrics?: boolean;
}): AdaptiveEditorialProposal {
  const profile = params.contextProfile ?? buildContextProfileFromBriefing(params.briefing);
  const genre = diagnoseEditorialGenre(profile);

  // Select ONLY necessary modules based on diagnosed need (never run every module blindly)
  const selectedModules: AdaptiveEditorialProposal['selectedModules'] = [
    {
      id: 'editor_coerencia',
      label: COMPETENCE_MODULE_LABELS.editor_coerencia,
      reason: 'Garante consistência entre promessa, números, slides e legenda.',
    },
    {
      id: 'roteirista',
      label: COMPETENCE_MODULE_LABELS.roteirista,
      reason: `Adapta o arco narrativo ao gênero "${GENRE_LABELS[genre]}".`,
    },
  ];

  if (
    genre === 'assunto_atual' ||
    genre === 'estudo_de_caso' ||
    genre === 'campanha' ||
    genre === 'conteudo_sensivel' ||
    profile.evidencePolicy === 'alta_exigencia_fontes'
  ) {
    selectedModules.push({
      id: 'pesquisador_verificador',
      label: COMPETENCE_MODULE_LABELS.pesquisador_verificador,
      reason: 'Pauta envolve fatos atuais, dados, garantias ou sensibilidade que exigem verificação.',
    });
  }

  if (genre === 'campanha' || genre === 'comparacao' || genre === 'estudo_de_caso') {
    selectedModules.push({
      id: 'estrategista',
      label: COMPETENCE_MODULE_LABELS.estrategista,
      reason: 'Alinha oferta, público, objeções e papel na linha editorial.',
    });
  }

  if (params.hasActiveBrandMemory) {
    selectedModules.push({
      id: 'guardiao_marca',
      label: COMPETENCE_MODULE_LABELS.guardiao_marca,
      reason: 'Consulta a memória editorial editável da marca sem engessar a pauta.',
    });
  }

  selectedModules.push({
    id: 'diretor_visual',
    label: COMPETENCE_MODULE_LABELS.diretor_visual,
    reason: `Valida hierarquia, contraste e safe area para o formato ${profile.format}.`,
  });

  if (profile.channel !== 'website') {
    selectedModules.push({
      id: 'especialista_canal',
      label: COMPETENCE_MODULE_LABELS.especialista_canal,
      reason: `Ajusta ritmo e exportação para ${profile.channel} preservando o significado.`,
    });
  }

  if (params.hasHistoricalMetrics) {
    selectedModules.push({
      id: 'analista',
      label: COMPETENCE_MODULE_LABELS.analista,
      reason: 'Considera hipóteses revisáveis de desempenho anterior sem inferir causalidade.',
    });
  }

  // Optional frameworks suggested only when genuinely helpful — NEVER mandated
  const optionalFrameworksSuggested: string[] = [];
  if (genre === 'campanha') {
    optionalFrameworksSuggested.push('AIDA (opcional)', 'PAS (opcional)', 'Marketing 4.0 / 5 As (opcional)');
  } else if (genre === 'tutorial') {
    optionalFrameworksSuggested.push('Checklist passo a passo (opcional)');
  } else if (genre === 'historia_pessoal') {
    optionalFrameworksSuggested.push('Arco narrativo pessoal (contexto → tensão → aprendizado)');
  } else if (genre === 'estudo_de_caso') {
    optionalFrameworksSuggested.push('Situação → Ação → Resultado com Fonte');
  }

  const ctaPolicy: CtaPolicyMode =
    genre === 'campanha'
      ? 'comercial_proporcional'
      : genre === 'reflexao_devocional' || genre === 'conteudo_sensivel'
      ? 'sem_cta_comercial'
      : genre === 'historia_pessoal'
      ? 'engajamento_leve'
      : 'aplicacao_reflexiva';

  const densityGuidance =
    genre === 'tutorial' || genre === 'estudo_de_caso'
      ? 'Média-enxuta: 1 passo/evidência por slide (12–22 palavras de apoio com exemplo concreto).'
      : genre === 'reflexao_devocional' || genre === 'conteudo_sensivel'
      ? 'Serena e respirável: frases claras (10–18 palavras), espaço negativo amplo e tom humano.'
      : 'Concisa mobile-first: títulos diretos (5–9 palavras) e apoio escaneável (10–17 palavras).';

  const requiredSources: string[] = [];
  if (genre === 'assunto_atual') {
    requiredSources.push('Fonte primária ou veículo confiável com data explícita do acontecimento.');
  }
  if (genre === 'estudo_de_caso' || genre === 'campanha') {
    requiredSources.push('Registro verificável de qualquer percentual, ganho ou prazo citado.');
  }
  if (genre === 'reflexao_devocional') {
    requiredSources.push('Referência textual/tradição informada quando citar passagem específica; evitar estatísticas sem fonte.');
  }
  if (genre === 'conteudo_sensivel') {
    requiredSources.push('Referência institucional ou aviso claro de que o conteúdo não substitui orientação profissional.');
  }

  // Numerical promise handling without cramming
  const promisedN = extractPromisedNumberFromText(profile.topic);
  const availableMiddle = Math.max(1, profile.preferredSlideCount - 2);
  const numericalPromiseOptions: NumericalPromiseResolutionOption[] = [];
  let recommendedSlideCount = profile.preferredSlideCount;

  if (promisedN && promisedN > availableMiddle) {
    const expandedTotal = Math.min(12, promisedN + 2);
    numericalPromiseOptions.push(
      {
        id: 'aumentar_slides',
        label: `Expandir para ${expandedTotal} slides`,
        targetSlideCount: expandedTotal,
        description: `Entrega 1 ideia por slide intermediário (${promisedN} itens + capa + fechamento dedicado).`,
      },
      {
        id: 'reduzir_promessa',
        label: `Ajustar promessa para ${availableMiddle} itens`,
        targetSlideCount: profile.preferredSlideCount,
        description: `Mantém ${profile.preferredSlideCount} slides com folga visual e zero ideias espremidas.`,
      },
      {
        id: 'agrupamento_legivel',
        label: 'Agrupar em blocos temáticos claros',
        targetSlideCount: profile.preferredSlideCount,
        description: 'Reorganiza os itens em 2 ou 3 macro-pilares nomeados (em vez de empilhar "04 & 05").',
      }
    );
    recommendedSlideCount = expandedTotal;
  }

  const strategyTitle =
    genre === 'reflexao_devocional'
      ? 'Roteiro Reflexivo com Nuance e Aplicação (Sem CTA Comercial)'
      : genre === 'conteudo_sensivel'
      ? 'Comunicação Responsável com Acolhimento e Fontes'
      : genre === 'assunto_atual'
      ? 'Cobertura Contextual com Verificação Prévia'
      : genre === 'campanha'
      ? 'Apresentação de Oferta com Prova e CTA Proporcional'
      : genre === 'historia_pessoal'
      ? 'Relato Autêntico com Contexto e Conversa'
      : genre === 'comparacao'
      ? 'Comparativo Equilibrado por Critérios Reais'
      : genre === 'estudo_de_caso'
      ? 'Estudo de Caso Transparente (Contexto → Evidência)'
      : 'Tutorial Prático Passo a Passo (1 Ideia por Slide)';

  return {
    id: `proposal-${Date.now()}`,
    diagnosedGenre: genre,
    genreLabel: GENRE_LABELS[genre],
    goal: profile.goal,
    audience: profile.audience,
    channel: profile.channel,
    strategyTitle,
    rationale: `Diagnóstico inicial classificou a pauta como "${GENRE_LABELS[genre]}" (familiaridade: ${getFamiliarityOption(profile.familiarity).shortLabel}, sensibilidade: ${getSensitivityOption(profile.sensitivity).shortLabel}, atualidade: ${getTimelinessOption(profile.timeliness).shortLabel}). Foram ativados apenas ${selectedModules.length} de 8 módulos para evitar burocracia ou imposição de frameworks inadequados.`,
    selectedModules,
    optionalFrameworksSuggested,
    frameworkMandated: false,
    ctaPolicy,
    densityGuidance,
    recommendedSlideCount,
    slideArc: buildSlideArcForGenre(genre, profile.preferredSlideCount),
    requiredSources,
    numericalPromiseOptions,
    editable: true,
    createdAtIso: new Date().toISOString(),
  };
}
