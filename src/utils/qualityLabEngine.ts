import { DEFAULT_TYPOGRAPHY_SETTINGS, type TypographySettings } from './typographyLogic.ts';
import { EDITORIAL_REGRESSION_FIXTURES, type EditorialRegressionFixture } from './editorialFixtures.ts';
import { evaluateUniversalInvariants } from './editorialInvariants.ts';
import { extractFactualClaims } from './factualIntegrity.ts';
import { buildAdaptiveEditorialProposal } from './adaptiveOrchestrator.ts';
import { runVisualExportQa } from './visualExportQa.ts';

export type GateVerdict = 'aprovado' | 'atencao' | 'bloqueado';

export interface IndependentQualityGates {
  editorial: {
    verdict: GateVerdict;
    contradictionsDetected: number;
    expectedContradictionsMin: number;
    genreAdaptedWithoutForcedFramework: boolean;
  };
  factual: {
    verdict: GateVerdict;
    totalClaims: number;
    highRiskPendingCount: number;
    supportedCount: number;
  };
  visualAndExport: {
    verdict: GateVerdict;
    overallVisualStatus: 'aprovado' | 'atencao' | 'risco_visual';
    blockersCount: number;
    warningsCount: number;
  };
  accessibilityReference: {
    verdict: GateVerdict;
    wcagContrastPassed: boolean;
    altTextPromptsCoveragePercent: number;
    note: string;
  };
  operational: {
    deterministicEvalLatencyMs: number;
    estimatedGenerationCostUnits: number;
  };
}

export interface FixtureBenchmarkResult {
  fixtureId: string;
  fixtureName: string;
  genre: string;
  gates: IndependentQualityGates;
  automaticChecksPassed: boolean;
  humanJudgementStatus: 'pendente_revisao_humana' | 'aprovado_humano' | 'ajustes_humanos';
  humanNotes: string;
}

export interface QualityLabBenchmarkRun {
  runId: string;
  versionLabel: string;
  executedAtIso: string;
  sampleCount: number;
  results: FixtureBenchmarkResult[];
  summary: {
    editorialGatePassCount: number;
    factualFlaggedReviewCount: number;
    visualGatePassCount: number;
    averageEvalLatencyMs: number;
    totalEstimatedCostUnits: number;
  };
  limitations: string[];
}

export interface QualityLabVersionComparison {
  baselineLabel: string;
  candidateLabel: string;
  comparableSampleSize: boolean;
  editorialPassDelta: number;
  visualPassDelta: number;
  latencyDeltaMs: number;
  estimatedCostUnitsDelta: number;
  verdictNote: string;
}

/**
 * Wave 6 — Repeatable Quality Lab & Experimentation Engine.
 * Evaluates independent gates (Editorial, Factual, Visual/Export, Accessibility reference,
 * Latency & Cost) across regression fixtures without collapsing into an artificial single score.
 * Explicitly separates automated checks from human editorial judgement.
 */
export function runQualityLabBenchmark(params: {
  versionLabel: string;
  fixtures?: readonly EditorialRegressionFixture[];
  typography?: TypographySettings;
}): QualityLabBenchmarkRun {
  const fixtures = params.fixtures ?? EDITORIAL_REGRESSION_FIXTURES;
  const typography = params.typography ?? DEFAULT_TYPOGRAPHY_SETTINGS;
  const results: FixtureBenchmarkResult[] = [];

  for (const fx of fixtures) {
    const t0 = performance.now();
    const inv = evaluateUniversalInvariants({
      briefing: fx.briefing,
      slides: fx.slides,
      caption: fx.caption,
      requireCommercialCta: fx.requireCommercialCta,
    });
    const claims = extractFactualClaims(fx.slides, fx.caption);
    const proposal = buildAdaptiveEditorialProposal({ briefing: fx.briefing });
    const visual = runVisualExportQa({
      briefing: fx.briefing,
      slides: fx.slides,
      typography,
    });
    const elapsedMs = Number((performance.now() - t0).toFixed(2));

    const contradictionMatchesExpectation =
      inv.contradictions.length >= fx.expectedContradictionsMin;
    const unsourcedMatchesExpectation =
      inv.unsourcedClaims.length >= fx.expectedUnsourcedClaimsMin;
    const genreAdaptedWithoutForcedFramework =
      proposal.frameworkMandated === false &&
      (fx.requireCommercialCta ? true : proposal.ctaPolicy !== 'comercial_proporcional');

    const editorialVerdict: GateVerdict =
      contradictionMatchesExpectation && unsourcedMatchesExpectation && genreAdaptedWithoutForcedFramework
        ? 'aprovado'
        : 'bloqueado';

    const factualVerdict: GateVerdict =
      claims.contradictoryCount > 0
        ? 'bloqueado'
        : claims.highRiskPendingCount > 0
        ? 'atencao'
        : 'aprovado';

    const visualBlockers = visual.checks.filter((c) => c.status === 'bloqueador').length;
    const visualWarnings = visual.checks.filter((c) => c.status === 'atencao').length;
    const visualVerdict: GateVerdict =
      visualBlockers > 0 ? 'bloqueado' : visualWarnings > 0 ? 'atencao' : 'aprovado';

    const contrastCheck = visual.checks.find((c) => c.id === 'qa-contrast');
    const wcagContrastPassed = contrastCheck?.status === 'ok';
    const slidesWithVisualDesc = fx.slides.filter(
      (s) => (s.visualPrompt || '').trim().length > 0 || (s.headline || '').trim().length > 0
    ).length;
    const altCoverage = fx.slides.length > 0 ? Math.round((slidesWithVisualDesc / fx.slides.length) * 100) : 0;
    const a11yVerdict: GateVerdict = wcagContrastPassed && altCoverage === 100 ? 'aprovado' : 'atencao';

    // Estimated cost units aligned with server ENDPOINT_COST_UNITS (generate=3 + evaluate=3)
    const estimatedGenerationCostUnits = 3 + 3;

    const automaticChecksPassed =
      editorialVerdict === 'aprovado' && visualVerdict !== 'bloqueado' && a11yVerdict === 'aprovado';

    results.push({
      fixtureId: fx.id,
      fixtureName: fx.name,
      genre: fx.genre,
      gates: {
        editorial: {
          verdict: editorialVerdict,
          contradictionsDetected: inv.contradictions.length,
          expectedContradictionsMin: fx.expectedContradictionsMin,
          genreAdaptedWithoutForcedFramework,
        },
        factual: {
          verdict: factualVerdict,
          totalClaims: claims.totalClaims,
          highRiskPendingCount: claims.highRiskPendingCount,
          supportedCount: claims.supportedCount,
        },
        visualAndExport: {
          verdict: visualVerdict,
          overallVisualStatus: visual.overallStatus,
          blockersCount: visualBlockers,
          warningsCount: visualWarnings,
        },
        accessibilityReference: {
          verdict: a11yVerdict,
          wcagContrastPassed,
          altTextPromptsCoveragePercent: altCoverage,
          note: 'Referência programática WCAG 2.1 AA; não substitui revisão com leitor de tela e inspeção visual.',
        },
        operational: {
          deterministicEvalLatencyMs: elapsedMs,
          estimatedGenerationCostUnits,
        },
      },
      automaticChecksPassed,
      humanJudgementStatus: 'pendente_revisao_humana',
      humanNotes: '',
    });
  }

  const editorialGatePassCount = results.filter((r) => r.gates.editorial.verdict === 'aprovado').length;
  const factualFlaggedReviewCount = results.filter((r) => r.gates.factual.highRiskPendingCount > 0).length;
  const visualGatePassCount = results.filter((r) => r.gates.visualAndExport.verdict !== 'bloqueado').length;
  const averageEvalLatencyMs =
    results.length > 0
      ? Number(
          (
            results.reduce((sum, r) => sum + r.gates.operational.deterministicEvalLatencyMs, 0) /
            results.length
          ).toFixed(2)
        )
      : 0;
  const totalEstimatedCostUnits = results.reduce(
    (sum, r) => sum + r.gates.operational.estimatedGenerationCostUnits,
    0
  );

  return {
    runId: `lab-${Date.now()}`,
    versionLabel: params.versionLabel,
    executedAtIso: new Date().toISOString(),
    sampleCount: results.length,
    results,
    summary: {
      editorialGatePassCount,
      factualFlaggedReviewCount,
      visualGatePassCount,
      averageEvalLatencyMs,
      totalEstimatedCostUnits,
    },
    limitations: [
      'Execução determinística local sobre fixtures de regressão (zero chamadas reais à API Gemini).',
      'Avaliação automática não substitui julgamento editorial humano de nuance, originalidade e tom.',
      'Checagens visuais são programáticas; carregamento real de fontes e recorte sobre fotos pedem prévia humana.',
    ],
  };
}

/**
 * Compares two Quality Lab benchmark runs only on comparable sample sizes and reports
 * exact deltas per gate without claiming unmeasured global percentage gains.
 */
export function compareQualityLabRuns(
  baseline: QualityLabBenchmarkRun,
  candidate: QualityLabBenchmarkRun
): QualityLabVersionComparison {
  const comparableSampleSize = baseline.sampleCount === candidate.sampleCount;
  const editorialPassDelta =
    candidate.summary.editorialGatePassCount - baseline.summary.editorialGatePassCount;
  const visualPassDelta =
    candidate.summary.visualGatePassCount - baseline.summary.visualGatePassCount;
  const latencyDeltaMs = Number(
    (candidate.summary.averageEvalLatencyMs - baseline.summary.averageEvalLatencyMs).toFixed(2)
  );
  const estimatedCostUnitsDelta =
    candidate.summary.totalEstimatedCostUnits - baseline.summary.totalEstimatedCostUnits;

  const verdictNote = !comparableSampleSize
    ? `Atenção: tamanhos de amostra diferentes (${baseline.sampleCount} vs ${candidate.sampleCount}) — comparação direta inválida.`
    : editorialPassDelta >= 0 && visualPassDelta >= 0
    ? `Sem regressão nos portões medidos (${candidate.summary.editorialGatePassCount}/${candidate.sampleCount} editoriais, ${candidate.summary.visualGatePassCount}/${candidate.sampleCount} visuais). Revisão humana permanece necessária.`
    : `Regressão detectada em relação à baseline (delta editorial: ${editorialPassDelta}, delta visual: ${visualPassDelta}).`;

  return {
    baselineLabel: baseline.versionLabel,
    candidateLabel: candidate.versionLabel,
    comparableSampleSize,
    editorialPassDelta,
    visualPassDelta,
    latencyDeltaMs,
    estimatedCostUnitsDelta,
    verdictNote,
  };
}
