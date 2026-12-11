package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable

/**
 * Water on a map that people can't walk across (Danny, 2026-12-11): lakes as outlines, rivers as lines,
 * and the bridges and fords where a river can be crossed. Points are fractions of the map (0 left/top).
 */
@Serializable
data class WaterBody(
    val name: String,
    val map: String,
    /** A lake's outline, or empty. */
    val lake: List<ScenePlace> = emptyList(),
    /** A river's line, or empty. */
    val river: List<ScenePlace> = emptyList(),
    /** Bridges and fords: spots where the river can be crossed on foot. */
    val crossings: List<ScenePlace> = emptyList(),
)

/**
 * A walking route around water: the straight line if nothing is in the way, else the shortest way around the
 * lakes' edges, the rivers' ends, and through their crossings. Distances are in map widths ([aspect] is the
 * map's height over its width, so a step down counts for what it is).
 */
object WalkRoute {
    data class Pt(val x: Float, val y: Float)

    /** The route from [from] to [to] (map fractions), or null when water cuts it off on foot. */
    fun route(from: Pt, to: Pt, water: List<WaterBody>, aspect: Float): List<Pt>? {
        fun w(p: ScenePlace) = Pt(p.x, p.y * aspect)
        val a = Pt(from.x, from.y * aspect)
        val b = Pt(to.x, to.y * aspect)
        val lakes = water.filter { it.lake.size >= 3 }.map { it.lake.map(::w) }
        // Rivers with a gap cut at each crossing.
        val gap = 0.012f
        val riverBits = water.filter { it.river.size >= 2 }.flatMap { body ->
            val cross = body.crossings.map(::w)
            body.river.map(::w).zipWithNext().flatMap { (p, q) -> cut(p, q, cross, gap) }
        }
        fun blocked(p: Pt, q: Pt): Boolean =
            riverBits.any { (r1, r2) -> crosses(p, q, r1, r2) } ||
                lakes.any { poly ->
                    poly.indices.any { i -> crosses(p, q, poly[i], poly[(i + 1) % poly.size]) } ||
                        listOf(0.25f, 0.5f, 0.75f).any { t -> inside(at(p, q, t), poly) }
                }
        // A start or end out on the water can't be walked to.
        if (lakes.any { inside(a, it) || inside(b, it) }) return null
        if (!blocked(a, b)) return listOf(from, to)
        // Corners to go around: each lake's corners pushed a little outward, each river's ends a little past,
        // and each crossing.
        val nodes = mutableListOf(a, b)
        lakes.forEach { poly ->
            val c = Pt(poly.map { it.x }.average().toFloat(), poly.map { it.y }.average().toFloat())
            poly.forEach { p -> nodes += push(c, p, 0.008f) }
        }
        water.filter { it.river.size >= 2 }.forEach { body ->
            // A river's end can be walked around only where the map shows it ending (a river that runs off the
            // map's edge goes on out of sight).
            val r = body.river.map(::w)
            fun onMap(p: ScenePlace) = p.x in 0.01f..0.99f && p.y in 0.01f..0.99f
            if (onMap(body.river.first())) nodes += push(r[1], r[0], 0.01f)
            if (onMap(body.river.last())) nodes += push(r[r.size - 2], r[r.size - 1], 0.01f)
            body.crossings.map(::w).forEach { nodes += it }
        }
        // Shortest path over the corners that see each other.
        val n = nodes.size
        val dist = FloatArray(n) { Float.MAX_VALUE }
        val prev = IntArray(n) { -1 }
        val done = BooleanArray(n)
        dist[0] = 0f
        repeat(n) {
            var u = -1
            for (i in 0 until n) if (!done[i] && (u == -1 || dist[i] < dist[u])) u = i
            if (u == -1 || dist[u] == Float.MAX_VALUE) return@repeat
            done[u] = true
            if (u == 1) return@repeat
            for (v in 0 until n) if (!done[v] && v != u) {
                val d = dist[u] + len(nodes[u], nodes[v])
                if (d < dist[v] && !blocked(nodes[u], nodes[v])) { dist[v] = d; prev[v] = u }
            }
        }
        if (dist[1] == Float.MAX_VALUE) return null
        val path = mutableListOf<Pt>()
        var i = 1
        while (i != -1) { path += nodes[i].let { Pt(it.x, it.y / aspect) }; i = prev[i] }
        return path.reversed()
    }

    /** The length of a route, in map widths. */
    fun length(route: List<Pt>, aspect: Float): Float =
        route.zipWithNext().sumOf { (p, q) -> len(Pt(p.x, p.y * aspect), Pt(q.x, q.y * aspect)).toDouble() }.toFloat()

    private fun len(p: Pt, q: Pt) = kotlin.math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y))
    private fun push(from: Pt, p: Pt, by: Float): Pt {
        val d = len(from, p).takeIf { it > 0f } ?: return p
        return Pt(p.x + (p.x - from.x) / d * by, p.y + (p.y - from.y) / d * by)
    }

    /** The parts of the river line p..q left once a gap of [gap] is cut around each crossing on it. */
    private fun cut(p: Pt, q: Pt, crossings: List<Pt>, gap: Float): List<Pair<Pt, Pt>> {
        val l = len(p, q).takeIf { it > 0f } ?: return emptyList()
        val holes = crossings.mapNotNull { c ->
            val t = ((c.x - p.x) * (q.x - p.x) + (c.y - p.y) * (q.y - p.y)) / (l * l)
            val near = Pt(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t)
            if (t in -0.05f..1.05f && len(near, c) <= gap * 1.5f) (t - gap / l) to (t + gap / l) else null
        }.sortedBy { it.first }
        val out = mutableListOf<Pair<Pt, Pt>>()
        var start = 0f
        holes.forEach { (h1, h2) -> if (h1 > start) out += at(p, q, start) to at(p, q, h1); start = maxOf(start, h2) }
        if (start < 1f) out += at(p, q, start) to q
        return out
    }

    private fun at(p: Pt, q: Pt, t: Float) = Pt(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t)

    /** Whether segments p1-p2 and q1-q2 cross (touching at an end doesn't count). */
    private fun crosses(p1: Pt, p2: Pt, q1: Pt, q2: Pt): Boolean {
        fun side(a: Pt, b: Pt, c: Pt) = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
        val d1 = side(q1, q2, p1); val d2 = side(q1, q2, p2)
        val d3 = side(p1, p2, q1); val d4 = side(p1, p2, q2)
        return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
    }

    private fun inside(p: Pt, poly: List<Pt>): Boolean {
        var c = false
        var j = poly.size - 1
        for (i in poly.indices) {
            val a = poly[i]; val b = poly[j]
            if ((a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c
            j = i
        }
        return c
    }

    /** Words in a hero's item names that mean the party can go on water. */
    val BOATS = Regex("""\b(boat|canoe|kayak|raft|ship|skiff|dinghy|rowboat|barge|ferry)\b""", RegexOption.IGNORE_CASE)
}
