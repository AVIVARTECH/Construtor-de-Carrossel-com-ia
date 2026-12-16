export interface ExtractedBrandColor {
  id: string;
  hex: string;
  rgb: [number, number, number];
  percentage: number;
}

export interface FailedImageExtraction {
  name: string;
  reason: string;
}

export interface LocalColorExtractionResult {
  colors: ExtractedBrandColor[];
  failedFiles: FailedImageExtraction[];
  validFileCount: number;
}

interface ColorBucket {
  sumR: number;
  sumG: number;
  sumB: number;
  count: number;
}

interface MergedCluster {
  sumR: number;
  sumG: number;
  sumB: number;
  count: number;
  r: number;
  g: number;
  b: number;
}

const DEFAULT_MIN_COLORS = 6;
const DEFAULT_MAX_COLORS = 8;
const DEFAULT_SAMPLE_MAX_DIMENSION = 160;
const ALPHA_OPAQUE_THRESHOLD = 128;

function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHexByte = (v: number) => clampByte(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

export function formatRgbLabel(rgb: readonly [number, number, number]): string {
  return `rgb(${clampByte(rgb[0])}, ${clampByte(rgb[1])}, ${clampByte(rgb[2])})`;
}

/**
 * Perceptual weighted RGB distance (redmean approximation, 0..765).
 */
function perceptualRgbDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
  );
}

function clusterBuckets(buckets: ColorBucket[], distanceThreshold: number): MergedCluster[] {
  const clusters: MergedCluster[] = [];

  for (const bucket of buckets) {
    const avgR = bucket.sumR / bucket.count;
    const avgG = bucket.sumG / bucket.count;
    const avgB = bucket.sumB / bucket.count;

    let closestCluster: MergedCluster | null = null;
    let closestDist = Infinity;

    for (const cluster of clusters) {
      const dist = perceptualRgbDistance(avgR, avgG, avgB, cluster.r, cluster.g, cluster.b);
      if (dist < distanceThreshold && dist < closestDist) {
        closestDist = dist;
        closestCluster = cluster;
      }
    }

    if (closestCluster) {
      closestCluster.sumR += bucket.sumR;
      closestCluster.sumG += bucket.sumG;
      closestCluster.sumB += bucket.sumB;
      closestCluster.count += bucket.count;
      closestCluster.r = closestCluster.sumR / closestCluster.count;
      closestCluster.g = closestCluster.sumG / closestCluster.count;
      closestCluster.b = closestCluster.sumB / closestCluster.count;
    } else {
      clusters.push({
        sumR: bucket.sumR,
        sumG: bucket.sumG,
        sumB: bucket.sumB,
        count: bucket.count,
        r: avgR,
        g: avgG,
        b: avgB,
      });
    }
  }

  return clusters.sort((a, b) => b.count - a.count);
}

/**
 * Pure dominant color extractor operating over one or more RGBA pixel buffers.
 * Targets 6 to 8 dominant colors whenever the image composition has sufficient chromatic variety.
 */
export function extractDominantColorsFromRgbaBuffers(
  buffers: readonly Uint8ClampedArray[],
  options?: { minColors?: number; maxColors?: number }
): ExtractedBrandColor[] {
  const minColors = Math.max(1, options?.minColors ?? DEFAULT_MIN_COLORS);
  const maxColors = Math.max(minColors, options?.maxColors ?? DEFAULT_MAX_COLORS);

  const bucketMap = new Map<number, ColorBucket>();
  let totalOpaquePixels = 0;

  for (const data of buffers) {
    const len = data.length;
    for (let i = 0; i + 3 < len; i += 4) {
      const alpha = data[i + 3];
      if (alpha < ALPHA_OPAQUE_THRESHOLD) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // 5-bit per channel quantization (32x32x32 = 32,768 buckets max)
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      const existing = bucketMap.get(key);
      if (existing) {
        existing.sumR += r;
        existing.sumG += g;
        existing.sumB += b;
        existing.count += 1;
      } else {
        bucketMap.set(key, { sumR: r, sumG: g, sumB: b, count: 1 });
      }
      totalOpaquePixels += 1;
    }
  }

  if (totalOpaquePixels === 0 || bucketMap.size === 0) {
    return [];
  }

  const sortedBuckets = Array.from(bucketMap.values()).sort((a, b) => b.count - a.count);

  // Try balanced perceptual threshold first; if fewer than minColors and more buckets exist, refine progressively.
  const thresholds = [68, 48, 32, 18];
  let bestClusters: MergedCluster[] = [];

  for (const threshold of thresholds) {
    const clusters = clusterBuckets(sortedBuckets, threshold);
    bestClusters = clusters;
    if (clusters.length >= minColors) {
      break;
    }
  }

  // Filter out near-zero noise (<0.2%) only when we still keep at least minColors
  const meaningfulClusters = bestClusters.filter(
    (c, idx) => idx < minColors || c.count / totalOpaquePixels >= 0.005
  );

  const selected = meaningfulClusters.slice(0, maxColors);
  const selectedTotal = selected.reduce((acc, c) => acc + c.count, 0) || totalOpaquePixels;

  // Compute percentages relative to the composition and deduplicate exact HEX collisions
  const seenHex = new Set<string>();
  const extracted: ExtractedBrandColor[] = [];

  for (const cluster of selected) {
    const r = clampByte(cluster.r);
    const g = clampByte(cluster.g);
    const b = clampByte(cluster.b);
    const hex = rgbToHex(r, g, b);
    if (seenHex.has(hex)) continue;
    seenHex.add(hex);

    const rawPercent = (cluster.count / selectedTotal) * 100;
    const percentage = Math.max(0.1, Math.round(rawPercent * 10) / 10);

    extracted.push({
      id: `local-color-${extracted.length + 1}-${hex.slice(1)}`,
      hex,
      rgb: [r, g, b],
      percentage,
    });
  }

  return extracted;
}

/**
 * Decodes an uploaded image File onto an offscreen HTML5 Canvas and returns sampled RGBA pixel data.
 * Rejects cleanly with a descriptive Portuguese error if the image is corrupted or unreadable.
 */
export function readImageFileToRgbaBuffer(
  file: File,
  maxDimension: number = DEFAULT_SAMPLE_MAX_DIMENSION
): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;

        if (!naturalWidth || !naturalHeight) {
          cleanup();
          reject(
            new Error(
              `A imagem "${file.name}" não pôde ser decodificada (dimensões inválidas ou arquivo corrompido).`
            )
          );
          return;
        }

        const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
        const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          cleanup();
          reject(new Error('Não foi possível inicializar o contexto Canvas 2D do navegador.'));
          return;
        }

        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
        cleanup();
        resolve(imageData.data);
      } catch {
        cleanup();
        reject(
          new Error(
            `Falha ao ler os pixels de "${file.name}". O arquivo pode estar corrompido ou em formato incompatível.`
          )
        );
      }
    };

    img.onerror = () => {
      cleanup();
      reject(
        new Error(
          `Não foi possível abrir "${file.name}". A imagem está corrompida ou não é uma imagem válida.`
        )
      );
    };

    img.src = objectUrl;
  });
}

/**
 * Extracts 6 to 8 dominant colors locally across 1 to 5 uploaded images via HTML5 Canvas.
 * Reports any corrupted/unreadable images individually without crashing valid images.
 */
export async function extractColorsFromImageFiles(
  files: readonly File[]
): Promise<LocalColorExtractionResult> {
  const buffers: Uint8ClampedArray[] = [];
  const failedFiles: FailedImageExtraction[] = [];

  for (const file of files) {
    try {
      const rgba = await readImageFileToRgbaBuffer(file);
      buffers.push(rgba);
    } catch (err) {
      failedFiles.push({
        name: file.name || 'imagem',
        reason:
          err instanceof Error
            ? err.message
            : `Não foi possível processar a imagem "${file.name}".`,
      });
    }
  }

  const colors =
    buffers.length > 0
      ? extractDominantColorsFromRgbaBuffers(buffers, {
          minColors: DEFAULT_MIN_COLORS,
          maxColors: DEFAULT_MAX_COLORS,
        })
      : [];

  return {
    colors,
    failedFiles,
    validFileCount: buffers.length,
  };
}

export interface ResizedBrandDnaImagePayload {
  name: string;
  mimeType: 'image/jpeg' | 'image/png';
  base64: string;
  width: number;
  height: number;
}

/**
 * Resizes an uploaded image via HTML5 Canvas to at most `maxWidth` pixels wide (default 800px)
 * to optimize the multimodal payload sent to Gemini.
 */
export function resizeImageFileForAi(
  file: File,
  maxWidth: number = 800
): Promise<ResizedBrandDnaImagePayload> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;

        if (!naturalWidth || !naturalHeight) {
          cleanup();
          reject(new Error(`Imagem "${file.name}" inválida para redimensionamento.`));
          return;
        }

        const safeMaxWidth = Math.max(64, Math.min(800, Math.round(maxWidth)));
        const scale = naturalWidth > safeMaxWidth ? safeMaxWidth / naturalWidth : 1;
        const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          reject(new Error('Não foi possível criar o contexto Canvas para redimensionar a imagem.'));
          return;
        }

        const preferPng = file.type === 'image/png' && targetWidth * targetHeight <= 250_000;
        const mimeType: 'image/jpeg' | 'image/png' = preferPng ? 'image/png' : 'image/jpeg';

        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const dataUrl =
          mimeType === 'image/jpeg'
            ? canvas.toDataURL('image/jpeg', 0.82)
            : canvas.toDataURL('image/png');

        const commaIdx = dataUrl.indexOf(',');
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        cleanup();

        if (!base64) {
          reject(new Error(`Falha ao codificar "${file.name}" para análise.`));
          return;
        }

        resolve({
          name: file.name,
          mimeType,
          base64,
          width: targetWidth,
          height: targetHeight,
        });
      } catch {
        cleanup();
        reject(new Error(`Falha ao preparar "${file.name}" para análise com IA.`));
      }
    };

    img.onerror = () => {
      cleanup();
      reject(new Error(`Não foi possível carregar "${file.name}" para redimensionamento.`));
    };

    img.src = objectUrl;
  });
}

