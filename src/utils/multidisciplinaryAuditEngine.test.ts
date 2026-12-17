import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIT_PROFILE_LIST,
  AUDIT_PROFILES,
  computeFleschPtBr,
  computeInterSlideSimilarity,
  computeShannonEntropy,
  countSyllablesPtBr,
  executeSurgicalAuditFix,
  exportMultidisciplinaryAuditMarkdown,
  listAvailableSurgicalFixes,
  runMultidisciplinaryAudit,
} from './multidisciplinaryAuditEngine.ts';
import {
  DEFAULT_BRIEFING,
  buildDeterministicCarousel,
  type CarouselBriefing,
  type SlideItem,
} from './carouselLogic.ts';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from './typographyLogic.ts';

test('All 5 adaptive audit profiles have weights strictly summing to 1.00 across all 8 disciplines', () => {
  assert.equal(AUDIT_PROFILE_LIST.length, 5);
  for (const profile of AUDIT_PROFILE_LIST) {
    const sum = Object.values(profile.weights).reduce((acc, w) => acc + w, 0);
    assert.ok(
      Math.abs(sum - 1) < 0.0001,
      `Profile ${profile.id} weights must sum to 1.0, got ${sum}`
    );
    assert.equal(Object.keys(profile.weights).length, 8);
  }
});

test('Linguistic and information-theoretic math functions return accurate PT-BR metrics', () => {
  assert.ok(countSyllablesPtBr('sol') === 1);
  assert.ok(countSyllablesPtBr('arquitetura') >= 4);

  const easyFlesch = computeFleschPtBr('Use dados claros. Corte palavras longas. Teste hoje.');
  const denseFlesch = computeFleschPtBr(
    'A operacionalização multifatorial interdisciplinar descentralizada potencializa inequivocamente a interoperabilidade sistêmica contemporânea.'
  );
  assert.ok(easyFlesch > denseFlesch, `Expected easyFlesch (${easyFlesch}) > denseFlesch (${denseFlesch})`);

  const repeatedEntropy = computeShannonEntropy(['teste', 'teste', 'teste', 'teste']);
  const variedEntropy = computeShannonEntropy(['logica', 'design', 'retorica', 'matematica', 'arte', 'ciencia']);
  assert.equal(repeatedEntropy, 0);
  assert.ok(variedEntropy > 2.2);
});

test('TF-IDF inter-slide cosine similarity matrix detects redundant duplicate slides cleanly', () => {
  const slides: SlideItem[] = [
    {
      id: 's1',
      slideNumber: 1,
      kicker: 'CAPA',
      headline: 'Auditoria matemática de performance mobile',
      body: 'Meça contraste WCAG, fluidez lexical e retenção real.',
      visualPrompt: 'Editorial studio grid',
      designTip: 'Contraste alto',
    },
    {
      id: 's2',
      slideNumber: 2,
      kicker: 'PASSO 01',
      headline: 'Auditoria matemática de performance mobile',
      body: 'Meça contraste WCAG, fluidez lexical e retenção real.',
      visualPrompt: 'Editorial studio grid',
      designTip: 'Contraste alto',
    },
    {
      id: 's3',
      slideNumber: 3,
      kicker: 'FECHAMENTO',
      headline: 'Aplique o checklist antes de publicar',
      body: 'Salve este guia e compartilhe com sua equipe de produto.',
      visualPrompt: 'Clean minimalist closing card',
      designTip: 'CTA sem fricção',
    },
  ];

  const sim = computeInterSlideSimilarity(slides);
  assert.equal(sim.matrix.length, 3);
  assert.equal(sim.matrix[0][0], 1);
  assert.ok(sim.matrix[0][1] >= 0.80, `Expected near-identical slides to score >= 0.80, got ${sim.matrix[0][1]}`);
  assert.ok(sim.matrix[0][2] < 0.3, `Expected distinct slide to score < 0.3, got ${sim.matrix[0][2]}`);
  assert.ok(sim.pairs.some((p) => p.slideA === 1 && p.slideB === 2 && p.isRedundant));
});

test('runMultidisciplinaryAudit factorizes S = sum(w_k * s_k) accurately across all 8 disciplines and exports Markdown dossier', () => {
  const carousel = buildDeterministicCarousel(DEFAULT_BRIEFING);
  const report = runMultidisciplinaryAudit({
    briefing: DEFAULT_BRIEFING,
    slides: carousel.slides,
    caption: carousel.caption,
    hashtags: carousel.hashtags,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
    profileId: 'editorial_universal',
  });

  assert.equal(report.disciplines.length, 8);
  const recomputed = report.disciplines.reduce((sum, d) => sum + d.score * d.weight, 0);
  assert.ok(
    Math.abs(recomputed - report.compositeScore) < 0.25,
    `Factorization mismatch: recomputed=${recomputed} vs compositeScore=${report.compositeScore}`
  );
  assert.equal(report.similarityMatrix.length, carousel.slides.length);
  assert.equal(report.slideProfiles.length, carousel.slides.length);
  assert.equal(
    report.rhetoricBalance.ethosPercent +
      report.rhetoricBalance.pathosPercent +
      report.rhetoricBalance.logosPercent,
    100
  );

  // Switching to scientific profile must change weight vector while keeping exact factorization
  const sciReport = runMultidisciplinaryAudit({
    briefing: DEFAULT_BRIEFING,
    slides: carousel.slides,
    caption: carousel.caption,
    hashtags: carousel.hashtags,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
    profileId: 'cientifico_tecnico',
  });
  assert.equal(sciReport.profile.id, AUDIT_PROFILES.cientifico_tecnico.id);
  assert.equal(
    sciReport.disciplines.find((d) => d.id === 'logica')?.weight,
    0.22
  );

  const md = exportMultidisciplinaryAuditMarkdown(report, DEFAULT_BRIEFING);
  assert.match(md, /Dossiê Técnico de Auditoria Multidisciplinar/);
  assert.match(md, /Decomposição & Fatoração nas 8 Disciplinas/);
});

test('Autonomous surgical audit fixes cleanly repair WCAG contrast, typography ratio, HTML/PT-BR vices, missing visual prompts, and schema ceilings', () => {
  const flawedBriefing: CarouselBriefing = {
    ...DEFAULT_BRIEFING,
    paletteId: 'custom',
    customColors: {
      bg: '#1E293B',
      text: '#334155', // Very low contrast!
      accent: '#475569',
    },
  };
  const flawedTypography = {
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    headingSizeScale: 0.72,
    bodySizeScale: 1.35, // Inverted modular ratio!
  };
  const flawedSlides: SlideItem[] = [
    {
      id: 'flaw-1',
      slideNumber: 1,
      kicker: '<b>CAPA</b>',
      headline: 'Nós vamos estar criando um elo de ligação hoje',
      body: 'Texto longo '.repeat(80), // Exceeds 800 char Firestore body ceiling!
      visualPrompt: '',
      designTip: '',
    },
  ];

  const beforeAudit = runMultidisciplinaryAudit({
    briefing: flawedBriefing,
    slides: flawedSlides,
    typography: flawedTypography,
  });

  const fixes = listAvailableSurgicalFixes(beforeAudit, flawedSlides);
  assert.ok(fixes.some((f) => f.kind === 'fix_wcag_contrast'));
  assert.ok(fixes.some((f) => f.kind === 'fix_typography_scale'));
  assert.ok(fixes.some((f) => f.kind === 'fix_html_and_vices'));
  assert.ok(fixes.some((f) => f.kind === 'fix_missing_visual_direction'));
  assert.ok(fixes.some((f) => f.kind === 'fix_schema_ceilings'));

  const patch = executeSurgicalAuditFix({
    kind: 'fix_all_safe',
    briefing: flawedBriefing,
    slides: flawedSlides,
    typography: flawedTypography,
  });

  assert.equal(patch.appliedCount, 5);
  assert.ok(patch.briefingPatch?.customColors);
  assert.ok(patch.typographyPatch);
  assert.ok(patch.updatedSlides && patch.updatedSlides.length === 1);

  const cleanedSlide = patch.updatedSlides[0];
  assert.ok(!/<\/?b>/i.test(cleanedSlide.kicker), 'HTML tags must be stripped');
  assert.ok(!/elo de liga[cç][aã]o/i.test(cleanedSlide.headline), 'Pleonasm must be cleaned');
  assert.ok(cleanedSlide.body.length <= 800, 'Body must respect 800 char Firestore limit');
  assert.ok(cleanedSlide.visualPrompt.length >= 16, 'Visual prompt must be populated');
  assert.ok(cleanedSlide.designTip.length >= 12, 'Design tip must be populated');

  const afterAudit = runMultidisciplinaryAudit({
    briefing: { ...flawedBriefing, ...patch.briefingPatch },
    slides: patch.updatedSlides,
    typography: { ...flawedTypography, ...patch.typographyPatch },
  });

  assert.ok(
    afterAudit.compositeScore > beforeAudit.compositeScore + 12,
    `Expected significant score lift after surgical fixes (${beforeAudit.compositeScore} -> ${afterAudit.compositeScore})`
  );
  assert.ok(afterAudit.typographyAudit.wcagTextBgRatio >= 7, 'Contrast should be elevated to WCAG AAA');
});

test('buildEditorialHierarchyHandoffs routes audit directives strictly across 01. Briefing -> 02. Copy -> 03. Design -> 04. Slides', async () => {
  const { buildEditorialHierarchyHandoffs } = await import('./multidisciplinaryAuditEngine.ts');
  const flawedBriefing: CarouselBriefing = {
    ...DEFAULT_BRIEFING,
    paletteId: 'custom',
    customColors: {
      bg: '#1E293B',
      text: '#334155',
      accent: '#475569',
    },
  };
  const carousel = buildDeterministicCarousel(flawedBriefing);
  const audit = runMultidisciplinaryAudit({
    briefing: flawedBriefing,
    slides: carousel.slides,
    caption: carousel.caption,
    hashtags: carousel.hashtags,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
  });

  const handoffs = buildEditorialHierarchyHandoffs(audit);
  assert.equal(handoffs.length, 4);
  assert.deepEqual(
    handoffs.map((h) => h.targetStep),
    ['briefing', 'copy', 'design', 'studio']
  );
  assert.deepEqual(
    handoffs.map((h) => h.stepOrder),
    [1, 2, 3, 4]
  );
  const designHandoff = handoffs.find((h) => h.targetStep === 'design');
  assert.ok(designHandoff && designHandoff.directives.length >= 1, 'WCAG contrast issue should route to Design Copilot');
  assert.match(designHandoff.promptInjectionText, /DIRETRIZES DA AUDITORIA MULTIDISCIPLINAR/);
});

test('Mathematical invariants: zero silent penalties, non-contradictory D3 findings, neutral zero-signal rhetoric, and exact dimensional information rate', () => {
  // 1. Uniformly heavy slides (>28 words each) must NOT emit positive math-cv-ok alongside math-read-budget
  const heavySlides: SlideItem[] = [1, 2, 3, 4].map((n) => ({
    id: `heavy-${n}`,
    slideNumber: n,
    kicker: `ETAPA 0${n}`,
    headline: `Bloco editorial denso número ${n} para testar consistência matemática`,
    body: `Este texto possui intencionalmente muitas palavras distintas para ultrapassar vinte e oito palavras totais no slide ${n} e comprovar coerência absoluta entre telemetria, gráfico e diagnósticos da disciplina.`,
    visualPrompt: 'Editorial studio photo with clean dark negative space',
    designTip: 'Maintain WCAG AAA contrast and safe margins.',
  }));

  const heavyAudit = runMultidisciplinaryAudit({
    briefing: DEFAULT_BRIEFING,
    slides: heavySlides,
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
  });

  const mathDisc = heavyAudit.disciplines.find((d) => d.id === 'matematica_ritmo');
  assert.ok(mathDisc);
  assert.ok(mathDisc.findings.some((f) => f.id === 'math-read-budget'));
  assert.ok(!mathDisc.findings.some((f) => f.id === 'math-cv-ok'), 'Must not celebrate positive CV ok while slides are overloaded');

  // Every discipline with score < 100 must have at least one explanatory non-positive finding
  for (const disc of heavyAudit.disciplines) {
    assert.ok(disc.findings.length >= 1, `Discipline ${disc.id} must never have empty findings`);
    if (disc.score < 100) {
      assert.ok(
        disc.findings.some((f) => f.severity !== 'positivo'),
        `Discipline ${disc.id} has score ${disc.score} < 100 without any non-positive finding`
      );
    }
  }

  // Information rate R = (H * N_tokens) / T_total must be dimensionally realistic (> 8 bits/s)
  assert.ok(
    heavyAudit.mathTelemetry.informationRateBitsPerSec > 8,
    `Expected realistic bits/s (>8), got ${heavyAudit.mathTelemetry.informationRateBitsPerSec}`
  );

  // 2. Zero rhetorical signal text must NOT falsely report Logos 100%
  const neutralSlides: SlideItem[] = [
    {
      id: 'n1',
      slideNumber: 1,
      kicker: 'NOTA',
      headline: 'Chuva fina cai devagar',
      body: 'Folhas verdes balançam perto da janela azul da sala.',
      visualPrompt: 'Soft rain on blue window glass minimal photography',
      designTip: 'Keep ample negative space.',
    },
  ];
  const neutralAudit = runMultidisciplinaryAudit({
    briefing: DEFAULT_BRIEFING,
    slides: neutralSlides,
    caption: '',
    typography: DEFAULT_TYPOGRAPHY_SETTINGS,
  });
  assert.equal(neutralAudit.rhetoricBalance.dominantAxis, 'Equilibrado');
  assert.equal(neutralAudit.rhetoricBalance.ethosPercent, 33);
  assert.equal(neutralAudit.rhetoricBalance.pathosPercent, 34);
  assert.equal(neutralAudit.rhetoricBalance.logosPercent, 33);
  const rhetDisc = neutralAudit.disciplines.find((d) => d.id === 'retorica_estrategia');
  assert.ok(rhetDisc?.findings.some((f) => f.id === 'rhet-low-density'));
});


