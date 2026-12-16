import QRCode from 'qrcode';
import type { PlatformId } from './carouselLogic';

export type QrCodeCornerPosition = 'bottom-right' | 'bottom-left' | 'top-right';

export interface SlideQrCodeConfig {
  enabled: boolean;
  url: string;
  label?: string;
  position?: QrCodeCornerPosition;
  sizeScale?: number; // 0.85 (P) | 1.0 (M) | 1.25 (G)
  fgColor?: string;
  bgColor?: string;
}

export interface QrStylePreset {
  id: 'classic' | 'gold' | 'obsidian';
  label: string;
  fgColor: string;
  bgColor: string;
}

export const QR_STYLE_PRESETS: QrStylePreset[] = [
  { id: 'classic', label: 'Clássico', fgColor: '#0F172A', bgColor: '#FFFFFF' },
  { id: 'gold', label: 'Ouro', fgColor: '#0F172A', bgColor: '#FDE68A' },
  { id: 'obsidian', label: 'Obsidiana', fgColor: '#F8FAFC', bgColor: '#0F172A' },
];

export const QR_SIZE_PRESETS: Array<{ id: 'sm' | 'md' | 'lg'; label: string; scale: number }> = [
  { id: 'sm', label: 'P', scale: 0.85 },
  { id: 'md', label: 'M', scale: 1.0 },
  { id: 'lg', label: 'G', scale: 1.25 },
];

export const QR_POSITION_OPTIONS: Array<{
  id: QrCodeCornerPosition;
  label: string;
}> = [
  { id: 'bottom-right', label: 'Inf. Dir.' },
  { id: 'bottom-left', label: 'Inf. Esq.' },
  { id: 'top-right', label: 'Sup. Dir.' },
];

/**
 * Normalizes a user-provided QR target string into a clean scannable URL/payload.
 */
export function normalizeQrPayload(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:|wa\.me\/)/i.test(trimmed)) {
    return trimmed.startsWith('wa.me/') ? `https://${trimmed}` : trimmed;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

/**
 * Builds an intelligent default QR destination URL from the briefing handle & platform.
 */
export function buildDefaultQrUrlFromBriefing(
  profileHandle: string,
  platform: PlatformId = 'instagram'
): string {
  const clean = (profileHandle || '').trim();
  if (!clean) return 'https://instagram.com/maestrosdaia';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(clean)) return `https://${clean}`;

  const handle = clean.replace(/^@+/, '').replace(/\s+/g, '');
  if (!handle) return 'https://instagram.com/maestrosdaia';

  switch (platform) {
    case 'linkedin':
      return `https://linkedin.com/in/${handle}`;
    case 'youtube':
      return `https://youtube.com/@${handle}`;
    case 'tiktok':
      return `https://tiktok.com/@${handle}`;
    case 'x_twitter':
      return `https://x.com/${handle}`;
    case 'threads':
      return `https://threads.net/@${handle}`;
    case 'pinterest':
      return `https://pinterest.com/${handle}`;
    case 'facebook':
      return `https://facebook.com/${handle}`;
    default:
      return `https://instagram.com/${handle}`;
  }
}

export function createDefaultSlideQrConfig(
  profileHandle: string,
  platform: PlatformId = 'instagram'
): SlideQrCodeConfig {
  return {
    enabled: true,
    url: buildDefaultQrUrlFromBriefing(profileHandle, platform),
    label: 'ESCANEIE AQUI',
    position: 'bottom-right',
    sizeScale: 1.0,
    fgColor: '#0F172A',
    bgColor: '#FFFFFF',
  };
}

export interface GeneratedQrMatrix {
  size: number;
  data: Uint8Array;
}

/**
 * Generates a real ISO/IEC 18004 QR code module matrix (Error Correction Level M)
 * suitable for direct, vector-sharp HTML5 Canvas rendering and mobile camera scanning.
 */
export function buildQrMatrix(rawValue: string): GeneratedQrMatrix | null {
  const payload = normalizeQrPayload(rawValue);
  if (!payload) return null;
  try {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    return {
      size: qr.modules.size,
      data: qr.modules.data,
    };
  } catch {
    return null;
  }
}
