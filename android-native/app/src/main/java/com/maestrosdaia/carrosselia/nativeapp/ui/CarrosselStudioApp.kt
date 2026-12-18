package com.maestrosdaia.carrosselia.nativeapp.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.KeyboardArrowLeft
import androidx.compose.material.icons.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.maestrosdaia.carrosselia.nativeapp.engine.EditorialAuditEngine
import com.maestrosdaia.carrosselia.nativeapp.model.AuditFinding
import com.maestrosdaia.carrosselia.nativeapp.model.CarouselBriefing
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialCatalog
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialStep
import com.maestrosdaia.carrosselia.nativeapp.model.SlideItem
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Amber400
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Emerald400
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Rose400
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate100
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate400
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate700
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate800
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate900
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate950

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CarrosselStudioApp(vm: StudioViewModel = viewModel()) {
    val state by vm.uiState.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current

    LaunchedEffect(state.statusMessage) {
        val msg = state.statusMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            vm.clearStatus()
        }
    }

    Scaffold(
        containerColor = Slate950,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            Column(modifier = Modifier.background(Slate950)) {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = Slate950,
                        titleContentColor = Slate100
                    ),
                    title = {
                        Column {
                            Text(
                                text = "Carrossel IA",
                                fontWeight = FontWeight.Bold,
                                fontSize = 17.sp,
                                color = Slate100
                            )
                            Text(
                                text = "Maestros da IA · Nativo Android · Nota %.0f (%s)".format(
                                    state.auditReport.compositeScore,
                                    state.auditReport.grade
                                ),
                                fontSize = 11.sp,
                                color = Amber400,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                    },
                    actions = {
                        IconButton(onClick = { vm.generateCarouselWithAi() }, enabled = !state.isBusy) {
                            Icon(Icons.Default.AutoAwesome, contentDescription = "Gerar com IA", tint = Amber400)
                        }
                        IconButton(onClick = { vm.resetToDefault() }, enabled = !state.isBusy) {
                            Icon(Icons.Default.Refresh, contentDescription = "Restaurar padrão", tint = Slate400)
                        }
                    }
                )

                // 6-Stage Editorial Hierarchy Navigation Strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 12.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    EditorialStep.entries.forEach { step ->
                        val active = state.activeStep == step
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (active) Amber400 else Slate900)
                                .border(
                                    width = 1.dp,
                                    color = if (active) Amber400 else Slate800,
                                    shape = RoundedCornerShape(10.dp)
                                )
                                .clickable { vm.selectStep(step) }
                                .padding(horizontal = 12.dp, vertical = 8.dp)
                        ) {
                            Text(
                                text = "${step.code}. ${step.label}",
                                color = if (active) Slate950 else Slate100,
                                fontSize = 12.sp,
                                fontWeight = if (active) FontWeight.Bold else FontWeight.Medium
                            )
                        }
                    }
                }
                if (state.isBusy) {
                    LinearProgressIndicator(
                        modifier = Modifier.fillMaxWidth(),
                        color = Amber400,
                        trackColor = Slate800
                    )
                }
                HorizontalDivider(color = Slate800)
            }
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            when (state.activeStep) {
                EditorialStep.BRIEFING -> BriefingStage(state, vm)
                EditorialStep.COPY -> CopyStage(state, vm)
                EditorialStep.DESIGN -> DesignStage(state, vm)
                EditorialStep.SLIDES -> SlidesStage(state, vm)
                EditorialStep.AUDIT -> AuditStage(state, vm)
                EditorialStep.PUBLISH -> PublishStage(state, vm, onShare = { vm.shareActiveSlide(context) })
            }
        }
    }
}

@Composable
private fun BriefingStage(state: StudioUiState, vm: StudioViewModel) {
    val b = state.briefing
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            SectionCard(title = "01. Arquitetura do Briefing") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (b.autoIntelligenceActive) "Modo Automático IA Ativo" else "Calibragem Inteligente",
                        color = if (b.autoIntelligenceActive) Emerald400 else Slate400,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Button(
                        onClick = { vm.runAutoBriefingIntelligence() },
                        enabled = !state.isBusy,
                        colors = ButtonDefaults.buttonColors(containerColor = Amber400, contentColor = Slate950),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Automático IA", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }

                Spacer(Modifier.height(10.dp))
                EditorialField("Tema Central", b.theme) { v -> vm.updateBriefing { it.copy(theme = v) } }
                EditorialField("Nicho / Mercado", b.niche) { v -> vm.updateBriefing { it.copy(niche = v) } }
                EditorialField("Público-Alvo", b.audience) { v -> vm.updateBriefing { it.copy(audience = v) } }
                EditorialField("Objetivo Estratégico", b.objective) { v -> vm.updateBriefing { it.copy(objective = v) } }
                EditorialField("CTA Principal", b.ctaText) { v -> vm.updateBriefing { it.copy(ctaText = v) } }
                EditorialField("Assinatura (@handle)", b.brandHandle) { v -> vm.updateBriefing { it.copy(brandHandle = v) } }
            }
        }

        item {
            SectionCard(title = "Matriz Editorial (7 Níveis por Dimensão)") {
                OptionSelectorRow(
                    label = "Familiaridade do Público",
                    options = EditorialCatalog.familiarityOptions,
                    selected = b.familiarity,
                    onSelect = { opt -> vm.updateBriefing { it.copy(familiarity = opt) } }
                )
                Spacer(Modifier.height(10.dp))
                OptionSelectorRow(
                    label = "Sensibilidade da Pauta",
                    options = EditorialCatalog.sensitivityOptions,
                    selected = b.sensitivity,
                    onSelect = { opt -> vm.updateBriefing { it.copy(sensitivity = opt) } }
                )
                Spacer(Modifier.height(10.dp))
                OptionSelectorRow(
                    label = "Atualidade Temporal",
                    options = EditorialCatalog.recencyOptions,
                    selected = b.recency,
                    onSelect = { opt -> vm.updateBriefing { it.copy(recency = opt) } }
                )
            }
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(
                    onClick = { vm.generateCarouselWithAi() },
                    enabled = !state.isBusy,
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(containerColor = Amber400, contentColor = Slate950)
                ) {
                    Text("Gerar Carrossel Completo", fontWeight = FontWeight.Bold)
                }
                OutlinedButton(
                    onClick = { vm.selectStep(EditorialStep.COPY) },
                    border = BorderStroke(1.dp, Slate700)
                ) {
                    Text("Ir p/ 02. Copy", color = Slate100)
                }
            }
        }
    }
}

@Composable
private fun CopyStage(state: StudioUiState, vm: StudioViewModel) {
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            SectionCard(title = "02. Direção de Copy & Roteiro") {
                OptionSelectorRow(
                    label = "Framework Narrativo",
                    options = EditorialCatalog.copyFrameworks,
                    selected = state.briefing.copyFramework,
                    onSelect = { fw -> vm.updateBriefing { it.copy(copyFramework = fw) } }
                )
                Spacer(Modifier.height(10.dp))
                Button(
                    onClick = { vm.generateCarouselWithAi() },
                    enabled = !state.isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = Emerald400, contentColor = Slate950)
                ) {
                    Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Gerar Roteiro com Copiloto IA", fontWeight = FontWeight.Bold)
                }
            }
        }

        items(state.slides.indices.toList()) { idx ->
            val slide = state.slides[idx]
            val words = EditorialAuditEngine.countWords("${slide.headline} ${slide.body}")
            SectionCard(
                title = "S%02d · %s (%d palavras)".format(slide.number, slide.role, words)
            ) {
                EditorialField("Kicker / Etiqueta", slide.kicker) { v ->
                    vm.updateSlide(idx) { it.copy(kicker = v) }
                }
                EditorialField("Título (Headline)", slide.headline) { v ->
                    vm.updateSlide(idx) { it.copy(headline = v) }
                }
                EditorialField("Corpo", slide.body, minLines = 2) { v ->
                    vm.updateSlide(idx) { it.copy(body = v) }
                }
            }
        }
    }
}

@Composable
private fun DesignStage(state: StudioUiState, vm: StudioViewModel) {
    val activePalette = EditorialCatalog.paletteById(state.briefing.paletteId)
    val contrast = EditorialAuditEngine.wcagContrastRatio(activePalette.bgHex, activePalette.textHex)

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            SectionCard(title = "03. Direção de Arte & Paleta Editorial") {
                Text(
                    text = "Contraste WCAG 2.1: %.1f:1 (%s)".format(
                        contrast,
                        if (contrast >= 7.0) "AAA Excelente" else if (contrast >= 4.5) "AA Aprovado" else "Revisar"
                    ),
                    color = if (contrast >= 4.5) Emerald400 else Rose400,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                    fontFamily = FontFamily.Monospace
                )
                Spacer(Modifier.height(10.dp))
                EditorialCatalog.palettes.forEach { pal ->
                    val selected = pal.id == state.briefing.paletteId
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (selected) Slate800 else Slate950)
                            .border(1.dp, if (selected) Amber400 else Slate800, RoundedCornerShape(10.dp))
                            .clickable { vm.updateBriefing { it.copy(paletteId = pal.id) } }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(pal.name, color = Slate100, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            ColorSwatch(pal.bgHex)
                            ColorSwatch(pal.surfaceHex)
                            ColorSwatch(pal.textHex)
                            ColorSwatch(pal.accentHex)
                        }
                    }
                }
            }
        }

        item {
            SectionCard(title = "Formato & Proporção de Tela") {
                EditorialCatalog.formats.forEach { fmt ->
                    val selected = fmt.id == state.briefing.formatId
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (selected) Slate800 else Slate950)
                            .border(1.dp, if (selected) Amber400 else Slate800, RoundedCornerShape(10.dp))
                            .clickable { vm.updateBriefing { it.copy(formatId = fmt.id) } }
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(fmt.label, color = Slate100, fontSize = 13.sp)
                        Text(
                            "${fmt.widthPx}×${fmt.heightPx}",
                            color = Amber400,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SlidesStage(state: StudioUiState, vm: StudioViewModel) {
    val activeSlide = state.slides.getOrNull(state.activeSlideIndex) ?: return
    val palette = EditorialCatalog.paletteById(state.briefing.paletteId)
    val format = EditorialCatalog.formatById(state.briefing.formatId)
    val ratio = (format.widthPx.toFloat() / format.heightPx.toFloat()).coerceIn(0.56f, 1.2f)

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            // Slide selector strip + quick management
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    state.slides.forEachIndexed { idx, s ->
                        val active = idx == state.activeSlideIndex
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) Amber400 else Slate900)
                                .border(1.dp, if (active) Amber400 else Slate800, RoundedCornerShape(8.dp))
                                .clickable { vm.selectSlide(idx) }
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = "S%02d".format(s.number),
                                color = if (active) Slate950 else Slate100,
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
                IconButton(onClick = { vm.addSlide() }) {
                    Icon(Icons.Default.Add, contentDescription = "Adicionar slide", tint = Emerald400)
                }
            }
        }

        item {
            // Live Native Visual Slide Canvas Preview
            val bgColor = parseComposeColor(palette.bgHex, Slate950)
            val surfaceColor = parseComposeColor(palette.surfaceHex, Slate900)
            val textColor = parseComposeColor(palette.textHex, Slate100)
            val accentColor = parseComposeColor(palette.accentHex, Amber400)

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(ratio)
                    .clip(RoundedCornerShape(16.dp))
                    .background(bgColor)
                    .border(1.dp, Slate800, RoundedCornerShape(16.dp))
                    .padding(18.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .clip(RoundedCornerShape(12.dp))
                        .background(surfaceColor)
                        .border(1.dp, accentColor.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                        .padding(18.dp),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Box(
                            modifier = Modifier
                                .width(44.dp)
                                .height(4.dp)
                                .background(accentColor)
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = activeSlide.kicker.uppercase().ifBlank { "SLIDE %02d".format(activeSlide.number) },
                                color = accentColor,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.2.sp
                            )
                            Text(
                                text = "%02d / %02d".format(activeSlide.number, state.slides.size),
                                color = textColor.copy(alpha = 0.65f),
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                        Spacer(Modifier.height(16.dp))
                        Text(
                            text = activeSlide.headline,
                            color = textColor,
                            fontSize = if (activeSlide.number == 1) 22.sp else 19.sp,
                            fontWeight = FontWeight.Bold,
                            lineHeight = 26.sp
                        )
                        Spacer(Modifier.height(12.dp))
                        Text(
                            text = activeSlide.body,
                            color = textColor.copy(alpha = 0.88f),
                            fontSize = 14.sp,
                            lineHeight = 20.sp
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = state.briefing.brandHandle.ifBlank { "@maestrosdaia" },
                            color = textColor.copy(alpha = 0.72f),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = if (activeSlide.number < state.slides.size) "DESLIZE →" else "SALVE",
                            color = accentColor,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }

        item {
            // Slide actions toolbar
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedButton(
                    onClick = { vm.moveActiveSlide(-1) },
                    enabled = state.activeSlideIndex > 0,
                    border = BorderStroke(1.dp, Slate700),
                    contentPadding = PaddingValues(horizontal = 8.dp)
                ) {
                    Icon(Icons.Default.KeyboardArrowLeft, contentDescription = "Mover antes", tint = Slate100)
                }
                OutlinedButton(
                    onClick = { vm.moveActiveSlide(1) },
                    enabled = state.activeSlideIndex < state.slides.lastIndex,
                    border = BorderStroke(1.dp, Slate700),
                    contentPadding = PaddingValues(horizontal = 8.dp)
                ) {
                    Icon(Icons.Default.KeyboardArrowRight, contentDescription = "Mover depois", tint = Slate100)
                }
                OutlinedButton(
                    onClick = { vm.duplicateActiveSlide() },
                    border = BorderStroke(1.dp, Slate700),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(15.dp), tint = Slate100)
                    Spacer(Modifier.width(4.dp))
                    Text("Duplicar", fontSize = 12.sp, color = Slate100)
                }
                OutlinedButton(
                    onClick = { vm.deleteActiveSlide() },
                    border = BorderStroke(1.dp, Rose400.copy(alpha = 0.5f))
                ) {
                    Icon(Icons.Default.Delete, contentDescription = "Remover", tint = Rose400, modifier = Modifier.size(16.dp))
                }
            }
        }

        item {
            SectionCard(title = "Editor Rápido — Slide S%02d".format(activeSlide.number)) {
                EditorialField("Kicker", activeSlide.kicker) { v ->
                    vm.updateSlide(state.activeSlideIndex) { it.copy(kicker = v) }
                }
                EditorialField("Headline", activeSlide.headline) { v ->
                    vm.updateSlide(state.activeSlideIndex) { it.copy(headline = v) }
                }
                EditorialField("Corpo", activeSlide.body, minLines = 3) { v ->
                    vm.updateSlide(state.activeSlideIndex) { it.copy(body = v) }
                }
                EditorialField("Nota de Direção de Arte", activeSlide.designTip) { v ->
                    vm.updateSlide(state.activeSlideIndex) { it.copy(designTip = v) }
                }
                Button(
                    onClick = { vm.exportActiveSlidePng() },
                    enabled = !state.isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = Emerald400, contentColor = Slate950)
                ) {
                    Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Salvar Slide S%02d em PNG HD".format(activeSlide.number), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun AuditStage(state: StudioUiState, vm: StudioViewModel) {
    val report = state.auditReport
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            SectionCard(title = "05. Auditoria Multidisciplinar 8D") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "%.1f / 100".format(report.compositeScore),
                            color = if (report.compositeScore >= 85) Emerald400 else Amber400,
                            fontSize = 26.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = FontFamily.Monospace
                        )
                        Text(
                            text = "Grau ${report.grade} · ${report.totalWords} palavras · %.0fs leitura".format(
                                report.estimatedReadSeconds
                            ),
                            color = Slate400,
                            fontSize = 12.sp
                        )
                    }
                    Text(
                        text = "WCAG %.1f:1\n%.1f bits/s".format(
                            report.wcagContrastRatio,
                            report.informationRateBitsPerSec
                        ),
                        color = Slate100,
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace
                    )
                }

                Spacer(Modifier.height(8.dp))
                AuditRadarChart(disciplines = report.disciplines)

                Spacer(Modifier.height(8.dp))
                Text(
                    text = "Retórica: Ethos ${report.ethosPct}% · Pathos ${report.pathosPct}% · Logos ${report.logosPct}%",
                    color = Amber400,
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace
                )

                Spacer(Modifier.height(10.dp))
                report.disciplines.forEach { d ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 3.dp),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(d.label, color = Slate100, fontSize = 12.sp)
                        Text(
                            "${d.score}/100",
                            color = if (d.score >= 85) Emerald400 else if (d.score >= 70) Amber400 else Rose400,
                            fontSize = 12.sp,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }

        if (report.findings.isEmpty()) {
            item {
                SectionCard(title = "Excelência Editorial Atingida") {
                    Text(
                        text = "Nenhuma pendência detectada nas 8 disciplinas. Carrossel pronto para publicação.",
                        color = Emerald400,
                        fontSize = 13.sp
                    )
                }
            }
        } else {
            items(report.findings, key = { it.id }) { finding ->
                FindingCard(finding = finding, onAutoFix = { action -> vm.applyAuditFix(action) }, onGoStep = { step ->
                    vm.selectStep(step)
                })
            }
        }
    }
}

@Composable
private fun FindingCard(
    finding: AuditFinding,
    onAutoFix: (String) -> Unit,
    onGoStep: (EditorialStep) -> Unit
) {
    val accent = when (finding.severity) {
        "critical" -> Rose400
        "warning" -> Amber400
        else -> Emerald400
    }
    Card(
        colors = CardDefaults.cardColors(containerColor = Slate900),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.45f)),
        shape = RoundedCornerShape(12.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    "${finding.disciplineId} · ${finding.disciplineLabel}",
                    color = accent,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "-${finding.deduction} pts",
                    color = Rose400,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace
                )
            }
            Text(finding.title, color = Slate100, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            Text(finding.detail, color = Slate400, fontSize = 12.sp, lineHeight = 17.sp)

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (finding.autoFixAction != null) {
                    Button(
                        onClick = { onAutoFix(finding.autoFixAction) },
                        colors = ButtonDefaults.buttonColors(containerColor = Emerald400, contentColor = Slate950),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.Build, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("Corrigir Agora", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
                if (finding.handoffStep != null) {
                    OutlinedButton(
                        onClick = { onGoStep(finding.handoffStep) },
                        border = BorderStroke(1.dp, Slate700),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Text(
                            "Abrir ${finding.handoffStep.code}. ${finding.handoffStep.label}",
                            fontSize = 12.sp,
                            color = Slate100
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PublishStage(state: StudioUiState, vm: StudioViewModel, onShare: () -> Unit) {
    val caption = vm.buildCaptionText(state.briefing, state.slides)
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            SectionCard(title = "06. Exportação Nativa em Lote & Compartilhamento") {
                Text(
                    text = "Exporta imagens PNG de alta definição diretamente para Imagens/CarrosselIA na galeria nativa do Android.",
                    color = Slate400,
                    fontSize = 12.sp
                )
                Spacer(Modifier.height(10.dp))
                Button(
                    onClick = { vm.exportAllSlidesPng() },
                    enabled = !state.isBusy,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = Amber400, contentColor = Slate950)
                ) {
                    Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Exportar Todos os ${state.slides.size} Slides (PNG HD)", fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(8.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = onShare,
                        modifier = Modifier.weight(1f),
                        border = BorderStroke(1.dp, Emerald400.copy(alpha = 0.6f))
                    ) {
                        Icon(Icons.Default.Share, contentDescription = null, tint = Emerald400, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Compartilhar Slide", color = Emerald400, fontSize = 12.sp)
                    }
                    OutlinedButton(
                        onClick = { vm.copyCaptionToClipboard() },
                        modifier = Modifier.weight(1f),
                        border = BorderStroke(1.dp, Slate700)
                    ) {
                        Icon(Icons.Default.ContentCopy, contentDescription = null, tint = Slate100, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Copiar Legenda", color = Slate100, fontSize = 12.sp)
                    }
                }
            }
        }

        item {
            SectionCard(title = "Prévia da Legenda Pronta") {
                Text(
                    text = caption,
                    color = Slate100,
                    fontSize = 13.sp,
                    lineHeight = 19.sp
                )
            }
        }
    }
}

@Composable
private fun SectionCard(title: String, content: @Composable () -> Unit) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Slate900),
        border = BorderStroke(1.dp, Slate800),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = title,
                color = Slate100,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold
            )
            content()
        }
    }
}

@Composable
private fun EditorialField(
    label: String,
    value: String,
    minLines: Int = 1,
    onValueChange: (String) -> Unit
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label, fontSize = 12.sp) },
        minLines = minLines,
        modifier = Modifier.fillMaxWidth(),
        textStyle = MaterialTheme.typography.bodyMedium.copy(color = Slate100)
    )
}

@Composable
private fun OptionSelectorRow(
    label: String,
    options: List<String>,
    selected: String,
    onSelect: (String) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, color = Slate400, fontSize = 12.sp, fontWeight = FontWeight.Medium)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            options.forEach { opt ->
                val isSelected = opt == selected
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (isSelected) Amber400.copy(alpha = 0.2f) else Slate950)
                        .border(1.dp, if (isSelected) Amber400 else Slate800, RoundedCornerShape(8.dp))
                        .clickable { onSelect(opt) }
                        .padding(horizontal = 10.dp, vertical = 7.dp)
                ) {
                    Text(
                        text = opt,
                        color = if (isSelected) Amber400 else Slate100,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
private fun ColorSwatch(hex: String) {
    Box(
        modifier = Modifier
            .size(18.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(parseComposeColor(hex, Slate800))
            .border(1.dp, Slate700, RoundedCornerShape(4.dp))
    )
}

private fun parseComposeColor(hex: String, fallback: Color): Color =
    runCatching { Color(android.graphics.Color.parseColor(hex)) }.getOrDefault(fallback)
