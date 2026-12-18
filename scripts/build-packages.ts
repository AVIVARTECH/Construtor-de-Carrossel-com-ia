import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import esbuild from 'esbuild';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const DOWNLOADS_DIR = path.join(ROOT, 'public', 'downloads');

const DEFAULT_BACKEND_ORIGIN =
  process.env.STANDALONE_API_ORIGIN ||
  'https://ais-pre-rbadjrli33o54fodw224c7-287070935420.us-west2.run.app';

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Generates a crisp RGBA PNG icon for Carrossel IA (#020617 slate + #FBBF24 amber editorial emblem).
 * Supports standard square, round, and PWA maskable (15% safe-zone padding) layouts.
 */
function generateStudioIconPng(size: number, round: boolean, maskable = false): Buffer {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const center = (size - 1) / 2;
  const maxRadius = size * 0.48;
  // For maskable icons, shrink emblem inside the central 70% safe zone (15% margin on every side)
  const scale = maskable ? 0.72 : 1.0;
  const offset = (1 - scale) / 2;

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type None
    const ny = (y / size - offset) / scale;

    for (let x = 0; x < size; x += 1) {
      const idx = rowStart + 1 + x * 4;
      const nx = (x / size - offset) / scale;
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (round && dist > maxRadius) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      const inBar1 = ny >= 0.30 && ny <= 0.38 && nx >= 0.24 && nx <= 0.76;
      const inBar2 = ny >= 0.46 && ny <= 0.54 && nx >= 0.24 && nx <= 0.62;
      const inBar3 = ny >= 0.62 && ny <= 0.70 && nx >= 0.24 && nx <= 0.70;
      const onRing =
        !maskable &&
        (round
          ? dist >= maxRadius - Math.max(1.5, size * 0.035)
          : nx <= 0.05 || nx >= 0.95 || ny <= 0.05 || ny >= 0.95);

      if (inBar1 || inBar2 || inBar3) {
        raw[idx] = 0xfb;
        raw[idx + 1] = 0xbf;
        raw[idx + 2] = 0x24;
        raw[idx + 3] = 0xff;
      } else if (onRing) {
        raw[idx] = 0x1e;
        raw[idx + 1] = 0x29;
        raw[idx + 2] = 0x3b;
        raw[idx + 3] = 0xff;
      } else {
        raw[idx] = 0x02;
        raw[idx + 1] = 0x06;
        raw[idx + 2] = 0x17;
        raw[idx + 3] = 0xff;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function generatePublicPwaIcons(): void {
  const publicDir = path.join(ROOT, 'public');
  ensureDir(publicDir);
  fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), generateStudioIconPng(192, false, false));
  fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), generateStudioIconPng(512, false, false));
  fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), generateStudioIconPng(512, false, true));
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generateStudioIconPng(180, false, false));
}

function addDirectoryToZip(
  zip: JSZip,
  sourceDir: string,
  zipPrefix = '',
  shouldSkip?: (relPath: string) => boolean
): number {
  let count = 0;
  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
  for (const entry of entries) {
    const absPath = path.join(sourceDir, entry.name);
    const relPath = path.relative(ROOT, absPath).replace(/\\/g, '/');
    if (shouldSkip && shouldSkip(relPath)) continue;
    const targetPath = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      count += addDirectoryToZip(zip, absPath, targetPath, shouldSkip);
    } else if (entry.isFile()) {
      zip.file(targetPath, fs.readFileSync(absPath));
      count += 1;
    }
  }
  return count;
}

function escapeInlineScript(js: string): string {
  // Prevent accidental </script> termination inside string literals
  return js.replace(/<\/script/gi, '<\\/script');
}

function buildStandaloneRuntimeBridgeScript(): string {
  return `(function(){
  try {
    var proto = window.location && window.location.protocol;
    var host = window.location && window.location.hostname;
    if ((proto === 'file:' || host === 'appassets.androidplatform.net') && !window.__MAESTRO_API_BASE__) {
      window.__MAESTRO_API_BASE__ = ${JSON.stringify(DEFAULT_BACKEND_ORIGIN)};
    }
    // Native Android WebView Blob/DataURL download interceptor for PNG/JPEG/WebP/PDF/ZIP/JSON
    if (window.AndroidDownloadBridge && typeof window.AndroidDownloadBridge.saveBase64File === 'function') {
      var origClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function() {
        var dl = this.getAttribute('download');
        var href = this.getAttribute('href') || '';
        if (dl && (href.indexOf('blob:') === 0 || href.indexOf('data:') === 0)) {
          try {
            if (href.indexOf('data:') === 0) {
              var parts = href.split(',');
              var mimeMatch = parts[0].match(/data:([^;]+);/);
              var mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
              window.AndroidDownloadBridge.saveBase64File(dl, mime, parts[1] || '');
              return;
            }
            fetch(href).then(function(r){ return r.blob(); }).then(function(blob){
              var reader = new FileReader();
              reader.onloadend = function() {
                var res = String(reader.result || '');
                var b64 = res.indexOf(',') >= 0 ? res.split(',')[1] : '';
                window.AndroidDownloadBridge.saveBase64File(dl, blob.type || 'application/octet-stream', b64);
              };
              reader.readAsDataURL(blob);
            });
            return;
          } catch (e) {}
        }
        return origClick.apply(this, arguments);
      };
    }
  } catch (e) {}
})();`;
}

async function buildSingleFileHtml(): Promise<{ htmlPath: string; htmlContent: string; jsSizeKb: number; cssSizeKb: number }> {
  console.log('[1/5] Gerando ícones PWA (PNG 192/512/maskable/180) e executando build Vite (dist/)...');
  generatePublicPwaIcons();
  execSync('npx vite build', { cwd: ROOT, stdio: 'inherit' });

  const assetsDir = path.join(DIST_DIR, 'assets');
  const cssFiles = fs
    .readdirSync(assetsDir)
    .filter((f) => f.endsWith('.css'))
    .sort();
  if (cssFiles.length === 0) {
    throw new Error('Nenhum arquivo CSS encontrado em dist/assets após vite build.');
  }
  const combinedCss = cssFiles
    .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
    .join('\n');

  console.log('[2/5] Compilando bundle IIFE autocontido via esbuild para execução HTML5 (inclusive file://)...');
  const esbuildResult = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'main.tsx')],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: ['es2020', 'chrome90', 'safari15'],
    minify: true,
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.MODE': '"production"',
      'import.meta.env.PROD': 'true',
      'import.meta.env.DEV': 'false',
    },
    loader: {
      '.css': 'empty',
      '.png': 'dataurl',
      '.jpg': 'dataurl',
      '.jpeg': 'dataurl',
      '.svg': 'dataurl',
      '.webp': 'dataurl',
      '.woff2': 'dataurl',
    },
    alias: {
      '@': ROOT,
    },
  });

  const jsOutput = esbuildResult.outputFiles.find((f) => f.path.endsWith('.js')) || esbuildResult.outputFiles[0];
  if (!jsOutput || jsOutput.text.length < 50_000) {
    throw new Error('Falha ao gerar bundle JS autocontido via esbuild.');
  }

  // Validate syntax of generated JS via Node parser
  const tempCheckPath = path.join(DIST_DIR, '.standalone-syntax-check.cjs');
  fs.writeFileSync(tempCheckPath, jsOutput.text, 'utf8');
  try {
    execSync(`node --check "${tempCheckPath}"`, { cwd: ROOT, stdio: 'pipe' });
  } finally {
    if (fs.existsSync(tempCheckPath)) fs.unlinkSync(tempCheckPath);
  }

  const indexTemplate = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const headMatch = indexTemplate.match(/<head>([\s\S]*?)<\/head>/i);
  const headInner = (headMatch ? headMatch[1] : '<meta charset="UTF-8" /><title>Carrossel IA — Maestros da IA</title>')
    .replace(/<link[^>]+href=["']\/(?:manifest\.webmanifest|icon\.svg|apple-touch-icon\.png)["'][^>]*>\s*/gi, '');

  const bridgeScript = buildStandaloneRuntimeBridgeScript();
  const safeBundleJs = escapeInlineScript(jsOutput.text);

  const htmlContent = `<!doctype html>
<html lang="pt-BR" class="dark">
  <head>${headInner}
    <style id="maestro-standalone-css">${combinedCss}</style>
    <script id="maestro-runtime-bridge">${bridgeScript}</script>
  </head>
  <body class="bg-slate-950 text-slate-100 antialiased selection:bg-amber-500/30 selection:text-amber-200">
    <div id="root"></div>
    <script id="maestro-standalone-app">${safeBundleJs}</script>
  </body>
</html>
`;

  // Security & integrity assertions on generated HTML5 file
  if (/GEMINI_API_KEY\s*[:=]\s*["']AIza/i.test(htmlContent)) {
    throw new Error('ERRO DE SEGURANÇA: Chave Gemini detectada no HTML gerado!');
  }
  if (/<script[^>]+src=["']\.\//i.test(htmlContent)) {
    throw new Error('ERRO DE EMPACOTAMENTO: Referência externa ./ encontrada no HTML único!');
  }

  ensureDir(DOWNLOADS_DIR);
  const htmlPath = path.join(DOWNLOADS_DIR, 'carrossel-ia-app-html5.html');
  fs.writeFileSync(htmlPath, htmlContent, 'utf8');

  return {
    htmlPath,
    htmlContent,
    jsSizeKb: Math.round(jsOutput.text.length / 1024),
    cssSizeKb: Math.round(combinedCss.length / 1024),
  };
}

async function buildHtml5Zip(standaloneHtml: string): Promise<string> {
  console.log('[3/5] Empacotando Build Web HTML5 completa (carrossel-ia-build-html.zip)...');
  const zip = new JSZip();
  zip.file('carrossel-ia-app-html5.html', standaloneHtml);
  addDirectoryToZip(zip, DIST_DIR, 'web', (rel) => rel.includes('downloads/'));
  zip.file(
    'LEIA-ME-HTML5.md',
    `# Carrossel IA — Maestros da IA (Versão HTML5 Independente)

## Opção 1 — Arquivo Único (Mais Rápido)
- Abra **\`carrossel-ia-app-html5.html\`** diretamente com duplo clique no Chrome, Edge, Safari ou Firefox (inclusive no celular).
- Todo o React, Tailwind CSS, motor de Briefing, Copilotos, Estúdio de Slides, Auditoria 8D e exportação PNG/JPEG/WebP/PDF/ZIP está embutido dentro desse único arquivo.

## Opção 2 — Hospedagem Estática (Pasta \`web/\`)
- Envie o conteúdo da pasta \`web/\` para Netlify, Vercel, Cloudflare Pages, GitHub Pages, Nginx ou Apache.

## Conexão com IA (Backend Seguro)
- Por segurança, nenhuma chave privada da API Gemini é embutida no HTML.
- Por padrão, quando aberto via \`file://\`, o app aponta para o backend publicado em nuvem (\`${DEFAULT_BACKEND_ORIGIN}\`).
- Para apontar para outro servidor próprio, defina \`localStorage.setItem('maestro_api_base_url', 'https://seu-servidor.com')\` no console do navegador.
`
  );

  const outPath = path.join(DOWNLOADS_DIR, 'carrossel-ia-build-html.zip');
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  fs.writeFileSync(outPath, buf);
  return outPath;
}

async function buildAndroidApkProjectZip(standaloneHtml: string): Promise<string> {
  console.log('[4/5] Construindo Projeto Android Studio / Gradle APK (100% paridade)...');
  const zip = new JSZip();

  // Root Gradle files
  zip.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "CarrosselIA"
include(":app")
`
  );

  zip.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`
  );

  zip.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`
  );

  zip.file(
    'gradle/wrapper/gradle-wrapper.properties',
    `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.10.2-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`
  );

  zip.file(
    'app/build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.maestrosdaia.carrosselia"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.maestrosdaia.carrosselia"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.android.material:material:1.12.0")
}
`
  );

  zip.file('app/proguard-rules.pro', '# Keep JS bridge methods intact\n-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }\n');

  zip.file(
    'app/src/main/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.CarrosselIA"
        android:usesCleartextTraffic="false">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`
  );

  zip.file(
    'app/src/main/java/com/maestrosdaia/carrosselia/MainActivity.kt',
    `package com.maestrosdaia.carrosselia

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import java.io.File
import java.io.FileOutputStream

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val results: Array<Uri>? = if (result.resultCode == Activity.RESULT_OK) {
            val data = result.data
            when {
                data?.clipData != null -> Array(data.clipData!!.itemCount) { i ->
                    data.clipData!!.getItemAt(i).uri
                }
                data?.data != null -> arrayOf(data.data!!)
                else -> null
            }
        } else null
        filePathCallback?.onReceiveValue(results)
        filePathCallback = null
    }

    private val audioPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { /* Permission handled gracefully by WebChromeClient */ }

    inner class AndroidDownloadBridge {
        @JavascriptInterface
        fun saveBase64File(filename: String, mimeType: String, base64Data: String) {
            try {
                val safeName = filename.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "carrossel-ia-export.bin" }
                val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, mimeType)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CarrosselIA")
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri != null) {
                        contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    }
                } else {
                    val dir = File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "CarrosselIA")
                    if (!dir.exists()) dir.mkdirs()
                    FileOutputStream(File(dir, safeName)).use { it.write(bytes) }
                }
                runOnUiThread {
                    Toast.makeText(this@MainActivity, "Salvo em Downloads/CarrosselIA/$safeName", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this@MainActivity, "Erro ao salvar arquivo: \${e.message}", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val studioBg = Color.parseColor("#020617")
        window.statusBarColor = studioBg
        window.navigationBarColor = studioBg
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        val rootContainer = FrameLayout(this).apply {
            setBackgroundColor(studioBg)
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = WebView(this).apply {
            setBackgroundColor(studioBg)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = false
                allowContentAccess = true
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                useWideViewPort = true
                loadWithOverviewMode = true
                builtInZoomControls = false
            }
            CookieManager.getInstance().apply {
                setAcceptCookie(true)
                setAcceptThirdPartyCookies(this@apply, true)
            }
            addJavascriptInterface(AndroidDownloadBridge(), "AndroidDownloadBridge")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val host = request.url.host ?: return false
                    if (host == "appassets.androidplatform.net") {
                        return false
                    }
                    // Open external social/share links in device browser
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, request.url))
                        true
                    } catch (_: Exception) {
                        false
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView,
                    filePathCallback: ValueCallback<Array<Uri>>,
                    fileChooserParams: FileChooserParams
                ): Boolean {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback
                    return try {
                        val intent = fileChooserParams.createIntent()
                        fileChooserLauncher.launch(intent)
                        true
                    } catch (_: Exception) {
                        this@MainActivity.filePathCallback = null
                        false
                    }
                }

                override fun onPermissionRequest(request: PermissionRequest) {
                    if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED
                    ) {
                        audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                    }
                    runOnUiThread { request.grant(request.resources) }
                }
            }
        }

        rootContainer.addView(webView)
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }

        setContentView(rootContainer)
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }
}
`
  );

  // Android Resources
  zip.file(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Carrossel IA</string>
</resources>
`
  );
  zip.file(
    'app/src/main/res/values/colors.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="studio_bg">#020617</color>
    <color name="studio_accent">#FBBF24</color>
</resources>
`
  );
  zip.file(
    'app/src/main/res/values/styles.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.CarrosselIA" parent="Theme.MaterialComponents.DayNight.NoActionBar">
        <item name="android:windowBackground">@color/studio_bg</item>
        <item name="android:statusBarColor">@color/studio_bg</item>
        <item name="android:navigationBarColor">@color/studio_bg</item>
        <item name="colorPrimary">@color/studio_accent</item>
    </style>
</resources>
`
  );
  zip.file(
    'app/src/main/res/drawable/ic_launcher_foreground.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#020617"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:fillColor="#FBBF24"
        android:pathData="M28,34h52v8h-52zM28,50h38v8h-38zM28,66h46v8h-46z" />
</vector>
`
  );
  zip.file(
    'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/studio_bg" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`
  );
  zip.file(
    'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/studio_bg" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`
  );

  // Pre-API 26 raster PNG mipmap icons (ensures zero AAPT2 resource errors on minSdk 24+)
  const mipmapDensities: Array<[string, number]> = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ];
  for (const [folder, px] of mipmapDensities) {
    zip.file(`app/src/main/res/${folder}/ic_launcher.png`, generateStudioIconPng(px, false));
    zip.file(`app/src/main/res/${folder}/ic_launcher_round.png`, generateStudioIconPng(px, true));
  }

  // Embed the 100% compiled HTML5 app directly inside assets/www/index.html (full parity!)
  zip.file('app/src/main/assets/www/index.html', standaloneHtml);

  // Automated GitHub Actions APK compiler (zero local Android Studio needed!)
  zip.file(
    '.github/workflows/build-android-apk.yml',
    `name: Build Android APK (Carrossel IA)

on:
  workflow_dispatch:
  push:
    branches: [ main, master ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10.2'

      - name: Build Debug & Release Unsigned APK
        run: gradle assembleDebug assembleRelease --no-daemon

      - name: Upload APK Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: carrossel-ia-android-apk
          path: |
            app/build/outputs/apk/debug/*.apk
            app/build/outputs/apk/release/*.apk
`
  );

  zip.file(
    'build-apk.sh',
    `#!/usr/bin/env bash
set -euo pipefail
echo "Compilando Carrossel IA APK..."
if command -v gradle >/dev/null 2>&1; then
  gradle assembleDebug
  echo "APK pronto em: app/build/outputs/apk/debug/app-debug.apk"
else
  echo "Instale o Android Studio ou Gradle 8.10+ (JDK 17) e execute: gradle assembleDebug"
  exit 1
fi
`
  );

  zip.file(
    'build-apk.bat',
    `@echo off
echo Compilando Carrossel IA APK...
where gradle >nul 2>nul
if %errorlevel% neq 0 (
  echo Instale o Android Studio ou Gradle 8.10+ ^(JDK 17^) e execute: gradle assembleDebug
  exit /b 1
)
gradle assembleDebug
echo APK pronto em: app\\build\\outputs\\apk\\debug\\app-debug.apk
`
  );

  zip.file(
    'instalar-via-usb.bat',
    `@echo off
echo ============================================================
echo   Carrossel IA - Compilar e Instalar APK via Cabo USB (ADB)
echo ============================================================
where adb >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERRO] ADB nao encontrado no PATH. Abra esta pasta no Android Studio e clique em Run ^(Play^).
  pause
  exit /b 1
)
echo Verificando celular Android conectado via USB...
adb devices
where gradle >nul 2>nul
if %errorlevel% neq 0 (
  echo [INFO] Gradle CLI nao encontrado no PATH. Use o Android Studio ^(Run / Build APK^).
  pause
  exit /b 1
)
echo Compilando APK...
call gradle assembleDebug
if %errorlevel% neq 0 (
  echo [ERRO] Falha na compilacao Gradle.
  pause
  exit /b 1
)
echo Instalando APK no celular via USB...
adb install -r app\\build\\outputs\\apk\\debug\\app-debug.apk
adb shell monkey -p com.maestrosdaia.carrosselia -c android.intent.category.LAUNCHER 1
echo Concluido! Carrossel IA instalado e aberto no seu Android.
pause
`
  );

  zip.file(
    'instalar-via-usb.sh',
    `#!/usr/bin/env bash
set -euo pipefail
echo "=== Carrossel IA — Compilar e Instalar APK via Cabo USB (ADB) ==="
command -v adb >/dev/null 2>&1 || { echo "ADB não encontrado. Abra esta pasta no Android Studio e clique em Run."; exit 1; }
command -v gradle >/dev/null 2>&1 || { echo "Gradle não encontrado no PATH. Abra esta pasta no Android Studio e clique em Run."; exit 1; }
adb devices
gradle assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p com.maestrosdaia.carrosselia -c android.intent.category.LAUNCHER 1
echo "Concluído! Carrossel IA instalado e aberto no seu dispositivo Android."
`
  );

  zip.file(
    'PROMPT-AI-STUDIO-ANDROID.txt',
    `Crie um aplicativo Android nativo em Kotlin (package com.maestrosdaia.carrosselia, nome "Carrossel IA", tema escuro #020617 com destaque #FBBF24) que encapsula em tela cheia a versão publicada do estúdio Carrossel IA — Maestros da IA:

URL principal do aplicativo:
${DEFAULT_BACKEND_ORIGIN}

Requisitos obrigatórios do aplicativo Android:
1. MainActivity com WebView em tela cheia usando fundo #020617, JavaScript ativado, DOM Storage, Database, CookieManager (inclusive third-party cookies), WebSettings.MIXED_CONTENT_NEVER_ALLOW e suporte completo a Edge-to-Edge (WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()).
2. Ponte nativa @JavascriptInterface chamada "AndroidDownloadBridge" com o método saveBase64File(filename: String, mimeType: String, base64Data: String) que salva PNG, JPEG, WebP, PDF, ZIP e JSON diretamente em MediaStore.Downloads (Downloads/CarrosselIA/) com notificação Toast.
3. Suporte a upload de imagens da galeria via WebChromeClient.onShowFileChooser (ActivityResultContracts.StartActivityForResult) e permissão RECORD_AUDIO para o Mentor de Voz.
4. Botão Voltar físico navegando no histórico da WebView antes de fechar o app, e abertura de links externos (Instagram, LinkedIn, WhatsApp) no navegador/app do celular.
5. Permissão INTERNET, ACCESS_NETWORK_STATE, RECORD_AUDIO e MODIFY_AUDIO_SETTINGS no AndroidManifest.xml.
`
  );

  zip.file(
    'LEIA-ME-ANDROID-APK.md',
    `# Carrossel IA — Projeto Android Studio (Pronto para Gerar APK)

Este pacote contém o projeto Android completo em Kotlin + Gradle (\`com.maestrosdaia.carrosselia\`) com **100% de paridade funcional** com a versão Web/HTML5 já embutida em \`app/src/main/assets/www/index.html\`, incluindo:
- \`WebViewAssetLoader\` seguro (\`https://appassets.androidplatform.net/\`) garantindo IndexedDB, Canvas HD, PDF, ZIP e localStorage nativos.
- Suporte nativo a **Android 15 (API 35)** com \`WindowInsetsCompat\` (barra de status, notch e teclado sem sobreposição).
- Ícones adaptativos (\`mipmap-anydpi-v26\`) e raster PNG (\`mdpi\` a \`xxxhdpi\`) compatíveis do Android 7 (API 24) ao Android 15 (API 35).
- \`gradle/wrapper/gradle-wrapper.properties\` pré-configurado para Gradle 8.10.2 + AGP 8.7.3 + Kotlin 2.0.21.
- Ponte nativa \`AndroidDownloadBridge\` salvando PNG, JPEG, WebP, PDF, ZIP e JSON direto em \`Downloads/CarrosselIA/\`.
- Seletor nativo de galeria/arquivos (\`onShowFileChooser\`) e permissão de microfone para o Mentor de Voz.

## Passo a Passo no Android Studio (Recomendado)
1. **Extraia o ZIP** em uma pasta curta sem acentos (ex.: \`C:\\CarrosselIA\` ou \`~/CarrosselIA\`).
2. Abra o **Android Studio** → clique em **Open** → selecione a pasta extraída.
3. Aguarde o **Gradle Sync** automático terminar (usa **JDK 17** — se o Android Studio pedir, vá em *Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK* e selecione **jbr-17** ou **JetBrains Runtime 17 / 21**).
4. Para gerar o APK de teste instalável imediatamente:
   - Menu superior: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
   - Ao finalizar, clique em **locate** na notificação (ou abra \`app/build/outputs/apk/debug/app-debug.apk\`).
5. Para gerar o APK assinado de produção (Google Play / distribuição):
   - Menu superior: **Build → Generate Signed App Bundle or APK → APK → Create new...** (crie sua keystore) → selecione **release**.
6. Copie o arquivo \`.apk\` para o celular Android e instale (ou clique no botão **Run ▶** com o celular conectado via USB).

## Alternativa em Nuvem (GitHub Actions)
- Se preferir compilar sem instalar o Android Studio, basta subir a pasta para o GitHub e rodar **Actions → Build Android APK (Carrossel IA) → Run workflow**.
`
  );

  const outPath = path.join(DOWNLOADS_DIR, 'carrossel-ia-android-apk-projeto.zip');
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  fs.writeFileSync(outPath, buf);
  return outPath;
}

async function buildNativeAndroidComposeZip(): Promise<string> {
  console.log('[5/6] Empacotando Projeto Android NATIVO Kotlin + Jetpack Compose (carrossel-ia-android-nativo-compose.zip)...');
  const nativeDir = path.join(ROOT, 'android-native');
  const mipmapDensities: Array<[string, number]> = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ];
  for (const [folder, px] of mipmapDensities) {
    const targetFolder = path.join(nativeDir, 'app', 'src', 'main', 'res', folder);
    ensureDir(targetFolder);
    fs.writeFileSync(path.join(targetFolder, 'ic_launcher.png'), generateStudioIconPng(px, false));
    fs.writeFileSync(path.join(targetFolder, 'ic_launcher_round.png'), generateStudioIconPng(px, true));
  }

  const zip = new JSZip();
  addDirectoryToZip(zip, nativeDir, '', (rel) =>
    rel.includes('/build/') || rel.includes('/.gradle/') || rel.includes('/.idea/')
  );

  const outPath = path.join(DOWNLOADS_DIR, 'carrossel-ia-android-nativo-compose.zip');
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  fs.writeFileSync(outPath, buf);
  return outPath;
}

async function buildFullSourceZip(): Promise<string> {
  console.log('[6/6] Empacotando Código-Fonte Completo (carrossel-ia-projeto-completo.zip)...');
  const zip = new JSZip();
  const skipPrefixes = [
    'node_modules',
    'dist',
    '.git',
    '.aistudio',
    'public/downloads',
  ];
  const skipFiles = new Set(['.env', '.env.local', '.env.production']);
  addDirectoryToZip(zip, ROOT, '', (rel) => {
    if (skipFiles.has(rel)) return true;
    return skipPrefixes.some((p) => rel === p || rel.startsWith(`${p}/`));
  });

  const outPath = path.join(DOWNLOADS_DIR, 'carrossel-ia-projeto-completo.zip');
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  fs.writeFileSync(outPath, buf);
  return outPath;
}

async function verifyArtifacts(paths: {
  htmlPath: string;
  htmlZipPath: string;
  androidZipPath: string;
  androidNativeZipPath: string;
  sourceZipPath: string;
}): Promise<void> {
  console.log('\n[AUDITORIA DE INTEGRIDADE DOS PACOTES]');
  const htmlText = fs.readFileSync(paths.htmlPath, 'utf8');
  if (!htmlText.startsWith('<!doctype html>') || !htmlText.includes('id="root"') || !htmlText.includes('maestro-standalone-app')) {
    throw new Error('Falha na verificação estrutural do arquivo HTML5 único.');
  }

  const checkZip = async (zipPath: string, requiredEntries: string[]) => {
    const data = fs.readFileSync(zipPath);
    const loaded = await JSZip.loadAsync(data);
    const names = Object.keys(loaded.files);
    for (const req of requiredEntries) {
      if (!loaded.files[req]) {
        throw new Error(`Entrada obrigatória ausente em ${path.basename(zipPath)}: ${req}`);
      }
    }
    const sizeMb = (data.byteLength / (1024 * 1024)).toFixed(2);
    console.log(`  OK ${path.basename(zipPath)} — ${names.length} entradas (${sizeMb} MB)`);
  };

  console.log(
    `  OK ${path.basename(paths.htmlPath)} — ${(Buffer.byteLength(htmlText, 'utf8') / (1024 * 1024)).toFixed(2)} MB (inline CSS + IIFE JS validado com node --check)`
  );
  await checkZip(paths.htmlZipPath, ['carrossel-ia-app-html5.html', 'web/index.html', 'LEIA-ME-HTML5.md']);
  await checkZip(paths.androidZipPath, [
    'settings.gradle.kts',
    'build.gradle.kts',
    'gradle.properties',
    'gradle/wrapper/gradle-wrapper.properties',
    'app/build.gradle.kts',
    'app/src/main/AndroidManifest.xml',
    'app/src/main/java/com/maestrosdaia/carrosselia/MainActivity.kt',
    'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    'app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png',
    'app/src/main/assets/www/index.html',
    'instalar-via-usb.bat',
    'instalar-via-usb.sh',
    'PROMPT-AI-STUDIO-ANDROID.txt',
    '.github/workflows/build-android-apk.yml',
  ]);
  await checkZip(paths.androidNativeZipPath, [
    'settings.gradle.kts',
    'build.gradle.kts',
    'gradle.properties',
    'gradle/wrapper/gradle-wrapper.properties',
    'app/build.gradle.kts',
    'app/src/main/AndroidManifest.xml',
    'app/src/main/java/com/maestrosdaia/carrosselia/nativeapp/MainActivity.kt',
    'app/src/main/java/com/maestrosdaia/carrosselia/nativeapp/model/EditorialModels.kt',
    'app/src/main/java/com/maestrosdaia/carrosselia/nativeapp/engine/EditorialAuditEngine.kt',
    'app/src/main/java/com/maestrosdaia/carrosselia/nativeapp/network/MaestroApiClient.kt',
    'app/src/main/java/com/maestrosdaia/carrosselia/nativeapp/export/NativeSlideRenderer.kt',
    'app/src/main/java/com/maestrosdaia/carrosselia/nativeapp/ui/CarrosselStudioApp.kt',
    'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    'instalar-via-usb.bat',
    'instalar-via-usb.sh',
    '.github/workflows/build-android-native-apk.yml',
  ]);
  await checkZip(paths.sourceZipPath, ['package.json', 'server.ts', 'src/App.tsx', 'scripts/build-packages.ts', 'android-native/app/build.gradle.kts']);
  console.log('\nTodos os 5 pacotes foram compilados e auditados com sucesso!');
}

async function main(): Promise<void> {
  const { htmlPath, htmlContent } = await buildSingleFileHtml();
  const htmlZipPath = await buildHtml5Zip(htmlContent);
  const androidZipPath = await buildAndroidApkProjectZip(htmlContent);
  const androidNativeZipPath = await buildNativeAndroidComposeZip();
  const sourceZipPath = await buildFullSourceZip();
  await verifyArtifacts({ htmlPath, htmlZipPath, androidZipPath, androidNativeZipPath, sourceZipPath });
}

main().catch((err) => {
  console.error('Erro ao empacotar aplicativo:', err);
  process.exit(1);
});
