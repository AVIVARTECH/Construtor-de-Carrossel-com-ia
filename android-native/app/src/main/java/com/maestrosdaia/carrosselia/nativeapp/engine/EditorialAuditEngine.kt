package com.maestrosdaia.carrosselia.nativeapp.engine

import android.graphics.Color
import com.maestrosdaia.carrosselia.nativeapp.model.Audit8DReport
import com.maestrosdaia.carrosselia.nativeapp.model.AuditFinding
import com.maestrosdaia.carrosselia.nativeapp.model.CarouselBriefing
import com.maestrosdaia.carrosselia.nativeapp.model.DisciplineScore
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialCatalog
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialStep
import com.maestrosdaia.carrosselia.nativeapp.model.SlideItem
import kotlin.math.abs
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Native Kotlin port of the Carrossel IA 8-Discipline Multidisciplinary Audit Engine.
 * Enforces unified mobile thresholds, zero phantom deductions, exact WCAG 2.1 luminance math,
 * dimensional Shannon information rate (bits/s), and reversible 1-tap surgical fixes.
 */
object EditorialAuditEngine {
    const val MOBILE_READ_WORDS_PER_SEC = 3.3
    const val MOBILE_BASE_SCAN_SEC = 0.8
    const val MOBILE_IDEAL_MAX_WORDS = 24
    const val MOBILE_HEAVY_MAX_WORDS = 28

    private val ethosRegex = Regex("\\b(método|estudo|pesquisa|experiência|evidência|prática|especialista|sistema|auditoria|critério)\\b", RegexOption.IGNORE_CASE)
    private val pathosRegex = Regex("\\b(dor|medo|atenção|transform|imagina|erro|segredo|liberdade|impacto|urgente|pare)\\b", RegexOption.IGNORE_CASE)
    private val logosRegex = Regex("(\\d+%?|\\b(dados|número|prova|lógica|etapa|passo|cálculo|regra|estrutura|resultado)\\b)", RegexOption.IGNORE_CASE)

    fun countWords(text: String): Int =
        text.trim().split(Regex("\\s+")).count { it.isNotBlank() }

    fun relativeLuminance(hexColor: String): Double {
        val colorInt = runCatching { Color.parseColor(hexColor) }.getOrDefault(Color.BLACK)
        fun channel(c: Int): Double {
            val s = c / 255.0
            return if (s <= 0.03928) s / 12.92 else ((s + 0.055) / 1.055).pow(2.4)
        }
        return 0.2126 * channel(Color.red(colorInt)) +
            0.7152 * channel(Color.green(colorInt)) +
            0.0722 * channel(Color.blue(colorInt))
    }

    fun wcagContrastRatio(hexA: String, hexB: String): Double {
        val l1 = relativeLuminance(hexA)
        val l2 = relativeLuminance(hexB)
        val lighter = max(l1, l2)
        val darker = min(l1, l2)
        return (lighter + 0.05) / (darker + 0.05)
    }

    fun evaluate(briefing: CarouselBriefing, slides: List<SlideItem>): Audit8DReport {
        val findings = mutableListOf<AuditFinding>()
        val palette = EditorialCatalog.paletteById(briefing.paletteId)

        // D1 — Linguística & Legibilidade
        var d1 = 100
        val emptySlides = slides.filter { it.headline.isBlank() || it.body.isBlank() }
        if (emptySlides.isNotEmpty()) {
            val pen = min(30, emptySlides.size * 12)
            d1 -= pen
            findings.add(
                AuditFinding(
                    id = "d1_empty",
                    disciplineId = "D1",
                    disciplineLabel = "Linguística",
                    severity = "critical",
                    title = "Slides com título ou corpo incompleto",
                    detail = "Preencha título e corpo nos slides ${emptySlides.joinToString { "S%02d".format(it.number) }}.",
                    deduction = pen,
                    targetSlideNumbers = emptySlides.map { it.number },
                    handoffStep = EditorialStep.COPY
                )
            )
        }
        val longHeadlines = slides.filter { countWords(it.headline) > 12 }
        if (longHeadlines.isNotEmpty()) {
            val pen = min(20, longHeadlines.size * 6)
            d1 -= pen
            findings.add(
                AuditFinding(
                    id = "d1_headline_len",
                    disciplineId = "D1",
                    disciplineLabel = "Linguística",
                    severity = "warning",
                    title = "Títulos acima de 12 palavras",
                    detail = "Encurte os títulos para leitura imediata em tela mobile (${longHeadlines.joinToString { "S%02d".format(it.number) }}).",
                    deduction = pen,
                    targetSlideNumbers = longHeadlines.map { it.number },
                    autoFixAction = "trim_long_headlines",
                    handoffStep = EditorialStep.COPY
                )
            )
        }

        // D2 — Persuasão & Retórica (Ethos / Pathos / Logos)
        var d2 = 100
        val fullText = slides.joinToString(" ") { "${it.kicker} ${it.headline} ${it.body}" }
        val ethosHits = ethosRegex.findAll(fullText).count()
        val pathosHits = pathosRegex.findAll(fullText).count()
        val logosHits = logosRegex.findAll(fullText).count()
        val totalRhet = ethosHits + pathosHits + logosHits
        val (ethosPct, pathosPct, logosPct) = if (totalRhet == 0) {
            d2 -= 15
            findings.add(
                AuditFinding(
                    id = "d2_rhet_low",
                    disciplineId = "D2",
                    disciplineLabel = "Retórica",
                    severity = "warning",
                    title = "Baixa densidade de marcadores persuasivos",
                    detail = "Adicione dados concretos (Logos), autoridade prática (Ethos) e tensão emocional clara (Pathos).",
                    deduction = 15,
                    handoffStep = EditorialStep.COPY
                )
            )
            Triple(33, 34, 33)
        } else {
            val e = ((ethosHits * 100.0) / totalRhet).roundToInt()
            val p = ((pathosHits * 100.0) / totalRhet).roundToInt()
            val l = max(0, 100 - e - p)
            Triple(e, p, l)
        }
        val lastSlide = slides.lastOrNull()
        val hasClearCta = lastSlide != null && Regex("(salv|compartilh|envi|coment|clique|baix|aplic|siga)", RegexOption.IGNORE_CASE)
            .containsMatchIn("${lastSlide.headline} ${lastSlide.body}")
        if (!hasClearCta && lastSlide != null) {
            d2 -= 18
            findings.add(
                AuditFinding(
                    id = "d2_cta",
                    disciplineId = "D2",
                    disciplineLabel = "Retórica",
                    severity = "warning",
                    title = "CTA de fechamento pouco explícito",
                    detail = "O último slide (S%02d) precisa de uma chamada clara para ação.".format(lastSlide.number),
                    deduction = 18,
                    targetSlideNumbers = listOf(lastSlide.number),
                    autoFixAction = "strengthen_cta",
                    handoffStep = EditorialStep.COPY
                )
            )
        }

        // D3 — Matemática Aplicada, Ritmo & Entropia
        var d3 = 100
        val wordCounts = slides.map { countWords("${it.headline} ${it.body}") }
        val totalWords = wordCounts.sum()
        val meanWords = if (wordCounts.isNotEmpty()) wordCounts.average() else 0.0
        val variance = if (wordCounts.isNotEmpty()) {
            wordCounts.map { (it - meanWords).pow(2) }.average()
        } else 0.0
        val cv = if (meanWords > 0.0) sqrt(variance) / meanWords else 0.0
        val estimatedReadSec = slides.sumOf { s ->
            MOBILE_BASE_SCAN_SEC + (countWords("${s.headline} ${s.body}") / MOBILE_READ_WORDS_PER_SEC)
        }

        val heavySlides = slides.filter { countWords("${it.headline} ${it.body}") > MOBILE_HEAVY_MAX_WORDS }
        if (heavySlides.isNotEmpty()) {
            val pen = min(28, heavySlides.size * 8)
            d3 -= pen
            findings.add(
                AuditFinding(
                    id = "d3_heavy",
                    disciplineId = "D3",
                    disciplineLabel = "Ritmo & Matemática",
                    severity = "warning",
                    title = "Slides acima do teto mobile (${MOBILE_HEAVY_MAX_WORDS} palavras)",
                    detail = "Condense os slides ${heavySlides.joinToString { "S%02d".format(it.number) }} para manter fluidez no deslize.",
                    deduction = pen,
                    targetSlideNumbers = heavySlides.map { it.number },
                    autoFixAction = "condense_heavy_slides",
                    handoffStep = EditorialStep.SLIDES
                )
            )
        }
        if (cv > 0.45 && slides.size >= 4) {
            d3 -= 12
            findings.add(
                AuditFinding(
                    id = "d3_cv",
                    disciplineId = "D3",
                    disciplineLabel = "Ritmo & Matemática",
                    severity = "info",
                    title = "Ritmo irregular entre slides (CV = ${"%.2f".format(cv)})",
                    detail = "Equilibre a extensão entre os slides para evitar fadiga de leitura.",
                    deduction = 12,
                    handoffStep = EditorialStep.SLIDES
                )
            )
        }

        // Dimensional Shannon information rate (bits/sec)
        val tokens = fullText.lowercase().split(Regex("[^\\p{L}\\p{N}]+")).filter { it.isNotBlank() }
        val entropyBits = if (tokens.isEmpty()) 0.0 else {
            val freq = tokens.groupingBy { it }.eachCount()
            val n = tokens.size.toDouble()
            freq.values.sumOf { count ->
                val p = count / n
                -p * (ln(p) / ln(2.0))
            }
        }
        val infoRate = if (estimatedReadSec > 0.0) (entropyBits * tokens.size) / estimatedReadSec else 0.0

        // D4 — Design & Contraste WCAG 2.1
        var d4 = 100
        val textContrast = wcagContrastRatio(palette.bgHex, palette.textHex)
        val accentContrast = wcagContrastRatio(palette.bgHex, palette.accentHex)
        if (textContrast < 4.5) {
            d4 -= 25
            findings.add(
                AuditFinding(
                    id = "d4_contrast_text",
                    disciplineId = "D4",
                    disciplineLabel = "Design & WCAG",
                    severity = "critical",
                    title = "Contraste de texto abaixo de WCAG AA (${"%.1f".format(textContrast)}:1)",
                    detail = "Aumente o contraste entre fundo e tipografia para no mínimo 4.5:1.",
                    deduction = 25,
                    autoFixAction = "fix_wcag_palette",
                    handoffStep = EditorialStep.DESIGN
                )
            )
        }
        if (accentContrast < 3.0) {
            d4 -= 12
            findings.add(
                AuditFinding(
                    id = "d4_contrast_accent",
                    disciplineId = "D4",
                    disciplineLabel = "Design & WCAG",
                    severity = "warning",
                    title = "Cor de destaque com baixo contraste (${"%.1f".format(accentContrast)}:1)",
                    detail = "Escolha uma cor de destaque mais legível para selos e kickers.",
                    deduction = 12,
                    autoFixAction = "fix_wcag_palette",
                    handoffStep = EditorialStep.DESIGN
                )
            )
        }

        // D5 — Consistência Editorial
        var d5 = 100
        val missingKickers = slides.filter { it.kicker.isBlank() }
        if (missingKickers.isNotEmpty()) {
            val pen = min(20, missingKickers.size * 5)
            d5 -= pen
            findings.add(
                AuditFinding(
                    id = "d5_kickers",
                    disciplineId = "D5",
                    disciplineLabel = "Consistência",
                    severity = "info",
                    title = "Slides sem etiqueta editorial (kicker)",
                    detail = "Padronize os kickers para reforçar a progressão narrativa.",
                    deduction = pen,
                    targetSlideNumbers = missingKickers.map { it.number },
                    autoFixAction = "standardize_kickers",
                    handoffStep = EditorialStep.SLIDES
                )
            )
        }

        // D6 — Prontidão de Plataforma
        var d6 = 100
        if (briefing.brandHandle.isBlank()) {
            d6 -= 15
            findings.add(
                AuditFinding(
                    id = "d6_handle",
                    disciplineId = "D6",
                    disciplineLabel = "Plataforma",
                    severity = "warning",
                    title = "Assinatura de marca (@handle) ausente",
                    detail = "Adicione seu @perfil no Briefing para proteger autoria em reposts.",
                    deduction = 15,
                    autoFixAction = "ensure_handle",
                    handoffStep = EditorialStep.BRIEFING
                )
            )
        }

        // D7 — Prontidão de Produção & Exportação
        var d7 = 100
        if (slides.size < 5) {
            d7 -= 15
            findings.add(
                AuditFinding(
                    id = "d7_deck_len",
                    disciplineId = "D7",
                    disciplineLabel = "Produção",
                    severity = "info",
                    title = "Carrossel curto (${slides.size} slides)",
                    detail = "Carrosséis entre 6 e 9 slides costumam maximizar tempo de permanência.",
                    deduction = 15,
                    handoffStep = EditorialStep.SLIDES
                )
            )
        }

        // D8 — Cobertura de Direção de Arte
        var d8 = 100
        val missingTips = slides.filter { it.designTip.isBlank() }
        if (missingTips.isNotEmpty()) {
            val pen = min(20, missingTips.size * 5)
            d8 -= pen
            findings.add(
                AuditFinding(
                    id = "d8_art_tips",
                    disciplineId = "D8",
                    disciplineLabel = "Direção de Arte",
                    severity = "info",
                    title = "Diretrizes visuais ausentes em slides",
                    detail = "Complete as orientações de arte para manter unidade visual.",
                    deduction = pen,
                    targetSlideNumbers = missingTips.map { it.number },
                    autoFixAction = "fill_design_tips",
                    handoffStep = EditorialStep.DESIGN
                )
            )
        }

        val disciplines = listOf(
            DisciplineScore("D1", "Linguística", "D1 Linguística", d1.coerceIn(0, 100), 0.14),
            DisciplineScore("D2", "Retórica", "D2 Persuasão & Retórica", d2.coerceIn(0, 100), 0.15),
            DisciplineScore("D3", "Ritmo", "D3 Matemática & Ritmo", d3.coerceIn(0, 100), 0.14),
            DisciplineScore("D4", "Design", "D4 Design & WCAG", d4.coerceIn(0, 100), 0.15),
            DisciplineScore("D5", "Editorial", "D5 Consistência Editorial", d5.coerceIn(0, 100), 0.12),
            DisciplineScore("D6", "Plataforma", "D6 Prontidão Social", d6.coerceIn(0, 100), 0.10),
            DisciplineScore("D7", "Produção", "D7 Prontidão de Produção", d7.coerceIn(0, 100), 0.10),
            DisciplineScore("D8", "Arte", "D8 Direção de Arte", d8.coerceIn(0, 100), 0.10)
        )

        val composite = disciplines.sumOf { it.score * it.weight }
        val grade = when {
            composite >= 92.0 -> "A+"
            composite >= 85.0 -> "A"
            composite >= 76.0 -> "B"
            composite >= 65.0 -> "C"
            else -> "D"
        }

        return Audit8DReport(
            compositeScore = composite,
            grade = grade,
            disciplines = disciplines,
            findings = findings,
            totalWords = totalWords,
            estimatedReadSeconds = estimatedReadSec,
            wcagContrastRatio = textContrast,
            ethosPct = ethosPct,
            pathosPct = pathosPct,
            logosPct = logosPct,
            informationRateBitsPerSec = abs(infoRate)
        )
    }

    fun applySurgicalFix(
        action: String,
        briefing: CarouselBriefing,
        slides: List<SlideItem>
    ): Pair<CarouselBriefing, List<SlideItem>> {
        return when (action) {
            "trim_long_headlines" -> briefing to slides.map { s ->
                val words = s.headline.trim().split(Regex("\\s+")).filter { it.isNotBlank() }
                if (words.size > 11) s.copy(headline = words.take(10).joinToString(" ")) else s
            }
            "condense_heavy_slides" -> briefing to slides.map { s ->
                val bodyWords = s.body.trim().split(Regex("\\s+")).filter { it.isNotBlank() }
                if (countWords("${s.headline} ${s.body}") > MOBILE_HEAVY_MAX_WORDS && bodyWords.size > 16) {
                    s.copy(body = bodyWords.take(16).joinToString(" ").trimEnd(',', ';') + ".")
                } else s
            }
            "strengthen_cta" -> briefing to slides.mapIndexed { idx, s ->
                if (idx == slides.lastIndex) {
                    s.copy(
                        kicker = "AÇÃO IMEDIATA",
                        body = briefing.ctaText.ifBlank { "Salve este carrossel e compartilhe com quem precisa aplicar hoje." }
                    )
                } else s
            }
            "fix_wcag_palette" -> briefing.copy(paletteId = "obsidian_amber") to slides
            "standardize_kickers" -> briefing to slides.map { s ->
                if (s.kicker.isBlank()) {
                    s.copy(kicker = "ETAPA %02d".format(s.number))
                } else s
            }
            "ensure_handle" -> briefing.copy(brandHandle = "@maestrosdaia") to slides
            "fill_design_tips" -> briefing to slides.map { s ->
                if (s.designTip.isBlank()) {
                    s.copy(designTip = "Hierarquia tipográfica limpa com contraste WCAG AA+ e margem segura.")
                } else s
            }
            else -> briefing to slides
        }
    }
}
