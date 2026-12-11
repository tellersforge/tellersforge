package org.tellersforge.screen.ai

import org.tellersforge.screen.game.SkinId
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

/**
 * The app's one texture library (Danny, 2026-12-11: textures live in the app, one standard for every setting and skin).
 * The big AI only says what is where, by type, in a map sheet; this paints it as an SVG map in the skin's look.
 *
 * Danny's texture rules: no repeating tiles (every area scatters its own pieces at random spots, sizes and turns),
 * irregular polygons instead of circles and ovals, lean-tos and tents are rectangles from above, parking lots have a
 * centre line with stall lines off it, and wrecks get real detail (hood, windshield, roof, panels, rust).
 */
object MapPainter {
    /** SVG units per foot at most; big maps get fewer so the file stays small. */
    private const val UNITS_PER_FOOT = 3f
    private const val MAX_UNITS = 4800f
    /** At most this many scattered pieces per area, so a big area stays quick to draw. */
    private const val MAX_PIECES = 2200

    /** Paints [sheet] (which must have a size) in [style]. The same sheet always paints the same way. */
    fun paint(sheet: MapSheet, style: MapStyle = MapStyle.WILDLANDS): String {
        val wFt = sheet.widthFt.takeIf { it > 0f } ?: 600f
        val hFt = sheet.heightFt.takeIf { it > 0f } ?: 400f
        val u = min(UNITS_PER_FOOT, MAX_UNITS / max(wFt, hFt))
        val w = wFt * u
        val h = hFt * u
        val p = Painter(w, h, u, style, Random(sheet.map.hashCode()))
        return p.paint(sheet)
    }

    private class Painter(val w: Float, val h: Float, val u: Float, val style: MapStyle, val rnd: Random) {
        val out = StringBuilder()
        val defs = StringBuilder()
        var clipCount = 0
        /** How much bigger than the swatches' own size objects are drawn: the swatches have 3 units per foot. */
        val k = u / 3f

        fun c(key: String) = style.colour(key)
        fun r(a: Float, b: Float) = a + rnd.nextFloat() * (b - a)
        fun <T> pick(list: List<T>) = list[rnd.nextInt(list.size)]

        fun paint(sheet: MapSheet): String {
            out.append("""<rect width="${n(w)}" height="${n(h)}" fill="${c("ground")}"/>""")
            ground(0f, 0f, w, h)
            val f = sheet.features
            // Water inside a stilt town's decks is an open gap in them (Sunburn Springs' pool), so it goes on top.
            val decks = f.filter { it.type == Feature.DECK }
            fun inDeck(w: MapFeature) = w.type == Feature.LAKE && decks.any { d -> w.points.any { p -> inside(p.x, p.y, d.points) } }
            val order = listOf<(MapFeature) -> Boolean>(
                { it.type.shape == Feature.Shape.AREA && !it.type.isWater && !it.type.isBuilding && it.type != Feature.DECK && it.type != Feature.PARKING },
                { it.type == Feature.PARKING },
                { it.type.isWater && !inDeck(it) },
                { it.type == Feature.RIVER || it.type == Feature.STREAM },
                { it.type == Feature.DECK },
                { inDeck(it) },
                { it.type in ROADS },
                { it.type == Feature.RAIL },
                { it.type.isBuilding },
                { it.type.shape == Feature.Shape.LINE && it.type !in ROADS && !it.type.isWater && it.type != Feature.RAIL },
                { it.type.shape == Feature.Shape.POINT },
            )
            val done = mutableSetOf<MapFeature>()
            order.forEach { pick -> f.filter { it !in done && pick(it) }.forEach { feat -> done += feat; wrapped(feat) { draw(feat) } } }
            f.filter { it.name.isNotBlank() && it.type.shape != Feature.Shape.POINT }.forEach { label(it) }
            return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}">""" +
                "<defs>$defs</defs>$out</svg>\n"
        }

        /** A tier 2 or 3 addition goes in its own group, so the Table leaves it out until approved. */
        fun wrapped(f: MapFeature, body: () -> Unit) {
            if (f.addId.isEmpty()) return body()
            out.append("""<g class="tf-added" id="${f.addId}">""")
            body()
            out.append("</g>")
        }

        fun xy(p: ScenePlace) = p.x * w to p.y * h

        fun draw(f: MapFeature) {
            val pts = f.points.map { xy(it) }
            when (f.type.shape) {
                Feature.Shape.AREA -> area(f.type, pts)
                Feature.Shape.LINE -> line(f.type, pts, f.height)
                Feature.Shape.POINT -> pts.forEach { (x, y) -> thing(f.type, x, y) }
            }
        }

        // ---------- areas: clip to the outline, then scatter fresh pieces over the whole of it.

        fun area(t: Feature, pts: List<Pair<Float, Float>>) {
            if (pts.size < 3) return
            val id = "a${clipCount++}"
            val d = poly(pts)
            defs.append("""<clipPath id="$id"><path d="$d"/></clipPath>""")
            val x0 = pts.minOf { it.first }; val y0 = pts.minOf { it.second }
            val x1 = pts.maxOf { it.first }; val y1 = pts.maxOf { it.second }
            out.append("""<g clip-path="url(#$id)">""")
            fill(t, x0, y0, x1 - x0, y1 - y0)
            out.append("</g>")
            if (t.isBuilding) out.append("""<path d="$d" fill="none" stroke="${c("edge")}" stroke-width="${n(1.2f * k)}"${if (t == Feature.COLLAPSED) """ stroke-dasharray="${n(8 * k)} ${n(4 * k)}"""" else ""}/>""")
            if (t == Feature.LAKE) {
                // Deeper water towards the middle: the colour darkens in two steps, like a real pool seen from above.
                val cx = pts.sumOf { it.first.toDouble() }.toFloat() / pts.size
                val cy = pts.sumOf { it.second.toDouble() }.toFloat() / pts.size
                listOf(0.62f to "water.mid", 0.32f to "pool.deep").forEach { (sc, key) ->
                    val inner = pts.map { (x, y) -> (cx + (x - cx) * sc * r(0.9f, 1.05f)) to (cy + (y - cy) * sc * r(0.9f, 1.05f)) }
                    out.append("""<path d="${poly(inner)}" fill="${c(key)}" opacity="0.85"/>""")
                }
                out.append("""<path d="$d" fill="none" stroke="${c("shore")}" stroke-width="${n(2.5f * k)}"/>""")
            }
            if (t == Feature.DECK) out.append("""<path d="$d" fill="none" stroke="${c("deck.edge")}" stroke-width="${n(1.6f * k)}"/>""")
        }

        /** How many pieces to scatter: one per [each] square units, at most [MAX_PIECES]; and how much bigger each gets when capped. */
        fun count(w: Float, h: Float, each: Float): Pair<Int, Float> {
            val want = w * h / (each * k * k)
            val n = min(want, MAX_PIECES.toFloat())
            return max(1, n.toInt()) to sqrt(max(1f, want / max(1f, n))) * k
        }

        fun scatter(x: Float, y: Float, w: Float, h: Float, each: Float, piece: (Float, Float, Float) -> Unit) {
            val (n, s) = count(w, h, each)
            repeat(n) { piece(x + r(0f, w), y + r(0f, h), s) }
        }

        fun fill(t: Feature, x: Float, y: Float, w: Float, h: Float) {
            fun base(key: String) = out.append("""<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c(key)}"/>""")
            fun shards(each: Float, size: ClosedFloatingPointRange<Float>, keys: List<String>, stroke: String? = null) =
                scatter(x, y, w, h, each) { px, py, s -> out.append("""<path d="${shard(px, py, r(size.start, size.endInclusive) * s)}" fill="${c(pick(keys))}"${stroke?.let { """ stroke="${c(it)}" stroke-width="${n(0.3f * s)}"""" } ?: ""}/>""") }
            fun blobs(each: Float, size: ClosedFloatingPointRange<Float>, keys: List<String>, opacity: Float = 1f, sides: Int = 7) =
                scatter(x, y, w, h, each) { px, py, s -> out.append("""<path d="${poly(blob(px, py, r(size.start, size.endInclusive) * s, sides, 0.45f))}" fill="${c(pick(keys))}"${if (opacity < 1f) """ opacity="${n(opacity)}"""" else ""}/>""") }
            fun cracks(each: Float, key: String) = scatter(x, y, w, h, each) { px, py, s ->
                var cx = px; var cy = py
                val d = StringBuilder("M${n(cx)} ${n(cy)}")
                repeat(3 + rnd.nextInt(4)) { cx += r(-12f, 12f) * s; cy += r(-12f, 12f) * s; d.append(" L${n(cx)} ${n(cy)}") }
                out.append("""<path d="$d" stroke="${c(key)}" stroke-width="${n(0.8f * s)}" fill="none"/>""")
            }
            when (t) {
                Feature.ASPHALT -> asphalt(x, y, w, h)
                Feature.PARKING -> parking(x, y, w, h)
                Feature.CONCRETE -> concrete(x, y, w, h)
                Feature.GRAVEL -> { base("gravel"); shards(22f, 0.7f..1.6f, listOf("gravel.1", "gravel.2", "gravel.3")) }
                Feature.DIRT, Feature.TOWN -> { base("dirt"); shards(60f, 0.5f..1.1f, listOf("dirt.1", "dirt.2", "dirt.3")) }
                Feature.SALT -> { base("salt"); cracks(300f, "salt.crack") }
                Feature.RUBBLE, Feature.RUGGED -> { base("rubble"); shards(45f, 1.5f..5.5f, listOf("rubble.1", "rubble.2", "rubble.3", "rubble.4"), "rubble.edge") }
                Feature.MOUNTAIN -> { base("mountain"); shards(80f, 3f..9f, listOf("rubble.1", "rubble.2", "mountain.dark")) }
                Feature.SCORCHED -> { base("scorched"); blobs(600f, 3f..10f, listOf("scorched.dark"), 0.55f, 8) }
                Feature.SCRUB -> { base("sage"); blobs(110f, 1.4f..3.4f, listOf("sage.1", "sage.2", "sage.3"), sides = 6) }
                Feature.SNOW -> { base("snow"); scatter(x, y, w, h, 700f) { px, py, s -> out.append("""<path d="M${n(px)} ${n(py)} q ${n(r(4f, 8f) * s)} ${n(r(-3f, -1f) * s)} ${n(r(10f, 18f) * s)} 0" stroke="${c("snow.drift")}" stroke-width="${n(s)}" fill="none"/>""") } }
                Feature.MUD -> { base("mud"); blobs(260f, 2f..6f, listOf("mud.1", "mud.2", "mud.3")) }
                Feature.MARSH -> {
                    base("mud"); blobs(400f, 3f..8f, listOf("water"), 0.8f)
                    scatter(x, y, w, h, 90f) { px, py, s -> out.append("""<path d="M${n(px)} ${n(py)} l${n(r(-1f, 1f) * s)} ${n(-4f * s)}" stroke="${c("reed")}" stroke-width="${n(0.7f * s)}"/>""") }
                }
                Feature.SAND -> { base("sand"); scatter(x, y, w, h, 900f) { px, py, s -> out.append("""<path d="M${n(px)} ${n(py)} q ${n(10f * s)} ${n(-4f * s)} ${n(r(18f, 30f) * s)} 0" stroke="${c("sand.ripple")}" stroke-width="${n(s)}" fill="none"/>""") } }
                Feature.WOOD -> {
                    base("wood")
                    scatter(x, y, w, h, 140f) { px, py, s -> tree(px, py, s, dead = rnd.nextFloat() < style.deadTrees) }
                }
                Feature.LAKE -> {
                    base("water")
                    scatter(x, y, w, h, 500f) { px, py, s -> out.append("""<path d="M${n(px)} ${n(py)} q ${n(r(3f, 6f) * s)} ${n(-2f * s)} ${n(r(8f, 13f) * s)} 0" stroke="${c("water.ripple")}" stroke-width="${n(s)}" fill="none"/>""") }
                }
                Feature.DECK -> planks(x, y, w, h)
                Feature.BUILDING -> roof(style.defaultRoof, x, y, w, h)
                else -> if (t.isBuilding) roof(t, x, y, w, h) else base("ground")
            }
        }

        /** The open ground under everything: a few patches so it never reads as one flat colour. */
        fun ground(x: Float, y: Float, w: Float, h: Float) =
            scatter(x, y, w, h, 260f) { px, py, s -> out.append("""<path d="${shard(px, py, r(0.6f, 1.4f) * s)}" fill="${c(pick(listOf("ground.1", "ground.2")))}"/>""") }

        fun asphalt(x: Float, y: Float, w: Float, h: Float) {
            out.append("""<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c("asphalt")}"/>""")
            scatter(x, y, w, h, 40f) { px, py, s -> out.append("""<rect x="${n(px)}" y="${n(py)}" width="${n(s)}" height="${n(s)}" fill="${c(pick(listOf("asphalt.1", "asphalt.2")))}"/>""") }
            scatter(x, y, w, h, 1800f) { px, py, s ->
                var cx = px; var cy = py
                val d = StringBuilder("M${n(cx)} ${n(cy)}")
                repeat(3 + rnd.nextInt(4)) { cx += r(-12f, 12f) * s; cy += r(-12f, 12f) * s; d.append(" L${n(cx)} ${n(cy)}") }
                out.append("""<path d="$d" stroke="${c("asphalt.crack")}" stroke-width="${n(0.8f * s)}" fill="none"/>""")
            }
            scatter(x, y, w, h, 6000f) { px, py, s -> out.append("""<path d="${shard(px, py, r(2.5f, 5f) * s)}" fill="${c("asphalt.hole")}"/>""") }
        }

        /** A centre line along the lot's long side, with stall lines off both sides of it. */
        fun parking(x: Float, y: Float, w: Float, h: Float) {
            asphalt(x, y, w, h)
            val along = w >= h
            val stall = r(18f, 22f) * k
            val rows = max(1, ((if (along) h else w) / (100f * k)).roundToInt())
            val band = (if (along) h else w) / rows
            val depth = min(band / 2f - 4f * k, 46f * k)
            repeat(rows) { i ->
                val mid = (if (along) y else x) + band * (i + 0.5f)
                val len = if (along) w else h
                val start = if (along) x else y
                out.append(if (along) """<path d="M${n(x)} ${n(mid)} H${n(x + w)}" stroke="${c("paint")}" stroke-width="${n(1.8f * k)}" opacity="0.65"/>"""
                    else """<path d="M${n(mid)} ${n(y)} V${n(y + h)}" stroke="${c("paint")}" stroke-width="${n(1.8f * k)}" opacity="0.65"/>""")
                var s = start + r(2f, 8f) * k
                while (s < start + len) {
                    for (sgn in listOf(-1f, 1f)) {
                        val o = n(r(0.35f, 0.7f))
                        out.append(if (along) """<path d="M${n(s)} ${n(mid)} V${n(mid + sgn * depth)}" stroke="${c("paint")}" stroke-width="${n(1.4f * k)}" opacity="$o"/>"""
                            else """<path d="M${n(mid)} ${n(s)} H${n(mid + sgn * depth)}" stroke="${c("paint")}" stroke-width="${n(1.4f * k)}" opacity="$o"/>""")
                    }
                    s += stall
                }
            }
        }

        fun concrete(x: Float, y: Float, w: Float, h: Float) {
            val s = r(34f, 40f) * k * max(1f, sqrt(w * h / (MAX_PIECES * 1600f * k * k)))
            var gx = x
            while (gx < x + w) {
                var gy = y
                while (gy < y + h) {
                    out.append("""<rect x="${n(gx)}" y="${n(gy)}" width="${n(s)}" height="${n(s)}" fill="${c(pick(listOf("concrete.1", "concrete.2", "concrete.3", "concrete.4")))}" stroke="${c("concrete.joint")}" stroke-width="${n(k)}"/>""")
                    if (rnd.nextFloat() < 0.3f) out.append("""<path d="${shard(gx + r(0f, s), gy + (if (rnd.nextBoolean()) 0f else s), r(1.2f, 2.4f) * k)}" fill="${c("weed")}"/>""")
                    gy += s
                }
                gx += s
            }
        }

        /** Planks over water: a few missing, so the water shows through, and pile heads. */
        fun planks(x: Float, y: Float, w: Float, h: Float) {
            out.append("""<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c("water")}"/>""")
            val (_, grow) = count(w, h, 140f)
            var py = y
            val rowH = 4f * grow
            while (py < y + h) {
                var px = x - r(0f, 40f) * grow
                while (px < x + w) {
                    val len = r(30f, 70f) * grow
                    if (rnd.nextFloat() > 0.04f) out.append("""<rect x="${n(px)}" y="${n(py)}" width="${n(len - 0.8f * grow)}" height="${n(rowH - 0.6f * grow)}" fill="${c(pick(listOf("plank.1", "plank.2", "plank.3", "plank.4")))}"/>""")
                    px += len
                }
                py += rowH
            }
        }

        fun roof(t: Feature, x: Float, y: Float, w: Float, h: Float) {
            fun base(key: String) = out.append("""<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c(key)}"/>""")
            // Ribs and rows run across the building's short side, as roofing does.
            val across = w >= h
            fun ribs(baseKey: String, ribKey: String, rust: Float) {
                base(baseKey)
                var p = 0f
                val len = if (across) w else h
                while (p < len) {
                    out.append(if (across) """<path d="M${n(x + p)} ${n(y)} V${n(y + h)}" stroke="${c(ribKey)}" stroke-width="${n(1.6f * k)}"/>"""
                        else """<path d="M${n(x)} ${n(y + p)} H${n(x + w)}" stroke="${c(ribKey)}" stroke-width="${n(1.6f * k)}"/>""")
                    p += r(5.4f, 6.6f) * k
                }
                scatter(x, y, w, h, 900f / max(0.05f, rust)) { px, py, s -> out.append("""<path d="${poly(blob(px, py, r(3f, 9f) * s, 7, 0.45f))}" fill="${c("rust.spot")}" opacity="${n(r(0.4f, 0.8f))}"/>""") }
            }
            when (t) {
                Feature.ROOF_TIN -> ribs("tin", "tin.rib", 0.2f)
                Feature.ROOF_RUST -> ribs("rust", "rust.rib", 1f)
                Feature.ROOF_TARP -> {
                    base("tarp")
                    scatter(x, y, w, h, 500f) { px, py, s -> out.append("""<path d="M${n(px)} ${n(py)} l${n(r(10f, 30f) * s)} ${n(r(-6f, 6f) * s)}" stroke="${c("tarp.crease")}" stroke-width="${n(r(0.6f, 1.6f) * s)}"/>""") }
                }
                Feature.ROOF_SHINGLE -> {
                    base("shingle")
                    var py = y
                    while (py < y + h) {
                        var px = x - r(0f, 8f) * k
                        while (px < x + w) {
                            val sw = r(6f, 10f) * k
                            val key = if (rnd.nextFloat() < 0.08f) "shingle.gap" else pick(listOf("shingle.1", "shingle.2", "shingle.3"))
                            out.append("""<rect x="${n(px)}" y="${n(py)}" width="${n(sw - 0.6f * k)}" height="${n(4.4f * k)}" fill="${c(key)}"/>""")
                            px += sw
                        }
                        py += 5f * k
                    }
                }
                Feature.ROOF_FLAT -> {
                    base("tarroof")
                    scatter(x, y, w, h, 25f) { px, py, s -> out.append("""<rect x="${n(px)}" y="${n(py)}" width="${n(0.9f * s)}" height="${n(0.9f * s)}" fill="${c("tarroof.grit")}"/>""") }
                    repeat(1 + rnd.nextInt(3)) {
                        val s = r(8f, 14f) * k
                        out.append("""<rect x="${n(x + r(0.1f, 0.8f) * w)}" y="${n(y + r(0.1f, 0.8f) * h)}" width="${n(s)}" height="${n(s * r(0.7f, 1.2f))}" fill="${c("vent")}" stroke="${c("edge")}" stroke-width="${n(0.6f * k)}"/>""")
                    }
                }
                Feature.ROOF_PATCHED -> {
                    var py = y
                    while (py < y + h) {
                        var px = x - r(0f, 20f) * k
                        val ph = r(16f, 26f) * k
                        while (px < x + w) {
                            val pw = r(18f, 34f) * k
                            out.append("""<rect x="${n(px)}" y="${n(py)}" width="${n(pw)}" height="${n(ph)}" fill="${c(pick(listOf("patch.1", "patch.2", "patch.3", "patch.4", "patch.5")))}" stroke="${c("edge")}" stroke-width="${n(0.6f * k)}"/>""")
                            if (rnd.nextFloat() < 0.3f) out.append("""<path d="${poly(blob(px + pw / 2, py + ph / 2, r(2f, 5f) * k, 6, 0.4f))}" fill="${c("rust.spot")}" opacity="0.7"/>""")
                            px += pw - r(0f, 3f) * k
                        }
                        py += ph - r(0f, 2f) * k
                    }
                }
                Feature.COLLAPSED -> {
                    base("rubble")
                    out.append("""<path d="M${n(x)} ${n(y)} L${n(x + w)} ${n(y + h)} M${n(x + w)} ${n(y)} L${n(x + w * 0.35f)} ${n(y + h * 0.6f)}" stroke="${c("rubble.4")}" stroke-width="${n(2f * k)}"/>""")
                    scatter(x, y, w, h, 120f) { px, py, s -> out.append("""<path d="${shard(px, py, r(2f, 5f) * s)}" fill="${c(pick(listOf("rubble.2", "rubble.3")))}"/>""") }
                }
                Feature.BURNED -> {
                    base("burned")
                    val m = min(w, h) * 0.15f
                    out.append("""<rect x="${n(x + m)}" y="${n(y + m)}" width="${n(w - 2 * m)}" height="${n(h - 2 * m)}" fill="${c("scorched")}"/>""")
                    out.append("""<path d="M${n(x + m)} ${n(y + m)} L${n(x + w - m)} ${n(y + h - m)}" stroke="${c("burned")}" stroke-width="${n(2f * k)}"/>""")
                }
                else -> ribs("tin", "tin.rib", 0.2f)
            }
        }

        // ---------- lines

        fun line(t: Feature, pts: List<Pair<Float, Float>>, height: Float?) {
            if (pts.size < 2) return
            val d = "M" + pts.joinToString(" L") { (x, y) -> "${n(x)} ${n(y)}" }
            fun stroke(key: String, width: Float, extra: String = "") =
                out.append("""<path d="$d" fill="none" stroke="${c(key)}" stroke-width="${n(width * k)}"${if ("stroke-linecap" in extra) "" else " stroke-linecap=\"round\""} stroke-linejoin="round"$extra/>""")
            when (t) {
                Feature.RIVER -> { stroke("shore", 34f); stroke("water", 30f) }
                Feature.STREAM -> { stroke("shore", 12f); stroke("water", 9f) }
                Feature.MAIN_ROAD -> { stroke("road.edge", 76f); stroke("road.main", 72f); stroke("paint", 2f, """ stroke-dasharray="${n(18f * k)} ${n(18f * k)}" opacity="0.5"""") }
                Feature.ROAD -> { stroke("road.edge", 52f); stroke("road", 48f); stroke("paint", 1.6f, """ stroke-dasharray="${n(16f * k)} ${n(22f * k)}" opacity="0.4"""") }
                Feature.TRACK -> stroke("track", 24f)
                Feature.PATH -> stroke("track", 9f, """ opacity="0.8"""")
                Feature.CLIFF -> { stroke("cliff", 6f); stroke("cliff", 14f, """ stroke-dasharray="${n(2f * k)} ${n(6f * k)}"""") }
                Feature.CONTOUR -> stroke("contour", 1.2f)
                Feature.RAIL -> {
                    stroke("rail.bed", 16f)
                    stroke("rail.tie", 14f, """ stroke-dasharray="${n(3f * k)} ${n(4f * k)}" stroke-linecap="butt"""")
                    offset(pts, 4f * k).let { a -> out.append("""<path d="${open(a)}" fill="none" stroke="${c("rail")}" stroke-width="${n(1.6f * k)}"/>""") }
                    offset(pts, -4f * k).let { a -> out.append("""<path d="${open(a)}" fill="none" stroke="${c("rail")}" stroke-width="${n(1.6f * k)}"/>""") }
                }
                Feature.FENCE -> {
                    stroke("fence", 3f, """ stroke-dasharray="${n(2f * k)} ${n(2f * k)}" opacity="0.85" stroke-linecap="butt"""")
                    along(pts, r(28f, 34f) * k) { x, y, _ -> out.append("""<rect x="${n(x - 1.5f * k)}" y="${n(y - 1.5f * k)}" width="${n(3f * k)}" height="${n(3f * k)}" fill="${c("fence.post")}"/>""") }
                }
                Feature.BARBED_WIRE -> {
                    stroke("wire", 1f)
                    along(pts, 8f * k) { x, y, a -> out.append("""<path d="M${n(x - 2f * k)} ${n(y - 3f * k)} l${n(4f * k)} ${n(6f * k)} M${n(x + 2f * k)} ${n(y - 3f * k)} l${n(-4f * k)} ${n(6f * k)}" stroke="${c("wire")}" stroke-width="${n(0.8f * k)}" transform="rotate(${n(a)} ${n(x)} ${n(y)})"/>""") }
                }
                Feature.SANDBAGS -> along(pts, 8.5f * k) { x, y, a ->
                    out.append("""<rect x="${n(x - 4f * k)}" y="${n(y - 3.2f * k)}" width="${n(8f * k)}" height="${n(6.4f * k)}" rx="${n(1.6f * k)}" fill="${c("sandbag")}" stroke="${c("sandbag.edge")}" stroke-width="${n(0.7f * k)}" transform="rotate(${n(a + r(-6f, 6f))} ${n(x)} ${n(y)})"/>""")
                }
                Feature.TYRES -> along(pts, 10.5f * k) { x, y, _ ->
                    out.append("""<path d="${poly(blob(x, y, 4.8f * k, 8, 0.06f))}" fill="${c("tyre")}"/><path d="${poly(blob(x, y, 2f * k, 8, 0.05f))}" fill="${c("tyre.hub")}"/>""")
                }
                Feature.POWER_LINE -> {
                    stroke("wire", 0.5f)
                    along(pts, 120f * k) { x, y, a -> out.append("""<g transform="rotate(${n(a)} ${n(x)} ${n(y)})"><rect x="${n(x - 2.5f * k)}" y="${n(y - 4f * k)}" width="${n(5f * k)}" height="${n(8f * k)}" fill="${c("pole")}"/><rect x="${n(x - 1f * k)}" y="${n(y - 6f * k)}" width="${n(2f * k)}" height="${n(12f * k)}" fill="${c("pole.arm")}"/></g>""") }
                }
                else -> stroke("edge", 2f)
            }
        }

        /** Calls [at] every [step] units along a line, with the line's heading in degrees. */
        fun along(pts: List<Pair<Float, Float>>, step: Float, at: (Float, Float, Float) -> Unit) {
            var carry = 0f
            pts.zipWithNext().forEach { (a, b) ->
                val dx = b.first - a.first; val dy = b.second - a.second
                val len = sqrt(dx * dx + dy * dy)
                if (len == 0f) return@forEach
                val deg = (kotlin.math.atan2(dy, dx) * 180f / PI.toFloat())
                var t = carry
                while (t < len) { at(a.first + dx * t / len, a.second + dy * t / len, deg); t += step }
                carry = t - len
            }
        }

        fun offset(pts: List<Pair<Float, Float>>, by: Float): List<Pair<Float, Float>> = pts.mapIndexed { i, p ->
            val a = pts[max(0, i - 1)]; val b = pts[min(pts.size - 1, i + 1)]
            val dx = b.first - a.first; val dy = b.second - a.second
            val l = max(0.0001f, sqrt(dx * dx + dy * dy))
            (p.first - dy / l * by) to (p.second + dx / l * by)
        }

        // ---------- things, one per point, at a random turn. Drawn at their own size in feet.

        fun thing(t: Feature, x: Float, y: Float) {
            val turn = r(0f, 360f)
            val body = when (t) {
                Feature.CAR -> car(pick(style.carColours))
                Feature.TRUCK -> truck()
                Feature.BUS -> bus()
                Feature.CONTAINER -> container()
                Feature.TENT -> """<rect x="-13" y="-9" width="26" height="18" fill="${c("canvas")}" stroke="${c("edge")}" stroke-width="0.9"/><path d="M-13 0 H13" stroke="${c("edge")}" stroke-width="1"/><path d="M-13 -9 L0 0 L-13 9 M13 -9 L0 0 L13 9" stroke="${c("canvas.fold")}" stroke-width="0.5" fill="none"/>"""
                Feature.LEAN_TO -> """<rect x="-14" y="-9" width="28" height="18" fill="${c("leanto")}" stroke="${c("edge")}" stroke-width="0.9"/>""" +
                    (-6..8 step 3).joinToString("") { yy -> """<path d="M-14 $yy H14" stroke="${c("leanto.rib")}" stroke-width="0.8"/>""" } +
                    """<rect x="-14" y="7" width="28" height="2" fill="${c("edge")}" opacity="0.5"/>"""
                Feature.STALL -> """<rect x="-11" y="-7" width="22" height="14" fill="${c("awning")}" stroke="${c("edge")}"/>""" +
                    (0 until 6).joinToString("") { i -> """<rect x="${n(-11f + i * 3.67f)}" y="-7" width="1.8" height="14" fill="${c(style.awningStripe)}"/>""" }
                Feature.WATER_TOWER -> """<path d="${poly(blob(0f, 0f, 12f, 12, 0.02f, 0f))}" fill="${c("concrete.1")}" stroke="${c("rubble.edge")}" stroke-width="1.5"/><path d="${poly(blob(0f, 0f, 4f, 8, 0.02f, 0f))}" fill="${c("concrete.joint")}"/>"""
                Feature.TANK -> """<path d="${poly(blob(0f, 0f, 13f, 12, 0.02f, 0f))}" fill="${c("vent")}" stroke="${c("edge")}" stroke-width="1.5"/><path d="M0 -13 V13 M-13 0 H13" stroke="${c("tin.rib")}" stroke-width="0.6"/>"""
                Feature.CRATER -> """<path d="${poly(blob(0f, 0f, 27f, 14, 0.12f))}" fill="${c("crater.rim")}"/><path d="${poly(blob(0f, 0f, 19f, 12, 0.15f))}" fill="${c("crater.mid")}"/><path d="${poly(blob(-2f, -2f, 11f, 9, 0.2f))}" fill="${c("crater.pit")}"/>""" +
                    (0 until 12).joinToString("") { val a = r(0f, 6.28f); val d = r(24f, 31f); """<path d="${shard(cos(a) * d, sin(a) * d, r(1.5f, 3f))}" fill="${c("crater.spray")}"/>""" }
                Feature.MUD_POT -> """<path d="${poly(blob(0f, 0f, 16f, 11, 0.15f, sy = 0.75f))}" fill="${c("mudpot")}"/><path d="${poly(blob(0f, 0f, 10f, 9, 0.18f, sy = 0.75f))}" fill="${c("mudpot.mid")}"/><path d="${shard(-4f, -2f, 2f)}" fill="${c("mudpot.bubble")}"/><path d="${shard(4f, 2f, 1.6f)}" fill="${c("mudpot.bubble")}"/>"""
                Feature.GEYSER -> """<path d="${poly(blob(0f, 0f, 17f, 12, 0.15f))}" fill="${c("sinter")}"/><path d="${poly(blob(0f, 0f, 10f, 10, 0.15f))}" fill="${c("sinter.mid")}"/><path d="${poly(blob(0f, 0f, 4f, 7, 0.2f))}" fill="${c("pool.deep")}"/>"""
                Feature.TREE -> { tree(x, y, k, dead = false); return }
                Feature.DEAD_TREE -> { tree(x, y, k, dead = true); return }
                Feature.TOXIC -> """<path d="${poly(blob(0f, 0f, 15f, 10, 0.22f, sy = 0.6f))}" fill="${c("toxic")}" opacity="0.55"/><path d="${poly(blob(0f, 0f, 9f, 8, 0.22f, sy = 0.6f))}" fill="${c("toxic.glow")}" opacity="0.75"/>"""
                Feature.OIL -> """<path d="${poly(blob(0f, 0f, 15f, 10, 0.22f, sy = 0.6f))}" fill="${c("oil")}"/><path d="${poly(blob(-4f, -2f, 5f, 7, 0.25f, sy = 0.6f))}" fill="${c("oil.sheen1")}" opacity="0.5"/><path d="${poly(blob(5f, 2f, 4f, 7, 0.25f, sy = 0.6f))}" fill="${c("oil.sheen2")}" opacity="0.5"/>"""
                Feature.BRIDGE -> """<rect x="-40" y="-10" width="80" height="20" fill="${c("plank.1")}" stroke="${c("edge")}" stroke-width="1.5"/>"""
                Feature.FORD -> """<path d="${poly(blob(0f, 0f, 14f, 9, 0.3f))}" fill="${c("gravel")}" opacity="0.8"/>"""
                Feature.HEIGHT -> """<path d="M-5 4 L0 -5 L5 4 Z" fill="${c("contour")}"/>"""
                else -> return
            }
            out.append("""<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${n(k)})">$body</g>""")
        }

        /** A tree from above: a jagged crown with a shadow, or a dead one's bare branches. */
        fun tree(x: Float, y: Float, s: Float, dead: Boolean) {
            if (dead) {
                out.append("""<rect x="${n(x - 1.2f * s)}" y="${n(y - 1.2f * s)}" width="${n(2.4f * s)}" height="${n(2.4f * s)}" fill="${c("trunk")}"/>""")
                repeat(7) { i ->
                    val a = i * PI.toFloat() / 3.5f + r(0f, 0.4f); val l = r(6f, 9f) * s
                    out.append("""<path d="M${n(x)} ${n(y)} L${n(x + cos(a) * l)} ${n(y + sin(a) * l)}" stroke="${c("branch")}" stroke-width="${n(0.9f * s)}"/>""")
                }
            } else {
                val rr = r(6f, 9f) * s
                out.append("""<path d="${poly(blob(x + s, y + s, rr, 9, 0.3f))}" fill="#000" opacity="0.15"/>""")
                out.append("""<path d="${poly(blob(x, y, rr, 9, 0.3f))}" fill="${c("tree")}"/>""")
                out.append("""<path d="${poly(blob(x - s, y - s, rr * 0.5f, 7, 0.3f))}" fill="${c("tree.light")}"/>""")
            }
        }

        /** A car wreck, 46 x 22 (about 15 x 7 ft), nose to the right: hood, windshield, roof, rear window, doors, wheels, rust. */
        fun car(colour: String) = buildString {
            append("""<g transform="translate(-23 -11)">""")
            append("""<path d="M3 3 H38 Q44 3 45 8 V14 Q44 19 38 19 H3 Q1 19 1 16 V6 Q1 3 3 3 Z" fill="$colour" stroke="${c("edge")}" stroke-width="0.9"/>""")
            append("""<path d="M30 4.5 L34 6 V16 L30 17.5" fill="none" stroke="${c("edge")}" stroke-width="0.6"/>""")
            append("""<path d="M24 5 L30 6 V16 L24 17 Z" fill="${c("glass")}"/><path d="M25.5 6.5 L28 9" stroke="${c("glint")}" stroke-width="0.6"/>""")
            append("""<rect x="12" y="5.4" width="12" height="11.2" rx="2" fill="$colour" stroke="#00000055" stroke-width="0.4"/><rect x="13" y="6.4" width="10" height="9.2" rx="1.6" fill="#ffffff" opacity="0.08"/>""")
            append("""<path d="M8 6 L12 5 V17 L8 16 Z" fill="${c("glass")}"/><path d="M18 3 V5 M18 17 V19" stroke="${c("edge")}" stroke-width="0.6"/>""")
            append("""<rect x="27" y="1.8" width="2" height="1.4" fill="${c("edge")}"/><rect x="27" y="18.8" width="2" height="1.4" fill="${c("edge")}"/>""")
            listOf(6 to 1.6f, 33 to 1.6f, 6 to 18.8f, 33 to 18.8f).forEach { (wx, wy) -> append("""<rect x="$wx" y="$wy" width="5" height="1.6" fill="${c("tyre")}"/>""") }
            append("""<rect x="43.5" y="6" width="1.4" height="2.4" fill="${c("lamp")}"/><rect x="43.5" y="13.6" width="1.4" height="2.4" fill="${c("lamp")}"/>""")
            repeat((style.rust * 5).roundToInt()) { append("""<path d="${poly(blob(r(8f, 38f), r(7f, 15f), r(1.2f, 2.6f), 6, 0.3f))}" fill="${c("rust.spot")}" opacity="0.8"/>""") }
            append("</g>")
        }

        fun truck() = buildString {
            append("""<g transform="translate(-40 -11)">""")
            append("""<rect x="2" y="2" width="58" height="18" fill="${c("truck.bed")}" stroke="${c("edge")}" stroke-width="0.9"/>""")
            for (x in 7 until 60 step 5) append("""<path d="M$x 2 V20" stroke="${c("truck.rib")}" stroke-width="0.9"/>""")
            append("""<rect x="60" y="9" width="3" height="4" fill="${c("tyre")}"/>""")
            append("""<path d="M63 3 H76 Q79 3 79 6 V16 Q79 19 76 19 H63 Z" fill="${c("truck.cab")}" stroke="${c("edge")}" stroke-width="0.9"/>""")
            append("""<path d="M66 4 H71 V18 H66 Z" fill="${c("truck.roof")}" stroke="${c("edge")}" stroke-width="0.4"/><path d="M71 4.5 L74 5.5 V16.5 L71 17.5 Z" fill="${c("glass")}"/>""")
            append("""<rect x="61" y="1" width="2" height="2" fill="${c("tyre")}"/><rect x="61" y="19" width="2" height="2" fill="${c("tyre")}"/>""")
            repeat((style.rust * 6).roundToInt()) { append("""<path d="${poly(blob(r(18f, 76f), r(3f, 19f), r(2f, 4f), 6, 0.4f))}" fill="${c("rust.spot")}" opacity="0.7"/>""") }
            append("</g>")
        }

        fun bus() = buildString {
            append("""<g transform="translate(-45 -12)">""")
            append("""<path d="M3 2 H84 Q89 2 89 7 V17 Q89 22 84 22 H3 Q1 22 1 20 V4 Q1 2 3 2 Z" fill="${c("bus")}" stroke="${c("edge")}" stroke-width="0.9"/>""")
            for (x in 8 until 78 step 7) append("""<rect x="$x" y="2.6" width="5.5" height="2" fill="${c("glass")}"/><rect x="$x" y="19.4" width="5.5" height="2" fill="${c("glass")}"/>""")
            append("""<path d="M84 4 L87.5 6 V18 L84 20 Z" fill="${c("glass")}"/>""")
            append("""<rect x="20" y="8" width="8" height="8" fill="${c("bus.hatch")}" stroke="${c("edge")}" stroke-width="0.5"/><rect x="56" y="8" width="8" height="8" fill="${c("bus.hatch")}" stroke="${c("edge")}" stroke-width="0.5"/>""")
            append("""<path d="M2 12 H86" stroke="${c("bus.hatch")}" stroke-width="0.6"/>""")
            repeat((style.rust * 8).roundToInt()) { append("""<path d="${poly(blob(r(5f, 85f), r(5f, 19f), r(2f, 5f), 7, 0.45f))}" fill="${c("rust.spot")}" opacity="0.75"/>""") }
            append("</g>")
        }

        fun container() = buildString {
            append("""<g transform="translate(-20 -8)"><rect x="1" y="1" width="38" height="14" fill="${c("container")}" stroke="${c("edge")}"/>""")
            for (x in 4 until 38 step 3) append("""<path d="M$x 1 V15" stroke="${c("container.rib")}" stroke-width="1"/>""")
            repeat((style.rust * 3).roundToInt()) { append("""<path d="${poly(blob(r(4f, 36f), r(3f, 13f), r(1.5f, 3f), 6, 0.4f))}" fill="${c("rust.spot")}" opacity="0.7"/>""") }
            append("</g>")
        }

        fun label(f: MapFeature) {
            val p = f.points
            val x = p.sumOf { it.x.toDouble() }.toFloat() / p.size * w
            val y = p.sumOf { it.y.toDouble() }.toFloat() / p.size * h
            val size = max(12f, min(w, h) / 40f)
            out.append("""<text x="${n(x)}" y="${n(y)}" font-family="serif" font-size="${n(size)}" text-anchor="middle" fill="${c("label")}" stroke="${c("label.halo")}" stroke-width="${n(size / 6)}" paint-order="stroke">${esc(f.name)}</text>""")
        }

        // ---------- shapes: irregular polygons, never circles or ovals.

        fun blob(cx: Float, cy: Float, rad: Float, sides: Int = 7, jitter: Float = 0.35f, rot: Float? = null, sy: Float = 1f): List<Pair<Float, Float>> {
            val a0 = rot ?: r(0f, 6.28f)
            return (0 until sides).map { i ->
                val a = a0 + i * 2 * PI.toFloat() / sides
                (cx + cos(a) * rad * r(1 - jitter, 1 + jitter)) to (cy + sin(a) * rad * sy * r(1 - jitter, 1 + jitter))
            }
        }

        fun shard(cx: Float, cy: Float, s: Float) = poly(blob(cx, cy, s, 3 + rnd.nextInt(3), 0.45f))

        fun inside(x: Float, y: Float, poly: List<ScenePlace>): Boolean {
            var c = false
            var j = poly.size - 1
            for (i in poly.indices) {
                val a = poly[i]; val b = poly[j]
                if ((a.y > y) != (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c
                j = i
            }
            return c
        }
    }

    private val ROADS = setOf(Feature.MAIN_ROAD, Feature.ROAD, Feature.TRACK, Feature.PATH)

    private fun poly(pts: List<Pair<Float, Float>>) = "M" + pts.joinToString(" L") { (x, y) -> "${n(x)} ${n(y)}" } + " Z"
    private fun open(pts: List<Pair<Float, Float>>) = "M" + pts.joinToString(" L") { (x, y) -> "${n(x)} ${n(y)}" }
    private fun esc(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

    /** A number with at most one decimal, short as it can be. */
    fun n(v: Float): String {
        val t = (v * 10).roundToInt()
        return if (t % 10 == 0) (t / 10).toString() else (t / 10.0).toString()
    }
}

/**
 * How the painted maps look in one family of skins (Danny, 2026-12-11: textures follow the skins, era x style;
 * people must still recognise each thing, so water always reads as water). Colours by name; anything a style
 * leaves out comes from the Wildlands look.
 */
class MapStyle(
    val name: String,
    private val colours: Map<String, String>,
    /** 0 = clean, 1 = rusted through. */
    val rust: Float = 1f,
    /** The share of trees in a wood that are dead. */
    val deadTrees: Float = 0.3f,
    val defaultRoof: Feature = Feature.ROOF_PATCHED,
    val carColours: List<String> = listOf("#7d4b33", "#5d6b74", "#8a7f5a", "#6b5a4a"),
    val awningStripe: String = "awning.stripe",
) {
    fun colour(key: String): String = colours[key] ?: WILD[key] ?: colours[key.substringBefore('.')] ?: WILD[key.substringBefore('.')] ?: "#888888"

    companion object {
        private val WILD = mapOf(
            "ground" to "#d9c9a4", "ground.1" to "#cdbb98", "ground.2" to "#e2d4b2",
            "edge" to "#2b241c", "label" to "#2b241c", "label.halo" to "#f3ead6",
            "asphalt" to "#5a5856", "asphalt.1" to "#6e6b67", "asphalt.2" to "#4d4b49", "asphalt.crack" to "#2b2b2b", "asphalt.hole" to "#3a3632",
            "paint" to "#e8e2c8",
            "concrete.1" to "#b9b4aa", "concrete.2" to "#b1aca2", "concrete.3" to "#c2bdb2", "concrete.4" to "#aaa59b", "concrete.joint" to "#8e897f", "weed" to "#7f9157",
            "gravel" to "#b8ab92", "gravel.1" to "#8f846f", "gravel.2" to "#d2c7b0", "gravel.3" to "#9c907a",
            "dirt" to "#cdbb98", "dirt.1" to "#b29f7c", "dirt.2" to "#bba985", "dirt.3" to "#d9c9a8",
            "salt" to "#ece5d3", "salt.crack" to "#d6cdb6",
            "rubble" to "#a39b8f", "rubble.1" to "#9b948a", "rubble.2" to "#857d72", "rubble.3" to "#b0a89c", "rubble.4" to "#6b4f36", "rubble.edge" to "#4a443d",
            "mountain" to "#9a8c78", "mountain.dark" to "#6e6253",
            "scorched" to "#5a4c40", "scorched.dark" to "#2e2620", "burned" to "#3a332d",
            "sage" to "#d8ceb2", "sage.1" to "#8e9c74", "sage.2" to "#9aa883", "sage.3" to "#7f8d69",
            "snow" to "#f4f6f8", "snow.drift" to "#d7dee6",
            "mud" to "#8a7a66", "mud.1" to "#6f604f", "mud.2" to "#7c6c58", "mud.3" to "#9a8a74", "reed" to "#6b7a4a",
            "sand" to "#e2cf9e", "sand.ripple" to "#c9b27c",
            "wood" to "#b7b48a", "tree" to "#3f6a45", "tree.light" to "#4f7d55", "trunk" to "#4a3a2c", "branch" to "#5b4a3a",
            "water" to "#5d7f8f", "water.ripple" to "#86a4b0", "water.mid" to "#3f6f99", "shore" to "#7a6a50", "pool.deep" to "#1f4f8f",
            "deck.edge" to "#4d3c28", "plank.1" to "#a88758", "plank.2" to "#9d7d50", "plank.3" to "#b08e5f", "plank.4" to "#a2814f",
            "tin" to "#9aa1a3", "tin.rib" to "#7e8587", "rust" to "#a4603a", "rust.rib" to "#8a4a2c", "rust.spot" to "#7a3f22",
            "tarp" to "#4f78a8", "tarp.crease" to "#3f6593",
            "shingle" to "#6d5a46", "shingle.1" to "#66533f", "shingle.2" to "#75614c", "shingle.3" to "#5d4c3b", "shingle.gap" to "#3f3328",
            "tarroof" to "#4b4845", "tarroof.grit" to "#77726b", "vent" to "#8b8f92",
            "patch.1" to "#9aa1a3", "patch.2" to "#a4603a", "patch.3" to "#7e8587", "patch.4" to "#b48a4a", "patch.5" to "#6b7f8c",
            "road" to "#5a5856", "road.main" to "#55524f", "road.edge" to "#3f3c39", "track" to "#b5a17c",
            "cliff" to "#4a3a2c", "contour" to "#a0703c",
            "rail" to "#4a4744", "rail.bed" to "#9c907a", "rail.tie" to "#6b4f36",
            "fence" to "#8d9396", "fence.post" to "#5b5f62", "wire" to "#4f5356",
            "sandbag" to "#b8a679", "sandbag.edge" to "#5b4f37", "tyre" to "#1f1f1f", "tyre.hub" to "#6b6460",
            "pole" to "#6b4f36", "pole.arm" to "#4a3a2c",
            "glass" to "#3c4a55", "glint" to "#9fb3c2", "lamp" to "#e8e2c8",
            "truck.bed" to "#a59c90", "truck.rib" to "#7d756b", "truck.cab" to "#8a7a3c", "truck.roof" to "#7a6b33",
            "bus" to "#d6a83a", "bus.hatch" to "#c4962e", "container" to "#a4482f", "container.rib" to "#7c3523",
            "canvas" to "#9c8f6c", "canvas.fold" to "#7c7154", "leanto" to "#8f8a7d", "leanto.rib" to "#6f6a5e",
            "awning" to "#efe6d2", "awning.stripe" to "#c0392b",
            "crater.rim" to "#8a7e6c", "crater.mid" to "#5f5446", "crater.pit" to "#3f372e", "crater.spray" to "#b6a98f",
            "mudpot" to "#9d8a72", "mudpot.mid" to "#7b6a56", "mudpot.bubble" to "#a89580",
            "sinter" to "#e6dfcf", "sinter.mid" to "#d4cab3",
            "toxic" to "#7ee04a", "toxic.glow" to "#b8ff6a", "oil" to "#1a1a22", "oil.sheen1" to "#5a3f8c", "oil.sheen2" to "#2f7d6b",
        )

        /** Wildlands of Old America: sun-bleached, rusted, patched. */
        val WILDLANDS = MapStyle("Wildlands", emptyMap())

        /**
         * Any other skin until it gets its own (Danny's backlog): clean topographic colours (blue water, green woods,
         * brown contours, red main roads) and things in good repair.
         */
        val TOPO = MapStyle(
            "Topographic",
            mapOf(
                "ground" to "#f4f0e2", "ground.1" to "#ece6d2", "ground.2" to "#f8f5ea",
                "water" to "#8fbfe0", "water.ripple" to "#b5d6ec", "water.mid" to "#6aa6d6", "shore" to "#3f7fb5", "pool.deep" to "#2f6fb0",
                "wood" to "#cfe5b8", "tree" to "#5f9a4f", "tree.light" to "#79b366",
                "sage" to "#e6edcf", "dirt" to "#efe3c4", "sand" to "#f3e6b8",
                "road.main" to "#d9573b", "road" to "#f8f5ea", "road.edge" to "#2b241c", "track" to "#2b241c",
                "contour" to "#a0703c", "rust.spot" to "#8a4a2c",
            ),
            rust = 0.1f, deadTrees = 0.02f, defaultRoof = Feature.ROOF_SHINGLE,
            carColours = listOf("#7a1f1f", "#2f4f7a", "#d8d4c8", "#3a3a3a"),
        )

        /** The look for a skin: its era decides, so every post-apocalyptic skin shares the Wildlands look. */
        fun forSkin(skin: SkinId?): MapStyle = if (skin != null && skin.era.contains("post-apocalyptic", ignoreCase = true)) WILDLANDS else TOPO

        /** Every type the painter knows, as the big AI should write them, for the prep instructions. */
        fun typeList(shape: Feature.Shape): String =
            Feature.entries.filter { it.shape == shape && it != Feature.CONTOUR && it != Feature.HEIGHT }.joinToString(", ") { it.label }
    }
}
