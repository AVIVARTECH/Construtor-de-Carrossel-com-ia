import {
  getPlatformSpec,
  getImageFormatSpec,
  type CarouselBriefing,
  type SlideItem,
} from './carouselLogic.ts';
import {
  sortSlideDecisions,
  type CarouselDecisionReport,
  type SlideSortMode,
} from './decisionLogic.ts';
import type {
  CarouselHeuristicAnalysis,
  CarouselQualityMeta,
  HookAlternative,
  ScannabilityStatus,
} from './editorialExcellence.ts';

export type AuditExportFormat = 'txt' | 'md' | 'html' | 'pdf' | 'png';

export interface AuditExportInput {
  report: CarouselDecisionReport | null;
  sortMode: SlideSortMode;
  briefing?: CarouselBriefing;
  slides?: SlideItem[];
  heuristics?: CarouselHeuristicAnalysis | null;
  qualityMeta?: CarouselQualityMeta | null;
  hookAlternatives?: HookAlternative[];
  generatedAt?: string;
}

export function escapeHtml(value: string | undefined | null): string {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes punctuation and strips non-Latin1 glyphs so jsPDF standard Helvetica
 * renders Brazilian Portuguese accents cleanly without garbled symbols.
 */
export function toPdfSafeText(value: string | undefined | null): string {
  if (!value) return '';
  return String(value)
    .replace(/[→➔➜]/g, '->')
    .replace(/[←]/g, '<-')
    .replace(/[·•▪▫]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
    .replace(/\s+\n/g, '\n')
    .trim();
}

export function getSortModeLabel(sortMode: SlideSortMode): string {
  switch (sortMode) {
    case 'score_asc':
      return 'Priorizar Melhorias (menor -> maior impacto)';
    case 'score_desc':
      return 'Mais Fortes Primeiro (maior -> menor impacto)';
    case 'original':
    default:
      return 'Ordem Original dos Slides (01 -> N)';
  }
}

export function getScannabilityLabel(status: ScannabilityStatus): string {
  switch (status) {
    case 'ideal':
      return 'Ideal para Mobile';
    case 'enxugar':
      return 'Enxugar Texto';
    case 'muito_curto':
    default:
      return 'Muito Curto';
  }
}

function formatProbPercent(prob: number): string {
  const clamped = Number.isFinite(prob) ? Math.max(0, Math.min(1, prob)) : 0;
  return `${Math.round(clamped * 100)}%`;
}

function formatDatePtBr(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('pt-BR');
  }
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildAuditExportFilename(
  theme: string | undefined | null,
  ext: AuditExportFormat
): string {
  const baseSlug = (theme || 'carrossel')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42)
    .replace(/-+$/g, '');
  return `auditoria-${baseSlug || 'carrossel'}.${ext}`;
}

function resolveProjectMeta(input: AuditExportInput) {
  const theme = input.briefing?.theme?.trim() || 'Carrossel Editorial';
  const profileHandle = input.briefing?.profileHandle?.trim() || '';
  const profileName = '';
  const platformName = input.briefing?.platform
    ? getPlatformSpec(input.briefing.platform).name
    : 'Multicanal';
  const formatSpec = input.briefing?.imageFormat
    ? getImageFormatSpec(input.briefing.imageFormat)
    : null;
  const formatName = formatSpec ? `${formatSpec.name} (${formatSpec.ratioLabel})` : 'Padrão';
  const slideCount =
    input.report?.slideScores.length || input.slides?.length || input.heuristics?.slides.length || 0;
  const dateLabel = formatDatePtBr(input.report?.evaluatedAt || input.generatedAt);
  const reportModeLabel = input.report
    ? 'Auditoria Calibrada Completa'
    : 'Raio-X Editorial Heurístico (Pré-Auditoria)';
  const sortLabel = getSortModeLabel(input.sortMode);
  const sortedSlides = input.report
    ? sortSlideDecisions(input.report.slideScores, input.sortMode)
    : [];
  const passedChecks = input.report
    ? input.report.checks.filter((c) => c.passed).length
    : 0;
  const nextAction =
    input.report?.categories.find((c) => c.id === 'recommended_next_action') || null;

  return {
    theme,
    profileName,
    profileHandle,
    platformName,
    formatName,
    slideCount,
    dateLabel,
    reportModeLabel,
    sortLabel,
    sortedSlides,
    passedChecks,
    nextAction,
  };
}

/**
 * 1. Plain Text (.txt) — optimized for WhatsApp, Slack, email, and quick clipboard sharing.
 */
export function buildAuditPlainText(input: AuditExportInput): string {
  const meta = resolveProjectMeta(input);
  const { report, heuristics, qualityMeta, hookAlternatives, slides } = input;
  const lines: string[] = [];

  lines.push('================================================================');
  lines.push('RELATÓRIO DE AUDITORIA, PONTUAÇÃO & ORDENAÇÃO DE SLIDES');
  lines.push('================================================================');
  lines.push(`Tipo: ${meta.reportModeLabel}`);
  lines.push(`Projeto / Tema: ${meta.theme}`);
  if (meta.profileName || meta.profileHandle) {
    lines.push(
      `Perfil: ${[meta.profileName, meta.profileHandle].filter(Boolean).join(' · ')}`
    );
  }
  lines.push(`Canal & Formato: ${meta.platformName} · ${meta.formatName}`);
  lines.push(`Slides Avaliados: ${meta.slideCount}`);
  lines.push(`Ordenação Aplicada: ${meta.sortLabel}`);
  lines.push(`Gerado em: ${meta.dateLabel}`);
  lines.push('');

  if (report) {
    lines.push('--- RESUMO EXECUTIVO CALIBRADO ---');
    lines.push(`• Índice Geral Calibrado: ${report.overallScorePercent}% (média de ${report.rubrics.length} rubricas)`);
    lines.push(`• Verificações Aprovadas: ${meta.passedChecks}/${report.checks.length}`);
    if (meta.nextAction) {
      lines.push(
        `• Próxima Ação Prioritária: ${meta.nextAction.selectedLabel} (Confiança ${formatProbPercent(
          meta.nextAction.confidence
        )})`
      );
    }
    if (qualityMeta && qualityMeta.finalScorePercent !== null) {
      const evolution =
        qualityMeta.upgradedFromDraft && qualityMeta.initialScorePercent !== null
          ? `evoluiu de ${qualityMeta.initialScorePercent}% para ${qualityMeta.finalScorePercent}%`
          : `validado em ${qualityMeta.finalScorePercent}%`;
      lines.push(
        `• Orquestração Nível 100: ${qualityMeta.passesExecuted} ciclo(s) — ${evolution}`
      );
    }
    if (report.voiceSummary) {
      lines.push('');
      lines.push(`Diagnóstico Resumido: ${report.voiceSummary}`);
    }
    lines.push('');
  }

  if (heuristics) {
    lines.push('--- RAIO-X EDITORIAL & ESCANEABILIDADE MOBILE ---');
    lines.push(`• Nota Heurística Instantânea: ${heuristics.scoreEstimate}/100`);
    lines.push(`• Média de Palavras por Slide: ${heuristics.avgBodyWords}`);
    lines.push(
      `• Clichês Detectados: ${
        heuristics.clicheCount === 0 ? 'Zero clichês' : `${heuristics.clicheCount} clichê(s)`
      }`
    );
    lines.push(
      `• Coerência Numérica da Promessa: ${
        heuristics.hasPromiseMismatch ? 'Ajustar coerência numérica' : 'Promessa coerente'
      }`
    );
    if (heuristics.priorityFixes.length > 0) {
      lines.push('Ajustes Prioritários Detectados:');
      heuristics.priorityFixes.forEach((fix, idx) => {
        lines.push(`  ${idx + 1}. ${fix}`);
      });
    }
    lines.push('');
  }

  if (report) {
    lines.push('--- VERIFICAÇÕES DE PUBLICAÇÃO (SIM / NÃO) ---');
    for (const check of report.checks) {
      const pct = Math.round(check.yesProbability * 100);
      const target = Math.round(check.threshold * 100);
      const status = check.passed ? '[APROVADO]' : '[AJUSTAR]';
      lines.push(
        `${status} ${check.label} — ${pct}% (Meta ${target}% · Conf. ${formatProbPercent(
          check.confidence
        )})`
      );
      lines.push(`   ${check.description}`);
    }
    lines.push('');

    lines.push('--- RUBRICAS DE QUALIDADE EDITORIAL (0.00 - 4.00) ---');
    for (const rubric of report.rubrics) {
      lines.push(
        `• ${rubric.label}: ${rubric.score.toFixed(2)}/${rubric.maxScore.toFixed(2)} (${
          rubric.normalizedPercent
        }% · ${rubric.topLabel} · Conf. ${formatProbPercent(rubric.confidence)})`
      );
      lines.push(`   ${rubric.description}`);
    }
    lines.push('');

    lines.push('--- CLASSIFICAÇÃO & ROTEAMENTO ESTRATÉGICO ---');
    for (const cat of report.categories) {
      const topAlts = cat.probabilities
        .slice(0, 3)
        .map((opt) => `${opt.label} (${Math.round(opt.probability * 100)}%)`)
        .join(' | ');
      lines.push(
        `• ${cat.label}: ${cat.selectedLabel} (Conf. ${formatProbPercent(cat.confidence)})`
      );
      if (topAlts) {
        lines.push(`   Distribuição: ${topAlts}`);
      }
    }
    lines.push('');

    lines.push(`--- RANKING & ORDENAÇÃO POR SLIDE (${meta.sortLabel}) ---`);
    meta.sortedSlides.forEach((item, idx) => {
      const slideNum = String(item.slideNumber).padStart(2, '0');
      lines.push(
        `${idx + 1}. Slide ${slideNum} | ${item.impactPercent}% (${item.impactScore.toFixed(
          2
        )}/${item.maxImpactScore.toFixed(2)}) | ${item.impactLabel} | Papel: ${item.roleLabel}`
      );
      lines.push(`   Título: ${item.headline}`);
    });
    lines.push('');
  } else if (heuristics && heuristics.slides.length > 0) {
    lines.push('--- DIAGNÓSTICO HEURÍSTICO POR SLIDE ---');
    heuristics.slides.forEach((diag) => {
      const matchingSlide = slides?.find((s) => s.slideNumber === diag.slideNumber);
      const slideNum = String(diag.slideNumber).padStart(2, '0');
      lines.push(
        `• Slide ${slideNum} | ${getScannabilityLabel(diag.scannabilityStatus)} | ${
          diag.headlineWords
        } pal. título, ${diag.bodyWords} pal. apoio (~${diag.readingSeconds}s)`
      );
      if (matchingSlide?.headline) {
        lines.push(`   Título: ${matchingSlide.headline}`);
      }
      if (diag.issues.length > 0) {
        lines.push(`   Observações: ${diag.issues.join(' ; ')}`);
      }
    });
    lines.push('');
  }

  if (hookAlternatives && hookAlternatives.length > 0) {
    lines.push('--- TORNEIO DE GANCHOS DA CAPA (SLIDE 01) ---');
    hookAlternatives.slice(0, 3).forEach((hook, idx) => {
      lines.push(`${idx + 1}. [${hook.angle}] ${hook.headline}`);
      lines.push(`   ${hook.body}`);
    });
    lines.push('');
  }

  lines.push('================================================================');
  return lines.join('\n');
}

/**
 * 2. Markdown (.md) — clean headings, checklists, and tables for Notion, GitHub, Obsidian & Docs.
 */
export function buildAuditMarkdown(input: AuditExportInput): string {
  const meta = resolveProjectMeta(input);
  const { report, heuristics, qualityMeta, hookAlternatives, slides } = input;
  const lines: string[] = [];

  const mdSafe = (text: string) => String(text || '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');

  lines.push(`# Relatório de Auditoria, Pontuação & Ordenação de Slides`);
  lines.push('');
  lines.push(`> **Modo:** ${meta.reportModeLabel} · **Gerado em:** ${meta.dateLabel}`);
  lines.push('');
  lines.push('| Campo | Detalhe |');
  lines.push('| :--- | :--- |');
  lines.push(`| **Tema / Projeto** | ${mdSafe(meta.theme)} |`);
  if (meta.profileName || meta.profileHandle) {
    lines.push(
      `| **Perfil** | ${mdSafe([meta.profileName, meta.profileHandle].filter(Boolean).join(' · '))} |`
    );
  }
  lines.push(`| **Canal & Formato** | ${mdSafe(meta.platformName)} · ${mdSafe(meta.formatName)} |`);
  lines.push(`| **Total de Slides** | ${meta.slideCount} |`);
  lines.push(`| **Ordenação Ativa** | ${mdSafe(meta.sortLabel)} |`);
  lines.push('');

  if (report) {
    lines.push('## Resumo Executivo Calibrado');
    lines.push('');
    lines.push('| Indicador | Resultado |');
    lines.push('| :--- | :--- |');
    lines.push(
      `| **Índice Geral Calibrado** | **${report.overallScorePercent}%** (média de ${report.rubrics.length} rubricas) |`
    );
    lines.push(
      `| **Verificações Aprovadas** | **${meta.passedChecks}/${report.checks.length}** critérios editoriais |`
    );
    if (meta.nextAction) {
      lines.push(
        `| **Próxima Ação Prioritária** | **${mdSafe(meta.nextAction.selectedLabel)}** (Confiança ${formatProbPercent(
          meta.nextAction.confidence
        )}) |`
      );
    }
    if (qualityMeta && qualityMeta.finalScorePercent !== null) {
      const evo =
        qualityMeta.upgradedFromDraft && qualityMeta.initialScorePercent !== null
          ? `${qualityMeta.initialScorePercent}% → ${qualityMeta.finalScorePercent}%`
          : `${qualityMeta.finalScorePercent}%`;
      lines.push(
        `| **Orquestração Nível 100** | ${qualityMeta.passesExecuted} ciclo(s) (${evo}) |`
      );
    }
    lines.push('');
    if (report.voiceSummary) {
      lines.push(`> **Diagnóstico Resumido:** ${report.voiceSummary}`);
      lines.push('');
    }
  }

  if (heuristics) {
    lines.push('## Raio-X Editorial & Escaneabilidade Mobile');
    lines.push('');
    lines.push(
      `- **Heurística Instantânea:** \`${heuristics.scoreEstimate}/100\``
    );
    lines.push(`- **Média de Palavras por Slide:** ${heuristics.avgBodyWords}`);
    lines.push(
      `- **Clichês:** ${
        heuristics.clicheCount === 0 ? 'Zero clichês' : `${heuristics.clicheCount} clichê(s)`
      }`
    );
    lines.push(
      `- **Coerência Numérica:** ${
        heuristics.hasPromiseMismatch ? 'Ajustar coerência numérica' : 'Promessa coerente'
      }`
    );
    if (heuristics.priorityFixes.length > 0) {
      lines.push('');
      lines.push('### Ajustes Prioritários');
      heuristics.priorityFixes.forEach((fix) => {
        lines.push(`- [ ] ${fix}`);
      });
    }
    lines.push('');
  }

  if (report) {
    lines.push('## Verificações de Publicação (Sim / Não)');
    lines.push('');
    for (const check of report.checks) {
      const pct = Math.round(check.yesProbability * 100);
      const target = Math.round(check.threshold * 100);
      const box = check.passed ? '[x]' : '[ ]';
      const status = check.passed ? 'Aprovado' : 'Ajustar';
      lines.push(
        `- ${box} **${check.label}** — **${status} (${pct}%)** · Meta ${target}% · Confiança ${formatProbPercent(
          check.confidence
        )}`
      );
      lines.push(`  _${check.description}_`);
    }
    lines.push('');

    lines.push('## Rubricas de Qualidade Editorial');
    lines.push('');
    lines.push('| Rubrica | Nota | Percentual | Nível | Confiança |');
    lines.push('| :--- | :---: | :---: | :---: | :---: |');
    for (const rubric of report.rubrics) {
      lines.push(
        `| **${mdSafe(rubric.label)}** | ${rubric.score.toFixed(2)}/${rubric.maxScore.toFixed(
          2
        )} | **${rubric.normalizedPercent}%** | ${mdSafe(rubric.topLabel)} | ${formatProbPercent(
          rubric.confidence
        )} |`
      );
    }
    lines.push('');

    lines.push('## Classificação & Roteamento Estratégico');
    lines.push('');
    for (const cat of report.categories) {
      const alts = cat.probabilities
        .slice(0, 3)
        .map((opt) => `${opt.label}: ${Math.round(opt.probability * 100)}%`)
        .join(' · ');
      lines.push(
        `- **${cat.label}:** **${cat.selectedLabel}** _(Confiança ${formatProbPercent(
          cat.confidence
        )})_`
      );
      if (alts) {
        lines.push(`  - Distribuição: ${alts}`);
      }
    }
    lines.push('');

    lines.push(`## Ranking & Ordenação por Slide`);
    lines.push('');
    lines.push(`_Ordenação aplicada: **${meta.sortLabel}**_`);
    lines.push('');
    lines.push('| Pos. | Slide | Papel Editorial | Classificação | Nota | Impacto | Título |');
    lines.push('| :---: | :---: | :--- | :---: | :---: | :---: | :--- |');
    meta.sortedSlides.forEach((item, idx) => {
      const slideNum = String(item.slideNumber).padStart(2, '0');
      lines.push(
        `| #${idx + 1} | **Slide ${slideNum}** | ${mdSafe(item.roleLabel)} | ${mdSafe(
          item.impactLabel
        )} | ${item.impactScore.toFixed(2)}/${item.maxImpactScore.toFixed(2)} | **${
          item.impactPercent
        }%** | ${mdSafe(item.headline)} |`
      );
    });
    lines.push('');
  } else if (heuristics && heuristics.slides.length > 0) {
    lines.push('## Diagnóstico Heurístico por Slide');
    lines.push('');
    lines.push('| Slide | Escaneabilidade | Palavras (Título/Apoio) | Leitura | Título |');
    lines.push('| :---: | :---: | :---: | :---: | :--- |');
    heuristics.slides.forEach((diag) => {
      const matchingSlide = slides?.find((s) => s.slideNumber === diag.slideNumber);
      const slideNum = String(diag.slideNumber).padStart(2, '0');
      lines.push(
        `| **Slide ${slideNum}** | ${mdSafe(getScannabilityLabel(diag.scannabilityStatus))} | ${
          diag.headlineWords
        } / ${diag.bodyWords} | ~${diag.readingSeconds}s | ${mdSafe(
          matchingSlide?.headline || '-'
        )} |`
      );
    });
    lines.push('');
  }

  if (hookAlternatives && hookAlternatives.length > 0) {
    lines.push('## Torneio de Ganchos da Capa (Slide 01)');
    lines.push('');
    hookAlternatives.slice(0, 3).forEach((hook, idx) => {
      lines.push(`### ${idx + 1}. ${hook.angle}`);
      lines.push(`- **Título:** ${hook.headline}`);
      lines.push(`- **Apoio:** ${hook.body}`);
      lines.push('');
    });
  }

  return lines.join('\n');
}

/**
 * 3. Standalone Executive HTML (.html) — self-contained, XSS-safe, responsive & print-ready.
 */
export function buildAuditHtmlDocument(input: AuditExportInput): string {
  const meta = resolveProjectMeta(input);
  const { report, heuristics, qualityMeta, hookAlternatives, slides } = input;

  const barTone = (pct: number) =>
    pct >= 75 ? '#34d399' : pct >= 50 ? '#fbbf24' : '#fb7185';

  const checksHtml = report
    ? report.checks
        .map((check) => {
          const pct = Math.round(check.yesProbability * 100);
          const target = Math.round(check.threshold * 100);
          const tone = check.passed ? '#34d399' : '#fbbf24';
          const badgeBg = check.passed ? 'rgba(16,185,129,0.14)' : 'rgba(251,191,36,0.14)';
          const status = check.passed ? 'Aprovado' : 'Ajustar';
          return `
            <div class="row-item">
              <div class="row-head">
                <div>
                  <div class="item-title">${escapeHtml(check.label)}</div>
                  <div class="item-desc">${escapeHtml(check.description)}</div>
                </div>
                <div class="item-metric">
                  <span class="status-tag" style="color:${tone};background:${badgeBg};border-color:${tone}55;">
                    ${status} · ${pct}%
                  </span>
                  <div class="meta-sub">Meta ${target}% · Conf. ${formatProbPercent(check.confidence)}</div>
                </div>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.min(100, pct))}%;background:${tone};"></div></div>
            </div>`;
        })
        .join('')
    : '';

  const rubricsHtml = report
    ? report.rubrics
        .map((rubric) => {
          const tone = barTone(rubric.normalizedPercent);
          return `
            <div class="row-item">
              <div class="row-head">
                <div>
                  <div class="item-title">${escapeHtml(rubric.label)}</div>
                  <div class="item-desc">${escapeHtml(rubric.description)}</div>
                </div>
                <div class="item-metric">
                  <div class="score-num" style="color:${tone};">${rubric.score.toFixed(2)}/${rubric.maxScore.toFixed(2)} · ${rubric.normalizedPercent}%</div>
                  <div class="meta-sub">${escapeHtml(rubric.topLabel)} · Conf. ${formatProbPercent(rubric.confidence)}</div>
                </div>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, rubric.normalizedPercent)}%;background:${tone};"></div></div>
            </div>`;
        })
        .join('')
    : '';

  const categoriesHtml = report
    ? report.categories
        .map((cat) => {
          const probsHtml = cat.probabilities
            .slice(0, 3)
            .map((opt) => {
              const pct = Math.round(opt.probability * 100);
              return `
                <div class="prob-line">
                  <div class="prob-label">
                    <span>${escapeHtml(opt.label)}</span>
                    <span class="mono">${pct}%</span>
                  </div>
                  <div class="bar-track thin"><div class="bar-fill" style="width:${Math.max(2, pct)}%;background:#fbbf24;"></div></div>
                </div>`;
            })
            .join('');
          return `
            <div class="sub-card">
              <div class="kpi-label">${escapeHtml(cat.label)}</div>
              <div class="cat-selected">${escapeHtml(cat.selectedLabel)}</div>
              <div class="cat-conf">Confiança ${formatProbPercent(cat.confidence)}</div>
              <div class="prob-list">${probsHtml}</div>
            </div>`;
        })
        .join('')
    : '';

  const rankedSlidesRowsHtml = report
    ? meta.sortedSlides
        .map((item, idx) => {
          const tone = barTone(item.impactPercent);
          return `
            <tr>
              <td class="mono muted">#${idx + 1}</td>
              <td class="mono accent">Slide ${String(item.slideNumber).padStart(2, '0')}</td>
              <td>${escapeHtml(item.roleLabel)}</td>
              <td><span class="impact-label" style="color:${tone};">${escapeHtml(item.impactLabel)}</span></td>
              <td class="headline-cell">${escapeHtml(item.headline)}</td>
              <td class="score-cell">
                <div class="mono" style="color:${tone};font-weight:700;">${item.impactPercent}% <span class="muted">(${item.impactScore.toFixed(2)}/${item.maxImpactScore.toFixed(2)})</span></div>
                <div class="bar-track thin"><div class="bar-fill" style="width:${Math.max(4, item.impactPercent)}%;background:${tone};"></div></div>
              </td>
            </tr>`;
        })
        .join('')
    : heuristics
    ? heuristics.slides
        .map((diag, idx) => {
          const matchingSlide = slides?.find((s) => s.slideNumber === diag.slideNumber);
          const tone =
            diag.scannabilityStatus === 'ideal'
              ? '#34d399'
              : diag.scannabilityStatus === 'enxugar'
              ? '#fbbf24'
              : '#fb7185';
          return `
            <tr>
              <td class="mono muted">#${idx + 1}</td>
              <td class="mono accent">Slide ${String(diag.slideNumber).padStart(2, '0')}</td>
              <td><span style="color:${tone};font-weight:600;">${escapeHtml(
                getScannabilityLabel(diag.scannabilityStatus)
              )}</span></td>
              <td class="mono">${diag.headlineWords}t / ${diag.bodyWords}a</td>
              <td class="headline-cell">${escapeHtml(matchingSlide?.headline || '-')}</td>
              <td class="mono muted">~${diag.readingSeconds}s</td>
            </tr>`;
        })
        .join('')
    : '';

  const hooksHtml =
    hookAlternatives && hookAlternatives.length > 0
      ? `
        <section class="card">
          <h2>Torneio de Ganchos da Capa (Slide 01)</h2>
          <div class="grid-3">
            ${hookAlternatives
              .slice(0, 3)
              .map(
                (hook) => `
              <div class="sub-card">
                <div class="hook-angle">${escapeHtml(hook.angle)}</div>
                <div class="item-title" style="margin-top:6px;">${escapeHtml(hook.headline)}</div>
                <div class="item-desc" style="margin-top:6px;">${escapeHtml(hook.body)}</div>
              </div>`
              )
              .join('')}
          </div>
        </section>`
      : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Auditoria Editorial — ${escapeHtml(meta.theme)}</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #020617;
      --surface: #0f172a;
      --surface-2: #111c34;
      --border: #1e293b;
      --text: #f8fafc;
      --muted: #94a3b8;
      --amber: #fbbf24;
      --emerald: #34d399;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      padding: 24px 16px 48px;
    }
    .container { max-width: 1040px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .hero {
      background: linear-gradient(135deg, #0f172a 0%, #172554 100%);
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 24px;
    }
    .eyebrow {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--amber);
      margin-bottom: 6px;
    }
    h1 { margin: 0 0 8px; font-size: 24px; line-height: 1.25; }
    h2 { margin: 0 0 14px; font-size: 15px; font-weight: 700; color: var(--text); letter-spacing: 0.01em; }
    .meta-row { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12px; color: #cbd5e1; margin-top: 10px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 20px;
    }
    .sub-card {
      background: #020617;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
    }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 18px; }
    .kpi-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-value { font-size: 28px; font-weight: 800; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .kpi-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .accent { color: var(--amber); }
    .emerald { color: var(--emerald); }
    .muted { color: var(--muted); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
    .row-item { padding: 12px 0; border-bottom: 1px solid rgba(30,41,59,0.75); }
    .row-item:first-of-type { padding-top: 0; }
    .row-item:last-of-type { padding-bottom: 0; border-bottom: none; }
    .row-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 8px; }
    .item-title { font-size: 13px; font-weight: 600; color: var(--text); }
    .item-desc { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .item-metric { text-align: right; flex-shrink: 0; }
    .status-tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      border: 1px solid transparent;
    }
    .score-num { font-size: 13px; font-weight: 700; font-family: ui-monospace, monospace; }
    .meta-sub { font-size: 11px; color: var(--muted); margin-top: 3px; }
    .bar-track { height: 7px; width: 100%; background: #020617; border-radius: 999px; overflow: hidden; }
    .bar-track.thin { height: 5px; margin-top: 4px; }
    .bar-fill { height: 100%; border-radius: 999px; }
    .cat-selected { font-size: 15px; font-weight: 700; margin-top: 4px; }
    .cat-conf { font-size: 12px; color: var(--amber); margin-top: 2px; font-family: ui-monospace, monospace; }
    .prob-list { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; }
    .prob-label { display: flex; justify-content: space-between; font-size: 11px; color: #cbd5e1; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th {
      text-align: left;
      padding: 10px 8px;
      border-bottom: 1px solid #334155;
      color: var(--muted);
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    td { padding: 11px 8px; border-bottom: 1px solid rgba(30,41,59,0.75); vertical-align: middle; }
    .headline-cell { max-width: 340px; color: #e2e8f0; }
    .score-cell { min-width: 150px; }
    .impact-label { font-weight: 700; font-size: 12px; }
    .hook-angle { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--amber); }
    .callout {
      background: rgba(16,185,129,0.1);
      border: 1px solid rgba(16,185,129,0.35);
      border-radius: 12px;
      padding: 14px 16px;
      font-size: 13px;
      color: #d1fae5;
    }
    .fix-list { margin: 10px 0 0; padding-left: 18px; color: #fde68a; font-size: 12.5px; }
    .footer { text-align: center; font-size: 11px; color: var(--muted); padding-top: 8px; }
    @media print {
      body { background: #ffffff; color: #0f172a; padding: 0; }
      .hero, .card, .sub-card { background: #ffffff; border-color: #cbd5e1; color: #0f172a; }
      .item-title, .cat-selected, .headline-cell, h1, h2 { color: #0f172a; }
      .item-desc, .kpi-label, .kpi-sub, .meta-sub, .muted, .meta-row { color: #475569; }
      .bar-track { background: #e2e8f0; }
      .callout { background: #ecfdf5; color: #065f46; border-color: #6ee7b7; }
    }
  </style>
</head>
<body>
  <main class="container">
    <header class="hero">
      <div class="eyebrow">${escapeHtml(meta.reportModeLabel)}</div>
      <h1>${escapeHtml(meta.theme)}</h1>
      <div class="meta-row">
        ${
          meta.profileName || meta.profileHandle
            ? `<span><strong>Perfil:</strong> ${escapeHtml(
                [meta.profileName, meta.profileHandle].filter(Boolean).join(' · ')
              )}</span>`
            : ''
        }
        <span><strong>Canal:</strong> ${escapeHtml(meta.platformName)}</span>
        <span><strong>Formato:</strong> ${escapeHtml(meta.formatName)}</span>
        <span><strong>Slides:</strong> ${meta.slideCount}</span>
        <span><strong>Ordenação:</strong> ${escapeHtml(meta.sortLabel)}</span>
        <span><strong>Data:</strong> ${escapeHtml(meta.dateLabel)}</span>
      </div>
    </header>

    ${
      report
        ? `<section class="grid-3">
      <div class="card">
        <div class="kpi-label">Índice Geral Calibrado</div>
        <div class="kpi-value accent">${report.overallScorePercent}%</div>
        <div class="kpi-sub">Média de ${report.rubrics.length} rubricas editoriais</div>
      </div>
      <div class="card">
        <div class="kpi-label">Verificações Aprovadas</div>
        <div class="kpi-value emerald">${meta.passedChecks}/${report.checks.length}</div>
        <div class="kpi-sub">Critérios Sim / Não de publicação</div>
      </div>
      <div class="card">
        <div class="kpi-label">Próxima Ação Prioritária</div>
        <div class="cat-selected" style="margin-top:8px;">${escapeHtml(
          meta.nextAction ? meta.nextAction.selectedLabel : 'Revisar Slides'
        )}</div>
        <div class="kpi-sub">${
          meta.nextAction
            ? `Confiança ${formatProbPercent(meta.nextAction.confidence)}`
            : 'Diagnóstico editorial'
        }</div>
      </div>
    </section>`
        : ''
    }

    ${
      qualityMeta && qualityMeta.finalScorePercent !== null
        ? `<div class="callout">
      <strong>Orquestração Nível 100 · ${qualityMeta.passesExecuted} ${
            qualityMeta.passesExecuted === 1 ? 'ciclo calibrado' : 'ciclos autoauditados'
          }:</strong>
      ${
        qualityMeta.upgradedFromDraft && qualityMeta.initialScorePercent !== null
          ? `Refinamento automático elevou a nota de ${qualityMeta.initialScorePercent}% para ${qualityMeta.finalScorePercent}%.`
          : `Carrossel validado em ${qualityMeta.finalScorePercent}% de excelência calibrada.`
      }
    </div>`
        : ''
    }

    ${
      report?.voiceSummary
        ? `<section class="card">
      <h2>Diagnóstico Executivo</h2>
      <p style="margin:0;font-size:13.5px;color:#e2e8f0;">${escapeHtml(report.voiceSummary)}</p>
    </section>`
        : ''
    }

    ${
      heuristics
        ? `<section class="card">
      <h2>Raio-X Editorial &amp; Escaneabilidade Mobile</h2>
      <div class="grid-3">
        <div class="sub-card">
          <div class="kpi-label">Nota Heurística</div>
          <div class="kpi-value" style="font-size:22px;color:${barTone(heuristics.scoreEstimate)};">${
            heuristics.scoreEstimate
          }/100</div>
        </div>
        <div class="sub-card">
          <div class="kpi-label">Média de Palavras/Slide</div>
          <div class="kpi-value" style="font-size:22px;">${heuristics.avgBodyWords}</div>
        </div>
        <div class="sub-card">
          <div class="kpi-label">Clichês &amp; Promessa</div>
          <div class="item-title" style="margin-top:8px;">${
            heuristics.clicheCount === 0
              ? 'Zero clichês'
              : `${heuristics.clicheCount} clichê(s)`
          }</div>
          <div class="item-desc">${
            heuristics.hasPromiseMismatch ? 'Ajustar coerência numérica' : 'Promessa coerente'
          }</div>
        </div>
      </div>
      ${
        heuristics.priorityFixes.length > 0
          ? `<ul class="fix-list">${heuristics.priorityFixes
              .map((fix) => `<li>${escapeHtml(fix)}</li>`)
              .join('')}</ul>`
          : ''
      }
    </section>`
        : ''
    }

    ${
      report
        ? `<section class="grid-2">
      <div class="card">
        <h2>Verificações de Publicação (Sim / Não)</h2>
        ${checksHtml}
      </div>
      <div class="card">
        <h2>Rubricas de Qualidade Editorial</h2>
        ${rubricsHtml}
      </div>
    </section>

    <section class="card">
      <h2>Classificação &amp; Roteamento Estratégico</h2>
      <div class="grid-3">${categoriesHtml}</div>
    </section>`
        : ''
    }

    ${
      rankedSlidesRowsHtml
        ? `<section class="card">
      <h2>${report ? 'Ranking &amp; Ordenação por Slide' : 'Diagnóstico Heurístico por Slide'}</h2>
      <div class="kpi-sub" style="margin:-8px 0 14px;">Ordenação ativa: <strong>${escapeHtml(
        meta.sortLabel
      )}</strong></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pos.</th>
              <th>Slide</th>
              <th>${report ? 'Papel Editorial' : 'Escaneabilidade'}</th>
              <th>${report ? 'Status' : 'Palavras'}</th>
              <th>Título do Slide</th>
              <th>${report ? 'Pontuação &amp; Impacto' : 'Leitura'}</th>
            </tr>
          </thead>
          <tbody>
            ${rankedSlidesRowsHtml}
          </tbody>
        </table>
      </div>
    </section>`
        : ''
    }

    ${hooksHtml}

    <footer class="footer">
      Relatório exportado em ${escapeHtml(meta.dateLabel)} · Pronto para compartilhar, arquivar ou imprimir (Ctrl+P).
    </footer>
  </main>
</body>
</html>`;
}

/**
 * 4. Multi-page PDF (.pdf) — generated client-side via jsPDF with clean layout & pagination.
 */
export async function generateAuditPdfBlob(input: AuditExportInput): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const meta = resolveProjectMeta(input);
  const { report, heuristics, qualityMeta, hookAlternatives, slides } = input;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(toPdfSafeText(title), margin, y);
    y += 2;
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(251, 191, 36);
  doc.text(toPdfSafeText(meta.reportModeLabel.toUpperCase()), margin + 5, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(248, 250, 252);
  const titleLines = doc.splitTextToSize(toPdfSafeText(meta.theme), contentWidth - 10).slice(0, 2);
  doc.text(titleLines, margin + 5, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const metaLine1 = [
    meta.profileHandle || meta.profileName ? `Perfil: ${meta.profileHandle || meta.profileName}` : '',
    `Canal: ${meta.platformName}`,
    `Slides: ${meta.slideCount}`,
    `Data: ${meta.dateLabel}`,
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.text(toPdfSafeText(metaLine1), margin + 5, y + 25.5);
  doc.text(toPdfSafeText(`Ordenação ativa: ${meta.sortLabel}`), margin + 5, y + 30.5);
  y += 40;

  // KPI Cards
  if (report) {
    ensureSpace(24);
    const boxW = (contentWidth - 6) / 3;
    const kpis = [
      {
        label: 'ÍNDICE GERAL CALIBRADO',
        value: `${report.overallScorePercent}%`,
        sub: `Média de ${report.rubrics.length} rubricas`,
      },
      {
        label: 'VERIFICAÇÕES APROVADAS',
        value: `${meta.passedChecks}/${report.checks.length}`,
        sub: 'Critérios Sim / Não',
      },
      {
        label: 'PRÓXIMA AÇÃO PRIORITÁRIA',
        value: meta.nextAction ? meta.nextAction.selectedLabel : 'Revisar Slides',
        sub: meta.nextAction
          ? `Confiança ${formatProbPercent(meta.nextAction.confidence)}`
          : 'Diagnóstico',
      },
    ];

    kpis.forEach((kpi, idx) => {
      const bx = margin + idx * (boxW + 3);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.roundedRect(bx, y, boxW, 20, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(toPdfSafeText(kpi.label), bx + 3, y + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(idx === 2 ? 9.5 : 14);
      doc.setTextColor(15, 23, 42);
      const valText = doc.splitTextToSize(toPdfSafeText(kpi.value), boxW - 6)[0] || '';
      doc.text(valText, bx + 3, y + 12.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(toPdfSafeText(kpi.sub), bx + 3, y + 17.5);
    });
    y += 26;

    if (qualityMeta && qualityMeta.finalScorePercent !== null) {
      ensureSpace(12);
      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(110, 231, 183);
      doc.roundedRect(margin, y, contentWidth, 9, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(6, 95, 70);
      const evoText =
        qualityMeta.upgradedFromDraft && qualityMeta.initialScorePercent !== null
          ? `Orquestração Nível 100 (${qualityMeta.passesExecuted} ciclos): nota elevada de ${qualityMeta.initialScorePercent}% para ${qualityMeta.finalScorePercent}%.`
          : `Orquestração Nível 100 (${qualityMeta.passesExecuted} ciclos): validado em ${qualityMeta.finalScorePercent}%.`;
      doc.text(toPdfSafeText(evoText), margin + 3, y + 5.8);
      y += 13;
    }

    if (report.voiceSummary) {
      drawSectionTitle('Diagnóstico Executivo');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const summaryLines = doc.splitTextToSize(toPdfSafeText(report.voiceSummary), contentWidth);
      ensureSpace(summaryLines.length * 4.5 + 4);
      doc.text(summaryLines, margin, y);
      y += summaryLines.length * 4.5 + 4;
    }
  }

  // Live Heuristics
  if (heuristics) {
    drawSectionTitle('Raio-X Editorial & Escaneabilidade Mobile');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    const hLine = `Nota Heurística: ${heuristics.scoreEstimate}/100  |  Média: ${
      heuristics.avgBodyWords
    } palavras/slide  |  Clichês: ${heuristics.clicheCount}  |  Promessa: ${
      heuristics.hasPromiseMismatch ? 'Ajustar coerência numérica' : 'Coerente'
    }`;
    doc.text(toPdfSafeText(hLine), margin, y);
    y += 5.5;

    if (heuristics.priorityFixes.length > 0) {
      for (const fix of heuristics.priorityFixes.slice(0, 4)) {
        const fixLines = doc.splitTextToSize(toPdfSafeText(`- ${fix}`), contentWidth - 4);
        ensureSpace(fixLines.length * 4.2 + 2);
        doc.setFontSize(8.5);
        doc.setTextColor(146, 64, 14);
        doc.text(fixLines, margin + 2, y);
        y += fixLines.length * 4.2 + 1;
      }
    }
    y += 3;
  }

  // Yes/No Checks
  if (report) {
    drawSectionTitle('Verificações de Publicação (Sim / Não)');
    for (const check of report.checks) {
      ensureSpace(12);
      const pct = Math.round(check.yesProbability * 100);
      const target = Math.round(check.threshold * 100);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(toPdfSafeText(check.label), margin, y);

      doc.setTextColor(check.passed ? 5 : 180, check.passed ? 150 : 83, check.passed ? 105 : 9);
      const statusText = `${check.passed ? 'APROVADO' : 'AJUSTAR'} (${pct}% | meta ${target}%)`;
      doc.text(toPdfSafeText(statusText), margin + contentWidth, y, { align: 'right' });

      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      const descLine = doc.splitTextToSize(toPdfSafeText(check.description), contentWidth)[0] || '';
      doc.text(descLine, margin, y);
      y += 5.5;
    }
    y += 2;

    // Rubrics
    drawSectionTitle('Rubricas de Qualidade Editorial (0.00 - 4.00)');
    for (const rubric of report.rubrics) {
      ensureSpace(13);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(toPdfSafeText(rubric.label), margin, y);

      doc.setTextColor(180, 83, 9);
      doc.text(
        toPdfSafeText(
          `${rubric.score.toFixed(2)}/${rubric.maxScore.toFixed(2)} (${rubric.normalizedPercent}% - ${rubric.topLabel})`
        ),
        margin + contentWidth,
        y,
        { align: 'right' }
      );
      y += 2.2;

      // Progress bar
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, 2.2, 1, 1, 'F');
      if (rubric.normalizedPercent >= 75) doc.setFillColor(16, 185, 129);
      else if (rubric.normalizedPercent >= 50) doc.setFillColor(245, 158, 11);
      else doc.setFillColor(244, 63, 94);
      doc.roundedRect(
        margin,
        y,
        Math.max(4, (contentWidth * rubric.normalizedPercent) / 100),
        2.2,
        1,
        1,
        'F'
      );
      y += 6.5;
    }
    y += 2;

    // Strategic Routing
    drawSectionTitle('Classificação & Roteamento Estratégico');
    for (const cat of report.categories) {
      ensureSpace(10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(toPdfSafeText(`${cat.label}: ${cat.selectedLabel}`), margin, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        toPdfSafeText(`Confiança ${formatProbPercent(cat.confidence)}`),
        margin + contentWidth,
        y,
        { align: 'right' }
      );
      y += 5.5;
    }
    y += 2;

    // Ranked Slides Table
    drawSectionTitle(`Ranking & Ordenação por Slide (${meta.sortLabel})`);
    meta.sortedSlides.forEach((item, idx) => {
      const headlineLines = doc
        .splitTextToSize(toPdfSafeText(item.headline), contentWidth - 42)
        .slice(0, 2);
      const rowHeight = Math.max(11, headlineLines.length * 4 + 6);
      ensureSpace(rowHeight + 2);

      doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 252 : 255);
      doc.rect(margin, y - 3.5, contentWidth, rowHeight, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        toPdfSafeText(
          `#${idx + 1}  Slide ${String(item.slideNumber).padStart(2, '0')}  |  ${item.roleLabel}  |  ${item.impactLabel}`
        ),
        margin + 2,
        y
      );

      if (item.impactPercent >= 75) doc.setTextColor(5, 150, 105);
      else if (item.impactPercent >= 50) doc.setTextColor(180, 83, 9);
      else doc.setTextColor(225, 29, 72);
      doc.text(
        toPdfSafeText(
          `${item.impactPercent}% (${item.impactScore.toFixed(2)}/${item.maxImpactScore.toFixed(2)})`
        ),
        margin + contentWidth - 2,
        y,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(headlineLines, margin + 2, y + 4.2);

      y += rowHeight + 1;
    });
  } else if (heuristics && heuristics.slides.length > 0) {
    drawSectionTitle('Diagnóstico Heurístico por Slide');
    heuristics.slides.forEach((diag) => {
      ensureSpace(10);
      const matchingSlide = slides?.find((s) => s.slideNumber === diag.slideNumber);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        toPdfSafeText(
          `Slide ${String(diag.slideNumber).padStart(2, '0')} - ${getScannabilityLabel(
            diag.scannabilityStatus
          )} (${diag.headlineWords}t / ${diag.bodyWords}a, ~${diag.readingSeconds}s)`
        ),
        margin,
        y
      );
      y += 4;
      if (matchingSlide?.headline) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(
          doc.splitTextToSize(toPdfSafeText(matchingSlide.headline), contentWidth)[0] || '',
          margin,
          y
        );
        y += 5;
      }
    });
  }

  if (hookAlternatives && hookAlternatives.length > 0) {
    drawSectionTitle('Torneio de Ganchos da Capa (Slide 01)');
    hookAlternatives.slice(0, 3).forEach((hook, idx) => {
      const hLines = doc.splitTextToSize(
        toPdfSafeText(`${idx + 1}. [${hook.angle}] ${hook.headline} — ${hook.body}`),
        contentWidth
      );
      ensureSpace(hLines.length * 4.2 + 3);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(hLines, margin, y);
      y += hLines.length * 4.2 + 2;
    });
  }

  // Page Numbers Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      toPdfSafeText(`Auditoria Editorial · Gerado em ${meta.dateLabel}`),
      margin,
      pageHeight - 8
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  return doc.output('blob');
}

/**
 * 5. High-Resolution Infographic Card (.png) — crisp 1200px visual summary drawn on HTML5 Canvas.
 */
export async function renderAuditInfographicPngBlob(input: AuditExportInput): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('Exportação de imagem requer ambiente de navegador.');
  }

  const meta = resolveProjectMeta(input);
  const { report, heuristics, slides } = input;

  const width = 1200;
  const pad = 56;
  const innerW = width - pad * 2;

  const checkRows = report ? report.checks.length : 0;
  const rubricRows = report ? report.rubrics.length : 0;
  const slideRows = report
    ? meta.sortedSlides.length
    : heuristics
    ? heuristics.slides.length
    : 0;

  const midBlockHeight = report
    ? Math.max(checkRows * 56 + 76, rubricRows * 68 + 76)
    : heuristics
    ? 170
    : 120;
  const routingHeight = report ? 164 : 0;
  const slidesBlockHeight = slideRows > 0 ? slideRows * 62 + 102 : 0;

  const totalHeight = Math.max(
    860,
    240 + (report ? 150 : 0) + midBlockHeight + routingHeight + slidesBlockHeight + 110
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas para gerar a imagem.');
  }

  const drawRoundRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke?: string
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  };

  const truncateText = (text: string, maxW: number): string => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (ctx.measureText(clean).width <= maxW) return clean;
    let out = clean;
    while (out.length > 3 && ctx.measureText(`${out}…`).width > maxW) {
      out = out.slice(0, -1);
    }
    return `${out}…`;
  };

  const scoreTone = (pct: number) =>
    pct >= 75 ? '#34d399' : pct >= 50 ? '#fbbf24' : '#fb7185';

  // Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  bgGrad.addColorStop(0, '#020617');
  bgGrad.addColorStop(1, '#0b1224');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, totalHeight);

  // Subtle top amber accent bar
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 0, width, 6);

  let y = 44;

  // Header Card
  drawRoundRect(pad, y, innerW, 168, 20, '#0f172a', '#1e293b');
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(meta.reportModeLabel.toUpperCase(), pad + 28, y + 38);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(truncateText(meta.theme, innerW - 56), pad + 28, y + 84);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const metaHeader = [
    meta.profileHandle || meta.profileName,
    meta.platformName,
    `${meta.slideCount} slides`,
    meta.dateLabel,
  ]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillText(truncateText(metaHeader, innerW - 56), pad + 28, y + 118);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`Ordenação ativa: ${meta.sortLabel}`, pad + 28, y + 146);

  y += 194;

  // Top KPI Strip
  if (report) {
    const gap = 20;
    const cardW = (innerW - gap * 2) / 3;
    const kpiItems = [
      {
        label: 'ÍNDICE GERAL CALIBRADO',
        value: `${report.overallScorePercent}%`,
        sub: `Média de ${report.rubrics.length} rubricas`,
        color: '#fbbf24',
      },
      {
        label: 'VERIFICAÇÕES APROVADAS',
        value: `${meta.passedChecks}/${report.checks.length}`,
        sub: 'Critérios Sim / Não',
        color: '#34d399',
      },
      {
        label: 'PRÓXIMA AÇÃO PRIORITÁRIA',
        value: meta.nextAction ? meta.nextAction.selectedLabel : 'Revisar Slides',
        sub: meta.nextAction
          ? `Confiança ${formatProbPercent(meta.nextAction.confidence)}`
          : 'Diagnóstico',
        color: '#f8fafc',
      },
    ];

    kpiItems.forEach((kpi, idx) => {
      const cx = pad + idx * (cardW + gap);
      drawRoundRect(cx, y, cardW, 124, 16, '#0f172a', '#1e293b');
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(kpi.label, cx + 22, y + 34);

      ctx.fillStyle = kpi.color;
      ctx.font =
        idx === 2
          ? '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
          : '800 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(truncateText(kpi.value, cardW - 44), cx + 22, y + 82);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(truncateText(kpi.sub, cardW - 44), cx + 22, y + 108);
    });
    y += 148;
  }

  // Middle Grid: Checks + Rubrics (or Heuristic X-Ray when report === null)
  if (report) {
    const colGap = 24;
    const colW = (innerW - colGap) / 2;

    // Left: Checks
    drawRoundRect(pad, y, colW, midBlockHeight, 16, '#0f172a', '#1e293b');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Verificações de Publicação (Sim / Não)', pad + 24, y + 38);

    report.checks.forEach((check, idx) => {
      const ry = y + 66 + idx * 56;
      const pct = Math.round(check.yesProbability * 100);
      const tone = check.passed ? '#34d399' : '#fbbf24';

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(truncateText(check.label, colW - 155), pad + 24, ry + 14);

      ctx.fillStyle = tone;
      ctx.textAlign = 'right';
      ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`${check.passed ? 'OK' : 'AJUSTAR'} · ${pct}%`, pad + colW - 24, ry + 14);
      ctx.textAlign = 'left';

      drawRoundRect(pad + 24, ry + 26, colW - 48, 8, 4, '#020617');
      drawRoundRect(
        pad + 24,
        ry + 26,
        Math.max(14, ((colW - 48) * Math.min(100, pct)) / 100),
        8,
        4,
        tone
      );
    });

    // Right: Rubrics
    const rx = pad + colW + colGap;
    drawRoundRect(rx, y, colW, midBlockHeight, 16, '#0f172a', '#1e293b');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Rubricas de Qualidade (0.00–4.00)', rx + 24, y + 38);

    report.rubrics.forEach((rubric, idx) => {
      const ry = y + 68 + idx * 68;
      const tone = scoreTone(rubric.normalizedPercent);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(truncateText(rubric.label, colW - 180), rx + 24, ry + 14);

      ctx.fillStyle = tone;
      ctx.textAlign = 'right';
      ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(
        `${rubric.score.toFixed(2)}/${rubric.maxScore.toFixed(2)} · ${rubric.normalizedPercent}%`,
        rx + colW - 24,
        ry + 14
      );
      ctx.textAlign = 'left';

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(rubric.topLabel, rx + 24, ry + 32);

      drawRoundRect(rx + 24, ry + 40, colW - 48, 8, 4, '#020617');
      drawRoundRect(
        rx + 24,
        ry + 40,
        Math.max(14, ((colW - 48) * rubric.normalizedPercent) / 100),
        8,
        4,
        tone
      );
    });

    y += midBlockHeight + 24;

    // Strategic Routing Strip
    drawRoundRect(pad, y, innerW, 140, 16, '#0f172a', '#1e293b');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Classificação & Roteamento Estratégico', pad + 24, y + 36);

    const catGap = 16;
    const catW = (innerW - 48 - catGap * 2) / 3;
    report.categories.slice(0, 3).forEach((cat, idx) => {
      const cx = pad + 24 + idx * (catW + catGap);
      drawRoundRect(cx, y + 52, catW, 70, 12, '#020617', '#1e293b');
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(truncateText(cat.label, catW - 28), cx + 14, y + 74);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(truncateText(cat.selectedLabel, catW - 28), cx + 14, y + 98);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`Confiança ${formatProbPercent(cat.confidence)}`, cx + 14, y + 114);
    });
    y += routingHeight;
  } else if (heuristics) {
    drawRoundRect(pad, y, innerW, midBlockHeight, 16, '#0f172a', '#1e293b');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Raio-X Editorial & Escaneabilidade Mobile', pad + 24, y + 40);

    const stats = [
      { label: 'HEURÍSTICA', val: `${heuristics.scoreEstimate}/100`, color: scoreTone(heuristics.scoreEstimate) },
      { label: 'PALAVRAS / SLIDE', val: `${heuristics.avgBodyWords}`, color: '#f8fafc' },
      {
        label: 'CLICHÊS',
        val: heuristics.clicheCount === 0 ? 'Zero clichês' : `${heuristics.clicheCount} detectado(s)`,
        color: heuristics.clicheCount === 0 ? '#34d399' : '#fbbf24',
      },
    ];
    const sw = (innerW - 80) / 3;
    stats.forEach((st, idx) => {
      const sx = pad + 24 + idx * (sw + 16);
      drawRoundRect(sx, y + 60, sw, 86, 12, '#020617', '#1e293b');
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(st.label, sx + 16, y + 86);
      ctx.fillStyle = st.color;
      ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(st.val, sx + 16, y + 126);
    });
    y += midBlockHeight + 24;
  }

  // Ranked Slides Card
  if (slideRows > 0) {
    drawRoundRect(pad, y, innerW, slidesBlockHeight, 16, '#0f172a', '#1e293b');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(
      report ? 'Ranking & Ordenação por Slide' : 'Diagnóstico Heurístico por Slide',
      pad + 24,
      y + 40
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`Ordenação: ${meta.sortLabel}`, pad + 24, y + 64);

    if (report) {
      meta.sortedSlides.forEach((item, idx) => {
        const sy = y + 84 + idx * 62;
        const tone = scoreTone(item.impactPercent);
        drawRoundRect(pad + 24, sy, innerW - 48, 52, 10, '#020617', '#1e293b');

        // Rank badge
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(
          `#${idx + 1}  S${String(item.slideNumber).padStart(2, '0')}`,
          pad + 40,
          sy + 31
        );

        // Role + headline
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(`${item.roleLabel} · ${item.impactLabel}`, pad + 136, sy + 20);

        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(truncateText(item.headline, innerW - 430), pad + 136, sy + 40);

        // Score bar + percentage on right
        const barW = 140;
        const barX = pad + innerW - 48 - barW - 16;
        ctx.fillStyle = tone;
        ctx.textAlign = 'right';
        ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(
          `${item.impactPercent}% (${item.impactScore.toFixed(1)}/${item.maxImpactScore.toFixed(0)})`,
          pad + innerW - 40,
          sy + 23
        );
        ctx.textAlign = 'left';

        drawRoundRect(barX, sy + 32, barW, 8, 4, '#0f172a');
        drawRoundRect(
          barX,
          sy + 32,
          Math.max(10, (barW * item.impactPercent) / 100),
          8,
          4,
          tone
        );
      });
    } else if (heuristics) {
      heuristics.slides.forEach((diag, idx) => {
        const sy = y + 84 + idx * 62;
        const matchingSlide = slides?.find((s) => s.slideNumber === diag.slideNumber);
        const tone =
          diag.scannabilityStatus === 'ideal'
            ? '#34d399'
            : diag.scannabilityStatus === 'enxugar'
            ? '#fbbf24'
            : '#fb7185';
        drawRoundRect(pad + 24, sy, innerW - 48, 52, 10, '#020617', '#1e293b');

        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(`S${String(diag.slideNumber).padStart(2, '0')}`, pad + 40, sy + 31);

        ctx.fillStyle = tone;
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(
          `${getScannabilityLabel(diag.scannabilityStatus)} · ${diag.headlineWords}t / ${diag.bodyWords}a · ~${diag.readingSeconds}s`,
          pad + 104,
          sy + 20
        );

        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(
          truncateText(matchingSlide?.headline || '-', innerW - 190),
          pad + 104,
          sy + 40
        );
      });
    }
    y += slidesBlockHeight + 24;
  }

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(
    `Relatório de Auditoria Editorial · Gerado em ${meta.dateLabel}`,
    pad,
    totalHeight - 28
  );

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Falha ao codificar imagem PNG da auditoria.'));
    }, 'image/png');
  });
}
