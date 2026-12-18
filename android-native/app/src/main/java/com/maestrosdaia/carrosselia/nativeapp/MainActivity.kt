package com.maestrosdaia.carrosselia.nativeapp

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.maestrosdaia.carrosselia.nativeapp.ui.CarrosselStudioApp
import com.maestrosdaia.carrosselia.nativeapp.ui.theme.CarrosselStudioTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT)
        )
        setContent {
            CarrosselStudioTheme {
                CarrosselStudioApp()
            }
        }
    }
}
