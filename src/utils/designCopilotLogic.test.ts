import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ART_MOVEMENTS,
  COLOR_HARMONY_MODES,
  DESIGN_BACKDROPS_CATALOG,
  DESIGN_NICHES,
  SLIDE_DESIGN_TACTICS,
  VALID_LUXURY_AESTHETICS,
  VALID_TEXTURE_FINISHES,
  VALID_THEME_CATEGORIES,
  adaptColorsForBackdrop,
  applyConceptVariantToDesignPlan,
  applyProtectedPaletteToDesignPlan,
  auditDesignPlanHeuristics,
  autoFixDesignPlanHeuristics,
  buildDefaultThemeOptions,
  buildTypographyFromDesignPlan,
  ensureAccessibleDesignColors,
  exportDesignPlanTokensCss,
  getDesignBackdropSpec,
  inferDesignNicheFromText,
  inferThemeCategoryFromText,
  normalizeDesignCopilotPlan,
  tokenizeHeadlineWithHighlight,
} from './designCopilotLogic';
import { DEFAULT_TYPOGRAPHY_SETTINGS, getContrastRatio } from './typographyLogic';
import { COLOR_PALETTES, type SlideItem } from './carouselLogic';

const SAMPLE_SLIDES: SlideItem[] = [
  {
    id: 'slide-1',
    slideNumber: 1,
    kicker: 'CONVITE ESPECIAL',
    headline: 'Casamento de Ana e Lucas sob as estrelas',
    body: 'Celebrando o amor com nossa família e amigos mais queridos.',
    visualPrompt: '',
    designTip: '',
  },
  {
    id: 'slide-2',
    slideNumber: 2,
    kicker: 'CERIMÔNIA',
    headline: 'Sábado às 17h no Jardim das Oliveiras',
    body: 'Chegue com tranquilidade para viver cada momento conosco.',
    visualPrompt: '',
    designTip: '',
  },
  {
    id: 'slide-3',
    slideNumber: 3,
    kicker: 'CONFIRMAÇÃO',
    headline: 'Confirme sua presença até dia 15',
    body: 'Toque no link da bio para enviar sua confirmação.',
    visualPrompt: '',
    designTip: '',
  },
];

describe('designCopilotLogic (Intelligent Theme-Aware Art Direction)', () => {
  it('provides 28 diverse backdrops spanning all 7 visual theme universes including apps, events, books, campaigns, birthdays, weddings, and papyrus', () => {
    assert.equal(DESIGN_BACKDROPS_CATALOG.length, 28);
    for (const cat of VALID_THEME_CATEGORIES) {
      const items = DESIGN_BACKDROPS_CATALOG.filter((b) => b.themeCategory === cat);
      assert.ok(items.length >= 3, `Expected at least 3 options for theme category ${cat}`);
    }
  });

  it('infers carousel theme categories accurately across apps, events, books, ad campaigns, birthdays, weddings, and papyrus', () => {
    assert.equal(inferThemeCategoryFromText('Lançamento do novo aplicativo de finanças'), 'aplicativo');
    assert.equal(inferThemeCategoryFromText('Congresso Nacional de Inovação e Palestras'), 'evento');
    assert.equal(inferThemeCategoryFromText('Divulgação do livro O Poder do Hábito'), 'livro');
    assert.equal(inferThemeCategoryFromText('Campanha Black Friday com 50% de desconto'), 'campanha');
    assert.equal(inferThemeCategoryFromText('Festa de aniversário de 15 anos da Sofia'), 'aniversario');
    assert.equal(inferThemeCategoryFromText('Convite de casamento de Marina e Pedro'), 'casamento');
    assert.equal(inferThemeCategoryFromText('Estudo bíblico em papiro antigo'), 'papiro');
  });

  it('guarantees at least 4 diverse theme-coherent options and WCAG AA contrast when switching light and dark themed backdrops', () => {
    const weddingOpts = buildDefaultThemeOptions('casamento', 'tema_casamento_floral_elegante');
    assert.equal(weddingOpts.length, 4);
    assert.equal(weddingOpts[0].backdropId, 'tema_casamento_floral_elegante');

    const lightWedding = getDesignBackdropSpec('tema_casamento_floral_elegante')!;
    const darkParty = getDesignBackdropSpec('tema_festa_aniversario_glamour')!;

    const lightSafe = ensureAccessibleDesignColors(
      { headingColor: '#FFFFFF', bodyColor: '#EEEEEE' },
      lightWedding
    );
    assert.ok(getContrastRatio(lightSafe.headingColor, lightSafe.scrimColor) >= 4.8);

    const switchedDark = adaptColorsForBackdrop(lightSafe, darkParty.id);
    assert.ok(getContrastRatio(switchedDark.headingColor, switchedDark.scrimColor) >= 4.8);
    assert.ok(getContrastRatio(switchedDark.bodyColor, switchedDark.scrimColor) >= 4.5);
  });

  it('normalizes an intelligent Gemini theme plan with detectedThemeCategory, recommendedOptions, highlight tokenization, and typography sync', () => {
    const tokens = tokenizeHeadlineWithHighlight(
      'Casamento de Ana e Lucas sob as estrelas',
      'Ana e Lucas'
    );
    assert.deepEqual(
      tokens.filter((t) => t.highlighted).map((t) => t.word),
      ['Ana', 'e', 'Lucas']
    );

    const plan = normalizeDesignCopilotPlan(
      {
        artDirectionName: 'Jardim Romântico & Ouro',
        detectedThemeCategory: 'casamento',
        detectedThemeLabel: 'Convite de Casamento',
        themeInsight: 'Identifiquei um convite de casamento elegante e selecionei papelaria floral e opções noturnas.',
        recommendedBackdropId: 'tema_casamento_floral_elegante',
        recommendedOptions: [
          {
            backdropId: 'tema_casamento_floral_elegante',
            optionTitle: 'Papelaria Floral Marfim',
            moodTag: 'Clássico Claro',
            reason: 'Rosas em aquarela e folha de ouro perfeitas para cerimônia diurna.',
          },
          {
            backdropId: 'tema_casamento_noite_romantica',
            optionTitle: 'Noite Estrelada & Luzes',
            moodTag: 'Gala Noturno',
            reason: 'Cordões de luzes douradas para recepções ao anoitecer.',
          },
        ],
        backgroundMode: 'curated_photo',
        colors: {
          bgColor: '#F8F4EB',
          headingColor: '#232B24',
          highlightColor: '#8B6528',
          bodyColor: '#434D44',
          scrimColor: '#FAF6EE',
          scrimOpacity: 0.56,
        },
        typography: {
          headingFont: 'Playfair Display',
          bodyFont: 'Plus Jakarta Sans',
          headingWeight: 700,
          bodyWeight: 400,
          headingSizeScale: 1.05,
          bodySizeScale: 1.0,
        },
      },
      SAMPLE_SLIDES,
      'completo',
      false,
      'feed_portrait',
      'Casamento de Ana e Lucas'
    );

    assert.equal(plan.detectedThemeCategory, 'casamento');
    assert.equal(plan.detectedThemeLabel, 'Convite de Casamento');
    assert.equal(plan.recommendedBackdropId, 'tema_casamento_floral_elegante');
    assert.equal(plan.recommendedOptions.length, 4);
    assert.equal(plan.slideOverrides.length, 3);

    const synced = buildTypographyFromDesignPlan(DEFAULT_TYPOGRAPHY_SETTINGS, plan);
    assert.equal(synced.headingFont, 'Playfair Display');
    assert.equal(synced.headingColor, plan.colors.headingColor);
    assert.ok(VALID_LUXURY_AESTHETICS.includes(plan.luxuryAestheticCategory!));
    assert.ok(VALID_TEXTURE_FINISHES.includes(plan.premiumTextureFinish!));
  });

  it('normalizes luxury aesthetic categories, premium textures, and applies all 8 shielded studio palettes with WCAG AA+ contrast', () => {
    const basePlan = normalizeDesignCopilotPlan(
      {
        detectedThemeCategory: 'campanha',
        luxuryAestheticCategory: 'luxo_nocturno_metalico',
        premiumTextureFinish: 'brilho_metalico_acetinado',
        protectedPaletteId: 'royal_malbec_champagne',
      },
      SAMPLE_SLIDES,
      'completo',
      false,
      'feed_portrait',
      'Campanha de luxo editorial'
    );

    assert.equal(basePlan.luxuryAestheticCategory, 'luxo_nocturno_metalico');
    assert.equal(basePlan.premiumTextureFinish, 'brilho_metalico_acetinado');
    assert.equal(basePlan.protectedPaletteId, 'royal_malbec_champagne');

    for (const pal of COLOR_PALETTES) {
      const applied = applyProtectedPaletteToDesignPlan(basePlan, pal);
      assert.equal(applied.protectedPaletteId, pal.id);
      assert.equal(applied.colors.bgColor, pal.bg);
      assert.equal(applied.colors.headingColor, pal.text);
      const contrast = getContrastRatio(applied.colors.headingColor, applied.colors.bgColor);
      assert.ok(
        contrast >= 7,
        `Expected high WCAG contrast (>= 7:1) for protected palette ${pal.id}, got ${contrast.toFixed(2)}`
      );
    }
  });

  it('unlocks any global Google Font family and preserves asymmetric hierarchy and fine optical kerning directives', () => {
    const plan = normalizeDesignCopilotPlan(
      {
        detectedThemeCategory: 'livro',
        typography: {
          headingFont: 'Baskervville',
          bodyFont: 'Instrument Sans',
          headingWeight: 400,
          bodyWeight: 400,
          headingSizeScale: 1.24,
          bodySizeScale: 0.94,
          lineHeightScale: 1.32,
          letterSpacingPx: -0.6,
          hierarchyLabel: 'Assimétrica Editorial de Alto Contraste',
          kerningNote: 'Kerning óptico -0.6px para coesão monumental na capa.',
        },
      },
      SAMPLE_SLIDES,
      'completo',
      false,
      'feed_portrait',
      'Edição de colecionador de arquitetura'
    );

    assert.equal(plan.typography.headingFont, 'Baskervville');
    assert.equal(plan.typography.bodyFont, 'Instrument Sans');
    assert.equal(plan.typography.headingSizeScale, 1.24);
    assert.equal(plan.typography.bodySizeScale, 0.94);
    assert.equal(plan.typography.letterSpacingPx, -0.6);
    assert.equal(plan.typography.hierarchyLabel, 'Assimétrica Editorial de Alto Contraste');
    assert.ok(plan.typography.kerningNote?.includes('-0.6px'));

    const synced = buildTypographyFromDesignPlan(DEFAULT_TYPOGRAPHY_SETTINGS, plan);
    assert.equal(synced.headingFont, 'Baskervville');
    assert.equal(synced.bodyFont, 'Instrument Sans');
    assert.equal(synced.letterSpacingPx, -0.6);
  });

  it('provides 12 specialized creative niches, 8 art movements, 6 color harmonies, 5 slide tactics, and infers diverse niches accurately', () => {
    assert.equal(DESIGN_NICHES.length, 12);
    assert.equal(ART_MOVEMENTS.length, 8);
    assert.equal(COLOR_HARMONY_MODES.length, 6);
    assert.equal(SLIDE_DESIGN_TACTICS.length, 5);

    assert.equal(inferDesignNicheFromText('Clínica médica e saúde integrativa para pacientes'), 'saude_clinicas');
    assert.equal(inferDesignNicheFromText('Gestão de patrimônio e investimentos na bolsa'), 'financas_investimentos');
    assert.equal(inferDesignNicheFromText('Arquitetura de interiores para apartamento de alto padrão'), 'arquitetura_imoveis');
    assert.equal(inferDesignNicheFromText('Cafeteria artesanal e gastronomia autoral'), 'gastronomia_hospitalidade');
    assert.equal(inferDesignNicheFromText('Coleção de moda e skincare de luxo'), 'moda_beleza_luxo');
    assert.equal(inferDesignNicheFromText('Treino de alta performance para corrida e atleta'), 'esporte_performance');
    assert.equal(inferDesignNicheFromText('Automação de software SaaS com inteligência artificial'), 'tecnologia_saas');
  });

  it('normalizes 3 A/B/C concept variants within Firestore 30-key limit and applies any variant cleanly', () => {
    const plan = normalizeDesignCopilotPlan(
      {
        artDirectionName: 'Editorial Arquitetônico',
        detectedThemeCategory: 'campanha',
        creativeNicheId: 'arquitetura_imoveis',
        artMovementId: 'editorial_museu',
        colorHarmonyMode: 'monocromatico_luxo',
        conceptVariants: [
          {
            id: 'A',
            label: 'Luxo silencioso mineral',
            conceptName: 'Galeria Travertino',
            rationale: 'Espaço negativo amplo com serifa de museu.',
            artMovementId: 'editorial_museu',
            luxuryAestheticCategory: 'minimalismo_sofisticado',
            premiumTextureFinish: 'papel_algodao_fino',
            recommendedBackdropId: 'papiro_moderno_editorial',
            colors: {
              bgColor: '#F3EFE6',
              headingColor: '#1B1917',
              highlightColor: '#8A5A2B',
              bodyColor: '#3B3630',
              scrimColor: '#F3EFE6',
            },
            typography: { headingFont: 'Cormorant Garamond', bodyFont: 'DM Sans', headingSizeScale: 1.2, bodySizeScale: 1.0 },
          },
          {
            id: 'B',
            label: 'Contraste dramático noturno',
            conceptName: 'Noir Concreto',
            rationale: 'Superfície escura com acento champanhe.',
            artMovementId: 'noir_cinematografico',
            luxuryAestheticCategory: 'luxo_nocturno_metalico',
            premiumTextureFinish: 'brilho_metalico_acetinado',
            recommendedBackdropId: 'papiro_executivo_grafite',
            colors: {
              bgColor: '#15181E',
              headingColor: '#F8F5EE',
              highlightColor: '#E6A960',
              bodyColor: '#D6D2C9',
              scrimColor: '#14181E',
            },
            typography: { headingFont: 'Bodoni Moda', bodyFont: 'Plus Jakarta Sans', headingSizeScale: 1.18, bodySizeScale: 0.98 },
          },
          {
            id: 'C',
            label: 'Grid rigoroso Bauhaus',
            conceptName: 'Suíço Modular',
            rationale: 'Filetes precisos e tipografia geométrica.',
            artMovementId: 'suico_internacional',
            luxuryAestheticCategory: 'editorial_alto_contraste',
            premiumTextureFinish: 'fosco_veludo_editorial',
            recommendedBackdropId: 'tema_campanha_impacto_studio',
            colors: {
              bgColor: '#10141D',
              headingColor: '#F8FAFC',
              highlightColor: '#FBBF24',
              bodyColor: '#CBD5E1',
              scrimColor: '#10141D',
            },
            typography: { headingFont: 'Syne', bodyFont: 'Manrope', headingSizeScale: 1.16, bodySizeScale: 0.98 },
          },
        ],
      },
      SAMPLE_SLIDES,
      'completo',
      false,
      'feed_portrait',
      'Arquitetura minimalista contemporânea'
    );

    // Crucial Firestore schema guard: firestore.rules enforces designPlan.keys().size() <= 30
    assert.ok(
      Object.keys(plan).length <= 30,
      `DesignCopilotPlan must have <= 30 top-level keys for Firestore rules, got ${Object.keys(plan).length}`
    );
    assert.equal(plan.creativeNicheId, 'arquitetura_imoveis');
    assert.equal(plan.artMovementId, 'editorial_museu');
    assert.equal(plan.colorHarmonyMode, 'monocromatico_luxo');
    assert.equal(plan.conceptVariants?.length, 3);

    const switchedB = applyConceptVariantToDesignPlan(plan, plan.conceptVariants![1]);
    assert.equal(switchedB.artDirectionName, 'Noir Concreto');
    assert.equal(switchedB.typography.headingFont, 'Bodoni Moda');
    assert.equal(switchedB.artMovementId, 'noir_cinematografico');
    assert.ok(getContrastRatio(switchedB.colors.headingColor, switchedB.colors.scrimColor) >= 4.8);
  });

  it('audits WCAG contrast, typographic hierarchy, uppercase kerning, rhythm monotony, highlights, and format orientation, and repairs them with 1-click auto-fix', () => {
    const basePlan = normalizeDesignCopilotPlan(
      { detectedThemeCategory: 'papiro', recommendedBackdropId: 'papiro_horizontal_pergaminho' },
      SAMPLE_SLIDES,
      'completo',
      false,
      'feed_portrait',
      'Estudo em papiro'
    );

    const degradedPlan = {
      ...basePlan,
      backgroundMode: 'curated_photo' as const,
      recommendedBackdropId: 'papiro_horizontal_pergaminho' as const,
      colors: {
        ...basePlan.colors,
        scrimColor: '#111111',
        headingColor: '#222222', // low contrast
        bodyColor: '#262626', // low contrast
        highlightColor: '#1C1C1C', // low contrast
      },
      typography: {
        ...basePlan.typography,
        headingSizeScale: 1.0,
        bodySizeScale: 1.0, // compressed hierarchy (< 1.12x)
        headingUppercase: true,
        letterSpacingPx: -0.9, // tight kerning on uppercase
      },
      slideOverrides: basePlan.slideOverrides.map((ov) => ({
        ...ov,
        layoutArchetype: 'editorial_split' as const, // monotonous rhythm
        highlightPhrase: 'palavra-inexistente-no-titulo', // broken highlight
      })),
    };

    const before = auditDesignPlanHeuristics(degradedPlan, SAMPLE_SLIDES, 'feed_portrait');
    assert.equal(before.passesWcagAA, false);
    assert.ok(before.score < 60, `Expected low heuristic score on degraded plan, got ${before.score}`);
    assert.ok(before.issues.some((i) => i.id === 'wcag-heading'));
    assert.ok(before.issues.some((i) => i.id === 'typo-hierarchy'));
    assert.ok(before.issues.some((i) => i.id === 'typo-uppercase-kerning'));
    assert.ok(before.issues.some((i) => i.id === 'rhythm-monotony'));
    assert.ok(before.issues.some((i) => i.id === 'highlight-mismatch'));
    assert.ok(before.issues.some((i) => i.id === 'format-orientation-mismatch'));

    const fixed = autoFixDesignPlanHeuristics(degradedPlan, SAMPLE_SLIDES, 'feed_portrait');
    const after = auditDesignPlanHeuristics(fixed, SAMPLE_SLIDES, 'feed_portrait');
    assert.equal(after.passesWcagAA, true);
    assert.equal(after.issues.length, 0, `Expected 0 remaining issues after auto-fix, got: ${after.issues.map((i) => i.id).join(', ')}`);
    assert.equal(after.score, 100);
    assert.ok(after.rhythmDiversityCount >= 2);

    const cssTokens = exportDesignPlanTokensCss(fixed);
    assert.ok(cssTokens.includes(':root {'));
    assert.ok(cssTokens.includes('--color-heading:'));
    assert.ok(cssTokens.includes('--font-display:'));
  });
});


