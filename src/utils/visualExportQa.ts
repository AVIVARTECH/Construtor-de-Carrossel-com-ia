import {
  getActiveColors,
  getImageFormatSpec,
  type CarouselBriefing,
  type ImageFormatId,
  type PlatformId,
  type SlideItem,
} from './carouselLogic.ts';
import { getSocialSafeZoneGuide } from './editorialWorkflowLogic.ts';
import { getContrastRatio, type TypographySettings } from './typographyLogic.ts';
import { getExportFormatSpec, type ExportFileFormatId, type ExportResolutionScale } from './socialShareLogic.ts';

export type VisualQaVerificationMethod = 'programatico' | 'revisao_manual_recomendada';

export interface VisualQaCheckItem {
  id: string;
  label: string;
  status: 'ok' | 'atencao' | 'bloqueador';
  method: VisualQaVerificationMethod;
  detail: string;
  affectedSlideNumbers: number[];
}

export interface VisualExportQaReport {
  checkedAtIso: string;
  platformId: PlatformId;
  formatId: ImageFormatId;
  exportType: ExportFileFormatId;
  outputWidthPx: number;
  outputHeightPx: number;
  aspectRatioLabel: string;
  estimatedTotalSizeKb: number;
  preservesHighResOriginals: true;
  overallStatus: 'aprovado' | 'atencao' | 'risco_visual';
  checks: VisualQaCheckItem[];
  manualVerificationChecklist: string[];
}

const ACCENT_CORRUPTION_REGEX = /(Ã£|Ã§|Ã©|Ã¡|Ã³|Ãº|Ã­|Ãª|Ã´|ï¿½)/;

/**
 * Phase 6 Visual & Export QA:
 * Programmatically inspects format ratio, safe areas, text clipping/overflow risks,
 * minimum body font size, WCAG contrast, hierarchy repetition, PT-BR accents,
 * and estimated file size — while honestly listing visual checks requiring human/preview inspection.
 */
export function runVisualExportQa(params: {
  briefing: CarouselBriefing;
  slides: SlideItem[];
  typography: TypographySettings;
  platformId?: PlatformId;
  formatId?: ImageFormatId;
  exportType?: ExportFileFormatId;
  resolutionScale?: ExportResolutionScale;
}): VisualExportQaReport {
  const {
    briefing,
    slides,
    typography,
    platformId = briefing.platform,
    formatId = briefing.imageFormat,
    exportType = 'png',
    resolutionScale = 1,
  } = params;

  const formatSpec = getImageFormatSpec(formatId);
  const safeZone = getSocialSafeZoneGuide(platformId, formatId);
  const exportSpec = getExportFormatSpec(exportType);
  const colors = getActiveColors(briefing);

  const outputWidthPx = formatSpec.width * resolutionScale;
  const outputHeightPx = formatSpec.height * resolutionScale;

  // 1. Safe-zone & overflow/clipping risk estimation
  const isCompactHeight = formatSpec.height <= 900 || formatSpec.ratioLabel.startsWith('16:9');
  const maxHeadlineChars = isCompactHeight ? 72 : 105;
  const maxBodyChars = isCompactHeight ? 150 : 210;
  const overflowSlides = slides
    .filter(
      (s) =>
        (s.headline?.trim().length || 0) > maxHeadlineChars ||
        (s.body?.trim().length || 0) > maxBodyChars
    )
    .map((s) => s.slideNumber);

  // 2. Minimum readable text size
  const bodySizeScale = typography.bodySizeScale ?? 1;
  const smallTextRisk = bodySizeScale < 0.85;

  // 3. WCAG contrast ratio between active text color and active background color
  const contrastRatio = getContrastRatio(colors.text, colors.bg);
  const contrastStatus: VisualQaCheckItem['status'] =
    contrastRatio >= 4.5 ? 'ok' : contrastRatio >= 3.0 ? 'atencao' : 'bloqueador';

  // 4. Repetition / duplicate headlines across slides
  const normalizedHeadlines = new Map<string, number[]>();
  for (const slide of slides) {
    const key = (slide.headline || '').trim().toLowerCase();
    if (!key) continue;
    const list = normalizedHeadlines.get(key) || [];
    list.push(slide.slideNumber);
    normalizedHeadlines.set(key, list);
  }
  const repeatedSlides = Array.from(normalizedHeadlines.values())
    .filter((nums) => nums.length > 1)
    .flat();

  // 5. PT-BR accent / mojibake encoding integrity
  const corruptedSlides = slides
    .filter((s) => ACCENT_CORRUPTION_REGEX.test(`${s.kicker} ${s.headline} ${s.body}`))
    .map((s) => s.slideNumber);

  // 6. Font families configured (non-empty)
  const fontsConfigured = Boolean(typography.headingFont?.trim() && typography.bodyFont?.trim());

  // 7. Estimated export file size (approximate KB per rendered slide)
  const pixelsPerSlide = outputWidthPx * outputHeightPx;
  const bytesPerPixel =
    exportType === 'png' ? 0.32 : exportType === 'pdf' ? 0.22 : exportType === 'jpeg' ? 0.14 : 0.1;
  const estimatedTotalSizeKb = Math.max(
    12,
    Math.round((pixelsPerSlide * bytesPerPixel * Math.max(1, slides.length)) / 1024)
  );
  const heavyExportWarning = estimatedTotalSizeKb > 18_000;

  const checks: VisualQaCheckItem[] = [
    {
      id: 'qa-ratio-safe-zone',
      label: 'Proporção e Área Segura do Canal',
      status: overflowSlides.length > 0 ? 'atencao' : 'ok',
      method: 'programatico',
      detail:
        overflowSlides.length === 0
          ? `${outputWidthPx}×${outputHeightPx}px (${formatSpec.ratioLabel}) com margens seguras (${Math.round(safeZone.topPercent)}% topo / ${Math.round(safeZone.bottomPercent)}% base) sem risco de corte textual.`
          : `${overflowSlides.length} slide(s) com texto extenso para ${formatSpec.ratioLabel}; revise a prévia para confirmar que não há corte na área segura.`,
      affectedSlideNumbers: overflowSlides,
    },
    {
      id: 'qa-contrast',
      label: 'Contraste de Leitura (WCAG)',
      status: contrastStatus,
      method: 'programatico',
      detail: `Contraste calculado ${contrastRatio.toFixed(2)}:1 entre texto (${colors.text}) e fundo (${colors.bg}).`,
      affectedSlideNumbers: contrastStatus === 'ok' ? [] : slides.map((s) => s.slideNumber),
    },
    {
      id: 'qa-font-size-hierarchy',
      label: 'Tamanho de Texto e Hierarquia',
      status: smallTextRisk || !fontsConfigured ? 'atencao' : 'ok',
      method: 'programatico',
      detail: smallTextRisk
        ? `Escala do texto de apoio está reduzida (${Math.round(bodySizeScale * 100)}%); pode ficar pequena em telas mobile.`
        : `Fontes configuradas (${typography.headingFont} / ${typography.bodyFont}) em escala legível (${Math.round(bodySizeScale * 100)}%).`,
      affectedSlideNumbers: smallTextRisk ? slides.map((s) => s.slideNumber) : [],
    },
    {
      id: 'qa-repetition',
      label: 'Repetição entre Slides',
      status: repeatedSlides.length > 0 ? 'atencao' : 'ok',
      method: 'programatico',
      detail:
        repeatedSlides.length === 0
          ? 'Nenhum título duplicado entre slides.'
          : `Títulos repetidos detectados nos slides ${repeatedSlides.join(', ')}.`,
      affectedSlideNumbers: repeatedSlides,
    },
    {
      id: 'qa-accents',
      label: 'Integridade de Acentos (pt-BR)',
      status: corruptedSlides.length > 0 ? 'bloqueador' : 'ok',
      method: 'programatico',
      detail:
        corruptedSlides.length === 0
          ? 'Acentuação e codificação UTF-8 íntegras em todos os slides.'
          : 'Possível erro de codificação de acentos detectado; revise o texto antes de exportar.',
      affectedSlideNumbers: corruptedSlides,
    },
    {
      id: 'qa-export-weight',
      label: `Peso Estimado (${exportSpec.shortLabel})`,
      status: heavyExportWarning ? 'atencao' : 'ok',
      method: 'programatico',
      detail: heavyExportWarning
        ? `Estimativa ~${(estimatedTotalSizeKb / 1024).toFixed(1)} MB para ${slides.length} slide(s). Considere WebP HD ou JPEG 95% como alternativa mantendo o original intacto.`
        : `Estimativa ~${estimatedTotalSizeKb >= 1024 ? `${(estimatedTotalSizeKb / 1024).toFixed(1)} MB` : `${estimatedTotalSizeKb} KB`} preservando os originais locais em alta qualidade.`,
      affectedSlideNumbers: [],
    },
    {
      id: 'qa-small-screen-readability',
      label: 'Leitura em Tela Pequena (Mobile ≤ 375px)',
      status: slides.some((s) => (s.headline?.trim().split(/\s+/).length || 0) > 16 || (s.body?.trim().length || 0) > 220)
        ? 'atencao'
        : 'ok',
      method: 'programatico',
      detail: slides.some((s) => (s.headline?.trim().split(/\s+/).length || 0) > 16 || (s.body?.trim().length || 0) > 220)
        ? 'Há slides com blocos densos que podem exigir leitura apertada em telas pequenas (≤ 375px).'
        : 'Densidade textual compatível com escaneabilidade rápida em telas móveis pequenas.',
      affectedSlideNumbers: slides
        .filter((s) => (s.headline?.trim().split(/\s+/).length || 0) > 16 || (s.body?.trim().length || 0) > 220)
        .map((s) => s.slideNumber),
    },
    {
      id: 'qa-visual-render-manual',
      label: 'Inspeção Visual de Renderização e Fontes no Navegador',
      status: 'ok',
      method: 'revisao_manual_recomendada',
      detail:
        'Sem OCR/visão automática ativa nesta sessão: confirme visualmente na prévia se a fonte web carregou e se o recorte sobre fotos locais está limpo.',
      affectedSlideNumbers: [],
    },
  ];

  const hasBlocker = checks.some((c) => c.status === 'bloqueador');
  const hasAttention = checks.some((c) => c.status === 'atencao');

  return {
    checkedAtIso: new Date().toISOString(),
    platformId,
    formatId,
    exportType,
    outputWidthPx,
    outputHeightPx,
    aspectRatioLabel: formatSpec.ratioLabel,
    estimatedTotalSizeKb,
    preservesHighResOriginals: true,
    overallStatus: hasBlocker ? 'risco_visual' : hasAttention ? 'atencao' : 'aprovado',
    checks,
    manualVerificationChecklist: [
      'Confirmar carregamento visual das fontes Google no slide renderizado.',
      'Conferir enquadramento de fotos locais (rosto/objeto principal) na área segura.',
      'Validar o arquivo exportado no dispositivo alvo antes de publicar.',
    ],
  };
}

export interface ChannelAdaptationFidelityResult {
  preservesFacts: boolean;
  missingNumbers: string[];
  droppedSources: string[];
  warnings: string[];
}

/**
 * Wave 5 cross-channel fidelity guard: verifies that adapting a piece to another channel
 * or format did not silently drop numeric facts or declared sources.
 */
export function verifyChannelAdaptationPreservesMeaning(params: {
  originalSlides: SlideItem[];
  adaptedSlides: SlideItem[];
  originalSources?: string[];
  adaptedSources?: string[];
}): ChannelAdaptationFidelityResult {
  const numRegex = /\b\d+(?:[.,]\d+)?%?(?:\s*(?:min|minutos|horas|dias|passos|anos|x))?\b/gi;
  const origText = params.originalSlides.map((s) => `${s.headline} ${s.body}`).join(' ');
  const adaptText = params.adaptedSlides.map((s) => `${s.headline} ${s.body}`).join(' ');

  const origNums = Array.from(new Set((origText.match(numRegex) || []).map((n) => n.trim().toLowerCase())));
  const adaptNorm = adaptText.toLowerCase();
  const missingNumbers = origNums.filter((n) => !adaptNorm.includes(n));

  const adaptedSet = new Set((params.adaptedSources || []).map((s) => s.trim().toLowerCase()));
  const droppedSources = (params.originalSources || []).filter(
    (s) => s.trim() && !adaptedSet.has(s.trim().toLowerCase())
  );

  const warnings: string[] = [];
  if (missingNumbers.length > 0) {
    warnings.push(`Números presentes no original ausentes ou alterados na adaptação: ${missingNumbers.join(', ')}.`);
  }
  if (droppedSources.length > 0) {
    warnings.push(`Fontes declaradas removidas na adaptação: ${droppedSources.join(', ')}.`);
  }

  return {
    preservesFacts: missingNumbers.length === 0 && droppedSources.length === 0,
    missingNumbers,
    droppedSources,
    warnings,
  };
}
