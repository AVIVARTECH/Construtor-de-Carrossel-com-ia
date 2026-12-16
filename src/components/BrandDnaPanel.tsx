import React, { useState, useRef, useEffect } from 'react';
import {
  Dna,
  ChevronDown,
  ChevronUp,
  Link2,
  Upload,
  X,
  AlertCircle,
  Info,
  Copy,
  Check,
  Loader2,
  RotateCcw,
  Trash2,
  Sparkles,
  AlertTriangle,
  Plus,
  Undo2,
  CheckCircle2,
  Palette,
  Bookmark,
  Download,
  FileUp,
  Pencil,
} from 'lucide-react';
import {
  BRAND_DNA_MAX_IMAGES,
  formatFileSize,
  validateBrandDnaFiles,
  validateBrandDnaUrl,
} from '../utils/brandDnaValidation';
import {
  extractDominantColorsFromRgbaBuffers,
  formatRgbLabel,
  hexToRgb,
  readImageFileToRgbaBuffer,
  resizeImageFileForAi,
  type ExtractedBrandColor,
  type ResizedBrandDnaImagePayload,
} from '../utils/brandDnaColorExtractor';
import {
  mergeBrandDnaWithLocalColors,
  normalizeBrandDnaPayload,
  type BrandColorOrigin,
  type BrandColorRole,
  type BrandDnaProfile,
} from '../utils/brandDnaSchema';
import type { BrandDnaWcagAlert } from '../utils/brandDnaApplication';
import {
  parseBrandDnaImportJson,
  serializeBrandDnaExport,
  type SavedBrandDnaRecord,
} from '../utils/brandDnaStorage';
import { apiFetch, safeParseResponseJson } from '../utils/apiClient';

interface UploadedReferenceImage {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
  rgbaBuffer: Uint8ClampedArray;
}

export interface BrandDnaPanelProps {
  activePaletteId?: string;
  appliedPaletteName?: string | null;
  appliedContrastRatio?: number | null;
  hasRollbackSnapshot?: boolean;
  wcagAlert?: BrandDnaWcagAlert | null;
  savedBrands?: SavedBrandDnaRecord[];
  onApplyToArt?: (dna: BrandDnaProfile) => void;
  onRollbackColors?: () => void;
  onAutoFixContrast?: () => void;
  onSaveBrand?: (
    dna: BrandDnaProfile,
    options?: { existingId?: string; sourceUrl?: string }
  ) => Promise<SavedBrandDnaRecord | null> | SavedBrandDnaRecord | null;
  onDeleteBrand?: (brandId: string) => void;
  onImportBrands?: (brands: SavedBrandDnaRecord[]) => number;
}

const ROLE_OPTIONS: Array<{ value: BrandColorRole; label: string }> = [
  { value: 'primaria', label: 'Primária' },
  { value: 'secundaria', label: 'Secundária' },
  { value: 'fundo', label: 'Fundo' },
  { value: 'texto', label: 'Texto' },
  { value: 'destaque', label: 'Destaque' },
];

const ORIGIN_LABELS: Record<BrandColorOrigin, string> = {
  imagem: 'Imagem',
  site: 'Site',
  inferido: 'Inferido',
};

async function copyHexToClipboard(hex: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(hex);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe contexts
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = hex;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function triggerJsonDownload(filename: string, jsonContent: string): void {
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const BrandDnaPanel: React.FC<BrandDnaPanelProps> = ({
  activePaletteId = '',
  appliedPaletteName = null,
  appliedContrastRatio = null,
  hasRollbackSnapshot = false,
  wcagAlert = null,
  savedBrands = [],
  onApplyToArt,
  onRollbackColors,
  onAutoFixContrast,
  onSaveBrand,
  onDeleteBrand,
  onImportBrands,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [brandUrl, setBrandUrl] = useState<string>('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [images, setImages] = useState<UploadedReferenceImage[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [extractedColors, setExtractedColors] = useState<ExtractedBrandColor[]>([]);
  const [isExtractingColors, setIsExtractingColors] = useState<boolean>(false);
  const [hasEditedColors, setHasEditedColors] = useState<boolean>(false);
  const [copiedColorId, setCopiedColorId] = useState<string | null>(null);

  // Etapa 3 & 4: AI Brand DNA Analysis & Editable Review state
  const [isAnalyzingDna, setIsAnalyzingDna] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [urlFetchWarning, setUrlFetchWarning] = useState<string | null>(null);
  const [analyzedDna, setAnalyzedDna] = useState<BrandDnaProfile | null>(null);
  const [hexDrafts, setHexDrafts] = useState<Record<number, string>>({});
  const [analysisMeta, setAnalysisMeta] = useState<{
    analyzedImageCount: number;
    analyzedUrl: boolean;
  } | null>(null);

  // Etapa 5: Saved Brands editing & JSON import/export feedback
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [storageFeedback, setStorageFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importJsonInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const imagesRef = useRef<UploadedReferenceImage[]>([]);
  imagesRef.current = images;

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => {
        URL.revokeObjectURL(img.previewUrl);
      });
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const recomputeDominantColors = (nextImages: readonly UploadedReferenceImage[]) => {
    if (nextImages.length === 0) {
      setExtractedColors([]);
      setHasEditedColors(false);
      return [];
    }
    const buffers = nextImages.map((img) => img.rgbaBuffer);
    const colors = extractDominantColorsFromRgbaBuffers(buffers, {
      minColors: 6,
      maxColors: 8,
    });
    setExtractedColors(colors);
    setHasEditedColors(false);
    return colors;
  };

  const handleUrlChange = (value: string) => {
    setBrandUrl(value);
    if (urlError) {
      const check = validateBrandDnaUrl(value);
      setUrlError(check.error);
    }
    if (analysisError) setAnalysisError(null);
    if (urlFetchWarning) setUrlFetchWarning(null);
  };

  const handleFilesSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    event.target.value = '';

    const validation = validateBrandDnaFiles(incoming, images.length);
    const nextErrors = [...validation.errors];

    if (validation.validIndices.length === 0) {
      setUploadErrors(nextErrors);
      return;
    }

    setIsExtractingColors(true);
    setAnalysisError(null);

    const decodedImages: UploadedReferenceImage[] = [];

    for (const idx of validation.validIndices) {
      const file = incoming[idx];
      try {
        const rgbaBuffer = await readImageFileToRgbaBuffer(file);
        decodedImages.push({
          id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          size: file.size,
          previewUrl: URL.createObjectURL(file),
          rgbaBuffer,
        });
      } catch (err) {
        nextErrors.push(
          err instanceof Error
            ? err.message
            : `Não foi possível ler a imagem "${file.name}". O arquivo pode estar corrompido.`
        );
      }
    }

    setUploadErrors(nextErrors);

    if (decodedImages.length > 0) {
      const updatedList = [...imagesRef.current, ...decodedImages];
      setImages(updatedList);
      const colors = recomputeDominantColors(updatedList);
      if (colors.length === 0) {
        setUploadErrors((prev) => [
          ...prev,
          'Não foram encontrados pixels opacos suficientes nas imagens enviadas para medir cores.',
        ]);
      }
    }

    setIsExtractingColors(false);
  };

  const handleRemoveImage = (imageId: string) => {
    const target = images.find((item) => item.id === imageId);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    const remaining = images.filter((item) => item.id !== imageId);
    setImages(remaining);
    setUploadErrors([]);
    recomputeDominantColors(remaining);
  };

  const handleEditColorHex = (colorId: string, nextHexRaw: string) => {
    const rgb = hexToRgb(nextHexRaw);
    if (!rgb) return;
    const normalizedHex = nextHexRaw.trim().toUpperCase();

    setExtractedColors((prev) =>
      prev.map((color) =>
        color.id === colorId
          ? { ...color, hex: normalizedHex, rgb }
          : color
      )
    );
    setHasEditedColors(true);
  };

  const handleRemoveColor = (colorId: string) => {
    setExtractedColors((prev) => prev.filter((color) => color.id !== colorId));
    setHasEditedColors(true);
  };

  const handleCopyHex = async (colorKey: string, hex: string) => {
    const copied = await copyHexToClipboard(hex);
    if (!copied) return;

    setCopiedColorId(colorKey);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedColorId(null);
    }, 1500);
  };

  const handleResetExtractedColors = () => {
    recomputeDominantColors(images);
  };

  const handleCaptureDna = async () => {
    const urlCheck = validateBrandDnaUrl(brandUrl);
    if (!urlCheck.valid) {
      setUrlError(urlCheck.error);
      setAnalysisError(null);
      return;
    }

    setUrlError(null);
    setAnalysisError(null);
    setUrlFetchWarning(null);
    setStorageFeedback(null);

    if (!urlCheck.normalizedUrl && images.length === 0) {
      setAnalysisError(
        'Informe a URL do site ou envie de 1 a 5 imagens de referência antes de capturar o DNA.'
      );
      return;
    }

    setIsAnalyzingDna(true);

    try {
      const resizedImages: ResizedBrandDnaImagePayload[] = [];
      for (const img of images) {
        const resized = await resizeImageFileForAi(img.file, 800);
        resizedImages.push(resized);
      }

      const response = await apiFetch('/api/brand-dna/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: urlCheck.normalizedUrl || undefined,
          images: resizedImages,
          localColors: extractedColors,
        }),
      });

      const payload = await safeParseResponseJson<{
        brandDna?: BrandDnaProfile;
        urlFetchWarning?: string | null;
        analyzedImageCount?: number;
        analyzedUrl?: boolean;
        error?: string;
        code?: string;
      }>(response);

      if (payload?.urlFetchWarning) {
        setUrlFetchWarning(payload.urlFetchWarning);
      }

      if (!response.ok || !payload?.brandDna) {
        setAnalysisError(
          payload?.error ||
            'Não foi possível concluir a análise do DNA da marca agora. Tente novamente.'
        );
        return;
      }

      const normalized = normalizeBrandDnaPayload(payload.brandDna);
      const merged = mergeBrandDnaWithLocalColors(normalized, extractedColors);

      setAnalyzedDna(merged);
      setEditingBrandId(null);
      setHexDrafts({});
      setAnalysisMeta({
        analyzedImageCount: payload.analyzedImageCount ?? resizedImages.length,
        analyzedUrl: Boolean(payload.analyzedUrl),
      });
    } catch {
      setAnalysisError(
        'Falha de comunicação ao analisar o DNA da marca. Verifique sua conexão e tente novamente.'
      );
    } finally {
      setIsAnalyzingDna(false);
    }
  };

  // Etapa 4: Editable DNA field mutators
  const updateDnaColorHex = (index: number, nextHexRaw: string) => {
    const rgb = hexToRgb(nextHexRaw);
    if (!rgb) return;
    const hex = nextHexRaw.trim().toUpperCase();
    setAnalyzedDna((prev) => {
      if (!prev) return prev;
      const cores = prev.cores.map((c, idx) => (idx === index ? { ...c, hex, rgb } : c));
      return { ...prev, cores };
    });
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[index];
      return next;
    });
  };

  const updateDnaColorRole = (index: number, papel: BrandColorRole) => {
    setAnalyzedDna((prev) => {
      if (!prev) return prev;
      const cores = prev.cores.map((c, idx) => (idx === index ? { ...c, papel } : c));
      return { ...prev, cores };
    });
  };

  const removeDnaColor = (index: number) => {
    setAnalyzedDna((prev) => {
      if (!prev) return prev;
      return { ...prev, cores: prev.cores.filter((_, idx) => idx !== index) };
    });
    setHexDrafts({});
  };

  const addDnaColor = () => {
    setAnalyzedDna((prev) => {
      if (!prev || prev.cores.length >= 8) return prev;
      return {
        ...prev,
        cores: [
          ...prev.cores,
          { hex: '#F59E0B', rgb: [245, 158, 11], papel: 'destaque', origem: 'inferido' },
        ],
      };
    });
  };

  const handleApplyCurrentDna = () => {
    if (!analyzedDna || !onApplyToArt) return;
    onApplyToArt(analyzedDna);
  };

  // Etapa 5: Save, Edit, Delete, Export & Import JSON handlers
  const handleSaveCurrentBrand = async (saveAsNew = false) => {
    if (!analyzedDna || !onSaveBrand) return;
    const saved = await onSaveBrand(analyzedDna, {
      existingId: saveAsNew ? undefined : editingBrandId || undefined,
      sourceUrl: brandUrl.trim() || undefined,
    });
    if (saved) {
      setEditingBrandId(saved.id);
      setStorageFeedback({
        type: 'success',
        message: saveAsNew || !editingBrandId
          ? `Marca "${saved.name}" salva no armazenamento local!`
          : `Marca "${saved.name}" atualizada com sucesso!`,
      });
    }
  };

  const handleLoadSavedBrandForEdit = (brand: SavedBrandDnaRecord) => {
    setAnalyzedDna(normalizeBrandDnaPayload(brand.dna));
    setEditingBrandId(brand.id);
    if (brand.sourceUrl) {
      setBrandUrl(brand.sourceUrl);
    }
    setHexDrafts({});
    setAnalysisMeta(null);
    setStorageFeedback({
      type: 'success',
      message: `Editando a marca salva "${brand.name}". Salve ou aplique à Arte quando concluir.`,
    });
  };

  const handleDeleteSavedBrandClick = (brand: SavedBrandDnaRecord) => {
    if (!onDeleteBrand) return;
    onDeleteBrand(brand.id);
    if (editingBrandId === brand.id) {
      setEditingBrandId(null);
    }
    setStorageFeedback({
      type: 'success',
      message: `Marca "${brand.name}" excluída do armazenamento local.`,
    });
  };

  const handleExportAllBrandsJson = () => {
    if (savedBrands.length === 0) return;
    const json = serializeBrandDnaExport(savedBrands);
    triggerJsonDownload('marcas-dna-carrossel-ia.json', json);
    setStorageFeedback({
      type: 'success',
      message: `${savedBrands.length} ${savedBrands.length === 1 ? 'marca exportada' : 'marcas exportadas'} em JSON.`,
    });
  };

  const handleExportSingleBrandJson = (brand: SavedBrandDnaRecord) => {
    const json = serializeBrandDnaExport([brand]);
    const safeSlug = brand.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'marca';
    triggerJsonDownload(`marca-dna-${safeSlug}.json`, json);
    setStorageFeedback({
      type: 'success',
      message: `Marca "${brand.name}" exportada em JSON.`,
    });
  };

  const handleImportJsonSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onImportBrands) return;

    try {
      const text = await file.text();
      const parsed = parseBrandDnaImportJson(text);
      if (parsed.error || parsed.brands.length === 0) {
        setStorageFeedback({
          type: 'error',
          message: parsed.error || 'Nenhuma marca válida encontrada no arquivo JSON.',
        });
        return;
      }

      const importedCount = onImportBrands(parsed.brands);
      setStorageFeedback({
        type: 'success',
        message: `${importedCount} ${importedCount === 1 ? 'marca importada' : 'marcas importadas'} com sucesso!`,
      });
    } catch {
      setStorageFeedback({
        type: 'error',
        message: 'Não foi possível ler o arquivo JSON selecionado.',
      });
    }
  };

  return (
    <div
      className="pt-2 border-t border-slate-800/80"
      data-testid="brand-dna-section"
    >
      <div className="bg-slate-950/90 border border-slate-800 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls="brand-dna-collapsible-body"
          data-testid="brand-dna-toggle"
          className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-900/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Dna className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-100">DNA da Marca</span>
                {savedBrands.length > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    ({savedBrands.length} {savedBrands.length === 1 ? 'salva' : 'salvas'})
                  </span>
                )}
                {images.length > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-amber-300">
                    {images.length}/{BRAND_DNA_MAX_IMAGES}
                  </span>
                )}
                {appliedPaletteName && (
                  <span className="text-[10px] font-medium text-emerald-300 truncate max-w-[160px]">
                    · {appliedPaletteName}
                  </span>
                )}
                {extractedColors.length > 0 && (
                  <span className="flex items-center gap-0.5 ml-0.5" aria-hidden="true">
                    {extractedColors.slice(0, 5).map((c) => (
                      <span
                        key={c.id}
                        className="w-2.5 h-2.5 rounded-xs border border-white/15"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Capture paleta e identidade visual a partir de URL ou imagens da marca.
              </p>
            </div>
          </div>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {isOpen && (
          <div
            id="brand-dna-collapsible-body"
            data-testid="brand-dna-panel"
            className="px-4 pb-4 pt-3 border-t border-slate-800 space-y-4"
          >
            {/* URL Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="brand-dna-url"
                className="text-xs font-medium text-slate-200 flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5 text-amber-400" />
                <span>URL do site da marca</span>
              </label>
              <input
                id="brand-dna-url"
                type="url"
                value={brandUrl}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="https://suamarca.com.br"
                data-testid="brand-dna-url-input"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              {urlError && (
                <p
                  role="alert"
                  data-testid="brand-dna-url-error"
                  className="text-[11px] text-rose-300 flex items-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{urlError}</span>
                </p>
              )}
            </div>

            {/* Reference Images Upload (1 to 5 images) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  Imagens de referência (1 a {BRAND_DNA_MAX_IMAGES})
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {images.length}/{BRAND_DNA_MAX_IMAGES}
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                onChange={handleFilesSelected}
                aria-label="Enviar de 1 a 5 imagens de referência da marca"
                data-testid="brand-dna-file-input"
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={
                    images.length >= BRAND_DNA_MAX_IMAGES ||
                    isExtractingColors ||
                    isAnalyzingDna
                  }
                  data-testid="brand-dna-upload-btn"
                  className="min-h-[38px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  {isExtractingColors ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isExtractingColors
                      ? 'Lendo cores...'
                      : images.length > 0
                        ? 'Adicionar imagens'
                        : 'Enviar imagens (1 a 5)'}
                  </span>
                </button>
                <span className="text-[11px] text-slate-400">
                  PNG, JPG, WEBP ou GIF · até 5 MB cada
                </span>
              </div>

              {uploadErrors.length > 0 && (
                <div
                  role="alert"
                  data-testid="brand-dna-upload-error"
                  className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-1"
                >
                  {uploadErrors.map((errMsg, index) => (
                    <p
                      key={`${errMsg}-${index}`}
                      className="text-[11px] text-rose-300 flex items-start gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{errMsg}</span>
                    </p>
                  ))}
                </div>
              )}

              {images.length > 0 && (
                <div
                  data-testid="brand-dna-image-list"
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1"
                >
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="relative group rounded-lg border border-slate-800 bg-slate-900/90 overflow-hidden"
                    >
                      <div className="aspect-[16/10] bg-slate-950 overflow-hidden">
                        <img
                          src={img.previewUrl}
                          alt={img.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="px-2 py-1.5 flex items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-200 truncate" title={img.name}>
                            {img.name}
                          </p>
                          <p className="text-[10px] font-mono tabular-nums text-slate-400">
                            {formatFileSize(img.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          disabled={isAnalyzingDna}
                          aria-label={`Remover imagem ${img.name}`}
                          data-testid={`brand-dna-remove-image-${img.name}`}
                          className="p-1 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Local Extracted Dominant Colors (Etapa 2) */}
            {images.length > 0 && (
              <div
                data-testid="brand-dna-extracted-colors-section"
                className="pt-3 border-t border-slate-800/80 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-slate-200">
                      Cores dominantes medidas ({extractedColors.length})
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Clique na amostra para editar, copie o HEX ou remova cores indesejadas.
                    </p>
                  </div>
                  {hasEditedColors && (
                    <button
                      type="button"
                      onClick={handleResetExtractedColors}
                      data-testid="brand-dna-reset-colors-btn"
                      className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 cursor-pointer shrink-0 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reextrair</span>
                    </button>
                  )}
                </div>

                {extractedColors.length > 0 ? (
                  <>
                    <div
                      className="h-2 w-full rounded-full overflow-hidden flex border border-slate-800 bg-slate-900"
                      aria-label="Proporção das cores dominantes na composição"
                    >
                      {extractedColors.map((color) => (
                        <div
                          key={`bar-${color.id}`}
                          style={{
                            backgroundColor: color.hex,
                            width: `${color.percentage}%`,
                          }}
                          title={`${color.hex} (${color.percentage}%)`}
                        />
                      ))}
                    </div>

                    <div
                      data-testid="brand-dna-color-list"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                    >
                      {extractedColors.map((color, idx) => {
                        const isCopied = copiedColorId === color.id;
                        return (
                          <div
                            key={color.id}
                            data-testid={`brand-dna-color-item-${idx}`}
                            className="p-2 rounded-lg border border-slate-800 bg-slate-900/90 flex items-center gap-2.5"
                          >
                            <label
                              className="relative w-9 h-9 rounded-md border border-white/15 shrink-0 cursor-pointer overflow-hidden shadow-inner hover:ring-2 hover:ring-amber-400/70 transition-shadow"
                              style={{ backgroundColor: color.hex }}
                              title={`Editar cor ${color.hex}`}
                            >
                              <input
                                type="color"
                                value={color.hex}
                                onChange={(e) => handleEditColorHex(color.id, e.target.value)}
                                aria-label={`Editar cor ${color.hex}`}
                                data-testid={`brand-dna-color-picker-${idx}`}
                                className="sr-only"
                              />
                            </label>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  data-testid={`brand-dna-color-hex-${idx}`}
                                  className="text-xs font-mono font-semibold text-slate-100"
                                >
                                  {color.hex}
                                </span>
                                <span
                                  data-testid={`brand-dna-color-pct-${idx}`}
                                  className="text-[11px] font-mono tabular-nums text-amber-300"
                                >
                                  {color.percentage.toFixed(1)}%
                                </span>
                              </div>
                              <p
                                data-testid={`brand-dna-color-rgb-${idx}`}
                                className="text-[10px] font-mono tabular-nums text-slate-400 truncate"
                              >
                                {formatRgbLabel(color.rgb)}
                              </p>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyHex(color.id, color.hex)}
                                aria-label={`Copiar HEX ${color.hex}`}
                                title={isCopied ? 'HEX copiado!' : `Copiar ${color.hex}`}
                                data-testid={`brand-dna-color-copy-${idx}`}
                                className={`p-1.5 rounded cursor-pointer transition-colors ${
                                  isCopied
                                    ? 'text-emerald-300 bg-emerald-500/15'
                                    : 'text-slate-400 hover:text-amber-300 hover:bg-slate-800'
                                }`}
                              >
                                {isCopied ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRemoveColor(color.id)}
                                aria-label={`Remover cor ${color.hex}`}
                                title={`Remover ${color.hex}`}
                                data-testid={`brand-dna-color-remove-${idx}`}
                                className="p-1.5 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Todas as cores medidas foram removidas. Clique em <strong>Reextrair</strong> para restaurar a medição local.
                  </p>
                )}
              </div>
            )}

            {/* Capture Action + Loading / Warnings / Errors */}
            <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCaptureDna}
                  disabled={isExtractingColors || isAnalyzingDna}
                  data-testid="brand-dna-capture-btn"
                  className="min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {isAnalyzingDna ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isAnalyzingDna ? 'Analisando DNA...' : 'Capturar DNA'}</span>
                </button>
                <span className="text-[11px] text-slate-400">
                  Análise automática. Confira os dados antes de usar.
                </span>
              </div>

              {isAnalyzingDna && (
                <div
                  role="status"
                  data-testid="brand-dna-loading-banner"
                  className="p-2.5 rounded-lg bg-slate-900 border border-amber-500/30 text-xs text-slate-200 flex items-center gap-2"
                >
                  <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                  <span>
                    Redimensionando imagens (máx. 800px) e analisando identidade da marca com Gemini...
                  </span>
                </div>
              )}

              {urlFetchWarning && (
                <div
                  role="alert"
                  data-testid="brand-dna-url-warning"
                  className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex items-start justify-between gap-2"
                >
                  <span className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{urlFetchWarning}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setUrlFetchWarning(null)}
                    aria-label="Fechar aviso de URL"
                    className="p-1 rounded text-amber-300/80 hover:text-amber-200 hover:bg-amber-500/15 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {analysisError && (
                <div
                  role="alert"
                  data-testid="brand-dna-analysis-error"
                  className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs text-rose-200 flex items-start justify-between gap-2"
                >
                  <span className="flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span>{analysisError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setAnalysisError(null)}
                    aria-label="Fechar erro"
                    className="p-1 rounded text-rose-300/80 hover:text-rose-200 hover:bg-rose-500/15 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Editable Brand DNA Review Panel + Apply to Art + Save Brand + Rollback (Etapa 4 & 5) */}
            {analyzedDna && (
              <div
                data-testid="brand-dna-analysis-result"
                className="pt-3 border-t border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-semibold text-slate-100">
                      {editingBrandId ? 'Editando Marca Salva' : 'Revisão Editável do DNA'}
                    </span>
                  </div>
                  {analysisMeta && (
                    <span className="text-[10px] font-mono text-slate-400">
                      {analysisMeta.analyzedImageCount > 0
                        ? `${analysisMeta.analyzedImageCount} img`
                        : ''}
                      {analysisMeta.analyzedImageCount > 0 && analysisMeta.analyzedUrl ? ' + ' : ''}
                      {analysisMeta.analyzedUrl ? 'URL' : ''}
                      {typeof analyzedDna.confianca.geral === 'number'
                        ? ` · conf. ${Math.round(analyzedDna.confianca.geral * 100)}%`
                        : ''}
                    </span>
                  )}
                </div>

                {/* Editable Brand Identity */}
                <div
                  data-testid="brand-dna-editor"
                  className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2.5"
                >
                  <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                    Marca
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-400">Nome da marca</span>
                      <input
                        type="text"
                        value={analyzedDna.marca.nome}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev ? { ...prev, marca: { ...prev.marca, nome: e.target.value } } : prev
                          )
                        }
                        placeholder="Ex: Atelier Sol"
                        data-testid="brand-dna-edit-name"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-400">Segmento</span>
                      <input
                        type="text"
                        value={analyzedDna.marca.segmento}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev
                              ? { ...prev, marca: { ...prev.marca, segmento: e.target.value } }
                              : prev
                          )
                        }
                        placeholder="Ex: Arquitetura Minimalista"
                        data-testid="brand-dna-edit-segment"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[11px] text-slate-400">Público-alvo</span>
                      <input
                        type="text"
                        value={analyzedDna.marca.publico_alvo}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  marca: { ...prev.marca, publico_alvo: e.target.value },
                                }
                              : prev
                          )
                        }
                        placeholder="Quem a marca atende"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                  </div>
                </div>

                {/* Editable Merged Colors (HEX / RGB / Papel) */}
                <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                      Cores do DNA ({analyzedDna.cores.length})
                    </p>
                    {analyzedDna.cores.length < 8 && (
                      <button
                        type="button"
                        onClick={addDnaColor}
                        data-testid="brand-dna-add-color-btn"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Cor</span>
                      </button>
                    )}
                  </div>

                  <div
                    data-testid="brand-dna-merged-colors"
                    className="space-y-1.5"
                  >
                    {analyzedDna.cores.map((c, idx) => {
                      const copyKey = `dna-color-${idx}`;
                      const isCopied = copiedColorId === copyKey;
                      const draftValue = hexDrafts[idx] ?? c.hex;

                      return (
                        <div
                          key={`edit-color-${idx}`}
                          data-testid={`brand-dna-edit-color-row-${idx}`}
                          className="p-2 rounded-lg border border-slate-800 bg-slate-950/90 flex flex-wrap sm:flex-nowrap items-center gap-2"
                        >
                          <label
                            className="w-7 h-7 rounded border border-white/15 shrink-0 cursor-pointer hover:ring-2 hover:ring-amber-400/70"
                            style={{ backgroundColor: c.hex }}
                            title={`Selecionar cor ${c.hex}`}
                          >
                            <input
                              type="color"
                              value={c.hex}
                              onChange={(e) => updateDnaColorHex(idx, e.target.value)}
                              aria-label={`Editar cor ${idx + 1} do DNA`}
                              data-testid={`brand-dna-edit-color-picker-${idx}`}
                              className="sr-only"
                            />
                          </label>

                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <input
                              type="text"
                              value={draftValue}
                              onChange={(e) => {
                                const val = e.target.value;
                                setHexDrafts((prev) => ({ ...prev, [idx]: val }));
                                if (/^#?[0-9a-fA-F]{6}$/.test(val.trim())) {
                                  updateDnaColorHex(
                                    idx,
                                    val.trim().startsWith('#') ? val.trim() : `#${val.trim()}`
                                  );
                                }
                              }}
                              onBlur={() => {
                                setHexDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[idx];
                                  return next;
                                });
                              }}
                              aria-label={`Código HEX da cor ${idx + 1}`}
                              data-testid={`brand-dna-edit-color-hex-${idx}`}
                              className="w-[78px] bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-[11px] font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                            />
                            <span className="text-[10px] font-mono text-slate-400 truncate hidden sm:inline">
                              {formatRgbLabel(c.rgb)}
                            </span>
                          </div>

                          <select
                            value={c.papel}
                            onChange={(e) =>
                              updateDnaColorRole(idx, e.target.value as BrandColorRole)
                            }
                            aria-label={`Papel da cor ${c.hex}`}
                            data-testid={`brand-dna-edit-color-role-${idx}`}
                            className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-amber-200 focus:outline-none focus:border-amber-500"
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <span className="text-[10px] text-slate-500 shrink-0 hidden md:inline">
                            {ORIGIN_LABELS[c.origem]}
                          </span>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopyHex(copyKey, c.hex)}
                              title={isCopied ? 'HEX copiado!' : `Copiar ${c.hex}`}
                              className={`p-1 rounded cursor-pointer ${
                                isCopied
                                  ? 'text-emerald-300 bg-emerald-500/15'
                                  : 'text-slate-400 hover:text-amber-300 hover:bg-slate-800'
                              }`}
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDnaColor(idx)}
                              aria-label={`Remover cor ${c.hex}`}
                              className="p-1 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Editable Typography & Visual Style */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                        Tipografia
                      </p>
                      {analyzedDna.tipografia.estimado && (
                        <span className="text-[10px] text-slate-400">estimado</span>
                      )}
                    </div>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">Fonte de título</span>
                      <input
                        type="text"
                        value={analyzedDna.tipografia.titulo}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  tipografia: {
                                    ...prev.tipografia,
                                    titulo: e.target.value,
                                    estimado: false,
                                  },
                                }
                              : prev
                          )
                        }
                        placeholder="Ex: Playfair Display"
                        data-testid="brand-dna-edit-heading-font"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">Fonte de corpo</span>
                      <input
                        type="text"
                        value={analyzedDna.tipografia.corpo}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  tipografia: {
                                    ...prev.tipografia,
                                    corpo: e.target.value,
                                    estimado: false,
                                  },
                                }
                              : prev
                          )
                        }
                        placeholder="Ex: Inter"
                        data-testid="brand-dna-edit-body-font"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                    <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                      Estilo Visual
                    </p>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">Tom visual</span>
                      <input
                        type="text"
                        value={analyzedDna.estilo_visual.tom}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  estilo_visual: { ...prev.estilo_visual, tom: e.target.value },
                                }
                              : prev
                          )
                        }
                        placeholder="Ex: Minimalista sofisticado"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">Descrição / Layout</span>
                      <input
                        type="text"
                        value={analyzedDna.estilo_visual.descricao}
                        onChange={(e) =>
                          setAnalyzedDna((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  estilo_visual: {
                                    ...prev.estilo_visual,
                                    descricao: e.target.value,
                                  },
                                }
                              : prev
                          )
                        }
                        placeholder="Ex: Editorial limpo de alto contraste"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                  </div>
                </div>

                {/* Editable DNA Values & Tone of Voice */}
                <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 space-y-2">
                  <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                    DNA &amp; Tom de Voz
                  </p>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Tom de voz</span>
                    <input
                      type="text"
                      value={analyzedDna.dna.tom_de_voz}
                      onChange={(e) =>
                        setAnalyzedDna((prev) =>
                          prev
                            ? { ...prev, dna: { ...prev.dna, tom_de_voz: e.target.value } }
                            : prev
                        )
                      }
                      placeholder="Ex: Consultivo, direto e acolhedor"
                      data-testid="brand-dna-edit-voice-tone"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Valores (separados por vírgula)</span>
                    <input
                      type="text"
                      value={analyzedDna.dna.valores.join(', ')}
                      onChange={(e) => {
                        const nextValores = e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        setAnalyzedDna((prev) =>
                          prev ? { ...prev, dna: { ...prev.dna, valores: nextValores } } : prev
                        );
                      }}
                      placeholder="Ex: Clareza, Precisão, Autoridade"
                      data-testid="brand-dna-edit-values"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Missão</span>
                    <input
                      type="text"
                      value={analyzedDna.dna.missao}
                      onChange={(e) =>
                        setAnalyzedDna((prev) =>
                          prev ? { ...prev, dna: { ...prev.dna, missao: e.target.value } } : prev
                        )
                      }
                      placeholder="Propósito principal da marca"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </label>
                </div>

                {/* Not Found Fields */}
                {analyzedDna.nao_encontrado.length > 0 && (
                  <div
                    data-testid="brand-dna-not-found"
                    className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2"
                  >
                    <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-300">Não encontrado nos dados enviados:</strong>{' '}
                      {analyzedDna.nao_encontrado.join(', ')}
                    </span>
                  </div>
                )}

                {/* Apply to Art + Save Brand + Rollback Actions */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyCurrentDna}
                    data-testid="brand-dna-apply-art-btn"
                    className="min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-400 hover:bg-emerald-300 text-slate-950 transition-colors cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Aplicar à Arte</span>
                  </button>

                  {onSaveBrand && (
                    <button
                      type="button"
                      onClick={() => handleSaveCurrentBrand(false)}
                      data-testid="brand-dna-save-brand-btn"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{editingBrandId ? 'Atualizar Marca' : 'Salvar Marca'}</span>
                    </button>
                  )}

                  {editingBrandId && onSaveBrand && (
                    <button
                      type="button"
                      onClick={() => handleSaveCurrentBrand(true)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Salvar como Nova</span>
                    </button>
                  )}

                  {hasRollbackSnapshot && onRollbackColors && (
                    <button
                      type="button"
                      onClick={onRollbackColors}
                      data-testid="brand-dna-rollback-btn"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Voltar às cores anteriores</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Rollback button even if DNA editor isn't currently expanded after apply */}
            {!analyzedDna && hasRollbackSnapshot && onRollbackColors && (
              <div className="pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={onRollbackColors}
                  data-testid="brand-dna-rollback-btn"
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Voltar às cores anteriores</span>
                </button>
              </div>
            )}

            {/* WCAG Contrast Alert (< 4.5:1) */}
            {wcagAlert && (
              <div
                role="alert"
                data-testid="brand-dna-wcag-alert"
                className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/45 text-xs text-amber-200 space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p>{wcagAlert.message}</p>
                </div>
                {onAutoFixContrast && (
                  <button
                    type="button"
                    onClick={onAutoFixContrast}
                    data-testid="brand-dna-autofix-contrast-btn"
                    className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Ajustar contraste do texto para AA (≥ 4.5:1)</span>
                  </button>
                )}
              </div>
            )}

            {/* Applied Confirmation Banner (when WCAG passes) */}
            {!wcagAlert && appliedPaletteName && (
              <div
                role="status"
                data-testid="brand-dna-applied-banner"
                className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>{appliedPaletteName}</strong> aplicada à Arte e conectada ao Copiloto IA
                  {typeof appliedContrastRatio === 'number'
                    ? ` · Contraste WCAG ${appliedContrastRatio.toFixed(1)}:1 (AA OK)`
                    : ''}
                  .
                </span>
              </div>
            )}

            {/* Saved Brands Management Section (Etapa 5: list, apply, edit, delete, export/import JSON) */}
            <div
              data-testid="brand-dna-saved-brands"
              className="pt-3 border-t border-slate-800 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-semibold text-slate-200">
                    Marcas Salvas ({savedBrands.length})
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    ref={importJsonInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportJsonSelected}
                    aria-label="Importar marcas salvas em JSON"
                    data-testid="brand-dna-import-file-input"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => importJsonInputRef.current?.click()}
                    data-testid="brand-dna-import-json-btn"
                    className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <FileUp className="w-3 h-3 text-amber-300" />
                    <span>Importar JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportAllBrandsJson}
                    disabled={savedBrands.length === 0}
                    data-testid="brand-dna-export-json-btn"
                    className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <Download className="w-3 h-3 text-emerald-300" />
                    <span>Exportar JSON</span>
                  </button>
                </div>
              </div>

              {storageFeedback && (
                <div
                  role={storageFeedback.type === 'error' ? 'alert' : 'status'}
                  data-testid="brand-dna-storage-feedback"
                  className={`p-2 rounded-lg text-[11px] flex items-center justify-between gap-2 border ${
                    storageFeedback.type === 'error'
                      ? 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  <span>{storageFeedback.message}</span>
                  <button
                    type="button"
                    onClick={() => setStorageFeedback(null)}
                    aria-label="Fechar aviso"
                    className="p-0.5 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {savedBrands.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  Nenhuma marca salva ainda. Capture um DNA acima e clique em <strong>Salvar Marca</strong> ou importe um arquivo JSON.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {savedBrands.map((brand) => {
                    const isActive = activePaletteId === brand.palette.id;
                    return (
                      <div
                        key={brand.id}
                        data-testid={`brand-dna-saved-brand-item-${brand.id}`}
                        className={`p-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 transition-colors ${
                          isActive
                            ? 'bg-slate-800/90 border-emerald-400/60'
                            : 'bg-slate-900/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="flex items-center shrink-0" aria-hidden="true">
                            <span
                              className="w-3.5 h-5 rounded-l-sm border border-white/10"
                              style={{ backgroundColor: brand.palette.bg }}
                            />
                            <span
                              className="w-3.5 h-5 border-y border-white/10"
                              style={{ backgroundColor: brand.palette.text }}
                            />
                            <span
                              className="w-3.5 h-5 rounded-r-sm border border-white/10"
                              style={{ backgroundColor: brand.palette.accent }}
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-slate-100 truncate">
                                {brand.name}
                              </span>
                              {isActive && (
                                <span className="text-[10px] font-medium text-emerald-300 shrink-0">
                                  · ativa
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate">
                              {[brand.dna.marca.segmento, brand.dna.tipografia.titulo]
                                .filter(Boolean)
                                .join(' · ') || 'Identidade personalizada'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onApplyToArt?.(brand.dna)}
                            data-testid={`brand-dna-apply-saved-${brand.id}`}
                            className="min-h-[30px] px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-400 hover:text-slate-950 cursor-pointer transition-colors"
                          >
                            Aplicar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadSavedBrandForEdit(brand)}
                            title={`Editar ${brand.name}`}
                            aria-label={`Editar marca ${brand.name}`}
                            data-testid={`brand-dna-edit-saved-${brand.id}`}
                            className="p-1.5 rounded text-slate-400 hover:text-amber-300 hover:bg-slate-800 cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportSingleBrandJson(brand)}
                            title={`Exportar ${brand.name} em JSON`}
                            aria-label={`Exportar marca ${brand.name} em JSON`}
                            data-testid={`brand-dna-export-saved-${brand.id}`}
                            className="p-1.5 rounded text-slate-400 hover:text-emerald-300 hover:bg-slate-800 cursor-pointer transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedBrandClick(brand)}
                            title={`Excluir ${brand.name}`}
                            aria-label={`Excluir marca ${brand.name}`}
                            data-testid={`brand-dna-delete-saved-${brand.id}`}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
