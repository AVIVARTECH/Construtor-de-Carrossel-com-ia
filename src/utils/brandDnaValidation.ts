export const BRAND_DNA_MAX_IMAGES = 5;
export const BRAND_DNA_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const BRAND_DNA_ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export const BRAND_DNA_ALLOWED_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
] as const;

export interface BrandDnaFileLike {
  name: string;
  size: number;
  type: string;
}

export interface BrandDnaFileValidationResult {
  validIndices: number[];
  errors: string[];
}

export interface BrandDnaUrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error: string | null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSupportedBrandDnaImage(file: BrandDnaFileLike): boolean {
  const normalizedType = (file.type || '').trim().toLowerCase();
  if (
    normalizedType &&
    (BRAND_DNA_ALLOWED_MIME_TYPES as readonly string[]).includes(normalizedType)
  ) {
    return true;
  }

  const lowerName = (file.name || '').trim().toLowerCase();
  return BRAND_DNA_ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

export function validateBrandDnaFiles(
  incomingFiles: readonly BrandDnaFileLike[],
  existingCount: number
): BrandDnaFileValidationResult {
  const validIndices: number[] = [];
  const errors: string[] = [];

  const safeExisting = Math.max(0, Math.floor(existingCount));
  let remainingSlots = Math.max(0, BRAND_DNA_MAX_IMAGES - safeExisting);

  if (remainingSlots === 0 && incomingFiles.length > 0) {
    errors.push(`Limite máximo de ${BRAND_DNA_MAX_IMAGES} imagens atingido. Remova uma imagem para adicionar outra.`);
    return { validIndices, errors };
  }

  let exceededSlots = false;

  incomingFiles.forEach((file, index) => {
    const fileLabel = file.name?.trim() || `Arquivo ${index + 1}`;

    if (!isSupportedBrandDnaImage(file)) {
      errors.push(`"${fileLabel}" tem formato não suportado. Use PNG, JPG, WEBP ou GIF.`);
      return;
    }

    if (!Number.isFinite(file.size) || file.size <= 0) {
      errors.push(`"${fileLabel}" está vazio ou corrompido.`);
      return;
    }

    if (file.size > BRAND_DNA_MAX_FILE_SIZE_BYTES) {
      errors.push(
        `"${fileLabel}" excede o limite de ${formatFileSize(BRAND_DNA_MAX_FILE_SIZE_BYTES)} (${formatFileSize(file.size)}).`
      );
      return;
    }

    if (remainingSlots <= 0) {
      exceededSlots = true;
      return;
    }

    validIndices.push(index);
    remainingSlots -= 1;
  });

  if (exceededSlots) {
    errors.push(
      `Você pode enviar no máximo ${BRAND_DNA_MAX_IMAGES} imagens de referência. Apenas as primeiras disponíveis foram adicionadas.`
    );
  }

  return { validIndices, errors };
}

export function validateBrandDnaUrl(rawUrl: string): BrandDnaUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: '', error: null };
  }

  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalizedUrl: trimmed,
        error: 'Informe uma URL pública válida iniciando com http:// ou https://.',
      };
    }

    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalizedUrl: trimmed,
        error: 'Informe um domínio completo (ex.: https://suamarca.com.br).',
      };
    }

    return { valid: true, normalizedUrl: parsed.toString(), error: null };
  } catch {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'URL inválida. Verifique o endereço informado.',
    };
  }
}
