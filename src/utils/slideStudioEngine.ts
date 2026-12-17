import {
  getImageFormatSpec,
  getPlatformSpec,
  type CarouselBriefing,
  type GeneratedCarouselResult,
  type SlideItem,
} from './carouselLogic.ts';

export type StudioCompositionGrid = 'none' | 'thirds' | 'center' | 'modular';
export type SlideApprovalStatus = 'rascunho' | 'revisao' | 'aprovado';
export type StudioSlidePolishMode =
  | 'impacto_gancho'
  | 'enxugar_3s'
  | 'autoridade_profunda'
  | 'reforcar_cta'
  | 'harmonizar_cognitivo';

export type SlideArchetypeId =
  | 'capa_magnetica'
  | 'passo_sistema'
  | 'prova_evidencia'
  | 'comparativo_contraste'
  | 'checklist_pratico'
  | 'fechamento_cta';

export interface SlideArchetypeSpec {
  id: SlideArchetypeId;
  label: string;
  shortLabel: string;
  description: string;
  kickerTemplate: string;
}

export const SLIDE_ARCHETYPES: SlideArchetypeSpec[] = [
  {
    id: 'capa_magnetica',
    label: 'Capa Magnética (Gancho)',
    shortLabel: 'Capa',
    description: 'Abertura de alto impacto para parar o scroll em 2 segundos.',
    kickerTemplate: 'CAPA · TESE CENTRAL',
  },
  {
    id: 'passo_sistema',
    label: 'Passo / Sistema Prático',
    shortLabel: 'Passo',
    description: '1 mecanismo concreto e acionável com ganho imediato.',
    kickerTemplate: 'PASSO {NN} · MÉTODO',
  },
  {
    id: 'prova_evidencia',
    label: 'Prova, Dado ou Estudo de Caso',
    shortLabel: 'Prova',
    description: 'Argumento verificável, métrica concreta ou bastidor real.',
    kickerTemplate: 'EVIDÊNCIA {NN} · PROVA',
  },
  {
    id: 'comparativo_contraste',
    label: 'Mito vs. Verdade / Antes vs. Depois',
    shortLabel: 'Contraste',
    description: 'Quebra de crença comparando erro comum vs. abordagem certa.',
    kickerTemplate: 'CONTRASTE {NN} · CLAREZA',
  },
  {
    id: 'checklist_pratico',
    label: 'Checklist / Protocolo Aplicável',
    shortLabel: 'Checklist',
    description: 'Resumo executável em itens curtos para gerar salvamentos.',
    kickerTemplate: 'CHECKLIST {NN} · AÇÃO',
  },
  {
    id: 'fechamento_cta',
    label: 'Fechamento & Chamada (CTA)',
    shortLabel: 'CTA Final',
    description: 'Síntese da transformação com próximo passo proporcional.',
    kickerTemplate: 'PRÓXIMO PASSO · CTA',
  },
];

export const STUDIO_POLISH_MODES: Array<{
  id: StudioSlidePolishMode;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'harmonizar_cognitivo',
    label: 'Harmonizar (Briefing + 6 Camadas)',
    shortLabel: 'Harmonizar IA',
    description: 'Alinha tom, linguística PT-BR, rigor e público do slide ao planejamento.',
  },
  {
    id: 'impacto_gancho',
    label: 'Elevar Gancho & Retenção',
    shortLabel: '+ Impacto',
    description: 'Torna o título mais magnético e cria open loop natural para o próximo slide.',
  },
  {
    id: 'enxugar_3s',
    label: 'Enxugar p/ Leitura Mobile 3s',
    shortLabel: 'Enxugar 3s',
    description: 'Corta excessos preservando a ideia central para escaneabilidade instantânea.',
  },
  {
    id: 'autoridade_profunda',
    label: 'Aprofundar Autoridade & Rigor',
    shortLabel: '+ Autoridade',
    description: 'Substitui generalidades por mecanismo específico, precisão e clareza técnica.',
  },
  {
    id: 'reforcar_cta',
    label: 'Reforçar Fechamento & CTA',
    shortLabel: '+ Conversão',
    description: 'Conecta o valor do slide à chamada de ação nativa da plataforma.',
  },
];

export interface SlideHealthDiagnostic {
  slideId: string;
  slideNumber: number;
  score: number; // 0..100
  status: 'otimo' | 'atencao' | 'critico';
  kickerWords: number;
  headlineWords: number;
  bodyWords: number;
  readingSeconds: number;
  issues: string[];
}

export interface DeckHealthReport {
  overallScore: number; // 0..100
  totalReadingSeconds: number;
  readySlidesCount: number;
  slideDiagnostics: SlideHealthDiagnostic[];
  deckAlerts: string[];
}

export function countWords(text: string): number {
  const clean = (text || '').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

/**
 * Creates a context-aware new SlideItem from an editorial archetype while strictly respecting
 * Firestore's 11-key SlideItem schema and character ceilings.
 */
export function buildSlideFromArchetype(params: {
  archetypeId: SlideArchetypeId;
  briefing: CarouselBriefing;
  nextSlideNumber: number;
  id?: string;
}): SlideItem {
  const { archetypeId, briefing, nextSlideNumber } = params;
  const nn = String(Math.max(1, nextSlideNumber)).padStart(2, '0');
  const shortTopic = (briefing.theme || 'sua estratégia editorial').trim().slice(0, 72);
  const audience = (briefing.targetAudience || 'sua audiência').trim().slice(0, 60);
  const cta = (briefing.cta || 'Salve este guia e compartilhe com quem precisa aplicar hoje.').trim().slice(0, 140);
  const handle = (briefing.profileHandle || '@maestrosdaia').trim().slice(0, 40);
  const id = params.id || `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  switch (archetypeId) {
    case 'capa_magnetica':
      return {
        id,
        slideNumber: nextSlideNumber,
        kicker: 'CAPA · TESE CENTRAL',
        headline: shortTopic.length >= 12 ? shortTopic : 'O Método Direto para Evoluir com Clareza',
        body: `Guia prático para ${audience} aplicar sem retrabalho e com resultado visível.`,
        visualPrompt: `Cena editorial de alto impacto para "${shortTopic}", contraste dramático e espaço negativo limpo para tipografia.`,
        designTip: 'Destaque o título em grande escala com contraste mínimo 7:1 e margem limpa.',
      };
    case 'prova_evidencia':
      return {
        id,
        slideNumber: nextSlideNumber,
        kicker: `EVIDÊNCIA ${nn} · PROVA`,
        headline: 'O Dado Concreto que Comprova o Método',
        body: 'Substitua suposições por um critério mensurável: cite fonte, prazo real e impacto observado na prática.',
        visualPrompt: `Composição editorial minimalista com estética analítica e foco em clareza visual sobre "${shortTopic}".`,
        designTip: 'Destaque o número ou indicador principal com a cor de acento da paleta.',
      };
    case 'comparativo_contraste':
      return {
        id,
        slideNumber: nextSlideNumber,
        kicker: `CONTRASTE ${nn} · CLAREZA`,
        headline: 'Erro Silencioso vs. Execução Estruturada',
        body: 'Enquanto a abordagem comum improvisa no volume, o método foca no gargalo exato que gera avanço real.',
        visualPrompt: `Visual editorial em contraste equilibrado (luz e sombra) representando clareza estratégica sobre "${shortTopic}".`,
        designTip: 'Use contraste limpo entre a frase de ruptura e o texto de apoio escaneável.',
      };
    case 'checklist_pratico':
      return {
        id,
        slideNumber: nextSlideNumber,
        kicker: `CHECKLIST ${nn} · AÇÃO`,
        headline: '3 Verificações Rápidas Antes de Publicar',
        body: '1) Promessa específica. 2) Uma ideia clara por tela. 3) Próximo passo alinhado ao objetivo do canal.',
        visualPrompt: `Editorial clean com textura sutil e organização geométrica para checklist sobre "${shortTopic}".`,
        designTip: 'Mantenha alinhamento à esquerda e espaçamento generoso entre linhas para leitura em 3s.',
      };
    case 'fechamento_cta':
      return {
        id,
        slideNumber: nextSlideNumber,
        kicker: 'PRÓXIMO PASSO · CTA',
        headline: 'Coloque em Prática Ainda Hoje',
        body: `${cta} — Acompanhe ${handle} para receber os próximos guias completos.`,
        visualPrompt: `Fechamento editorial sofisticado com foco na chamada final e identidade visual limpa de ${handle}.`,
        designTip: 'Mantenha CTA nítida, botão/QR opcional no canto seguro e assinatura discreta.',
      };
    case 'passo_sistema':
    default:
      return {
        id,
        slideNumber: nextSlideNumber,
        kicker: `PASSO ${nn} · MÉTODO`,
        headline: `Etapa ${nn}: Mecanismo Prático Aplicável`,
        body: `Detalhe exatamente 1 ação objetiva para ${audience} executar em poucos minutos e avançar ao próximo slide.`,
        visualPrompt: `Cena fotográfica editorial coerente com "${shortTopic}", iluminação refinada e área limpa para texto.`,
        designTip: 'Garanta 1 ideia por slide, título entre 5 e 9 palavras e apoio enxuto.',
      };
  }
}

/**
 * Evaluates a single slide across mobile 3-second readability, word density, completeness,
 * visual hierarchy readiness, and WCAG contrast.
 */
export function evaluateSlideHealth(
  slide: SlideItem,
  index: number,
  totalSlides: number,
  wcagContrastRatio = 7
): SlideHealthDiagnostic {
  const kickerWords = countWords(slide.kicker);
  const headlineWords = countWords(slide.headline);
  const bodyWords = countWords(slide.body);
  const totalWords = kickerWords + headlineWords + bodyWords;
  // Average mobile carousel reading pace ~3.5 words/sec + 1.5s visual scan
  const readingSeconds = Math.max(2, Math.round(totalWords / 3.5 + 1.5));

  const issues: string[] = [];
  let score = 100;

  if (headlineWords === 0) {
    score -= 40;
    issues.push('Título vazio — adicione uma manchete direta de 5 a 9 palavras.');
  } else if (headlineWords < 3) {
    score -= 10;
    issues.push('Título muito curto — pode perder contexto no feed.');
  } else if (headlineWords > 12) {
    score -= 14;
    issues.push(`Título longo (${headlineWords} palavras) — ideal entre 5 e 9 palavras para leitura rápida.`);
  }

  if (bodyWords === 0) {
    score -= 22;
    issues.push('Texto de apoio vazio — complemente a tese com 10 a 20 palavras objetivas.');
  } else if (bodyWords > 34) {
    score -= 16;
    issues.push(`Texto de apoio denso (${bodyWords} palavras) — use "Enxugar 3s" para melhorar escaneabilidade.`);
  } else if (bodyWords > 24) {
    score -= 6;
    issues.push(`Apoio levemente extenso (${bodyWords} palavras) — considere cortar 1 frase acessória.`);
  }

  if (kickerWords === 0) {
    score -= 6;
    issues.push('Sem etiqueta superior (kicker) — ajuda o leitor a situar o progresso.');
  } else if (kickerWords > 7) {
    score -= 6;
    issues.push('Kicker longo — mantenha entre 2 e 5 palavras.');
  }

  if (index === totalSlides - 1 && totalSlides >= 2) {
    const combinedFinal = `${slide.headline} ${slide.body}`.toLowerCase();
    if (
      !/\b(salv|compartilh|coment|clique|link|envie|acesse|baixe|aplique|comece|siga|acompanhe|mande|chame|pratic|reflit|convers)\b/i.test(
        combinedFinal
      )
    ) {
      score -= 10;
      issues.push('Último slide sem verbo de fechamento ou próximo passo claro.');
    }
  }

  if (wcagContrastRatio < 4.5) {
    score -= 15;
    issues.push(`Contraste WCAG baixo (${wcagContrastRatio.toFixed(1)}:1) — ajuste a cor na aba Estilo.`);
  }

  score = Math.max(0, Math.min(100, score));
  const status: SlideHealthDiagnostic['status'] =
    score >= 85 ? 'otimo' : score >= 65 ? 'atencao' : 'critico';

  return {
    slideId: slide.id,
    slideNumber: slide.slideNumber,
    score,
    status,
    kickerWords,
    headlineWords,
    bodyWords,
    readingSeconds,
    issues,
  };
}

/**
 * Evaluates the entire carousel deck for pacing, duplicate headlines, readability, and launch readiness.
 */
export function evaluateDeckHealth(
  slides: SlideItem[],
  wcagContrastRatio = 7
): DeckHealthReport {
  if (slides.length === 0) {
    return {
      overallScore: 0,
      totalReadingSeconds: 0,
      readySlidesCount: 0,
      slideDiagnostics: [],
      deckAlerts: ['Adicione pelo menos 2 slides para compor um carrossel.'],
    };
  }

  const slideDiagnostics = slides.map((s, idx) =>
    evaluateSlideHealth(s, idx, slides.length, wcagContrastRatio)
  );
  const deckAlerts: string[] = [];

  // Duplicate headline check
  const seenHeadlines = new Map<string, number>();
  for (const s of slides) {
    const norm = s.headline.trim().toLowerCase().replace(/\s+/g, ' ');
    if (norm.length >= 6) {
      const prev = seenHeadlines.get(norm);
      if (prev !== undefined) {
        deckAlerts.push(`Títulos duplicados detectados nos slides ${prev} e ${s.slideNumber}.`);
      } else {
        seenHeadlines.set(norm, s.slideNumber);
      }
    }
  }

  // Dense slides check
  const denseSlides = slideDiagnostics.filter((d) => d.bodyWords > 34);
  if (denseSlides.length > 0) {
    deckAlerts.push(
      `${denseSlides.length} slide(s) acima do teto ideal de leitura rápida (slides ${denseSlides
        .map((d) => d.slideNumber)
        .join(', ')}).`
    );
  }

  if (wcagContrastRatio < 4.5) {
    deckAlerts.push(
      `Contraste global atual (${wcagContrastRatio.toFixed(1)}:1) abaixo do recomendado WCAG AA (4.5:1).`
    );
  }

  const avgSlideScore =
    slideDiagnostics.reduce((acc, d) => acc + d.score, 0) / slideDiagnostics.length;
  const penalty = Math.min(18, deckAlerts.length * 6);
  const overallScore = Math.max(0, Math.min(100, Math.round(avgSlideScore - penalty)));
  const totalReadingSeconds = slideDiagnostics.reduce((acc, d) => acc + d.readingSeconds, 0);
  const readySlidesCount = slideDiagnostics.filter((d) => d.status === 'otimo').length;

  return {
    overallScore,
    totalReadingSeconds,
    readySlidesCount,
    slideDiagnostics,
    deckAlerts,
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Pure deck-wide Find & Replace across kicker, headline, and body, enforcing Firestore char ceilings.
 */
export function findAndReplaceInSlides(
  slides: SlideItem[],
  findText: string,
  replaceText: string,
  caseSensitive = false
): { slides: SlideItem[]; matchCount: number; affectedSlideNumbers: number[] } {
  const needle = findText.trim();
  if (!needle) {
    return { slides, matchCount: 0, affectedSlideNumbers: [] };
  }

  const regex = new RegExp(escapeRegExp(needle), caseSensitive ? 'g' : 'gi');
  let matchCount = 0;
  const affectedSlideNumbers: number[] = [];

  const nextSlides = slides.map((slide) => {
    let slideMatched = false;

    const replaceField = (val: string, maxLen: number): string => {
      const matches = val.match(regex);
      if (!matches || matches.length === 0) return val;
      matchCount += matches.length;
      slideMatched = true;
      return val.replace(regex, replaceText).slice(0, maxLen);
    };

    const nextKicker = replaceField(slide.kicker, 140);
    const nextHeadline = replaceField(slide.headline, 300);
    const nextBody = replaceField(slide.body, 800);

    if (slideMatched) {
      affectedSlideNumbers.push(slide.slideNumber);
      return {
        ...slide,
        kicker: nextKicker,
        headline: nextHeadline,
        body: nextBody,
      };
    }
    return slide;
  });

  return { slides: nextSlides, matchCount, affectedSlideNumbers };
}

/**
 * Counts occurrences of findText across all slides without mutating anything.
 */
export function countMatchesInSlides(
  slides: SlideItem[],
  findText: string,
  caseSensitive = false
): number {
  const needle = findText.trim();
  if (!needle) return 0;
  const regex = new RegExp(escapeRegExp(needle), caseSensitive ? 'g' : 'gi');
  return slides.reduce((total, slide) => {
    const k = slide.kicker.match(regex)?.length || 0;
    const h = slide.headline.match(regex)?.length || 0;
    const b = slide.body.match(regex)?.length || 0;
    return total + k + h + b;
  }, 0);
}

/**
 * Harmonizes middle slide kickers with clean sequential numbering (e.g. "PASSO 01 · ...")
 * while preserving the editorial cover kicker and closing CTA kicker.
 */
export function standardizeDeckKickers(
  slides: SlideItem[],
  prefix = 'PASSO'
): SlideItem[] {
  const cleanPrefix = (prefix || 'PASSO').trim().toUpperCase().slice(0, 24);
  return slides.map((slide, idx) => {
    if (idx === 0) {
      const existing = slide.kicker.trim();
      return {
        ...slide,
        kicker: (existing || 'CAPA · GUIA EDITORIAL').slice(0, 140),
      };
    }
    if (idx === slides.length - 1 && slides.length >= 2) {
      const existing = slide.kicker.trim();
      return {
        ...slide,
        kicker: (existing || 'PRÓXIMO PASSO · CTA').slice(0, 140),
      };
    }
    const stepNum = String(idx).padStart(2, '0');
    const existingParts = slide.kicker.split(/[·\-|:]/).map((p) => p.trim()).filter(Boolean);
    const suffix = existingParts.length >= 2 ? existingParts[existingParts.length - 1] : '';
    const standardized = suffix ? `${cleanPrefix} ${stepNum} · ${suffix}` : `${cleanPrefix} ${stepNum}`;
    return {
      ...slide,
      kicker: standardized.slice(0, 140),
    };
  });
}

/**
 * Reorders a slide cleanly from fromIndex to toIndex and re-numbers slides 1..N.
 */
export function reorderSlidesByIndex(
  slides: SlideItem[],
  fromIndex: number,
  toIndex: number
): SlideItem[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= slides.length ||
    toIndex >= slides.length ||
    fromIndex === toIndex
  ) {
    return slides;
  }
  const copy = [...slides];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy.map((slide, i) => ({
    ...slide,
    slideNumber: i + 1,
  }));
}

/**
 * Exports a clean, agency-grade Storyboard Markdown document for client approval or team handoff.
 */
export function exportStudioStoryboardMarkdown(
  briefing: CarouselBriefing,
  carouselResult: GeneratedCarouselResult,
  deckHealth?: DeckHealthReport
): string {
  const plat = getPlatformSpec(briefing.platform);
  const fmt = getImageFormatSpec(briefing.imageFormat);
  const health = deckHealth ?? evaluateDeckHealth(carouselResult.slides);

  const lines: string[] = [
    `# Storyboard Editorial — ${carouselResult.title || briefing.theme}`,
    ``,
    `- **Canal & Formato:** ${plat.name} · ${fmt.name} (${fmt.ratioLabel} · ${fmt.width}x${fmt.height}px)`,
    `- **Total de Slides:** ${carouselResult.slides.length} · **Leitura Estimada:** ~${health.totalReadingSeconds}s`,
    `- **Saúde do Estúdio:** ${health.overallScore}/100 (${health.readySlidesCount}/${carouselResult.slides.length} slides no padrão ótimo)`,
    `- **Perfil / Assinatura:** ${briefing.profileHandle || '@maestrosdaia'}`,
    ``,
    `## Sequência de Slides`,
  ];

  for (const slide of carouselResult.slides) {
    lines.push(
      ``,
      `### Slide ${String(slide.slideNumber).padStart(2, '0')} — ${slide.kicker}`,
      `**Título:** ${slide.headline}`,
      `**Apoio:** ${slide.body}`,
      `- *Prompt Visual:* ${slide.visualPrompt}`,
      `- *Direção de Design:* ${slide.designTip}`
    );
  }

  lines.push(
    ``,
    `## Legenda & Hashtags`,
    carouselResult.caption || '(sem legenda)',
    ``,
    carouselResult.hashtags.join(' ')
  );

  return lines.join('\n');
}
