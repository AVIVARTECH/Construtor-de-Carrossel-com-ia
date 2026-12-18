#!/usr/bin/env bash
set -euo pipefail
echo "=== Carrossel IA Nativo (Kotlin + Compose) — Compilar e Instalar via USB ==="
command -v adb >/dev/null 2>&1 || { echo "ADB não encontrado. Abra esta pasta no Android Studio e clique em Run."; exit 1; }
command -v gradle >/dev/null 2>&1 || { echo "Gradle não encontrado no PATH. Abra esta pasta no Android Studio e clique em Run."; exit 1; }
adb devices
gradle assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p com.maestrosdaia.carrosselia.nativeapp -c android.intent.category.LAUNCHER 1
echo "Concluído! Carrossel IA Nativo instalado e aberto no seu dispositivo Android."
