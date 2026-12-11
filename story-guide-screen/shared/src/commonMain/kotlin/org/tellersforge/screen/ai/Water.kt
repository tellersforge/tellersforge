package org.tellersforge.screen.ai

/** Small helpers for travel routes over a map (the routes themselves come from [TravelGrid]). */
object WalkRoute {
    /** A spot on a map, in fractions of its width and height. */
    data class Pt(val x: Float, val y: Float)

    /** The length of a route, in map widths ([aspect] = the map's height over its width). */
    fun length(route: List<Pt>, aspect: Float): Float =
        route.zipWithNext().sumOf { (p, q) ->
            val dx = p.x - q.x; val dy = (p.y - q.y) * aspect
            kotlin.math.sqrt((dx * dx + dy * dy).toDouble())
        }.toFloat()

    /** Words in a hero's item names that mean the party can go on water. */
    val BOATS = Regex("""\b(boat|canoe|kayak|raft|ship|skiff|dinghy|rowboat|barge|ferry)\b""", RegexOption.IGNORE_CASE)
}
