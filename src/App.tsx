import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import JSZip from 'jszip';
import {
  Sparkles,
  Download,
  FolderArchive,
  Upload,
  Trash2,
  Copy,
  Check,
  Image as ImageIcon,
  Sliders,
  FileText,
  Volume2,
  CopyCheck,
  Undo2,
  Redo2,
  FolderKanban,
  Mic,
  ChevronLeft,
  ChevronRight,
  Palette,
  Loader2,
  Cloud,
  LogIn,
} from 'lucide-react';
import {
  PLATFORMS,
  IMAGE_FORMATS,
  VISUAL_STYLES,
  SCRIPT_MODELS,
  COLOR_PALETTES,
  DEFAULT_BRIEFING,
  getPlatformSpec,
  getImageFormatSpec,
  getActiveColors,
  getContextualFieldCopilotGuide,
  buildDeterministicCarousel,
  formatSlideFilename,
  validateBriefing,
  type BriefingFieldId,
  type CarouselBriefing,
  type FieldCopilotGuide,
  type GeneratedCarouselResult,
  type ImageFormatId,
  type PlatformId,
  type ScriptModelId,
  type SlideItem,
  type VisualStyleId,
} from './utils/carouselLogic';
import type {
  AuditHandoffPacket,
  SurgicalAuditFixPatch,
} from './utils/multidisciplinaryAuditEngine';
import type { SlideQrCodeConfig } from './utils/qrCodeLogic';
import { FieldCopilotTrigger } from './components/FieldCopilotTrigger';
import { CanvasSlideRenderer } from './components/CanvasSlideRenderer';
import { TypographyStudioPanel } from './components/TypographyStudioPanel';
import { CarouselDecisionAuditPanel } from './components/CarouselDecisionAuditPanel';
import { CopyCopilotPanel } from './components/CopyCopilotPanel';
import { DesignCopilotPanel } from './components/DesignCopilotPanel';
import { BrandDnaPanel } from './components/BrandDnaPanel';
import { SocialShareExportPanel } from './components/SocialShareExportPanel';
import { EditorialStepperBar } from './components/EditorialStepperBar';
import { VoiceMentorDrawer } from './components/VoiceMentorDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { GuidedPilotBar } from './components/GuidedPilotBar';
import { NicheTemplatesGallery } from './components/NicheTemplatesGallery';
import {
  applyNicheTemplateToWorkspace,
  evaluateStagePilotReadiness,
  type EditorialNicheTemplate,
  type WorkspaceComplexityMode,
} from './utils/editorialNicheTemplates';
import { FloatingToast } from './components/FloatingToast';
import { ProjectsAndBackupModal } from './components/ProjectsAndBackupModal';
import { AccountAuthModal } from './components/AccountAuthModal';
import { StudioErrorBoundary } from './components/ErrorBoundary';
import { apiFetch } from './utils/apiClient';
import {
  SlideStudioWorkspace,
  type StudioViewMode,
} from './components/SlideStudioWorkspace';
import { StrategicPresetField } from './components/StrategicPresetField';
import { BriefingGuidedTour } from './components/BriefingGuidedTour';
import { AdaptiveEditorialSystemPanel } from './components/AdaptiveEditorialSystemPanel';
import { BriefingIntelligenceStudio } from './components/BriefingIntelligenceStudio';
import { applyGuidedExampleToBriefing } from './utils/briefingTourLogic';
import {
  auditBriefingHeuristics,
  autoCalibrateBriefingHeuristics,
  exportExecutiveBriefingMarkdown,
  isFormatCompatibleWithPlatform,
  type BriefingArchitectResult,
  type BriefingFunnelStage,
} from './utils/briefingIntelligenceLogic';
import {
  DEFAULT_EDITORIAL_PLANNING_OVERRIDES,
  buildCognitiveReasoningMatrix,
  buildContextProfileFromBriefing,
  getFamiliarityOption,
  getSensitivityOption,
  getTimelinessOption,
  type EditorialPlanningOverrides,
} from './utils/contextualProfileAndMemory';
import {
  buildSlideFromArchetype,
  findAndReplaceInSlides,
  reorderSlidesByIndex,
  standardizeDeckKickers,
  type SlideArchetypeId,
  type StudioSlidePolishMode,
} from './utils/slideStudioEngine';
import {
  buildContextualStrategyPresets,
  buildThemeSignature,
  combineStrategyFieldValue,
  type StrategyPresetPack,
} from './utils/briefingStrategyPresets';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  buildGoogleFontsUrl,
  buildFallbackTypographySuggestions,
  buildFallbackBodyTypographySuggestions,
  getContrastRatio,
  type BodyTypographySuggestion,
  type FontPairingSuggestion,
  type TypographySettings,
} from './utils/typographyLogic';
import type { BrandDnaProfile } from './utils/brandDnaSchema';
import {
  buildBrandDnaArtApplication,
  buildBrandDnaCopilotContext,
  suggestHighContrastTextForBg,
  type BrandDnaCustomPalette,
  type BrandDnaRollbackSnapshot,
  type BrandDnaWcagAlert,
} from './utils/brandDnaApplication';
import {
  createSavedBrandDnaRecord,
  deleteSavedBrandDna,
  loadSavedBrandDnas,
  mergeImportedBrandDnas,
  saveSavedBrandDnas,
  upsertSavedBrandDna,
  type SavedBrandDnaRecord,
} from './utils/brandDnaStorage';
import {
  GOLDEN_RULE_MIN_SLIDE_PERCENT,
  buildAuditBeforeAfterComparison,
  getSlidesBelowScoreThreshold,
  type AuditBeforeAfterComparison,
  type CarouselDecisionReport,
} from './utils/decisionLogic';
import {
  DEFAULT_COPY_DIRECTOR_CONFIG,
  applySafeLocalTypographyFixes,
  formatNumberedCopyScript,
  mergeCopyIntoCarouselSlides,
  normalizeCopyCopilotSlides,
  type CopyCopilotResult,
  type CopyCopilotSlide,
  type CopyDirectorConfig,
  type CopyHookVariant,
  type CopySlideRewriteIntent,
} from './utils/copyCopilotLogic';
import {
  DEFAULT_DESIGN_DIRECTOR_CONFIG,
  applyConceptVariantToDesignPlan,
  autoFixDesignPlanHeuristics,
  buildTypographyFromDesignPlan,
  type DesignConceptVariant,
  type DesignCopilotPlan,
  type DesignDirectorConfig,
  type DesignSpecialtyFocus,
  type SlideDesignOverride,
  type SlideDesignTacticId,
} from './utils/designCopilotLogic';
import type { CarouselQualityMeta, HookAlternative } from './utils/editorialExcellence';
import {
  getTextPlacementZoneSpec,
  type SlideTextPlacement,
} from './utils/textPlacementLogic';
import {
  applyLocalImageToAllSlides,
  applyLocalImageToSingleSlide,
  applyPlacementToAllSlides,
  clearLocalImageFromAllSlides,
  clearLocalImageFromSingleSlide,
  countSlidesWithLocalImage,
} from './utils/slideBulkSyncLogic';
import {
  addSlideToCarousel,
  buildStudioBackupPayload,
  createInitialHistoryState,
  createProjectId,
  deleteSlideFromCarousel,
  duplicateSlideInCarousel,
  loadPersistedStudioState,
  moveSlideInCarousel,
  parseAndValidateStudioBackup,
  persistStudioState,
  pushHistorySnapshot,
  stepRedoHistory,
  stepUndoHistory,
  type BrandKitPreset,
  type HistorySnapshot,
  type HistoryStackState,
  type SavedCarouselProject,
  type StorageBackendUsed,
} from './utils/projectStorageLogic';
import {
  computeEditorialProgress,
  getEditorialStepSpec,
  getNextEditorialStepId,
  getPrevEditorialStepId,
  type EditorialStepId,
} from './utils/editorialWorkflowLogic';
import { renderSlideToCanvas } from './utils/slideCanvasEngine';
import { useFirebaseAuth } from './contexts/FirebaseAuthContext';
import {
  computeProjectCloudFingerprint,
  deleteBrandKitFromCloud,
  deleteProjectFromCloud,
  ensureUserProfile,
  loadCloudStudioData,
  mergeBrandKitsWithCloud,
  mergeProjectsWithCloud,
  saveBrandKitToCloud,
  saveProjectToCloud,
} from './utils/firebaseStudioSync';

const GUIDED_TOUR_FIELDS: BriefingFieldId[] = [
  'theme',
  'platform',
  'imageFormat',
  'objective',
  'slideCount',
  'tone',
  'targetAudience',
  'cta',
  'profileHandle',
  'visualStyle',
  'backgroundImage',
  'scriptModel',
  'colorPalette',
];

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  // Core Workspace State
  const [briefing, setBriefing] = useState<CarouselBriefing>(DEFAULT_BRIEFING);
  const [carouselResult, setCarouselResult] = useState<GeneratedCarouselResult>(() =>
    buildDeterministicCarousel(DEFAULT_BRIEFING)
  );
  const [typography, setTypography] = useState<TypographySettings>(DEFAULT_TYPOGRAPHY_SETTINGS);

  // Editorial Pipeline Navigation & UI Overlays
  const [activeStep, setActiveStep] = useState<EditorialStepId>('briefing');
  const [activeSlideId, setActiveSlideId] = useState<string>('slide-1');
  const [studioViewMode, setStudioViewMode] = useState<StudioViewMode>('stage');
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [isVoiceDrawerOpen, setIsVoiceDrawerOpen] = useState(false);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  // Persistence, Projects Library, Brand Kits & Undo/Redo History
  const [activeProjectId, setActiveProjectId] = useState<string>('proj-default');
  const [activeProjectName, setActiveProjectName] = useState<string>(DEFAULT_BRIEFING.theme);
  const [savedProjects, setSavedProjects] = useState<SavedCarouselProject[]>([]);
  const [brandKits, setBrandKits] = useState<BrandKitPreset[]>([]);
  const [storageBackend, setStorageBackend] = useState<StorageBackendUsed>('indexeddb');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [isHydratedFromStorage, setIsHydratedFromStorage] = useState(false);
  const [hasExportedOnce, setHasExportedOnce] = useState(false);
  const [historyState, setHistoryState] = useState<HistoryStackState>(() =>
    createInitialHistoryState()
  );

  // Firebase Auth & Firestore Cloud Sync State
  const {
    user: cloudUser,
    authReady,
    isSigningIn,
    authError,
    authErrorMeta,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signOutUser,
  } = useFirebaseAuth();
  const [cloudSyncState, setCloudSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    'idle'
  );
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const knownCloudProjectIdsRef = useRef<Set<string>>(new Set());
  const knownCloudKitIdsRef = useRef<Set<string>>(new Set());
  const lastSyncedProjectFingerprintRef = useRef<string>('');
  const cloudProfileReadyUidRef = useRef<string | null>(null);
  const savedProjectsRef = useRef<SavedCarouselProject[]>(savedProjects);
  const brandKitsRef = useRef<BrandKitPreset[]>(brandKits);
  const activeProjectIdRef = useRef<string>(activeProjectId);

  useEffect(() => {
    savedProjectsRef.current = savedProjects;
  }, [savedProjects]);

  useEffect(() => {
    brandKitsRef.current = brandKits;
  }, [brandKits]);

  useEffect(() => {
    activeProjectIdRef.current = activeProjectId;
  }, [activeProjectId]);

  // Copilot, Validation & Toast Feedback
  const [activeFieldId, setActiveFieldId] = useState<BriefingFieldId>('theme');
  const [activeGuide, setActiveGuide] = useState<FieldCopilotGuide>(() =>
    getContextualFieldCopilotGuide('theme', DEFAULT_BRIEFING)
  );
  const [isLoadingCopilotField, setIsLoadingCopilotField] = useState<BriefingFieldId | null>(null);
  const [aiStrategyPack, setAiStrategyPack] = useState<StrategyPresetPack | null>(null);
  const [isLoadingStrategyPresets, setIsLoadingStrategyPresets] = useState(false);
  const [isGeneratingCarousel, setIsGeneratingCarousel] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [planningOverrides, setPlanningOverrides] = useState<EditorialPlanningOverrides>(
    DEFAULT_EDITORIAL_PLANNING_OVERRIDES
  );
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceComplexityMode>(() => {
    try {
      const saved = window.localStorage.getItem('carrossel_ia_workspace_mode');
      return saved === 'advanced' ? 'advanced' : 'essential';
    } catch {
      return 'essential';
    }
  });
  const [approvedSteps, setApprovedSteps] = useState<Partial<Record<EditorialStepId, boolean>>>({});
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [showBriefingAdvanced, setShowBriefingAdvanced] = useState(false);
  const [showDesignAdvanced, setShowDesignAdvanced] = useState(false);

  const handleChangeWorkspaceMode = useCallback((mode: WorkspaceComplexityMode) => {
    setWorkspaceMode(mode);
    try {
      window.localStorage.setItem('carrossel_ia_workspace_mode', mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangePlanningOverrides = useCallback((patch: Partial<EditorialPlanningOverrides>) => {
    setPlanningOverrides((prev) => ({ ...prev, ...patch }));
  }, []);

  const activeEditorialContextProfile = useMemo(
    () =>
      buildContextProfileFromBriefing(briefing, {
        ...(!planningOverrides.autoSyncMode && planningOverrides.familiarityOverride !== 'auto'
          ? { familiarity: planningOverrides.familiarityOverride }
          : {}),
        ...(!planningOverrides.autoSyncMode && planningOverrides.sensitivityOverride !== 'auto'
          ? { sensitivity: planningOverrides.sensitivityOverride }
          : {}),
        ...(!planningOverrides.autoSyncMode && planningOverrides.timelinessOverride !== 'auto'
          ? { timeliness: planningOverrides.timelinessOverride }
          : {}),
        cognitiveFocus: planningOverrides.autoSyncMode ? 'auto' : planningOverrides.cognitiveFocus,
        constraints: planningOverrides.constraints,
      }),
    [briefing, planningOverrides]
  );

  const activeCognitiveMatrix = useMemo(
    () => buildCognitiveReasoningMatrix(activeEditorialContextProfile),
    [activeEditorialContextProfile]
  );

  const liveBriefingAudit = useMemo(() => auditBriefingHeuristics(briefing), [briefing]);

  const activeStrategyPack = useMemo<StrategyPresetPack>(() => {
    const signature = buildThemeSignature(briefing);
    if (aiStrategyPack && aiStrategyPack.themeSignature === signature) {
      return aiStrategyPack;
    }
    return buildContextualStrategyPresets(briefing);
  }, [aiStrategyPack, briefing.theme, briefing.platform, briefing.objective]);

  const handleGenerateAiStrategyPresets = useCallback(async () => {
    setIsLoadingStrategyPresets(true);
    setStatusBanner('A IA está criando 7 sugestões estratégicas sob medida para o seu tema...');
    try {
      const response = await apiFetch('/api/briefing/strategy-presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          cognitiveContext: activeCognitiveMatrix.serverPromptDirective,
        }),
      });
      if (!response.ok) {
        throw new Error('Falha ao gerar sugestões estratégicas');
      }
      const data = await response.json();
      if (data?.pack) {
        setAiStrategyPack(data.pack as StrategyPresetPack);
        setStatusBanner(
          data.source === 'gemini'
            ? `IA gerou 7 opções sob medida por campo para "${data.pack.domainLabel}"!`
            : `Sugestões estratégicas atualizadas para "${data.pack.domainLabel}"!`
        );
      }
    } catch {
      const fallback = buildContextualStrategyPresets(briefing);
      setAiStrategyPack(fallback);
      setStatusBanner(`Sugestões contextuais atualizadas para "${fallback.domainLabel}".`);
    } finally {
      setIsLoadingStrategyPresets(false);
    }
  }, [briefing, activeCognitiveMatrix.serverPromptDirective]);

  const handleApplyStrategyCombo = useCallback(
    (mode: 'ideal' | 'autoridade' | 'conversao' | 'multi_publico') => {
      const { objectives, tones, audiences, ctas } = activeStrategyPack;
      const pickByPattern = <T extends { label: string; tag: string; value: string; recommended?: boolean }>(
        list: T[],
        pattern: RegExp,
        fallbackIndex = 0
      ): T | undefined =>
        list.find((item) => pattern.test(`${item.label} ${item.tag} ${item.value}`)) ||
        list[Math.min(fallbackIndex, Math.max(0, list.length - 1))];

      let chosenObjective: (typeof objectives)[number] | undefined =
        objectives.find((o) => o.recommended) || objectives[0];
      let chosenTone: (typeof tones)[number] | undefined =
        tones.find((t) => t.recommended) || tones[0];
      let chosenAudience = audiences.find((a) => a.recommended)?.value || audiences[0]?.value || '';
      let chosenCta: (typeof ctas)[number] | undefined =
        ctas.find((c) => c.recommended) || ctas[0];
      let comboTitle = 'Combo Ideal';

      if (mode === 'autoridade') {
        comboTitle = 'Combo Autoridade & Salvamentos';
        chosenObjective = pickByPattern(objectives, /autoridade|salvamento|educa/i, 1);
        chosenTone = pickByPattern(tones, /didatico|tecnico|executivo|confiante|inspirador/i, 1);
        chosenAudience =
          pickByPattern(audiences, /decisor|lider|empreendedor|especialista|profission/i, 1)?.value ||
          chosenAudience;
        chosenCta = pickByPattern(ctas, /salv|guard|compartilh|consultar/i, 1);
      } else if (mode === 'conversao') {
        comboTitle = 'Combo Conversão Direta';
        chosenObjective = pickByPattern(objectives, /clique|venda|convers|lead|download|bio|inscric/i, 2);
        chosenTone = pickByPattern(tones, /persuasivo|direto|urgencia|provocativo|confiante/i, 2);
        chosenAudience =
          pickByPattern(audiences, /comprador|decisor|pronto|interessado|cliente/i, 2)?.value ||
          chosenAudience;
        chosenCta = pickByPattern(ctas, /link|bio|comente|direct|baix|acesse|clique|whatsapp/i, 2);
      } else if (mode === 'multi_publico') {
        comboTitle = 'Combo Multi-Público (Somado)';
        const firstAud = audiences[0]?.value || '';
        const secondAud = audiences[1]?.value || '';
        chosenAudience = combineStrategyFieldValue(firstAud, secondAud);
        chosenObjective = pickByPattern(objectives, /compartilh|alcance|comunidade|salvamento/i, 3);
        chosenTone = pickByPattern(tones, /conversacional|acolhedor|storytelling|didatico/i, 0);
        chosenCta = pickByPattern(ctas, /compartilh|envie|marque|grupo|salv/i, 3);
      }

      setBriefing((prev) => ({
        ...prev,
        objective: chosenObjective?.value || prev.objective,
        tone: chosenTone?.value || prev.tone,
        targetAudience: chosenAudience || prev.targetAudience,
        cta: chosenCta?.value || prev.cta,
      }));
      setStatusBanner(
        `${comboTitle} aplicado aos 4 campos estratégicos (${activeStrategyPack.domainLabel})!`
      );
    },
    [activeStrategyPack]
  );

  const handleApplyRecommendedStrategyCombo = useCallback(() => {
    handleApplyStrategyCombo('ideal');
  }, [handleApplyStrategyCombo]);

  // Voice & Audio state
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [lastMentorReply, setLastMentorReply] = useState<string | null>(null);
  const [guidedStepIndex, setGuidedStepIndex] = useState<number | null>(null);
  const [tourExampleRollbackBriefing, setTourExampleRollbackBriefing] =
    useState<CarouselBriefing | null>(null);

  // Optional Bulk Sync & Export State
  const [syncPlacementToAllSlides, setSyncPlacementToAllSlides] = useState(false);
  const [applySlidePhotoToAll, setApplySlidePhotoToAll] = useState(false);
  const [applyGlobalPhotoToAllSlides, setApplyGlobalPhotoToAllSlides] = useState(true);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const renderedDataUrlsRef = useRef<Record<string, string>>({});
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const globalFileInputRef = useRef<HTMLInputElement | null>(null);

  // Typography AI Suggestions
  const [aiPairings, setAiPairings] = useState<FontPairingSuggestion[]>(() =>
    buildFallbackTypographySuggestions(
      DEFAULT_BRIEFING.visualStyle,
      DEFAULT_BRIEFING.theme,
      DEFAULT_BRIEFING.tone
    )
  );
  const [aiAnalysisSummary, setAiAnalysisSummary] = useState<string | null>(
    'Selecione um estilo visual ou clique em "Analisar Estilo e Sugerir Fontes com IA" para receber combinações sob medida do Google Fonts.'
  );
  const [aiTypographyVoiceScript, setAiTypographyVoiceScript] = useState<string | null>(null);
  const [isAnalyzingTypography, setIsAnalyzingTypography] = useState(false);
  const [bodyAiSuggestions, setBodyAiSuggestions] = useState<BodyTypographySuggestion[]>(() =>
    buildFallbackBodyTypographySuggestions(
      DEFAULT_BRIEFING.visualStyle,
      DEFAULT_TYPOGRAPHY_SETTINGS.headingFont,
      getActiveColors(DEFAULT_BRIEFING).bg,
      DEFAULT_BRIEFING.tone
    )
  );
  const [isAnalyzingBodyTypography, setIsAnalyzingBodyTypography] = useState(false);

  // Calibrated Sort, Score & Decide Audit state (Marketing 4.0 + Surgical Rollback)
  const [decisionReport, setDecisionReport] = useState<CarouselDecisionReport | null>(null);
  const [qualityMeta, setQualityMeta] = useState<CarouselQualityMeta | null>(null);
  const [hookAlternatives, setHookAlternatives] = useState<HookAlternative[]>([]);
  const [isEvaluatingDecisions, setIsEvaluatingDecisions] = useState(false);
  const [isOptimizingFromAudit, setIsOptimizingFromAudit] = useState(false);
  const [polishingSlideId, setPolishingSlideId] = useState<string | null>(null);
  const [isBatchPolishingWeakSlides, setIsBatchPolishingWeakSlides] = useState(false);
  const [lastOptimizationSummary, setLastOptimizationSummary] = useState<string | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [auditComparison, setAuditComparison] = useState<AuditBeforeAfterComparison | null>(null);
  const [auditRollbackSnapshot, setAuditRollbackSnapshot] = useState<{
    carouselResult: GeneratedCarouselResult;
    report: CarouselDecisionReport | null;
    qualityMeta: CarouselQualityMeta | null;
  } | null>(null);
  const [activeAuditHandoff, setActiveAuditHandoff] = useState<AuditHandoffPacket | null>(null);

  // Dedicated Copiloto de Copy state
  const [copySummary, setCopySummary] = useState('');
  const [copyDirectorConfig, setCopyDirectorConfig] = useState<CopyDirectorConfig>(
    DEFAULT_COPY_DIRECTOR_CONFIG
  );
  const [copyResult, setCopyResult] = useState<CopyCopilotResult | null>(null);
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [isProofreadingCopy, setIsProofreadingCopy] = useState(false);
  const [rewritingCopySlideNumber, setRewritingCopySlideNumber] = useState<number | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  // Dedicated Copiloto de Design state
  const [designBrief, setDesignBrief] = useState('');
  const [designSpecialty, setDesignSpecialty] = useState<DesignSpecialtyFocus>('completo');
  const [designDirectorConfig, setDesignDirectorConfig] = useState<DesignDirectorConfig>(
    DEFAULT_DESIGN_DIRECTOR_CONFIG
  );
  const [designPlan, setDesignPlan] = useState<DesignCopilotPlan | null>(null);
  const [redesigningDesignSlideNumber, setRedesigningDesignSlideNumber] = useState<number | null>(
    null
  );

  // Briefing Intelligence Studio & AI Briefing Architect state
  const [briefingArchitectResult, setBriefingArchitectResult] =
    useState<BriefingArchitectResult | null>(null);
  const [isArchitectingBriefing, setIsArchitectingBriefing] = useState(false);
  const [briefingArchitectError, setBriefingArchitectError] = useState<string | null>(null);
  const [briefingRollbackSnapshot, setBriefingRollbackSnapshot] =
    useState<CarouselBriefing | null>(null);

  const handleCopyBriefingMarkdown = useCallback(async () => {
    const md = exportExecutiveBriefingMarkdown(
      briefing,
      briefingArchitectResult,
      activeCognitiveMatrix
    );
    try {
      await navigator.clipboard.writeText(md);
      setStatusBanner('Briefing executivo (.md) copiado para a área de transferência!');
    } catch {
      setStatusBanner('Não foi possível copiar automaticamente; use o botão "Baixar .md".');
    }
  }, [briefing, briefingArchitectResult, activeCognitiveMatrix]);

  const handleDownloadBriefingMarkdown = useCallback(() => {
    const md = exportExecutiveBriefingMarkdown(
      briefing,
      briefingArchitectResult,
      activeCognitiveMatrix
    );
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefing-editorial-${briefing.platform}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusBanner('Briefing executivo exportado em Markdown (.md).');
  }, [briefing, briefingArchitectResult, activeCognitiveMatrix]);

  const handleAutoFixLiveBriefing = useCallback(() => {
    const calibrated = autoCalibrateBriefingHeuristics(briefing);
    setBriefingRollbackSnapshot(briefing);
    setBriefing(calibrated);
    setStatusBanner('Briefing calibrado automaticamente para prontidão máxima (Desfazer disponível na Central).');
  }, [briefing]);

  // Brand DNA (Etapa 4 & 5: saved brands persistence, custom brand palettes, active Copilot context, WCAG & rollback)
  const [savedBrandDnas, setSavedBrandDnas] = useState<SavedBrandDnaRecord[]>([]);
  const [brandDnaPalettes, setBrandDnaPalettes] = useState<BrandDnaCustomPalette[]>([]);
  const [activeBrandDna, setActiveBrandDna] = useState<BrandDnaProfile | null>(null);
  const [brandDnaRollback, setBrandDnaRollback] = useState<BrandDnaRollbackSnapshot | null>(null);
  const [brandDnaWcagAlert, setBrandDnaWcagAlert] = useState<BrandDnaWcagAlert | null>(null);
  const [appliedBrandPaletteName, setAppliedBrandPaletteName] = useState<string | null>(null);
  const [appliedBrandContrastRatio, setAppliedBrandContrastRatio] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    loadSavedBrandDnas().then((loaded) => {
      if (!active || loaded.length === 0) return;
      setSavedBrandDnas(loaded);
      setBrandDnaPalettes((prev) => {
        const mergedMap = new Map<string, BrandDnaCustomPalette>();
        for (const p of prev) mergedMap.set(p.id, p);
        for (const rec of loaded) mergedMap.set(rec.palette.id, rec.palette);
        return Array.from(mergedMap.values());
      });
    });
    return () => {
      active = false;
    };
  }, []);
  const [isDesignPlanApplied, setIsDesignPlanApplied] = useState(false);
  const [isGeneratingDesign, setIsGeneratingDesign] = useState(false);
  const [designError, setDesignError] = useState<string | null>(null);

  // Direct Social Share & Multi-Format Export focus state
  const [shareFocus, setShareFocus] = useState<{ slideNumber: number | null; nonce: number }>({
    slideNumber: null,
    nonce: 0,
  });

  const captionTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
    };
  }, []);

  // Helper: Capture current studio snapshot for Undo/Redo
  const getCurrentSnapshot = useCallback((): HistorySnapshot => {
    return {
      briefing,
      carouselResult,
      typography,
      designPlan,
      isDesignPlanApplied,
    };
  }, [briefing, carouselResult, typography, designPlan, isDesignPlanApplied]);

  const buildCurrentProjectRecord = useCallback((): SavedCarouselProject => {
    return {
      id: activeProjectId,
      name: activeProjectName.trim() || briefing.theme || 'Projeto Carrossel',
      updatedAt: new Date().toISOString(),
      briefing,
      carouselResult,
      typography,
      designPlan,
      isDesignPlanApplied,
      designBrief,
      designSpecialty,
      copySummary,
    };
  }, [
    activeProjectId,
    activeProjectName,
    briefing,
    carouselResult,
    copySummary,
    designBrief,
    designPlan,
    designSpecialty,
    isDesignPlanApplied,
    typography,
  ]);

  const recordUndoSnapshot = useCallback(() => {
    setHistoryState((prev) => pushHistorySnapshot(prev, getCurrentSnapshot()));
  }, [getCurrentSnapshot]);

  const applyStudioSnapshot = useCallback((snapshot: HistorySnapshot) => {
    setBriefing(snapshot.briefing);
    setCarouselResult(snapshot.carouselResult);
    setTypography(snapshot.typography);
    setDesignPlan(snapshot.designPlan);
    setIsDesignPlanApplied(snapshot.isDesignPlanApplied);
    if (snapshot.carouselResult.slides[0]) {
      setActiveSlideId((prevId) =>
        snapshot.carouselResult.slides.some((s) => s.id === prevId)
          ? prevId
          : snapshot.carouselResult.slides[0].id
      );
    }
  }, []);

  const handleUndo = useCallback(() => {
    const { nextHistory, restored } = stepUndoHistory(historyState, getCurrentSnapshot());
    if (!restored) return;
    setHistoryState(nextHistory);
    applyStudioSnapshot(restored);
    setStatusBanner('Alteração desfeita com sucesso.');
  }, [applyStudioSnapshot, getCurrentSnapshot, historyState]);

  const handleRedo = useCallback(() => {
    const { nextHistory, restored } = stepRedoHistory(historyState, getCurrentSnapshot());
    if (!restored) return;
    setHistoryState(nextHistory);
    applyStudioSnapshot(restored);
    setStatusBanner('Alteração refeita com sucesso.');
  }, [applyStudioSnapshot, getCurrentSnapshot, historyState]);

  // Keep activeSlideId valid whenever slides change
  useEffect(() => {
    if (
      carouselResult.slides.length > 0 &&
      !carouselResult.slides.some((s) => s.id === activeSlideId)
    ) {
      setActiveSlideId(carouselResult.slides[0].id);
    }
  }, [activeSlideId, carouselResult.slides]);

  // Hydrate persisted state from IndexedDB / localStorage on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { activeProject, projects, brandKits: loadedKits, backend } =
          await loadPersistedStudioState();
        if (cancelled) return;
        setStorageBackend(backend);

        if (activeProject) {
          setBriefing(activeProject.briefing);
          setCarouselResult(activeProject.carouselResult);
          setTypography(activeProject.typography);
          setDesignPlan(activeProject.designPlan);
          setIsDesignPlanApplied(activeProject.isDesignPlanApplied);
          setActiveProjectId(activeProject.id || 'proj-default');
          setActiveProjectName(
            activeProject.name || activeProject.briefing.theme || 'Projeto Carrossel'
          );
          if (typeof activeProject.designBrief === 'string') setDesignBrief(activeProject.designBrief);
          if (activeProject.designSpecialty) setDesignSpecialty(activeProject.designSpecialty);
          if (typeof activeProject.copySummary === 'string') setCopySummary(activeProject.copySummary);
          setSavedProjects(projects.length > 0 ? projects : [activeProject]);
          setBrandKits(loadedKits || []);
          if (activeProject.carouselResult.slides[0]) {
            setActiveSlideId(activeProject.carouselResult.slides[0].id);
          }
          setLastSavedAt(formatTimeNow());
        } else {
          const initialProject: SavedCarouselProject = {
            id: 'proj-default',
            name: DEFAULT_BRIEFING.theme,
            updatedAt: new Date().toISOString(),
            briefing: DEFAULT_BRIEFING,
            carouselResult: buildDeterministicCarousel(DEFAULT_BRIEFING),
            typography: DEFAULT_TYPOGRAPHY_SETTINGS,
            designPlan: null,
            isDesignPlanApplied: false,
          };
          setSavedProjects([initialProject]);
        }
      } catch {
        if (!cancelled) {
          setStorageBackend('memory');
        }
      } finally {
        if (!cancelled) {
          setIsHydratedFromStorage(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced auto-save to IndexedDB / localStorage whenever workspace changes
  useEffect(() => {
    if (!isHydratedFromStorage) return;
    const timer = window.setTimeout(() => {
      const activeProjectRecord = buildCurrentProjectRecord();
      const updatedProjects = savedProjects.some((p) => p.id === activeProjectRecord.id)
        ? savedProjects.map((p) => (p.id === activeProjectRecord.id ? activeProjectRecord : p))
        : [activeProjectRecord, ...savedProjects];

      persistStudioState({
        activeProject: activeProjectRecord,
        projects: updatedProjects,
        brandKits,
      })
        .then((backend) => {
          setStorageBackend(backend);
          setLastSavedAt(formatTimeNow());
        })
        .catch(() => {
          setStorageBackend('memory');
        });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [brandKits, buildCurrentProjectRecord, isHydratedFromStorage, savedProjects]);

  // Prevent transient browser/iframe/HMR promise rejections from destabilizing the workspace
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const name = reason instanceof Error ? reason.name : '';
      const msg = reason instanceof Error ? reason.message : String(reason || '');
      const isBenignBrowserOrHmrRejection =
        !msg ||
        name === 'AbortError' ||
        name === 'NotAllowedError' ||
        /websocket|vite|hmr|popup-closed|cancelled|aborterror|play\(\)/i.test(msg);

      if (isBenignBrowserOrHmrRejection) {
        event.preventDefault();
      }
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  // Firebase Cloud Hydration & Merge when user signs in (Master Gate first, then subcollections)
  const cloudUid = cloudUser?.uid ?? null;
  const cloudEmailVerified = Boolean(cloudUser?.emailVerified);
  const cloudUserRef = useRef(cloudUser);
  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);

  useEffect(() => {
    if (!authReady || !isHydratedFromStorage) return;

    const currentCloudUser = cloudUserRef.current;
    if (!currentCloudUser || !cloudUid) {
      cloudProfileReadyUidRef.current = null;
      knownCloudProjectIdsRef.current.clear();
      knownCloudKitIdsRef.current.clear();
      lastSyncedProjectFingerprintRef.current = '';
      setCloudSyncState('idle');
      setCloudSyncError(null);
      return;
    }

    if (!cloudEmailVerified) {
      cloudProfileReadyUidRef.current = null;
      setCloudSyncState('idle');
      setCloudSyncError(
        'Verifique seu e-mail para ativar a sincronização no Firestore. Seus projetos locais continuam salvos normalmente.'
      );
      return;
    }

    let cancelled = false;
    (async () => {
      setCloudSyncState('syncing');
      setCloudSyncError(null);
      try {
        await ensureUserProfile(currentCloudUser);
        if (cancelled) return;
        cloudProfileReadyUidRef.current = cloudUid;

        const { projects: cloudProjects, brandKits: cloudKits } =
          await loadCloudStudioData(cloudUid);
        if (cancelled) return;

        knownCloudProjectIdsRef.current = new Set(cloudProjects.map((p) => p.id));
        knownCloudKitIdsRef.current = new Set(cloudKits.map((k) => k.id));

        const mergedProjects = mergeProjectsWithCloud(savedProjectsRef.current, cloudProjects);
        const mergedKits = mergeBrandKitsWithCloud(brandKitsRef.current, cloudKits);

        setSavedProjects(mergedProjects);
        setBrandKits(mergedKits);

        // If cloud holds a newer revision of the active project, apply it cleanly
        const currentId = activeProjectIdRef.current;
        const matchingCloud = cloudProjects.find((p) => p.id === currentId);
        const matchingLocal = savedProjectsRef.current.find((p) => p.id === currentId);
        if (
          matchingCloud &&
          (!matchingLocal ||
            (Date.parse(matchingCloud.updatedAt) || 0) > (Date.parse(matchingLocal.updatedAt) || 0))
        ) {
          const mergedActive = mergedProjects.find((p) => p.id === currentId) || matchingCloud;
          setActiveProjectName(mergedActive.name);
          setBriefing(mergedActive.briefing);
          setCarouselResult(mergedActive.carouselResult);
          setTypography(mergedActive.typography);
          setDesignPlan(mergedActive.designPlan);
          setIsDesignPlanApplied(mergedActive.isDesignPlanApplied);
          if (typeof mergedActive.designBrief === 'string') setDesignBrief(mergedActive.designBrief);
          if (mergedActive.designSpecialty) setDesignSpecialty(mergedActive.designSpecialty);
          if (typeof mergedActive.copySummary === 'string') setCopySummary(mergedActive.copySummary);
          lastSyncedProjectFingerprintRef.current = computeProjectCloudFingerprint(
            cloudUid,
            mergedActive
          );
        }

        setCloudSyncState('synced');
      } catch (err) {
        if (cancelled) return;
        console.error('Firebase cloud sync failed:', err);
        setCloudSyncState('error');
        setCloudSyncError(
          'Não foi possível sincronizar com o Firestore agora. Seus dados locais continuam salvos com segurança.'
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, cloudUid, cloudEmailVerified, isHydratedFromStorage]);

  // Debounced, quota-efficient Firestore auto-save for the active project (skips no-op writes)
  useEffect(() => {
    if (!authReady || !isHydratedFromStorage || !cloudUid) return;
    if (cloudProfileReadyUidRef.current !== cloudUid) return;

    const timer = window.setTimeout(() => {
      const activeProjectRecord = buildCurrentProjectRecord();
      const fingerprint = computeProjectCloudFingerprint(cloudUid, activeProjectRecord);
      if (fingerprint === lastSyncedProjectFingerprintRef.current) {
        return;
      }

      setCloudSyncState('syncing');
      saveProjectToCloud(cloudUid, activeProjectRecord, knownCloudProjectIdsRef.current)
        .then(() => {
          lastSyncedProjectFingerprintRef.current = fingerprint;
          setCloudSyncState('synced');
          setCloudSyncError(null);
        })
        .catch((err) => {
          console.error('Debounced cloud project save failed:', err);
          setCloudSyncState('error');
          setCloudSyncError('Falha temporária ao salvar projeto na nuvem. Cópia local mantida.');
        });
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [authReady, buildCurrentProjectRecord, cloudUid, isHydratedFromStorage]);

  // Global Keyboard Shortcuts: Undo/Redo & Slide Navigation in Studio
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTextInput) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isTextInput) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if (
        !isTextInput &&
        activeStep === 'studio' &&
        !isVoiceDrawerOpen &&
        !isProjectsModalOpen &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        const idx = carouselResult.slides.findIndex((s) => s.id === activeSlideId);
        if (idx < 0) return;
        const nextIdx =
          e.key === 'ArrowRight'
            ? Math.min(carouselResult.slides.length - 1, idx + 1)
            : Math.max(0, idx - 1);
        if (nextIdx !== idx && carouselResult.slides[nextIdx]) {
          e.preventDefault();
          setActiveSlideId(carouselResult.slides[nextIdx].id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeSlideId,
    activeStep,
    carouselResult.slides,
    handleRedo,
    handleUndo,
    isProjectsModalOpen,
    isVoiceDrawerOpen,
  ]);

  // Step selection with smooth scroll to top
  const handleSelectEditorialStep = useCallback((step: EditorialStepId) => {
    setActiveStep(step);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleJumpToSocialShare = useCallback((slideNumber: number | null = null) => {
    setShareFocus((prev) => ({ slideNumber, nonce: prev.nonce + 1 }));
    setActiveStep('publish');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Voice & TTS Controls
  const stopSpeaking = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    async (text: string) => {
      if (!text) return;
      stopSpeaking();
      setIsSpeaking(true);

      const speakWithBrowserFallback = () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'pt-BR';
            utterance.rate = 1.03;
            utterance.onend = () => setIsSpeaking(false);
            utterance.onerror = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utterance);
            return;
          } catch {
            setIsSpeaking(false);
          }
        }
        setIsSpeaking(false);
      };

      try {
        const res = await apiFetch('/api/copilot/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) {
          speakWithBrowserFallback();
          return;
        }
        const data = await res.json();
        if (data.audioBase64) {
          const audio = new Audio(
            `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
          );
          currentAudioRef.current = audio;
          audio.onended = () => setIsSpeaking(false);
          audio.onerror = () => speakWithBrowserFallback();
          await audio.play();
        } else {
          speakWithBrowserFallback();
        }
      } catch {
        speakWithBrowserFallback();
      }
    },
    [stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const handleRenderedDataUrl = useCallback((slideId: string, dataUrl: string) => {
    renderedDataUrlsRef.current[slideId] = dataUrl;
  }, []);

  // Guaranteed fresh full-resolution PNG render on an offscreen canvas (works from ANY editorial step!)
  const renderSlideFreshPngDataUrl = useCallback(
    async (slideId: string): Promise<string | null> => {
      const slide = carouselResult.slides.find((s) => s.id === slideId);
      if (!slide) return null;
      const offscreen = document.createElement('canvas');
      await renderSlideToCanvas(offscreen, {
        slide,
        totalSlides: carouselResult.slides.length,
        briefing,
        typography,
        designPlan: isDesignPlanApplied ? designPlan : null,
        resolutionScale: 1,
      });
      const dataUrl = offscreen.toDataURL('image/png');
      renderedDataUrlsRef.current[slide.id] = dataUrl;
      return dataUrl;
    },
    [briefing, carouselResult.slides, designPlan, isDesignPlanApplied, typography]
  );

  // Trigger AI Copilot for any specific field & open on-demand Mentor Drawer
  const handleTriggerCopilotForField = useCallback(
    async (fieldId: BriefingFieldId, customBriefing?: CarouselBriefing) => {
      const targetBriefing = customBriefing || briefing;
      setActiveFieldId(fieldId);
      setIsVoiceDrawerOpen(true);

      const instantGuide = getContextualFieldCopilotGuide(fieldId, targetBriefing);
      setActiveGuide(instantGuide);
      setIsLoadingCopilotField(fieldId);

      const activeBrandPalette = brandDnaPalettes.find((p) => p.id === targetBriefing.paletteId) || brandDnaPalettes[0] || null;
      const brandDnaContext = activeBrandDna
        ? buildBrandDnaCopilotContext(activeBrandDna, activeBrandPalette)
        : undefined;

      try {
        const response = await apiFetch('/api/copilot/suggest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fieldId,
            briefing: targetBriefing,
            ...(brandDnaContext ? { brandDnaContext } : {}),
          }),
        });
        if (response.ok) {
          const data = await response.json();
          if (data.guide) {
            setActiveGuide(data.guide);
            if (voiceEnabled) {
              speakText(data.guide.voiceExplanation);
            }
          }
        } else if (voiceEnabled) {
          speakText(instantGuide.voiceExplanation);
        }
      } catch {
        if (voiceEnabled) {
          speakText(instantGuide.voiceExplanation);
        }
      } finally {
        setIsLoadingCopilotField(null);
      }
    },
    [activeBrandDna, brandDnaPalettes, briefing, speakText, voiceEnabled]
  );

  // Etapa 4: Apply edited Brand DNA to Art tab + WCAG check + Rollback snapshot + Voice narration
  const handleApplyBrandDnaToArt = useCallback(
    (dna: BrandDnaProfile) => {
      recordUndoSnapshot();

      setBrandDnaRollback((prev) =>
        prev
          ? prev
          : {
              paletteId: briefing.paletteId,
              customColors: { ...briefing.customColors },
              visualStyle: briefing.visualStyle,
              tone: briefing.tone,
              typography: { ...typography },
              isDesignPlanApplied,
            }
      );

      const applied = buildBrandDnaArtApplication(dna, briefing, typography);

      setBrandDnaPalettes((prev) => {
        const existsIdx = prev.findIndex((p) => p.id === applied.palette.id);
        if (existsIdx >= 0) {
          const next = [...prev];
          next[existsIdx] = applied.palette;
          return next;
        }
        return [...prev, applied.palette];
      });

      setBriefing((prev) => ({
        ...prev,
        paletteId: applied.palette.id,
        customColors: {
          bg: applied.palette.bg,
          text: applied.palette.text,
          accent: applied.palette.accent,
        },
        visualStyle: applied.visualStyle,
        tone: applied.tone,
      }));

      setTypography((prev) => ({
        ...prev,
        headingFont: applied.headingFont,
        bodyFont: applied.bodyFont,
        useCustomTextColors: false,
        useCustomBodyColor: false,
        tonality: {
          ...prev.tonality,
          hueShift: 0,
          saturation: 0,
          lightness: 0,
          warmth: 0,
        },
      }));

      if (isDesignPlanApplied) {
        setIsDesignPlanApplied(false);
      }

      setActiveBrandDna(dna);
      setAppliedBrandPaletteName(applied.palette.name);
      setAppliedBrandContrastRatio(applied.contrastRatio);
      setBrandDnaWcagAlert(applied.wcagAlert);

      setStatusBanner(
        applied.wcagPassAA
          ? `${applied.palette.name} aplicada à Arte (contraste WCAG ${applied.contrastRatio.toFixed(1)}:1).`
          : `${applied.palette.name} aplicada à Arte — alerta WCAG (${applied.contrastRatio.toFixed(1)}:1 < 4.5:1).`
      );

      if (voiceEnabled) {
        speakText(applied.voiceSummary);
      }
    },
    [briefing, isDesignPlanApplied, recordUndoSnapshot, speakText, typography, voiceEnabled]
  );

  const handleRollbackBrandDnaColors = useCallback(() => {
    if (!brandDnaRollback) return;
    recordUndoSnapshot();

    setBriefing((prev) => ({
      ...prev,
      paletteId: brandDnaRollback.paletteId,
      customColors: { ...brandDnaRollback.customColors },
      visualStyle: brandDnaRollback.visualStyle,
      tone: brandDnaRollback.tone,
    }));
    setTypography({ ...brandDnaRollback.typography });
    setIsDesignPlanApplied(brandDnaRollback.isDesignPlanApplied);

    setBrandDnaRollback(null);
    setBrandDnaWcagAlert(null);
    setAppliedBrandPaletteName(null);
    setAppliedBrandContrastRatio(null);
    setStatusBanner('Cores e estilos anteriores restaurados instantaneamente.');
  }, [brandDnaRollback, recordUndoSnapshot]);

  const handleAutoFixBrandDnaContrast = useCallback(() => {
    const bgHex = briefing.customColors.bg;
    const accessibleText = suggestHighContrastTextForBg(bgHex);
    const nextRatio = getContrastRatio(accessibleText, bgHex);

    recordUndoSnapshot();
    setBriefing((prev) => ({
      ...prev,
      customColors: { ...prev.customColors, text: accessibleText },
    }));
    setBrandDnaPalettes((prev) =>
      prev.map((pal) =>
        pal.id === briefing.paletteId ? { ...pal, text: accessibleText } : pal
      )
    );
    setAppliedBrandContrastRatio(nextRatio);
    setBrandDnaWcagAlert(null);
    setStatusBanner(
      `Contraste do texto ajustado para ${accessibleText} (WCAG ${nextRatio.toFixed(1)}:1 AA OK).`
    );
  }, [briefing.customColors.bg, briefing.paletteId, recordUndoSnapshot]);

  // Etapa 5: Save, Delete, and Import reusable Brand DNA records in the app's local storage
  const handleSaveBrandDna = useCallback(
    async (
      dna: BrandDnaProfile,
      options?: { existingId?: string; sourceUrl?: string }
    ): Promise<SavedBrandDnaRecord | null> => {
      const existing = options?.existingId
        ? savedBrandDnas.find((b) => b.id === options.existingId)
        : undefined;
      const record = createSavedBrandDnaRecord(dna, {
        existingId: existing?.id,
        createdAt: existing?.createdAt,
        sourceUrl: options?.sourceUrl,
      });

      const nextList = upsertSavedBrandDna(savedBrandDnas, record);
      setSavedBrandDnas(nextList);
      setBrandDnaPalettes((prev) => {
        const withoutOld = existing
          ? prev.filter((p) => p.id !== existing.palette.id && p.id !== record.palette.id)
          : prev.filter((p) => p.id !== record.palette.id);
        return [...withoutOld, record.palette];
      });
      await saveSavedBrandDnas(nextList);
      setStatusBanner(`Marca "${record.name}" salva no armazenamento local!`);
      return record;
    },
    [savedBrandDnas]
  );

  const handleDeleteBrandDna = useCallback(
    (brandId: string) => {
      const target = savedBrandDnas.find((b) => b.id === brandId);
      const nextList = deleteSavedBrandDna(savedBrandDnas, brandId);
      setSavedBrandDnas(nextList);
      if (target) {
        setBrandDnaPalettes((prev) => prev.filter((p) => p.id !== target.palette.id));
        if (briefing.paletteId === target.palette.id) {
          setBriefing((prev) => ({ ...prev, paletteId: COLOR_PALETTES[0].id }));
          setAppliedBrandPaletteName(null);
          setAppliedBrandContrastRatio(null);
          setActiveBrandDna(null);
        }
      }
      void saveSavedBrandDnas(nextList);
    },
    [briefing.paletteId, savedBrandDnas]
  );

  const handleImportBrandDnas = useCallback(
    (incoming: SavedBrandDnaRecord[]): number => {
      const { merged, importedCount } = mergeImportedBrandDnas(savedBrandDnas, incoming);
      setSavedBrandDnas(merged);
      setBrandDnaPalettes((prev) => {
        const map = new Map<string, BrandDnaCustomPalette>();
        for (const p of prev) map.set(p.id, p);
        for (const rec of merged) map.set(rec.palette.id, rec.palette);
        return Array.from(map.values());
      });
      void saveSavedBrandDnas(merged);
      setStatusBanner(
        `${importedCount} ${importedCount === 1 ? 'marca importada' : 'marcas importadas'} com sucesso!`
      );
      return importedCount;
    },
    [savedBrandDnas]
  );

  const handleApplyCopilotSuggestion = useCallback(
    (fieldId: BriefingFieldId, value: string, label: string) => {
      recordUndoSnapshot();
      setBriefing((prev) => {
        const next = { ...prev };
        switch (fieldId) {
          case 'theme':
            next.theme = value;
            break;
          case 'platform': {
            const validPlatform = PLATFORMS.find((p) => p.id === value)?.id || 'instagram';
            next.platform = validPlatform;
            next.imageFormat = getPlatformSpec(validPlatform).recommendedFormat;
            break;
          }
          case 'objective':
            next.objective = value;
            break;
          case 'slideCount':
            next.slideCount = Math.max(2, Math.min(12, parseInt(value, 10) || 6));
            break;
          case 'tone':
            next.tone = value;
            break;
          case 'targetAudience':
            next.targetAudience = value;
            break;
          case 'cta':
            next.cta = value;
            break;
          case 'profileHandle':
            next.profileHandle = value;
            break;
          case 'imageFormat': {
            const validFormat = IMAGE_FORMATS.find((f) => f.id === value)?.id || 'feed_portrait';
            next.imageFormat = validFormat;
            break;
          }
          case 'visualStyle': {
            const validStyle = VISUAL_STYLES.find((s) => s.id === value)?.id || 'editorial_dark';
            next.visualStyle = validStyle;
            break;
          }
          case 'scriptModel': {
            const validModel =
              SCRIPT_MODELS.find((m) => m.id === value)?.id || 'step_by_step_tutorial';
            next.scriptModel = validModel;
            break;
          }
          case 'backgroundImage':
            if (value === 'clear_image') {
              next.globalBackgroundImageDataUrl = null;
              next.globalBackgroundImageName = null;
            } else {
              next.overlayTextOnImage = true;
            }
            break;
          case 'colorPalette': {
            if (COLOR_PALETTES.some((p) => p.id === value)) {
              next.paletteId = value;
            } else {
              const matchedBrand = brandDnaPalettes.find((p) => p.id === value);
              if (matchedBrand) {
                next.paletteId = matchedBrand.id;
                next.customColors = {
                  bg: matchedBrand.bg,
                  text: matchedBrand.text,
                  accent: matchedBrand.accent,
                };
              }
            }
            break;
          }
        }
        return next;
      });

      if (fieldId === 'colorPalette') {
        setIsDesignPlanApplied(false);
        setTypography((prev) =>
          prev.useCustomTextColors ? { ...prev, useCustomTextColors: false } : prev
        );
      }

      setStatusBanner(`Sugestão "${label}" aplicada ao campo ${activeGuide.fieldLabel}!`);
    },
    [activeGuide.fieldLabel, brandDnaPalettes, recordUndoSnapshot]
  );

  const handleAskCopilotQuestion = async (question: string) => {
    setIsLoadingCopilotField(activeFieldId);
    try {
      const response = await apiFetch('/api/copilot/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, briefing }),
      });
      if (response.ok) {
        const data = await response.json();
        setLastMentorReply(data.replyText);
        if (data.suggestedUpdates) {
          recordUndoSnapshot();
          setBriefing((prev) => ({
            ...prev,
            ...(data.suggestedUpdates.theme ? { theme: data.suggestedUpdates.theme } : {}),
            ...(data.suggestedUpdates.objective
              ? { objective: data.suggestedUpdates.objective }
              : {}),
            ...(data.suggestedUpdates.targetAudience
              ? { targetAudience: data.suggestedUpdates.targetAudience }
              : {}),
            ...(data.suggestedUpdates.tone ? { tone: data.suggestedUpdates.tone } : {}),
            ...(data.suggestedUpdates.cta ? { cta: data.suggestedUpdates.cta } : {}),
          }));
        }
        if (voiceEnabled && data.voiceScript) {
          speakText(data.voiceScript);
        }
      }
    } catch {
      const fallbackMsg =
        'Maestro, anotei sua direção! Ajustei o foco do roteiro para destacar sua proposta de valor com clareza.';
      setLastMentorReply(fallbackMsg);
      if (voiceEnabled) speakText(fallbackMsg);
    } finally {
      setIsLoadingCopilotField(null);
    }
  };

  const handleToggleMicrophone = () => {
    if (isListeningMic) {
      setIsListeningMic(false);
      return;
    }

    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setIsListeningMic(false);
      setStatusBanner(
        'Reconhecimento de voz não é suportado neste navegador. Digite sua pergunta no Mentor IA ou use Chrome/Edge.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'pt-BR';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListeningMic(true);
        setStatusBanner('Ouvindo sua voz em português... Pode falar com o Maestro Copiloto!');
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        setIsListeningMic(false);
        if (transcript) {
          handleAskCopilotQuestion(transcript);
        }
      };

      recognition.onerror = () => setIsListeningMic(false);
      recognition.onend = () => setIsListeningMic(false);
      recognition.start();
    } catch {
      setIsListeningMic(false);
    }
  };

  const handleStartGuidedTour = () => {
    setGuidedStepIndex(0);
    handleTriggerCopilotForField(GUIDED_TOUR_FIELDS[0]);
  };

  const handleNextGuidedStep = () => {
    if (guidedStepIndex === null) return;
    const nextIdx = (guidedStepIndex + 1) % GUIDED_TOUR_FIELDS.length;
    setGuidedStepIndex(nextIdx);
    handleTriggerCopilotForField(GUIDED_TOUR_FIELDS[nextIdx]);
  };

  const handleStopGuidedTour = () => {
    setGuidedStepIndex(null);
    stopSpeaking();
  };

  const handleApplyGuidedTourExample = useCallback(() => {
    recordUndoSnapshot();
    const { previousBriefing, nextBriefing } = applyGuidedExampleToBriefing(briefing);
    setTourExampleRollbackBriefing((prev) => prev || previousBriefing);
    setBriefing(nextBriefing);
    setStatusBanner(
      'Exemplo guiado carregado no Briefing! Clique em "Restaurar briefing anterior" se quiser voltar ao seu texto.'
    );
  }, [briefing, recordUndoSnapshot]);

  const handleRollbackGuidedTourExample = useCallback(() => {
    if (!tourExampleRollbackBriefing) return;
    recordUndoSnapshot();
    setBriefing(tourExampleRollbackBriefing);
    setTourExampleRollbackBriefing(null);
    setStatusBanner('Seu briefing anterior foi restaurado com segurança.');
  }, [recordUndoSnapshot, tourExampleRollbackBriefing]);

  // Global Local Background Image Upload
  const handleGlobalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusBanner('Formato inválido. Selecione uma imagem PNG, JPG, WebP ou GIF.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setStatusBanner('A imagem excede o limite de 15 MB. Envie um arquivo menor.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setStatusBanner('Não foi possível ler a imagem selecionada. Tente outro arquivo.');
    };
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (dataUrl) {
        recordUndoSnapshot();
        setBriefing((prev) => ({
          ...prev,
          globalBackgroundImageDataUrl: dataUrl,
          globalBackgroundImageName: file.name,
        }));
        setDesignPlan((prev) => (prev ? { ...prev, backgroundMode: 'keep_user_photo' } : prev));
        if (applyGlobalPhotoToAllSlides) {
          setCarouselResult((prev) => ({
            ...prev,
            slides: applyLocalImageToAllSlides(prev.slides, dataUrl, file.name),
          }));
          setStatusBanner(
            `Imagem local "${file.name}" aplicada a todos os ${carouselResult.slides.length} slides!`
          );
        } else {
          setCarouselResult((prev) => {
            const firstSlide = prev.slides[0];
            if (!firstSlide) return prev;
            return {
              ...prev,
              slides: applyLocalImageToSingleSlide(prev.slides, firstSlide.id, dataUrl, file.name),
            };
          });
          setStatusBanner(
            `Imagem local "${file.name}" aplicada ao Slide 01! Clique em "Aplicar a todos" se quiser usar no carrossel inteiro.`
          );
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyLocalImageToAllSlides = useCallback(
    (dataUrl: string, imageName: string) => {
      recordUndoSnapshot();
      setBriefing((prev) => ({
        ...prev,
        globalBackgroundImageDataUrl: dataUrl,
        globalBackgroundImageName: imageName,
      }));
      setDesignPlan((prev) => (prev ? { ...prev, backgroundMode: 'keep_user_photo' } : prev));
      setCarouselResult((prev) => ({
        ...prev,
        slides: applyLocalImageToAllSlides(prev.slides, dataUrl, imageName),
      }));
      setStatusBanner(`Foto local "${imageName}" aplicada a todos os slides do carrossel!`);
    },
    [recordUndoSnapshot]
  );

  const handleClearLocalImageFromSlide = useCallback(
    (slideId: string, removedUrl?: string | null) => {
      recordUndoSnapshot();
      setCarouselResult((prev) => ({
        ...prev,
        slides: clearLocalImageFromSingleSlide(prev.slides, slideId),
      }));
      if (removedUrl && briefing.globalBackgroundImageDataUrl === removedUrl) {
        setBriefing((prev) => ({
          ...prev,
          globalBackgroundImageDataUrl: null,
          globalBackgroundImageName: null,
        }));
      }
      setStatusBanner(`Foto local removida do slide selecionado!`);
    },
    [briefing.globalBackgroundImageDataUrl, recordUndoSnapshot]
  );

  const handleClearLocalImageFromAllSlides = useCallback(() => {
    recordUndoSnapshot();
    setBriefing((prev) => ({
      ...prev,
      globalBackgroundImageDataUrl: null,
      globalBackgroundImageName: null,
    }));
    setCarouselResult((prev) => ({
      ...prev,
      slides: clearLocalImageFromAllSlides(prev.slides),
    }));
    setStatusBanner('Foto local removida de todos os slides.');
  }, [recordUndoSnapshot]);

  const handleUploadSlideImageFile = useCallback(
    (slideId: string, file: File) => {
      if (!file.type.startsWith('image/')) {
        setStatusBanner('Formato inválido. Selecione uma imagem PNG, JPG, WebP ou GIF.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setStatusBanner('A imagem excede o limite de 15 MB. Envie um arquivo menor.');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        setStatusBanner('Não foi possível ler a imagem deste slide. Tente outro arquivo.');
      };
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : null;
        if (!dataUrl) return;
        if (applySlidePhotoToAll) {
          handleApplyLocalImageToAllSlides(dataUrl, file.name);
        } else {
          recordUndoSnapshot();
          setCarouselResult((prev) => ({
            ...prev,
            slides: applyLocalImageToSingleSlide(prev.slides, slideId, dataUrl, file.name),
          }));
          setStatusBanner(`Foto local "${file.name}" aplicada exclusivamente a este slide!`);
        }
      };
      reader.readAsDataURL(file);
    },
    [applySlidePhotoToAll, handleApplyLocalImageToAllSlides, recordUndoSnapshot]
  );

  // Slide CRUD & Reordering (Phase 2)
  const handleAddSlide = useCallback(
    (afterSlideId?: string) => {
      recordUndoSnapshot();
      const afterIdx = afterSlideId
        ? carouselResult.slides.findIndex((s) => s.id === afterSlideId)
        : undefined;
      const { slides, createdSlide } = addSlideToCarousel(
        carouselResult.slides,
        afterIdx !== undefined && afterIdx >= 0 ? afterIdx : undefined
      );
      setCarouselResult((prev) => ({ ...prev, slides }));
      setBriefing((prev) => ({ ...prev, slideCount: slides.length }));
      setActiveSlideId(createdSlide.id);
      setStatusBanner(`Novo slide adicionado! Agora o carrossel tem ${slides.length} slides.`);
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  const handleDuplicateSlide = useCallback(
    (slideId: string) => {
      recordUndoSnapshot();
      const { slides, duplicatedSlide } = duplicateSlideInCarousel(carouselResult.slides, slideId);
      setCarouselResult((prev) => ({ ...prev, slides }));
      setBriefing((prev) => ({ ...prev, slideCount: slides.length }));
      if (duplicatedSlide) setActiveSlideId(duplicatedSlide.id);
      setStatusBanner(`Slide duplicado! Total de ${slides.length} slides.`);
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  const handleDeleteSlide = useCallback(
    (slideId: string) => {
      if (carouselResult.slides.length <= 2) {
        setStatusBanner('O carrossel precisa manter pelo menos 2 slides.');
        return;
      }
      recordUndoSnapshot();
      const deletedIdx = carouselResult.slides.findIndex((s) => s.id === slideId);
      const slides = deleteSlideFromCarousel(carouselResult.slides, slideId);
      if (slides.length === carouselResult.slides.length) return;
      setCarouselResult((prev) => ({ ...prev, slides }));
      setBriefing((prev) => ({ ...prev, slideCount: slides.length }));
      const nextFocusedSlide =
        slides[Math.min(Math.max(deletedIdx, 0), slides.length - 1)] || slides[0];
      if (nextFocusedSlide) setActiveSlideId(nextFocusedSlide.id);
      setStatusBanner(`Slide removido! Restam ${slides.length} slides.`);
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  const handleMoveSlide = useCallback(
    (slideId: string, direction: 'prev' | 'next') => {
      recordUndoSnapshot();
      const slides = moveSlideInCarousel(
        carouselResult.slides,
        slideId,
        direction === 'prev' ? 'up' : 'down'
      );
      setCarouselResult((prev) => ({ ...prev, slides }));
      setStatusBanner(
        direction === 'prev'
          ? 'Slide movido uma posição atrás.'
          : 'Slide movido uma posição à frente.'
      );
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  // Slide Studio Pro: Archetype insertion, Drag-Drop reorder, Batch Find & Replace, Kicker standardization, Caption/Hashtags & Surgical AI Polish
  const [polishingStudioSlideId, setPolishingStudioSlideId] = useState<string | null>(null);
  const [lastStudioPolishRationale, setLastStudioPolishRationale] = useState<string | null>(null);

  const handleAddSlideFromArchetype = useCallback(
    (archetypeId: SlideArchetypeId, afterSlideId?: string) => {
      if (carouselResult.slides.length >= 12) {
        setStatusBanner('Limite máximo de 12 slides atingido para manter a compatibilidade do carrossel.');
        return;
      }
      recordUndoSnapshot();
      const insertAfterIdx = afterSlideId
        ? carouselResult.slides.findIndex((s) => s.id === afterSlideId)
        : carouselResult.slides.length - 1;
      const insertPos = insertAfterIdx >= 0 ? insertAfterIdx + 1 : carouselResult.slides.length;
      const created = buildSlideFromArchetype({
        archetypeId,
        briefing,
        nextSlideNumber: insertPos + 1,
      });
      const nextSlides = [
        ...carouselResult.slides.slice(0, insertPos),
        created,
        ...carouselResult.slides.slice(insertPos),
      ].map((s, idx) => ({ ...s, slideNumber: idx + 1 }));
      setCarouselResult((prev) => ({ ...prev, slides: nextSlides }));
      setBriefing((prev) => ({ ...prev, slideCount: nextSlides.length }));
      setActiveSlideId(created.id);
      setStatusBanner(`Slide inserido com arquétipo editorial! Total: ${nextSlides.length} slides.`);
    },
    [briefing, carouselResult.slides, recordUndoSnapshot]
  );

  const handleReorderSlides = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      recordUndoSnapshot();
      const nextSlides = reorderSlidesByIndex(carouselResult.slides, fromIndex, toIndex);
      setCarouselResult((prev) => ({ ...prev, slides: nextSlides }));
      setStatusBanner(`Ordem atualizada: slide movido da posição ${fromIndex + 1} para ${toIndex + 1}.`);
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  const handleFindAndReplaceInDeck = useCallback(
    (findText: string, replaceText: string, caseSensitive: boolean) => {
      const result = findAndReplaceInSlides(
        carouselResult.slides,
        findText,
        replaceText,
        caseSensitive
      );
      if (result.matchCount === 0) {
        setStatusBanner(`Nenhuma ocorrência encontrada para "${findText}".`);
        return;
      }
      recordUndoSnapshot();
      setCarouselResult((prev) => ({ ...prev, slides: result.slides }));
      setStatusBanner(
        `${result.matchCount} ocorrência(s) substituída(s) nos slides ${result.affectedSlideNumbers.join(', ')} (Ctrl+Z para desfazer).`
      );
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  const handleStandardizeKickers = useCallback(
    (prefix: string) => {
      recordUndoSnapshot();
      const nextSlides = standardizeDeckKickers(carouselResult.slides, prefix);
      setCarouselResult((prev) => ({ ...prev, slides: nextSlides }));
      setStatusBanner(`Numeração dos kickers harmonizada no padrão "${prefix} 01..N".`);
    },
    [carouselResult.slides, recordUndoSnapshot]
  );

  const handleUpdateCaptionAndHashtags = useCallback((caption: string, hashtags: string[]) => {
    setCarouselResult((prev) => ({
      ...prev,
      caption: caption.slice(0, 3500),
      hashtags: hashtags.slice(0, 30),
    }));
  }, []);

  const handleUpdateBriefingVisuals = useCallback(
    (patch: Partial<Pick<CarouselBriefing, 'visualStyle' | 'paletteId'>>) => {
      recordUndoSnapshot();
      setBriefing((prev) => ({ ...prev, ...patch }));
      setStatusBanner('Visual do carrossel atualizado ao vivo em todos os slides.');
    },
    [recordUndoSnapshot]
  );

  const handlePolishStudioSlideWithAI = useCallback(
    async (slideId: string, mode: StudioSlidePolishMode, customInstruction?: string) => {
      const idx = carouselResult.slides.findIndex((s) => s.id === slideId);
      const targetSlide = idx >= 0 ? carouselResult.slides[idx] : null;
      if (!targetSlide) return;

      setPolishingStudioSlideId(slideId);
      setLastStudioPolishRationale(null);
      setStatusBanner(
        `Direção Cirúrgica IA refinando Slide ${String(targetSlide.slideNumber).padStart(2, '0')}...`
      );

      try {
        const res = await apiFetch('/api/studio/polish-slide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefing: { ...briefing, globalBackgroundImageDataUrl: null },
            slide: {
              slideNumber: targetSlide.slideNumber,
              kicker: targetSlide.kicker,
              headline: targetSlide.headline,
              body: targetSlide.body,
              visualPrompt: targetSlide.visualPrompt,
              designTip: targetSlide.designTip,
            },
            totalSlides: carouselResult.slides.length,
            prevHeadline: idx > 0 ? carouselResult.slides[idx - 1].headline : '',
            nextHeadline:
              idx < carouselResult.slides.length - 1 ? carouselResult.slides[idx + 1].headline : '',
            mode,
            customInstruction,
            cognitiveContext: activeCognitiveMatrix.serverPromptDirective,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.polished) {
          throw new Error(data?.error || 'Falha ao refinar slide');
        }
        recordUndoSnapshot();
        setCarouselResult((prev) => ({
          ...prev,
          slides: prev.slides.map((s) =>
            s.id === slideId
              ? {
                  ...s,
                  kicker: data.polished.kicker,
                  headline: data.polished.headline,
                  body: data.polished.body,
                  visualPrompt: data.polished.visualPrompt,
                  designTip: data.polished.designTip,
                }
              : s
          ),
        }));
        const rationale =
          typeof data.polished.rationale === 'string'
            ? data.polished.rationale
            : 'Slide refinado pela direção editorial IA.';
        setLastStudioPolishRationale(rationale);
        setStatusBanner(
          `Slide ${String(targetSlide.slideNumber).padStart(2, '0')} refinado com sucesso! (Ctrl+Z para desfazer)`
        );
      } catch {
        setStatusBanner('Não foi possível acionar o refino cirúrgico agora. Tente novamente.');
      } finally {
        setPolishingStudioSlideId(null);
      }
    },
    [
      activeCognitiveMatrix.serverPromptDirective,
      briefing,
      carouselResult.slides,
      recordUndoSnapshot,
    ]
  );

  // Projects Library, Brand Kits & JSON Backup Handlers (Phase 3 + Firebase Cloud Sync)
  const handleSaveProjectSnapshot = useCallback(() => {
    const snap = buildCurrentProjectRecord();
    setActiveProjectName(snap.name);
    setSavedProjects((prev) => {
      const exists = prev.some((p) => p.id === snap.id);
      return exists ? prev.map((p) => (p.id === snap.id ? snap : p)) : [snap, ...prev];
    });
    setLastSavedAt(formatTimeNow());
    if (cloudUid && cloudProfileReadyUidRef.current === cloudUid) {
      setCloudSyncState('syncing');
      saveProjectToCloud(cloudUid, snap, knownCloudProjectIdsRef.current)
        .then(() => {
          lastSyncedProjectFingerprintRef.current = computeProjectCloudFingerprint(cloudUid, snap);
          setCloudSyncState('synced');
          setCloudSyncError(null);
        })
        .catch(() => {
          setCloudSyncState('error');
        });
      setStatusBanner(`Projeto "${snap.name}" salvo localmente e na nuvem Firebase!`);
    } else {
      setStatusBanner(`Projeto "${snap.name}" salvo na biblioteca local!`);
    }
  }, [buildCurrentProjectRecord, cloudUid]);

  const handleCreateNewProject = useCallback(() => {
    recordUndoSnapshot();
    const newId = createProjectId('proj');
    const freshCarousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
    const freshName = `Novo Carrossel ${savedProjects.length + 1}`;
    const newProj: SavedCarouselProject = {
      id: newId,
      name: freshName,
      updatedAt: new Date().toISOString(),
      briefing: DEFAULT_BRIEFING,
      carouselResult: freshCarousel,
      typography: DEFAULT_TYPOGRAPHY_SETTINGS,
      designPlan: null,
      isDesignPlanApplied: false,
    };
    setSavedProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newId);
    setActiveProjectName(freshName);
    setBriefing(DEFAULT_BRIEFING);
    setCarouselResult(freshCarousel);
    setTypography(DEFAULT_TYPOGRAPHY_SETTINGS);
    setDesignPlan(null);
    setIsDesignPlanApplied(false);
    setDecisionReport(null);
    setQualityMeta(null);
    setHookAlternatives([]);
    setLastOptimizationSummary(null);
    setAuditComparison(null);
    setAuditRollbackSnapshot(null);
    setPolishingSlideId(null);
    setIsBatchPolishingWeakSlides(false);
    setBrandDnaRollback(null);
    setBrandDnaWcagAlert(null);
    setAppliedBrandPaletteName(null);
    setAppliedBrandContrastRatio(null);
    setActiveBrandDna(null);
    setTourExampleRollbackBriefing(null);
    setActiveSlideId(freshCarousel.slides[0]?.id || 'slide-1');
    setActiveStep('briefing');
    if (cloudUid && cloudProfileReadyUidRef.current === cloudUid) {
      saveProjectToCloud(cloudUid, newProj, knownCloudProjectIdsRef.current)
        .then(() => {
          lastSyncedProjectFingerprintRef.current = computeProjectCloudFingerprint(
            cloudUid,
            newProj
          );
          setCloudSyncState('synced');
        })
        .catch(() => setCloudSyncState('error'));
    }
    setStatusBanner(`"${freshName}" criado! Comece preenchendo o Briefing.`);
  }, [cloudUid, recordUndoSnapshot, savedProjects.length]);

  const handleDuplicateProject = useCallback(
    (projectId: string) => {
      const source = savedProjects.find((p) => p.id === projectId);
      if (!source) return;
      const copyId = createProjectId('proj');
      const cloned: SavedCarouselProject = {
        ...JSON.parse(JSON.stringify(source)),
        id: copyId,
        name: `${source.name} (Cópia)`,
        updatedAt: new Date().toISOString(),
      };
      setSavedProjects((prev) => [cloned, ...prev]);
      if (cloudUid && cloudProfileReadyUidRef.current === cloudUid) {
        saveProjectToCloud(cloudUid, cloned, knownCloudProjectIdsRef.current).catch(() =>
          setCloudSyncState('error')
        );
      }
      setStatusBanner(`Projeto "${cloned.name}" duplicado na biblioteca.`);
    },
    [cloudUid, savedProjects]
  );

  const handleLoadProject = useCallback(
    (projectId: string) => {
      const target = savedProjects.find((p) => p.id === projectId);
      if (!target) return;
      recordUndoSnapshot();
      setActiveProjectId(target.id);
      setActiveProjectName(target.name);
      setBriefing(target.briefing);
      setCarouselResult(target.carouselResult);
      setTypography(target.typography);
      setDesignPlan(target.designPlan);
      setIsDesignPlanApplied(target.isDesignPlanApplied);
      if (target.carouselResult.slides[0]) {
        setActiveSlideId(target.carouselResult.slides[0].id);
      }
      setStatusBanner(`Projeto "${target.name}" carregado!`);
    },
    [recordUndoSnapshot, savedProjects]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      if (savedProjects.length <= 1) return;
      const remaining = savedProjects.filter((p) => p.id !== projectId);
      setSavedProjects(remaining);
      if (projectId === activeProjectId && remaining[0]) {
        const nextProj = remaining[0];
        setActiveProjectId(nextProj.id);
        setActiveProjectName(nextProj.name);
        setBriefing(nextProj.briefing);
        setCarouselResult(nextProj.carouselResult);
        setTypography(nextProj.typography);
        setDesignPlan(nextProj.designPlan);
        setIsDesignPlanApplied(nextProj.isDesignPlanApplied);
      }
      if (cloudUid && cloudProfileReadyUidRef.current === cloudUid) {
        deleteProjectFromCloud(cloudUid, projectId, knownCloudProjectIdsRef.current).catch(() =>
          setCloudSyncState('error')
        );
      }
      setStatusBanner('Projeto removido da biblioteca.');
    },
    [activeProjectId, cloudUid, savedProjects]
  );

  const handleSaveCurrentBrandKit = useCallback(
    (kitName: string) => {
      const newKit: BrandKitPreset = {
        id: createProjectId('brand'),
        name: kitName,
        createdAt: new Date().toISOString(),
        profileHandle: briefing.profileHandle,
        paletteId: briefing.paletteId,
        customColors: { ...briefing.customColors },
        visualStyle: briefing.visualStyle,
        typography: { ...typography },
        defaultPlacement: carouselResult.slides[0]?.textPlacement,
      };
      setBrandKits((prev) => [newKit, ...prev]);
      if (cloudUid && cloudProfileReadyUidRef.current === cloudUid) {
        saveBrandKitToCloud(cloudUid, newKit, knownCloudKitIdsRef.current)
          .then(() => setCloudSyncState('synced'))
          .catch(() => setCloudSyncState('error'));
      }
      setStatusBanner(`Kit de Marca "${kitName}" salvo para reutilização em 1 clique!`);
    },
    [briefing, carouselResult.slides, cloudUid, typography]
  );

  const handleApplyBrandKit = useCallback(
    (kit: BrandKitPreset) => {
      recordUndoSnapshot();
      setIsDesignPlanApplied(false);
      setBriefing((prev) => ({
        ...prev,
        profileHandle: kit.profileHandle || prev.profileHandle,
        paletteId: kit.paletteId,
        customColors: { ...kit.customColors },
        visualStyle: kit.visualStyle,
      }));
      setTypography({ ...kit.typography });
      if (kit.defaultPlacement) {
        setCarouselResult((prev) => ({
          ...prev,
          slides: applyPlacementToAllSlides(prev.slides, kit.defaultPlacement),
        }));
      }
      setStatusBanner(`Kit de Marca "${kit.name}" aplicado ao projeto ativo!`);
    },
    [recordUndoSnapshot]
  );

  const handleDeleteBrandKit = useCallback(
    (kitId: string) => {
      setBrandKits((prev) => prev.filter((k) => k.id !== kitId));
      if (cloudUid && cloudProfileReadyUidRef.current === cloudUid) {
        deleteBrandKitFromCloud(cloudUid, kitId, knownCloudKitIdsRef.current).catch(() =>
          setCloudSyncState('error')
        );
      }
      setStatusBanner('Kit de Marca removido.');
    },
    [cloudUid]
  );

  const handleGoogleSignIn = useCallback(async () => {
    const signedUser = await signInWithGoogle();
    if (signedUser) {
      setStatusBanner(
        `Conectado como ${signedUser.displayName || signedUser.email || 'Conta Google'}. Sincronizando nuvem...`
      );
    }
  }, [signInWithGoogle]);

  const handleGoogleSignOut = useCallback(async () => {
    await signOutUser();
    setStatusBanner('Sessão Google encerrada. Seus projetos continuam salvos localmente.');
  }, [signOutUser]);

  const handleSyncNowToCloud = useCallback(async () => {
    if (!cloudUser || !cloudUid) return;
    if (!cloudUser.emailVerified) {
      setCloudSyncState('idle');
      setCloudSyncError(
        'Verifique seu e-mail na janela Minha Conta antes de sincronizar projetos no Firestore.'
      );
      return;
    }
    setCloudSyncState('syncing');
    setCloudSyncError(null);
    try {
      await ensureUserProfile(cloudUser);
      cloudProfileReadyUidRef.current = cloudUid;

      const activeRecord = buildCurrentProjectRecord();
      const allLocalProjects = savedProjects.some((p) => p.id === activeRecord.id)
        ? savedProjects.map((p) => (p.id === activeRecord.id ? activeRecord : p))
        : [activeRecord, ...savedProjects];

      for (const proj of allLocalProjects.slice(0, 25)) {
        await saveProjectToCloud(cloudUid, proj, knownCloudProjectIdsRef.current);
      }
      for (const kit of brandKits.slice(0, 25)) {
        await saveBrandKitToCloud(cloudUid, kit, knownCloudKitIdsRef.current);
      }
      lastSyncedProjectFingerprintRef.current = computeProjectCloudFingerprint(
        cloudUid,
        activeRecord
      );
      setCloudSyncState('synced');
      setStatusBanner('Projetos e Kits de Marca sincronizados na nuvem Firebase!');
    } catch (err) {
      console.error('Manual cloud sync failed:', err);
      setCloudSyncState('error');
      setCloudSyncError('Não foi possível concluir a sincronização agora. Tente novamente.');
    }
  }, [brandKits, buildCurrentProjectRecord, cloudUid, cloudUser, savedProjects]);

  const handleExportBackupJson = useCallback(() => {
    const activeProject = buildCurrentProjectRecord();
    const payload = buildStudioBackupPayload({
      activeProject,
      projects: savedProjects.some((p) => p.id === activeProject.id)
        ? savedProjects.map((p) => (p.id === activeProject.id ? activeProject : p))
        : [activeProject, ...savedProjects],
      brandKits,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup-carrossel-ia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusBanner('Backup completo (.JSON) baixado com sucesso!');
  }, [brandKits, buildCurrentProjectRecord, savedProjects]);

  const handleImportBackupJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onerror = () => {
        setStatusBanner('Não foi possível ler o arquivo de backup selecionado.');
      };
      reader.onload = () => {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const parsed = parseAndValidateStudioBackup(raw);
        if (!parsed.ok) {
          setStatusBanner(parsed.error || 'Arquivo de backup inválido.');
          return;
        }
        recordUndoSnapshot();
        const { activeProject, projects, brandKits: importedKits } = parsed.backup;
        setBriefing(activeProject.briefing);
        setCarouselResult(activeProject.carouselResult);
        setTypography(activeProject.typography);
        setDesignPlan(activeProject.designPlan);
        setIsDesignPlanApplied(activeProject.isDesignPlanApplied);
        setActiveProjectId(activeProject.id);
        setActiveProjectName(activeProject.name);
        setSavedProjects(projects);
        setBrandKits(importedKits);
        if (activeProject.carouselResult.slides[0]) {
          setActiveSlideId(activeProject.carouselResult.slides[0].id);
        }
        setStatusBanner(
          `Backup restaurado com sucesso (${projects.length} projeto(s) e ${importedKits.length} kit(s) de marca)!`
        );
      };
      reader.readAsText(file);
    },
    [recordUndoSnapshot]
  );

  const handleResetWorkspaceToDefault = useCallback(() => {
    recordUndoSnapshot();
    const freshCarousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
    setBriefing(DEFAULT_BRIEFING);
    setCarouselResult(freshCarousel);
    setTypography(DEFAULT_TYPOGRAPHY_SETTINGS);
    setDesignPlan(null);
    setIsDesignPlanApplied(false);
    setDecisionReport(null);
    setQualityMeta(null);
    setHookAlternatives([]);
    setLastOptimizationSummary(null);
    setAuditComparison(null);
    setAuditRollbackSnapshot(null);
    setPolishingSlideId(null);
    setIsBatchPolishingWeakSlides(false);
    setBrandDnaRollback(null);
    setBrandDnaWcagAlert(null);
    setAppliedBrandPaletteName(null);
    setAppliedBrandContrastRatio(null);
    setActiveBrandDna(null);
    setTourExampleRollbackBriefing(null);
    setActiveSlideId(freshCarousel.slides[0]?.id || 'slide-1');
    setStatusBanner('Projeto ativo restaurado para o modelo padrão do estúdio.');
  }, [recordUndoSnapshot]);

  // Generate Complete Carousel (Level-100 Pipeline + Design Sync -> Navigates cleanly to Studio!)
  const handleGenerateCarousel = async () => {
    const check = validateBriefing(briefing);
    if (!check.valid) {
      setValidationErrors(check.errors);
      setActiveStep('briefing');
      return;
    }
    recordUndoSnapshot();
    setValidationErrors([]);
    setIsGeneratingCarousel(true);
    setDecisionReport(null);
    setQualityMeta(null);
    setHookAlternatives([]);
    setLastOptimizationSummary(null);
    setDecisionError(null);
    setStatusBanner(
      'Orquestração Nível 100 ativa: criando roteiro, testando 3 ganchos de capa, autoauditando e refinando cada slide...'
    );

    const existingPhotosByIndex = carouselResult.slides.map((s) => ({
      customImageDataUrl: s.customImageDataUrl ?? null,
      customImageName: s.customImageName ?? null,
      textPlacement: s.textPlacement,
    }));

    const mergePreservedPhotos = (result: GeneratedCarouselResult): GeneratedCarouselResult => ({
      ...result,
      slides: result.slides.map((slide, idx) => ({
        ...slide,
        customImageDataUrl: existingPhotosByIndex[idx]?.customImageDataUrl ?? null,
        customImageName: existingPhotosByIndex[idx]?.customImageName ?? null,
        ...(existingPhotosByIndex[idx]?.textPlacement
          ? { textPlacement: existingPhotosByIndex[idx].textPlacement }
          : {}),
      })),
    });

    const syncThemeDesign = async (freshSlides: GeneratedCarouselResult['slides']) => {
      try {
        const designRes = await apiFetch('/api/design/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefing: {
              ...briefing,
              globalBackgroundImageDataUrl: null,
            },
            hasUserUploadedPhoto: Boolean(briefing.globalBackgroundImageDataUrl),
            slides: freshSlides.map((s) => ({
              id: s.id,
              slideNumber: s.slideNumber,
              kicker: s.kicker,
              headline: s.headline,
              body: s.body,
              visualPrompt: s.visualPrompt,
              designTip: s.designTip,
            })),
            creativeDirection: designBrief,
            specialtyFocus: designSpecialty,
            directorConfig: designDirectorConfig,
          }),
        });
        if (!designRes.ok) return null;
        const designData = await designRes.json().catch(() => null);
        if (designData?.designPlan) {
          const plan = designData.designPlan as DesignCopilotPlan;
          const preserveUserBrandPalette =
            briefing.paletteId.startsWith('brand-dna-') || briefing.paletteId === 'custom';
          setDesignPlan(plan);
          if (!preserveUserBrandPalette) {
            setIsDesignPlanApplied(true);
            setTypography((prev) => buildTypographyFromDesignPlan(prev, plan));
          }
          setCarouselResult((prev) => ({
            ...prev,
            slides: prev.slides.map((slide) => {
              const override = plan.slideOverrides.find((o) => o.slideNumber === slide.slideNumber);
              if (!override) return slide;
              return {
                ...slide,
                visualPrompt: override.visualPrompt || slide.visualPrompt,
                designTip: override.designRationale || slide.designTip,
              };
            }),
          }));
          return plan;
        }
      } catch {
        // Non-blocking fallback
      }
      return null;
    };

    try {
      const response = await apiFetch('/api/carousel/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          cognitiveContext: activeCognitiveMatrix.serverPromptDirective,
        }),
      });

      let finalResult: GeneratedCarouselResult | null = null;
      let returnedAuditReport: CarouselDecisionReport | null = null;
      let returnedQualityMeta: CarouselQualityMeta | null = null;
      let returnedHooks: HookAlternative[] = [];

      if (response.ok) {
        const data = await response.json();
        if (data.result) finalResult = mergePreservedPhotos(data.result);
        if (data.auditReport) returnedAuditReport = data.auditReport as CarouselDecisionReport;
        if (data.qualityMeta) returnedQualityMeta = data.qualityMeta as CarouselQualityMeta;
        if (Array.isArray(data.hookAlternatives)) {
          returnedHooks = data.hookAlternatives as HookAlternative[];
        }
      }

      if (!finalResult) {
        finalResult = mergePreservedPhotos(buildDeterministicCarousel(briefing));
      }

      setCarouselResult(finalResult);
      if (finalResult.slides[0]) setActiveSlideId(finalResult.slides[0].id);
      setActiveProjectName(briefing.theme || activeProjectName);

      if (returnedAuditReport) setDecisionReport(returnedAuditReport);
      if (returnedQualityMeta) {
        setQualityMeta(returnedQualityMeta);
        if (
          returnedQualityMeta.upgradedFromDraft &&
          returnedQualityMeta.initialScorePercent !== null &&
          returnedQualityMeta.finalScorePercent !== null
        ) {
          setLastOptimizationSummary(
            `Auto-refinamento Nível 100 concluído em ${returnedQualityMeta.passesExecuted} ciclos: índice calibrado elevado de ${returnedQualityMeta.initialScorePercent}% para ${returnedQualityMeta.finalScorePercent}%.`
          );
        }
      }
      if (returnedHooks.length > 0) setHookAlternatives(returnedHooks);

      setStatusBanner(
        returnedAuditReport
          ? `Roteiro Nível 100 validado (${returnedAuditReport.overallScorePercent}% calibrado)! Sincronizando direção de arte...`
          : `Roteiro pronto (${finalResult.slides.length} slides)! Sincronizando direção de arte...`
      );

      const syncedPlan = await syncThemeDesign(finalResult.slides);
      const passedChecks = returnedAuditReport
        ? returnedAuditReport.checks.filter((c) => c.passed).length
        : null;
      const auditTag =
        returnedAuditReport && passedChecks !== null
          ? ` · Auditoria ${returnedAuditReport.overallScorePercent}% (${passedChecks}/${returnedAuditReport.checks.length} OK)`
          : '';
      setStatusBanner(
        syncedPlan
          ? `Carrossel Nível 100 gerado (${finalResult.slides.length} slides)${auditTag} com direção de arte "${syncedPlan.artDirectionName}"!`
          : `Carrossel gerado (${finalResult.slides.length} slides)${auditTag}!`
      );

      setActiveStep('studio');
      if (voiceEnabled && finalResult.voiceIntroScript) {
        speakText(finalResult.voiceIntroScript);
      }
    } catch {
      const fallback = mergePreservedPhotos(buildDeterministicCarousel(briefing));
      setCarouselResult(fallback);
      if (fallback.slides[0]) setActiveSlideId(fallback.slides[0].id);
      setActiveStep('studio');
      setStatusBanner(`Carrossel de ${fallback.slides.length} slides pronto no Estúdio!`);
    } finally {
      setIsGeneratingCarousel(false);
    }
  };

  // Single Slide Download (always fresh full-HD via offscreen render)
  const handleDownloadSingleSlide = useCallback(
    async (slideNumber: number, slideId: string) => {
      try {
        const dataUrl =
          (await renderSlideFreshPngDataUrl(slideId)) || renderedDataUrlsRef.current[slideId];
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = formatSlideFilename(
          briefing.theme,
          briefing.platform,
          briefing.imageFormat,
          slideNumber
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setHasExportedOnce(true);
        setStatusBanner(`Slide ${slideNumber} baixado em alta resolução!`);
      } catch {
        setStatusBanner('Não foi possível baixar este slide agora. Tente novamente.');
      }
    },
    [briefing.imageFormat, briefing.platform, briefing.theme, renderSlideFreshPngDataUrl]
  );

  // Batch Download All Slides as a Single .ZIP Archive (offscreen fresh render for every slide)
  const handleDownloadAllAsZip = useCallback(async () => {
    setIsExportingBatch(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('carrossel-maestros-da-ia') || zip;

      for (const slide of carouselResult.slides) {
        const dataUrl =
          (await renderSlideFreshPngDataUrl(slide.id)) || renderedDataUrlsRef.current[slide.id];
        if (dataUrl && dataUrl.includes(',')) {
          const base64Data = dataUrl.split(',')[1];
          const filename = formatSlideFilename(
            briefing.theme,
            briefing.platform,
            briefing.imageFormat,
            slide.slideNumber
          );
          folder.file(filename, base64Data, { base64: true });
        }
      }

      const infoText = [
        `CARROSSEL IA — MAESTROS DA IA`,
        `Título: ${carouselResult.title}`,
        `Plataforma: ${getPlatformSpec(briefing.platform).name}`,
        `Formato: ${getImageFormatSpec(briefing.imageFormat).name} (${getImageFormatSpec(briefing.imageFormat).ratioLabel})`,
        ``,
        `--- LEGENDA PRONTA ---`,
        carouselResult.caption,
        ``,
        `--- HASHTAGS ---`,
        carouselResult.hashtags.join(' '),
        ``,
        `--- PROMPTS VISUAIS POR SLIDE ---`,
        ...carouselResult.slides.map(
          (s) => `Slide ${s.slideNumber} (${s.headline}): ${s.visualPrompt}`
        ),
      ].join('\n');

      folder.file('legenda-e-prompts.txt', infoText);

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `carrossel-${briefing.platform}-${briefing.imageFormat}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setHasExportedOnce(true);

      setStatusBanner(
        `Pacote .ZIP com todas as ${carouselResult.slides.length} fotos + legenda baixado com sucesso!`
      );
    } catch {
      setStatusBanner('Não foi possível gerar o pacote .ZIP agora. Tente novamente.');
    } finally {
      setIsExportingBatch(false);
    }
  }, [briefing, carouselResult, renderSlideFreshPngDataUrl]);

  // Batch Download All Slides as Individual PNGs
  const handleDownloadAllPngsDirect = useCallback(async () => {
    setIsExportingBatch(true);
    try {
      for (const slide of carouselResult.slides) {
        const dataUrl =
          (await renderSlideFreshPngDataUrl(slide.id)) || renderedDataUrlsRef.current[slide.id];
        if (dataUrl) {
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = formatSlideFilename(
            briefing.theme,
            briefing.platform,
            briefing.imageFormat,
            slide.slideNumber
          );
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          await new Promise((r) => setTimeout(r, 140));
        }
      }
      setHasExportedOnce(true);
      setStatusBanner(
        `Todas as ${carouselResult.slides.length} fotos foram baixadas em alta resolução!`
      );
    } catch {
      setStatusBanner('Não foi possível concluir o download dos PNGs agora. Tente novamente.');
    } finally {
      setIsExportingBatch(false);
    }
  }, [briefing.imageFormat, briefing.platform, briefing.theme, carouselResult.slides, renderSlideFreshPngDataUrl]);

  const handleCopyCaption = async () => {
    const fullText = `${carouselResult.caption}\n\n${carouselResult.hashtags.join(' ')}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedCaption(true);
      setStatusBanner('Legenda e hashtags copiadas para a área de transferência!');
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
      captionTimerRef.current = window.setTimeout(() => {
        setCopiedCaption(false);
        captionTimerRef.current = null;
      }, 2500);
    } catch {
      setStatusBanner('Selecione e copie o texto diretamente no campo de legenda.');
    }
  };

  // Slide Text & Spatial Placement Updates
  const handleUpdateSlideText = useCallback(
    (
      slideId: string,
      patch: Partial<{
        kicker: string;
        headline: string;
        body: string;
        visualPrompt: string;
        designTip: string;
      }>
    ) => {
      setCarouselResult((prev) => ({
        ...prev,
        slides: prev.slides.map((s) => (s.id === slideId ? { ...s, ...patch } : s)),
      }));
    },
    []
  );

  const handleUpdateSlidePlacement = useCallback(
    (slideId: string, placement: SlideTextPlacement | undefined) => {
      setCarouselResult((prev) => ({
        ...prev,
        slides: prev.slides.map((s) =>
          s.id === slideId ? { ...s, textPlacement: placement } : s
        ),
      }));
    },
    []
  );

  const handleUpdateSlideQrCode = useCallback(
    (slideId: string, ctaQrCode: SlideQrCodeConfig | undefined) => {
      setCarouselResult((prev) => ({
        ...prev,
        slides: prev.slides.map((s) =>
          s.id === slideId ? { ...s, ctaQrCode } : s
        ),
      }));
    },
    []
  );

  const handleApplyPlacementToAllSlides = useCallback(
    (placement: SlideTextPlacement | undefined) => {
      recordUndoSnapshot();
      const label = placement
        ? getTextPlacementZoneSpec(placement.zone).label
        : 'Posição padrão do estúdio';
      setCarouselResult((prev) => ({
        ...prev,
        slides: applyPlacementToAllSlides(prev.slides, placement),
      }));
      setStatusBanner(`Posição "${label}" aplicada a todos os slides do carrossel!`);
    },
    [recordUndoSnapshot]
  );

  // Typography AI Handlers
  const handleAnalyzeTypographyWithAI = useCallback(async () => {
    setIsAnalyzingTypography(true);
    setStatusBanner('A IA está analisando o estilo visual e selecionando fontes no Google Fonts...');

    try {
      const response = await apiFetch('/api/typography/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ briefing }),
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.pairings) && data.pairings.length > 0) {
          setAiPairings(data.pairings);
        }
        if (data.analysisSummary) setAiAnalysisSummary(data.analysisSummary);
        if (data.voiceScript) {
          setAiTypographyVoiceScript(data.voiceScript);
          if (voiceEnabled) speakText(data.voiceScript);
        }
        setStatusBanner(
          '3 combinações harmoniosas do Google Fonts prontas para aplicar em 1 clique!'
        );
        return;
      }

      setAiPairings(
        buildFallbackTypographySuggestions(briefing.visualStyle, briefing.theme, briefing.tone)
      );
      setStatusBanner('Sugestões harmoniosas de tipografia atualizadas!');
    } catch {
      setAiPairings(
        buildFallbackTypographySuggestions(briefing.visualStyle, briefing.theme, briefing.tone)
      );
      setStatusBanner('Sugestões harmoniosas de tipografia prontas para aplicar!');
    } finally {
      setIsAnalyzingTypography(false);
    }
  }, [briefing, speakText, voiceEnabled]);

  // Ensure any Google Font chosen by the Design Copilot or Typography AI loads immediately across all slides
  useEffect(() => {
    const activeFamilies = [
      typography.headingFont,
      typography.bodyFont,
      ...(designPlan ? [designPlan.typography.headingFont, designPlan.typography.bodyFont] : []),
    ];
    const url = buildGoogleFontsUrl(activeFamilies);
    if (!url) return;

    const linkId = 'carrossel-global-active-fonts';
    let linkEl = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.id = linkId;
      linkEl.rel = 'stylesheet';
      document.head.appendChild(linkEl);
    }
    if (linkEl.href !== url) {
      linkEl.href = url;
    }
  }, [
    typography.headingFont,
    typography.bodyFont,
    designPlan?.typography.headingFont,
    designPlan?.typography.bodyFont,
  ]);

  const handleApplyFontPairing = useCallback(
    (pairing: FontPairingSuggestion) => {
      recordUndoSnapshot();
      setTypography((prev) => ({
        ...prev,
        headingFont: pairing.headingFont,
        bodyFont: pairing.bodyFont,
        headingWeight: pairing.headingWeight,
        bodyWeight: pairing.bodyWeight,
        headingSizeScale:
          typeof pairing.headingSizeScale === 'number'
            ? pairing.headingSizeScale
            : prev.headingSizeScale,
        bodySizeScale:
          typeof pairing.bodySizeScale === 'number'
            ? pairing.bodySizeScale
            : prev.bodySizeScale,
        lineHeightScale:
          typeof pairing.lineHeightScale === 'number'
            ? pairing.lineHeightScale
            : prev.lineHeightScale,
        letterSpacingPx:
          typeof pairing.letterSpacingPx === 'number'
            ? pairing.letterSpacingPx
            : prev.letterSpacingPx,
        useCustomTextColors: true,
        headingColor: pairing.suggestedColors.heading,
        bodyColor: pairing.suggestedColors.body,
        accentColor: pairing.suggestedColors.accent,
        tonality: {
          ...prev.tonality,
          hueShift: pairing.suggestedTonality.hueShift,
          saturation: pairing.suggestedTonality.saturation,
          lightness: pairing.suggestedTonality.lightness,
          warmth: pairing.suggestedTonality.warmth,
        },
      }));
      setStatusBanner(
        `Combinação "${pairing.name}" aplicada (${pairing.headingFont} + ${pairing.bodyFont})!`
      );
    },
    [recordUndoSnapshot]
  );

  const handleAnalyzeBodyTypographyWithAI = useCallback(async () => {
    setIsAnalyzingBodyTypography(true);
    setStatusBanner('A IA está selecionando fonte, cor e tamanho ideais para o Texto de Apoio...');
    const activeBg = getActiveColors(briefing).bg;

    try {
      const response = await apiFetch('/api/typography/suggest-body', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ briefing, headingFont: typography.headingFont }),
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          setBodyAiSuggestions(data.suggestions);
        }
        if (data.voiceScript && voiceEnabled) speakText(data.voiceScript);
        setStatusBanner('3 sugestões de visibilidade para o Texto de Apoio prontas!');
        return;
      }

      setBodyAiSuggestions(
        buildFallbackBodyTypographySuggestions(
          briefing.visualStyle,
          typography.headingFont,
          activeBg,
          briefing.tone
        )
      );
      setStatusBanner('Sugestões de tipografia para o Texto de Apoio atualizadas!');
    } catch {
      setBodyAiSuggestions(
        buildFallbackBodyTypographySuggestions(
          briefing.visualStyle,
          typography.headingFont,
          activeBg,
          briefing.tone
        )
      );
      setStatusBanner('Sugestões de tipografia para o Texto de Apoio prontas!');
    } finally {
      setIsAnalyzingBodyTypography(false);
    }
  }, [briefing, typography.headingFont, speakText, voiceEnabled]);

  const handleApplyBodySuggestion = useCallback(
    (suggestion: BodyTypographySuggestion) => {
      recordUndoSnapshot();
      setTypography((prev) => ({
        ...prev,
        bodyFont: suggestion.bodyFont,
        bodyWeight: suggestion.bodyWeight,
        bodyColor: suggestion.bodyColor,
        useCustomBodyColor: true,
        bodySizeScale: suggestion.bodySizeScale,
        ...(suggestion.bodyEmphasisStyle
          ? { bodyEmphasisStyle: suggestion.bodyEmphasisStyle }
          : {}),
      }));
      setStatusBanner(
        `Texto de Apoio atualizado: ${suggestion.bodyFont} · ${suggestion.sizeLabel}`
      );
    },
    [recordUndoSnapshot]
  );

  // Calibrated Audit & Remediation Handlers
  const runCarouselEvaluation = useCallback(
    async (payload: {
      slides: GeneratedCarouselResult['slides'];
      caption: string;
      hashtags: string[];
      silentVoice?: boolean;
    }): Promise<CarouselDecisionReport | null> => {
      setIsEvaluatingDecisions(true);
      setDecisionError(null);
      setStatusBanner('Executando auditoria calibrada de pontuação, classificação e ranking...');

      try {
        const response = await apiFetch('/api/carousel/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefing,
            slides: payload.slides,
            caption: payload.caption,
            hashtags: payload.hashtags,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.report) {
          const message =
            typeof data.error === 'string' && data.error.trim()
              ? data.error
              : 'Não foi possível concluir a avaliação calibrada agora.';
          setDecisionError(message);
          setStatusBanner(message);
          return null;
        }

        const report = data.report as CarouselDecisionReport;
        setDecisionReport(report);
        setStatusBanner(
          `Auditoria concluída: índice geral de ${report.overallScorePercent}% em ${report.slideScores.length} slides.`
        );
        if (!payload.silentVoice && voiceEnabled && report.voiceSummary) {
          speakText(report.voiceSummary);
        }
        return report;
      } catch {
        const message = 'Erro de rede ao executar a avaliação calibrada.';
        setDecisionError(message);
        setStatusBanner(message);
        return null;
      } finally {
        setIsEvaluatingDecisions(false);
      }
    },
    [briefing, speakText, voiceEnabled]
  );

  const handleEvaluateCarouselDecisions = useCallback(async () => {
    setLastOptimizationSummary(null);
    await runCarouselEvaluation({
      slides: carouselResult.slides,
      caption: carouselResult.caption,
      hashtags: carouselResult.hashtags,
    });
  }, [carouselResult.caption, carouselResult.hashtags, carouselResult.slides, runCarouselEvaluation]);

  const handleRollbackAuditOptimization = useCallback(() => {
    if (!auditRollbackSnapshot) return;
    recordUndoSnapshot();
    const restoredCarousel: GeneratedCarouselResult = JSON.parse(
      JSON.stringify(auditRollbackSnapshot.carouselResult)
    );
    setCarouselResult(restoredCarousel);
    setDecisionReport(auditRollbackSnapshot.report);
    setQualityMeta(auditRollbackSnapshot.qualityMeta);
    setAuditComparison(null);
    setAuditRollbackSnapshot(null);
    setLastOptimizationSummary('Versão anterior restaurada com segurança a partir do snapshot imutável.');
    setStatusBanner('Versão anterior do carrossel restaurada com sucesso.');
  }, [auditRollbackSnapshot, recordUndoSnapshot]);

  const handlePolishSingleSlide = useCallback(
    async (slideId: string) => {
      const targetIndex = carouselResult.slides.findIndex((s) => s.id === slideId);
      if (targetIndex < 0) return;
      const targetSlide = carouselResult.slides[targetIndex];

      // Save immutable snapshot before single-slide AI polish (both Undo history & explicit Rollback button)
      recordUndoSnapshot();
      const immutableBeforeCarousel: GeneratedCarouselResult = JSON.parse(
        JSON.stringify(carouselResult)
      );
      const beforeReportSnapshot = decisionReport;
      const beforeQualityMetaSnapshot = qualityMeta;

      setPolishingSlideId(slideId);
      setDecisionError(null);
      setStatusBanner(
        `Polindo cirurgicamente o Slide ${String(targetSlide.slideNumber).padStart(2, '0')} sob as rubricas de Marketing 4.0...`
      );

      try {
        const response = await apiFetch('/api/carousel/polish-slide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefing,
            targetSlideId: targetSlide.id,
            targetSlideNumber: targetSlide.slideNumber,
            slides: carouselResult.slides.map((s) => ({
              id: s.id,
              slideNumber: s.slideNumber,
              kicker: s.kicker,
              headline: s.headline,
              body: s.body,
              visualPrompt: s.visualPrompt,
              designTip: s.designTip,
            })),
            caption: carouselResult.caption,
            hashtags: carouselResult.hashtags,
            report: decisionReport,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.polishedSlide) {
          const message =
            typeof data.error === 'string' && data.error.trim()
              ? data.error
              : 'Não foi possível polir este slide agora.';
          setDecisionError(message);
          setStatusBanner(message);
          return;
        }

        const nextPolished = data.polishedSlide as GeneratedCarouselResult['slides'][number];
        const mergedSlides = carouselResult.slides.map((prev, idx) =>
          idx === targetIndex
            ? {
                ...nextPolished,
                id: prev.id,
                slideNumber: prev.slideNumber,
                customImageDataUrl: prev.customImageDataUrl ?? null,
                customImageName: prev.customImageName ?? null,
                ...(prev.textPlacement ? { textPlacement: prev.textPlacement } : {}),
              }
            : prev
        );

        const mergedResult: GeneratedCarouselResult = {
          ...carouselResult,
          slides: mergedSlides,
        };

        setAuditRollbackSnapshot({
          carouselResult: immutableBeforeCarousel,
          report: beforeReportSnapshot,
          qualityMeta: beforeQualityMetaSnapshot,
        });
        setCarouselResult(mergedResult);

        let freshReport: CarouselDecisionReport | null =
          (data.auditReport as CarouselDecisionReport | null) || null;
        if (freshReport) {
          setDecisionReport(freshReport);
        } else {
          freshReport = await runCarouselEvaluation({
            slides: mergedResult.slides,
            caption: mergedResult.caption,
            hashtags: mergedResult.hashtags,
            silentVoice: true,
          });
        }

        const comparison: AuditBeforeAfterComparison =
          (data.beforeAfterComparison as AuditBeforeAfterComparison | null) ||
          buildAuditBeforeAfterComparison({
            mode: 'single_slide',
            beforeSlides: immutableBeforeCarousel.slides,
            afterSlides: mergedSlides,
            beforeReport: beforeReportSnapshot,
            afterReport: freshReport,
            cycles: [
              {
                cycle: 1,
                focusTitle: `Polimento Cirúrgico · Slide ${String(targetSlide.slideNumber).padStart(2, '0')}`,
                scoreBefore: beforeReportSnapshot?.overallScorePercent ?? null,
                scoreAfter: freshReport?.overallScorePercent ?? null,
                improvements: [
                  typeof data.changeSummary === 'string' && data.changeSummary.trim()
                    ? data.changeSummary.trim()
                    : 'Slide refinado cirurgicamente.',
                ],
              },
            ],
          });
        setAuditComparison(comparison);

        const summaryText =
          typeof data.changeSummary === 'string' && data.changeSummary.trim()
            ? `Slide ${String(targetSlide.slideNumber).padStart(2, '0')} polido: ${data.changeSummary.trim()}`
            : `Slide ${String(targetSlide.slideNumber).padStart(2, '0')} polido cirurgicamente e reavaliado.`;
        setLastOptimizationSummary(summaryText);

        const updatedSlideScore = freshReport?.slideScores.find(
          (sc) => sc.slideId === targetSlide.id || sc.slideNumber === targetSlide.slideNumber
        );
        setStatusBanner(
          updatedSlideScore
            ? `Slide ${String(targetSlide.slideNumber).padStart(2, '0')} elevado para ${updatedSlideScore.impactPercent}% (nota geral: ${freshReport?.overallScorePercent ?? '--'}%).`
            : summaryText
        );
      } catch {
        const message = 'Erro de rede ao polir o slide selecionado.';
        setDecisionError(message);
        setStatusBanner(message);
      } finally {
        setPolishingSlideId(null);
      }
    },
    [
      briefing,
      carouselResult,
      decisionReport,
      qualityMeta,
      recordUndoSnapshot,
      runCarouselEvaluation,
    ]
  );

  const handlePolishWeakSlidesBatch = useCallback(async () => {
    const weakSlides = getSlidesBelowScoreThreshold(
      decisionReport,
      GOLDEN_RULE_MIN_SLIDE_PERCENT
    );
    if (weakSlides.length === 0) {
      setStatusBanner(
        `Todos os slides já estão com pontuação igual ou superior a ${GOLDEN_RULE_MIN_SLIDE_PERCENT}%.`
      );
      return;
    }

    // Save immutable snapshot before batch polish (both Undo history & explicit Rollback button)
    recordUndoSnapshot();
    const immutableBeforeCarousel: GeneratedCarouselResult = JSON.parse(
      JSON.stringify(carouselResult)
    );
    const beforeReportSnapshot = decisionReport;
    const beforeQualityMetaSnapshot = qualityMeta;
    const targetIds = weakSlides.map((s) => s.slideId);
    const targetIdSet = new Set(targetIds);

    setIsBatchPolishingWeakSlides(true);
    setDecisionError(null);
    setStatusBanner(
      `Aplicando polimento cirúrgico em lote em ${weakSlides.length} slide(s) abaixo de ${GOLDEN_RULE_MIN_SLIDE_PERCENT}%...`
    );

    try {
      const response = await apiFetch('/api/carousel/polish-slides-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          targetSlideIds: targetIds,
          slides: carouselResult.slides.map((s) => ({
            id: s.id,
            slideNumber: s.slideNumber,
            kicker: s.kicker,
            headline: s.headline,
            body: s.body,
            visualPrompt: s.visualPrompt,
            designTip: s.designTip,
          })),
          caption: carouselResult.caption,
          hashtags: carouselResult.hashtags,
          report: decisionReport,
        }),
      });

      let nextSlides: GeneratedCarouselResult['slides'] | null = null;
      let freshReport: CarouselDecisionReport | null = null;
      let serverComparison: AuditBeforeAfterComparison | null = null;
      let serverChangeSummary = '';

      if (response.status === 404) {
        // Graceful fallback if the running backend hasn't reloaded the new batch route yet
        let workingSlides = carouselResult.slides.map((s) => ({ ...s }));
        let latestReport: CarouselDecisionReport | null = decisionReport;
        const perSlideNotes: string[] = [];

        for (let i = 0; i < weakSlides.length; i += 1) {
          const target = weakSlides[i];
          setStatusBanner(
            `Polindo em lote (${i + 1}/${weakSlides.length}): Slide ${target.slideNumber}...`
          );
          const singleRes = await apiFetch('/api/carousel/polish-slide', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              briefing,
              slideId: target.slideId,
              slides: workingSlides.map((s) => ({
                id: s.id,
                slideNumber: s.slideNumber,
                kicker: s.kicker,
                headline: s.headline,
                body: s.body,
                visualPrompt: s.visualPrompt,
                designTip: s.designTip,
              })),
              caption: carouselResult.caption,
              hashtags: carouselResult.hashtags,
              report: latestReport,
            }),
          });
          const singleData = await singleRes.json().catch(() => ({}));
          if (!singleRes.ok || !singleData.updatedSlide) {
            const msg =
              typeof singleData.error === 'string' && singleData.error.trim()
                ? singleData.error
                : `Falha ao polir o Slide ${target.slideNumber} durante o lote.`;
            setDecisionError(msg);
            setStatusBanner(msg);
            return;
          }
          const polished = singleData.updatedSlide as GeneratedCarouselResult['slides'][number];
          workingSlides = workingSlides.map((prev) =>
            prev.id === target.slideId
              ? {
                  ...polished,
                  id: prev.id,
                  slideNumber: prev.slideNumber,
                  customImageDataUrl: prev.customImageDataUrl ?? null,
                  customImageName: prev.customImageName ?? null,
                  ...(prev.textPlacement ? { textPlacement: prev.textPlacement } : {}),
                }
              : prev
          );
          if (singleData.auditReport) {
            latestReport = singleData.auditReport as CarouselDecisionReport;
          }
          if (typeof singleData.changeSummary === 'string' && singleData.changeSummary.trim()) {
            perSlideNotes.push(`Slide ${target.slideNumber}: ${singleData.changeSummary.trim()}`);
          }
        }

        nextSlides = workingSlides;
        freshReport = latestReport;
        serverChangeSummary =
          perSlideNotes.length > 0
            ? perSlideNotes.join(' · ')
            : `${weakSlides.length} slide(s) abaixo de 80% refinado(s) em lote.`;
      } else {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !Array.isArray(data.updatedSlides)) {
          const message =
            typeof data.error === 'string' && data.error.trim()
              ? data.error
              : 'Não foi possível concluir o polimento em lote agora.';
          setDecisionError(message);
          setStatusBanner(message);
          return;
        }
        nextSlides = data.updatedSlides as GeneratedCarouselResult['slides'];
        freshReport = (data.auditReport as CarouselDecisionReport | null) || null;
        serverComparison = (data.beforeAfterComparison as AuditBeforeAfterComparison | null) || null;
        serverChangeSummary =
          typeof data.changeSummary === 'string' ? data.changeSummary.trim() : '';
      }

      const mergedSlides = carouselResult.slides.map((prev, idx) => {
        if (!targetIdSet.has(prev.id)) {
          return prev;
        }
        const matched =
          nextSlides.find((s) => s.id === prev.id || s.slideNumber === prev.slideNumber) ||
          nextSlides[idx];
        if (!matched) return prev;
        return {
          ...matched,
          id: prev.id,
          slideNumber: prev.slideNumber,
          customImageDataUrl: prev.customImageDataUrl ?? null,
          customImageName: prev.customImageName ?? null,
          ...(prev.textPlacement ? { textPlacement: prev.textPlacement } : {}),
        };
      });

      const mergedResult: GeneratedCarouselResult = {
        ...carouselResult,
        slides: mergedSlides,
      };

      setAuditRollbackSnapshot({
        carouselResult: immutableBeforeCarousel,
        report: beforeReportSnapshot,
        qualityMeta: beforeQualityMetaSnapshot,
      });
      setCarouselResult(mergedResult);

      if (freshReport) {
        setDecisionReport(freshReport);
      } else {
        freshReport = await runCarouselEvaluation({
          slides: mergedResult.slides,
          caption: mergedResult.caption,
          hashtags: mergedResult.hashtags,
          silentVoice: true,
        });
      }

      const comparison: AuditBeforeAfterComparison =
        serverComparison ||
        buildAuditBeforeAfterComparison({
          mode: 'batch_weak_slides',
          beforeSlides: immutableBeforeCarousel.slides,
          afterSlides: mergedSlides,
          beforeReport: beforeReportSnapshot,
          afterReport: freshReport,
          cycles: [
            {
              cycle: 1,
              focusTitle: `Polimento em Lote · ${weakSlides.length} slide(s) < ${GOLDEN_RULE_MIN_SLIDE_PERCENT}%`,
              scoreBefore: beforeReportSnapshot?.overallScorePercent ?? null,
              scoreAfter: freshReport?.overallScorePercent ?? null,
              improvements: [
                serverChangeSummary ||
                  `${weakSlides.length} slide(s) abaixo de 80% refinado(s) em lote.`,
              ],
            },
          ],
        });
      setAuditComparison(comparison);

      const summaryText = serverChangeSummary
        ? `Polimento em lote concluído: ${serverChangeSummary}`
        : `${weakSlides.length} slide(s) abaixo de 80% polidos cirurgicamente em lote e reavaliados.`;
      setLastOptimizationSummary(summaryText);

      if (freshReport) {
        const remainingWeak = getSlidesBelowScoreThreshold(
          freshReport,
          GOLDEN_RULE_MIN_SLIDE_PERCENT
        ).length;
        setStatusBanner(
          `Polimento em lote concluído! Nota geral em ${freshReport.overallScorePercent}% (${
            remainingWeak === 0
              ? 'todos os slides atingiram ≥ 80%'
              : `${remainingWeak} slide(s) ainda abaixo de 80%`
          }).`
        );
      } else {
        setStatusBanner(summaryText);
      }
    } catch {
      const message = 'Erro de rede ao executar o polimento em lote.';
      setDecisionError(message);
      setStatusBanner(message);
    } finally {
      setIsBatchPolishingWeakSlides(false);
    }
  }, [
    briefing,
    carouselResult,
    decisionReport,
    qualityMeta,
    recordUndoSnapshot,
    runCarouselEvaluation,
  ]);

  const handleRevertSingleComparisonSlide = useCallback(
    (slideId: string) => {
      if (!auditComparison) return;
      const diff = auditComparison.slideDiffs.find((d) => d.slideId === slideId);
      if (!diff || !diff.changed) return;

      recordUndoSnapshot();
      setCarouselResult((prev) => ({
        ...prev,
        slides: prev.slides.map((s) =>
          s.id === slideId
            ? {
                ...s,
                kicker: diff.beforeKicker !== undefined ? diff.beforeKicker : s.kicker,
                headline: diff.beforeHeadline,
                body: diff.beforeBody,
              }
            : s
        ),
      }));

      setAuditComparison((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          slideDiffs: prev.slideDiffs.map((d) =>
            d.slideId === slideId
              ? {
                  ...d,
                  afterKicker: d.beforeKicker,
                  afterHeadline: d.beforeHeadline,
                  afterBody: d.beforeBody,
                  afterScorePercent: d.beforeScorePercent,
                  changed: false,
                }
              : d
          ),
        };
      });

      setStatusBanner(
        `Slide ${String(diff.slideNumber).padStart(2, '0')} revertido para a versão anterior ao polimento.`
      );
    },
    [auditComparison, recordUndoSnapshot]
  );

  const handleOptimizeFromAudit = useCallback(async () => {
    if (!decisionReport) return;
    recordUndoSnapshot();
    const immutableBeforeCarousel: GeneratedCarouselResult = JSON.parse(
      JSON.stringify(carouselResult)
    );
    const beforeReportSnapshot = decisionReport;
    const beforeQualityMetaSnapshot = qualityMeta;

    setIsOptimizingFromAudit(true);
    setDecisionError(null);
    setLastOptimizationSummary(null);
    setStatusBanner('Orquestração Marketing 4.0 executando até 3 ciclos cirúrgicos...');

    try {
      const response = await apiFetch('/api/carousel/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          slides: carouselResult.slides.map((s) => ({
            id: s.id,
            slideNumber: s.slideNumber,
            kicker: s.kicker,
            headline: s.headline,
            body: s.body,
            visualPrompt: s.visualPrompt,
            designTip: s.designTip,
          })),
          caption: carouselResult.caption,
          hashtags: carouselResult.hashtags,
          report: decisionReport,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.result) {
        const message =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'Não foi possível otimizar o carrossel agora.';
        setDecisionError(message);
        setStatusBanner(message);
        return;
      }

      const optimized = data.result as GeneratedCarouselResult;
      const mergedSlides = optimized.slides.map((nextSlide, idx) => {
        const prev = carouselResult.slides[idx];
        return {
          ...nextSlide,
          id: prev?.id || nextSlide.id,
          customImageDataUrl: prev?.customImageDataUrl ?? null,
          customImageName: prev?.customImageName ?? null,
          ...(prev?.textPlacement ? { textPlacement: prev.textPlacement } : {}),
        };
      });

      const mergedResult: GeneratedCarouselResult = { ...optimized, slides: mergedSlides };
      setAuditRollbackSnapshot({
        carouselResult: immutableBeforeCarousel,
        report: beforeReportSnapshot,
        qualityMeta: beforeQualityMetaSnapshot,
      });
      setCarouselResult(mergedResult);

      const improvements: string[] = Array.isArray(data.improvementsApplied)
        ? data.improvementsApplied
        : [];
      setLastOptimizationSummary(
        improvements.length > 0
          ? `Otimização Nível 100 aplicada: ${improvements.slice(0, 3).join(' · ')}`
          : 'Pendências corrigidas pela IA multidisciplinar e reavaliadas.'
      );

      if (data.qualityMeta) setQualityMeta(data.qualityMeta as CarouselQualityMeta);

      let freshReport: CarouselDecisionReport | null =
        (data.auditReport as CarouselDecisionReport | null) || null;
      if (freshReport) {
        setDecisionReport(freshReport);
      } else {
        freshReport = await runCarouselEvaluation({
          slides: mergedResult.slides,
          caption: mergedResult.caption,
          hashtags: mergedResult.hashtags,
          silentVoice: true,
        });
      }

      const comparison: AuditBeforeAfterComparison =
        (data.beforeAfterComparison as AuditBeforeAfterComparison | null) ||
        buildAuditBeforeAfterComparison({
          mode: 'full_optimization',
          beforeSlides: immutableBeforeCarousel.slides,
          afterSlides: mergedSlides,
          beforeReport: beforeReportSnapshot,
          afterReport: freshReport,
          cycles: Array.isArray(data.cycleLogs) ? data.cycleLogs : [],
        });
      setAuditComparison(comparison);

      if (freshReport) {
        const passed = freshReport.checks.filter((c) => c.passed).length;
        setStatusBanner(
          `Excelência atualizada! Nota calibrada em ${freshReport.overallScorePercent}% (${passed}/${freshReport.checks.length} OK).`
        );
        if (voiceEnabled && freshReport.voiceSummary) speakText(freshReport.voiceSummary);
      }
    } catch {
      const message = 'Erro de rede ao otimizar o carrossel.';
      setDecisionError(message);
      setStatusBanner(message);
    } finally {
      setIsOptimizingFromAudit(false);
    }
  }, [
    briefing,
    carouselResult,
    decisionReport,
    qualityMeta,
    recordUndoSnapshot,
    runCarouselEvaluation,
    speakText,
    voiceEnabled,
  ]);

  const handleApplyHookAlternative = useCallback(
    (hook: HookAlternative) => {
      recordUndoSnapshot();
      setCarouselResult((prev) => {
        if (prev.slides.length === 0) return prev;
        return {
          ...prev,
          slides: prev.slides.map((slide, idx) =>
            idx === 0 ? { ...slide, headline: hook.headline, body: hook.body } : slide
          ),
        };
      });
      setStatusBanner(`Gancho "${hook.angle}" aplicado ao Slide 01!`);
    },
    [recordUndoSnapshot]
  );

  const handleJumpToEditSlide = useCallback((slideId: string) => {
    setActiveSlideId(slideId);
    setStudioViewMode('stage');
    setActiveStep('studio');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleApplyAuditSurgicalPatch = useCallback(
    (patch: SurgicalAuditFixPatch) => {
      recordUndoSnapshot();
      if (patch.briefingPatch) {
        setBriefing((prev) => ({
          ...prev,
          ...patch.briefingPatch,
          customColors: patch.briefingPatch?.customColors
            ? { ...prev.customColors, ...patch.briefingPatch.customColors }
            : prev.customColors,
        }));
      }
      if (patch.typographyPatch) {
        setTypography((prev) => ({ ...prev, ...patch.typographyPatch }));
      }
      if (patch.updatedSlides) {
        setCarouselResult((prev) => ({
          ...prev,
          slides: patch.updatedSlides!,
        }));
      }
      setStatusBanner(patch.summary);
    },
    [recordUndoSnapshot]
  );

  const handleApplyAuditAiSlideFix = useCallback(
    (
      slideId: string,
      fixedFields: Pick<SlideItem, 'kicker' | 'headline' | 'body' | 'visualPrompt' | 'designTip'>,
      summary: string
    ) => {
      recordUndoSnapshot();
      setCarouselResult((prev) => ({
        ...prev,
        slides: prev.slides.map((slide) =>
          slide.id === slideId
            ? {
                ...slide,
                kicker: fixedFields.kicker,
                headline: fixedFields.headline,
                body: fixedFields.body,
                visualPrompt: fixedFields.visualPrompt,
                designTip: fixedFields.designTip,
              }
            : slide
        ),
      }));
      setStatusBanner(summary);
    },
    [recordUndoSnapshot]
  );

  const handleDispatchAuditHandoff = useCallback(
    (packet: AuditHandoffPacket) => {
      const stripPreviousAuditBlock = (text: string): string => {
        const markerIdx = text.indexOf('[DIRETRIZES DA AUDITORIA');
        return (markerIdx >= 0 ? text.slice(0, markerIdx) : text).trim();
      };

      setActiveAuditHandoff(packet);

      if (packet.targetStep === 'copy') {
        setCopySummary((prev) => {
          const base = stripPreviousAuditBlock(prev);
          return base ? `${base}\n\n${packet.promptInjectionText}` : packet.promptInjectionText;
        });
      } else if (packet.targetStep === 'design') {
        setDesignBrief((prev) => {
          const base = stripPreviousAuditBlock(prev);
          return base ? `${base}\n\n${packet.promptInjectionText}` : packet.promptInjectionText;
        });
      } else if (packet.targetStep === 'studio' && packet.affectedSlideNumbers.length > 0) {
        const firstAffected = carouselResult.slides.find(
          (slide) => slide.slideNumber === packet.affectedSlideNumbers[0]
        );
        if (firstAffected) {
          setActiveSlideId(firstAffected.id);
          setStudioViewMode('stage');
        }
      }

      setActiveStep(packet.targetStep);
      setStatusBanner(
        `Diretrizes da Auditoria enviadas para ${packet.stageLabel} (${packet.copilotName}).`
      );
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [carouselResult.slides]
  );

  // Dedicated Copiloto de Copy Handlers
  const handleChangeCopyDirectorConfig = useCallback((patch: Partial<CopyDirectorConfig>) => {
    setCopyDirectorConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleGenerateCopyCopilot = useCallback(async () => {
    setIsGeneratingCopy(true);
    setCopyError(null);
    setStatusBanner(`Direção de Copy redigindo ${briefing.slideCount} slides, ganchos A/B/C e legenda...`);

    try {
      const response = await apiFetch('/api/copy/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          summary: copySummary,
          directorConfig: copyDirectorConfig,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.copyResult) {
        const message =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'Não foi possível gerar a copy dos slides agora.';
        setCopyError(message);
        setStatusBanner(message);
        return;
      }

      setCopyResult(data.copyResult);
      setStatusBanner(
        `Copiloto de Copy concluiu ${data.copyResult.slides.length} slides com ganchos A/B/C e legenda editorial!`
      );
      if (voiceEnabled && data.copyResult.voiceSummary) {
        speakText(data.copyResult.voiceSummary);
      }
    } catch {
      const message = 'Erro de rede ao acionar o Copiloto de Copy.';
      setCopyError(message);
      setStatusBanner(message);
    } finally {
      setIsGeneratingCopy(false);
    }
  }, [briefing, copyDirectorConfig, copySummary, speakText, voiceEnabled]);

  const handleProofreadCopyCopilot = useCallback(async () => {
    setIsProofreadingCopy(true);
    setCopyError(null);
    setStatusBanner('Revisor-Chefe analisando gramática, ortografia, crase e coesão contextual...');

    const sourceSlides: CopyCopilotSlide[] = copyResult
      ? copyResult.slides
      : normalizeCopyCopilotSlides(
          carouselResult.slides.map((s) => ({
            slideNumber: s.slideNumber,
            kicker: s.kicker,
            headline: s.headline,
            body: s.body,
            copyNote: s.designTip || '',
          })),
          carouselResult.slides.length,
          briefing
        );
    const sourceCaption = copyResult?.editorialCaption ?? carouselResult.caption;

    try {
      const response = await apiFetch('/api/copy/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing,
          slides: sourceSlides,
          editorialCaption: sourceCaption,
          directorConfig: copyDirectorConfig,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.proofreadReport) {
        const message =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'Não foi possível concluir a revisão gramatical e contextual agora.';
        setCopyError(message);
        setStatusBanner(message);
        return;
      }

      setCopyResult((prev) => {
        if (prev) {
          return { ...prev, proofreadReport: data.proofreadReport };
        }
        return {
          generatedAt: new Date().toISOString(),
          slideCount: sourceSlides.length,
          summaryUsed: copySummary,
          slides: sourceSlides,
          numberedScript: formatNumberedCopyScript(sourceSlides),
          voiceSummary: data.proofreadReport.summary,
          editorialCaption: sourceCaption,
          proofreadReport: data.proofreadReport,
        };
      });

      const count = Array.isArray(data.proofreadReport.issues)
        ? data.proofreadReport.issues.length
        : 0;
      setStatusBanner(
        count > 0
          ? `Revisão PT-BR concluída (${data.proofreadReport.overallLinguisticScore}%): ${count} ajuste${count > 1 ? 's' : ''} sugerido${count > 1 ? 's' : ''}.`
          : `Revisão PT-BR concluída (${data.proofreadReport.overallLinguisticScore}%): texto impecável!`
      );
    } catch {
      const message = 'Erro de rede ao executar a revisão gramatical e contextual.';
      setCopyError(message);
      setStatusBanner(message);
    } finally {
      setIsProofreadingCopy(false);
    }
  }, [briefing, carouselResult.caption, carouselResult.slides, copyDirectorConfig, copyResult, copySummary]);

  const handleApplyProofreadCorrections = useCallback(() => {
    setCopyResult((prev) => {
      if (!prev?.proofreadReport) return prev;
      const correctedSlides = prev.proofreadReport.correctedSlides;
      return {
        ...prev,
        slides: correctedSlides,
        numberedScript: formatNumberedCopyScript(correctedSlides),
        editorialCaption: prev.proofreadReport.correctedCaption ?? prev.editorialCaption,
        proofreadReport: {
          ...prev.proofreadReport,
          issues: [],
          overallLinguisticScore: Math.max(prev.proofreadReport.overallLinguisticScore, 96),
          orthographyStatus: 'excelente',
          grammarStatus: 'excelente',
          cohesionStatus: 'excelente',
          toneFitStatus: 'excelente',
          summary: 'Todas as correções gramaticais, ortográficas e contextuais foram aplicadas aos slides.',
        },
      };
    });
    setStatusBanner('Correções gramaticais, ortográficas e contextuais aplicadas!');
  }, []);

  const handleApplySafeCopyTypographyFixes = useCallback(() => {
    setCopyResult((prev) => {
      if (!prev) return prev;
      const fixedSlides = applySafeLocalTypographyFixes(prev.slides);
      return {
        ...prev,
        slides: fixedSlides,
        numberedScript: formatNumberedCopyScript(fixedSlides),
      };
    });
    setStatusBanner('Higiene tipográfica aplicada (espaços e pontuação ajustados).');
  }, []);

  const handleRewriteSingleCopySlide = useCallback(
    async (slideNumber: number, intent: CopySlideRewriteIntent) => {
      if (!copyResult) return;
      setRewritingCopySlideNumber(slideNumber);
      setCopyError(null);
      setStatusBanner(`Reescrevendo Slide ${String(slideNumber).padStart(2, '0')} com precisão editorial...`);

      try {
        const response = await apiFetch('/api/copy/rewrite-slide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefing,
            slides: copyResult.slides,
            slideNumber,
            intent,
            directorConfig: copyDirectorConfig,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.updatedSlide) {
          const message =
            typeof data.error === 'string' && data.error.trim()
              ? data.error
              : 'Não foi possível reescrever o slide agora.';
          setCopyError(message);
          setStatusBanner(message);
          return;
        }

        setCopyResult((prev) => {
          if (!prev) return prev;
          const nextSlides = prev.slides.map((s) =>
            s.slideNumber === slideNumber ? data.updatedSlide : s
          );
          return {
            ...prev,
            slides: nextSlides,
            numberedScript: formatNumberedCopyScript(nextSlides),
          };
        });
        setStatusBanner(`Slide ${String(slideNumber).padStart(2, '0')} reescrito preservando a coesão do carrossel!`);
      } catch {
        const message = 'Erro de rede ao reescrever o slide.';
        setCopyError(message);
        setStatusBanner(message);
      } finally {
        setRewritingCopySlideNumber(null);
      }
    },
    [briefing, copyDirectorConfig, copyResult]
  );

  const handleApplyCopyHookVariant = useCallback((variant: CopyHookVariant) => {
    setCopyResult((prev) => {
      if (!prev || prev.slides.length === 0) return prev;
      const nextSlides = prev.slides.map((s, idx) =>
        idx === 0
          ? {
              ...s,
              kicker: variant.kicker,
              headline: variant.headline,
              body: variant.body,
            }
          : s
      );
      return {
        ...prev,
        slides: nextSlides,
        numberedScript: formatNumberedCopyScript(nextSlides),
      };
    });
    setStatusBanner(`Gancho "${variant.angleLabel}" aplicado na Capa (Slide 01)!`);
  }, []);

  const handleUpdateCopyEditorialCaption = useCallback((editorialCaption: string) => {
    setCopyResult((prev) => (prev ? { ...prev, editorialCaption } : prev));
  }, []);

  const handleUpdateCopySlide = useCallback(
    (
      slideNumber: number,
      patch: Partial<Pick<CopyCopilotSlide, 'kicker' | 'headline' | 'body'>>
    ) => {
      setCopyResult((prev) => {
        if (!prev) return prev;
        const nextSlides = prev.slides.map((s) =>
          s.slideNumber === slideNumber ? { ...s, ...patch } : s
        );
        return {
          ...prev,
          slides: nextSlides,
          numberedScript: formatNumberedCopyScript(nextSlides),
        };
      });
    },
    []
  );

  const handleApplyCopyToCarousel = useCallback(
    (copySlides: CopyCopilotSlide[], editorialCaption?: string) => {
      recordUndoSnapshot();
      setDecisionReport(null);
      setLastOptimizationSummary(null);
      setCarouselResult((prev) => {
        const mergedSlides = mergeCopyIntoCarouselSlides(prev.slides, copySlides, briefing);
        const freshCaption =
          typeof editorialCaption === 'string' && editorialCaption.trim()
            ? editorialCaption.trim()
            : [
                mergedSlides[0]?.headline || briefing.theme,
                '',
                ...mergedSlides.slice(1, -1).map((s, idx) => `0${idx + 1}. ${s.headline}`),
                '',
                briefing.cta || mergedSlides[mergedSlides.length - 1]?.body || '',
                `Siga ${briefing.profileHandle || '@maestrosdaia'} para acompanhar os próximos conteúdos.`,
              ]
                .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
                .join('\n');
        return {
          ...prev,
          title: briefing.theme || prev.title,
          slides: mergedSlides,
          caption: freshCaption,
        };
      });
      setStatusBanner(
        `Copy dos ${copySlides.length} slides e legenda editorial aplicadas mantendo suas fotos e tipografia!`
      );
      setActiveStep('studio');
    },
    [briefing, recordUndoSnapshot]
  );

  // Dedicated Copiloto de Design Handlers
  const handleApplyDesignPlan = useCallback(
    (plan: DesignCopilotPlan, navigateToStudio = false) => {
      recordUndoSnapshot();
      setDesignPlan(plan);
      setIsDesignPlanApplied(true);
      setTypography((prev) => buildTypographyFromDesignPlan(prev, plan));
      setCarouselResult((prev) => ({
        ...prev,
        slides: prev.slides.map((slide) => {
          const override = plan.slideOverrides.find((o) => o.slideNumber === slide.slideNumber);
          if (!override) return slide;
          return {
            ...slide,
            visualPrompt: override.visualPrompt || slide.visualPrompt,
            designTip: override.designRationale || slide.designTip,
          };
        }),
      }));
      setStatusBanner(
        `Direção de arte "${plan.artDirectionName}" aplicada com contraste validado!`
      );
      if (navigateToStudio) {
        setActiveStep('studio');
      }
    },
    [recordUndoSnapshot]
  );

  const handleGenerateDesignCopilot = useCallback(async () => {
    setIsGeneratingDesign(true);
    setDesignError(null);
    setStatusBanner(
      `Copiloto de Design criando direção de arte para ${carouselResult.slides.length} slides...`
    );

    try {
      const res = await apiFetch('/api/design/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing: { ...briefing, globalBackgroundImageDataUrl: null },
          hasUserUploadedPhoto: Boolean(briefing.globalBackgroundImageDataUrl),
          slides: carouselResult.slides.map((s) => ({
            id: s.id,
            slideNumber: s.slideNumber,
            kicker: s.kicker,
            headline: s.headline,
            body: s.body,
            visualPrompt: s.visualPrompt,
            designTip: s.designTip,
          })),
          creativeDirection: designBrief,
          specialtyFocus: designSpecialty,
          directorConfig: designDirectorConfig,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data?.designPlan) {
        const message =
          data?.error || 'Não foi possível gerar a direção de arte agora.';
        setDesignError(message);
        setStatusBanner(message);
        return;
      }

      handleApplyDesignPlan(data.designPlan as DesignCopilotPlan, false);
      if (voiceEnabled && data.designPlan.voiceScript) {
        speakText(data.designPlan.voiceScript);
      }
    } catch {
      const message = 'Erro de rede ao acionar o Copiloto de Design.';
      setDesignError(message);
      setStatusBanner(message);
    } finally {
      setIsGeneratingDesign(false);
    }
  }, [
    briefing,
    carouselResult.slides,
    designBrief,
    designDirectorConfig,
    designSpecialty,
    handleApplyDesignPlan,
    speakText,
    voiceEnabled,
  ]);

  const handleChangeDesignDirectorConfig = useCallback(
    (patch: Partial<DesignDirectorConfig>) => {
      setDesignDirectorConfig((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleUpdateDesignPlan = useCallback((nextPlan: DesignCopilotPlan) => {
    setDesignPlan(nextPlan);
    setIsDesignPlanApplied(true);
    setTypography((prev) => buildTypographyFromDesignPlan(prev, nextPlan));
  }, []);

  const handleApplyDesignConceptVariant = useCallback(
    (variant: DesignConceptVariant) => {
      if (!designPlan) return;
      recordUndoSnapshot();
      const switched = applyConceptVariantToDesignPlan(designPlan, variant);
      handleUpdateDesignPlan(switched);
      setStatusBanner(
        `Conceito ${variant.id} ("${variant.conceptName}") aplicado com tipografia e contraste WCAG validados.`
      );
    },
    [designPlan, handleUpdateDesignPlan, recordUndoSnapshot]
  );

  const handleAutoFixDesignHeuristics = useCallback(() => {
    if (!designPlan) return;
    recordUndoSnapshot();
    const fixed = autoFixDesignPlanHeuristics(
      designPlan,
      carouselResult.slides,
      briefing.imageFormat
    );
    handleUpdateDesignPlan(fixed);
    setStatusBanner(
      'Auditoria heurística calibrada: contraste WCAG, escala tipográfica, destaques e ritmo visual ajustados.'
    );
  }, [briefing.imageFormat, carouselResult.slides, designPlan, handleUpdateDesignPlan, recordUndoSnapshot]);

  const handleRedesignSingleDesignSlide = useCallback(
    async (slideNumber: number, tactic: SlideDesignTacticId) => {
      if (!designPlan) return;
      const targetSlide = carouselResult.slides.find((s) => s.slideNumber === slideNumber);
      if (!targetSlide) return;

      setRedesigningDesignSlideNumber(slideNumber);
      setDesignError(null);
      setStatusBanner(`Redesenhando composição do Slide ${slideNumber} com IA...`);

      try {
        const res = await apiFetch('/api/design/redesign-slide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefing: { ...briefing, globalBackgroundImageDataUrl: null },
            slide: {
              slideNumber: targetSlide.slideNumber,
              kicker: targetSlide.kicker,
              headline: targetSlide.headline,
              body: targetSlide.body,
            },
            tactic,
            artDirectionName: designPlan.artDirectionName,
            artMovementId: designPlan.artMovementId || designDirectorConfig.artMovementId,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.override) {
          const msg = data?.error || `Não foi possível redesenhar o Slide ${slideNumber}.`;
          setDesignError(msg);
          setStatusBanner(msg);
          return;
        }

        const nextOverride = data.override as SlideDesignOverride;
        recordUndoSnapshot();
        setDesignPlan((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            slideOverrides: prev.slideOverrides.map((ov) =>
              ov.slideNumber === slideNumber
                ? { ...ov, ...nextOverride, slideNumber }
                : ov
            ),
          };
        });
        setIsDesignPlanApplied(true);
        setCarouselResult((prev) => ({
          ...prev,
          slides: prev.slides.map((s) =>
            s.slideNumber === slideNumber
              ? {
                  ...s,
                  visualPrompt: nextOverride.visualPrompt || s.visualPrompt,
                  designTip: nextOverride.designRationale || s.designTip,
                }
              : s
          ),
        }));
        setStatusBanner(`Slide ${slideNumber} redesenhado com nova composição e destaque.`);
      } catch {
        const msg = `Erro de rede ao redesenhar o Slide ${slideNumber}.`;
        setDesignError(msg);
        setStatusBanner(msg);
      } finally {
        setRedesigningDesignSlideNumber(null);
      }
    },
    [briefing, carouselResult.slides, designDirectorConfig.artMovementId, designPlan, recordUndoSnapshot]
  );

  const handleUpdateSlideDesign = useCallback(
    (slideNumber: number, patch: Partial<SlideDesignOverride>) => {
      setDesignPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          slideOverrides: prev.slideOverrides.map((item) =>
            item.slideNumber === slideNumber ? { ...item, ...patch } : item
          ),
        };
      });
      setIsDesignPlanApplied(true);
    },
    []
  );

  const handleResetDesignPlan = useCallback(() => {
    recordUndoSnapshot();
    setIsDesignPlanApplied(false);
    setStatusBanner('Visual padrão do estúdio restaurado.');
  }, [recordUndoSnapshot]);

  // Briefing Intelligence Studio Handlers (AI Architect + Heuristic Calibration + Safe Rollback)
  const handleApplyBriefingIntelligencePatch = useCallback(
    (patch: Partial<CarouselBriefing>, label: string) => {
      recordUndoSnapshot();
      setBriefingRollbackSnapshot(briefing);
      setBriefing((prev) => ({
        ...prev,
        ...patch,
      }));
      setStatusBanner(`${label} aplicado ao briefing com sucesso.`);
    },
    [briefing, recordUndoSnapshot]
  );

  const handleRollbackBriefingIntelligence = useCallback(() => {
    if (!briefingRollbackSnapshot) return;
    setBriefing(briefingRollbackSnapshot);
    setBriefingRollbackSnapshot(null);
    setStatusBanner('Briefing anterior restaurado com segurança.');
  }, [briefingRollbackSnapshot]);

  const handleGenerateBriefingArchitect = useCallback(
    async (params: {
      rawIdea: string;
      referenceText: string;
      funnelStage: BriefingFunnelStage;
    }) => {
      const idea = params.rawIdea.trim() || briefing.theme.trim();
      if (idea.length < 4 && params.referenceText.trim().length < 15) {
        const msg =
          'Informe uma ideia inicial ou cole um texto-base para o Arquiteto de Briefing estruturar seu projeto.';
        setBriefingArchitectError(msg);
        setStatusBanner(msg);
        return;
      }

      setIsArchitectingBriefing(true);
      setBriefingArchitectError(null);
      setStatusBanner('Arquiteto de Briefing IA estruturando tese, matriz estratégica e 3 ângulos...');

      try {
        const res = await apiFetch('/api/briefing/architect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawIdea: idea,
            referenceText: params.referenceText,
            funnelStage: params.funnelStage,
            briefing: { ...briefing, globalBackgroundImageDataUrl: null },
            cognitiveContext: activeCognitiveMatrix.serverPromptDirective,
            brandDnaContext: activeBrandDna
              ? {
                  brandName: activeBrandDna.marca.nome,
                  voiceTone: activeBrandDna.dna.tom_de_voz,
                  visualTone: activeBrandDna.estilo_visual.tom,
                }
              : null,
          }),
        });
        const data = await res.json();

        if (!res.ok || !data?.architect) {
          const msg = data?.error || 'Não foi possível arquitetar o briefing agora.';
          setBriefingArchitectError(msg);
          setStatusBanner(msg);
          return;
        }

        const architect = data.architect as BriefingArchitectResult;
        setBriefingArchitectResult(architect);
        setStatusBanner(
          `Briefing arquitetado (${architect.domainLabel}) com 3 ângulos A/B/C prontos para aplicar.`
        );
      } catch {
        const msg = 'Erro de rede ao acionar o Arquiteto de Briefing IA.';
        setBriefingArchitectError(msg);
        setStatusBanner(msg);
      } finally {
        setIsArchitectingBriefing(false);
      }
    },
    [activeBrandDna, briefing, activeCognitiveMatrix.serverPromptDirective]
  );

  // Derived Editorial Progress & Step Specs
  const editorialProgress = useMemo(
    () =>
      computeEditorialProgress({
        briefing,
        slides: carouselResult.slides,
        copyResult,
        designPlan,
        isDesignPlanApplied,
        decisionReport,
        hasExportedOnce,
      }),
    [
      briefing,
      carouselResult.slides,
      copyResult,
      decisionReport,
      designPlan,
      hasExportedOnce,
      isDesignPlanApplied,
    ]
  );

  const currentStepSpec = getEditorialStepSpec(activeStep);
  const prevStepId = getPrevEditorialStepId(activeStep);
  const nextStepId = getNextEditorialStepId(activeStep);
  const currentPlatformSpec = getPlatformSpec(briefing.platform);
  const currentFormatSpec = getImageFormatSpec(briefing.imageFormat);
  const coverSlide = carouselResult.slides[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Compact Sticky Top Bar (Responsive across Mobile 390px, Desktop 1440px & Smart TV 1920px+) */}
      <header className="sticky top-0 z-30 w-full bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90 pt-safe overflow-x-clip">
        <div className="max-w-[1680px] mx-auto px-3 sm:px-5 lg:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand + Active Project Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleSelectEditorialStep('briefing')}
              className="text-sm sm:text-base lg:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap font-display truncate cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            >
              <span className="sm:hidden">Carrossel IA</span>
              <span className="hidden sm:inline">Carrossel IA — Maestros da IA</span>
            </button>

            <button
              type="button"
              onClick={() => setIsProjectsModalOpen(true)}
              data-testid="open-projects-modal"
              title="Projetos Salvos, Kits de Marca e Backup JSON"
              className="hidden lg:inline-flex items-center gap-1.5 max-w-[220px] px-2.5 py-1.5 rounded-lg text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:border-amber-500/50 hover:text-amber-200 transition-colors cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{activeProjectName || 'Projeto Ativo'}</span>
            </button>
          </div>

          {/* Right Action Cluster: Undo/Redo, Projects (compact), Voice Mentor Drawer, Generate */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Undo / Redo */}
            <div className="hidden sm:inline-flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyState.past.length === 0}
                data-testid="btn-undo"
                title="Desfazer (Ctrl+Z)"
                aria-label="Desfazer alteração"
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-slate-300 hover:text-amber-300 hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyState.future.length === 0}
                data-testid="btn-redo"
                title="Refazer (Ctrl+Shift+Z)"
                aria-label="Refazer alteração"
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-slate-300 hover:text-amber-300 hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* In-App PWA Install Button (Android / Desktop / iOS) */}
            <PWAInstallButton />

            {/* Projects & Backup Button (Mobile/Tablet icon + label) */}
            <button
              type="button"
              onClick={() => setIsProjectsModalOpen(true)}
              data-testid="open-projects-modal-compact"
              title="Projetos, Kits de Marca e Backup"
              aria-label="Abrir Projetos e Backup"
              className="lg:hidden min-h-[38px] inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium bg-slate-900 text-slate-200 border border-slate-800 hover:border-amber-500/50 cursor-pointer whitespace-nowrap"
            >
              <FolderKanban className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Projetos</span>
            </button>

            {/* Firebase Auth / Cloud Account Button */}
            {!authReady ? (
              <button
                type="button"
                disabled
                data-testid="header-auth-loading"
                title="Restaurando sessão..."
                className="min-h-[38px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium bg-slate-900 text-slate-400 border border-slate-800 opacity-75 whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5 text-slate-500 animate-pulse shrink-0" />
                <span className="hidden md:inline">Sessão...</span>
              </button>
            ) : cloudUser ? (
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(true)}
                data-testid="header-cloud-account"
                title={`Conta conectada: ${cloudUser.displayName || cloudUser.email || 'Conta Firebase'}`}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium bg-slate-900 text-emerald-300 border border-emerald-500/40 hover:bg-slate-800 cursor-pointer whitespace-nowrap max-w-[160px]"
              >
                <Cloud
                  className={`w-3.5 h-3.5 shrink-0 ${cloudSyncState === 'syncing' ? 'animate-pulse text-amber-300' : 'text-emerald-400'}`}
                />
                <span className="hidden md:inline truncate">
                  {cloudUser.displayName?.split(' ')[0] || 'Conta'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => setIsAccountModalOpen(true)}
                data-testid="header-google-signin"
                title="Entrar ou criar conta para sincronizar projetos na nuvem"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium bg-slate-900 text-slate-200 border border-slate-800 hover:border-amber-500/50 hover:text-amber-200 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="hidden md:inline">
                  {isSigningIn ? 'Entrando...' : 'Entrar / Conta'}
                </span>
              </button>
            )}

            {/* Voice Mentor Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsVoiceDrawerOpen(true)}
              data-testid="open-voice-mentor"
              title="Abrir Mentor IA por Voz e Texto"
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isSpeaking
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                  : 'bg-slate-900 text-amber-300 border-amber-500/40 hover:bg-slate-800 hover:border-amber-400'
              }`}
            >
              {isSpeaking ? (
                <Volume2 className="w-3.5 h-3.5 animate-pulse" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              <span className="sm:hidden">Mentor</span>
              <span className="hidden sm:inline">Mentor IA</span>
            </button>

            {/* Primary CTA: Generate Level-100 Carousel */}
            <button
              type="button"
              onClick={handleGenerateCarousel}
              disabled={isGeneratingCarousel}
              data-testid="btn-generate-carousel"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingCarousel ? 'animate-spin' : ''}`} />
              <span className="sm:hidden">{isGeneratingCarousel ? 'Gerando...' : 'Gerar'}</span>
              <span className="hidden sm:inline">
                {isGeneratingCarousel ? 'Gerando...' : 'Gerar Carrossel'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* 6-Step Editorial Pipeline Navigation (Desktop/TV Top Stepper + Mobile Fixed Bottom Tab Bar) */}
      <EditorialStepperBar
        activeStep={activeStep}
        progress={editorialProgress}
        onSelectStep={handleSelectEditorialStep}
      />

      {/* Focused Editorial Main Workspace */}
      <main
        id="top"
        className="flex-1 max-w-[1680px] w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8 space-y-5"
      >
        {/* Active Step Context Banner (Compact, Scannable) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
              Etapa {currentStepSpec.order} de 6 · Linha Editorial Completa
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-display tracking-tight">
              {currentStepSpec.title}
            </h1>
            <p className="text-xs text-slate-400">{currentStepSpec.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
            <span>{currentPlatformSpec.name.split('(')[0].trim()}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400">{currentFormatSpec.ratioLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{carouselResult.slides.length} slides</span>
          </div>
        </div>

        {/* Guided Pilot Bar: Essencial/Avançado + Stage AI Action + Quick Approve & Advance */}
        <GuidedPilotBar
          evaluation={evaluateStagePilotReadiness(
            activeStep,
            briefing,
            carouselResult.slides,
            isDesignPlanApplied,
            decisionReport?.overallScorePercent ?? null
          )}
          approvedSteps={approvedSteps}
          workspaceMode={workspaceMode}
          isAiActionBusy={
            isGeneratingCarousel ||
            isGeneratingCopy ||
            isGeneratingDesign ||
            isEvaluatingDecisions ||
            isExportingBatch ||
            Boolean(polishingStudioSlideId)
          }
          onChangeWorkspaceMode={handleChangeWorkspaceMode}
          onRunStageAiAction={() => {
            if (activeStep === 'briefing') {
              void handleGenerateCarousel();
            } else if (activeStep === 'copy') {
              void handleGenerateCopyCopilot();
            } else if (activeStep === 'design') {
              void handleGenerateDesignCopilot();
            } else if (activeStep === 'studio') {
              const targetId = activeSlideId || carouselResult.slides[0]?.id;
              if (targetId) {
                void handlePolishStudioSlideWithAI(targetId, 'impacto_gancho');
              }
            } else if (activeStep === 'audit') {
              void handleEvaluateCarouselDecisions();
            } else {
              void handleDownloadAllAsZip();
            }
          }}
          onApproveAndAdvance={() => {
            setApprovedSteps((prev) => ({ ...prev, [activeStep]: true }));
            const nextStep = getNextEditorialStepId(activeStep);
            if (nextStep) {
              handleSelectEditorialStep(nextStep);
              setStatusBanner(
                `Etapa ${currentStepSpec.order} aprovada! Avançando para a próxima etapa da linha editorial.`
              );
            } else {
              setStatusBanner('Produção aprovada nas 6 etapas! Pronto para exportar e publicar.');
            }
          }}
        />

        {/* Validation Alerts */}
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-xs text-rose-200 space-y-1"
          >
            {validationErrors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        )}

        {/* Cross-Copilot Editorial Hierarchy Handoff Banner (Audit → Briefing / Copy / Design / Studio) */}
        {activeAuditHandoff && activeStep === activeAuditHandoff.targetStep && (
          <section
            aria-label="Diretrizes recebidas da Auditoria"
            className="bg-slate-900 border border-amber-400/45 rounded-xl p-4 space-y-3"
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono">
                  <span className="text-amber-400 font-semibold uppercase tracking-wider">
                    Sincronização da Auditoria · {activeAuditHandoff.stageLabel}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-300">{activeAuditHandoff.copilotName}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span
                    className={`tabular-nums font-semibold ${
                      activeAuditHandoff.stageScore >= 85
                        ? 'text-emerald-400'
                        : activeAuditHandoff.stageScore >= 70
                        ? 'text-amber-300'
                        : 'text-rose-400'
                    }`}
                  >
                    Etapa {activeAuditHandoff.stageScore}% · Composto {activeAuditHandoff.compositeAuditScore.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Perfil ativo: <span className="text-slate-100 font-medium">{activeAuditHandoff.profileLabel}</span>.
                  {activeAuditHandoff.targetStep === 'copy' ||
                  activeAuditHandoff.targetStep === 'design'
                    ? ' As diretrizes já foram injetadas no campo de contexto deste copiloto.'
                    : ' Execute os ajustes abaixo e retorne à Auditoria para validar a evolução.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeAuditHandoff.targetStep === 'briefing' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleGenerateBriefingArchitect({
                        rawIdea: briefing.theme || briefing.objective || 'Carrossel estratégico',
                        referenceText: activeAuditHandoff.promptInjectionText,
                        funnelStage: 'meio_autoridade',
                      })
                    }
                    disabled={isArchitectingBriefing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isArchitectingBriefing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Recalibrar Briefing com IA</span>
                  </button>
                )}

                {activeAuditHandoff.targetStep === 'copy' && (
                  <>
                    <button
                      type="button"
                      onClick={handleProofreadCopyCopilot}
                      disabled={isProofreadingCopy || isGeneratingCopy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {isProofreadingCopy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Revisar Copy com IA</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateCopyCopilot}
                      disabled={isGeneratingCopy || isProofreadingCopy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {isGeneratingCopy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>Gerar Copy com Diretrizes</span>
                    </button>
                  </>
                )}

                {activeAuditHandoff.targetStep === 'design' && (
                  <>
                    <button
                      type="button"
                      onClick={handleAutoFixDesignHeuristics}
                      disabled={isGeneratingDesign}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>Corrigir Heurísticas Visuais</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateDesignCopilot}
                      disabled={isGeneratingDesign}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {isGeneratingDesign ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>Regerar Arte com Diretrizes</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActiveStep('audit');
                    if (typeof window !== 'undefined') {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-slate-200 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Voltar à Auditoria</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAuditHandoff(null)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Concluir
                </button>
              </div>
            </div>

            {activeAuditHandoff.directives.length > 0 && (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {activeAuditHandoff.directives.slice(0, 4).map((dir, idx) => (
                  <li
                    key={`${activeAuditHandoff.targetStep}-dir-${idx}`}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-[11px] text-slate-300 leading-relaxed"
                  >
                    <span className="font-mono text-amber-400 mr-1.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {dir}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* ============================================================
            ETAPA 1: BRIEFING ESTRATÉGICO
           ============================================================ */}
        {activeStep === 'briefing' && (
          <div className="space-y-5">
            <NicheTemplatesGallery
              activeTemplateId={activeTemplateId}
              defaultExpanded={workspaceMode === 'essential'}
              compactHeader
              onApplyTemplate={(template: EditorialNicheTemplate, mode) => {
                recordUndoSnapshot();
                const applied = applyNicheTemplateToWorkspace(
                  template,
                  briefing,
                  typography,
                  carouselResult,
                  mode
                );
                setBriefing(applied.briefing);
                setTypography(applied.typography);
                setCarouselResult(applied.carouselResult);
                if (applied.carouselResult.slides[0]) {
                  setActiveSlideId(applied.carouselResult.slides[0].id);
                }
                setActiveTemplateId(template.id);
                setStatusBanner(
                  mode === 'full_template'
                    ? `Template "${template.name}" aplicado com estrutura completa (${applied.carouselResult.slides.length} slides)!`
                    : `Identidade visual de "${template.name}" aplicada mantendo seus textos intactos!`
                );
              }}
            />

            {workspaceMode === 'essential' && !showBriefingAdvanced ? (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-2.5">
                <span className="text-xs text-slate-300">
                  Modo Essencial ativo: painéis profundos (Arquiteto IA, Matriz Cognitiva 7×3 e Tour Guiado) recolhidos para manter a tela limpa.
                </span>
                <button
                  type="button"
                  data-testid="expand-briefing-advanced"
                  onClick={() => setShowBriefingAdvanced(true)}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-950 text-amber-300 border border-amber-500/40 hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Abrir Painel Avançado do Briefing</span>
                </button>
              </div>
            ) : (
              <>
                {workspaceMode === 'essential' && showBriefingAdvanced && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowBriefingAdvanced(false)}
                      className="text-xs font-medium text-slate-400 hover:text-amber-300 underline cursor-pointer"
                    >
                      Recolher Painel Avançado do Briefing
                    </button>
                  </div>
                )}

                <BriefingGuidedTour
                  briefing={briefing}
                  hasExampleRollback={Boolean(tourExampleRollbackBriefing)}
                  onApplyGuidedExample={handleApplyGuidedTourExample}
                  onRollbackGuidedExample={handleRollbackGuidedTourExample}
                  onStartVoiceTour={handleStartGuidedTour}
                  onGenerateCarousel={handleGenerateCarousel}
                  onNotify={setStatusBanner}
                />

                <BriefingIntelligenceStudio
                  briefing={briefing}
                  architectResult={briefingArchitectResult}
                  isArchitecting={isArchitectingBriefing}
                  architectError={briefingArchitectError}
                  hasRollback={Boolean(briefingRollbackSnapshot)}
                  onGenerateArchitect={handleGenerateBriefingArchitect}
                  onApplyBriefingPatch={handleApplyBriefingIntelligencePatch}
                  onRollbackBriefing={handleRollbackBriefingIntelligence}
                  onNotify={setStatusBanner}
                />

                <AdaptiveEditorialSystemPanel
                  briefing={briefing}
                  slides={carouselResult.slides}
                  caption={carouselResult.caption}
                  hashtags={carouselResult.hashtags}
                  typography={typography}
                  planningOverrides={planningOverrides}
                  onChangePlanningOverrides={handleChangePlanningOverrides}
                  onUpdateBriefing={(patch) => setBriefing((prev) => ({ ...prev, ...patch }))}
                  onNotify={setStatusBanner}
                />
              </>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section
              id="briefing"
              className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-amber-400 shrink-0" />
                    <h2 className="text-base sm:text-lg font-semibold text-slate-100">
                      Mesa de Definição Estratégica do Briefing
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    Organizada em 3 capítulos editoriais — clique em &ldquo;IA Sugerir&rdquo; em qualquer campo para acionar o Mentor IA com voz.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {liveBriefingAudit.autoFixableCount > 0 && (
                    <button
                      type="button"
                      onClick={handleAutoFixLiveBriefing}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-400/15 text-amber-200 border border-amber-400/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Calibrar ({liveBriefingAudit.autoFixableCount})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyBriefingMarkdown}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-950 text-slate-200 border border-slate-800 hover:border-slate-600 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copiar .MD</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBriefingMarkdown}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-950 text-slate-200 border border-slate-800 hover:border-slate-600 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Baixar .MD</span>
                  </button>
                </div>
              </div>

              {/* CAPÍTULO 01: TESE, CANAL & FORMATO */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    01 · Tese Central, Canal &amp; Formato
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {briefing.theme.trim().length} caracteres
                  </span>
                </div>

              {/* Tema */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="field-theme" className="text-xs font-medium text-slate-200">
                    Tema / assunto do carrossel
                  </label>
                  <FieldCopilotTrigger
                    fieldId="theme"
                    fieldLabel="Tema / assunto do carrossel"
                    activeFieldId={activeFieldId}
                    isLoadingField={isLoadingCopilotField}
                    onTriggerCopilot={handleTriggerCopilotForField}
                  />
                </div>
                <textarea
                  id="field-theme"
                  rows={2}
                  value={briefing.theme}
                  onChange={(e) => setBriefing({ ...briefing, theme: e.target.value })}
                  placeholder="Ex: 5 Estratégias com IA para Dobrar suas Vendas no WhatsApp e Instagram"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                {liveBriefingAudit.extractedPromiseNumber !== null &&
                  briefing.slideCount < Math.min(12, liveBriefingAudit.extractedPromiseNumber + 2) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500/10 border border-amber-500/35 rounded-lg px-3 py-2 text-[11px] text-amber-200">
                      <span>
                        Promessa de <strong>{liveBriefingAudit.extractedPromiseNumber} itens</strong> detectada — recomendamos{' '}
                        <strong>{Math.min(12, liveBriefingAudit.extractedPromiseNumber + 2)} slides</strong> (1 ideia por slide + capa + fechamento).
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBriefing((prev) => ({
                            ...prev,
                            slideCount: Math.min(12, (liveBriefingAudit.extractedPromiseNumber || 4) + 2),
                          }))
                        }
                        className="px-2.5 py-1 rounded-md bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300 transition-colors cursor-pointer shrink-0"
                      >
                        Ajustar para {Math.min(12, liveBriefingAudit.extractedPromiseNumber + 2)} slides
                      </button>
                    </div>
                  )}
              </div>

              {/* Plataforma */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="field-platform" className="text-xs font-medium text-slate-200">
                    Plataforma ({PLATFORMS.length} redes e canais disponíveis)
                  </label>
                  <FieldCopilotTrigger
                    fieldId="platform"
                    fieldLabel="Plataforma"
                    activeFieldId={activeFieldId}
                    isLoadingField={isLoadingCopilotField}
                    onTriggerCopilot={handleTriggerCopilotForField}
                  />
                </div>
                <select
                  id="field-platform"
                  value={briefing.platform}
                  onChange={(e) => {
                    const newPlatform = e.target.value as PlatformId;
                    const spec = getPlatformSpec(newPlatform);
                    setBriefing((prev) => ({
                      ...prev,
                      platform: newPlatform,
                      imageFormat: spec.recommendedFormat,
                      slideCount: spec.recommendedSlides,
                    }));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — [{p.category}]
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 pt-1">
                  {PLATFORMS.map((plat) => {
                    const selected = briefing.platform === plat.id;
                    const shortLabel = plat.name.split('(')[0].trim();
                    return (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() =>
                          setBriefing((prev) => ({
                            ...prev,
                            platform: plat.id,
                            imageFormat: plat.recommendedFormat,
                            slideCount: plat.recommendedSlides,
                          }))
                        }
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer truncate border ${
                          selected
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                            : 'bg-slate-950 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400">{currentPlatformSpec.description}</p>
              </div>

              {/* Formato da imagem */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span id="field-format-label" className="text-xs font-medium text-slate-200">
                    Formato da imagem
                  </span>
                  <FieldCopilotTrigger
                    fieldId="imageFormat"
                    fieldLabel="Formato da imagem"
                    activeFieldId={activeFieldId}
                    isLoadingField={isLoadingCopilotField}
                    onTriggerCopilot={handleTriggerCopilotForField}
                  />
                </div>
                <div
                  role="group"
                  aria-labelledby="field-format-label"
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                >
                  {IMAGE_FORMATS.map((fmt) => {
                    const active = briefing.imageFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setBriefing({ ...briefing, imageFormat: fmt.id as ImageFormatId })}
                        className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                          active
                            ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-tight">{fmt.name}</div>
                        <div className="text-[11px] font-mono text-amber-400/90 tabular-nums">
                          {fmt.ratioLabel}
                        </div>
                        <div className="text-[10px] text-slate-400 line-clamp-1">{fmt.bestFor}</div>
                      </button>
                    );
                  })}
                </div>
                {!isFormatCompatibleWithPlatform(briefing.platform, briefing.imageFormat) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500/10 border border-amber-500/35 rounded-lg px-3 py-2 text-[11px] text-amber-200">
                    <span>
                      O formato atual não é o padrão nativo de <strong>{currentPlatformSpec.name.split('(')[0].trim()}</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setBriefing((prev) => ({
                          ...prev,
                          imageFormat: currentPlatformSpec.recommendedFormat,
                        }))
                      }
                      className="px-2.5 py-1 rounded-md bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300 transition-colors cursor-pointer shrink-0"
                    >
                      Usar formato recomendado
                    </button>
                  </div>
                )}
              </div>
              </div>

              {/* CAPÍTULO 02: DIREÇÃO ESTRATÉGICA, VOZ & AUDIÊNCIA */}
              <div className="space-y-4 border-t border-slate-800/80 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    02 · Direção Estratégica, Voz &amp; Audiência
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {activeStrategyPack.domainLabel}
                  </span>
                </div>

              {/* Barra de Inteligência Estratégica Coerente ao Tema (Objetivo, Tom, Público & CTA) */}
              <div
                data-testid="strategy-presets-toolbar"
                className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-3 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-100">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Sugestões Estratégicas Coerentes ao Tema</span>
                      <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded">
                        {activeStrategyPack.domainLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      7 opções prontas por campo adaptadas ao seu tema — selecione, some públicos com &quot;+ Somar&quot;, aplique combos ou digite manualmente.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isLoadingStrategyPresets}
                      onClick={handleGenerateAiStrategyPresets}
                      data-testid="btn-generate-ai-strategy-presets"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/40 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {isLoadingStrategyPresets ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isLoadingStrategyPresets ? 'Gerando com IA...' : 'IA: Sugerir p/ Tema'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleApplyRecommendedStrategyCombo}
                      data-testid="btn-apply-recommended-combo"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-400 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Aplicar Combo Ideal</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/70">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                    Combos Rápidos:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleApplyStrategyCombo('autoridade')}
                    data-testid="btn-combo-autoridade"
                    className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700/80 hover:border-amber-400/60 hover:text-amber-200 transition-colors cursor-pointer"
                  >
                    Autoridade &amp; Salvamentos
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyStrategyCombo('conversao')}
                    data-testid="btn-combo-conversao"
                    className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700/80 hover:border-amber-400/60 hover:text-amber-200 transition-colors cursor-pointer"
                  >
                    Conversão Direta
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyStrategyCombo('multi_publico')}
                    data-testid="btn-combo-multi-publico"
                    className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                  >
                    + Combo Multi-Público (Somar 2 Personas)
                  </button>
                </div>
              </div>

              {/* Objetivo + Nº de Slides */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                <div className="sm:col-span-8 min-w-0">
                  <StrategicPresetField
                    id="field-objective"
                    fieldKey="objective"
                    label="Objetivo"
                    placeholder="Ex: Gerar salvamentos, autoridade imediata e cliques no link da bio"
                    value={briefing.objective}
                    onChange={(next) => setBriefing({ ...briefing, objective: next })}
                    options={activeStrategyPack.objectives}
                    allowCombine
                    isAiPack={activeStrategyPack.source === 'gemini'}
                    isLoadingAi={isLoadingStrategyPresets}
                    onRequestAiPresets={handleGenerateAiStrategyPresets}
                    headerRightSlot={
                      <FieldCopilotTrigger
                        fieldId="objective"
                        fieldLabel="Objetivo"
                        activeFieldId={activeFieldId}
                        isLoadingField={isLoadingCopilotField}
                        onTriggerCopilot={handleTriggerCopilotForField}
                      />
                    }
                  />
                </div>

                <div className="sm:col-span-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <label htmlFor="field-slides" className="text-xs font-medium text-slate-200">
                      Nº de slides
                    </label>
                    <FieldCopilotTrigger
                      fieldId="slideCount"
                      fieldLabel="Número de slides"
                      activeFieldId={activeFieldId}
                      isLoadingField={isLoadingCopilotField}
                      onTriggerCopilot={handleTriggerCopilotForField}
                    />
                  </div>
                  <input
                    id="field-slides"
                    type="number"
                    min={2}
                    max={12}
                    value={briefing.slideCount}
                    onChange={(e) =>
                      setBriefing({
                        ...briefing,
                        slideCount: Math.max(2, Math.min(12, Number(e.target.value) || 6)),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono tabular-nums focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Tom de Voz + Público-alvo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <StrategicPresetField
                  id="field-tone"
                  fieldKey="tone"
                  label="Tom de voz"
                  placeholder="Ex: Didático, confiante e altamente prático"
                  value={briefing.tone}
                  onChange={(next) => setBriefing({ ...briefing, tone: next })}
                  options={activeStrategyPack.tones}
                  allowCombine
                  isAiPack={activeStrategyPack.source === 'gemini'}
                  isLoadingAi={isLoadingStrategyPresets}
                  onRequestAiPresets={handleGenerateAiStrategyPresets}
                  headerRightSlot={
                    <FieldCopilotTrigger
                      fieldId="tone"
                      fieldLabel="Tom de voz"
                      activeFieldId={activeFieldId}
                      isLoadingField={isLoadingCopilotField}
                      onTriggerCopilot={handleTriggerCopilotForField}
                    />
                  }
                />

                <StrategicPresetField
                  id="field-audience"
                  fieldKey="targetAudience"
                  label="Público-alvo"
                  placeholder="Selecione uma persona pronta ou digite manualmente"
                  value={briefing.targetAudience}
                  onChange={(next) => setBriefing({ ...briefing, targetAudience: next })}
                  options={activeStrategyPack.audiences}
                  allowCombine
                  isAiPack={activeStrategyPack.source === 'gemini'}
                  isLoadingAi={isLoadingStrategyPresets}
                  onRequestAiPresets={handleGenerateAiStrategyPresets}
                  headerRightSlot={
                    <FieldCopilotTrigger
                      fieldId="targetAudience"
                      fieldLabel="Público-alvo"
                      activeFieldId={activeFieldId}
                      isLoadingField={isLoadingCopilotField}
                      onTriggerCopilot={handleTriggerCopilotForField}
                    />
                  }
                />
              </div>
              </div>

              {/* CAPÍTULO 03: ARQUITETURA NARRATIVA, CONVERSÃO & ASSINATURA */}
              <div className="space-y-4 border-t border-slate-800/80 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    03 · Arquitetura Narrativa, Conversão &amp; Assinatura
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {briefing.slideCount} slides
                  </span>
                </div>

              {/* CTA + @ Perfil + Modelo de Roteiro */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <StrategicPresetField
                  id="field-cta"
                  fieldKey="cta"
                  label="Chamada para ação (CTA)"
                  placeholder="Selecione uma chamada pronta ou escreva sua CTA"
                  value={briefing.cta}
                  onChange={(next) => setBriefing({ ...briefing, cta: next })}
                  options={activeStrategyPack.ctas}
                  allowCombine={false}
                  isAiPack={activeStrategyPack.source === 'gemini'}
                  isLoadingAi={isLoadingStrategyPresets}
                  onRequestAiPresets={handleGenerateAiStrategyPresets}
                  headerRightSlot={
                    <FieldCopilotTrigger
                      fieldId="cta"
                      fieldLabel="Chamada para ação (CTA)"
                      activeFieldId={activeFieldId}
                      isLoadingField={isLoadingCopilotField}
                      onTriggerCopilot={handleTriggerCopilotForField}
                    />
                  }
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="field-handle" className="text-xs font-medium text-slate-200">
                      @ do perfil ou site
                    </label>
                    <FieldCopilotTrigger
                      fieldId="profileHandle"
                      fieldLabel="@ do perfil"
                      activeFieldId={activeFieldId}
                      isLoadingField={isLoadingCopilotField}
                      onTriggerCopilot={handleTriggerCopilotForField}
                    />
                  </div>
                  <input
                    id="field-handle"
                    type="text"
                    value={briefing.profileHandle}
                    onChange={(e) => setBriefing({ ...briefing, profileHandle: e.target.value })}
                    placeholder="@maestrosdaia"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="field-script-model" className="text-xs font-medium text-slate-200">
                    Modelo de roteiro narrativo
                  </label>
                  <FieldCopilotTrigger
                    fieldId="scriptModel"
                    fieldLabel="Modelo de texto (roteiro)"
                    activeFieldId={activeFieldId}
                    isLoadingField={isLoadingCopilotField}
                    onTriggerCopilot={handleTriggerCopilotForField}
                  />
                </div>
                <select
                  id="field-script-model"
                  value={briefing.scriptModel}
                  onChange={(e) =>
                    setBriefing({ ...briefing, scriptModel: e.target.value as ScriptModelId })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  {SCRIPT_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              </div>
            </section>

            {/* Right Sticky Live Cover Preview, Executive Readiness & Launch Card */}
            <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-300">Prévia da Capa (Slide 01)</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {currentFormatSpec.ratioLabel}
                  </span>
                </div>

                {coverSlide && (
                  <div className="max-w-[320px] mx-auto">
                    <CanvasSlideRenderer
                      slide={coverSlide}
                      totalSlides={carouselResult.slides.length}
                      briefing={briefing}
                      typography={typography}
                      designPlan={isDesignPlanApplied ? designPlan : null}
                      previewScale={0.75}
                      debounceMs={90}
                      onChangeTypography={setTypography}
                    />
                  </div>
                )}

                <button
                  type="button"
                  data-testid="briefing-generate-cta"
                  onClick={handleGenerateCarousel}
                  disabled={isGeneratingCarousel}
                  className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <Sparkles className={`w-4 h-4 ${isGeneratingCarousel ? 'animate-spin' : ''}`} />
                  <span>
                    {isGeneratingCarousel
                      ? 'Orquestrando Carrossel Nível 100...'
                      : 'Gerar Carrossel Completo com IA'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectEditorialStep('copy')}
                  className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Ou avançar para Etapa 2: Roteiro &amp; Copy →
                </button>
              </div>

              {/* Executive Briefing Readiness & Live 6-Layer Cognitive X-Ray */}
              <div
                aria-label="Raio-X Executivo do Briefing"
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-100">
                      Raio-X Executivo do Briefing
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {liveBriefingAudit.readinessLabel}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <span
                      className={`text-lg font-bold ${
                        liveBriefingAudit.score >= 85
                          ? 'text-emerald-400'
                          : liveBriefingAudit.score >= 65
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {liveBriefingAudit.score}
                    </span>
                    <span className="text-[11px] text-slate-500">/100</span>
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      liveBriefingAudit.score >= 85
                        ? 'bg-emerald-400'
                        : liveBriefingAudit.score >= 65
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    }`}
                    style={{ width: `${Math.max(8, Math.min(100, liveBriefingAudit.score))}%` }}
                  />
                </div>

                {/* Live Cognitive Calibration Sync Summary */}
                <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-amber-300">
                      {planningOverrides.autoSyncMode
                        ? 'Calibragem Automática Ativa'
                        : 'Calibragem Manual Ativa'}
                    </span>
                    {!planningOverrides.autoSyncMode && (
                      <button
                        type="button"
                        onClick={() =>
                          handleChangePlanningOverrides({
                            autoSyncMode: true,
                            familiarityOverride: 'auto',
                            sensitivityOverride: 'auto',
                            timelinessOverride: 'auto',
                            cognitiveFocus: 'auto',
                          })
                        }
                        className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                      >
                        Reativar Auto
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-300 leading-snug">
                    {getFamiliarityOption(activeEditorialContextProfile.familiarity).shortLabel} ·{' '}
                    {getSensitivityOption(activeEditorialContextProfile.sensitivity).shortLabel} ·{' '}
                    {getTimelinessOption(activeEditorialContextProfile.timeliness).shortLabel}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    6 camadas cognitivas sincronizadas ({activeCognitiveMatrix.focusLabel})
                  </div>
                </div>

                {/* 7-Point Completeness Checklist */}
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  {[
                    { label: 'Tema / Tese', ok: briefing.theme.trim().length >= 8 },
                    {
                      label: 'Canal & Formato',
                      ok: isFormatCompatibleWithPlatform(briefing.platform, briefing.imageFormat),
                    },
                    { label: 'Objetivo', ok: briefing.objective.trim().length >= 6 },
                    { label: 'Tom de Voz', ok: briefing.tone.trim().length >= 4 },
                    { label: 'Público-alvo', ok: briefing.targetAudience.trim().length >= 6 },
                    { label: 'Chamada (CTA)', ok: briefing.cta.trim().length >= 6 },
                    { label: 'Modelo Narrativo', ok: Boolean(briefing.scriptModel) },
                    { label: 'Assinatura', ok: briefing.profileHandle.trim().length >= 2 },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${
                        item.ok
                          ? 'bg-slate-950/70 border-slate-800 text-slate-200'
                          : 'bg-amber-500/5 border-amber-500/30 text-amber-200'
                      }`}
                    >
                      <Check
                        className={`w-3 h-3 shrink-0 ${
                          item.ok ? 'text-emerald-400' : 'text-amber-400 opacity-50'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                  ))}
                </div>

                {liveBriefingAudit.autoFixableCount > 0 && (
                  <button
                    type="button"
                    onClick={handleAutoFixLiveBriefing}
                    className="w-full py-2 px-3 rounded-lg bg-amber-400/15 hover:bg-amber-400 text-amber-200 hover:text-slate-950 border border-amber-400/40 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Auto-Corrigir {liveBriefingAudit.autoFixableCount} Pendência(s) do Briefing
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={handleCopyBriefingMarkdown}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copiar .MD</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBriefingMarkdown}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span>Baixar .MD</span>
                  </button>
                </div>
              </div>
            </aside>
            </div>
          </div>
        )}

        {/* ============================================================
            ETAPA 2: ROTEIRO & COPY
           ============================================================ */}
        {activeStep === 'copy' && (
          <div className="space-y-5">
            <CopyCopilotPanel
              briefing={briefing}
              summary={copySummary}
              directorConfig={copyDirectorConfig}
              copyResult={copyResult}
              isGenerating={isGeneratingCopy}
              isProofreading={isProofreadingCopy}
              rewritingSlideNumber={rewritingCopySlideNumber}
              error={copyError}
              onChangeSummary={setCopySummary}
              onChangeDirectorConfig={handleChangeCopyDirectorConfig}
              onGenerateCopy={handleGenerateCopyCopilot}
              onProofreadCopy={handleProofreadCopyCopilot}
              onApplyProofreadCorrections={handleApplyProofreadCorrections}
              onApplySafeTypographyFixes={handleApplySafeCopyTypographyFixes}
              onRewriteSingleSlide={handleRewriteSingleCopySlide}
              onApplyHookVariant={handleApplyCopyHookVariant}
              onUpdateEditorialCaption={handleUpdateCopyEditorialCaption}
              onUpdateCopySlide={handleUpdateCopySlide}
              onApplyCopyToCarousel={handleApplyCopyToCarousel}
              onSpeakText={speakText}
              onNotify={setStatusBanner}
            />
          </div>
        )}

        {/* ============================================================
            ETAPA 3: DIREÇÃO DE ARTE, IMAGENS & TIPOGRAFIA
           ============================================================ */}
        {activeStep === 'design' && (
          <div className="space-y-6">
            {/* Unified Visual Identity, Global Photo & Brand Palette Card */}
            <section
              id="imagens"
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-100">
                    Estilo Visual, Foto Local &amp; Paleta da Marca
                  </h2>
                  <p className="text-xs text-slate-400">
                    Configure a estética base, envie fotos próprias opcionais e defina cores de alto contraste.
                  </p>
                </div>
                <Palette className="w-4 h-4 text-amber-400 shrink-0" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Style + Local Photo */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="field-style" className="text-xs font-medium text-slate-200">
                        Estilo visual base
                      </label>
                      <FieldCopilotTrigger
                        fieldId="visualStyle"
                        fieldLabel="Estilo visual"
                        activeFieldId={activeFieldId}
                        isLoadingField={isLoadingCopilotField}
                        onTriggerCopilot={handleTriggerCopilotForField}
                      />
                    </div>
                    <select
                      id="field-style"
                      value={briefing.visualStyle}
                      onChange={(e) =>
                        setBriefing({ ...briefing, visualStyle: e.target.value as VisualStyleId })
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                    >
                      {VISUAL_STYLES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Global Local Photo Upload */}
                  <div className="space-y-3 bg-slate-950/90 border border-slate-800 rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                        <span>Minha imagem de fundo (Upload Local opcional)</span>
                      </span>
                      <FieldCopilotTrigger
                        fieldId="backgroundImage"
                        fieldLabel="Minha imagem de fundo"
                        activeFieldId={activeFieldId}
                        isLoadingField={isLoadingCopilotField}
                        onTriggerCopilot={handleTriggerCopilotForField}
                      />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={briefing.overlayTextOnImage}
                        onChange={(e) =>
                          setBriefing({ ...briefing, overlayTextOnImage: e.target.checked })
                        }
                        className="w-4 h-4 rounded accent-amber-500"
                      />
                      <span>Sobrepor o texto do slide sobre a imagem</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={applyGlobalPhotoToAllSlides}
                        onChange={(e) => setApplyGlobalPhotoToAllSlides(e.target.checked)}
                        className="w-4 h-4 rounded accent-emerald-400"
                      />
                      <span>Aplicar imagem local enviada a todos os slides (opcional)</span>
                    </label>

                    <input
                      ref={globalFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleGlobalImageUpload}
                      aria-label="Fazer upload de imagem de fundo local"
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => globalFileInputRef.current?.click()}
                        className="min-h-[38px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {briefing.globalBackgroundImageName
                            ? 'Trocar Imagem Local'
                            : 'Fazer Upload de Imagem Local'}
                        </span>
                      </button>

                      {briefing.globalBackgroundImageDataUrl &&
                        briefing.globalBackgroundImageName && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleApplyLocalImageToAllSlides(
                                  briefing.globalBackgroundImageDataUrl!,
                                  briefing.globalBackgroundImageName!
                                )
                              }
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-400 hover:text-slate-950 cursor-pointer"
                            >
                              <CopyCheck className="w-3.5 h-3.5" />
                              <span>Aplicar a todos ({carouselResult.slides.length})</span>
                            </button>

                            <button
                              type="button"
                              onClick={handleClearLocalImageFromAllSlides}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remover Foto</span>
                            </button>
                          </>
                        )}
                    </div>

                    {briefing.globalBackgroundImageName && (
                      <div className="text-[11px] text-emerald-300">
                        Foto local: {briefing.globalBackgroundImageName} ·{' '}
                        <span className="font-mono tabular-nums">
                          {countSlidesWithLocalImage(
                            carouselResult.slides,
                            briefing.globalBackgroundImageDataUrl
                          )}
                          /{carouselResult.slides.length} slides
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Color Palette & Custom Brand Pickers */}
                <div className="lg:col-span-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200">Cores do Carrossel</span>
                    <FieldCopilotTrigger
                      fieldId="colorPalette"
                      fieldLabel="Paleta de Cores"
                      activeFieldId={activeFieldId}
                      isLoadingField={isLoadingCopilotField}
                      onTriggerCopilot={handleTriggerCopilotForField}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {COLOR_PALETTES.map((pal) => {
                      const selected = briefing.paletteId === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => {
                            setIsDesignPlanApplied(false);
                            setTypography((prev) =>
                              prev.useCustomTextColors ? { ...prev, useCustomTextColors: false } : prev
                            );
                            setBriefing((prev) => ({ ...prev, paletteId: pal.id }));
                          }}
                          className={`min-h-[42px] p-2 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                            selected
                              ? 'bg-slate-800 border-amber-500/60 text-slate-100'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <span className="flex items-center shrink-0">
                            <span
                              className="w-4 h-4 rounded-l-sm border border-white/10"
                              style={{ backgroundColor: pal.bg }}
                            />
                            <span
                              className="w-4 h-4 rounded-r-sm border border-white/10"
                              style={{ backgroundColor: pal.accent }}
                            />
                          </span>
                          <span className="text-xs font-medium truncate">{pal.name}</span>
                        </button>
                      );
                    })}
                    {brandDnaPalettes.map((pal) => {
                      const selected = briefing.paletteId === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          data-testid={`brand-dna-palette-btn-${pal.id}`}
                          onClick={() => {
                            setIsDesignPlanApplied(false);
                            setTypography((prev) =>
                              prev.useCustomTextColors ? { ...prev, useCustomTextColors: false } : prev
                            );
                            setBriefing((prev) => ({
                              ...prev,
                              paletteId: pal.id,
                              customColors: {
                                bg: pal.bg,
                                text: pal.text,
                                accent: pal.accent,
                              },
                            }));
                          }}
                          className={`min-h-[42px] p-2 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                            selected
                              ? 'bg-slate-800 border-emerald-400/70 text-slate-100'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="flex items-center shrink-0">
                            <span
                              className="w-4 h-4 rounded-l-sm border border-white/10"
                              style={{ backgroundColor: pal.bg }}
                            />
                            <span
                              className="w-4 h-4 rounded-r-sm border border-white/10"
                              style={{ backgroundColor: pal.accent }}
                            />
                          </span>
                          <span className="text-xs font-medium truncate" title={pal.name}>
                            {pal.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">Personalizar cores da marca:</span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="color"
                          value={briefing.customColors.bg}
                          onChange={(e) => {
                            setIsDesignPlanApplied(false);
                            setBriefing((prev) => ({
                              ...prev,
                              paletteId: 'custom',
                              customColors: { ...prev.customColors, bg: e.target.value },
                            }));
                          }}
                          className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                        />
                        <span>Fundo</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="color"
                          value={briefing.customColors.text}
                          onChange={(e) => {
                            setIsDesignPlanApplied(false);
                            setBriefing((prev) => ({
                              ...prev,
                              paletteId: 'custom',
                              customColors: { ...prev.customColors, text: e.target.value },
                            }));
                          }}
                          className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                        />
                        <span>Texto</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="color"
                          value={briefing.customColors.accent}
                          onChange={(e) => {
                            setIsDesignPlanApplied(false);
                            setBriefing((prev) => ({
                              ...prev,
                              paletteId: 'custom',
                              customColors: { ...prev.customColors, accent: e.target.value },
                            }));
                          }}
                          className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                        />
                        <span>Destaque</span>
                      </label>
                    </div>
                  </div>

                  {/* DNA da Marca (Etapas 1-5: captura, edição, aplicação, WCAG, rollback e gestão local de marcas) */}
                  <BrandDnaPanel
                    activePaletteId={briefing.paletteId}
                    appliedPaletteName={appliedBrandPaletteName}
                    appliedContrastRatio={appliedBrandContrastRatio}
                    hasRollbackSnapshot={Boolean(brandDnaRollback)}
                    wcagAlert={brandDnaWcagAlert}
                    savedBrands={savedBrandDnas}
                    onApplyToArt={handleApplyBrandDnaToArt}
                    onRollbackColors={handleRollbackBrandDnaColors}
                    onAutoFixContrast={handleAutoFixBrandDnaContrast}
                    onSaveBrand={handleSaveBrandDna}
                    onDeleteBrand={handleDeleteBrandDna}
                    onImportBrands={handleImportBrandDnas}
                  />
                </div>
              </div>
            </section>

            {/* AI Art Direction Copilot & Full Typography Studio (Collapsible in Essential Mode) */}
            {workspaceMode === 'essential' && !showDesignAdvanced ? (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3">
                <span className="text-xs text-slate-300">
                  Modo Essencial ativo: Copiloto de Direção de Arte IA e Estúdio Tipográfico detalhado estão recolhidos.
                </span>
                <button
                  type="button"
                  data-testid="expand-design-advanced"
                  onClick={() => setShowDesignAdvanced(true)}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-950 text-amber-300 border border-amber-500/40 hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Abrir Copiloto de Arte &amp; Tipografia Avançada</span>
                </button>
              </div>
            ) : (
              <>
                {workspaceMode === 'essential' && showDesignAdvanced && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowDesignAdvanced(false)}
                      className="text-xs font-medium text-slate-400 hover:text-amber-300 underline cursor-pointer"
                    >
                      Recolher Painel Avançado de Design
                    </button>
                  </div>
                )}

                {/* AI Art Direction Copilot */}
                <DesignCopilotPanel
                  briefing={briefing}
                  slides={carouselResult.slides}
                  creativeDirection={designBrief}
                  specialtyFocus={designSpecialty}
                  directorConfig={designDirectorConfig}
                  designPlan={designPlan}
                  isApplied={isDesignPlanApplied}
                  isGenerating={isGeneratingDesign}
                  redesigningSlideNumber={redesigningDesignSlideNumber}
                  error={designError}
                  onChangeCreativeDirection={setDesignBrief}
                  onChangeSpecialtyFocus={setDesignSpecialty}
                  onChangeDirectorConfig={handleChangeDesignDirectorConfig}
                  onGenerateDesign={handleGenerateDesignCopilot}
                  onUpdateDesignPlan={handleUpdateDesignPlan}
                  onUpdateSlideDesign={handleUpdateSlideDesign}
                  onApplyDesignPlan={(plan, goStudio) => handleApplyDesignPlan(plan, goStudio)}
                  onApplyConceptVariant={handleApplyDesignConceptVariant}
                  onAutoFixHeuristics={handleAutoFixDesignHeuristics}
                  onRedesignSlide={handleRedesignSingleDesignSlide}
                  onResetDesignPlan={handleResetDesignPlan}
                  onSpeakText={speakText}
                />

                {/* Full Typography & Tonality Studio */}
                <TypographyStudioPanel
                  briefing={briefing}
                  slides={carouselResult.slides}
                  typography={typography}
                  designPlan={isDesignPlanApplied ? designPlan : null}
                  aiPairings={aiPairings}
                  aiAnalysisSummary={aiAnalysisSummary}
                  aiVoiceScript={aiTypographyVoiceScript}
                  isAnalyzingTypography={isAnalyzingTypography}
                  bodyAiSuggestions={bodyAiSuggestions}
                  isAnalyzingBodyTypography={isAnalyzingBodyTypography}
                  onChangeTypography={setTypography}
                  onUpdateSlideText={handleUpdateSlideText}
                  onAnalyzeWithAI={handleAnalyzeTypographyWithAI}
                  onApplyPairing={handleApplyFontPairing}
                  onAnalyzeBodyWithAI={handleAnalyzeBodyTypographyWithAI}
                  onApplyBodySuggestion={handleApplyBodySuggestion}
                  onSpeakText={speakText}
                  onDownloadSlide={handleDownloadSingleSlide}
                />
              </>
            )}
          </div>
        )}

        {/* ============================================================
            ETAPA 4: ESTÚDIO DE SLIDES (PALCO + FILMSTRIP + GRADE + SIMULADOR FEED)
           ============================================================ */}
        {activeStep === 'studio' && (
          <SlideStudioWorkspace
            briefing={briefing}
            carouselResult={carouselResult}
            typography={typography}
            designPlan={isDesignPlanApplied ? designPlan : null}
            activeSlideId={activeSlideId}
            onSelectSlideId={setActiveSlideId}
            viewMode={studioViewMode}
            onChangeViewMode={setStudioViewMode}
            showSafeZones={showSafeZones}
            onToggleSafeZones={() => setShowSafeZones((v) => !v)}
            isExportingBatch={isExportingBatch}
            copiedCaption={copiedCaption}
            syncPlacementToAllSlides={syncPlacementToAllSlides}
            onToggleSyncPlacementToAllSlides={setSyncPlacementToAllSlides}
            applySlidePhotoToAll={applySlidePhotoToAll}
            onToggleApplySlidePhotoToAll={setApplySlidePhotoToAll}
            aiPairings={aiPairings}
            isAnalyzingTypography={isAnalyzingTypography}
            bodyAiSuggestions={bodyAiSuggestions}
            isAnalyzingBodyTypography={isAnalyzingBodyTypography}
            onChangeTypography={setTypography}
            onAnalyzeTypographyWithAI={handleAnalyzeTypographyWithAI}
            onApplyFontPairing={handleApplyFontPairing}
            onAnalyzeBodyWithAI={handleAnalyzeBodyTypographyWithAI}
            onApplyBodySuggestion={handleApplyBodySuggestion}
            onUpdateSlideText={handleUpdateSlideText}
            onUpdateSlidePlacement={handleUpdateSlidePlacement}
            onUpdateSlideQrCode={handleUpdateSlideQrCode}
            onApplyPlacementToAllSlides={handleApplyPlacementToAllSlides}
            onUploadSlideImage={handleUploadSlideImageFile}
            onApplyLocalImageToAllSlides={handleApplyLocalImageToAllSlides}
            onClearLocalImageFromSlide={handleClearLocalImageFromSlide}
            onClearLocalImageFromAllSlides={handleClearLocalImageFromAllSlides}
            onAddSlide={handleAddSlide}
            onAddSlideFromArchetype={handleAddSlideFromArchetype}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onMoveSlide={handleMoveSlide}
            onReorderSlides={handleReorderSlides}
            onPolishSlideWithAI={handlePolishStudioSlideWithAI}
            polishingStudioSlideId={polishingStudioSlideId}
            lastStudioPolishRationale={lastStudioPolishRationale}
            onFindAndReplaceInDeck={handleFindAndReplaceInDeck}
            onStandardizeKickers={handleStandardizeKickers}
            onUpdateCaptionAndHashtags={handleUpdateCaptionAndHashtags}
            onUpdateBriefingVisuals={handleUpdateBriefingVisuals}
            canUndo={historyState.past.length > 0}
            canRedo={historyState.future.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            cognitiveSyncLabel={`${getFamiliarityOption(activeEditorialContextProfile.familiarity).shortLabel} · ${getSensitivityOption(activeEditorialContextProfile.sensitivity).shortLabel} · ${getTimelinessOption(activeEditorialContextProfile.timeliness).shortLabel}`}
            onNotify={setStatusBanner}
            onDownloadSingleSlide={handleDownloadSingleSlide}
            onDownloadAllAsZip={handleDownloadAllAsZip}
            onDownloadAllPngsDirect={handleDownloadAllPngsDirect}
            onJumpToSocialShare={handleJumpToSocialShare}
            onCopyCaption={handleCopyCaption}
            onSpeakText={speakText}
            onRenderedDataUrl={handleRenderedDataUrl}
            workspaceMode={workspaceMode}
            activeTemplateId={activeTemplateId}
            onApplyNicheTemplate={(template: EditorialNicheTemplate, mode) => {
              recordUndoSnapshot();
              const applied = applyNicheTemplateToWorkspace(
                template,
                briefing,
                typography,
                carouselResult,
                mode
              );
              setBriefing(applied.briefing);
              setTypography(applied.typography);
              setCarouselResult(applied.carouselResult);
              if (applied.carouselResult.slides[0]) {
                setActiveSlideId(applied.carouselResult.slides[0].id);
              }
              setActiveTemplateId(template.id);
              setStatusBanner(
                mode === 'full_template'
                  ? `Template "${template.name}" aplicado no Estúdio (${applied.carouselResult.slides.length} slides)!`
                  : `Visual de "${template.name}" aplicado preservando todos os seus textos!`
              );
            }}
          />
        )}

        {/* ============================================================
            ETAPA 5: AUDITORIA QA NÍVEL 100
           ============================================================ */}
        {activeStep === 'audit' && (
          <StudioErrorBoundary inline sectionTitle="Auditoria QA (Marketing 4.0)">
            <CarouselDecisionAuditPanel
              report={decisionReport}
              isEvaluating={isEvaluatingDecisions}
              isOptimizing={isOptimizingFromAudit}
              polishingSlideId={polishingSlideId}
              isBatchPolishingWeakSlides={isBatchPolishingWeakSlides}
              canRollbackAudit={Boolean(auditRollbackSnapshot)}
              auditComparison={auditComparison}
              error={decisionError}
              lastOptimizationSummary={lastOptimizationSummary}
              qualityMeta={qualityMeta}
              hookAlternatives={hookAlternatives}
              briefing={briefing}
              slides={carouselResult.slides}
              caption={carouselResult.caption}
              hashtags={carouselResult.hashtags}
              typography={typography}
              designPlan={isDesignPlanApplied ? designPlan : null}
              cognitiveContext={activeCognitiveMatrix.serverPromptDirective}
              cognitiveSummaryLabel={`${getFamiliarityOption(activeEditorialContextProfile.familiarity).shortLabel} · ${getSensitivityOption(activeEditorialContextProfile.sensitivity).shortLabel} · ${getTimelinessOption(activeEditorialContextProfile.timeliness).shortLabel}`}
              slideCount={carouselResult.slides.length}
              hasGlobalBackgroundImage={Boolean(briefing.globalBackgroundImageDataUrl)}
              onEvaluate={handleEvaluateCarouselDecisions}
              onOptimizeWithAI={handleOptimizeFromAudit}
              onPolishSingleSlide={handlePolishSingleSlide}
              onPolishWeakSlidesBatch={handlePolishWeakSlidesBatch}
              onRollbackAudit={handleRollbackAuditOptimization}
              onRevertSingleComparisonSlide={handleRevertSingleComparisonSlide}
              onApplyHookAlternative={handleApplyHookAlternative}
              onApplySurgicalPatch={handleApplyAuditSurgicalPatch}
              onApplyAiSlideFix={handleApplyAuditAiSlideFix}
              onDispatchAuditHandoff={handleDispatchAuditHandoff}
              onSpeakText={speakText}
              onJumpToEditSlide={handleJumpToEditSlide}
              onNotify={setStatusBanner}
            />
          </StudioErrorBoundary>
        )}

        {/* ============================================================
            ETAPA 6: PUBLICAR, LEGENDA & EXPORTAR
           ============================================================ */}
        {activeStep === 'publish' && (
          <div className="space-y-6">
            <SocialShareExportPanel
              briefing={briefing}
              slides={carouselResult.slides}
              title={carouselResult.title}
              caption={carouselResult.caption}
              hashtags={carouselResult.hashtags}
              typography={typography}
              designPlan={isDesignPlanApplied ? designPlan : null}
              selectedSlideNumber={shareFocus.slideNumber}
              shareTriggerNonce={shareFocus.nonce}
              onNotify={setStatusBanner}
            />

            {/* Ready Caption, Hashtags & Quick Batch Export */}
            <section
              id="legenda"
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <h2 className="text-base sm:text-lg font-semibold text-slate-100">
                    Legenda Pronta, Hashtags &amp; Download Direto
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Legenda Copiada!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Legenda + Hashtags</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadAllAsZip}
                    disabled={isExportingBatch}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <FolderArchive className="w-3.5 h-3.5" />
                    <span>{isExportingBatch ? 'Preparando...' : 'Baixar Pacote .ZIP'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadAllPngsDirect}
                    disabled={isExportingBatch}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Baixar PNGs</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={7}
                value={carouselResult.caption}
                onChange={(e) =>
                  setCarouselResult({ ...carouselResult, caption: e.target.value })
                }
                aria-label="Legenda do carrossel"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed focus:outline-none focus:border-amber-500"
              />

              <div className="text-xs text-amber-400/90 font-mono leading-relaxed">
                {carouselResult.hashtags.join('  ·  ')}
              </div>
            </section>
          </div>
        )}

        {/* Editorial Pipeline Prev / Next Step Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          {prevStepId ? (
            <button
              type="button"
              onClick={() => handleSelectEditorialStep(prevStepId)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-900 text-slate-200 border border-slate-800 hover:border-amber-500/50 hover:text-amber-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Etapa Anterior: {getEditorialStepSpec(prevStepId).shortTitle}</span>
            </button>
          ) : (
            <div />
          )}

          {nextStepId ? (
            <button
              type="button"
              onClick={() => handleSelectEditorialStep(nextStepId)}
              data-testid="btn-next-editorial-step"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <span>Próxima Etapa: {getEditorialStepSpec(nextStepId).title}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsProjectsModalOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer"
            >
              <FolderKanban className="w-4 h-4" />
              <span>Salvar &amp; Fazer Backup do Projeto</span>
            </button>
          )}
        </div>
      </main>

      {/* Clean Footer (Hidden behind mobile tab bar only if unpadded — main already has pb-24) */}
      <footer className="hidden md:block border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
        Carrossel IA — Maestros da IA · Linha Editorial Profissional com Auto-Save Local e Exportação em Alta Resolução
        {lastSavedAt ? ` · Salvo às ${lastSavedAt}` : ''}
      </footer>

      {/* Global Floating Toast with 1-Click Undo */}
      <FloatingToast
        message={statusBanner}
        canUndo={historyState.past.length > 0}
        onUndo={handleUndo}
        onDismiss={() => setStatusBanner(null)}
      />

      {/* On-Demand Voice & Text Mentor Drawer (Desktop Right Drawer / Mobile Bottom Sheet) */}
      <VoiceMentorDrawer
        isOpen={isVoiceDrawerOpen}
        onClose={() => setIsVoiceDrawerOpen(false)}
        activeGuide={activeGuide}
        isSpeaking={isSpeaking}
        voiceEnabled={voiceEnabled}
        isListeningMic={isListeningMic}
        isLoadingCopilot={isLoadingCopilotField !== null}
        guidedStepIndex={guidedStepIndex}
        totalGuidedSteps={GUIDED_TOUR_FIELDS.length}
        lastMentorReply={lastMentorReply}
        onToggleVoiceEnabled={() => {
          if (voiceEnabled) stopSpeaking();
          setVoiceEnabled(!voiceEnabled);
        }}
        onSpeakText={speakText}
        onStopSpeaking={stopSpeaking}
        onToggleMicrophone={handleToggleMicrophone}
        onApplySuggestion={handleApplyCopilotSuggestion}
        onAskCopilotQuestion={handleAskCopilotQuestion}
        onStartGuidedTour={handleStartGuidedTour}
        onNextGuidedStep={handleNextGuidedStep}
        onStopGuidedTour={handleStopGuidedTour}
      />

      {/* Projects Library, Brand Kits & JSON Backup / Recovery Modal */}
      <ProjectsAndBackupModal
        isOpen={isProjectsModalOpen}
        onClose={() => setIsProjectsModalOpen(false)}
        activeProjectId={activeProjectId}
        activeProjectName={activeProjectName}
        storageBackend={storageBackend}
        lastSavedAt={lastSavedAt}
        projects={savedProjects}
        brandKits={brandKits}
        onRenameActiveProject={setActiveProjectName}
        onSaveProjectSnapshot={handleSaveProjectSnapshot}
        onCreateNewProject={handleCreateNewProject}
        onDuplicateProject={handleDuplicateProject}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onSaveCurrentBrandKit={handleSaveCurrentBrandKit}
        onApplyBrandKit={handleApplyBrandKit}
        onDeleteBrandKit={handleDeleteBrandKit}
        onExportBackupJson={handleExportBackupJson}
        onImportBackupJson={handleImportBackupJson}
        onResetWorkspaceToDefault={handleResetWorkspaceToDefault}
        cloudUser={cloudUser}
        isSigningIn={isSigningIn}
        authError={authError}
        suggestGoogleRedirect={Boolean(authErrorMeta?.suggestRedirectFallback)}
        cloudSyncState={cloudSyncState}
        cloudSyncError={cloudSyncError}
        onSignInWithGoogle={handleGoogleSignIn}
        onSignInWithGoogleRedirect={() => void signInWithGoogleRedirect()}
        onOpenAccountModal={() => {
          setIsProjectsModalOpen(false);
          setIsAccountModalOpen(true);
        }}
        onSignOut={handleGoogleSignOut}
        onSyncNowToCloud={handleSyncNowToCloud}
      />

      {/* Account, Authentication (Google + Email/Password), Backend Session Audit & LGPD Modal */}
      <AccountAuthModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        cloudSyncState={cloudSyncState}
        onSyncNowToCloud={handleSyncNowToCloud}
      />
    </div>
  );
}
