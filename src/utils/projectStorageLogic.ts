import {
  DEFAULT_BRIEFING,
  buildDeterministicCarousel,
  type CarouselBriefing,
  type GeneratedCarouselResult,
  type SlideItem,
} from './carouselLogic';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  type TypographySettings,
} from './typographyLogic';
import type { DesignCopilotPlan, DesignSpecialtyFocus } from './designCopilotLogic';
import type { SlideTextPlacement } from './textPlacementLogic';

export interface SavedCarouselProject {
  id: string;
  name: string;
  updatedAt: string;
  briefing: CarouselBriefing;
  carouselResult: GeneratedCarouselResult;
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  isDesignPlanApplied: boolean;
  designBrief?: string;
  designSpecialty?: DesignSpecialtyFocus;
  copySummary?: string;
}

export interface BrandKitPreset {
  id: string;
  name: string;
  createdAt: string;
  profileHandle: string;
  visualStyle: CarouselBriefing['visualStyle'];
  paletteId: string;
  customColors: CarouselBriefing['customColors'];
  typography: TypographySettings;
  defaultPlacement?: SlideTextPlacement;
}

export interface StudioBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  activeProject: SavedCarouselProject;
  projects: SavedCarouselProject[];
  brandKits: BrandKitPreset[];
}

export interface HistorySnapshot {
  briefing: CarouselBriefing;
  carouselResult: GeneratedCarouselResult;
  typography: TypographySettings;
  designPlan: DesignCopilotPlan | null;
  isDesignPlanApplied: boolean;
}

export interface HistoryStackState {
  past: HistorySnapshot[];
  future: HistorySnapshot[];
}

export const MAX_HISTORY_SNAPSHOTS = 30;

const IDB_NAME = 'carrossel_ia_studio_db_v1';
const IDB_STORE = 'studio_kv';
const LS_ACTIVE_KEY = 'carrossel_ia_active_project_v1';
const LS_PROJECTS_KEY = 'carrossel_ia_saved_projects_v1';
const LS_BRAND_KITS_KEY = 'carrossel_ia_brand_kits_v1';

export type StorageBackendUsed = 'indexeddb' | 'localstorage' | 'memory';

export function createProjectId(prefix = 'proj'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Safe deep clone for JSON-serializable studio snapshots.
 */
export function cloneStudioData<T>(value: T): T {
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }
  } catch {
    // Fallback to JSON clone
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

// ---------- Undo / Redo History Engine ----------

export function createInitialHistoryState(): HistoryStackState {
  return { past: [], future: [] };
}

export function pushHistorySnapshot(
  history: HistoryStackState,
  snapshot: HistorySnapshot
): HistoryStackState {
  const cloned = cloneStudioData(snapshot);
  const nextPast = [...history.past, cloned].slice(-MAX_HISTORY_SNAPSHOTS);
  return {
    past: nextPast,
    future: [],
  };
}

export function stepUndoHistory(
  history: HistoryStackState,
  current: HistorySnapshot
): { nextHistory: HistoryStackState; restored: HistorySnapshot | null } {
  if (history.past.length === 0) {
    return { nextHistory: history, restored: null };
  }
  const previous = history.past[history.past.length - 1];
  return {
    nextHistory: {
      past: history.past.slice(0, -1),
      future: [cloneStudioData(current), ...history.future].slice(0, MAX_HISTORY_SNAPSHOTS),
    },
    restored: cloneStudioData(previous),
  };
}

export function stepRedoHistory(
  history: HistoryStackState,
  current: HistorySnapshot
): { nextHistory: HistoryStackState; restored: HistorySnapshot | null } {
  if (history.future.length === 0) {
    return { nextHistory: history, restored: null };
  }
  const [nextItem, ...restFuture] = history.future;
  return {
    nextHistory: {
      past: [...history.past, cloneStudioData(current)].slice(-MAX_HISTORY_SNAPSHOTS),
      future: restFuture,
    },
    restored: cloneStudioData(nextItem),
  };
}

// ---------- Slide CRUD & Reordering Helpers ----------

function renumberSlides(slides: SlideItem[]): SlideItem[] {
  return slides.map((slide, index) => ({
    ...slide,
    slideNumber: index + 1,
  }));
}

export function addSlideToCarousel(
  slides: SlideItem[],
  afterIndex?: number
): { slides: SlideItem[]; createdSlide: SlideItem } {
  const insertAt =
    typeof afterIndex === 'number' && afterIndex >= 0 && afterIndex < slides.length
      ? afterIndex + 1
      : slides.length;
  const reference = slides[Math.max(0, insertAt - 1)] || slides[0];
  const newSlide: SlideItem = {
    id: `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slideNumber: insertAt + 1,
    kicker: `PASSO ${String(insertAt + 1).padStart(2, '0')}`,
    headline: 'Novo Ponto Estratégico do Carrossel',
    body: 'Explique aqui um mecanismo concreto ou exemplo prático em 2 linhas curtas para leitura rápida no celular.',
    visualPrompt:
      reference?.visualPrompt ||
      'Composição editorial moderna de alto contraste com foco tipográfico limpo.',
    designTip: 'Mantenha o título curto e o texto de apoio objetivo para retenção mobile.',
    customImageDataUrl: null,
    customImageName: null,
    ...(reference?.textPlacement ? { textPlacement: { ...reference.textPlacement } } : {}),
  };

  const next = [...slides];
  next.splice(insertAt, 0, newSlide);
  const renumbered = renumberSlides(next);
  const created = renumbered[insertAt];
  return { slides: renumbered, createdSlide: created };
}

export function duplicateSlideInCarousel(
  slides: SlideItem[],
  slideId: string
): { slides: SlideItem[]; duplicatedSlide: SlideItem | null } {
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx === -1) return { slides, duplicatedSlide: null };
  const source = slides[idx];
  const copy: SlideItem = {
    ...cloneStudioData(source),
    id: `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  };
  const next = [...slides];
  next.splice(idx + 1, 0, copy);
  const renumbered = renumberSlides(next);
  return { slides: renumbered, duplicatedSlide: renumbered[idx + 1] };
}

export function deleteSlideFromCarousel(
  slides: SlideItem[],
  slideId: string
): SlideItem[] {
  if (slides.length <= 2) return slides; // Preserve minimum 2-slide carousel integrity
  const filtered = slides.filter((s) => s.id !== slideId);
  if (filtered.length === slides.length) return slides;
  return renumberSlides(filtered);
}

export function moveSlideInCarousel(
  slides: SlideItem[],
  slideId: string,
  direction: 'up' | 'down'
): SlideItem[] {
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx === -1) return slides;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= slides.length) return slides;
  const next = [...slides];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return renumberSlides(next);
}

// ---------- JSON Backup Serialization & Safe Recovery Validation ----------

export function buildStudioBackupPayload(params: {
  activeProject: SavedCarouselProject;
  projects: SavedCarouselProject[];
  brandKits: BrandKitPreset[];
}): StudioBackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    activeProject: cloneStudioData(params.activeProject),
    projects: cloneStudioData(params.projects),
    brandKits: cloneStudioData(params.brandKits),
  };
}

function sanitizeProject(raw: unknown): SavedCarouselProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const briefingRaw =
    obj.briefing && typeof obj.briefing === 'object'
      ? ({ ...DEFAULT_BRIEFING, ...(obj.briefing as Partial<CarouselBriefing>) } as CarouselBriefing)
      : { ...DEFAULT_BRIEFING };

  const fallbackCarousel = buildDeterministicCarousel(briefingRaw);
  const rawCarousel = obj.carouselResult as Partial<GeneratedCarouselResult> | undefined;
  const validSlides =
    rawCarousel && Array.isArray(rawCarousel.slides) && rawCarousel.slides.length >= 2
      ? renumberSlides(
          rawCarousel.slides.map((s, idx) => ({
            id: typeof s?.id === 'string' && s.id ? s.id : `slide-${idx + 1}`,
            slideNumber: idx + 1,
            kicker: typeof s?.kicker === 'string' ? s.kicker : `SLIDE 0${idx + 1}`,
            headline: typeof s?.headline === 'string' ? s.headline : 'Título do Slide',
            body: typeof s?.body === 'string' ? s.body : '',
            visualPrompt: typeof s?.visualPrompt === 'string' ? s.visualPrompt : '',
            designTip: typeof s?.designTip === 'string' ? s.designTip : '',
            customImageDataUrl:
              typeof s?.customImageDataUrl === 'string' ? s.customImageDataUrl : null,
            customImageName: typeof s?.customImageName === 'string' ? s.customImageName : null,
            ...(s?.textPlacement && typeof s.textPlacement === 'object'
              ? { textPlacement: s.textPlacement }
              : {}),
          }))
        )
      : fallbackCarousel.slides;

  const carouselResult: GeneratedCarouselResult = {
    title:
      typeof rawCarousel?.title === 'string' && rawCarousel.title.trim()
        ? rawCarousel.title
        : briefingRaw.theme || fallbackCarousel.title,
    mentorSummary:
      typeof rawCarousel?.mentorSummary === 'string'
        ? rawCarousel.mentorSummary
        : fallbackCarousel.mentorSummary,
    voiceIntroScript:
      typeof rawCarousel?.voiceIntroScript === 'string'
        ? rawCarousel.voiceIntroScript
        : fallbackCarousel.voiceIntroScript,
    slides: validSlides,
    caption:
      typeof rawCarousel?.caption === 'string' ? rawCarousel.caption : fallbackCarousel.caption,
    hashtags: Array.isArray(rawCarousel?.hashtags)
      ? rawCarousel.hashtags.filter((h): h is string => typeof h === 'string')
      : fallbackCarousel.hashtags,
  };

  const typography: TypographySettings =
    obj.typography && typeof obj.typography === 'object'
      ? {
          ...DEFAULT_TYPOGRAPHY_SETTINGS,
          ...(obj.typography as Partial<TypographySettings>),
          tonality: {
            ...DEFAULT_TYPOGRAPHY_SETTINGS.tonality,
            ...(((obj.typography as Partial<TypographySettings>).tonality as Partial<
              TypographySettings['tonality']
            >) || {}),
          },
        }
      : { ...DEFAULT_TYPOGRAPHY_SETTINGS };

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : createProjectId('proj'),
    name:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim().slice(0, 90)
        : briefingRaw.theme.slice(0, 60) || 'Projeto Recuperado',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    briefing: {
      ...briefingRaw,
      slideCount: validSlides.length,
    },
    carouselResult,
    typography,
    designPlan:
      obj.designPlan && typeof obj.designPlan === 'object'
        ? (obj.designPlan as DesignCopilotPlan)
        : null,
    isDesignPlanApplied: Boolean(obj.isDesignPlanApplied && obj.designPlan),
    designBrief: typeof obj.designBrief === 'string' ? obj.designBrief : '',
    designSpecialty:
      typeof obj.designSpecialty === 'string'
        ? (obj.designSpecialty as DesignSpecialtyFocus)
        : 'completo',
    copySummary: typeof obj.copySummary === 'string' ? obj.copySummary : '',
  };
}

function sanitizeBrandKit(raw: unknown): BrandKitPreset | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : createProjectId('brand'),
    name: obj.name.trim().slice(0, 60),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    profileHandle: typeof obj.profileHandle === 'string' ? obj.profileHandle : '@maestrosdaia',
    visualStyle:
      typeof obj.visualStyle === 'string'
        ? (obj.visualStyle as CarouselBriefing['visualStyle'])
        : DEFAULT_BRIEFING.visualStyle,
    paletteId: typeof obj.paletteId === 'string' ? obj.paletteId : DEFAULT_BRIEFING.paletteId,
    customColors:
      obj.customColors && typeof obj.customColors === 'object'
        ? {
            ...DEFAULT_BRIEFING.customColors,
            ...(obj.customColors as Partial<CarouselBriefing['customColors']>),
          }
        : { ...DEFAULT_BRIEFING.customColors },
    typography:
      obj.typography && typeof obj.typography === 'object'
        ? {
            ...DEFAULT_TYPOGRAPHY_SETTINGS,
            ...(obj.typography as Partial<TypographySettings>),
            tonality: {
              ...DEFAULT_TYPOGRAPHY_SETTINGS.tonality,
              ...(((obj.typography as Partial<TypographySettings>).tonality as Partial<
                TypographySettings['tonality']
              >) || {}),
            },
          }
        : { ...DEFAULT_TYPOGRAPHY_SETTINGS },
    ...(obj.defaultPlacement && typeof obj.defaultPlacement === 'object'
      ? { defaultPlacement: obj.defaultPlacement as SlideTextPlacement }
      : {}),
  };
}

export function parseAndValidateStudioBackup(jsonText: string): {
  ok: true;
  backup: StudioBackupPayload;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Arquivo de backup inválido: formato JSON não reconhecido.' };
    }

    // Support both full StudioBackupPayload and a single SavedCarouselProject JSON
    const activeCandidate = parsed.activeProject ?? parsed;
    const activeProject = sanitizeProject(activeCandidate);
    if (!activeProject) {
      return {
        ok: false,
        error: 'O arquivo não contém um projeto de carrossel válido para restauração.',
      };
    }

    const projectsRaw = Array.isArray(parsed.projects) ? parsed.projects : [activeProject];
    const projects = projectsRaw
      .map((item) => sanitizeProject(item))
      .filter((item): item is SavedCarouselProject => Boolean(item));

    const brandKitsRaw = Array.isArray(parsed.brandKits) ? parsed.brandKits : [];
    const brandKits = brandKitsRaw
      .map((item) => sanitizeBrandKit(item))
      .filter((item): item is BrandKitPreset => Boolean(item));

    return {
      ok: true,
      backup: {
        schemaVersion: 1,
        exportedAt:
          typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
        activeProject,
        projects: projects.length > 0 ? projects : [activeProject],
        brandKits,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível ler o arquivo JSON de backup. Verifique se o arquivo não está corrompido.',
    };
  }
}

// ---------- Strip Heavy Base64 Images for Quota-Safe localStorage Fallback ----------

function stripHeavyPhotosForLocalStorage(project: SavedCarouselProject): SavedCarouselProject {
  const cloned = cloneStudioData(project);
  if (
    cloned.briefing.globalBackgroundImageDataUrl &&
    cloned.briefing.globalBackgroundImageDataUrl.length > 250_000
  ) {
    cloned.briefing.globalBackgroundImageDataUrl = null;
  }
  cloned.carouselResult.slides = cloned.carouselResult.slides.map((s) =>
    s.customImageDataUrl && s.customImageDataUrl.length > 250_000
      ? { ...s, customImageDataUrl: null }
      : s
  );
  return cloned;
}

// ---------- IndexedDB + localStorage Graceful Fallback Persistence ----------

function openStudioDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openStudioDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<boolean> {
  const db = await openStudioDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function persistStudioState(params: {
  activeProject: SavedCarouselProject;
  projects: SavedCarouselProject[];
  brandKits: BrandKitPreset[];
}): Promise<StorageBackendUsed> {
  // 1. Prefer IndexedDB (handles high-res local photos effortlessly)
  const idbOk =
    (await idbSet(LS_ACTIVE_KEY, params.activeProject)) &&
    (await idbSet(LS_PROJECTS_KEY, params.projects)) &&
    (await idbSet(LS_BRAND_KITS_KEY, params.brandKits));
  if (idbOk) {
    return 'indexeddb';
  }

  // 2. Graceful fallback to localStorage (quota-safe)
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(
        LS_ACTIVE_KEY,
        JSON.stringify(stripHeavyPhotosForLocalStorage(params.activeProject))
      );
      window.localStorage.setItem(
        LS_PROJECTS_KEY,
        JSON.stringify(params.projects.slice(0, 12).map(stripHeavyPhotosForLocalStorage))
      );
      window.localStorage.setItem(LS_BRAND_KITS_KEY, JSON.stringify(params.brandKits.slice(0, 16)));
      return 'localstorage';
    } catch {
      // Fall through to memory-only
    }
  }

  return 'memory';
}

export async function loadPersistedStudioState(): Promise<{
  activeProject: SavedCarouselProject | null;
  projects: SavedCarouselProject[];
  brandKits: BrandKitPreset[];
  backend: StorageBackendUsed;
}> {
  // 1. Try IndexedDB first
  const [idbActive, idbProjects, idbKits] = await Promise.all([
    idbGet<SavedCarouselProject>(LS_ACTIVE_KEY),
    idbGet<SavedCarouselProject[]>(LS_PROJECTS_KEY),
    idbGet<BrandKitPreset[]>(LS_BRAND_KITS_KEY),
  ]);

  if (idbActive || (Array.isArray(idbProjects) && idbProjects.length > 0)) {
    const cleanActive = sanitizeProject(idbActive);
    const cleanProjects = (Array.isArray(idbProjects) ? idbProjects : [])
      .map(sanitizeProject)
      .filter((p): p is SavedCarouselProject => Boolean(p));
    const cleanKits = (Array.isArray(idbKits) ? idbKits : [])
      .map(sanitizeBrandKit)
      .filter((k): k is BrandKitPreset => Boolean(k));
    return {
      activeProject: cleanActive,
      projects: cleanProjects,
      brandKits: cleanKits,
      backend: 'indexeddb',
    };
  }

  // 2. Fallback to localStorage
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const lsActiveRaw = window.localStorage.getItem(LS_ACTIVE_KEY);
      const lsProjectsRaw = window.localStorage.getItem(LS_PROJECTS_KEY);
      const lsKitsRaw = window.localStorage.getItem(LS_BRAND_KITS_KEY);
      const cleanActive = lsActiveRaw ? sanitizeProject(JSON.parse(lsActiveRaw)) : null;
      const cleanProjects = lsProjectsRaw
        ? (JSON.parse(lsProjectsRaw) as unknown[])
            .map(sanitizeProject)
            .filter((p): p is SavedCarouselProject => Boolean(p))
        : [];
      const cleanKits = lsKitsRaw
        ? (JSON.parse(lsKitsRaw) as unknown[])
            .map(sanitizeBrandKit)
            .filter((k): k is BrandKitPreset => Boolean(k))
        : [];
      if (cleanActive || cleanProjects.length > 0 || cleanKits.length > 0) {
        return {
          activeProject: cleanActive,
          projects: cleanProjects,
          brandKits: cleanKits,
          backend: 'localstorage',
        };
      }
    } catch {
      // Ignore corrupt localStorage and start fresh cleanly
    }
  }

  return {
    activeProject: null,
    projects: [],
    brandKits: [],
    backend: 'memory',
  };
}

/**
 * Shared key-value persistence helper using the exact same Studio IndexedDB store
 * with automatic localStorage fallback.
 */
export async function writeStudioKv<T>(key: string, value: T): Promise<StorageBackendUsed> {
  const idbOk = await idbSet(key, value);
  if (idbOk) {
    // Also mirror lightweight JSON into localStorage when available for resilient instant access
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore quota limits on secondary mirror
      }
    }
    return 'indexeddb';
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return 'localstorage';
    } catch {
      // Fall through to memory
    }
  }

  return 'memory';
}

export async function readStudioKv<T>(key: string): Promise<T | null> {
  const idbVal = await idbGet<T>(key);
  if (idbVal !== null) {
    return idbVal;
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // Ignore corrupt localStorage entry
    }
  }

  return null;
}

