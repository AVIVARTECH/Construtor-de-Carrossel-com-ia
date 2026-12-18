@echo off
echo ====================================================================
echo   Carrossel IA Nativo (Kotlin + Compose) - Compilar e Instalar USB
echo ====================================================================
where adb >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERRO] ADB nao encontrado no PATH. Abra esta pasta no Android Studio e clique em Run ^(Play^).
  pause
  exit /b 1
)
adb devices
where gradle >nul 2>nul
if %errorlevel% neq 0 (
  echo [INFO] Gradle CLI nao encontrado. Abra esta pasta no Android Studio e clique em Run ^(Play^).
  pause
  exit /b 1
)
call gradle assembleDebug
if %errorlevel% neq 0 (
  echo [ERRO] Falha na compilacao Gradle.
  pause
  exit /b 1
)
adb install -r app\build\outputs\apk\debug\app-debug.apk
adb shell monkey -p com.maestrosdaia.carrosselia.nativeapp -c android.intent.category.LAUNCHER 1
echo Concluido! Carrossel IA Nativo instalado e aberto no seu celular Android.
pause
