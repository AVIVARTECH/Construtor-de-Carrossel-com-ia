export type TextPlacementZoneId =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type TextBoxWidthPreset = 'auto' | 'compact' | 'balanced' | 'full';
export type TextBackdropMode = 'auto' | 'glass' | 'none';
export type PlacementAlignOverride = 'auto' | 'left' | 'center' | 'right';

export interface SlideTextPlacement {
  zone: TextPlacementZoneId;
  textAlign?: PlacementAlignOverride;
  boxWidth?: TextBoxWidthPreset;
  backdropMode?: TextBackdropMode;
  /** Fine horizontal shift in percent of safe area (-15 to +15) */
  offsetXPercent?: number;
  /** Fine vertical shift in percent of safe area (-15 to +15) */
  offsetYPercent?: number;
}

export interface TextPlacementZoneSpec {
  id: TextPlacementZoneId;
  label: string;
  shortLabel: string;
  row: 'top' | 'middle' | 'bottom';
  col: 'left' | 'center' | 'right';
  defaultAlign: 'left' | 'center' | 'right';
  photoTip: string;
}

export const TEXT_PLACEMENT_ZONES: TextPlacementZoneSpec[] = [
  {
    id: 'top-left',
    label: 'Canto superior esquerdo',
    shortLabel: 'Sup. Esq.',
    row: 'top',
    col: 'left',
    defaultAlign: 'left',
    photoTip: 'Ideal quando o destaque da foto está embaixo ou à direita.',
  },
  {
    id: 'top-center',
    label: 'Centralizado em cima',
    shortLabel: 'Topo Centro',
    row: 'top',
    col: 'center',
    defaultAlign: 'center',
    photoTip: 'Ideal para retratos ou produtos posicionados na metade inferior.',
  },
  {
    id: 'top-right',
    label: 'Canto superior direito',
    shortLabel: 'Sup. Dir.',
    row: 'top',
    col: 'right',
    defaultAlign: 'right',
    photoTip: 'Ideal quando o rosto ou objeto principal está à esquerda ou embaixo.',
  },
  {
    id: 'middle-left',
    label: 'Esquerda centralizada',
    shortLabel: 'Esq. Centro',
    row: 'middle',
    col: 'left',
    defaultAlign: 'left',
    photoTip: 'Regra dos terços: deixa toda a lateral direita livre para a imagem.',
  },
  {
    id: 'middle-center',
    label: 'Centralizado',
    shortLabel: 'Centralizado',
    row: 'middle',
    col: 'center',
    defaultAlign: 'center',
    photoTip: 'Equilíbrio total no centro para fundos limpos, texturas e papiros.',
  },
  {
    id: 'middle-right',
    label: 'Direita centralizada',
    shortLabel: 'Dir. Centro',
    row: 'middle',
    col: 'right',
    defaultAlign: 'right',
    photoTip: 'Regra dos terços: libera a lateral esquerda para o sujeito da foto.',
  },
  {
    id: 'bottom-left',
    label: 'Canto inferior esquerdo',
    shortLabel: 'Inf. Esq.',
    row: 'bottom',
    col: 'left',
    defaultAlign: 'left',
    photoTip: 'Clássico editorial: mantém o topo e a direita da foto totalmente livres.',
  },
  {
    id: 'bottom-center',
    label: 'Embaixo centralizado',
    shortLabel: 'Embaixo',
    row: 'bottom',
    col: 'center',
    defaultAlign: 'center',
    photoTip: 'Perfeito para cenas cinematográficas com foco visual na parte superior.',
  },
  {
    id: 'bottom-right',
    label: 'Canto inferior direito',
    shortLabel: 'Inf. Dir.',
    row: 'bottom',
    col: 'right',
    defaultAlign: 'right',
    photoTip: 'Destaca o texto no canto inferior direito liberando topo e esquerda.',
  },
];

export const TEXT_BOX_WIDTH_PRESETS: Array<{
  id: TextBoxWidthPreset;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'auto',
    label: 'Automática',
    shortLabel: 'Auto',
    description: 'Ajusta a largura para liberar a imagem nos cantos e preencher no centro.',
  },
  {
    id: 'compact',
    label: 'Compacta (62%)',
    shortLabel: '62%',
    description: 'Coluna enxuta que preserva a maior parte da foto visível.',
  },
  {
    id: 'balanced',
    label: 'Equilibrada (78%)',
    shortLabel: '78%',
    description: 'Equilíbrio editorial entre legibilidade e respiro fotográfico.',
  },
  {
    id: 'full',
    label: 'Largura Total (100%)',
    shortLabel: '100%',
    description: 'Ocupa toda a largura útil do slide.',
  },
];

export const TEXT_BACKDROP_MODES: Array<{
  id: TextBackdropMode;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'auto',
    label: 'Automático',
    shortLabel: 'Auto',
    description: 'Usa o contraste padrão e sombreamento direcional da imagem.',
  },
  {
    id: 'glass',
    label: 'Caixa de Leitura',
    shortLabel: 'Caixa',
    description: 'Adiciona um painel translúcido atrás do bloco de texto para leitura AAA sobre qualquer foto.',
  },
  {
    id: 'none',
    label: 'Sem Caixa',
    shortLabel: 'Direto',
    description: 'Texto puro diretamente posicionado sobre a composição.',
  },
];

export function getTextPlacementZoneSpec(zone: TextPlacementZoneId): TextPlacementZoneSpec {
  return (
    TEXT_PLACEMENT_ZONES.find((item) => item.id === zone) ||
    TEXT_PLACEMENT_ZONES[4] // middle-center
  );
}

export const QUICK_TEXT_PLACEMENT_CYCLE: TextPlacementZoneId[] = [
  'top-center',
  'middle-center',
  'bottom-center',
  'bottom-left',
  'top-left',
];

/**
 * Cycles through the most practical editorial text positions with a single click,
 * preserving boxWidth/backdropMode while resetting manual offsets and returning
 * to default studio layout (`undefined`) at the end of the cycle.
 */
export function getNextQuickTextPlacement(
  current?: SlideTextPlacement
): SlideTextPlacement | undefined {
  if (!current) {
    return {
      zone: QUICK_TEXT_PLACEMENT_CYCLE[0],
      textAlign: 'auto',
      boxWidth: 'auto',
      backdropMode: 'auto',
      offsetXPercent: 0,
      offsetYPercent: 0,
    };
  }

  const currentIdx = QUICK_TEXT_PLACEMENT_CYCLE.indexOf(current.zone);
  if (currentIdx === -1) {
    return {
      ...current,
      zone: QUICK_TEXT_PLACEMENT_CYCLE[0],
      textAlign: 'auto',
      offsetXPercent: 0,
      offsetYPercent: 0,
    };
  }

  if (currentIdx >= QUICK_TEXT_PLACEMENT_CYCLE.length - 1) {
    return undefined;
  }

  return {
    ...current,
    zone: QUICK_TEXT_PLACEMENT_CYCLE[currentIdx + 1],
    textAlign: 'auto',
    offsetXPercent: 0,
    offsetYPercent: 0,
  };
}

export function clampOffsetPercent(value: number | undefined): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(-15, Math.min(15, Math.round(value)));
}

export function resolveBoxWidthRatio(
  zoneSpec: TextPlacementZoneSpec,
  preset: TextBoxWidthPreset = 'auto',
  isLandscape: boolean = false
): number {
  if (preset === 'compact') return isLandscape ? 0.56 : 0.62;
  if (preset === 'balanced') return 0.78;
  if (preset === 'full') return 1.0;

  // 'auto' intelligent editorial width:
  // Corner / side zones leave breathing room on the opposite side of the photo!
  if (zoneSpec.col === 'center') {
    return isLandscape ? 0.86 : 0.94;
  }
  return isLandscape ? 0.62 : 0.74;
}

export interface ComputedTextPlacementGeometry {
  zoneSpec: TextPlacementZoneSpec;
  boxLeft: number;
  boxWidth: number;
  textAlign: 'left' | 'center' | 'right';
  anchorX: number;
  verticalAnchor: 'top' | 'center' | 'bottom';
  scrimFocalXRatio: number;
  scrimFocalYRatio: number;
  offsetXPx: number;
  offsetYPx: number;
}

/**
 * Computes exact horizontal box bounds, text anchor, and directional scrim focal point
 * for a custom SlideTextPlacement, guaranteed to stay inside safe area margins.
 */
export function computeTextPlacementHorizontalGeometry(params: {
  placement: SlideTextPlacement;
  safeLeft: number;
  safeWidth: number;
  isLandscape: boolean;
}): ComputedTextPlacementGeometry {
  const { placement, safeLeft, safeWidth, isLandscape } = params;
  const zoneSpec = getTextPlacementZoneSpec(placement.zone);

  const widthRatio = resolveBoxWidthRatio(zoneSpec, placement.boxWidth || 'auto', isLandscape);
  const boxWidth = Math.max(180, Math.round(safeWidth * widthRatio));

  let baseLeft: number;
  if (zoneSpec.col === 'left') {
    baseLeft = safeLeft;
  } else if (zoneSpec.col === 'right') {
    baseLeft = safeLeft + safeWidth - boxWidth;
  } else {
    baseLeft = safeLeft + Math.round((safeWidth - boxWidth) / 2);
  }

  const offsetXPercent = clampOffsetPercent(placement.offsetXPercent);
  const offsetYPercent = clampOffsetPercent(placement.offsetYPercent);
  const offsetXPx = Math.round((safeWidth * offsetXPercent) / 100);
  const minLeft = safeLeft;
  const maxLeft = safeLeft + safeWidth - boxWidth;
  const boxLeft = Math.max(minLeft, Math.min(maxLeft, baseLeft + offsetXPx));

  const textAlign: 'left' | 'center' | 'right' =
    placement.textAlign && placement.textAlign !== 'auto'
      ? placement.textAlign
      : zoneSpec.defaultAlign;

  const anchorX =
    textAlign === 'center'
      ? Math.round(boxLeft + boxWidth / 2)
      : textAlign === 'right'
      ? boxLeft + boxWidth
      : boxLeft;

  const verticalAnchor: 'top' | 'center' | 'bottom' =
    zoneSpec.row === 'top' ? 'top' : zoneSpec.row === 'bottom' ? 'bottom' : 'center';

  const scrimFocalXRatio =
    zoneSpec.col === 'left' ? 0.24 : zoneSpec.col === 'right' ? 0.76 : 0.5;
  const scrimFocalYRatio =
    zoneSpec.row === 'top' ? 0.26 : zoneSpec.row === 'bottom' ? 0.74 : 0.5;

  return {
    zoneSpec,
    boxLeft,
    boxWidth,
    textAlign,
    anchorX,
    verticalAnchor,
    scrimFocalXRatio,
    scrimFocalYRatio,
    offsetXPx,
    offsetYPx: offsetYPercent, // scaled to safeHeight once totalBlockHeight is known
  };
}

/**
 * Computes safe clamped cursorY for a custom vertical zone + optional fine vertical offset,
 * ensuring the block NEVER collides with top header or bottom footer bars.
 */
export function computeClampedPlacementY(params: {
  verticalAnchor: 'top' | 'center' | 'bottom';
  availableTop: number;
  availableBottom: number;
  totalBlockHeight: number;
  offsetYPercent?: number;
  scale: number;
}): number {
  const {
    verticalAnchor,
    availableTop,
    availableBottom,
    totalBlockHeight,
    offsetYPercent = 0,
    scale,
  } = params;

  const safeHeight = Math.max(60, availableBottom - availableTop);
  const edgePad = Math.round(12 * scale);

  let baseY: number;
  if (verticalAnchor === 'top') {
    baseY = availableTop + edgePad;
  } else if (verticalAnchor === 'bottom') {
    baseY = availableBottom - totalBlockHeight - edgePad;
  } else {
    baseY = Math.round((availableTop + availableBottom - totalBlockHeight) / 2);
  }

  const shiftPx = Math.round((safeHeight * clampOffsetPercent(offsetYPercent)) / 100);
  const minY = availableTop;
  const maxY = Math.max(availableTop, availableBottom - totalBlockHeight);

  return Math.max(minY, Math.min(maxY, baseY + shiftPx));
}
