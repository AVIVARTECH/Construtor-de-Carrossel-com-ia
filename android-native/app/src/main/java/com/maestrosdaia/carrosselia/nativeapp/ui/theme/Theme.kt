package com.maestrosdaia.carrosselia.nativeapp.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Slate950 = Color(0xFF020617)
val Slate900 = Color(0xFF0F172A)
val Slate800 = Color(0xFF1E293B)
val Slate700 = Color(0xFF334155)
val Slate400 = Color(0xFF94A3B8)
val Slate100 = Color(0xFFF1F5F9)
val Amber400 = Color(0xFFFBBF24)
val Emerald400 = Color(0xFF34D399)
val Rose400 = Color(0xFFFB7185)

private val EditorialDarkColors = darkColorScheme(
    primary = Amber400,
    onPrimary = Slate950,
    secondary = Emerald400,
    onSecondary = Slate950,
    tertiary = Rose400,
    background = Slate950,
    onBackground = Slate100,
    surface = Slate900,
    onSurface = Slate100,
    surfaceVariant = Slate800,
    onSurfaceVariant = Slate400,
    outline = Slate700
)

@Composable
fun CarrosselStudioTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = EditorialDarkColors,
        content = content
    )
}
