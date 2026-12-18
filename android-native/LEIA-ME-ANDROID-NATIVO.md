# Carrossel IA — Versão Nativa Android (Kotlin + Jetpack Compose + Material 3)

Este projeto é uma implementação **100% nativa em Kotlin + Jetpack Compose** (sem WebView) do estúdio **Carrossel IA — Maestros da IA** (`com.maestrosdaia.carrosselia.nativeapp`), incluindo:

- **6 Etapas Editoriais Nativas (`01. Briefing → 02. Copy → 03. Design → 04. Slides → 05. Auditoria 8D → 06. Publicar`)** construídas com Material 3 e tema escuro editorial (`#020617` / `#FBBF24` / `#34D399`).
- **Briefing Inteligente** com matriz de 7 níveis (Familiaridade, Sensibilidade, Atualidade) + botão **Automático IA** conectado ao backend seguro.
- **Motor Nativo de Auditoria Multidisciplinar 8D (`EditorialAuditEngine.kt`)** com gráfico Radar Polar nativo em Compose Canvas, contraste WCAG 2.1 real, entropia de Shannon e correções cirúrgicas em 1 toque.
- **Renderizador Nativo em Alta Resolução (`NativeSlideRenderer.kt`)** via `android.graphics.Bitmap` + `Canvas` + `StaticLayout` salvando PNGs HD (1080×1350 / 1080×1920 / 1080×1080) diretamente na galeria (`MediaStore.Images` → `Imagens/CarrosselIA/`) e compartilhamento nativo do Android (`Share Sheet`).
- **Persistência Local Offline (`ProjectLocalStore.kt`)** salvando automaticamente briefing e slides no dispositivo.

## Como instalar no seu Android via cabo USB (Android Studio)
1. Extraia o ZIP em uma pasta curta sem acentos (ex.: `C:\CarrosselIANativo`).
2. Abra o **Android Studio** → **Open** → selecione a pasta extraída.
3. Aguarde o **Gradle Sync** (Gradle 8.10.2 + AGP 8.7.3 + Kotlin 2.0.21 + JDK 17).
4. Conecte seu celular Android via cabo USB com **Depuração USB** ativada e clique em **Run ▶** (ou **Build → Build Bundle(s) / APK(s) → Build APK(s)** para gerar o `.apk`).
