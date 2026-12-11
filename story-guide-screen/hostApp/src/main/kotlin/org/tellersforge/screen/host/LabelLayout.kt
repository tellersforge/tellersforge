package org.tellersforge.screen.host

/**
 * Places map labels so none covers another (Danny, 2026-12-11: overlapping place names hid the one behind).
 * Each label tries a few spots around its pin, in order; one that fits nowhere is left out for now.
 */
object LabelLayout {
    /** A point in pixels. */
    data class Pt(val x: Float, val y: Float)

    private data class Box(val x: Float, val y: Float, val w: Float, val h: Float) {
        fun hits(o: Box) = x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h
    }

    /**
     * [labels]: name, pin (x, y pixels) and width. Returns each shown label with its top-left corner. [first] is laid
     * out before the rest (the one under the mouse), so it always gets a spot.
     */
    fun lay(labels: List<Triple<String, Pt, Float>>, height: Float, areaW: Float, areaH: Float, first: String? = null): List<Pair<String, Pt>> {
        val taken = mutableListOf<Box>()
        // Pins stay readable too: no label covers another place's pin.
        labels.forEach { (_, p, _) -> taken += Box(p.x - 5f, p.y - 5f, 10f, 10f) }
        val out = mutableListOf<Pair<String, Pt>>()
        labels.sortedByDescending { it.first == first }.forEach { (name, p, w) ->
            val tries = listOf(
                Pt(p.x + 8f, p.y - height / 2), Pt(p.x - 8f - w, p.y - height / 2),
                Pt(p.x - w / 2, p.y - 8f - height), Pt(p.x - w / 2, p.y + 8f),
                Pt(p.x + 8f, p.y - 8f - height), Pt(p.x + 8f, p.y + 8f),
                Pt(p.x - 8f - w, p.y - 8f - height), Pt(p.x - 8f - w, p.y + 8f),
            )
            val own = Box(p.x - 5f, p.y - 5f, 10f, 10f)
            val spot = tries.firstOrNull { t ->
                val b = Box(t.x, t.y, w, height)
                t.x >= 0 && t.y >= 0 && t.x + w <= areaW && t.y + height <= areaH && taken.none { it != own && it.hits(b) }
            } ?: if (name == first) tries.first() else null
            if (spot != null) { taken += Box(spot.x, spot.y, w, height); out += name to spot }
        }
        return out
    }
}
