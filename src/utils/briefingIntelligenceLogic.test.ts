import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BRIEFING,
  SCRIPT_MODELS,
  type CarouselBriefing,
} from './carouselLogic';
import {
  BRIEFING_PRO_TEMPLATES,
  auditBriefingHeuristics,
  autoCalibrateBriefingHeuristics,
  buildNarrativeBlueprintPreview,
  exportExecutiveBriefingMarkdown,
  extractNumericPromiseFromTheme,
  isFormatCompatibleWithPlatform,
  normalizeBriefingArchitectResult,
} from './briefingIntelligenceLogic';

const ALLOWED_FIRESTORE_BRIEFING_KEYS = new Set([
  'theme',
  'platform',
  'objective',
  'slideCount',
  'tone',
  'targetAudience',
  'cta',
  'profileHandle',
  'imageFormat',
  'visualStyle',
  'overlayTextOnImage',
  'scriptModel',
  'paletteId',
  'customColors',
  'globalBackgroundImageDataUrl',
  'globalBackgroundImageName',
]);

describe('briefingIntelligenceLogic (Strategic Briefing Auditor, Architect & Blueprint)', () => {
  it('extracts numeric promises accurately from Portuguese themes while ignoring years', () => {
    assert.equal(extractNumericPromiseFromTheme('7 passos para dobrar vendas no WhatsApp'), 7);
    assert.equal(extractNumericPromiseFromTheme('5 Erros que travam sua clínica médica'), 5);
    assert.equal(extractNumericPromiseFromTheme('10 estratégias de conteúdo para 2026'), 10);
    assert.equal(extractNumericPromiseFromTheme('Tendências de IA em 2026 para negócios'), null);
  });

  it('validates platform vs image format native compatibility', () => {
    assert.equal(isFormatCompatibleWithPlatform('whatsapp', 'stories_vertical'), true);
    assert.equal(isFormatCompatibleWithPlatform('whatsapp', 'google_site_wide'), false);
    assert.equal(isFormatCompatibleWithPlatform('youtube', 'google_site_wide'), true);
    assert.equal(isFormatCompatibleWithPlatform('youtube', 'stories_vertical'), false);
    assert.equal(isFormatCompatibleWithPlatform('pinterest', 'pinterest_pin'), true);
  });

  it('detects heuristic issues on a contradictory briefing and calibrates them cleanly in 1 click', () => {
    const broken: CarouselBriefing = {
      ...DEFAULT_BRIEFING,
      theme: '7 passos práticos para melhorar seu sono e energia diária',
      platform: 'whatsapp',
      imageFormat: 'google_site_wide', // incompatible with WhatsApp
      slideCount: 4, // cannot deliver 7 steps
      objective: 'vender', // too vague
      tone: 'bom', // too short
      targetAudience: 'todos', // too vague
      cta: 'Clique no link na bio agora mesmo', // platform friction on WhatsApp
      profileHandle: '@clinicaexemplo',
      scriptModel: 'storytelling_hero', // numbered steps fit tutorial better
    };

    const before = auditBriefingHeuristics(broken);
    assert.ok(before.score < 50, `Expected low readiness score, got ${before.score}`);
    assert.ok(before.issues.some((i) => i.id === 'numeric-promise-mismatch'));
    assert.ok(before.issues.some((i) => i.id === 'platform-format-mismatch'));
    assert.ok(before.issues.some((i) => i.id === 'cta-platform-friction'));
    assert.ok(before.issues.some((i) => i.id === 'audience-vague'));
    assert.ok(before.issues.some((i) => i.id === 'objective-missing'));

    const fixed = autoCalibrateBriefingHeuristics(broken);
    const after = auditBriefingHeuristics(fixed);

    assert.equal(fixed.imageFormat, 'stories_vertical');
    assert.ok(fixed.slideCount >= 9, `Expected slideCount >= 9 for 7 steps, got ${fixed.slideCount}`);
    assert.equal(after.issues.length, 0, `Expected 0 issues after calibration, got: ${after.issues.map((i) => i.id).join(', ')}`);
    assert.equal(after.score, 100);
  });

  it('normalizes AI Briefing Architect outputs with 3 distinct A/B/C angles and guarantees Firestore schema compliance', () => {
    const result = normalizeBriefingArchitectResult(
      {
        domainLabel: 'Saúde & Clínicas',
        funnelStage: 'meio_autoridade',
        coreTension: 'Pacientes querem energia real sem promessas milagrosas.',
        recommendedPatch: {
          theme: '5 Hábitos Baseados em Evidência para Acordar com Mais Disposição',
          platform: 'instagram',
          imageFormat: 'feed_portrait',
          slideCount: 4, // intentionally too low -> normalizer must lift to >= 7!
          objective: 'Gerar salvamentos e mensagens no Direct para agendamento',
          tone: 'Acolhedor, claro e científico',
          targetAudience: 'Adultos de 30 a 50 anos com rotina corrida',
          cta: 'Salve este guia e chame no Direct para agendar sua avaliação',
          scriptModel: 'step_by_step_tutorial',
          visualStyle: 'minimal_clean',
        },
      },
      'Sono e energia para pacientes',
      DEFAULT_BRIEFING,
      'gemini',
      'gemini-4-hydrogen'
    );

    assert.equal(result.angles.length, 3);
    assert.deepEqual(result.angles.map((a) => a.id), ['A', 'B', 'C']);
    assert.ok((result.recommendedPatch.slideCount || 0) >= 7);

    // Firestore isValidBriefingMap compatibility check for both Architect patches & Pro Templates
    for (const key of Object.keys(result.recommendedPatch)) {
      assert.ok(
        ALLOWED_FIRESTORE_BRIEFING_KEYS.has(key),
        `Unexpected briefing key "${key}" would violate firestore.rules isValidBriefingMap`
      );
    }

    assert.equal(BRIEFING_PRO_TEMPLATES.length, 6);
    for (const tpl of BRIEFING_PRO_TEMPLATES) {
      for (const key of Object.keys(tpl.patch)) {
        assert.ok(
          ALLOWED_FIRESTORE_BRIEFING_KEYS.has(key),
          `Template "${tpl.id}" has disallowed Firestore key "${key}"`
        );
      }
      const merged = { ...DEFAULT_BRIEFING, ...tpl.patch };
      assert.ok(merged.theme.length <= 400);
      assert.ok(merged.slideCount >= 2 && merged.slideCount <= 12);
      const audit = auditBriefingHeuristics(merged);
      assert.ok(
        audit.score >= 88,
        `Expected pro template "${tpl.id}" to score >= 88, got ${audit.score} (${audit.issues.map((i) => i.id).join(', ')})`
      );
    }
  });

  it('generates accurate slide-by-slide narrative blueprints for all 6 script models and exports executive Markdown', () => {
    for (const model of SCRIPT_MODELS) {
      const bp = buildNarrativeBlueprintPreview({
        ...DEFAULT_BRIEFING,
        scriptModel: model.id,
        slideCount: 7,
      });
      assert.equal(bp.length, 7);
      assert.equal(bp[0].slideNumber, 1);
      assert.equal(bp[6].slideNumber, 7);
    }

    const md = exportExecutiveBriefingMarkdown(DEFAULT_BRIEFING);
    assert.ok(md.includes('# Briefing Estratégico de Carrossel'));
    assert.ok(md.includes('## Arquitetura Narrativa Prevista'));
    assert.ok(md.includes('Prontidão Heurística'));
  });
});
