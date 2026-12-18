package com.maestrosdaia.carrosselia.nativeapp.network

import com.maestrosdaia.carrosselia.nativeapp.BuildConfig
import com.maestrosdaia.carrosselia.nativeapp.model.CarouselBriefing
import com.maestrosdaia.carrosselia.nativeapp.model.EditorialCatalog
import com.maestrosdaia.carrosselia.nativeapp.model.SlideItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

data class AiBriefingSuggestion(
    val familiarity: String,
    val sensitivity: String,
    val recency: String,
    val audience: String,
    val objective: String,
    val ctaText: String
)

/**
 * Native Kotlin HTTP client communicating securely with the Express + Gemini backend.
 * Zero private API keys embedded in the Android APK. Falls back deterministically when offline.
 */
object MaestroApiClient {
    private val baseUrl: String
        get() = BuildConfig.BACKEND_BASE_URL.trimEnd('/')

    private fun postJson(path: String, payload: JSONObject, timeoutMs: Int = 35_000): JSONObject? {
        val url = URL("$baseUrl$path")
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15_000
            readTimeout = timeoutMs
            doOutput = true
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
            setRequestProperty("Accept", "application/json")
            setRequestProperty("Origin", "https://appassets.androidplatform.net")
        }
        return try {
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                writer.write(payload.toString())
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            if (code in 200..299 && text.isNotBlank()) JSONObject(text) else null
        } catch (_: Exception) {
            null
        } finally {
            conn.disconnect()
        }
    }

    suspend fun autoConfigureBriefing(theme: String, niche: String): AiBriefingSuggestion =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("rawIdea", "$theme — Nicho: $niche")
                put("funnelStage", "meio_autoridade")
            }
            val resp = postJson("/api/briefing/architect", payload)
            if (resp != null) {
                val arch = resp.optJSONObject("architect") ?: resp
                return@withContext AiBriefingSuggestion(
                    familiarity = arch.optString("audienceFamiliarity").ifBlank {
                        inferFamiliarity(theme)
                    },
                    sensitivity = arch.optString("topicSensitivity").ifBlank {
                        inferSensitivity(theme)
                    },
                    recency = arch.optString("temporalRecency").ifBlank {
                        inferRecency(theme)
                    },
                    audience = arch.optString("targetAudience").ifBlank {
                        "Profissionais e criadores interessados em $niche"
                    },
                    objective = arch.optString("primaryObjective").ifBlank {
                        "Gerar salvamentos, autoridade técnica e compartilhamentos"
                    },
                    ctaText = arch.optString("recommendedCta").ifBlank {
                        "Salve este guia estratégico e envie para sua equipe."
                    }
                )
            }
            AiBriefingSuggestion(
                familiarity = inferFamiliarity(theme),
                sensitivity = inferSensitivity(theme),
                recency = inferRecency(theme),
                audience = "Criadores, estrategistas e empreendedores em $niche",
                objective = "Construir autoridade editorial com alto índice de salvamentos",
                ctaText = "Salve este roteiro e aplique no seu próximo carrossel."
            )
        }

    suspend fun generateSlidesWithAi(briefing: CarouselBriefing): Pair<List<SlideItem>, Boolean> =
        withContext(Dispatchers.IO) {
            val payload = JSONObject().apply {
                put("briefing", JSONObject().apply {
                    put("theme", briefing.theme)
                    put("niche", briefing.niche)
                    put("targetAudience", briefing.audience)
                    put("objective", briefing.objective)
                    put("platform", briefing.platform.lowercase())
                    put("slideCount", briefing.slideCount)
                    put("cta", briefing.ctaText)
                    put("authorHandle", briefing.brandHandle)
                    put("paletteId", briefing.paletteId)
                })
            }
            val resp = postJson("/api/generate-carousel", payload, timeoutMs = 45_000)
            val slidesArray: JSONArray? = resp?.optJSONArray("slides")
                ?: resp?.optJSONObject("carousel")?.optJSONArray("slides")

            if (slidesArray != null && slidesArray.length() > 0) {
                val parsed = mutableListOf<SlideItem>()
                for (i in 0 until slidesArray.length()) {
                    val obj = slidesArray.optJSONObject(i) ?: continue
                    parsed.add(
                        SlideItem(
                            id = obj.optString("id").ifBlank { "s_${i + 1}" },
                            number = i + 1,
                            role = obj.optString("role").ifBlank { if (i == 0) "Capa" else "Slide ${i + 1}" },
                            kicker = obj.optString("kicker").ifBlank { "SLIDE %02d".format(i + 1) },
                            headline = obj.optString("headline").ifBlank { briefing.theme },
                            body = obj.optString("body").ifBlank { "" },
                            visualPrompt = obj.optString("visualPrompt"),
                            designTip = obj.optString("designTip").ifBlank { "Hierarquia tipográfica limpa com contraste AA+." }
                        )
                    )
                }
                if (parsed.isNotEmpty()) {
                    return@withContext parsed to true
                }
            }
            EditorialCatalog.buildDefaultSlides(briefing) to false
        }

    private fun inferFamiliarity(theme: String): String {
        val lower = theme.lowercase()
        return when {
            lower.contains("iniciante") || lower.contains("zero") -> EditorialCatalog.familiarityOptions[0]
            lower.contains("avançad") || lower.contains("arquitetura") -> EditorialCatalog.familiarityOptions[4]
            lower.contains("ceo") || lower.contains("diretor") -> EditorialCatalog.familiarityOptions[5]
            else -> EditorialCatalog.familiarityOptions[2]
        }
    }

    private fun inferSensitivity(theme: String): String {
        val lower = theme.lowercase()
        return when {
            lower.contains("erro") || lower.contains("mito") -> EditorialCatalog.sensitivityOptions[3]
            lower.contains("ética") || lower.contains("saúde") -> EditorialCatalog.sensitivityOptions[4]
            lower.contains("crise") -> EditorialCatalog.sensitivityOptions[5]
            else -> EditorialCatalog.sensitivityOptions[1]
        }
    }

    private fun inferRecency(theme: String): String {
        val lower = theme.lowercase()
        return when {
            lower.contains("2026") || lower.contains("ia") -> EditorialCatalog.recencyOptions[2]
            lower.contains("futuro") || lower.contains("2030") -> EditorialCatalog.recencyOptions[5]
            else -> EditorialCatalog.recencyOptions[0]
        }
    }
}
