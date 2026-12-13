import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import {
  getImageFormatSpec,
  type CarouselBriefing,
  type ImageFormatId,
  type PlatformId,
  type SlideItem,
} from './carouselLogic.ts';
import type { TypographySettings } from './typographyLogic.ts';
import type { DesignCopilotPlan } from './designCopilotLogic.ts';

export type ExportFileFormatId = 'png' | 'jpeg' | 'webp' | 'pdf';
export type ExportResolutionScale = 1 | 2;
export type ExportDeliveryMode = 'smart_share' | 'zip_bundle' | 'direct_files';

export interface ExportFileFormatSpec {
  id: ExportFileFormatId;
  label: string;
  shortLabel: string;
  extension: 'png' | 'jpg' | 'webp' | 'pdf';
  mimeType: string;
  quality?: number;
  summary: string;
  recommendedFor: string;
}

export interface SocialShareProfile {
  platformId: PlatformId;
  shortName: string;
  fullName: string;
  category: 'Social Principal' | 'Mensageria & Vídeo' | 'Busca & Descoberta' | 'Web & Microblog';
  recommendedFormat: ImageFormatId;
  alternateFormats: ImageFormatId[];
  recommendedExportType: ExportFileFormatId;
  maxCarouselItems: number;
  nativeCarouselNote: string;
  composerLabel: string;
  publishStepHint: string;
}

export interface RenderedSlideExportAsset {
  slideId: string;
  slideNumber: number;
  filename: string;
  blob: Blob;
  file: File;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

export interface SocialShareExecutionOutcome {
  platformId: PlatformId;
  platformName: string;
  formatId: ImageFormatId;
  exportType: ExportFileFormatId;
  resolutionScale: ExportResolutionScale;
  method: 'native_web_share' | 'pdf_download' | 'zip_download' | 'direct_files_download';
  filesCount: number;
  width: number;
  height: number;
  totalSizeLabel: string;
  captionCopied: boolean;
  composerUrl: string | null;
  composerLabel: string;
  message: string;
}

export const EXPORT_FILE_FORMATS: ExportFileFormatSpec[] = [
  {
    id: 'png',
    label: 'PNG Alta Fidelidade (Lossless)',
    shortLabel: 'PNG HD',
    extension: 'png',
    mimeType: 'image/png',
    summary: 'Zero compressão com perda — tipografia ultra nítida e cores fiéis.',
    recommendedFor: 'Instagram, TikTok, YouTube, Threads e X',
  },
  {
    id: 'jpeg',
    label: 'JPEG Alta Qualidade (95%)',
    shortLabel: 'JPEG 95%',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    quality: 0.95,
    summary: 'Alta fidelidade fotográfica com arquivo leve e compatibilidade universal.',
    recommendedFor: 'WhatsApp, Facebook, Instagram e Pinterest',
  },
  {
    id: 'webp',
    label: 'WebP HD Otimizado (92%)',
    shortLabel: 'WebP HD',
    extension: 'webp',
    mimeType: 'image/webp',
    quality: 0.92,
    summary: 'Compressão moderna de alta definição com carregamento instantâneo na web.',
    recommendedFor: 'Google Discover, Sites, Blogs e Web Stories',
  },
  {
    id: 'pdf',
    label: 'PDF Carrossel Multi-Página',
    shortLabel: 'PDF Carrossel',
    extension: 'pdf',
    mimeType: 'application/pdf',
    quality: 0.95,
    summary: 'Documento único deslizando slide a slide sem bordas brancas.',
    recommendedFor: 'LinkedIn (Carrossel Nativo), WhatsApp Docs e Apresentações',
  },
];

export const SOCIAL_SHARE_PROFILES: SocialShareProfile[] = [
  {
    platformId: 'instagram',
    shortName: 'Instagram',
    fullName: 'Instagram (Feed Carrossel & Stories)',
    category: 'Social Principal',
    recommendedFormat: 'feed_portrait',
    alternateFormats: ['stories_vertical', 'square'],
    recommendedExportType: 'png',
    maxCarouselItems: 20,
    nativeCarouselNote: 'Carrossel Feed 4:5 (1080×1350) ou sequência 9:16 nos Stories',
    composerLabel: 'Abrir Instagram',
    publishStepHint: 'Selecione todos os slides na ordem (01 a N) e cole a legenda copiada.',
  },
  {
    platformId: 'whatsapp',
    shortName: 'WhatsApp',
    fullName: 'WhatsApp (Status, Canais & Grupos)',
    category: 'Mensageria & Vídeo',
    recommendedFormat: 'stories_vertical',
    alternateFormats: ['square', 'feed_portrait'],
    recommendedExportType: 'jpeg',
    maxCarouselItems: 30,
    nativeCarouselNote: 'Sequência vertical 9:16 para Status/Canais ou 1:1 para Grupos VIP',
    composerLabel: 'Abrir WhatsApp',
    publishStepHint: 'No celular envia todas as imagens juntas; no computador anexe a pasta ou o PDF.',
  },
  {
    platformId: 'linkedin',
    shortName: 'LinkedIn',
    fullName: 'LinkedIn (Documento Carrossel PDF)',
    category: 'Social Principal',
    recommendedFormat: 'feed_portrait',
    alternateFormats: ['square', 'google_site_wide'],
    recommendedExportType: 'pdf',
    maxCarouselItems: 15,
    nativeCarouselNote: 'Carrossel nativo do LinkedIn é publicado via Documento PDF multi-página (4:5)',
    composerLabel: 'Abrir LinkedIn',
    publishStepHint: 'Clique em "Adicionar um documento" no LinkedIn, envie o PDF único e cole a legenda.',
  },
  {
    platformId: 'tiktok',
    shortName: 'TikTok',
    fullName: 'TikTok (Photo Mode Carrossel)',
    category: 'Mensageria & Vídeo',
    recommendedFormat: 'stories_vertical',
    alternateFormats: ['feed_portrait'],
    recommendedExportType: 'png',
    maxCarouselItems: 35,
    nativeCarouselNote: 'Photo Mode vertical 9:16 (1080×1920) com slides em alta definição',
    composerLabel: 'Abrir TikTok Upload',
    publishStepHint: 'Envie todas as imagens no modo Foto (Carrossel) e cole a legenda com hashtags.',
  },
  {
    platformId: 'pinterest',
    shortName: 'Pinterest',
    fullName: 'Pinterest (Pins & Idea Pins)',
    category: 'Busca & Descoberta',
    recommendedFormat: 'pinterest_pin',
    alternateFormats: ['stories_vertical', 'feed_portrait'],
    recommendedExportType: 'jpeg',
    maxCarouselItems: 20,
    nativeCarouselNote: 'Pin vertical 2:3 (1000×1500) otimizado para busca visual e salvamentos',
    composerLabel: 'Criar Pin no Pinterest',
    publishStepHint: 'Carregue os slides no criador de Idea Pin ou Pin múltiplo e cole a descrição.',
  },
  {
    platformId: 'facebook',
    shortName: 'Facebook',
    fullName: 'Facebook (Feed, Páginas & Grupos)',
    category: 'Social Principal',
    recommendedFormat: 'feed_portrait',
    alternateFormats: ['square', 'stories_vertical'],
    recommendedExportType: 'jpeg',
    maxCarouselItems: 10,
    nativeCarouselNote: 'Sequência 4:5 (1080×1350) ou 1:1 para álbuns de páginas e grupos',
    composerLabel: 'Abrir Facebook',
    publishStepHint: 'Anexe todas as imagens juntas na publicação e cole a legenda copiada.',
  },
  {
    platformId: 'threads',
    shortName: 'Threads',
    fullName: 'Threads (Carrossel Visual)',
    category: 'Web & Microblog',
    recommendedFormat: 'feed_portrait',
    alternateFormats: ['square'],
    recommendedExportType: 'png',
    maxCarouselItems: 20,
    nativeCarouselNote: 'Carrossel deslizável de até 20 imagens 4:5 nativas no Threads',
    composerLabel: 'Abrir Threads',
    publishStepHint: 'Anexe os slides em sequência no novo tópico com o texto já pronto.',
  },
  {
    platformId: 'x_twitter',
    shortName: 'X / Twitter',
    fullName: 'X / Twitter (Thread & Cards)',
    category: 'Web & Microblog',
    recommendedFormat: 'google_discover_landscape',
    alternateFormats: ['google_site_wide', 'square'],
    recommendedExportType: 'png',
    maxCarouselItems: 4,
    nativeCarouselNote: 'Cards horizontais 1.91:1 (1200×628) exibidos sem cortes na timeline',
    composerLabel: 'Abrir X / Twitter',
    publishStepHint: 'Anexe até 4 imagens por post na thread (ou publique em sequência) com o texto pronto.',
  },
  {
    platformId: 'youtube',
    shortName: 'YouTube',
    fullName: 'YouTube (Comunidade, Capas & Shorts)',
    category: 'Mensageria & Vídeo',
    recommendedFormat: 'google_site_wide',
    alternateFormats: ['stories_vertical', 'square'],
    recommendedExportType: 'png',
    maxCarouselItems: 5,
    nativeCarouselNote: 'Lâminas 16:9 (1920×1080) ou 1:1 para posts de imagem na aba Comunidade',
    composerLabel: 'Abrir YouTube Studio',
    publishStepHint: 'Na aba Postagens/Comunidade, anexe até 5 slides em ordem e cole a legenda.',
  },
  {
    platformId: 'google',
    shortName: 'Google',
    fullName: 'Google (Discover, Ads & Meu Negócio)',
    category: 'Busca & Descoberta',
    recommendedFormat: 'google_discover_landscape',
    alternateFormats: ['google_site_wide', 'square'],
    recommendedExportType: 'webp',
    maxCarouselItems: 10,
    nativeCarouselNote: 'Formato 1.91:1 (1200×628) em WebP/JPEG HD pronto para Discover e Perfil da Empresa',
    composerLabel: 'Abrir Google Perfil',
    publishStepHint: 'Publique na atualização do Google Perfil da Empresa ou campanhas Performance Max.',
  },
  {
    platformId: 'website',
    shortName: 'Sites & Blogs',
    fullName: 'Sites, Blogs & Web Stories',
    category: 'Web & Microblog',
    recommendedFormat: 'google_site_wide',
    alternateFormats: ['stories_vertical', 'google_discover_landscape'],
    recommendedExportType: 'webp',
    maxCarouselItems: 20,
    nativeCarouselNote: 'WebP HD leve (16:9 ou 9:16 Web Stories) + opção de PDF para download',
    composerLabel: 'Copiar Legenda + SEO',
    publishStepHint: 'Suba os arquivos WebP/PNG direto no seu CMS mantendo o carregamento ultrarrápido.',
  },
];

export function getExportFormatSpec(id: ExportFileFormatId): ExportFileFormatSpec {
  return EXPORT_FILE_FORMATS.find((f) => f.id === id) || EXPORT_FILE_FORMATS[0];
}

export function getSocialShareProfile(platformId: PlatformId): SocialShareProfile {
  return (
    SOCIAL_SHARE_PROFILES.find((p) => p.platformId === platformId) || SOCIAL_SHARE_PROFILES[0]
  );
}

export function buildFullCaptionText(caption: string, hashtags: string[]): string {
  const cleanCaption = (caption || '').trim();
  const cleanTags = (hashtags || []).map((t) => t.trim()).filter(Boolean).join(' ');
  if (cleanCaption && cleanTags) {
    return `${cleanCaption}\n\n${cleanTags}`;
  }
  return cleanCaption || cleanTags;
}

export function formatFileSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function slugifySafe(value: string, maxLength = 34): string {
  return (value || 'carrossel')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength) || 'carrossel';
}

export function buildSmartExportFilename(
  theme: string,
  platformId: PlatformId,
  formatId: ImageFormatId,
  extension: 'png' | 'jpg' | 'webp' | 'pdf' | 'zip',
  slideNumber?: number
): string {
  const slug = slugifySafe(theme);
  const ratioSlug = getImageFormatSpec(formatId)
    .ratioLabel.split('·')[0]
    .trim()
    .replace(/[^0-9a-z]+/gi, 'x');
  if (typeof slideNumber === 'number') {
    const padded = String(slideNumber).padStart(2, '0');
    return `${slug}-${platformId}-${ratioSlug}-slide-${padded}.${extension}`;
  }
  return `${slug}-${platformId}-${ratioSlug}-completo.${extension}`;
}

export function buildSocialComposerUrl(platformId: PlatformId, fullText: string): string | null {
  const shortText = fullText.slice(0, 260);
  const encodedShort = encodeURIComponent(shortText);
  const encodedFull = encodeURIComponent(fullText.slice(0, 1400));

  switch (platformId) {
    case 'whatsapp':
      return `https://api.whatsapp.com/send?text=${encodedFull}`;
    case 'x_twitter':
      return `https://twitter.com/intent/tweet?text=${encodedShort}`;
    case 'threads':
      return `https://www.threads.net/intent/post?text=${encodeURIComponent(fullText.slice(0, 480))}`;
    case 'linkedin':
      return 'https://www.linkedin.com/feed/?shareActive=true';
    case 'instagram':
      return 'https://www.instagram.com/';
    case 'tiktok':
      return 'https://www.tiktok.com/upload';
    case 'pinterest':
      return 'https://www.pinterest.com/pin-creation-tool/';
    case 'facebook':
      return 'https://www.facebook.com/';
    case 'youtube':
      return 'https://studio.youtube.com/';
    case 'google':
      return 'https://business.google.com/';
    case 'website':
      return null;
  }
}

export function supportsNativeMultiFileShare(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Falha ao codificar imagem no formato ${mimeType}.`));
        }
      },
      mimeType,
      quality
    );
  });
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Renders 1 or ALL carousel slides off-screen in the exact target social network dimensions,
 * pixel resolution (1x Studio or 2x Ultra HD), and target image format (PNG / JPEG / WebP).
 */
export async function renderCarouselSlidesForExport(params: {
  slides: SlideItem[];
  totalSlides: number;
  briefing: CarouselBriefing;
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  platformId: PlatformId;
  formatId: ImageFormatId;
  exportType: ExportFileFormatId;
  resolutionScale: ExportResolutionScale;
  onProgress?: (current: number, total: number) => void;
}): Promise<RenderedSlideExportAsset[]> {
  const { renderSlideToCanvas } = await import('./slideCanvasEngine');
  const formatSpec = getExportFormatSpec(params.exportType);
  // For PDF we embed high-fidelity 95% JPEG frames so PDF file size stays fast & crisp for LinkedIn/WhatsApp
  const imageMime = params.exportType === 'pdf' ? 'image/jpeg' : formatSpec.mimeType;
  const imageExt = params.exportType === 'pdf' ? 'jpg' : formatSpec.extension;
  const imageQuality = params.exportType === 'pdf' ? 0.95 : formatSpec.quality;

  const canvas = document.createElement('canvas');
  const assets: RenderedSlideExportAsset[] = [];

  for (let i = 0; i < params.slides.length; i++) {
    const slide = params.slides[i];
    const { width, height } = await renderSlideToCanvas(canvas, {
      slide,
      totalSlides: params.totalSlides,
      briefing: params.briefing,
      typography: params.typography,
      designPlan: params.designPlan,
      formatOverride: params.formatId,
      resolutionScale: params.resolutionScale,
    });

    const blob = await canvasToBlob(canvas, imageMime, imageQuality);
    const dataUrl = canvas.toDataURL(imageMime, imageQuality);
    const filename = buildSmartExportFilename(
      params.briefing.theme,
      params.platformId,
      params.formatId,
      imageExt,
      slide.slideNumber
    );
    const file = new File([blob], filename, { type: imageMime });

    assets.push({
      slideId: slide.id,
      slideNumber: slide.slideNumber,
      filename,
      blob,
      file,
      dataUrl,
      width,
      height,
      sizeBytes: blob.size,
      mimeType: imageMime,
    });

    if (params.onProgress) {
      params.onProgress(i + 1, params.slides.length);
    }
  }

  return assets;
}

/**
 * Generates a full-bleed multi-page PDF carousel document with exact aspect ratio
 * (ideal for LinkedIn native swipeable PDF carousels, WhatsApp Docs, and client presentations).
 */
export function buildCarouselPdfBlob(assets: RenderedSlideExportAsset[]): Blob {
  if (assets.length === 0) {
    throw new Error('Nenhum slide disponível para gerar o PDF.');
  }

  const first = assets[0];
  const orientation = first.width >= first.height ? 'landscape' : 'portrait';
  // Use pixel units at exact slide aspect ratio (scaled to clean PDF page points)
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [first.width, first.height],
    hotfixes: ['px_scaling'],
    compress: true,
  });

  assets.forEach((asset, idx) => {
    if (idx > 0) {
      const pageOrientation = asset.width >= asset.height ? 'landscape' : 'portrait';
      pdf.addPage([asset.width, asset.height], pageOrientation);
    }
    const imgType = asset.mimeType === 'image/png' ? 'PNG' : 'JPEG';
    pdf.addImage(asset.dataUrl, imgType, 0, 0, asset.width, asset.height, undefined, 'FAST');
  });

  return pdf.output('blob');
}

/**
 * Packages all rendered slides + caption + network publication guide into a ready-to-publish .ZIP archive.
 */
export async function buildCarouselZipBlob(params: {
  assets: RenderedSlideExportAsset[];
  platformId: PlatformId;
  formatId: ImageFormatId;
  exportType: ExportFileFormatId;
  title: string;
  caption: string;
  hashtags: string[];
}): Promise<Blob> {
  const zip = new JSZip();
  const profile = getSocialShareProfile(params.platformId);
  const formatSpec = getImageFormatSpec(params.formatId);
  const folderName = `carrossel-${params.platformId}-${formatSpec.ratioLabel.split('·')[0].trim().replace(/[^0-9a-z]+/gi, 'x')}`;
  const folder = zip.folder(folderName) || zip;

  for (const asset of params.assets) {
    folder.file(asset.filename, asset.blob);
  }

  const fullCaption = buildFullCaptionText(params.caption, params.hashtags);
  const guideText = [
    `CARROSSEL IA — MAESTROS DA IA`,
    `Rede Social Alvo: ${profile.fullName}`,
    `Formato Adaptado: ${formatSpec.name} (${formatSpec.ratioLabel})`,
    `Qualidade de Exportação: ${getExportFormatSpec(params.exportType).label}`,
    `Total de Slides: ${params.assets.length}`,
    ``,
    `COMO PUBLICAR EM ${profile.shortName.toUpperCase()}:`,
    profile.publishStepHint,
    ``,
    `--- LEGENDA + HASHTAGS PRONTAS ---`,
    fullCaption,
  ].join('\n');

  folder.file(`legenda-e-guia-${params.platformId}.txt`, guideText);

  return zip.generateAsync({ type: 'blob' });
}

/**
 * Copies caption + hashtags safely to the clipboard without throwing on restricted permissions.
 */
async function tryCopyCaption(fullText: string): Promise<boolean> {
  if (!fullText || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(fullText);
    return true;
  } catch {
    return false;
  }
}

/**
 * Intelligent one-click Social Share & Multi-Format Carousel Export orchestrator.
 * Automatically adapts dimensions to the target social network, copies the caption,
 * triggers native multi-file OS sharing (Web Share API Level 2) when supported,
 * and falls back cleanly to exact-format PDF / ZIP / high-fidelity batch image downloads.
 */
export async function executeSmartSocialShareOrExport(params: {
  slides: SlideItem[];
  totalSlides: number;
  briefing: CarouselBriefing;
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  title: string;
  caption: string;
  hashtags: string[];
  platformId: PlatformId;
  formatId: ImageFormatId;
  exportType: ExportFileFormatId;
  resolutionScale: ExportResolutionScale;
  deliveryMode: ExportDeliveryMode;
  onProgress?: (current: number, total: number) => void;
}): Promise<SocialShareExecutionOutcome> {
  const profile = getSocialShareProfile(params.platformId);
  const fullCaption = buildFullCaptionText(params.caption, params.hashtags);
  const composerUrl = buildSocialComposerUrl(params.platformId, fullCaption);
  const captionCopied = await tryCopyCaption(fullCaption);

  const assets = await renderCarouselSlidesForExport({
    slides: params.slides,
    totalSlides: params.totalSlides,
    briefing: params.briefing,
    typography: params.typography,
    designPlan: params.designPlan,
    platformId: params.platformId,
    formatId: params.formatId,
    exportType: params.exportType,
    resolutionScale: params.resolutionScale,
    onProgress: params.onProgress,
  });

  const first = assets[0];
  const width = first?.width || getImageFormatSpec(params.formatId).width;
  const height = first?.height || getImageFormatSpec(params.formatId).height;
  const formatSpec = getExportFormatSpec(params.exportType);

  // Build files to share/download
  let filesToShare: File[] = assets.map((a) => a.file);
  let pdfBlob: Blob | null = null;
  let pdfFilename = '';

  if (params.exportType === 'pdf') {
    pdfBlob = buildCarouselPdfBlob(assets);
    pdfFilename = buildSmartExportFilename(
      params.briefing.theme,
      params.platformId,
      params.formatId,
      'pdf',
      assets.length === 1 ? assets[0].slideNumber : undefined
    );
    filesToShare = [new File([pdfBlob], pdfFilename, { type: 'application/pdf' })];
  }

  const totalBytes = filesToShare.reduce((acc, f) => acc + f.size, 0);
  const totalSizeLabel = formatFileSizeLabel(totalBytes);

  // 1. Smart Share: attempt native OS multi-file share (Web Share API Level 2) first
  if (params.deliveryMode === 'smart_share' && supportsNativeMultiFileShare()) {
    try {
      const shareData: ShareData = {
        title: params.title || params.briefing.theme,
        text: fullCaption.slice(0, 1200),
        files: filesToShare,
      };
      if (navigator.canShare(shareData)) {
        await navigator.share(shareData);
        return {
          platformId: params.platformId,
          platformName: profile.shortName,
          formatId: params.formatId,
          exportType: params.exportType,
          resolutionScale: params.resolutionScale,
          method: 'native_web_share',
          filesCount: filesToShare.length,
          width,
          height,
          totalSizeLabel,
          captionCopied,
          composerUrl,
          composerLabel: profile.composerLabel,
          message: `Compartilhamento direto enviado para ${profile.shortName} (${filesToShare.length} ${filesToShare.length === 1 ? 'arquivo' : 'slides'} em ${formatSpec.shortLabel} · ${width}×${height}px)!`,
        };
      }
    } catch (err: any) {
      // If user explicitly dismissed the native OS share sheet, do not force an unexpected download
      if (err?.name === 'AbortError') {
        return {
          platformId: params.platformId,
          platformName: profile.shortName,
          formatId: params.formatId,
          exportType: params.exportType,
          resolutionScale: params.resolutionScale,
          method: 'native_web_share',
          filesCount: filesToShare.length,
          width,
          height,
          totalSizeLabel,
          captionCopied,
          composerUrl,
          composerLabel: profile.composerLabel,
          message: `Compartilhamento nativo cancelado. Legenda${captionCopied ? ' copiada' : ''} e pronta para tentar novamente ou baixar o pacote.`,
        };
      }
      // Otherwise (e.g., NotAllowedError inside sandboxed iframe or unsupported file type) fall through cleanly to smart download
    }
  }

  // 2. Multi-page PDF export (single file ready for LinkedIn / WhatsApp Docs / Presentation)
  if (params.exportType === 'pdf' && pdfBlob) {
    triggerBrowserDownload(pdfBlob, pdfFilename);
    return {
      platformId: params.platformId,
      platformName: profile.shortName,
      formatId: params.formatId,
      exportType: params.exportType,
      resolutionScale: params.resolutionScale,
      method: 'pdf_download',
      filesCount: assets.length,
      width,
      height,
      totalSizeLabel,
      captionCopied,
      composerUrl,
      composerLabel: profile.composerLabel,
      message: `PDF Carrossel de ${assets.length} ${assets.length === 1 ? 'página' : 'páginas'} (${width}×${height}px · ${totalSizeLabel}) exportado para ${profile.shortName}${captionCopied ? ' e legenda copiada!' : '!'}`,
    };
  }

  // 3. Direct individual slide or direct batch image downloads
  if (params.deliveryMode === 'direct_files' || assets.length === 1) {
    for (let i = 0; i < assets.length; i++) {
      const asset = assets[i];
      if (i > 0) {
        await new Promise((r) => setTimeout(r, 140));
      }
      triggerBrowserDownload(asset.blob, asset.filename);
    }
    return {
      platformId: params.platformId,
      platformName: profile.shortName,
      formatId: params.formatId,
      exportType: params.exportType,
      resolutionScale: params.resolutionScale,
      method: 'direct_files_download',
      filesCount: assets.length,
      width,
      height,
      totalSizeLabel,
      captionCopied,
      composerUrl,
      composerLabel: profile.composerLabel,
      message:
        assets.length === 1
          ? `Slide ${assets[0].slideNumber} exportado em ${formatSpec.shortLabel} (${width}×${height}px · ${totalSizeLabel}) para ${profile.shortName}!`
          : `Todos os ${assets.length} slides exportados em ${formatSpec.shortLabel} (${width}×${height}px · ${totalSizeLabel}) para ${profile.shortName}${captionCopied ? ' + legenda copiada!' : '!'}`,
    };
  }

  // 4. Smart ZIP package (all slides adapted to the exact target social network + ready caption & guide)
  const zipBlob = await buildCarouselZipBlob({
    assets,
    platformId: params.platformId,
    formatId: params.formatId,
    exportType: params.exportType,
    title: params.title,
    caption: params.caption,
    hashtags: params.hashtags,
  });
  const zipFilename = buildSmartExportFilename(
    params.briefing.theme,
    params.platformId,
    params.formatId,
    'zip'
  );
  triggerBrowserDownload(zipBlob, zipFilename);

  return {
    platformId: params.platformId,
    platformName: profile.shortName,
    formatId: params.formatId,
    exportType: params.exportType,
    resolutionScale: params.resolutionScale,
    method: 'zip_download',
    filesCount: assets.length,
    width,
    height,
    totalSizeLabel: formatFileSizeLabel(zipBlob.size),
    captionCopied,
    composerUrl,
    composerLabel: profile.composerLabel,
    message: `Pacote completo de ${profile.shortName} baixado (${assets.length} slides em ${formatSpec.shortLabel} · ${width}×${height}px + legenda)${captionCopied ? ' e legenda copiada!' : '!'}`,
  };
}
