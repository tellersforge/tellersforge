package org.tellersforge.screen.game

import kotlinx.serialization.Serializable

/** A spot on a map, as fractions of the picture: x 0 is the left edge, 1 the right; y 0 the top, 1 the bottom. */
@Serializable
data class MapSpot(val x: Float, val y: Float)

/**
 * One stroke of the Story Guide's brush on a map: it uncovers the map along its
 * path (or covers it again when [hide] is true). [radius] is a fraction of the
 * picture's width; [points] are x, y pairs as fractions of the picture.
 */
@Serializable
data class FogStroke(val hide: Boolean = false, val radius: Float, val points: List<Float>)

/**
 * How one map looks on the Table screen: which parts are still hidden, where the
 * party is, and how far the Table is zoomed in. Kept per map, so going back to a
 * map shows what the party already explored.
 */
@Serializable
data class MapState(
    /** True: the Table sees only the parts the Story Guide uncovered. False: the whole map. */
    val fog: Boolean = true,
    /** The brush strokes, oldest first (Undo takes off the last one). */
    val strokes: List<FogStroke> = emptyList(),
    /** Where the party is, or null for no marker. */
    val marker: MapSpot? = null,
    /** How far the Table is zoomed in: 1 shows the whole map, 2 shows a quarter of it, and so on. */
    val zoom: Float = 1f,
    /** The middle of what the Table sees, as fractions of the map. */
    val centerX: Float = 0.5f,
    val centerY: Float = 0.5f,
    /** How far one day on foot reaches, as a share of the map's width, set by the Story Guide (0: not set). */
    val dayOnFoot: Float = 0f,
    /** The AI's additions to this map the Story Guide approved (their SVG ids): only these reach the Table. */
    val approved: List<String> = emptyList(),
    /** The map's height / width (0: not known). Zoomed in, the Table then sees a wide screen-shaped part, not the map's shape. */
    val shape: Float = 0f,
) {
    /**
     * The part of the map the Table sees: left, top, width, height, as fractions. The whole map at zoom 1; zoomed in,
     * a part shaped like a wide screen (Danny's tablet, 2026-12-15: a tall map showed as a narrow column).
     */
    fun view(): List<Float> {
        val size = 1f / zoom.coerceIn(MIN_ZOOM, MAX_ZOOM)
        val w = size
        val h = if (shape > 0f && zoom > MIN_ZOOM) (size * SCREEN / shape).coerceAtMost(1f) else size
        val left = (centerX - w / 2).coerceIn(0f, 1f - w)
        val top = (centerY - h / 2).coerceIn(0f, 1f - h)
        return listOf(left, top, w, h)
    }

    /** Zooms the Table in (factor above 1) or out, staying between the whole map and [MAX_ZOOM] times. */
    fun zoomedBy(factor: Float) = copy(zoom = (zoom * factor).coerceIn(MIN_ZOOM, MAX_ZOOM))

    /** Points the Table at the part of the map at [left], [top], [width] x [height] (fractions), all of it in view. */
    fun showing(left: Float, top: Float, width: Float, height: Float): MapState {
        val side = maxOf(width, if (shape > 0f) height * shape / SCREEN else height).coerceIn(1f / MAX_ZOOM, 1f)
        return copy(zoom = (1f / side).coerceIn(MIN_ZOOM, MAX_ZOOM), centerX = (left + width / 2).coerceIn(0f, 1f), centerY = (top + height / 2).coerceIn(0f, 1f))
    }

    /** Points the Table's view at a spot, kept inside the map. */
    fun centeredOn(x: Float, y: Float) = copy(centerX = x.coerceIn(0f, 1f), centerY = y.coerceIn(0f, 1f))

    /** Adds a brush stroke. Very long games drop their oldest strokes rather than grow without end. */
    fun withStroke(stroke: FogStroke): MapState {
        val clean = stroke.copy(radius = stroke.radius.coerceIn(0.002f, 0.5f), points = stroke.points.take(MAX_POINTS).map { it.coerceIn(0f, 1f) })
        if (clean.points.size < 2) return this
        var list = strokes + clean
        while (list.size > 1 && list.sumOf { it.points.size } > MAX_POINTS * 4) list = list.drop(1)
        return copy(strokes = list, fog = true)
    }

    /** Uncovers a round patch around a spot, where the party arrived. Arriving at a spot already opened this way adds nothing. */
    fun uncoverAround(x: Float, y: Float, radius: Float = ARRIVAL_RADIUS): MapState {
        val stroke = FogStroke(radius = radius, points = listOf(x.coerceIn(0f, 1f), y.coerceIn(0f, 1f)))
        if (stroke in strokes) return this
        return withStroke(stroke)
    }

    /** With the Table zoomed in, a party marker outside what the Table sees brings the view to it, so the dots stay on screen. */
    fun keepingPartyInView(): MapState {
        val m = marker ?: return this
        if (zoom <= MIN_ZOOM) return this
        val (l, t, w, h) = view()
        return if (m.x in l..(l + w) && m.y in t..(t + h)) this else centeredOn(m.x, m.y)
    }

    /** Takes off the last brush stroke. */
    fun undo() = copy(strokes = strokes.dropLast(1))

    companion object {
        const val MIN_ZOOM = 1f
        /** The Table screen's height / width, for the part it sees when zoomed in. */
        const val SCREEN = 9f / 16f
        // Far enough for a close-up at true scale (a 400-yard site on a 200-mile region map) to fill the Table (2026-12-15).
        const val MAX_ZOOM = 4096f
        /** The most numbers one stroke keeps (x and y each count). */
        const val MAX_POINTS = 4000
        /** How much of the map around the party's spot opens up when they arrive (a fraction of the map's width). */
        const val ARRIVAL_RADIUS = 0.08f
    }
}

/** A map the Story Guide opened in the map editor: a story picture ([key] "story/…") or a file on the computer ([file]). */
@Serializable
data class MapPick(val key: String, val name: String, val file: String = "") {
    /** Which map this is, for keeping its hidden parts. */
    val id: String get() = file.ifEmpty { key }
}
