package org.tellersforge.screen.host

import org.tellersforge.screen.game.StoryPicture

/**
 * Pictures a map's labels point to (Danny, 2026-12-14): a drawn map's place names can carry notes like
 * "p.4, 7 | img 1, 2, 3" or "img 26-38". Right-clicking near one offers those pictures, to show over the Table's map.
 */
object PictureRefs {
    /** A text label on a map: where it is ([x], [y] as fractions of the map) and what it says. */
    data class Label(val x: Float, val y: Float, val text: String)

    private val TEXT = Regex("<text\\b([^>]*)>(.*?)</text>", RegexOption.DOT_MATCHES_ALL)
    private val TSPAN = Regex("<tspan\\b([^>]*)>")
    private val TAG = Regex("<[^>]+>")

    private fun number(attrs: String, name: String): Float? =
        Regex("(?<![\\w-])$name\\s*=\\s*[\"']\\s*(-?[\\d.]+)").find(attrs)?.groupValues?.get(1)?.toFloatOrNull()

    /** The labels in [svg], placed as fractions of its picture. Labels it can't place are left out. */
    fun labels(svg: String): List<Label> {
        val root = Regex("<svg\\b[^>]*>").find(svg)?.value ?: return emptyList()
        val box = Regex("viewBox\\s*=\\s*[\"']([^\"']+)[\"']").find(root)?.groupValues?.get(1)
            ?.trim()?.split(Regex("[\\s,]+"))?.mapNotNull { it.toFloatOrNull() }?.takeIf { it.size == 4 }
        val (bx, by, bw, bh) = box ?: listOf(0f, 0f, number(root, "width") ?: return emptyList(), number(root, "height") ?: return emptyList())
        if (bw <= 0f || bh <= 0f) return emptyList()
        return TEXT.findAll(svg).mapNotNull { m ->
            val attrs = m.groupValues[1]
            val inner = m.groupValues[2]
            val span = TSPAN.find(inner)?.groupValues?.get(1).orEmpty()
            var x = number(attrs, "x") ?: number(span, "x") ?: return@mapNotNull null
            var y = number(attrs, "y") ?: number(span, "y") ?: return@mapNotNull null
            Regex("translate\\(\\s*(-?[\\d.]+)[\\s,]*(-?[\\d.]+)?").find(attrs)?.let { t ->
                x += t.groupValues[1].toFloatOrNull() ?: 0f
                y += t.groupValues[2].toFloatOrNull() ?: 0f
            }
            val text = TAG.replace(inner, " ").replace("&amp;", "&").replace("&apos;", "'").replace("&#39;", "'").replace("&quot;", "\"")
                .replace(Regex("\\s+"), " ").trim()
            if (text.isEmpty()) null else Label((x - bx) / bw, (y - by) / bh, text)
        }.toList()
    }

    /**
     * The [pictures] that [text] points to: one named in it ("The old mill"), or numbered ones ("img 17") from a list
     * like "img 1, 2, 3" or a range like "img 26-38".
     */
    fun refsIn(text: String, pictures: List<StoryPicture>): List<StoryPicture> {
        val found = linkedSetOf<StoryPicture>()
        val numbered = pictures.mapNotNull { p -> Regex("^(.*\\S)\\s+(\\d+)$").find(p.name.trim())?.let { Triple(it.groupValues[1], it.groupValues[2].toInt(), p) } }
        numbered.map { it.first }.distinctBy { it.lowercase() }.forEach { prefix ->
            Regex("(?i)(?<![\\w])${Regex.escape(prefix)}s?\\.?\\s*((?:\\d+\\s*(?:[-–]\\s*\\d+)?\\s*(?:,|and|&)?\\s*)+)").findAll(text).forEach { m ->
                Regex("(\\d+)(?:\\s*[-–]\\s*(\\d+))?").findAll(m.groupValues[1]).forEach { n ->
                    val from = n.groupValues[1].toInt()
                    val to = n.groupValues[2].toIntOrNull()?.takeIf { it >= from && it - from <= 100 } ?: from
                    for (i in from..to) numbered.firstOrNull { it.first.equals(prefix, true) && it.second == i }?.let { found += it.third }
                }
            }
        }
        pictures.filter { p -> p.name.length >= 4 && Regex("(?i)(?<![\\w])${Regex.escape(p.name.trim())}(?![\\w])").containsMatchIn(text) }.forEach { found += it }
        return found.toList()
    }

    /** The pictures the labels near [x], [y] (fractions) point to, nearest label first. */
    fun near(labels: List<Label>, x: Float, y: Float, pictures: List<StoryPicture>, reach: Float = 0.05f): List<StoryPicture> =
        labels.map { it to kotlin.math.hypot(it.x - x, it.y - y) }.filter { it.second <= reach }.sortedBy { it.second }
            .flatMap { refsIn(it.first.text, pictures) }.distinct()
}
