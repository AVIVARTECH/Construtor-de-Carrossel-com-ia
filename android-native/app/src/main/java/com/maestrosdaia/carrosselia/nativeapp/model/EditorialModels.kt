package com.maestrosdaia.carrosselia.nativeapp.model

enum class EditorialStep(val index: Int, val code: String, val label: String) {
    BRIEFING(0, "01", "Briefing"),
    COPY(1, "02", "Copy"),
    DESIGN(2, "03", "Design"),
    SLIDES(3, "04", "Slides"),
    AUDIT(4, "05", "Auditoria"),
    PUBLISH(5, "06", "Publicar")
}

data class PaletteSpec(
    val id: String,
    val name: String,
    val bgHex: String,
    val surfaceHex: String,
    val textHex: String,
    val accentHex: String
)

data class FormatSpec(
    val id: String,
    val label: String,
    val widthPx: Int,
    val heightPx: Int,
    val aspectLabel: String
)

data class CarouselBriefing(
    val theme: String = "Como estruturar um carrossel editorial de alta retenção com IA",
    val niche: String = "Marketing Digital & IA",
    val audience: String = "Criadores, estrategistas e empreendedores digitais",
    val objective: String = "Gerar salvamentos, autoridade e compartilhamentos qualificados",
    val platform: String = "Instagram",
    val formatId: String = "instagram_4_5",
    val paletteId: String = "obsidian_amber",
    val slideCount: Int = 7,
    val familiarity: String = "Intermediário (já conhece conceitos)",
    val sensitivity: String = "Estratégica / Profissional",
    val recency: String = "Tendência atual (2026)",
    val copyFramework: String = "AIDA Editorial",
    val ctaText: String = "Salve este roteiro e envie para quem cria conteúdo todo dia.",
    val brandHandle: String = "@maestrosdaia",
    val autoIntelligenceActive: Boolean = false
)

data class SlideItem(
    val id: String,
    val number: Int,
    val role: String,
    val kicker: String,
    val headline: String,
    val body: String,
    val visualPrompt: String = "",
    val designTip: String = "Foco tipográfico limpo com respiro editorial."
)

data class AuditFinding(
    val id: String,
    val disciplineId: String,
    val disciplineLabel: String,
    val severity: String, // "critical" | "warning" | "info"
    val title: String,
    val detail: String,
    val deduction: Int,
    val targetSlideNumbers: List<Int> = emptyList(),
    val autoFixAction: String? = null,
    val handoffStep: EditorialStep? = null
)

data class DisciplineScore(
    val id: String,
    val shortLabel: String,
    val label: String,
    val score: Int,
    val weight: Double
)

data class Audit8DReport(
    val compositeScore: Double,
    val grade: String,
    val disciplines: List<DisciplineScore>,
    val findings: List<AuditFinding>,
    val totalWords: Int,
    val estimatedReadSeconds: Double,
    val wcagContrastRatio: Double,
    val ethosPct: Int,
    val pathosPct: Int,
    val logosPct: Int,
    val informationRateBitsPerSec: Double
)

object EditorialCatalog {
    val palettes = listOf(
        PaletteSpec("obsidian_amber", "Obsidian & Âmbar", "#020617", "#0F172A", "#F8FAFC", "#FBBF24"),
        PaletteSpec("emerald_ink", "Esmeralda Editorial", "#041311", "#0A221E", "#ECFDF5", "#34D399"),
        PaletteSpec("royal_gold", "Noite & Ouro", "#090D1F", "#141B36", "#F1F5F9", "#F59E0B"),
        PaletteSpec("paper_noir", "Papel & Tinta", "#FAF8F5", "#F1ECE4", "#0F172A", "#B45309"),
        PaletteSpec("crimson_studio", "Estúdio Carmesim", "#12070B", "#220E16", "#FFF1F2", "#FB7185")
    )

    val formats = listOf(
        FormatSpec("instagram_4_5", "Instagram Retrato (4:5)", 1080, 1350, "4:5"),
        FormatSpec("instagram_1_1", "Quadrado Editorial (1:1)", 1080, 1080, "1:1"),
        FormatSpec("stories_9_16", "Stories / Reels (9:16)", 1080, 1920, "9:16"),
        FormatSpec("linkedin_pdf", "LinkedIn Carrossel (4:5)", 1080, 1350, "4:5")
    )

    val familiarityOptions = listOf(
        "Iniciante absoluto (zero contexto)",
        "Curioso / Primeiro contato",
        "Intermediário (já conhece conceitos)",
        "Praticante ativo no nicho",
        "Avançado / Especialista",
        "Executivo / Decisor C-Level",
        "Acadêmico / Pesquisador técnico"
    )

    val sensitivityOptions = listOf(
        "Neutra / Educativa",
        "Estratégica / Profissional",
        "Inspiracional / Emocional",
        "Polêmica construtiva / Contrarian",
        "Sensível / Ética e compliance",
        "Crise / Gestão de reputação",
        "Alta vulnerabilidade / Cuidado máximo"
    )

    val recencyOptions = listOf(
        "Atemporal (Evergreen)",
        "Clássico revisitado",
        "Tendência atual (2026)",
        "Breaking news / Últimas horas",
        "Sazonal / Campanha datada",
        "Visão de futuro (2027–2030)",
        "Análise histórica comparativa"
    )

    val copyFrameworks = listOf(
        "AIDA Editorial",
        "PAS (Problema-Agitação-Solução)",
        "BAB (Antes-Depois-Ponte)",
        "Tese + Prova + Método + CTA",
        "Storytelling em 5 Atos"
    )

    fun paletteById(id: String): PaletteSpec =
        palettes.firstOrNull { it.id == id } ?: palettes.first()

    fun formatById(id: String): FormatSpec =
        formats.firstOrNull { it.id == id } ?: formats.first()

    fun buildDefaultSlides(briefing: CarouselBriefing): List<SlideItem> {
        val count = briefing.slideCount.coerceIn(4, 12)
        val slides = mutableListOf<SlideItem>()
        for (i in 1..count) {
            val slide = when (i) {
                1 -> SlideItem(
                    id = "s_$i",
                    number = i,
                    role = "Capa / Gancho",
                    kicker = "DOSSIÊ EDITORIAL",
                    headline = briefing.theme.take(78),
                    body = "Um método prático para ${briefing.audience.lowercase()} dominar o essencial em menos de 60 segundos.",
                    visualPrompt = "Capa editorial minimalista com iluminação dramática e contraste elevado",
                    designTip = "Destaque tipográfico máximo no título com margem lateral de respiro."
                )
                2 -> SlideItem(
                    id = "s_$i",
                    number = i,
                    role = "Tensão / Diagnóstico",
                    kicker = "O ERRO SILENCIOSO",
                    headline = "Por que a maioria perde atenção já no segundo slide",
                    body = "Excesso de texto, ausência de ritmo visual e promessas genéricas derrubam o deslize antes da tese principal.",
                    visualPrompt = "Diagrama limpo comparando ruído visual versus clareza editorial",
                    designTip = "Use contraste WCAG AA+ e limite o corpo a 18–24 palavras."
                )
                count -> SlideItem(
                    id = "s_$i",
                    number = i,
                    role = "CTA / Fechamento",
                    kicker = "PRÓXIMO PASSO",
                    headline = "Aplique esta estrutura no seu próximo carrossel",
                    body = briefing.ctaText.ifBlank { "Salve este guia e compartilhe com sua equipe editorial." },
                    visualPrompt = "Cartão de encerramento limpo com assinatura de marca",
                    designTip = "CTA direto com assinatura visível (${briefing.brandHandle})."
                )
                else -> SlideItem(
                    id = "s_$i",
                    number = i,
                    role = "Desenvolvimento ${i - 2}",
                    kicker = "PILAR 0${i - 2}",
                    headline = "Critério ${i - 2}: precisão narrativa e prova concreta",
                    body = "Apresente um único argumento por tela, sustentado por dado, exemplo prático ou contraste claro.",
                    visualPrompt = "Composição editorial geométrica com foco em hierarquia",
                    designTip = "Mantenha consistência de grade e respiro inferior seguro."
                )
            }
            slides.add(slide)
        }
        return slides
    }
}
