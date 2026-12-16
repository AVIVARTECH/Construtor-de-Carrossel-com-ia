import {
  getImageFormatSpec,
  getVisualStyleSpec,
  getActiveColors,
  type CarouselBriefing,
  type ImageFormatId,
  type SlideItem,
} from './carouselLogic';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  adjustColorTonality,
  getContrastRatio,
  hexToRgb,
  tokenizeBodyWithEmphasis,
  type BodyEmphasisStyle,
  type BodyWordToken,
  type TypographySettings,
} from './typographyLogic';
import {
  getDesignBackdropSpec,
  tokenizeHeadlineWithHighlight,
  type DesignBackdropId,
  type DesignCopilotPlan,
  type DesignLayoutArchetype,
  type DesignShapeMotif,
  type PremiumTextureFinishId,
  type SlideDesignOverride,
  type HeadlineWordToken,
} from './designCopilotLogic';
import { getDesignBackdropImageUrl } from './designBackdropAssets';
import {
  computeClampedPlacementY,
  computeTextPlacementHorizontalGeometry,
} from './textPlacementLogic';
import { buildQrMatrix, type SlideQrCodeConfig } from './qrCodeLogic';

function drawCtaQrCodeBadge(params: {
  ctx: CanvasRenderingContext2D;
  config: SlideQrCodeConfig;
  W: number;
  H: number;
  padX: number;
  padY: number;
  scale: number;
  accentHex: string;
  fontFamily: string;
}) {
  const { ctx, config, W, H, padX, padY, scale, accentHex, fontFamily } = params;
  if (!config.enabled) return;
  const matrix = buildQrMatrix(config.url);
  if (!matrix) return;

  const sizeScale = Math.max(0.75, Math.min(1.4, config.sizeScale || 1.0));
  const fgColor = config.fgColor || '#0F172A';
  const bgColor = config.bgColor || '#FFFFFF';
  const label = (config.label || '').trim().slice(0, 26);

  const minDim = Math.min(W, H);
  const qrInnerSize = Math.max(88, Math.round(minDim * 0.185 * sizeScale));
  const quietPad = Math.max(8, Math.round(qrInnerSize * 0.09));
  const labelFontSize = Math.max(11, Math.round(14 * scale * Math.min(1.15, sizeScale)));
  const labelHeight = label ? Math.round(labelFontSize * 1.65) : 0;

  const cardW = qrInnerSize + quietPad * 2;
  const cardH = qrInnerSize + quietPad * 2 + labelHeight;
  const cornerRadius = Math.max(10, Math.round(16 * scale));

  const position = config.position || 'bottom-right';
  const footerClearance = Math.round(padY + 68 * scale);
  const headerClearance = Math.round(padY + 64 * scale);

  let cardX = W - padX - cardW;
  let cardY = H - footerClearance - cardH;

  if (position === 'bottom-left') {
    cardX = padX;
    cardY = H - footerClearance - cardH;
  } else if (position === 'top-right') {
    cardX = W - padX - cardW;
    cardY = headerClearance;
  }

  // Clamp within canvas bounds
  cardX = Math.max(Math.round(padX * 0.5), Math.min(W - cardW - Math.round(padX * 0.5), cardX));
  cardY = Math.max(Math.round(padY * 0.5), Math.min(H - cardH - Math.round(padY * 0.5), cardY));

  ctx.save();
  // Soft elevation shadow so QR badge reads crisply on any photo or textured background
  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowBlur = Math.round(18 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(6 * scale);

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cornerRadius);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.strokeStyle = hexToRgba(accentHex, 0.55);
  ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
  ctx.stroke();

  // Draw crisp pixel-aligned QR modules
  const moduleCount = matrix.size;
  const cellSize = qrInnerSize / moduleCount;
  const startX = cardX + quietPad;
  const startY = cardY + quietPad;

  ctx.fillStyle = fgColor;
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (matrix.data[row * moduleCount + col]) {
        const x = Math.floor(startX + col * cellSize);
        const y = Math.floor(startY + row * cellSize);
        const nextX = Math.floor(startX + (col + 1) * cellSize);
        const nextY = Math.floor(startY + (row + 1) * cellSize);
        ctx.fillRect(x, y, Math.max(1, nextX - x), Math.max(1, nextY - y));
      }
    }
  }

  // Optional caption under QR code
  if (label) {
    ctx.font = `700 ${labelFontSize}px "${fontFamily}", sans-serif`;
    ctx.fillStyle = fgColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      label.toUpperCase(),
      cardX + cardW / 2,
      cardY + quietPad + qrInnerSize + labelHeight * 0.58,
      cardW - quietPad * 1.4
    );
  }

  ctx.restore();
}

export interface RenderSlideCanvasOptions {
  slide: SlideItem;
  totalSlides: number;
  briefing: CarouselBriefing;
  typography?: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  /** Optional format override so any slide can be re-rendered natively for any social network without cropping/stretching */
  formatOverride?: ImageFormatId;
  /** 1 = native studio resolution (e.g. 1080x1350), 2 = Ultra HD 2x Retina, 0.35-0.5 = fast filmstrip preview */
  resolutionScale?: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha.toFixed(3)})`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

function wrapTokenizedHeadline(
  ctx: CanvasRenderingContext2D,
  tokens: HeadlineWordToken[],
  maxWidth: number
): HeadlineWordToken[][] {
  const lines: HeadlineWordToken[][] = [];
  let currentLine: HeadlineWordToken[] = [];

  for (const token of tokens) {
    const candidateText = [...currentLine.map((t) => t.word), token.word].join(' ');
    if (ctx.measureText(candidateText).width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [token];
    } else {
      currentLine.push(token);
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines;
}

function drawMultiColorHeadlineLines(
  ctx: CanvasRenderingContext2D,
  lines: HeadlineWordToken[][],
  anchorX: number,
  startY: number,
  lineHeight: number,
  align: 'left' | 'center' | 'right',
  baseColor: string,
  highlightColor: string,
  underlineHighlight: boolean,
  scale: number
): number {
  let cursorY = startY;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';

  for (const lineTokens of lines) {
    const fullText = lineTokens.map((t) => t.word).join(' ');
    const lineWidth = ctx.measureText(fullText).width;
    let x =
      align === 'center'
        ? Math.round(anchorX - lineWidth / 2)
        : align === 'right'
        ? Math.round(anchorX - lineWidth)
        : anchorX;

    const spaceWidth = ctx.measureText(' ').width;

    for (let i = 0; i < lineTokens.length; i++) {
      const token = lineTokens[i];
      const wordWidth = ctx.measureText(token.word).width;
      ctx.fillStyle = token.highlighted ? highlightColor : baseColor;
      ctx.fillText(token.word, x, cursorY);

      if (token.highlighted && underlineHighlight) {
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.fillStyle = hexToRgba(highlightColor, 0.35);
        const underH = Math.max(3, Math.round(6 * scale));
        ctx.fillRect(x, cursorY + Math.round(lineHeight * 0.84), wordWidth, underH);
        ctx.restore();
      }

      x += wordWidth + (i < lineTokens.length - 1 ? spaceWidth : 0);
    }

    cursorY += lineHeight;
  }

  ctx.textAlign = prevAlign;
  return cursorY;
}

function wrapTokenizedBody(
  ctx: CanvasRenderingContext2D,
  tokens: BodyWordToken[],
  maxWidth: number,
  normalFont: string,
  boldFont: string
): BodyWordToken[][] {
  const lines: BodyWordToken[][] = [];
  let currentLine: BodyWordToken[] = [];
  let currentWidth = 0;

  ctx.font = normalFont;
  const spaceWidth = ctx.measureText(' ').width;

  for (const token of tokens) {
    ctx.font = token.emphasized ? boldFont : normalFont;
    const tokenWidth = ctx.measureText(token.word).width;
    const nextWidth = currentLine.length > 0 ? currentWidth + spaceWidth + tokenWidth : tokenWidth;

    if (nextWidth > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [token];
      currentWidth = tokenWidth;
    } else {
      currentLine.push(token);
      currentWidth = nextWidth;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines;
}

function drawDualColorBodyLines(
  ctx: CanvasRenderingContext2D,
  lines: BodyWordToken[][],
  anchorX: number,
  startY: number,
  lineHeight: number,
  align: 'left' | 'center' | 'right',
  baseColor: string,
  emphasisColor: string,
  normalFont: string,
  boldFont: string,
  scale: number
): number {
  let cursorY = startY;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';

  ctx.font = normalFont;
  const spaceWidth = ctx.measureText(' ').width;

  for (const lineTokens of lines) {
    let lineWidth = 0;
    const measured = lineTokens.map((token, idx) => {
      ctx.font = token.emphasized ? boldFont : normalFont;
      const w = ctx.measureText(token.word).width;
      lineWidth += w + (idx < lineTokens.length - 1 ? spaceWidth : 0);
      return { token, w };
    });

    let x =
      align === 'center'
        ? Math.round(anchorX - lineWidth / 2)
        : align === 'right'
        ? Math.round(anchorX - lineWidth)
        : anchorX;

    for (let i = 0; i < measured.length; i++) {
      const { token, w } = measured[i];
      ctx.font = token.emphasized ? boldFont : normalFont;
      ctx.fillStyle = token.emphasized ? emphasisColor : baseColor;
      ctx.fillText(token.word, x, cursorY);

      if (token.emphasized) {
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.fillStyle = hexToRgba(emphasisColor, 0.34);
        const underH = Math.max(2, Math.round(3.5 * scale));
        ctx.fillRect(x, cursorY + Math.round(lineHeight * 0.78), w, underH);
        ctx.restore();
      }

      x += w + (i < measured.length - 1 ? spaceWidth : 0);
    }

    cursorY += lineHeight;
  }

  ctx.textAlign = prevAlign;
  return cursorY;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number
) {
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;
  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawHeight = canvasHeight;
    drawWidth = img.width * (canvasHeight / img.height);
    offsetX = (canvasWidth - drawWidth) / 2;
  } else {
    drawWidth = canvasWidth;
    drawHeight = img.height * (canvasWidth / img.width);
    offsetY = (canvasHeight - drawHeight) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
}

function drawProceduralPapyrusCanvas(
  ctx: CanvasRenderingContext2D,
  backdropId: DesignBackdropId | null,
  W: number,
  H: number,
  scale: number,
  slideNumber: number,
  colors: {
    bg: string;
    surface: string;
    shape: string;
    secondaryShape: string;
    text: string;
  }
) {
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, colors.bg);
  baseGrad.addColorStop(0.5, colors.surface);
  baseGrad.addColorStop(1, colors.bg);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  let seed = (slideNumber * 9301 + 49297) % 233280;
  const nextRand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const stripCountH = 26;
  const stripStepH = H / stripCountH;
  for (let i = 0; i < stripCountH; i++) {
    const y = i * stripStepH;
    const h = stripStepH * (0.68 + nextRand() * 0.42);
    const toneAlpha = 0.03 + nextRand() * 0.045;
    ctx.fillStyle =
      i % 2 === 0 ? hexToRgba(colors.text, toneAlpha) : hexToRgba(colors.shape, toneAlpha * 0.9);
    ctx.fillRect(0, y, W, h);

    ctx.strokeStyle = hexToRgba(colors.text, 0.035 + nextRand() * 0.03);
    ctx.lineWidth = Math.max(1, 1.1 * scale);
    ctx.beginPath();
    ctx.moveTo(0, y + h * 0.5);
    ctx.lineTo(W, y + h * 0.5 + (nextRand() - 0.5) * 6 * scale);
    ctx.stroke();
  }

  const stripCountV = 18;
  const stripStepV = W / stripCountV;
  for (let j = 0; j < stripCountV; j++) {
    const x = j * stripStepV;
    const w = stripStepV * (0.62 + nextRand() * 0.45);
    const toneAlpha = 0.024 + nextRand() * 0.038;
    ctx.fillStyle =
      j % 2 === 0
        ? hexToRgba(colors.secondaryShape, toneAlpha)
        : hexToRgba(colors.text, toneAlpha * 0.85);
    ctx.fillRect(x, 0, w, H);

    ctx.strokeStyle = hexToRgba(colors.shape, 0.035 + nextRand() * 0.025);
    ctx.lineWidth = Math.max(1, 1 * scale);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.45, 0);
    ctx.lineTo(x + w * 0.45 + (nextRand() - 0.5) * 5 * scale, H);
    ctx.stroke();
  }

  const vignette = ctx.createRadialGradient(
    W * 0.5,
    H * 0.5,
    Math.min(W, H) * 0.24,
    W * 0.5,
    H * 0.5,
    Math.max(W, H) * 0.72
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.78, hexToRgba(colors.secondaryShape, 0.14));
  vignette.addColorStop(1, hexToRgba(colors.text, 0.24));
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  if (backdropId === 'papiro_horizontal_executivo') {
    const rodW = Math.round(W * 0.055);
    const leftGrad = ctx.createLinearGradient(0, 0, rodW, 0);
    leftGrad.addColorStop(0, '#1D140E');
    leftGrad.addColorStop(0.55, '#3E2B1E');
    leftGrad.addColorStop(1, '#1A110B');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, rodW, H);

    const rightGrad = ctx.createLinearGradient(W - rodW, 0, W, 0);
    rightGrad.addColorStop(0, '#1A110B');
    rightGrad.addColorStop(0.45, '#3E2B1E');
    rightGrad.addColorStop(1, '#1D140E');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(W - rodW, 0, rodW, H);

    ctx.fillStyle = hexToRgba(colors.shape, 0.85);
    ctx.fillRect(rodW, 0, Math.max(3, Math.round(4 * scale)), H);
    ctx.fillRect(W - rodW - Math.max(3, Math.round(4 * scale)), 0, Math.max(3, Math.round(4 * scale)), H);
  } else if (backdropId === 'papiro_noturno_dourado' || backdropId === 'papiro_executivo_grafite') {
    const outerM = Math.round(Math.min(W, H) * 0.036);
    const innerM = outerM + Math.round(10 * scale);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.65);
    ctx.lineWidth = Math.max(2, Math.round(2.5 * scale));
    ctx.strokeRect(outerM, outerM, W - outerM * 2, H - outerM * 2);

    ctx.strokeStyle = hexToRgba(colors.shape, 0.28);
    ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
    ctx.strokeRect(innerM, innerM, W - innerM * 2, H - innerM * 2);
  } else {
    const margin = Math.round(Math.min(W, H) * 0.04);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.34);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.strokeRect(margin, margin, W - margin * 2, H - margin * 2);
  }

  ctx.restore();
}

function drawModernShapeMotif(
  ctx: CanvasRenderingContext2D,
  motif: DesignShapeMotif,
  W: number,
  H: number,
  scale: number,
  slideNumber: number,
  shapeColor: string,
  secondaryShapeColor: string,
  textColor: string
) {
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  switch (motif) {
    case 'editorial_arch': {
      const archW = Math.round(W * 0.78);
      const archH = Math.round(H * 0.74);
      const archX = Math.round((W - archW) / 2);
      const archY = Math.round((H - archH) / 2);
      const radius = Math.round(archW / 2);
      ctx.strokeStyle = hexToRgba(shapeColor, 0.38);
      ctx.lineWidth = Math.max(2, Math.round(3 * scale));
      ctx.beginPath();
      ctx.moveTo(archX, archY + archH);
      ctx.lineTo(archX, archY + radius);
      ctx.arc(archX + radius, archY + radius, radius, Math.PI, 0, false);
      ctx.lineTo(archX + archW, archY + archH);
      ctx.closePath();
      ctx.stroke();

      const inset = Math.round(14 * scale);
      ctx.strokeStyle = hexToRgba(textColor, 0.14);
      ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
      ctx.beginPath();
      ctx.moveTo(archX + inset, archY + archH - inset);
      ctx.lineTo(archX + inset, archY + radius);
      ctx.arc(archX + radius, archY + radius, Math.max(10, radius - inset), Math.PI, 0, false);
      ctx.lineTo(archX + archW - inset, archY + archH - inset);
      ctx.stroke();
      break;
    }

    case 'diagonal_ribbon': {
      ctx.fillStyle = hexToRgba(shapeColor, 0.18);
      ctx.beginPath();
      ctx.moveTo(W * 0.56, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, H * 0.38);
      ctx.lineTo(W * 0.32, H * 0.16);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = hexToRgba(secondaryShapeColor, 0.42);
      ctx.lineWidth = Math.max(2, Math.round(4 * scale));
      ctx.beginPath();
      ctx.moveTo(W * 0.36, 0);
      ctx.lineTo(W, H * 0.32);
      ctx.stroke();
      break;
    }

    case 'corner_brackets': {
      const m = Math.round(Math.min(W, H) * 0.055);
      const arm = Math.round(Math.min(W, H) * 0.065);
      ctx.strokeStyle = hexToRgba(shapeColor, 0.65);
      ctx.lineWidth = Math.max(2, Math.round(4 * scale));

      const drawBracket = (x: number, y: number, dx: number, dy: number) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * arm, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * arm);
        ctx.stroke();
      };

      drawBracket(m, m, 1, 1);
      drawBracket(W - m, m, -1, 1);
      drawBracket(m, H - m, 1, -1);
      drawBracket(W - m, H - m, -1, -1);
      break;
    }

    case 'geometric_blocks': {
      const blockW = Math.round(W * 0.22);
      const blockH = Math.round(H * 0.16);
      const shiftX =
        slideNumber % 2 === 0 ? W - blockW - Math.round(W * 0.06) : Math.round(W * 0.06);
      ctx.fillStyle = hexToRgba(shapeColor, 0.2);
      ctx.fillRect(shiftX, Math.round(H * 0.14), blockW, blockH);

      ctx.strokeStyle = hexToRgba(secondaryShapeColor, 0.45);
      ctx.lineWidth = Math.max(2, Math.round(3 * scale));
      ctx.strokeRect(
        shiftX - Math.round(16 * scale),
        Math.round(H * 0.14) + Math.round(16 * scale),
        blockW,
        blockH
      );

      ctx.fillStyle = hexToRgba(shapeColor, 0.55);
      const sq = Math.round(28 * scale);
      ctx.fillRect(W - Math.round(W * 0.085) - sq, Math.round(H * 0.84), sq, sq);
      break;
    }

    case 'concentric_rings': {
      const cx = W * (slideNumber % 2 === 0 ? 0.2 : 0.82);
      const cy = H * (slideNumber % 3 === 0 ? 0.72 : 0.22);
      const baseR = Math.min(W, H) * 0.16;

      [1, 1.42, 1.85].forEach((mult, idx) => {
        ctx.strokeStyle = hexToRgba(
          idx === 0 ? shapeColor : secondaryShapeColor,
          idx === 0 ? 0.45 : 0.2
        );
        ctx.lineWidth =
          idx === 0 ? Math.max(2, Math.round(3 * scale)) : Math.max(1, Math.round(1.5 * scale));
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * mult, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }

    case 'floating_orbs': {
      const orb1 = ctx.createRadialGradient(
        W * 0.82,
        H * 0.2,
        W * 0.02,
        W * 0.82,
        H * 0.2,
        W * 0.48
      );
      orb1.addColorStop(0, hexToRgba(shapeColor, 0.36));
      orb1.addColorStop(0.6, hexToRgba(shapeColor, 0.08));
      orb1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, W, H);

      const orb2 = ctx.createRadialGradient(
        W * 0.15,
        H * 0.82,
        W * 0.02,
        W * 0.15,
        H * 0.82,
        W * 0.45
      );
      orb2.addColorStop(0, hexToRgba(secondaryShapeColor, 0.3));
      orb2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, W, H);
      break;
    }

    case 'clean_swiss_rules': {
      const margin = Math.round(W * 0.055);
      ctx.strokeStyle = hexToRgba(textColor, 0.16);
      ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
      ctx.strokeRect(margin, margin, W - margin * 2, H - margin * 2);

      ctx.strokeStyle = hexToRgba(shapeColor, 0.55);
      ctx.lineWidth = Math.max(2, Math.round(4 * scale));
      ctx.beginPath();
      ctx.moveTo(margin, margin);
      ctx.lineTo(margin + Math.round(W * 0.24), margin);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawProceduralThemeCanvas(
  ctx: CanvasRenderingContext2D,
  backdropId: DesignBackdropId | null,
  themeCategory: string,
  W: number,
  H: number,
  scale: number,
  slideNumber: number,
  colors: {
    bg: string;
    surface: string;
    shape: string;
    secondaryShape: string;
    text: string;
  }
) {
  ctx.save();
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, H);

  const wash = ctx.createRadialGradient(
    W * (slideNumber % 2 === 0 ? 0.84 : 0.16),
    H * 0.14,
    W * 0.04,
    W * 0.5,
    H * 0.5,
    Math.max(W, H) * 0.85
  );
  wash.addColorStop(0, hexToRgba(colors.shape, 0.28));
  wash.addColorStop(0.55, hexToRgba(colors.surface, 0.45));
  wash.addColorStop(1, colors.bg);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  if (backdropId === 'tema_app_grid_saas' || themeCategory === 'aplicativo') {
    const step = Math.round(W / 12);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.12);
    ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
    for (let x = step; x < W; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = step; y < H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(W * 0.85, H * 0.85, W * 0.02, W * 0.85, H * 0.85, W * 0.52);
    glow.addColorStop(0, hexToRgba(colors.secondaryShape, 0.34));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else if (backdropId === 'tema_festa_neon_pop' || themeCategory === 'aniversario') {
    const palette = [colors.shape, colors.secondaryShape, '#FBBF24', '#F472B6', '#38BDF8'];
    for (let i = 0; i < 42; i++) {
      const seed = (i + 1) * 97 + slideNumber * 31;
      const rx = ((seed * 37) % 1000) / 1000;
      const inTop = i % 2 === 0;
      const ryBand = (((seed * 53) % 1000) / 1000) * 0.18;
      const px = rx * W;
      const py = inTop ? ryBand * H : H - ryBand * H;
      const color = palette[i % palette.length];

      if (i % 3 === 0) {
        const r = (10 + (seed % 22)) * scale;
        const b = ctx.createRadialGradient(px, py, 0, px, py, r);
        b.addColorStop(0, hexToRgba(color, 0.55));
        b.addColorStop(1, hexToRgba(color, 0));
        ctx.fillStyle = b;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(((seed % 180) * Math.PI) / 180);
        ctx.fillStyle = hexToRgba(color, 0.72);
        ctx.fillRect(-7 * scale, -3.5 * scale, 14 * scale, 7 * scale);
        ctx.restore();
      }
    }
  } else if (backdropId === 'tema_casamento_botanico_seda' || themeCategory === 'casamento') {
    const padOuter = Math.round(Math.min(W, H) * 0.042);
    const padInner = Math.round(Math.min(W, H) * 0.058);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.52);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.strokeRect(padOuter, padOuter, W - padOuter * 2, H - padOuter * 2);

    ctx.strokeStyle = hexToRgba(colors.secondaryShape, 0.42);
    ctx.lineWidth = Math.max(1, Math.round(1.4 * scale));
    ctx.strokeRect(padInner, padInner, W - padInner * 2, H - padInner * 2);

    const r = Math.round(Math.min(W, H) * 0.08);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.45);
    ctx.beginPath();
    ctx.arc(padOuter, padOuter, r, 0, Math.PI * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W - padOuter, H - padOuter, r, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  } else if (backdropId === 'tema_campanha_oferta_bold' || themeCategory === 'campanha') {
    ctx.fillStyle = hexToRgba(colors.shape, 0.24);
    ctx.beginPath();
    ctx.moveTo(W * 0.62, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hexToRgba(colors.secondaryShape, 0.2);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.72);
    ctx.lineTo(W * 0.34, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  } else if (backdropId === 'tema_livro_edicao_clean' || themeCategory === 'livro') {
    const m = Math.round(Math.min(W, H) * 0.05);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.42);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);
    ctx.fillStyle = hexToRgba(colors.shape, 0.72);
    ctx.fillRect(W - m - Math.round(28 * scale), m, Math.round(14 * scale), Math.round(44 * scale));
  } else {
    const r = Math.min(W, H) * 0.36;
    ctx.strokeStyle = hexToRgba(colors.shape, 0.3);
    ctx.lineWidth = Math.max(2, Math.round(4 * scale));
    ctx.beginPath();
    ctx.arc(W * 0.88, H * 0.14, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(colors.secondaryShape, 0.22);
    ctx.lineWidth = Math.max(2, Math.round(3 * scale));
    ctx.beginPath();
    ctx.arc(W * 0.12, H * 0.88, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Shared high-fidelity Canvas 2D renderer used by both on-screen live previews
 * and off-screen multi-format / multi-network intelligent social exports.
 */
/**
 * Paints subtle procedural luxury textures & tactile finishes over the slide background
 * (cotton paper grain, editorial linen weave, satin metallic sheen, frosted rim light, or matte velvet gallery frame).
 */
function drawPremiumTextureFinish(
  ctx: CanvasRenderingContext2D,
  finish: PremiumTextureFinishId,
  W: number,
  H: number,
  scale: number,
  accentHex: string,
  textHex: string
): void {
  if (finish === 'puro_sem_textura') return;
  ctx.save();

  if (finish === 'papel_algodao_fino') {
    // Deterministic fine tactile cotton-paper micro-specks
    let seed = 4217;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    ctx.fillStyle = hexToRgba(textHex, 0.045);
    const count = 420;
    const dotSize = Math.max(1, Math.round(1.6 * scale));
    for (let i = 0; i < count; i++) {
      ctx.fillRect(rand() * W, rand() * H, dotSize, dotSize);
    }
    ctx.strokeStyle = hexToRgba(accentHex, 0.09);
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.strokeRect(Math.round(28 * scale), Math.round(28 * scale), W - Math.round(56 * scale), H - Math.round(56 * scale));
  } else if (finish === 'linho_editorial') {
    ctx.strokeStyle = hexToRgba(textHex, 0.04);
    ctx.lineWidth = Math.max(1, Math.round(1 * scale));
    const step = Math.max(10, Math.round(18 * scale));
    for (let x = 0; x < W; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  } else if (finish === 'brilho_metalico_acetinado') {
    const sheen = ctx.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0, hexToRgba(accentHex, 0.16));
    sheen.addColorStop(0.32, hexToRgba(accentHex, 0.02));
    sheen.addColorStop(0.55, hexToRgba(textHex, 0.08));
    sheen.addColorStop(0.75, hexToRgba(accentHex, 0.01));
    sheen.addColorStop(1, hexToRgba(accentHex, 0.14));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = hexToRgba(accentHex, 0.34);
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.strokeRect(Math.round(26 * scale), Math.round(26 * scale), W - Math.round(52 * scale), H - Math.round(52 * scale));
  } else if (finish === 'vidro_fosco_atelier') {
    const rim = ctx.createRadialGradient(W * 0.18, H * 0.14, W * 0.04, W * 0.25, H * 0.2, W * 0.75);
    rim.addColorStop(0, hexToRgba(accentHex, 0.18));
    rim.addColorStop(0.55, hexToRgba(textHex, 0.04));
    rim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, W, H);
  } else if (finish === 'veludo_fosco_profundo') {
    const vignette = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.26, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = hexToRgba(accentHex, 0.26);
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.strokeRect(Math.round(30 * scale), Math.round(30 * scale), W - Math.round(60 * scale), H - Math.round(60 * scale));
  }

  ctx.restore();
}

export async function renderSlideToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderSlideCanvasOptions
): Promise<{ width: number; height: number }> {
  const {
    slide,
    totalSlides,
    briefing,
    typography = DEFAULT_TYPOGRAPHY_SETTINGS,
    designPlan = null,
    formatOverride,
    resolutionScale = 1,
  } = options;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível para renderizar o slide.');
  }

  const formatSpec = getImageFormatSpec(formatOverride || briefing.imageFormat);
  const styleSpec = getVisualStyleSpec(briefing.visualStyle);
  const rawPalette = getActiveColors(briefing);

  const slideDesign: SlideDesignOverride | null = designPlan
    ? designPlan.slideOverrides.find((o) => o.slideNumber === slide.slideNumber) ||
      designPlan.slideOverrides[slide.slideNumber - 1] ||
      null
    : null;

  const activeBackdropId: DesignBackdropId | null = designPlan
    ? slideDesign?.backdropIdOverride || designPlan.recommendedBackdropId
    : null;
  const activeBackdropSpec = getDesignBackdropSpec(activeBackdropId);
  const globalBackdropSpec = designPlan
    ? getDesignBackdropSpec(designPlan.recommendedBackdropId)
    : null;
  const useSlideOverridePalette = Boolean(
    designPlan &&
      slideDesign?.backdropIdOverride &&
      activeBackdropSpec &&
      activeBackdropSpec.surfaceTone !== (globalBackdropSpec?.surfaceTone ?? 'dark')
  );
  const activeDesignColors =
    useSlideOverridePalette && activeBackdropSpec
      ? activeBackdropSpec.defaultPalette
      : designPlan?.colors ?? null;

  const explicitCustomBody = Boolean(typography.useCustomBodyColor);
  const useBodyOverride = Boolean(explicitCustomBody || typography.useCustomTextColors);
  const baseBg = activeDesignColors ? activeDesignColors.bgColor : rawPalette.bg;
  const baseSurface = activeDesignColors ? activeDesignColors.surfaceColor : rawPalette.surface;
  const baseHeading = activeDesignColors
    ? typography.useCustomTextColors && !useSlideOverridePalette
      ? typography.headingColor
      : activeDesignColors.headingColor
    : typography.useCustomTextColors
    ? typography.headingColor
    : rawPalette.text;
  const baseBody = explicitCustomBody
    ? typography.bodyColor
    : activeDesignColors
    ? useBodyOverride && !useSlideOverridePalette
      ? typography.bodyColor
      : activeDesignColors.bodyColor
    : useBodyOverride
    ? typography.bodyColor
    : rawPalette.muted;
  const baseAccent = activeDesignColors
    ? slideDesign?.accentColorOverride ||
      (typography.useCustomTextColors && !useSlideOverridePalette
        ? typography.accentColor
        : activeDesignColors.highlightColor)
    : typography.useCustomTextColors
    ? typography.accentColor
    : rawPalette.accent;

  const colors = {
    bg: adjustColorTonality(baseBg, typography.tonality),
    surface: adjustColorTonality(baseSurface, typography.tonality),
    text: adjustColorTonality(baseHeading, typography.tonality),
    muted: adjustColorTonality(baseBody, typography.tonality),
    body: adjustColorTonality(baseBody, typography.tonality),
    accent: adjustColorTonality(baseAccent, typography.tonality),
    kicker: adjustColorTonality(
      activeDesignColors ? slideDesign?.accentColorOverride || activeDesignColors.kickerColor : baseAccent,
      typography.tonality
    ),
    shape: adjustColorTonality(
      activeDesignColors ? slideDesign?.accentColorOverride || activeDesignColors.shapeColor : baseAccent,
      typography.tonality
    ),
    secondaryShape: adjustColorTonality(
      activeDesignColors ? activeDesignColors.secondaryShapeColor : rawPalette.surface,
      typography.tonality
    ),
    scrim: activeDesignColors ? activeDesignColors.scrimColor : '#090D16',
  };

  const pixelMult =
    typeof resolutionScale === 'number' && Number.isFinite(resolutionScale)
      ? Math.max(0.3, Math.min(2, resolutionScale))
      : 1;
  const W = Math.round(formatSpec.width * pixelMult);
  const H = Math.round(formatSpec.height * pixelMult);
  canvas.width = W;
  canvas.height = H;

  let bgImageUrl: string | null = slide.customImageDataUrl || null;
  if (!bgImageUrl) {
    if (designPlan) {
      if (designPlan.backgroundMode === 'curated_photo') {
        bgImageUrl =
          activeBackdropSpec?.renderType === 'photo'
            ? getDesignBackdropImageUrl(activeBackdropId)
            : null;
      } else if (designPlan.backgroundMode === 'keep_user_photo') {
        bgImageUrl = briefing.globalBackgroundImageDataUrl;
      } else {
        bgImageUrl = null;
      }
    } else {
      bgImageUrl = briefing.globalBackgroundImageDataUrl;
    }
  }

  // Ensure webfonts are loaded before measuring/drawing text
  const bodyBoldWeight = Math.min(800, Math.max(600, typography.bodyWeight + 200));
  if (typeof document !== 'undefined' && document.fonts) {
    await Promise.allSettled([
      document.fonts.load(`${typography.headingWeight} 48px "${typography.headingFont}"`),
      document.fonts.load(`${typography.bodyWeight} 24px "${typography.bodyFont}"`),
      document.fonts.load(`${bodyBoldWeight} 24px "${typography.bodyFont}"`),
    ]);
  }

  const loadedImg = bgImageUrl ? await loadImageElement(bgImageUrl) : null;

  const effectiveScrim = activeDesignColors
    ? typography.tonality.scrimOpacity ?? activeDesignColors.scrimOpacity
    : typography.tonality.scrimOpacity ?? styleSpec.scrimOpacity;

  const activeArchetype: DesignLayoutArchetype | null = designPlan
    ? slideDesign?.layoutArchetype || designPlan.globalLayout.layoutArchetype
    : null;
  const activeShapeMotif: DesignShapeMotif | null = designPlan
    ? slideDesign?.shapeMotif || designPlan.globalLayout.shapeMotif
    : null;
  const activeVerticalAnchor = designPlan
    ? slideDesign?.verticalAnchor || designPlan.globalLayout.verticalAnchor
    : 'center';
  const activeKickerStyle = designPlan
    ? slideDesign?.kickerStyle || designPlan.globalLayout.kickerStyle
    : 'minimal_text';

  ctx.clearRect(0, 0, W, H);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  const padX = Math.round(W * 0.085);
  const padY = Math.round(H * 0.08);
  const isLandscape = W > H * 1.25;
  const scale = isLandscape ? H / 1080 : W / 1080;

  const safeContentLeft = activeArchetype === 'framed_card' ? Math.round(padX * 1.15) : padX;
  const safeContentWidth = W - safeContentLeft * 2;
  const customPlacement = slide.textPlacement ?? null;
  const placementGeo = customPlacement
    ? computeTextPlacementHorizontalGeometry({
        placement: customPlacement,
        safeLeft: safeContentLeft,
        safeWidth: safeContentWidth,
        isLandscape,
      })
    : null;

  // 1. Base Background
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, H);

  if (loadedImg) {
    drawCoverImage(ctx, loadedImg, W, H);

    if (briefing.overlayTextOnImage) {
      const isPapyrusPhoto = Boolean(
        designPlan && !slide.customImageDataUrl && activeBackdropSpec?.renderType === 'photo'
      );

      if (placementGeo && customPlacement?.backdropMode === 'none') {
        // Direct mode ("Direto"): preserves natural photo brightness with a feather-light localized veil
        const fx = W * placementGeo.scrimFocalXRatio;
        const fy = H * placementGeo.scrimFocalYRatio;
        const lightScrim = ctx.createRadialGradient(
          fx,
          fy,
          Math.min(W, H) * 0.04,
          fx,
          fy,
          Math.max(W, H) * 0.65
        );
        lightScrim.addColorStop(0, hexToRgba(colors.scrim, Math.min(0.32, effectiveScrim * 0.42)));
        lightScrim.addColorStop(0.6, hexToRgba(colors.scrim, Math.min(0.14, effectiveScrim * 0.2)));
        lightScrim.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lightScrim;
        ctx.fillRect(0, 0, W, H);
      } else if (placementGeo) {
        // Directional zone-aware photo scrim: keeps photo subject bright while protecting copy contrast
        const fx = W * placementGeo.scrimFocalXRatio;
        const fy = H * placementGeo.scrimFocalYRatio;
        const dirScrim = ctx.createRadialGradient(
          fx,
          fy,
          Math.min(W, H) * 0.06,
          fx,
          fy,
          Math.max(W, H) * 0.88
        );
        dirScrim.addColorStop(0, hexToRgba(colors.scrim, Math.min(0.92, effectiveScrim + 0.12)));
        dirScrim.addColorStop(0.55, hexToRgba(colors.scrim, Math.min(0.76, effectiveScrim * 0.78)));
        dirScrim.addColorStop(1, hexToRgba(colors.scrim, Math.max(0.14, effectiveScrim * 0.28)));
        ctx.fillStyle = dirScrim;
        ctx.fillRect(0, 0, W, H);
      } else if (isPapyrusPhoto) {
        const radialScrim = ctx.createRadialGradient(
          W * 0.5,
          activeVerticalAnchor === 'bottom' ? H * 0.68 : activeVerticalAnchor === 'top' ? H * 0.34 : H * 0.5,
          Math.min(W, H) * 0.08,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.68
        );
        radialScrim.addColorStop(0, hexToRgba(colors.scrim, Math.min(0.84, effectiveScrim + 0.14)));
        radialScrim.addColorStop(0.62, hexToRgba(colors.scrim, Math.min(0.72, effectiveScrim * 0.85)));
        radialScrim.addColorStop(1, hexToRgba(colors.scrim, Math.max(0.14, effectiveScrim * 0.34)));
        ctx.fillStyle = radialScrim;
        ctx.fillRect(0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        if (activeArchetype === 'asymmetric_bottom' || activeVerticalAnchor === 'bottom') {
          grad.addColorStop(0, hexToRgba(colors.scrim, Math.max(0.16, effectiveScrim * 0.38)));
          grad.addColorStop(0.42, hexToRgba(colors.scrim, effectiveScrim * 0.72));
          grad.addColorStop(1, hexToRgba(colors.scrim, Math.min(0.95, effectiveScrim + 0.22)));
        } else if (activeVerticalAnchor === 'top') {
          grad.addColorStop(0, hexToRgba(colors.scrim, Math.min(0.94, effectiveScrim + 0.16)));
          grad.addColorStop(0.55, hexToRgba(colors.scrim, effectiveScrim * 0.78));
          grad.addColorStop(1, hexToRgba(colors.scrim, Math.max(0.24, effectiveScrim * 0.55)));
        } else {
          grad.addColorStop(0, hexToRgba(colors.scrim, Math.min(0.92, effectiveScrim * 0.82)));
          grad.addColorStop(0.48, hexToRgba(colors.scrim, effectiveScrim));
          grad.addColorStop(1, hexToRgba(colors.scrim, Math.min(0.94, effectiveScrim + 0.12)));
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      if (typography.tonality.warmth !== 0) {
        const alpha = Math.min(0.18, Math.abs(typography.tonality.warmth) / 160);
        ctx.fillStyle =
          typography.tonality.warmth > 0
            ? `rgba(245, 158, 11, ${alpha})`
            : `rgba(56, 189, 248, ${alpha})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
  } else if (designPlan) {
    const isPapyrusProcedural =
      activeBackdropSpec?.renderType === 'procedural_papyrus' ||
      activeBackdropSpec?.themeCategory === 'papiro';

    if (isPapyrusProcedural) {
      drawProceduralPapyrusCanvas(ctx, activeBackdropId, W, H, scale, slide.slideNumber, {
        bg: colors.bg,
        surface: colors.surface,
        shape: colors.shape,
        secondaryShape: colors.secondaryShape,
        text: colors.text,
      });
    } else {
      drawProceduralThemeCanvas(
        ctx,
        activeBackdropId,
        activeBackdropSpec?.themeCategory || designPlan.detectedThemeCategory || 'campanha',
        W,
        H,
        scale,
        slide.slideNumber,
        {
          bg: colors.bg,
          surface: colors.surface,
          shape: colors.shape,
          secondaryShape: colors.secondaryShape,
          text: colors.text,
        }
      );
    }
  } else {
    const radial = ctx.createRadialGradient(
      W * 0.82,
      H * 0.18,
      W * 0.05,
      W * 0.75,
      H * 0.25,
      W * 0.9
    );
    radial.addColorStop(0, `${colors.accent}33`);
    radial.addColorStop(0.55, `${colors.surface}99`);
    radial.addColorStop(1, colors.bg);
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = `${colors.text}12`;
    ctx.lineWidth = 1.5 * pixelMult;
    const gridStep = Math.round(W / 8);
    for (let x = gridStep; x < W; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = gridStep; y < H; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    ctx.save();
    ctx.strokeStyle = `${colors.accent}28`;
    ctx.lineWidth = 3 * pixelMult;
    ctx.beginPath();
    ctx.arc(
      W * (0.78 - (slide.slideNumber % 3) * 0.08),
      H * 0.24,
      Math.min(W, H) * 0.22,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  const effectiveTextureFinish: PremiumTextureFinishId | null =
    designPlan?.premiumTextureFinish
      ? designPlan.premiumTextureFinish
      : styleSpec.accentLayout === 'luxury_minimal'
      ? 'papel_algodao_fino'
      : styleSpec.accentLayout === 'high_contrast'
      ? 'veludo_fosco_profundo'
      : styleSpec.accentLayout === 'chromatic_luxury'
      ? 'brilho_metalico_acetinado'
      : null;

  if (effectiveTextureFinish && effectiveTextureFinish !== 'puro_sem_textura') {
    drawPremiumTextureFinish(
      ctx,
      effectiveTextureFinish,
      W,
      H,
      scale,
      colors.accent,
      colors.text
    );
  }

  if (!designPlan && styleSpec.accentLayout === 'luxury_minimal' && briefing.overlayTextOnImage) {
    ctx.save();
    const inset = Math.round(padX * 0.48);
    ctx.strokeStyle = hexToRgba(colors.accent, 0.34);
    ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    ctx.restore();
  } else if (!designPlan && styleSpec.accentLayout === 'high_contrast' && briefing.overlayTextOnImage) {
    ctx.save();
    ctx.fillStyle = colors.accent;
    ctx.fillRect(0, 0, W, Math.round(12 * scale));
    ctx.fillStyle = hexToRgba(colors.accent, 0.72);
    ctx.fillRect(padX, H - Math.round(padY * 1.1), Math.round(W * 0.24), Math.max(3, Math.round(4 * scale)));
    ctx.restore();
  } else if (!designPlan && styleSpec.accentLayout === 'chromatic_luxury' && briefing.overlayTextOnImage) {
    ctx.save();
    const glow = ctx.createRadialGradient(W * 0.85, H * 0.16, 10, W * 0.85, H * 0.16, Math.max(W, H) * 0.45);
    glow.addColorStop(0, hexToRgba(colors.accent, 0.22));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (activeShapeMotif && briefing.overlayTextOnImage) {
    drawModernShapeMotif(
      ctx,
      activeShapeMotif,
      W,
      H,
      scale,
      slide.slideNumber,
      colors.shape,
      colors.secondaryShape,
      colors.text
    );
  }

  if (activeArchetype === 'swiss_band' && briefing.overlayTextOnImage) {
    ctx.save();
    ctx.fillStyle = hexToRgba(colors.shape, 0.92);
    ctx.fillRect(0, 0, W, Math.round(14 * scale));
    ctx.fillStyle = hexToRgba(colors.surface, loadedImg ? 0.76 : 0.9);
    ctx.fillRect(0, H - Math.round(padY * 1.48), W, Math.round(padY * 1.48));
    ctx.restore();
  }

  const shouldDrawFramedCard =
    (activeArchetype === 'framed_card' || (!designPlan && styleSpec.accentLayout === 'glass')) &&
    briefing.overlayTextOnImage;

  if (shouldDrawFramedCard) {
    ctx.save();
    ctx.fillStyle = loadedImg ? hexToRgba(colors.surface, 0.76) : hexToRgba(colors.surface, 0.84);
    ctx.strokeStyle = hexToRgba(colors.shape, 0.52);
    ctx.lineWidth = Math.max(2, Math.round(2.5 * scale));
    const frameMarginX = Math.round(padX * 0.62);
    const frameMarginY = Math.round(padY * 0.62);
    ctx.beginPath();
    ctx.roundRect(
      frameMarginX,
      frameMarginY,
      W - frameMarginX * 2,
      H - frameMarginY * 2,
      Math.round(28 * scale)
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (activeArchetype === 'magazine_cover' && briefing.overlayTextOnImage) {
    ctx.save();
    const ruleX = Math.round(padX * 0.55);
    ctx.fillStyle = hexToRgba(colors.shape, 0.88);
    ctx.fillRect(ruleX, padY, Math.max(4, Math.round(6 * scale)), Math.round(H * 0.16));
    ctx.restore();
  }

  if (!briefing.overlayTextOnImage) {
    if (briefing.profileHandle) {
      ctx.font = `600 ${Math.round(24 * scale)}px "${typography.bodyFont}", sans-serif`;
      ctx.fillStyle = loadedImg ? '#FFFFFFCC' : hexToRgba(colors.text, 0.7);
      ctx.textAlign = 'left';
      ctx.fillText(briefing.profileHandle, padX, H - padY * 0.6);
    }
    if (slide.slideNumber === totalSlides && slide.ctaQrCode?.enabled) {
      drawCtaQrCodeBadge({
        ctx,
        config: slide.ctaQrCode,
        W,
        H,
        padX,
        padY,
        scale,
        accentHex: colors.accent,
        fontFamily: typography.bodyFont,
      });
    }
    return { width: W, height: H };
  }

  const activeTextColor =
    designPlan || typography.useCustomTextColors || !loadedImg ? colors.text : '#F8FAFC';
  const activeMutedColor =
    designPlan || typography.useCustomTextColors || !loadedImg ? colors.muted : '#E2E8F0';
  const activeBodyColor =
    explicitCustomBody || designPlan || useBodyOverride || !loadedImg ? colors.body : '#F1F5F9';

  const bodyEmphasisStyle: BodyEmphasisStyle = typography.bodyEmphasisStyle || 'accent_bar';
  const isLightSurface = getContrastRatio('#0F172A', colors.bg) > getContrastRatio('#FFFFFF', colors.bg);

  // Pick a distinct high-contrast secondary emphasis color for dual-color / bar highlights
  const rawBodyHighlight =
    typography.bodyHighlightColor &&
    typography.bodyHighlightColor.toUpperCase() !== activeBodyColor.toUpperCase() &&
    getContrastRatio(typography.bodyHighlightColor, colors.bg) >= 4.5
      ? typography.bodyHighlightColor
      : colors.accent.toUpperCase() !== activeBodyColor.toUpperCase() &&
        getContrastRatio(colors.accent, colors.bg) >= 4.5
      ? colors.accent
      : isLightSurface
      ? '#1E3A8A'
      : '#FDE68A';
  const bodyHighlightColor = adjustColorTonality(rawBodyHighlight, typography.tonality);

  // 2. Top Bar
  const topFontSize = Math.max(18, Math.round(25 * scale));
  ctx.font = `600 ${topFontSize}px "JetBrains Mono", monospace`;
  ctx.fillStyle = activeMutedColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const handleText = briefing.profileHandle?.trim() || '@maestrosdaia';
  ctx.fillText(handleText, padX, padY);

  const counterText = `${String(slide.slideNumber).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
  const counterWidth = ctx.measureText(counterText).width;
  ctx.fillStyle = colors.kicker;
  ctx.fillText(counterText, W - padX - counterWidth, padY);

  const dividerY = padY + topFontSize + Math.round(22 * scale);
  ctx.strokeStyle = hexToRgba(activeTextColor, 0.18);
  ctx.lineWidth = 2 * pixelMult;
  ctx.beginPath();
  ctx.moveTo(padX, dividerY);
  ctx.lineTo(W - padX, dividerY);
  ctx.stroke();

  // 3. Content Block (honors per-slide 9-zone spatial placement when set)
  const contentInsetX = safeContentLeft;
  const useLocalGlassBox = Boolean(placementGeo && customPlacement?.backdropMode === 'glass');
  const glassPadX = useLocalGlassBox ? Math.round(30 * scale) : 0;
  const glassPadY = useLocalGlassBox ? Math.round(24 * scale) : 0;

  const blockLeftX = placementGeo ? placementGeo.boxLeft + glassPadX : contentInsetX;
  const contentWidth = placementGeo
    ? Math.max(160, placementGeo.boxWidth - glassPadX * 2)
    : activeArchetype === 'editorial_split'
    ? Math.round(safeContentWidth * 0.88)
    : safeContentWidth;

  const slideScaleMult = slideDesign?.headlineScaleMultiplier ?? 1.0;
  const archetypeScaleBonus =
    activeArchetype === 'magazine_cover' || activeArchetype === 'poster_center' ? 1.06 : 1.0;

  const availableTop = dividerY + Math.round(38 * scale);
  const availableBottom = H - padY - Math.round(92 * scale);
  const maxBlockHeight = Math.max(120, availableBottom - availableTop - glassPadY * 2);

  const displayHeadline = typography.headingUppercase
    ? (slide.headline || '').toUpperCase()
    : slide.headline || '';

  const align = placementGeo
    ? placementGeo.textAlign
    : designPlan
    ? slideDesign?.textAlign || designPlan.globalLayout.textAlign
    : typography.textAlign || 'left';

  const kickerFontSize = Math.max(15, Math.round(22 * scale));
  const kickerExtraHeight = activeKickerStyle === 'editorial_badge' ? Math.round(22 * scale) : 0;

  const bodyBarInsetX =
    bodyEmphasisStyle === 'accent_bar' && align !== 'center' ? Math.round(26 * scale) : 0;
  const bodyCardPadX = bodyEmphasisStyle === 'luminous_card' ? Math.round(36 * scale) : 0;
  const bodyCardPadY = bodyEmphasisStyle === 'luminous_card' ? Math.round(24 * scale) : 0;
  const bodyWrapWidth = Math.max(
    140,
    contentWidth - bodyBarInsetX - bodyCardPadX * 2
  );
  const bodyCenterRuleExtraH =
    bodyEmphasisStyle === 'accent_bar' && align === 'center' ? Math.round(22 * scale) : 0;

  let fitFactor = 1.0;
  let headlineFontSize = 48;
  let bodyFontSize = 36;
  let headingFontFace = '';
  let bodyFontFace = '';
  let bodyBoldFontFace = '';
  let tokenizedLines: HeadlineWordToken[][] = [];
  let plainHeadlineLines: string[] = [];
  let bodyLines: string[] = [];
  let tokenizedBodyLines: BodyWordToken[][] = [];
  let headlineLineHeight = 56;
  let bodyLineHeight = 48;
  let totalBlockHeight = 0;

  const bodyTokens =
    bodyEmphasisStyle === 'dual_color' ? tokenizeBodyWithEmphasis(slide.body) : [];

  for (let attempt = 0; attempt < 9; attempt++) {
    headlineFontSize = Math.max(
      26,
      Math.round(
        (slide.slideNumber === 1 ? 64 : 55) *
          scale *
          typography.headingSizeScale *
          slideScaleMult *
          archetypeScaleBonus *
          fitFactor
      )
    );
    const rawBodyFontSize = Math.round(
      39 * scale * typography.bodySizeScale * Math.max(0.78, fitFactor)
    );
    // Strict typographic hierarchy: generous mobile readability while never eclipsing the headline
    bodyFontSize = Math.max(
      21,
      Math.min(Math.round(headlineFontSize * 0.78), rawBodyFontSize)
    );

    headingFontFace = `${typography.headingWeight} ${headlineFontSize}px "${typography.headingFont}", sans-serif`;
    bodyFontFace = `${typography.bodyWeight} ${bodyFontSize}px "${typography.bodyFont}", sans-serif`;
    bodyBoldFontFace = `${bodyBoldWeight} ${bodyFontSize}px "${typography.bodyFont}", sans-serif`;

    if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = `${(typography.letterSpacingPx * scale).toFixed(2)}px`;
    }

    ctx.font = headingFontFace;
    const headlineTokens = designPlan
      ? tokenizeHeadlineWithHighlight(displayHeadline, slideDesign?.highlightPhrase)
      : [];
    tokenizedLines = designPlan ? wrapTokenizedHeadline(ctx, headlineTokens, contentWidth) : [];
    plainHeadlineLines = !designPlan ? wrapCanvasText(ctx, displayHeadline, contentWidth) : [];

    if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '0px';
    }

    ctx.font = bodyFontFace;
    if (bodyEmphasisStyle === 'dual_color') {
      tokenizedBodyLines = wrapTokenizedBody(
        ctx,
        bodyTokens,
        bodyWrapWidth,
        bodyFontFace,
        bodyBoldFontFace
      );
      bodyLines = [];
    } else {
      bodyLines = wrapCanvasText(ctx, slide.body, bodyWrapWidth);
      tokenizedBodyLines = [];
    }

    const headlineLineCount = designPlan ? tokenizedLines.length : plainHeadlineLines.length;
    const bodyLineCount =
      bodyEmphasisStyle === 'dual_color' ? tokenizedBodyLines.length : bodyLines.length;
    headlineLineHeight = Math.round(headlineFontSize * typography.lineHeightScale);
    bodyLineHeight = Math.round(bodyFontSize * (typography.lineHeightScale + 0.14));

    totalBlockHeight =
      kickerFontSize +
      kickerExtraHeight +
      Math.round(30 * scale) +
      headlineLineCount * headlineLineHeight +
      Math.round(36 * scale) +
      bodyCenterRuleExtraH +
      bodyCardPadY * 2 +
      bodyLineCount * bodyLineHeight;

    if (totalBlockHeight <= maxBlockHeight) {
      break;
    }
    fitFactor *= 0.89;
  }

  let cursorY: number;
  if (placementGeo) {
    cursorY = computeClampedPlacementY({
      verticalAnchor: placementGeo.verticalAnchor,
      availableTop,
      availableBottom,
      totalBlockHeight: totalBlockHeight + glassPadY * 2,
      offsetYPercent: customPlacement?.offsetYPercent,
      scale,
    });
  } else if (activeVerticalAnchor === 'top') {
    cursorY = availableTop + Math.round(12 * scale);
  } else if (activeVerticalAnchor === 'bottom' || activeArchetype === 'asymmetric_bottom') {
    cursorY = Math.max(availableTop, availableBottom - totalBlockHeight - Math.round(14 * scale));
  } else {
    cursorY = Math.max(
      availableTop,
      Math.round((availableTop + availableBottom - totalBlockHeight) / 2)
    );
  }

  // Optional Local Reading Panel ("Caixa de Leitura") anchored behind the positioned copy block
  if (useLocalGlassBox && placementGeo) {
    const panelH = Math.min(availableBottom - cursorY, totalBlockHeight + glassPadY * 2);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = Math.round(24 * scale);
    ctx.shadowOffsetY = Math.round(8 * scale);
    ctx.fillStyle = isLightSurface
      ? 'rgba(255, 255, 255, 0.86)'
      : hexToRgba(colors.scrim, 0.78);
    ctx.beginPath();
    ctx.roundRect(placementGeo.boxLeft, cursorY, placementGeo.boxWidth, panelH, Math.round(22 * scale));
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = hexToRgba(colors.accent, 0.42);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.stroke();
    ctx.restore();

    cursorY += glassPadY;
  }

  const anchorX = placementGeo
    ? align === 'center'
      ? Math.round(placementGeo.boxLeft + placementGeo.boxWidth / 2)
      : align === 'right'
      ? placementGeo.boxLeft + placementGeo.boxWidth - glassPadX
      : placementGeo.boxLeft + glassPadX
    : align === 'center'
    ? Math.round(W / 2)
    : align === 'right'
    ? W - contentInsetX
    : contentInsetX;
  ctx.textAlign = align;

  if (typography.textShadowStrength > 0) {
    const strength = typography.textShadowStrength / 100;
    ctx.shadowColor = `rgba(0, 0, 0, ${(0.58 * strength).toFixed(2)})`;
    ctx.shadowBlur = Math.round(16 * scale * strength);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(4 * scale * strength);
  }

  const kickerLabel = (slide.kicker || `SLIDE 0${slide.slideNumber}`).toUpperCase();
  ctx.font = `600 ${kickerFontSize}px "JetBrains Mono", monospace`;

  if (activeKickerStyle === 'editorial_badge') {
    const textW = ctx.measureText(kickerLabel).width;
    const padBX = Math.round(18 * scale);
    const padBY = Math.round(9 * scale);
    const boxW = textW + padBX * 2;
    const boxH = kickerFontSize + padBY * 2;
    const boxX =
      align === 'center'
        ? Math.round(anchorX - boxW / 2)
        : align === 'right'
        ? Math.round(anchorX - boxW)
        : anchorX;

    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.fillStyle = hexToRgba(colors.kicker, 0.16);
    ctx.strokeStyle = hexToRgba(colors.kicker, 0.6);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.beginPath();
    ctx.roundRect(boxX, cursorY, boxW, boxH, Math.round(8 * scale));
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = colors.kicker;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    ctx.fillText(kickerLabel, boxX + padBX, cursorY + padBY);
    ctx.textAlign = prevAlign;
    cursorY += boxH + Math.round(26 * scale);
  } else {
    ctx.fillStyle = colors.kicker;
    ctx.fillText(kickerLabel, anchorX, cursorY);
    cursorY += kickerFontSize + Math.round(20 * scale);

    const drawAccentBar =
      activeKickerStyle === 'accent_bar' ||
      (!designPlan &&
        (styleSpec.accentLayout === 'bold' ||
          styleSpec.accentLayout === 'editorial' ||
          styleSpec.accentLayout === 'high_contrast' ||
          styleSpec.accentLayout === 'chromatic_luxury'));

    if (drawAccentBar) {
      const barW = Math.round(84 * scale);
      const barH = Math.round(5 * scale);
      const barX =
        align === 'center'
          ? Math.round(anchorX - barW / 2)
          : align === 'right'
          ? anchorX - barW
          : anchorX;
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = colors.accent;
      ctx.fillRect(barX, cursorY - Math.round(8 * scale), barW, barH);
      ctx.restore();
      cursorY += Math.round(14 * scale);
    }
  }

  if ('letterSpacing' in ctx) {
    (ctx as any).letterSpacing = `${(typography.letterSpacingPx * scale).toFixed(2)}px`;
  }
  ctx.font = headingFontFace;

  if (designPlan) {
    const underlineHighlight =
      activeArchetype === 'swiss_band' || activeArchetype === 'magazine_cover';
    cursorY = drawMultiColorHeadlineLines(
      ctx,
      tokenizedLines,
      anchorX,
      cursorY,
      headlineLineHeight,
      align,
      activeTextColor,
      colors.accent,
      underlineHighlight,
      scale
    );
  } else {
    ctx.fillStyle = activeTextColor;
    for (const line of plainHeadlineLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += headlineLineHeight;
    }
  }

  if ('letterSpacing' in ctx) {
    (ctx as any).letterSpacing = '0px';
  }

  cursorY += Math.round(30 * scale);

  if (activeArchetype === 'editorial_split' && bodyEmphasisStyle !== 'accent_bar') {
    const ruleW = Math.round(56 * scale);
    const ruleX =
      align === 'center'
        ? Math.round(anchorX - ruleW / 2)
        : align === 'right'
        ? anchorX - ruleW
        : anchorX;
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = hexToRgba(colors.accent, 0.72);
    ctx.fillRect(ruleX, cursorY - Math.round(14 * scale), ruleW, Math.max(2, Math.round(3 * scale)));
    ctx.restore();
  }

  const activeBodyLineCount =
    bodyEmphasisStyle === 'dual_color' ? tokenizedBodyLines.length : bodyLines.length;
  const bodyContentHeight = Math.max(
    bodyFontSize,
    activeBodyLineCount * bodyLineHeight - Math.round((bodyLineHeight - bodyFontSize) * 0.35)
  );

  if (bodyEmphasisStyle === 'luminous_card' && activeBodyLineCount > 0) {
    const cardX = blockLeftX;
    const cardW = contentWidth;
    const cardH = bodyContentHeight + bodyCardPadY * 2;
    const cardRadius = Math.round(18 * scale);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = Math.round(20 * scale);
    ctx.shadowOffsetY = Math.round(6 * scale);
    ctx.fillStyle = isLightSurface
      ? 'rgba(255, 255, 255, 0.84)'
      : hexToRgba(colors.scrim, loadedImg ? 0.8 : 0.72);
    ctx.beginPath();
    ctx.roundRect(cardX, cursorY, cardW, cardH, cardRadius);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = hexToRgba(colors.accent, 0.45);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.stroke();

    // Subtle editorial side bar inside luminous card for instant visual hierarchy
    const stripeW = Math.max(4, Math.round(6 * scale));
    const stripePadY = Math.round(14 * scale);
    ctx.fillStyle = colors.accent;
    if (align === 'right') {
      ctx.beginPath();
      ctx.roundRect(
        cardX + cardW - stripeW - Math.round(8 * scale),
        cursorY + stripePadY,
        stripeW,
        Math.max(16, cardH - stripePadY * 2),
        stripeW / 2
      );
      ctx.fill();
    } else if (align === 'left') {
      ctx.beginPath();
      ctx.roundRect(
        cardX + Math.round(8 * scale),
        cursorY + stripePadY,
        stripeW,
        Math.max(16, cardH - stripePadY * 2),
        stripeW / 2
      );
      ctx.fill();
    }
    ctx.restore();

    const cardTextAnchorX =
      align === 'center'
        ? anchorX
        : align === 'right'
        ? cardX + cardW - bodyCardPadX
        : cardX + bodyCardPadX;
    let cardTextY = cursorY + bodyCardPadY;
    ctx.font = bodyFontFace;
    ctx.fillStyle = activeBodyColor;
    for (const line of bodyLines) {
      ctx.fillText(line, cardTextAnchorX, cardTextY);
      cardTextY += bodyLineHeight;
    }
    cursorY += cardH;
  } else if (bodyEmphasisStyle === 'accent_bar' && activeBodyLineCount > 0) {
    if (align === 'center') {
      const ruleW = Math.round(84 * scale);
      const ruleH = Math.max(3, Math.round(5 * scale));
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.roundRect(Math.round(anchorX - ruleW / 2), cursorY, ruleW, ruleH, ruleH / 2);
      ctx.fill();
      ctx.restore();
      cursorY += ruleH + Math.round(18 * scale);

      ctx.font = bodyFontFace;
      ctx.fillStyle = activeBodyColor;
      for (const line of bodyLines) {
        ctx.fillText(line, anchorX, cursorY);
        cursorY += bodyLineHeight;
      }
    } else {
      const barW = Math.max(4, Math.round(6 * scale));
      const barX = align === 'right' ? anchorX - barW : anchorX;
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.roundRect(barX, cursorY + Math.round(4 * scale), barW, Math.max(24, bodyContentHeight - Math.round(4 * scale)), barW / 2);
      ctx.fill();
      ctx.restore();

      const bodyAnchorX =
        align === 'right' ? anchorX - bodyBarInsetX : anchorX + bodyBarInsetX;
      ctx.font = bodyFontFace;
      ctx.fillStyle = activeBodyColor;
      for (const line of bodyLines) {
        ctx.fillText(line, bodyAnchorX, cursorY);
        cursorY += bodyLineHeight;
      }
    }
  } else if (bodyEmphasisStyle === 'dual_color' && activeBodyLineCount > 0) {
    cursorY = drawDualColorBodyLines(
      ctx,
      tokenizedBodyLines,
      anchorX,
      cursorY,
      bodyLineHeight,
      align,
      activeBodyColor,
      bodyHighlightColor,
      bodyFontFace,
      bodyBoldFontFace,
      scale
    );
  } else {
    ctx.font = bodyFontFace;
    ctx.fillStyle = activeBodyColor;
    for (const line of bodyLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += bodyLineHeight;
    }
  }

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.textAlign = 'left';

  // 4. Footer Bar
  const footerY = H - padY - Math.round(30 * scale);
  ctx.strokeStyle = hexToRgba(activeTextColor, 0.16);
  ctx.lineWidth = 1.5 * pixelMult;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - Math.round(22 * scale));
  ctx.lineTo(W - padX, footerY - Math.round(22 * scale));
  ctx.stroke();

  ctx.font = `600 ${Math.max(16, Math.round(22 * scale))}px "${typography.bodyFont}", sans-serif`;
  ctx.fillStyle = colors.kicker;
  if (slide.slideNumber < totalSlides) {
    ctx.fillText('Arraste para o próximo slide →', padX, footerY);
  } else {
    ctx.fillText('Salve e compartilhe este conteúdo ★', padX, footerY);
  }

  const ratioTag = formatSpec.ratioLabel.split('·')[0].trim();
  const ratioWidth = ctx.measureText(ratioTag).width;
  ctx.fillStyle = activeMutedColor;
  ctx.fillText(ratioTag, W - padX - ratioWidth, footerY);

  // 5. Optional Customizable CTA QR Code Badge on the Final Slide
  if (slide.slideNumber === totalSlides && slide.ctaQrCode?.enabled) {
    drawCtaQrCodeBadge({
      ctx,
      config: slide.ctaQrCode,
      W,
      H,
      padX,
      padY,
      scale,
      accentHex: colors.accent,
      fontFamily: typography.bodyFont,
    });
  }

  return { width: W, height: H };
}
