package com.maestrosdaia.carrosselia.nativeapp.storage

import android.content.Context
import com.maestrosdaia.carrosselia.nativeapp.model.CarouselBriefing
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialCatalog
import com.maestrosdaia.carrosselia.nativeapp.model.SlideItem
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

data class PersistedStudioState(
    val briefing: CarouselBriefing,
    val slides: List<SlideItem>
)

/**
 * Local native persistence storing the active briefing and slides in app-private JSON storage.
 */
object ProjectLocalStore {
    private const val FILE_NAME = "carrossel_ia_native_state.json"

    fun save(context: Context, briefing: CarouselBriefing, slides: List<SlideItem>) {
        runCatching {
            val root = JSONObject().apply {
                put("briefing", JSONObject().apply {
                    put("theme", briefing.theme)
                    put("niche", briefing.niche)
                    put("audience", briefing.audience)
                    put("objective", briefing.objective)
                    put("platform", briefing.platform)
                    put("formatId", briefing.formatId)
                    put("paletteId", briefing.paletteId)
                    put("slideCount", briefing.slideCount)
                    put("familiarity", briefing.familiarity)
                    put("sensitivity", briefing.sensitivity)
                    put("recency", briefing.recency)
                    put("copyFramework", briefing.copyFramework)
                    put("ctaText", briefing.ctaText)
                    put("brandHandle", briefing.brandHandle)
                    put("autoIntelligenceActive", briefing.autoIntelligenceActive)
                })
                val arr = JSONArray()
                slides.forEach { s ->
                    arr.put(JSONObject().apply {
                        put("id", s.id)
                        put("number", s.number)
                        put("role", s.role)
                        put("kicker", s.kicker)
                        put("headline", s.headline)
                        put("body", s.body)
                        put("visualPrompt", s.visualPrompt)
                        put("designTip", s.designTip)
                    })
                }
                put("slides", arr)
            }
            File(context.filesDir, FILE_NAME).writeText(root.toString(), Charsets.UTF_8)
        }
    }

    fun load(context: Context): PersistedStudioState {
        val defaultBriefing = CarouselBriefing()
        val file = File(context.filesDir, FILE_NAME)
        if (!file.exists()) {
            return PersistedStudioState(defaultBriefing, EditorialCatalog.buildDefaultSlides(defaultBriefing))
        }
        return runCatching {
            val root = JSONObject(file.readText(Charsets.UTF_8))
            val b = root.optJSONObject("briefing")
            val briefing = if (b != null) {
                CarouselBriefing(
                    theme = b.optString("theme", defaultBriefing.theme),
                    niche = b.optString("niche", defaultBriefing.niche),
                    audience = b.optString("audience", defaultBriefing.audience),
                    objective = b.optString("objective", defaultBriefing.objective),
                    platform = b.optString("platform", defaultBriefing.platform),
                    formatId = b.optString("formatId", defaultBriefing.formatId),
                    paletteId = b.optString("paletteId", defaultBriefing.paletteId),
                    slideCount = b.optInt("slideCount", defaultBriefing.slideCount),
                    familiarity = b.optString("familiarity", defaultBriefing.familiarity),
                    sensitivity = b.optString("sensitivity", defaultBriefing.sensitivity),
                    recency = b.optString("recency", defaultBriefing.recency),
                    copyFramework = b.optString("copyFramework", defaultBriefing.copyFramework),
                    ctaText = b.optString("ctaText", defaultBriefing.ctaText),
                    brandHandle = b.optString("brandHandle", defaultBriefing.brandHandle),
                    autoIntelligenceActive = b.optBoolean("autoIntelligenceActive", false)
                )
            } else defaultBriefing

            val arr = root.optJSONArray("slides")
            val slides = mutableListOf<SlideItem>()
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    slides.add(
                        SlideItem(
                            id = o.optString("id", "s_${i + 1}"),
                            number = i + 1,
                            role = o.optString("role", "Slide ${i + 1}"),
                            kicker = o.optString("kicker", ""),
                            headline = o.optString("headline", ""),
                            body = o.optString("body", ""),
                            visualPrompt = o.optString("visualPrompt", ""),
                            designTip = o.optString("designTip", "")
                        )
                    )
                }
            }
            PersistedStudioState(
                briefing = briefing,
                slides = if (slides.isNotEmpty()) slides else EditorialCatalog.buildDefaultSlides(briefing)
            )
        }.getOrElse {
            PersistedStudioState(defaultBriefing, EditorialCatalog.buildDefaultSlides(defaultBriefing))
        }
    }
}
