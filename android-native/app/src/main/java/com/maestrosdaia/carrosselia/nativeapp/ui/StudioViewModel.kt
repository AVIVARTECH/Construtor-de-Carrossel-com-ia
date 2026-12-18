package com.maestrosdaia.carrosselia.nativeapp.ui

import android.app.Application
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.maestrosdaia.carrosselia.nativeapp.engine.EditorialAuditEngine
import com.maestrosdaia.carrosselia.nativeapp.export.NativeSlideRenderer
import com.maestrosdaia.carrosselia.nativeapp.model.Audit8DReport
import com.maestrosdaia.carrosselia.nativeapp.model.CarouselBriefing
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialCatalog
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialStep
import com.maestrosdaia.carrosselia.nativeapp.model.SlideItem
import com.maestrosdaia.carrosselia.nativeapp.network.MaestroApiClient
import com.maestrosdaia.carrosselia.nativeapp.storage.ProjectLocalStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class StudioUiState(
    val activeStep: EditorialStep = EditorialStep.BRIEFING,
    val briefing: CarouselBriefing = CarouselBriefing(),
    val slides: List<SlideItem> = emptyList(),
    val activeSlideIndex: Int = 0,
    val auditReport: Audit8DReport,
    val isBusy: Boolean = false,
    val statusMessage: String? = null,
    val lastExportedUri: Uri? = null
)

class StudioViewModel(application: Application) : AndroidViewModel(application) {
    private val initial = ProjectLocalStore.load(application)

    private val _uiState = MutableStateFlow(
        StudioUiState(
            briefing = initial.briefing,
            slides = initial.slides,
            auditReport = EditorialAuditEngine.evaluate(initial.briefing, initial.slides)
        )
    )
    val uiState: StateFlow<StudioUiState> = _uiState.asStateFlow()

    private fun commit(briefing: CarouselBriefing, slides: List<SlideItem>, message: String? = null) {
        val renumbered = slides.mapIndexed { idx, s -> s.copy(number = idx + 1) }
        val report = EditorialAuditEngine.evaluate(briefing, renumbered)
        ProjectLocalStore.save(getApplication(), briefing, renumbered)
        _uiState.update { state ->
            state.copy(
                briefing = briefing,
                slides = renumbered,
                activeSlideIndex = state.activeSlideIndex.coerceIn(0, (renumbered.lastIndex).coerceAtLeast(0)),
                auditReport = report,
                statusMessage = message ?: state.statusMessage
            )
        }
    }

    fun selectStep(step: EditorialStep) {
        _uiState.update { it.copy(activeStep = step) }
    }

    fun clearStatus() {
        _uiState.update { it.copy(statusMessage = null) }
    }

    fun updateBriefing(transform: (CarouselBriefing) -> CarouselBriefing) {
        val state = _uiState.value
        val next = transform(state.briefing)
        commit(next, state.slides)
    }

    fun selectSlide(index: Int) {
        _uiState.update { state ->
            state.copy(activeSlideIndex = index.coerceIn(0, (state.slides.lastIndex).coerceAtLeast(0)))
        }
    }

    fun updateSlide(index: Int, transform: (SlideItem) -> SlideItem) {
        val state = _uiState.value
        if (index !in state.slides.indices) return
        val updated = state.slides.toMutableList()
        updated[index] = transform(updated[index])
        commit(state.briefing, updated)
    }

    fun addSlide() {
        val state = _uiState.value
        val nextNum = state.slides.size + 1
        val newSlide = SlideItem(
            id = "s_${System.currentTimeMillis()}",
            number = nextNum,
            role = "Desenvolvimento",
            kicker = "PILAR %02d".format(nextNum),
            headline = "Novo ponto estratégico do carrossel",
            body = "Desenvolva uma ideia objetiva com até 24 palavras para leitura imediata.",
            designTip = "Mantenha alinhamento consistente e respiro editorial."
        )
        commit(state.briefing, state.slides + newSlide, "Slide %02d adicionado.".format(nextNum))
        selectSlide(state.slides.size)
    }

    fun duplicateActiveSlide() {
        val state = _uiState.value
        val current = state.slides.getOrNull(state.activeSlideIndex) ?: return
        val copy = current.copy(id = "s_${System.currentTimeMillis()}")
        val next = state.slides.toMutableList().apply { add(state.activeSlideIndex + 1, copy) }
        commit(state.briefing, next, "Slide duplicado.")
        selectSlide(state.activeSlideIndex + 1)
    }

    fun deleteActiveSlide() {
        val state = _uiState.value
        if (state.slides.size <= 2) {
            _uiState.update { it.copy(statusMessage = "Mantenha ao menos 2 slides no carrossel.") }
            return
        }
        val next = state.slides.toMutableList().apply { removeAt(state.activeSlideIndex) }
        commit(state.briefing, next, "Slide removido.")
    }

    fun moveActiveSlide(delta: Int) {
        val state = _uiState.value
        val from = state.activeSlideIndex
        val to = from + delta
        if (to !in state.slides.indices) return
        val next = state.slides.toMutableList()
        val item = next.removeAt(from)
        next.add(to, item)
        commit(state.briefing, next)
        selectSlide(to)
    }

    fun runAutoBriefingIntelligence() {
        val state = _uiState.value
        _uiState.update { it.copy(isBusy = true, statusMessage = "Calibrando Briefing Inteligente...") }
        viewModelScope.launch {
            val suggestion = MaestroApiClient.autoConfigureBriefing(state.briefing.theme, state.briefing.niche)
            val updated = state.briefing.copy(
                familiarity = suggestion.familiarity,
                sensitivity = suggestion.sensitivity,
                recency = suggestion.recency,
                audience = suggestion.audience,
                objective = suggestion.objective,
                ctaText = suggestion.ctaText,
                autoIntelligenceActive = true
            )
            _uiState.update { it.copy(isBusy = false) }
            commit(updated, state.slides, "Briefing calibrado automaticamente para o tema.")
        }
    }

    fun generateCarouselWithAi() {
        val state = _uiState.value
        _uiState.update { it.copy(isBusy = true, statusMessage = "Gerando roteiro e slides...") }
        viewModelScope.launch {
            val (slides, fromCloud) = MaestroApiClient.generateSlidesWithAi(state.briefing)
            _uiState.update { it.copy(isBusy = false) }
            val msg = if (fromCloud) {
                "Carrossel gerado com IA (${slides.size} slides)."
            } else {
                "Carrossel estruturado offline (${slides.size} slides prontos)."
            }
            commit(state.briefing, slides, msg)
            selectStep(EditorialStep.SLIDES)
        }
    }

    fun applyAuditFix(action: String) {
        val state = _uiState.value
        val (nextBriefing, nextSlides) = EditorialAuditEngine.applySurgicalFix(
            action = action,
            briefing = state.briefing,
            slides = state.slides
        )
        commit(nextBriefing, nextSlides, "Correção cirúrgica aplicada pela Auditoria 8D.")
    }

    fun exportActiveSlidePng() {
        val state = _uiState.value
        val slide = state.slides.getOrNull(state.activeSlideIndex) ?: return
        _uiState.update { it.copy(isBusy = true, statusMessage = "Renderizando PNG em alta resolução...") }
        viewModelScope.launch {
            val uri = withContext(Dispatchers.IO) {
                NativeSlideRenderer.saveSlidePngToGallery(getApplication(), state.briefing, slide, state.slides.size)
            }
            _uiState.update {
                it.copy(
                    isBusy = false,
                    lastExportedUri = uri,
                    statusMessage = if (uri != null) {
                        "Slide S%02d salvo em Imagens/CarrosselIA.".format(slide.number)
                    } else {
                        "Não foi possível salvar o PNG."
                    }
                )
            }
        }
    }

    fun exportAllSlidesPng() {
        val state = _uiState.value
        _uiState.update { it.copy(isBusy = true, statusMessage = "Exportando ${state.slides.size} slides em PNG HD...") }
        viewModelScope.launch {
            var count = 0
            var lastUri: Uri? = null
            withContext(Dispatchers.IO) {
                state.slides.forEach { slide ->
                    val uri = NativeSlideRenderer.saveSlidePngToGallery(
                        getApplication(),
                        state.briefing,
                        slide,
                        state.slides.size
                    )
                    if (uri != null) {
                        count += 1
                        lastUri = uri
                    }
                }
            }
            _uiState.update {
                it.copy(
                    isBusy = false,
                    lastExportedUri = lastUri,
                    statusMessage = "$count de ${state.slides.size} slides salvos em Imagens/CarrosselIA."
                )
            }
        }
    }

    fun shareActiveSlide(context: Context) {
        val state = _uiState.value
        val slide = state.slides.getOrNull(state.activeSlideIndex) ?: return
        viewModelScope.launch {
            val uri = withContext(Dispatchers.IO) {
                NativeSlideRenderer.saveSlidePngToGallery(getApplication(), state.briefing, slide, state.slides.size)
            }
            if (uri != null) {
                val caption = buildCaptionText(state.briefing, state.slides)
                NativeSlideRenderer.shareImageUri(context, uri, caption)
            } else {
                _uiState.update { it.copy(statusMessage = "Falha ao preparar slide para compartilhamento.") }
            }
        }
    }

    fun copyCaptionToClipboard() {
        val state = _uiState.value
        val caption = buildCaptionText(state.briefing, state.slides)
        val cm = getApplication<Application>().getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText("Legenda Carrossel IA", caption))
        _uiState.update { it.copy(statusMessage = "Legenda editorial copiada para a área de transferência.") }
    }

    fun resetToDefault() {
        val fresh = CarouselBriefing()
        commit(fresh, EditorialCatalog.buildDefaultSlides(fresh), "Projeto restaurado para o modelo editorial padrão.")
    }

    fun buildCaptionText(briefing: CarouselBriefing, slides: List<SlideItem>): String {
        val cover = slides.firstOrNull()?.headline.orEmpty()
        val bullets = slides.drop(1).dropLast(1).joinToString("\n") { "• ${it.headline}" }
        return buildString {
            appendLine(cover)
            appendLine()
            if (bullets.isNotBlank()) {
                appendLine(bullets)
                appendLine()
            }
            appendLine(briefing.ctaText)
            appendLine()
            append("${briefing.brandHandle} #carrosselia #conteudoeditorial #estrategia")
        }
    }
}
