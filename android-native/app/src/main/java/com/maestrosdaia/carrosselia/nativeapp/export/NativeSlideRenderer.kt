package com.maestrosdaia.carrosselia.nativeapp.export

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import com.maestrosdaia.carrosselia.nativeapp.model.CarouselBriefing
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialCatalog
import com.maestrosdaia.carrosselia.nativeapp.model.SlideItem
import java.io.File
import java.io.FileOutputStream

/**
 * Native Android high-resolution Bitmap + Canvas renderer for Carrossel IA slides.
 * Exports crisp 1080px PNGs directly to MediaStore.Images/Downloads and Android Share Sheet.
 */
object NativeSlideRenderer {

    fun renderSlideBitmap(
        briefing: CarouselBriefing,
        slide: SlideItem,
        totalSlides: Int
    ): Bitmap {
        val format = EditorialCatalog.formatById(briefing.formatId)
        val palette = EditorialCatalog.paletteById(briefing.paletteId)
        val w = format.widthPx
        val h = format.heightPx

        val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val bgColor = runCatching { Color.parseColor(palette.bgHex) }.getOrDefault(Color.parseColor("#020617"))
        val surfaceColor = runCatching { Color.parseColor(palette.surfaceHex) }.getOrDefault(Color.parseColor("#0F172A"))
        val textColor = runCatching { Color.parseColor(palette.textHex) }.getOrDefault(Color.WHITE)
        val accentColor = runCatching { Color.parseColor(palette.accentHex) }.getOrDefault(Color.parseColor("#FBBF24"))

        // Full-bleed background
        canvas.drawColor(bgColor)

        // Subtle editorial frame card
        val margin = w * 0.075f
        val framePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = surfaceColor
            style = Paint.Style.FILL
        }
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            alpha = 65
            style = Paint.Style.STROKE
            strokeWidth = 3f
        }
        val cardRect = RectF(margin, margin, w - margin, h - margin)
        canvas.drawRoundRect(cardRect, 36f, 36f, framePaint)
        canvas.drawRoundRect(cardRect, 36f, 36f, borderPaint)

        val contentLeft = margin + w * 0.065f
        val contentWidth = (w - 2 * contentLeft).toInt().coerceAtLeast(200)

        // Top accent bar + kicker
        val barPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = accentColor }
        canvas.drawRect(contentLeft, margin + 72f, contentLeft + 92f, margin + 80f, barPaint)

        val kickerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            textSize = 30f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            letterSpacing = 0.12f
        }
        canvas.drawText(
            slide.kicker.uppercase().ifBlank { "SLIDE %02d".format(slide.number) },
            contentLeft,
            margin + 132f,
            kickerPaint
        )

        // Slide counter top-right
        val counterPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = textColor
            alpha = 165
            textSize = 28f
            typeface = Typeface.MONOSPACE
            textAlign = Paint.Align.RIGHT
        }
        canvas.drawText(
            "%02d / %02d".format(slide.number, totalSlides),
            w - contentLeft,
            margin + 132f,
            counterPaint
        )

        // Headline (StaticLayout multi-line)
        val headlinePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = textColor
            textSize = if (slide.number == 1) 70f else 58f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        val headlineLayout = buildStaticLayout(slide.headline, headlinePaint, contentWidth)
        val headlineY = margin + 210f
        canvas.save()
        canvas.translate(contentLeft, headlineY)
        headlineLayout.draw(canvas)
        canvas.restore()

        // Body copy
        val bodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = textColor
            alpha = 220
            textSize = 40f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
        }
        val bodyLayout = buildStaticLayout(slide.body, bodyPaint, contentWidth)
        val bodyY = headlineY + headlineLayout.height + 56f
        canvas.save()
        canvas.translate(contentLeft, bodyY)
        bodyLayout.draw(canvas)
        canvas.restore()

        // Footer brand handle + swipe cue
        val footerY = h - margin - 64f
        val footerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = textColor
            alpha = 180
            textSize = 28f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        canvas.drawText(
            briefing.brandHandle.ifBlank { "@maestrosdaia" },
            contentLeft,
            footerY,
            footerPaint
        )

        val swipePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            textSize = 26f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            textAlign = Paint.Align.RIGHT
        }
        val swipeLabel = if (slide.number < totalSlides) "DESLIZE →" else "SALVE & COMPARTILHE"
        canvas.drawText(swipeLabel, w - contentLeft, footerY, swipePaint)

        return bitmap
    }

    @Suppress("DEPRECATION")
    private fun buildStaticLayout(text: String, paint: TextPaint, width: Int): StaticLayout {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            StaticLayout.Builder.obtain(text, 0, text.length, paint, width)
                .setAlignment(Layout.Alignment.ALIGN_NORMAL)
                .setLineSpacing(12f, 1.08f)
                .setIncludePad(false)
                .build()
        } else {
            StaticLayout(text, paint, width, Layout.Alignment.ALIGN_NORMAL, 1.08f, 12f, false)
        }
    }

    fun saveSlidePngToGallery(
        context: Context,
        briefing: CarouselBriefing,
        slide: SlideItem,
        totalSlides: Int
    ): Uri? {
        val bitmap = renderSlideBitmap(briefing, slide, totalSlides)
        val filename = "carrossel_ia_slide_%02d_%d.png".format(slide.number, System.currentTimeMillis() / 1000)
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, filename)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                    put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/CarrosselIA")
                }
                val uri = context.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                if (uri != null) {
                    context.contentResolver.openOutputStream(uri)?.use { out ->
                        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
                    }
                }
                uri
            } else {
                val dir = File(context.getExternalFilesDir(Environment.DIRECTORY_PICTURES), "CarrosselIA")
                if (!dir.exists()) dir.mkdirs()
                val file = File(dir, filename)
                FileOutputStream(file).use { out ->
                    bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
                }
                Uri.fromFile(file)
            }
        } finally {
            bitmap.recycle()
        }
    }

    fun shareImageUri(context: Context, uri: Uri, caption: String) {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_TEXT, caption)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "Publicar / Compartilhar Slide"))
    }
}
