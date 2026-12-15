package org.tellersforge.screen.host

import org.tellersforge.screen.ai.MapInset

/**
 * Close-up maps at their true size on the bigger map (Danny, 2026-12-15: "it should be really displayed at about
 * scale"). Prep gave each close-up a box on the bigger map, often many times too big for the ground the close-up
 * shows (a 400-yard lodge in a 5-mile box). The true size comes from the close-up's own Size line, or the scale bar
 * drawn on it, and the bigger map's scale (one day on foot as a share of its width); the box keeps its centre.
 */
object MapScale {
    /** The width and height an SVG draws in (its viewBox, else its width and height). */
    fun size(svg: String): Pair<Float, Float>? {
        val root = Regex("<svg\\b[^>]*>").find(svg)?.value ?: return null
        Regex("viewBox\\s*=\\s*[\"']([^\"']+)[\"']").find(root)?.groupValues?.get(1)?.trim()?.split(Regex("[\\s,]+"))
            ?.mapNotNull { it.toFloatOrNull() }?.takeIf { it.size == 4 && it[2] > 0f && it[3] > 0f }?.let { return it[2] to it[3] }
        val w = attr(root, "width") ?: return null
        val h = attr(root, "height") ?: return null
        return if (w > 0f && h > 0f) w to h else null
    }

    private fun attr(tag: String, name: String): Float? =
        Regex("(?<![\\w-])$name\\s*=\\s*[\"']\\s*(-?[\\d.]+)").find(tag)?.groupValues?.get(1)?.toFloatOrNull()

    /** Miles in one [unit] ("50 yards" → yards). */
    private fun milesPer(unit: String): Float? = when (unit.lowercase().trimEnd('s', '.')) {
        "mile", "mi" -> 1f
        "yard", "yd" -> 1f / 1760f
        "foot", "feet", "ft", "feet " -> 1f / 5280f
        "km", "kilometre", "kilometer" -> 0.621371f
        "m", "metre", "meter" -> 0.000621371f
        else -> null
    }

    private val DISTANCE = Regex("(?i)(\\d+(?:\\.\\d+)?)\\s*(miles?|mi|yards?|yds?|feet|foot|ft|km|kilometres?|kilometers?|metres?|meters?|m)\\b")

    /**
     * How many miles the SVG's width covers, read off its scale bar: a label with a distance ("about 50 yards")
     * and the bar nearest it (a line, a thin rectangle or a straight path). Null if it has none.
     */
    fun widthMiles(svg: String): Float? {
        val (w, _) = size(svg) ?: return null
        val labels = PictureRefs.labels(svg).mapNotNull { l ->
            DISTANCE.find(l.text)?.let { m -> milesPer(m.groupValues[2])?.let { per -> Triple(l, m.groupValues[1].toFloat() * per, Unit) } }
        }
        if (labels.isEmpty()) return null
        val (vw, vh) = size(svg)!!
        // The bars: horizontal lines, thin rectangles and straight paths, each as (middle x, y, length) in SVG units.
        val bars = mutableListOf<Triple<Float, Float, Float>>()
        Regex("<line\\b[^>]*>").findAll(svg).forEach { m ->
            val t = m.value
            val x1 = attr(t, "x1") ?: return@forEach
            val x2 = attr(t, "x2") ?: return@forEach
            val y1 = attr(t, "y1") ?: return@forEach
            val y2 = attr(t, "y2") ?: y1
            if (kotlin.math.abs(y1 - y2) <= 2f && kotlin.math.abs(x2 - x1) > 4f) bars += Triple((x1 + x2) / 2, y1, kotlin.math.abs(x2 - x1))
        }
        Regex("<rect\\b[^>]*>").findAll(svg).forEach { m ->
            val t = m.value
            val x = attr(t, "x") ?: 0f
            val y = attr(t, "y") ?: 0f
            val rw = attr(t, "width") ?: return@forEach
            val rh = attr(t, "height") ?: return@forEach
            if (rh in 0.1f..(rw / 4f) && rw < w * 0.9f) bars += Triple(x + rw / 2, y + rh / 2, rw)
        }
        Regex("<path\\b[^>]*\\bd\\s*=\\s*[\"']\\s*M\\s*(-?[\\d.]+)[\\s,]+(-?[\\d.]+)\\s*(?:h\\s*(-?[\\d.]+)|H\\s*(-?[\\d.]+)|L\\s*(-?[\\d.]+)[\\s,]+(-?[\\d.]+))\\s*[\"']").findAll(svg).forEach { m ->
            val g = m.groupValues
            val x = g[1].toFloat(); val y = g[2].toFloat()
            val len = when {
                g[3].isNotEmpty() -> kotlin.math.abs(g[3].toFloat())
                g[4].isNotEmpty() -> kotlin.math.abs(g[4].toFloat() - x)
                kotlin.math.abs((g[6].toFloatOrNull() ?: y) - y) <= 2f -> kotlin.math.abs(g[5].toFloat() - x)
                else -> 0f
            }
            if (len > 4f) bars += Triple(x + len / 2 * (if (g[3].startsWith("-")) -1 else 1), y, len)
        }
        if (bars.isEmpty()) return null
        // The label and bar closest together (labels sit just above, below or beside their bar).
        var best: Pair<Float, Float>? = null
        var bestD = Float.MAX_VALUE
        for ((l, miles, _) in labels) {
            val lx = l.x * vw
            val ly = l.y * vh
            for ((bx, by, len) in bars) {
                val d = kotlin.math.hypot(bx - lx, by - ly)
                if (d < bestD && d <= maxOf(len, 80f) * 1.5f) { bestD = d; best = miles to len }
            }
        }
        val (miles, len) = best ?: return null
        return w / len * miles
    }

    /**
     * The close-up's box at true size: [inset] keeps its centre, and takes the width [closeMiles] across on a
     * bigger map [bigMiles] wide, with the close-up's own shape ([closeAspect] = its height / width) on a bigger
     * map shaped [bigAspect]. Not made bigger than prep's box.
     */
    fun trueBox(inset: MapInset, bigMiles: Float, bigAspect: Float, closeMiles: Float, closeAspect: Float): MapInset {
        if (bigMiles <= 0f || closeMiles <= 0f || bigAspect <= 0f || closeAspect <= 0f) return inset
        val w = closeMiles / bigMiles
        val h = w * closeAspect / bigAspect
        if (w >= inset.w && h >= inset.h) return inset
        val cx = inset.x + inset.w / 2
        val cy = inset.y + inset.h / 2
        return inset.copy(x = (cx - w / 2).coerceIn(0f, 1f - w), y = (cy - h / 2).coerceIn(0f, 1f - h), w = w, h = h)
    }
}
