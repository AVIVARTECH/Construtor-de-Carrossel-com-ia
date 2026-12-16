import { getActiveColors, type CarouselBriefing, type SlideItem } from './carouselLogic.ts';
import { getContrastRatio, type TypographySettings } from './typographyLogic.ts';

export type UserExperienceMode = 'iniciante' | 'avancado';

export const EXPERIENCE_MODE_STORAGE_KEY = 'carrossel-ia-experience-mode-v1';

export interface ContextualHelpEntry {
  stepId: 'briefing' | 'copy' | 'design' | 'studio' | 'audit' | 'publish';
  beginnerHint: string;
  advancedShortcut: string;
  keyboardTip: string;
}

export const CONTEXTUAL_HELP_BY_STEP: Record<ContextualHelpEntry['stepId'], ContextualHelpEntry> = {
  briefing: {
    stepId: 'briefing',
    beginnerHint: 'Comece pelo tema central e público; o sistema sugere um arco adaptado ao gênero da sua pauta.',
    advancedShortcut: 'Abra "Sistema Editorial Adaptativo" para ajustar sensibilidade, memória de marca e pautas.',
    keyboardTip: 'Use Tab/Shift+Tab entre campos e Enter nos botões de sugestão.',
  },
  copy: {
    stepId: 'copy',
    beginnerHint: 'Revise 1 ideia por slide e confira se promessas numéricas batem com os slides intermediários.',
    advancedShortcut: 'Edite headlines inline preservando fatos e fontes para evitar retrabalho na auditoria.',
    keyboardTip: 'Ctrl+Z / Ctrl+Y desfazem e refazem edições com snapshot seguro.',
  },
  design: {
    stepId: 'design',
    beginnerHint: 'Escolha uma paleta com contraste mínimo de 4.5:1 para garantir leitura confortável no celular.',
    advancedShortcut: 'Combine Brand DNA + escala de texto de apoio sem sobrescrever fotos locais.',
    keyboardTip: 'Foco visível em controles de paleta e tipografia com anel âmbar de alto contraste.',
  },
  studio: {
    stepId: 'studio',
    beginnerHint: 'Clique no botão Editar de qualquer slide para ajustar texto, posição em 9 zonas ou foto local.',
    advancedShortcut: 'Ative a guia de Zona Segura para checar margens de Stories 9:16 e Feed 4:5.',
    keyboardTip: 'Setas navegam entre slides na apresentação em tela cheia.',
  },
  audit: {
    stepId: 'audit',
    beginnerHint: 'Corrija primeiro bloqueadores (contradições e dados sem fonte) antes de polir estilo.',
    advancedShortcut: 'Expanda o Registro de Afirmações para anotar fonte/data ou reclassificar opinião/hipótese.',
    keyboardTip: 'Botões de expansão possuem aria-expanded e foco por teclado.',
  },
  publish: {
    stepId: 'publish',
    beginnerHint: 'Confira o QA Visual e escolha PNG HD para nitidez de texto ou PDF para carrossel no LinkedIn.',
    advancedShortcut: 'Registre métricas manuais pós-publicação com período para gerar hipóteses revisáveis.',
    keyboardTip: 'Confirmação explícita protege contra disparos acidentais.',
  },
};

export interface ActionableErrorFeedback {
  title: string;
  explanation: string;
  nextStep: string;
  retryable: boolean;
}

/**
 * Wave 9 — Converts raw technical/network/HTTP failures into plain, actionable guidance
 * without exposing stack traces or internal server details.
 */
export function formatActionableErrorMessage(rawError: unknown, statusCode?: number): ActionableErrorFeedback {
  const msg = rawError instanceof Error ? rawError.message : String(rawError || '');
  if (statusCode === 429 || /RATE_LIMIT|CONCURRENCY_LIMIT|DAILY_LIMIT|429/i.test(msg)) {
    return {
      title: 'Limite temporário de uso atingido',
      explanation: 'Muitas solicitações simultâneas ou cota diária atingida para proteger a estabilidade do serviço.',
      nextStep: 'Aguarde alguns segundos e tente novamente. Seu rascunho local continua salvo.',
      retryable: true,
    };
  }
  if (statusCode === 401 || statusCode === 403 || /AUTH|UNAUTHORIZED|FORBIDDEN/i.test(msg)) {
    return {
      title: 'Sessão expirada ou permissão necessária',
      explanation: 'Não foi possível confirmar sua identidade para esta ação protegida.',
      nextStep: 'Abra "Entrar / Conta" para renovar sua sessão sem perder o trabalho local.',
      retryable: true,
    };
  }
  if (/Failed to fetch|NetworkError|offline|ECONNREFUSED|timeout/i.test(msg)) {
    return {
      title: 'Sem conexão com o servidor',
      explanation: 'A requisição não pôde ser concluída por instabilidade de rede.',
      nextStep: 'Você pode continuar editando offline; tente sincronizar novamente quando a conexão voltar.',
      retryable: true,
    };
  }
  return {
    title: 'Não foi possível concluir esta ação',
    explanation: 'Ocorreu uma falha inesperada durante o processamento, mas seu conteúdo local foi preservado.',
    nextStep: 'Tente novamente em instantes ou exporte um backup local (.JSON) por segurança.',
    retryable: true,
  };
}

export interface AccessibilityReferenceItem {
  id: string;
  wcagCriterion: string;
  status: 'ok' | 'atencao' | 'revisao_manual';
  detail: string;
}

export interface ExportAccessibilityReferenceReport {
  referenceStandard: 'WCAG 2.1 AA (referência parcial — não constitui certificação automática)';
  passedAutomatedChecks: number;
  totalAutomatedChecks: number;
  items: AccessibilityReferenceItem[];
  manualAuditRequired: string[];
}

/**
 * Wave 9 — Evaluates programmatic accessibility reference criteria on the carousel & exports
 * (contrast, readable body scale, alt-text/visual descriptions for screen readers, heading presence)
 * while honestly stating that manual keyboard/screen-reader/zoom verification is still required.
 */
export function evaluateCarouselAccessibilityReference(params: {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  typography: TypographySettings;
}): ExportAccessibilityReferenceReport {
  const colors = getActiveColors(params.briefing);
  const contrast = getContrastRatio(colors.text, colors.bg);
  const bodyScale = params.typography.bodySizeScale ?? 1;
  const missingHeadlines = params.slides.filter((s) => !s.headline?.trim()).map((s) => s.slideNumber);
  const missingAltText = params.slides
    .filter((s) => !s.visualPrompt?.trim() && !s.body?.trim())
    .map((s) => s.slideNumber);

  const items: AccessibilityReferenceItem[] = [
    {
      id: 'wcag-1-4-3-contrast',
      wcagCriterion: '1.4.3 Contraste Mínimo (≥ 4.5:1)',
      status: contrast >= 4.5 ? 'ok' : 'atencao',
      detail: `Contraste calculado de ${contrast.toFixed(2)}:1 entre texto (${colors.text}) e fundo (${colors.bg}).`,
    },
    {
      id: 'wcag-1-4-4-text-scale',
      wcagCriterion: '1.4.4 Redimensionamento / Legibilidade Base',
      status: bodyScale >= 0.9 ? 'ok' : 'atencao',
      detail: `Escala de texto de apoio em ${Math.round(bodyScale * 100)}% (recomendado ≥ 90% para leitura confortável).`,
    },
    {
      id: 'wcag-1-1-1-alt-text',
      wcagCriterion: '1.1.1 Texto Alternativo para Exportações',
      status: missingAltText.length === 0 ? 'ok' : 'atencao',
      detail:
        missingAltText.length === 0
          ? 'Todos os slides possuem descrição textual/visual aproveitável como texto alternativo.'
          : `Slides sem descrição alternativa suficiente: ${missingAltText.join(', ')}.`,
    },
    {
      id: 'wcag-2-4-6-headings',
      wcagCriterion: '2.4.6 Títulos Claros por Slide',
      status: missingHeadlines.length === 0 ? 'ok' : 'atencao',
      detail:
        missingHeadlines.length === 0
          ? 'Todos os slides possuem título explícito estruturado.'
          : `Slides sem título definido: ${missingHeadlines.join(', ')}.`,
    },
    {
      id: 'wcag-manual-assistive',
      wcagCriterion: '2.1.1 Teclado, 1.4.10 Reflow/Zoom 200% e Leitores de Tela',
      status: 'revisao_manual',
      detail:
        'Controles usam semântica ARIA, foco visível e suporte a prefers-reduced-motion; porém conformidade completa exige teste manual com leitor de tela (NVDA/VoiceOver) e zoom 200%.',
    },
  ];

  const automated = items.filter((i) => i.status !== 'revisao_manual');
  return {
    referenceStandard: 'WCAG 2.1 AA (referência parcial — não constitui certificação automática)',
    passedAutomatedChecks: automated.filter((i) => i.status === 'ok').length,
    totalAutomatedChecks: automated.length,
    items,
    manualAuditRequired: [
      'Navegar os fluxos principais apenas por teclado (Tab, Shift+Tab, Enter, Esc).',
      'Testar ampliação de 200% no navegador e preferência de movimento reduzido do sistema.',
      'Validar leitura dos slides exportados (HTML/PDF/alt-text) em NVDA ou VoiceOver.',
    ],
  };
}

export function loadExperienceMode(): UserExperienceMode {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'iniciante';
    const raw = window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY);
    return raw === 'avancado' ? 'avancado' : 'iniciante';
  } catch {
    return 'iniciante';
  }
}

export function saveExperienceMode(mode: UserExperienceMode): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(EXPERIENCE_MODE_STORAGE_KEY, mode);
  } catch {
    // Non-fatal
  }
}
