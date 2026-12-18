package com.maestrosdaia.carrosselia.nativeapp.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.maestrosdaia.carrosselia.nativeapp.model.DisciplineScore
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Amber400
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Emerald400
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.Slate700
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Native Jetpack Compose Canvas Polar Radar Chart visualizing all 8 editorial audit disciplines.
 */
@Composable
fun AuditRadarChart(
    disciplines: List<DisciplineScore>,
    modifier: Modifier = Modifier
) {
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(210.dp)
    ) {
        if (disciplines.isEmpty()) return@Canvas
        val cx = size.width / 2f
        val cy = size.height / 2f
        val radius = min(size.width, size.height) * 0.40f
        val n = disciplines.size

        // Concentric grid rings (25%, 50%, 75%, 100%)
        listOf(0.25f, 0.5f, 0.75f, 1.0f).forEach { factor ->
            val ringPath = Path()
            for (i in 0 until n) {
                val angle = -PI / 2.0 + (2.0 * PI * i / n)
                val x = cx + (radius * factor * cos(angle)).toFloat()
                val y = cy + (radius * factor * sin(angle)).toFloat()
                if (i == 0) ringPath.moveTo(x, y) else ringPath.lineTo(x, y)
            }
            ringPath.close()
            drawPath(ringPath, color = Slate700.copy(alpha = 0.65f), style = Stroke(width = 1.5f))
        }

        // Radial spokes
        for (i in 0 until n) {
            val angle = -PI / 2.0 + (2.0 * PI * i / n)
            val end = Offset(
                cx + (radius * cos(angle)).toFloat(),
                cy + (radius * sin(angle)).toFloat()
            )
            drawLine(color = Slate700.copy(alpha = 0.55f), start = Offset(cx, cy), end = end, strokeWidth = 1.2f)
        }

        // Data polygon
        val dataPath = Path()
        val vertices = mutableListOf<Offset>()
        disciplines.forEachIndexed { idx, d ->
            val angle = -PI / 2.0 + (2.0 * PI * idx / n)
            val ratio = (d.score.coerceIn(0, 100) / 100f)
            val pt = Offset(
                cx + (radius * ratio * cos(angle)).toFloat(),
                cy + (radius * ratio * sin(angle)).toFloat()
            )
            vertices.add(pt)
            if (idx == 0) dataPath.moveTo(pt.x, pt.y) else dataPath.lineTo(pt.x, pt.y)
        }
        dataPath.close()

        drawPath(dataPath, color = Amber400.copy(alpha = 0.22f))
        drawPath(dataPath, color = Amber400, style = Stroke(width = 3f))

        vertices.forEachIndexed { idx, pt ->
            val score = disciplines[idx].score
            val dotColor = if (score >= 85) Emerald400 else Amber400
            drawCircle(color = dotColor, radius = 6f, center = pt)
        }
    }
}
