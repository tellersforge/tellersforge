package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * The map engine's data (Danny, 2026-12-11): what is on a map and where, stored by TYPE the way topographic maps
 * classify features (water, vegetation, roads, relief), never by colour. How a type looks is up to the skin.
 * Game additions sit on top: travel speed by ground, boats, crossings.
 *
 * Points are fractions of the map (0 = left/top, 1 = right/bottom).
 */
@Serializable
enum class Feature(val shape: Shape, val words: List<String>) {
    LAKE(Shape.AREA, listOf("lake", "pond", "sea", "water", "bay", "reservoir", "pool", "hot spring")),
    RIVER(Shape.LINE, listOf("river", "canal")),
    STREAM(Shape.LINE, listOf("stream", "creek", "brook")),
    BRIDGE(Shape.POINT, listOf("bridge")),
    FORD(Shape.POINT, listOf("ford", "crossing")),
    MAIN_ROAD(Shape.LINE, listOf("main road", "highway", "road (main)")),
    ROAD(Shape.LINE, listOf("road", "street")),
    TRACK(Shape.LINE, listOf("track", "trail")),
    PATH(Shape.LINE, listOf("path", "footpath", "alley")),
    WOOD(Shape.AREA, listOf("wood", "woods", "forest", "jungle")),
    SCRUB(Shape.AREA, listOf("scrub", "brush", "sage", "sage flats")),
    MARSH(Shape.AREA, listOf("marsh", "swamp", "bog", "wetland")),
    RUGGED(Shape.AREA, listOf("rugged", "rough", "rocks", "badlands")),
    MOUNTAIN(Shape.AREA, listOf("mountain", "mountains", "peaks")),
    SAND(Shape.AREA, listOf("sand", "dunes", "desert")),
    TOWN(Shape.AREA, listOf("town", "village", "city", "built-up", "settlement")),
    CLIFF(Shape.LINE, listOf("cliff", "wall", "chasm")),
    /** Boardwalk platforms on stilts over water (Danny, 2026-12-11: Sunburn Springs is built this way): walkable. */
    DECK(Shape.AREA, listOf("deck", "decks", "boardwalk", "stilts", "stilt town", "platform", "planks", "pier")),
    CONTOUR(Shape.LINE, listOf("contour", "height line")),
    HEIGHT(Shape.POINT, listOf("height", "peak", "summit", "spot height")),

    // Ground surfaces, for close-up and street-level maps. The app paints each in the skin's look (Danny, 2026-12-11:
    // textures live in the app; the big AI only says what is where).
    ASPHALT(Shape.AREA, listOf("asphalt", "tarmac", "pavement", "paved")),
    CONCRETE(Shape.AREA, listOf("concrete", "slabs")),
    PARKING(Shape.AREA, listOf("parking", "parking lot", "car park")),
    GRAVEL(Shape.AREA, listOf("gravel", "gravel pad")),
    DIRT(Shape.AREA, listOf("dirt", "packed dirt", "yard", "bare ground", "market square", "square")),
    SALT(Shape.AREA, listOf("salt", "salt flat", "salt crust", "sinter")),
    RUBBLE(Shape.AREA, listOf("rubble", "ruins", "debris")),
    SCORCHED(Shape.AREA, listOf("scorched", "scorched ground", "burned ground", "ash")),
    SNOW(Shape.AREA, listOf("snow", "ice")),
    MUD(Shape.AREA, listOf("mud", "mud flat", "mud flats")),

    // Buildings, seen from above by their roofs.
    BUILDING(Shape.AREA, listOf("building", "house", "shed", "hut", "shack", "store", "shop", "hall")),
    ROOF_TIN(Shape.AREA, listOf("tin roof", "tin", "corrugated tin")),
    ROOF_RUST(Shape.AREA, listOf("rusted roof", "rust roof", "rusted tin")),
    ROOF_TARP(Shape.AREA, listOf("tarp", "tarp roof", "tarpaulin")),
    ROOF_SHINGLE(Shape.AREA, listOf("shingle roof", "shingles", "shingle")),
    ROOF_FLAT(Shape.AREA, listOf("flat roof", "tar roof", "flat tar roof")),
    ROOF_PATCHED(Shape.AREA, listOf("patched roof", "sheet metal", "scrap roof", "patchwork roof")),
    COLLAPSED(Shape.AREA, listOf("collapsed building", "collapsed")),
    BURNED(Shape.AREA, listOf("burned building", "burned-out building", "burned-out", "burned shell")),

    // Things, one per point.
    CAR(Shape.POINT, listOf("car", "car wreck", "wreck", "cars")),
    TRUCK(Shape.POINT, listOf("truck", "truck wreck", "trucks")),
    BUS(Shape.POINT, listOf("bus", "bus wreck", "rusted bus")),
    CONTAINER(Shape.POINT, listOf("container", "shipping container", "containers")),
    TENT(Shape.POINT, listOf("tent", "tents")),
    LEAN_TO(Shape.POINT, listOf("lean-to", "leanto", "lean-tos")),
    STALL(Shape.POINT, listOf("stall", "market stall", "stalls", "vendor")),
    WATER_TOWER(Shape.POINT, listOf("water tower")),
    TANK(Shape.POINT, listOf("tank", "storage tank", "tanks")),
    CRATER(Shape.POINT, listOf("crater", "craters")),
    MUD_POT(Shape.POINT, listOf("mud pot", "mudpot", "mud pots")),
    GEYSER(Shape.POINT, listOf("geyser", "geysers", "steam vent")),
    TREE(Shape.POINT, listOf("tree", "trees", "pine")),
    DEAD_TREE(Shape.POINT, listOf("dead tree", "dead trees", "dead pine", "snag")),
    TOXIC(Shape.POINT, listOf("toxic", "toxic puddle", "glowing puddle")),
    OIL(Shape.POINT, listOf("oil", "oil slick")),

    // Lines.
    FENCE(Shape.LINE, listOf("fence", "chain-link", "chain link", "chain-link fence")),
    BARBED_WIRE(Shape.LINE, listOf("barbed wire", "wire")),
    SANDBAGS(Shape.LINE, listOf("sandbags", "sandbag wall")),
    TYRES(Shape.LINE, listOf("tyres", "tires", "tyre wall", "tire wall")),
    RAIL(Shape.LINE, listOf("rail", "railway", "railroad", "rail track", "rails")),
    POWER_LINE(Shape.LINE, listOf("power line", "power lines", "power poles")),
    ;

    enum class Shape { POINT, LINE, AREA }

    val isWater get() = this == LAKE || this == RIVER || this == STREAM
    val isBuilding get() = this in BUILDINGS

    /** The label to write in a map sheet line ("Car wreck", "Tin roof"): the first word of [words], capitalised. */
    val label get() = words.first().replaceFirstChar { it.uppercase() }

    companion object {
        val BUILDINGS by lazy { setOf(BUILDING, ROOF_TIN, ROOF_RUST, ROOF_TARP, ROOF_SHINGLE, ROOF_FLAT, ROOF_PATCHED, COLLAPSED, BURNED) }

        /** The feature a prep line's label names ("Lake", "Main road", "Contour 500", "Wood (Pine Hollow)"). */
        fun of(label: String): Feature? {
            val l = label.lowercase().replace(Regex("""\[.*?]"""), "").replace(Regex("""\(.*?\)"""), "").replace(Regex("""[\d.]+\s*(ft|feet|m)?"""), "").trim()
            if (l.isEmpty()) return null
            if (l.startsWith("road") && label.contains("main", true)) return MAIN_ROAD
            return entries.firstOrNull { f -> f.words.any { it == l } }
                ?: entries.firstOrNull { f -> f.words.any { l.startsWith(it) || l.endsWith(it) } }
        }
    }
}

/** One thing on a map: a lake's outline, a road's line, a bridge's spot. [height] for contours and spot heights. */
@Serializable
data class MapFeature(
    val type: Feature,
    val points: List<ScenePlace>,
    val name: String = "",
    val height: Float? = null,
    /** Set on a tier 2 or 3 addition ("add-<id>"): the app keeps it off the Table until the Story Guide approves it. */
    val addId: String = "",
)

/** Everything on one map. [dayOnFoot]: how far one day on foot reaches, as a share of the map's width. */
@Serializable
data class MapSheet(
    val map: String,
    val features: List<MapFeature> = emptyList(),
    val dayOnFoot: Float = 0f,
    /** A new map for the app to paint (heading "### <name> (new, 600 x 400 ft)"): its size in feet. 0 = a picture map. */
    val widthFt: Float = 0f,
    val heightFt: Float = 0f,
) {
    val toPaint get() = widthFt > 0f && heightFt > 0f

    val water get() = features.filter { it.type.isWater }

    /**
     * Plain words for the local AI about a spot: the ground it is on and what lies close by
     * ("On: wood (Pine Hollow). Close by: Big Lake (lake), a main road, a bridge.").
     */
    fun describe(x: Float, y: Float, near: Float = 0.06f): String {
        fun label(f: MapFeature) = f.type.name.lowercase().replace('_', ' ').let { t -> if (f.name.isNotBlank()) "${f.name} ($t)" else "a $t" }
        val on = features.filter { it.type.shape == Feature.Shape.AREA && inside(x, y, it.points) }
        val close = features.filter { it !in on && it.type != Feature.CONTOUR && distance(x, y, it) <= near }
        val climbs = features.count { it.type == Feature.CONTOUR && distance(x, y, it) <= near }
        return buildList {
            add("On: " + (on.joinToString(", ") { label(it) }.ifEmpty { "open ground" }) + ".")
            if (close.isNotEmpty()) add("Close by: " + close.distinctBy { label(it) }.joinToString(", ") { label(it) } + ".")
            if (climbs >= 2) add("Steep ground around.")
        }.joinToString(" ")
    }

    private fun distance(x: Float, y: Float, f: MapFeature): Float {
        val p = f.points
        if (p.size == 1) return hypot(x - p[0].x, y - p[0].y)
        if (f.type.shape == Feature.Shape.AREA && inside(x, y, p)) return 0f
        val segs = if (f.type.shape == Feature.Shape.AREA) p.zip(p.drop(1) + p.first()) else p.zipWithNext()
        return segs.minOf { (a, b) ->
            val dx = b.x - a.x; val dy = b.y - a.y
            val l = dx * dx + dy * dy
            val t = if (l == 0f) 0f else (((x - a.x) * dx + (y - a.y) * dy) / l).coerceIn(0f, 1f)
            hypot(x - (a.x + dx * t), y - (a.y + dy * t))
        }
    }

    private fun hypot(a: Float, b: Float) = sqrt(a * a + b * b)

    private fun inside(x: Float, y: Float, poly: List<ScenePlace>): Boolean {
        var c = false
        var j = poly.size - 1
        for (i in poly.indices) {
            val a = poly[i]; val b = poly[j]
            if ((a.y > y) != (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c
            j = i
        }
        return c
    }

    companion object {
        /**
         * Reads "## Map sheet": "### <map name>", then one line per feature, in percent:
         * "- **Lake (Yellerstone Lake):** 40, 40; 60, 40; 60, 60" or "- **Contour 500:** 10, 20; 30, 25".
         * Also takes the older "## Water" lines so a prep from before still has its water.
         */
        fun read(sections: Map<String, List<String>>, known: (String) -> String?): List<MapSheet> {
            val out = linkedMapOf<String, MutableList<MapFeature>>()
            val sizes = mutableMapOf<String, Pair<Float, Float>>()
            sections["map sheet"].orEmpty().let { entriesOf(it) }.forEach { (heading, body) ->
                val (mapName, size) = heading(heading)
                val map = known(mapName) ?: return@forEach
                size?.let { sizes[map] = it }
                body.forEach { line -> feature(line, map)?.let { out.getOrPut(map) { mutableListOf() } += it } }
            }
            // ## Water: "### <name>", "- **Lake:** <map> @ x, y; ...", "- **River:** ...", "- **Crossing:** ...".
            sections["water"].orEmpty().let { entriesOf(it) }.forEach { (name, body) ->
                body.forEach { line ->
                    val (label, rest) = labelled(line) ?: return@forEach
                    val map = known(rest.substringBefore('@').trim()) ?: return@forEach
                    val type = when {
                        label.equals("crossing", true) -> Feature.FORD
                        else -> Feature.of(label) ?: return@forEach
                    }
                    val pts = points(rest.substringAfter('@'), map)
                    if (type == Feature.FORD || type == Feature.BRIDGE) pts.forEach { out.getOrPut(map) { mutableListOf() } += MapFeature(type, listOf(it), name) }
                    else if (pts.isNotEmpty()) out.getOrPut(map) { mutableListOf() } += MapFeature(type, pts, name)
                }
            }
            return out.map { (map, f) -> MapSheet(map, f, widthFt = sizes[map]?.first ?: 0f, heightFt = sizes[map]?.second ?: 0f) }
        }

        /** A context map's "## " sections by lower-case name, each with its lines. */
        fun sections(markdown: String): Map<String, List<String>> {
            val out = linkedMapOf<String, MutableList<String>>()
            var cur: MutableList<String>? = null
            markdown.replace("\r\n", "\n").lines().forEach { l ->
                if (l.startsWith("## ")) cur = out.getOrPut(l.removePrefix("## ").trim().lowercase()) { mutableListOf() } else cur?.add(l)
            }
            return out
        }

        /** The new maps the app must paint: "### <name> (new, <w> x <h> ft)" headings in "## Map sheet", whatever the game holds. */
        fun toPaint(sections: Map<String, List<String>>): List<MapSheet> = read(sections) { it.trim().ifEmpty { null } }.filter { it.toPaint }

        /** "Sunburn Springs (new, 600 x 400 ft)" → name and size in feet; metres and yards are turned into feet. */
        fun heading(text: String): Pair<String, Pair<Float, Float>?> {
            val m = Regex("""\(\s*new\b[^)]*?([\d.]+)\s*[x×]\s*([\d.]+)\s*(ft|feet|foot|m|metres|meters|yd|yards)?[^)]*\)\s*$""", RegexOption.IGNORE_CASE).find(text)
                ?: return text.replace(Regex("""\(\s*new\b[^)]*\)\s*$""", RegexOption.IGNORE_CASE), "").trim() to null
            val k = when (m.groupValues[3].lowercase()) { "m", "metres", "meters" -> 3.28f; "yd", "yards" -> 3f; else -> 1f }
            val w = m.groupValues[1].toFloatOrNull() ?: return text to null
            val h = m.groupValues[2].toFloatOrNull() ?: return text to null
            return text.substring(0, m.range.first).trim() to (w * k to h * k)
        }

        private fun feature(line: String, map: String): MapFeature? {
            val (label, rest) = labelled(line) ?: return null
            val type = Feature.of(label) ?: return null
            val addId = Regex("""\[\s*(add-[\w-]+)\s*]""").find(label)?.groupValues?.get(1).orEmpty()
            val name = Regex("""\((.+?)\)""").find(label)?.groupValues?.get(1)?.trim().orEmpty()
                .takeUnless { it.equals("main", true) }.orEmpty()
            val height = Regex("""(-?[\d.]+)""").find(label.replace(Regex("""\(.*?\)|\[.*?]"""), ""))?.groupValues?.get(1)?.toFloatOrNull()
            val pts = points(rest.substringAfter('@'), map)
            if (pts.isEmpty()) return null
            val need = when (type.shape) { Feature.Shape.POINT -> 1; Feature.Shape.LINE -> 2; Feature.Shape.AREA -> 3 }
            if (pts.size < need) return null
            return MapFeature(type, pts, name, height, addId)
        }

        private fun labelled(line: String): Pair<String, String>? {
            val m = Regex("""^\s*-\s*\*\*(.+?):?\*\*:?\s*(.*)$""").find(line) ?: return null
            return m.groupValues[1].trim().removeSuffix(":") to m.groupValues[2].trim()
        }

        private fun points(text: String, map: String): List<ScenePlace> = text.split(';').mapNotNull { p ->
            val xy = p.split(',').map { it.trim().removeSuffix("%").trim().toFloatOrNull() }
            if (xy.size == 2 && xy[0] != null && xy[1] != null) ScenePlace(map, xy[0]!! / 100f, xy[1]!! / 100f) else null
        }

        private fun entriesOf(lines: List<String>): List<Pair<String, List<String>>> {
            val out = mutableListOf<Pair<String, MutableList<String>>>()
            lines.forEach { l -> if (l.startsWith("### ")) out += l.removePrefix("### ").trim() to mutableListOf() else out.lastOrNull()?.second?.add(l) }
            return out
        }
    }
}

/** How the party travels. */
enum class TravelMode { FOOT, BOAT }

/**
 * Travel over a map sheet: the map cut into small square cells, each with a cost from its ground, then the
 * cheapest way between two spots. Cost 1 = open ground on foot; a road is cheaper, woods and rough ground dearer.
 * Lakes and rivers block walking except at bridges and fords; a boat can also go on water.
 */
class TravelGrid(val sheet: MapSheet, val aspect: Float, val cols: Int = 160, val boat: Boolean = false) {
    val rows = max(1, (cols * aspect).toInt())
    private val cost = FloatArray(cols * rows) { 1f }

    init { build() }

    /** On-foot speed for each kind of ground (open ground = 1). Each game may change these later. */
    companion object {
        val SPEED = mapOf(
            Feature.MAIN_ROAD to 1.5f, Feature.ROAD to 1.3f, Feature.TRACK to 1.15f, Feature.PATH to 1.05f,
            Feature.WOOD to 0.75f, Feature.SCRUB to 0.85f, Feature.MARSH to 0.5f, Feature.RUGGED to 0.5f,
            Feature.MOUNTAIN to 0.35f, Feature.SAND to 0.6f, Feature.TOWN to 1.1f,
            Feature.ASPHALT to 1.2f, Feature.CONCRETE to 1.2f, Feature.PARKING to 1.2f, Feature.GRAVEL to 1.1f, Feature.DIRT to 1.05f,
            Feature.RUBBLE to 0.5f, Feature.SNOW to 0.6f, Feature.MUD to 0.5f, Feature.RAIL to 1.1f,
            // Fences and wire can be climbed or cut, slowly.
            Feature.FENCE to 0.2f, Feature.BARBED_WIRE to 0.15f, Feature.SANDBAGS to 0.4f, Feature.TYRES to 0.4f,
        )
        /** Extra cost of climbing across one contour line, off the roads. */
        const val CLIMB = 0.6f
        /** Boats on water, relative to walking open ground. */
        const val BOAT_SPEED = 1.5f
        const val BLOCKED = Float.POSITIVE_INFINITY
    }

    private fun idx(c: Int, r: Int) = r * cols + c
    fun cellOf(x: Float, y: Float) = min(cols - 1, max(0, (x * cols).toInt())) to min(rows - 1, max(0, (y * rows).toInt()))
    fun costAt(x: Float, y: Float): Float = cellOf(x, y).let { (c, r) -> cost[idx(c, r)] }

    private fun build() {
        val f = sheet.features
        // Ground areas: the slowest one that covers a cell counts.
        f.filter { it.type.shape == Feature.Shape.AREA && !it.type.isWater }.forEach { a ->
            val s = SPEED[a.type] ?: return@forEach
            fillArea(a.points) { i -> cost[i] = max(cost[i], 1f / s) }
        }
        // Slopes: each contour line crossed costs a climb.
        f.filter { it.type == Feature.CONTOUR }.forEach { l -> line(l.points) { i -> cost[i] += CLIMB } }
        // Roads, paths: their speed wins over the ground around them.
        f.filter { it.type.shape == Feature.Shape.LINE && SPEED[it.type] != null }.forEach { l ->
            val s = SPEED[l.type]!!
            // Faster lines (roads) win over the ground; slower ones (fences, wire) hold people up.
            line(l.points) { i -> cost[i] = if (s >= 1f) min(cost[i], 1f / s) else max(cost[i], 1f / s) }
        }
        // Cliffs can't be climbed.
        f.filter { it.type == Feature.CLIFF }.forEach { l -> line(l.points) { i -> cost[i] = BLOCKED } }
        // Water: blocked on foot, travelled by boat.
        val wet = if (boat) 1f / BOAT_SPEED else BLOCKED
        f.filter { it.type == Feature.LAKE }.forEach { a -> fillArea(a.points) { i -> cost[i] = wet } }
        f.filter { it.type == Feature.RIVER || it.type == Feature.STREAM }.forEach { l ->
            line(l.points, thick = l.type == Feature.RIVER) { i -> cost[i] = if (boat) wet else BLOCKED }
        }
        // Decks on stilts cover the water: people walk on them as on open ground.
        f.filter { it.type == Feature.DECK }.forEach { a -> fillArea(a.points) { i -> cost[i] = 1f } }
        // Bridges and fords open the water around them (fords are wading: slower).
        f.filter { it.type == Feature.BRIDGE || it.type == Feature.FORD }.forEach { p ->
            val (c0, r0) = cellOf(p.points[0].x, p.points[0].y)
            for (dr in -2..2) for (dc in -2..2) {
                val c = c0 + dc; val r = r0 + dr
                if (c in 0 until cols && r in 0 until rows && cost[idx(c, r)] == BLOCKED) cost[idx(c, r)] = if (p.type == Feature.BRIDGE) 1f else 2f
            }
        }
    }

    private inline fun line(pts: List<ScenePlace>, thick: Boolean = false, set: (Int) -> Unit) {
        pts.zipWithNext().forEach { (p, q) ->
            val steps = max(2, (max(abs(q.x - p.x) * cols, abs(q.y - p.y) * rows) * 2).toInt())
            for (s in 0..steps) {
                val t = s / steps.toFloat()
                val (c, r) = cellOf(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t)
                set(idx(c, r))
                // Thick or diagonal lines also fill one neighbour so nothing slips through a corner.
                if (c + 1 < cols) set(idx(c + 1, r))
                if (thick && r + 1 < rows) set(idx(c, r + 1))
            }
        }
    }

    private inline fun fillArea(poly: List<ScenePlace>, set: (Int) -> Unit) {
        val minR = max(0, (poly.minOf { it.y } * rows).toInt()); val maxR = min(rows - 1, (poly.maxOf { it.y } * rows).toInt())
        for (r in minR..maxR) {
            val y = (r + 0.5f) / rows
            val xs = mutableListOf<Float>()
            var j = poly.size - 1
            for (i in poly.indices) {
                val a = poly[i]; val b = poly[j]
                if ((a.y > y) != (b.y > y)) xs += a.x + (y - a.y) / (b.y - a.y) * (b.x - a.x)
                j = i
            }
            xs.sort()
            for (k in 0 until xs.size - 1 step 2) {
                val c1 = max(0, (xs[k] * cols - 0.5f).toInt() + 1).coerceAtMost(cols - 1)
                val c2 = min(cols - 1, (xs[k + 1] * cols - 0.5f).toInt())
                for (c in c1..c2) set(idx(c, r))
            }
        }
    }

    /** A way found over the grid: its turning points (map fractions), its length in map widths, and its effort
     *  (length weighted by ground: what decides travel time). */
    data class Way(val points: List<WalkRoute.Pt>, val length: Float, val effort: Float) {
        /** Days of travel, given how far one day on open ground reaches (share of the map's width). */
        fun days(dayOnFoot: Float) = if (dayOnFoot > 0f) effort / dayOnFoot else 0f
    }

    /** The cheapest way from one spot to another, or null when it can't be reached. */
    fun way(fromX: Float, fromY: Float, toX: Float, toY: Float): Way? {
        val (sc, sr) = cellOf(fromX, fromY)
        val (ec, er) = cellOf(toX, toY)
        val start = idx(sc, sr); val goal = idx(ec, er)
        if (cost[goal] == BLOCKED) return null
        val cw = 1f / cols          // a cell's width in map widths
        val ch = aspect / rows      // a cell's height in map widths
        val best = FloatArray(cols * rows) { Float.MAX_VALUE }
        val from = IntArray(cols * rows) { -1 }
        val heap = Heap(cols * rows)
        fun guess(i: Int): Float { val c = i % cols; val r = i / cols; val dx = (c - ec) * cw; val dy = (r - er) * ch; return sqrt(dx * dx + dy * dy) * MIN_COST }
        best[start] = 0f
        heap.push(start, guess(start))
        val dc = intArrayOf(1, -1, 0, 0, 1, 1, -1, -1); val dr = intArrayOf(0, 0, 1, -1, 1, -1, 1, -1)
        while (heap.size > 0) {
            val u = heap.pop()
            if (u == goal) break
            val uc = u % cols; val ur = u / cols
            val cu = cost[u].let { if (it == BLOCKED) 1f else it } // the start may sit on water's edge
            for (k in 0 until 8) {
                val c = uc + dc[k]; val r = ur + dr[k]
                if (c !in 0 until cols || r !in 0 until rows) continue
                val v = idx(c, r)
                if (cost[v] == BLOCKED) continue
                // No cutting a corner between two blocked cells (a river drawn on the diagonal).
                if (k >= 4 && (cost[idx(uc + dc[k], ur)] == BLOCKED && cost[idx(uc, ur + dr[k])] == BLOCKED)) continue
                val step = sqrt((dc[k] * cw) * (dc[k] * cw) + (dr[k] * ch) * (dr[k] * ch))
                val d = best[u] + step * (cu + cost[v]) / 2f
                if (d < best[v]) { best[v] = d; from[v] = u; heap.push(v, d + guess(v)) }
            }
        }
        if (best[goal] == Float.MAX_VALUE) return null
        val cells = mutableListOf<Int>()
        var i = goal
        while (i != -1) { cells += i; i = from[i] }
        cells.reverse()
        val pts = straighten(cells).map { WalkRoute.Pt((it % cols + 0.5f) / cols, (it / cols + 0.5f) / rows) }.toMutableList()
        pts[0] = WalkRoute.Pt(fromX, fromY); pts[pts.size - 1] = WalkRoute.Pt(toX, toY)
        return Way(pts, WalkRoute.length(pts, aspect), best[goal])
    }

    private val MIN_COST = 1f / (SPEED.values.maxOrNull() ?: 1f).let { if (boat) max(it, BOAT_SPEED) else it }

    /** Keeps only the cells where the way turns, dropping those it can see past over ground of the same cost. */
    private fun straighten(cells: List<Int>): List<Int> {
        if (cells.size <= 2) return cells
        val out = mutableListOf(cells[0])
        var a = 0
        while (a < cells.size - 1) {
            var b = cells.size - 1
            while (b > a + 1 && !clear(cells[a], cells[b])) b--
            out += cells[b]; a = b
        }
        return out
    }

    /** Whether the straight line between two cells crosses only ground as cheap as both ends (so skipping the
     *  cells between changes nothing that matters). */
    private fun clear(a: Int, b: Int): Boolean {
        val limit = max(cost[a], cost[b]) + 0.01f
        val ac = a % cols; val ar = a / cols; val bc = b % cols; val br = b / cols
        val n = max(abs(bc - ac), abs(br - ar)) * 2
        for (s in 0..n) {
            val t = s / max(1, n).toFloat()
            val c = (ac + (bc - ac) * t + 0.5f).toInt(); val r = (ar + (br - ar) * t + 0.5f).toInt()
            if (cost[idx(c, r)] > limit) return false
        }
        return true
    }

    /** A small binary heap of cell indexes by priority. */
    private class Heap(cap: Int) {
        private val items = IntArray(cap * 2 + 16); private val keys = FloatArray(cap * 2 + 16)
        var size = 0; private set
        fun push(i: Int, k: Float) {
            if (size == items.size) return
            var p = size++
            items[p] = i; keys[p] = k
            while (p > 0) { val q = (p - 1) / 2; if (keys[q] <= keys[p]) break; swap(p, q); p = q }
        }
        fun pop(): Int {
            val top = items[0]
            size--
            items[0] = items[size]; keys[0] = keys[size]
            var p = 0
            while (true) {
                val l = p * 2 + 1; val r = l + 1; var m = p
                if (l < size && keys[l] < keys[m]) m = l
                if (r < size && keys[r] < keys[m]) m = r
                if (m == p) break
                swap(p, m); p = m
            }
            return top
        }
        private fun swap(a: Int, b: Int) { val t = items[a]; items[a] = items[b]; items[b] = t; val k = keys[a]; keys[a] = keys[b]; keys[b] = k }
    }
}

/**
 * Grid references in the style of the military grid (MGRS), for a game map: columns A, B, C... and rows 1, 2, 3...
 * of [squares] across, and each square split 10 by 10 for a finer spot ("C4 37": column 3, row 7 inside C4).
 */
object GridRef {
    fun of(x: Float, y: Float, aspect: Float, squares: Int = 10): String {
        val size = 1f / squares
        val c = min(squares - 1, max(0, (x / size).toInt()))
        val rowsN = max(1, (squares * aspect + 0.999f).toInt())
        val r = min(rowsN - 1, max(0, (y * aspect / size).toInt()))
        val fx = min(9, max(0, ((x - c * size) / size * 10).toInt()))
        val fy = min(9, max(0, ((y * aspect - r * size) / size * 10).toInt()))
        return "${letters(c)}${r + 1} $fx$fy"
    }

    /** The middle of a square named "C4" (or a spot in it, "C4 37"), or null. */
    fun spot(ref: String, aspect: Float, squares: Int = 10): Pair<Float, Float>? {
        val m = Regex("""^\s*([A-Za-z]{1,2})\s*-?\s*(\d{1,2})(?:\s*[- ]?\s*(\d)(\d))?\s*$""").find(ref) ?: return null
        val c = m.groupValues[1].uppercase().fold(0) { a, ch -> a * 26 + (ch - 'A' + 1) } - 1
        val r = m.groupValues[2].toInt() - 1
        val size = 1f / squares
        val fx = m.groupValues[3].toIntOrNull()?.let { (it + 0.5f) / 10f } ?: 0.5f
        val fy = m.groupValues[4].toIntOrNull()?.let { (it + 0.5f) / 10f } ?: 0.5f
        val x = (c + fx) * size
        val y = (r + fy) * size / aspect
        return if (c < 0 || r < 0 || x > 1f || y > 1f) null else x to y
    }

    private fun letters(n: Int): String = if (n < 26) ('A' + n).toString() else letters(n / 26 - 1) + ('A' + n % 26)
}
