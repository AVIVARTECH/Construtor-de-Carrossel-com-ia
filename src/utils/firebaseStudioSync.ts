import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_BRIEFING,
  buildDeterministicCarousel,
  type CarouselBriefing,
  type GeneratedCarouselResult,
} from './carouselLogic';
import { DEFAULT_TYPOGRAPHY_SETTINGS, type TypographySettings } from './typographyLogic';
import type { DesignCopilotPlan, DesignSpecialtyFocus } from './designCopilotLogic';
import type { BrandKitPreset, SavedCarouselProject } from './projectStorageLogic';
import type { SlideTextPlacement } from './textPlacementLogic';

/**
 * Verbatim schema limits synchronized with firebase-blueprint.json and firestore.rules.
 */
export const FIREBASE_SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  displayNameMaxLength: 120,
  photoUrlMaxLength: 500,
  projectNameMaxLength: 120,
  kitNameMaxLength: 80,
  isoDateMaxLength: 40,
  themeMaxLength: 400,
  platformMaxLength: 40,
  titleMaxLength: 400,
  captionMaxLength: 3500,
  fontMaxLength: 120,
  designBriefMaxLength: 1200,
  designSpecialtyMaxLength: 40,
  copySummaryMaxLength: 2500,
  profileHandleMaxLength: 120,
  visualStyleMaxLength: 60,
  paletteIdMaxLength: 60,
  colorHexMaxLength: 20,
  minSlides: 2,
  maxSlides: 12,
  maxHashtags: 30,
  queryLimit: 50,
} as const;

export function sanitizeFirestoreDocId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, FIREBASE_SCHEMA_LIMITS.idMaxLength);
  if (cleaned.length > 0 && FIREBASE_SCHEMA_LIMITS.idPattern.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function clampString(value: unknown, maxLength: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLength);
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{3,8}$/;

export function sanitizeHexColor(value: unknown, fallback: string): string {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  return HEX_COLOR_PATTERN.test(cleaned) ? cleaned : fallback;
}

export function sanitizeOptionalHttpsUrl(value: unknown, maxLength: number): string {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  if (!cleaned || !cleaned.startsWith('https://')) {
    return '';
  }
  return cleaned.slice(0, maxLength);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function sanitizeCloudTypography(input?: Partial<TypographySettings> | null) {
  const raw = input || {};
  const textAlign =
    raw.textAlign === 'center' || raw.textAlign === 'right' || raw.textAlign === 'left'
      ? raw.textAlign
      : DEFAULT_TYPOGRAPHY_SETTINGS.textAlign;

  return stripUndefinedDeep({
    headingFont:
      clampString(
        raw.headingFont,
        FIREBASE_SCHEMA_LIMITS.fontMaxLength,
        DEFAULT_TYPOGRAPHY_SETTINGS.headingFont
      ) || DEFAULT_TYPOGRAPHY_SETTINGS.headingFont,
    bodyFont:
      clampString(
        raw.bodyFont,
        FIREBASE_SCHEMA_LIMITS.fontMaxLength,
        DEFAULT_TYPOGRAPHY_SETTINGS.bodyFont
      ) || DEFAULT_TYPOGRAPHY_SETTINGS.bodyFont,
    headingWeight: finiteNumber(raw.headingWeight, DEFAULT_TYPOGRAPHY_SETTINGS.headingWeight),
    bodyWeight: finiteNumber(raw.bodyWeight, DEFAULT_TYPOGRAPHY_SETTINGS.bodyWeight),
    headingSizeScale: finiteNumber(
      raw.headingSizeScale,
      DEFAULT_TYPOGRAPHY_SETTINGS.headingSizeScale
    ),
    bodySizeScale: finiteNumber(raw.bodySizeScale, DEFAULT_TYPOGRAPHY_SETTINGS.bodySizeScale),
    lineHeightScale: finiteNumber(raw.lineHeightScale, DEFAULT_TYPOGRAPHY_SETTINGS.lineHeightScale),
    letterSpacingPx: finiteNumber(raw.letterSpacingPx, DEFAULT_TYPOGRAPHY_SETTINGS.letterSpacingPx),
    textAlign,
    headingUppercase: Boolean(raw.headingUppercase ?? DEFAULT_TYPOGRAPHY_SETTINGS.headingUppercase),
    textShadowStrength: finiteNumber(
      raw.textShadowStrength,
      DEFAULT_TYPOGRAPHY_SETTINGS.textShadowStrength
    ),
    useCustomTextColors: Boolean(
      raw.useCustomTextColors ?? DEFAULT_TYPOGRAPHY_SETTINGS.useCustomTextColors
    ),
    useCustomBodyColor: Boolean(
      raw.useCustomBodyColor ?? DEFAULT_TYPOGRAPHY_SETTINGS.useCustomBodyColor ?? false
    ),
    headingColor: sanitizeHexColor(raw.headingColor, DEFAULT_TYPOGRAPHY_SETTINGS.headingColor),
    bodyColor: sanitizeHexColor(raw.bodyColor, DEFAULT_TYPOGRAPHY_SETTINGS.bodyColor),
    accentColor: sanitizeHexColor(raw.accentColor, DEFAULT_TYPOGRAPHY_SETTINGS.accentColor),
    bodyEmphasisStyle: clampString(
      raw.bodyEmphasisStyle,
      40,
      DEFAULT_TYPOGRAPHY_SETTINGS.bodyEmphasisStyle || 'accent_bar'
    ),
    bodyHighlightColor: sanitizeHexColor(
      raw.bodyHighlightColor,
      DEFAULT_TYPOGRAPHY_SETTINGS.bodyHighlightColor || '#FDE68A'
    ),
    tonality: {
      hueShift: finiteNumber(
        raw.tonality?.hueShift,
        DEFAULT_TYPOGRAPHY_SETTINGS.tonality.hueShift
      ),
      saturation: finiteNumber(
        raw.tonality?.saturation,
        DEFAULT_TYPOGRAPHY_SETTINGS.tonality.saturation
      ),
      lightness: finiteNumber(
        raw.tonality?.lightness,
        DEFAULT_TYPOGRAPHY_SETTINGS.tonality.lightness
      ),
      warmth: finiteNumber(raw.tonality?.warmth, DEFAULT_TYPOGRAPHY_SETTINGS.tonality.warmth),
      scrimOpacity: finiteNumber(
        raw.tonality?.scrimOpacity,
        DEFAULT_TYPOGRAPHY_SETTINGS.tonality.scrimOpacity
      ),
    },
  });
}

/**
 * Recursively strips `undefined` values so Firestore native Maps/Lists never reject a payload.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (value === undefined) return null as unknown as T;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = stripUndefinedDeep(v);
    }
  }
  return out as T;
}

/**
 * Builds a Firestore-safe, blueprint-conformant CarouselProject payload (no base64 blobs, strict volumetric bounds).
 */
export function buildCloudProjectData(ownerId: string, project: SavedCarouselProject) {
  const safeId = sanitizeFirestoreDocId(project.id, 'proj');
  const safeOwnerId = sanitizeFirestoreDocId(ownerId, 'user');
  const rawSlides = Array.isArray(project.carouselResult?.slides)
    ? project.carouselResult.slides
    : [];
  const fallbackCarousel = buildDeterministicCarousel(project.briefing || DEFAULT_BRIEFING);
  const boundedSlides = (
    rawSlides.length >= FIREBASE_SCHEMA_LIMITS.minSlides ? rawSlides : fallbackCarousel.slides
  )
    .slice(0, FIREBASE_SCHEMA_LIMITS.maxSlides)
    .map((s, idx) =>
      stripUndefinedDeep({
        id: sanitizeFirestoreDocId(s?.id || `slide-${idx + 1}`, 'slide'),
        slideNumber: idx + 1,
        kicker: clampString(s?.kicker, 140, `SLIDE 0${idx + 1}`),
        headline: clampString(s?.headline, 300, 'Título do Slide'),
        body: clampString(s?.body, 800, ''),
        visualPrompt: clampString(s?.visualPrompt, 500, ''),
        designTip: clampString(s?.designTip, 350, ''),
        // Never persist base64 images to Firestore documents (kept locally in IndexedDB)
        customImageDataUrl: null,
        customImageName: s?.customImageName ? clampString(s.customImageName, 160, '') : null,
        ...(s?.textPlacement ? { textPlacement: stripUndefinedDeep(s.textPlacement) } : {}),
      })
    );

  const safeBriefing = stripUndefinedDeep({
    theme: clampString(project.briefing?.theme, FIREBASE_SCHEMA_LIMITS.themeMaxLength, ''),
    platform:
      clampString(
        project.briefing?.platform,
        FIREBASE_SCHEMA_LIMITS.platformMaxLength,
        DEFAULT_BRIEFING.platform
      ) || DEFAULT_BRIEFING.platform,
    objective: clampString(project.briefing?.objective, 300, DEFAULT_BRIEFING.objective),
    slideCount: Math.max(
      FIREBASE_SCHEMA_LIMITS.minSlides,
      Math.min(FIREBASE_SCHEMA_LIMITS.maxSlides, Math.round(boundedSlides.length))
    ),
    tone: clampString(project.briefing?.tone, 200, DEFAULT_BRIEFING.tone),
    targetAudience: clampString(
      project.briefing?.targetAudience,
      300,
      DEFAULT_BRIEFING.targetAudience
    ),
    cta: clampString(project.briefing?.cta, 250, DEFAULT_BRIEFING.cta),
    profileHandle: clampString(
      project.briefing?.profileHandle,
      FIREBASE_SCHEMA_LIMITS.profileHandleMaxLength,
      DEFAULT_BRIEFING.profileHandle
    ),
    imageFormat:
      clampString(project.briefing?.imageFormat, 60, DEFAULT_BRIEFING.imageFormat) ||
      DEFAULT_BRIEFING.imageFormat,
    visualStyle:
      clampString(
        project.briefing?.visualStyle,
        FIREBASE_SCHEMA_LIMITS.visualStyleMaxLength,
        DEFAULT_BRIEFING.visualStyle
      ) || DEFAULT_BRIEFING.visualStyle,
    overlayTextOnImage: Boolean(
      project.briefing?.overlayTextOnImage ?? DEFAULT_BRIEFING.overlayTextOnImage
    ),
    scriptModel:
      clampString(project.briefing?.scriptModel, 80, DEFAULT_BRIEFING.scriptModel) ||
      DEFAULT_BRIEFING.scriptModel,
    paletteId:
      clampString(
        project.briefing?.paletteId,
        FIREBASE_SCHEMA_LIMITS.paletteIdMaxLength,
        DEFAULT_BRIEFING.paletteId
      ) || DEFAULT_BRIEFING.paletteId,
    customColors: {
      bg: sanitizeHexColor(project.briefing?.customColors?.bg, DEFAULT_BRIEFING.customColors.bg),
      text: sanitizeHexColor(
        project.briefing?.customColors?.text,
        DEFAULT_BRIEFING.customColors.text
      ),
      accent: sanitizeHexColor(
        project.briefing?.customColors?.accent,
        DEFAULT_BRIEFING.customColors.accent
      ),
    },
    // Strip heavy base64 background photo before saving to Firestore
    globalBackgroundImageDataUrl: null,
    globalBackgroundImageName: project.briefing?.globalBackgroundImageName
      ? clampString(project.briefing.globalBackgroundImageName, 160, '')
      : null,
  });

  const safeHashtags = Array.isArray(project.carouselResult?.hashtags)
    ? project.carouselResult.hashtags
        .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
        .slice(0, FIREBASE_SCHEMA_LIMITS.maxHashtags)
        .map((h) => h.trim().slice(0, 60))
    : [];

  const safeCarouselResult = stripUndefinedDeep({
    title: clampString(
      project.carouselResult?.title,
      FIREBASE_SCHEMA_LIMITS.titleMaxLength,
      safeBriefing.theme || 'Carrossel IA'
    ),
    mentorSummary: clampString(project.carouselResult?.mentorSummary, 1000, ''),
    voiceIntroScript: clampString(project.carouselResult?.voiceIntroScript, 1000, ''),
    caption: clampString(
      project.carouselResult?.caption,
      FIREBASE_SCHEMA_LIMITS.captionMaxLength,
      ''
    ),
    hashtags: safeHashtags,
    slides: boundedSlides,
  });

  const safeTypography = sanitizeCloudTypography(project.typography);

  const safeName =
    clampString(project.name, FIREBASE_SCHEMA_LIMITS.projectNameMaxLength) ||
    clampString(safeBriefing.theme, FIREBASE_SCHEMA_LIMITS.projectNameMaxLength) ||
    'Projeto Carrossel';

  const isoNow = new Date().toISOString();
  const safeUpdatedAtIso =
    typeof project.updatedAt === 'string' && project.updatedAt.length >= 10
      ? project.updatedAt.slice(0, FIREBASE_SCHEMA_LIMITS.isoDateMaxLength)
      : isoNow;

  return {
    id: safeId,
    ownerId: safeOwnerId,
    name: safeName,
    updatedAtIso: safeUpdatedAtIso,
    briefing: safeBriefing,
    carouselResult: safeCarouselResult,
    typography: safeTypography,
    designPlan: project.designPlan ? stripUndefinedDeep(project.designPlan) : null,
    isDesignPlanApplied: Boolean(project.isDesignPlanApplied && project.designPlan),
    designBrief: clampString(project.designBrief, FIREBASE_SCHEMA_LIMITS.designBriefMaxLength, ''),
    designSpecialty: clampString(
      project.designSpecialty,
      FIREBASE_SCHEMA_LIMITS.designSpecialtyMaxLength,
      'completo'
    ),
    copySummary: clampString(project.copySummary, FIREBASE_SCHEMA_LIMITS.copySummaryMaxLength, ''),
  };
}

export function buildCloudBrandKitData(ownerId: string, kit: BrandKitPreset) {
  const safeId = sanitizeFirestoreDocId(kit.id, 'brand');
  const safeOwnerId = sanitizeFirestoreDocId(ownerId, 'user');
  const isoNow = new Date().toISOString();

  return {
    id: safeId,
    ownerId: safeOwnerId,
    name: clampString(kit.name, FIREBASE_SCHEMA_LIMITS.kitNameMaxLength) || 'Kit de Marca',
    createdAtIso:
      typeof kit.createdAt === 'string' && kit.createdAt.length >= 10
        ? kit.createdAt.slice(0, FIREBASE_SCHEMA_LIMITS.isoDateMaxLength)
        : isoNow,
    profileHandle: clampString(
      kit.profileHandle,
      FIREBASE_SCHEMA_LIMITS.profileHandleMaxLength,
      '@maestrosdaia'
    ),
    visualStyle:
      clampString(
        kit.visualStyle,
        FIREBASE_SCHEMA_LIMITS.visualStyleMaxLength,
        DEFAULT_BRIEFING.visualStyle
      ) || DEFAULT_BRIEFING.visualStyle,
    paletteId:
      clampString(
        kit.paletteId,
        FIREBASE_SCHEMA_LIMITS.paletteIdMaxLength,
        DEFAULT_BRIEFING.paletteId
      ) || DEFAULT_BRIEFING.paletteId,
    customColors: {
      bg: sanitizeHexColor(kit.customColors?.bg, DEFAULT_BRIEFING.customColors.bg),
      text: sanitizeHexColor(kit.customColors?.text, DEFAULT_BRIEFING.customColors.text),
      accent: sanitizeHexColor(kit.customColors?.accent, DEFAULT_BRIEFING.customColors.accent),
    },
    typography: sanitizeCloudTypography(kit.typography),
    defaultPlacement: kit.defaultPlacement ? stripUndefinedDeep(kit.defaultPlacement) : null,
  };
}

export function computeProjectCloudFingerprint(ownerId: string, project: SavedCarouselProject): string {
  const normalized = buildCloudProjectData(ownerId, project);
  const { updatedAtIso: _ignored, ...stableFields } = normalized;
  return JSON.stringify(stableFields);
}

/**
 * Merges local and cloud records by ID, keeping local high-res photos while preferring the newest structured edit.
 */
export function mergeProjectsWithCloud(
  localProjects: SavedCarouselProject[],
  cloudProjects: SavedCarouselProject[]
): SavedCarouselProject[] {
  const localMap = new Map(localProjects.map((p) => [p.id, p]));
  const merged = new Map<string, SavedCarouselProject>();

  for (const local of localProjects) {
    merged.set(local.id, local);
  }

  for (const cloud of cloudProjects) {
    const existingLocal = localMap.get(cloud.id);
    if (!existingLocal) {
      merged.set(cloud.id, cloud);
      continue;
    }
    const localTime = Date.parse(existingLocal.updatedAt) || 0;
    const cloudTime = Date.parse(cloud.updatedAt) || 0;
    if (cloudTime >= localTime) {
      // Preserve any local high-res base64 photos that were stripped from Firestore
      merged.set(cloud.id, {
        ...cloud,
        briefing: {
          ...cloud.briefing,
          globalBackgroundImageDataUrl:
            existingLocal.briefing.globalBackgroundImageDataUrl ?? null,
        },
        carouselResult: {
          ...cloud.carouselResult,
          slides: cloud.carouselResult.slides.map((slide, idx) => {
            const matchingLocal =
              existingLocal.carouselResult.slides.find((s) => s.id === slide.id) ||
              existingLocal.carouselResult.slides[idx];
            return {
              ...slide,
              customImageDataUrl: matchingLocal?.customImageDataUrl ?? null,
              customImageName: matchingLocal?.customImageName ?? slide.customImageName ?? null,
            };
          }),
        },
      });
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0)
  );
}

export function mergeBrandKitsWithCloud(
  localKits: BrandKitPreset[],
  cloudKits: BrandKitPreset[]
): BrandKitPreset[] {
  const merged = new Map<string, BrandKitPreset>();
  for (const kit of localKits) {
    merged.set(kit.id, kit);
  }
  for (const kit of cloudKits) {
    if (!merged.has(kit.id)) {
      merged.set(kit.id, kit);
    }
  }
  return Array.from(merged.values()).sort(
    (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
  );
}

// ---------- Authenticated Firestore Operations (Master Gate + Structured Error Handling) ----------

export async function ensureUserProfile(user: User): Promise<void> {
  const uid = sanitizeFirestoreDocId(user.uid, 'user');
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const displayName =
    clampString(user.displayName, FIREBASE_SCHEMA_LIMITS.displayNameMaxLength) ||
    clampString(user.email?.split('@')[0], FIREBASE_SCHEMA_LIMITS.displayNameMaxLength) ||
    'Criador Carrossel IA';
  const photoUrl = sanitizeOptionalHttpsUrl(
    user.photoURL,
    FIREBASE_SCHEMA_LIMITS.photoUrlMaxLength
  );

  let existsSnap = false;
  try {
    const snap = await getDoc(userRef);
    existsSnap = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existsSnap) {
    try {
      await setDoc(userRef, {
        uid,
        displayName,
        photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    try {
      await updateDoc(userRef, {
        displayName,
        photoUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

export async function loadCloudStudioData(uid: string): Promise<{
  projects: SavedCarouselProject[];
  brandKits: BrandKitPreset[];
}> {
  const safeUid = sanitizeFirestoreDocId(uid, 'user');
  const projectsPath = `users/${safeUid}/projects`;
  const kitsPath = `users/${safeUid}/brandKits`;

  let projects: SavedCarouselProject[] = [];
  let brandKits: BrandKitPreset[] = [];

  try {
    const projectsQuery = query(
      collection(db, 'users', safeUid, 'projects'),
      where('ownerId', '==', safeUid),
      limit(FIREBASE_SCHEMA_LIMITS.queryLimit)
    );
    const snap = await getDocs(projectsQuery);
    projects = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: String(data.id || docSnap.id),
        name: String(data.name || 'Projeto na Nuvem'),
        updatedAt: String(data.updatedAtIso || new Date().toISOString()),
        briefing: (data.briefing || DEFAULT_BRIEFING) as CarouselBriefing,
        carouselResult: (data.carouselResult ||
          buildDeterministicCarousel(DEFAULT_BRIEFING)) as GeneratedCarouselResult,
        typography: (data.typography || DEFAULT_TYPOGRAPHY_SETTINGS) as TypographySettings,
        designPlan: (data.designPlan || null) as DesignCopilotPlan | null,
        isDesignPlanApplied: Boolean(data.isDesignPlanApplied && data.designPlan),
        designBrief: typeof data.designBrief === 'string' ? data.designBrief : '',
        designSpecialty: (data.designSpecialty || 'completo') as DesignSpecialtyFocus,
        copySummary: typeof data.copySummary === 'string' ? data.copySummary : '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, projectsPath);
  }

  try {
    const kitsQuery = query(
      collection(db, 'users', safeUid, 'brandKits'),
      where('ownerId', '==', safeUid),
      limit(FIREBASE_SCHEMA_LIMITS.queryLimit)
    );
    const snap = await getDocs(kitsQuery);
    brandKits = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: String(data.id || docSnap.id),
        name: String(data.name || 'Kit na Nuvem'),
        createdAt: String(data.createdAtIso || new Date().toISOString()),
        profileHandle: String(data.profileHandle || '@maestrosdaia'),
        visualStyle: (data.visualStyle || DEFAULT_BRIEFING.visualStyle) as CarouselBriefing['visualStyle'],
        paletteId: String(data.paletteId || DEFAULT_BRIEFING.paletteId),
        customColors: (data.customColors ||
          DEFAULT_BRIEFING.customColors) as CarouselBriefing['customColors'],
        typography: (data.typography || DEFAULT_TYPOGRAPHY_SETTINGS) as TypographySettings,
        ...(data.defaultPlacement
          ? { defaultPlacement: data.defaultPlacement as SlideTextPlacement }
          : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, kitsPath);
  }

  return { projects, brandKits };
}

export async function saveProjectToCloud(
  uid: string,
  project: SavedCarouselProject,
  knownCloudProjectIds: Set<string>
): Promise<string> {
  const safeUid = sanitizeFirestoreDocId(uid, 'user');
  const payload = buildCloudProjectData(safeUid, project);
  const docPath = `users/${safeUid}/projects/${payload.id}`;
  const docRef = doc(db, 'users', safeUid, 'projects', payload.id);

  let docExists = knownCloudProjectIds.has(payload.id);
  if (!docExists) {
    try {
      const existingSnap = await getDoc(docRef);
      docExists = existingSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }

  if (docExists) {
    try {
      const { id: _id, ownerId: _ownerId, ...mutableFields } = payload;
      await updateDoc(docRef, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
      knownCloudProjectIds.add(payload.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownCloudProjectIds.add(payload.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  return payload.id;
}

export async function deleteProjectFromCloud(
  uid: string,
  projectId: string,
  knownCloudProjectIds: Set<string>
): Promise<void> {
  const safeUid = sanitizeFirestoreDocId(uid, 'user');
  const safeId = sanitizeFirestoreDocId(projectId, 'proj');
  const docPath = `users/${safeUid}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'projects', safeId));
    knownCloudProjectIds.delete(safeId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveBrandKitToCloud(
  uid: string,
  kit: BrandKitPreset,
  knownCloudKitIds: Set<string>
): Promise<string> {
  const safeUid = sanitizeFirestoreDocId(uid, 'user');
  const payload = buildCloudBrandKitData(safeUid, kit);
  const docPath = `users/${safeUid}/brandKits/${payload.id}`;
  const docRef = doc(db, 'users', safeUid, 'brandKits', payload.id);

  let docExists = knownCloudKitIds.has(payload.id);
  if (!docExists) {
    try {
      const existingSnap = await getDoc(docRef);
      docExists = existingSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }

  if (docExists) {
    try {
      const { id: _id, ownerId: _ownerId, createdAtIso: _createdAtIso, ...mutableFields } = payload;
      await updateDoc(docRef, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
      knownCloudKitIds.add(payload.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownCloudKitIds.add(payload.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  return payload.id;
}

export async function deleteBrandKitFromCloud(
  uid: string,
  kitId: string,
  knownCloudKitIds: Set<string>
): Promise<void> {
  const safeUid = sanitizeFirestoreDocId(uid, 'user');
  const safeId = sanitizeFirestoreDocId(kitId, 'brand');
  const docPath = `users/${safeUid}/brandKits/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'brandKits', safeId));
    knownCloudKitIds.delete(safeId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * LGPD Right to Erasure: removes all user-owned subcollection documents (projects & brandKits)
 * and finally deletes the user's parent profile document (/users/{uid}).
 */
export async function purgeAllUserCloudData(uid: string): Promise<{
  deletedProjects: number;
  deletedBrandKits: number;
  deletedProfile: boolean;
}> {
  const safeUid = sanitizeFirestoreDocId(uid, 'user');
  const userRef = doc(db, 'users', safeUid);
  let profileExists = false;

  try {
    const snap = await getDoc(userRef);
    profileExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${safeUid}`);
  }

  // Respect Master Gate: subcollection queries require parent /users/{uid} to exist
  if (!profileExists) {
    return { deletedProjects: 0, deletedBrandKits: 0, deletedProfile: false };
  }

  let deletedProjects = 0;
  let deletedBrandKits = 0;

  const MAX_PURGE_PAGES = 10;

  try {
    for (let page = 0; page < MAX_PURGE_PAGES; page++) {
      const projectsSnap = await getDocs(
        query(
          collection(db, 'users', safeUid, 'projects'),
          where('ownerId', '==', safeUid),
          limit(FIREBASE_SCHEMA_LIMITS.queryLimit)
        )
      );
      if (projectsSnap.empty) break;
      for (const d of projectsSnap.docs) {
        await deleteDoc(d.ref);
        deletedProjects += 1;
      }
      if (projectsSnap.size < FIREBASE_SCHEMA_LIMITS.queryLimit) break;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/projects`);
  }

  try {
    for (let page = 0; page < MAX_PURGE_PAGES; page++) {
      const kitsSnap = await getDocs(
        query(
          collection(db, 'users', safeUid, 'brandKits'),
          where('ownerId', '==', safeUid),
          limit(FIREBASE_SCHEMA_LIMITS.queryLimit)
        )
      );
      if (kitsSnap.empty) break;
      for (const d of kitsSnap.docs) {
        await deleteDoc(d.ref);
        deletedBrandKits += 1;
      }
      if (kitsSnap.size < FIREBASE_SCHEMA_LIMITS.queryLimit) break;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/brandKits`);
  }

  let deletedProfile = false;
  try {
    await deleteDoc(userRef);
    deletedProfile = true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}`);
  }

  return { deletedProjects, deletedBrandKits, deletedProfile };
}

