package org.tellersforge.screen.skin

import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * A picture in memory: w x h pixels, each 0xAARRGGBB (not premultiplied), the
 * same as a browser canvas's ImageData. The painters write pixels straight in
 * (like putImageData), then draw a few soft shapes on top (like the canvas's
 * gradients and lines). No platform code, so it runs the same on Windows,
 * Linux and Android, and in the automatic checks.
 */
class Raster(val w: Int, val h: Int) {
    val px = IntArray(w * h)

    /** putImageData: each channel clamped to 0..255 and rounded half to even, as a browser does. */
    fun put(i: Int, r: Double, g: Double, b: Double, a: Double = 255.0) {
        px[i] = (u8(a) shl 24) or (u8(r) shl 16) or (u8(g) shl 8) or u8(b)
    }

    fun fill(argb: Int) { px.fill(argb) }

    /** Draws one colour over a pixel with `alpha` cover (source-over), r/g/b 0..255, a 0..1. */
    fun blend(x: Int, y: Int, r: Double, g: Double, b: Double, a: Double) {
        if (x < 0 || y < 0 || x >= w || y >= h || a <= 0.0) return
        val i = y * w + x
        val d = px[i]
        val da = ((d ushr 24) and 255) / 255.0
        val sa = min(1.0, a)
        val oa = sa + da * (1 - sa)
        if (oa <= 0.0) { px[i] = 0; return }
        val dr = ((d shr 16) and 255).toDouble()
        val dg = ((d shr 8) and 255).toDouble()
        val db = (d and 255).toDouble()
        val k = da * (1 - sa)
        val nr = (r * sa + dr * k) / oa
        val ng = (g * sa + dg * k) / oa
        val nb = (b * sa + db * k) / oa
        px[i] = (u8(oa * 255) shl 24) or (u8(nr) shl 16) or (u8(ng) shl 8) or u8(nb)
    }

    fun get(x: Int, y: Int) = px[y * w + x]

    companion object {
        fun u8(v: Double): Int {
            if (v.isNaN() || v <= 0.0) return 0
            if (v >= 255.0) return 255
            val f = floor(v)
            val d = v - f
            val n = f.toInt()
            return if (d > 0.5) n + 1 else if (d < 0.5) n else if (n % 2 == 0) n else n + 1
        }
    }
}

/** A colour with alpha 0..1, for gradient stops. */
data class Rgba(val r: Double, val g: Double, val b: Double, val a: Double = 1.0)

fun hex(h: String): Rgba = Rgba(h.substring(1, 3).toInt(16).toDouble(), h.substring(3, 5).toInt(16).toDouble(), h.substring(5, 7).toInt(16).toDouble())

/** Gradient stops, interpolated colour by colour (not premultiplied), as a browser canvas does. */
class Stops(vararg val s: Pair<Double, Rgba>) {
    fun at(t0: Double): Rgba {
        val t = clamp01(t0)
        if (t <= s.first().first) return s.first().second
        if (t >= s.last().first) return s.last().second
        for (k in 1 until s.size) {
            val (o1, c1) = s[k]
            if (t <= o1) {
                val (o0, c0) = s[k - 1]
                val f = if (o1 > o0) (t - o0) / (o1 - o0) else 1.0
                return Rgba(lerp(c0.r, c1.r, f), lerp(c0.g, c1.g, f), lerp(c0.b, c1.b, f), lerp(c0.a, c1.a, f))
            }
        }
        return s.last().second
    }
}

/**
 * Canvas-like drawing on a Raster. `scale` works like the canvas's
 * g.scale(sc, sc): shapes are given in page pixels and land on screen pixels.
 */
class Pen(val r: Raster, var scale: Double = 1.0) {

    /** fillRect with one colour (page pixels). */
    fun rect(x: Double, y: Double, w: Double, h: Double, c: Rgba) {
        val x0 = x * scale; val y0 = y * scale; val x1 = (x + w) * scale; val y1 = (y + h) * scale
        for (py in max(0, floor(y0).toInt()) until min(r.h, kotlin.math.ceil(y1).toInt())) {
            val cy = min(py + 1.0, y1) - max(py.toDouble(), y0)
            if (cy <= 0) continue
            for (px in max(0, floor(x0).toInt()) until min(r.w, kotlin.math.ceil(x1).toInt())) {
                val cx = min(px + 1.0, x1) - max(px.toDouble(), x0)
                if (cx <= 0) continue
                r.blend(px, py, c.r, c.g, c.b, c.a * cx * cy)
            }
        }
    }

    /**
     * The canvas's createRadialGradient(x0,y0,r0, x1,y1,r1) filled over a shape.
     * `inside` says which screen pixels the shape covers (0..1). Pixels the cone
     * doesn't reach stay untouched, as in a browser.
     */
    fun radial(x0: Double, y0: Double, r0: Double, x1: Double, y1: Double, r1: Double, stops: Stops,
               bx0: Double, by0: Double, bx1: Double, by1: Double, inside: (Double, Double) -> Double) {
        val cdx = x1 - x0; val cdy = y1 - y0; val dr = r1 - r0
        val a = cdx * cdx + cdy * cdy - dr * dr
        for (py in max(0, floor(by0 * scale).toInt()) until min(r.h, kotlin.math.ceil(by1 * scale).toInt())) {
            for (px in max(0, floor(bx0 * scale).toInt()) until min(r.w, kotlin.math.ceil(bx1 * scale).toInt())) {
                val x = (px + 0.5) / scale; val y = (py + 0.5) / scale
                val cov = inside(x, y)
                if (cov <= 0) continue
                val pdx = x - x0; val pdy = y - y0
                val b = pdx * cdx + pdy * cdy + r0 * dr
                val c = pdx * pdx + pdy * pdy - r0 * r0
                val t: Double = if (abs(a) < 1e-9) {
                    if (abs(b) < 1e-12) continue
                    val tt = c / (2 * b)
                    if (r0 + tt * dr < 0) continue
                    tt
                } else {
                    val disc = b * b - a * c
                    if (disc < 0) continue
                    val sq = sqrt(disc)
                    val ta = (b + sq) / a; val tb = (b - sq) / a
                    val hi = max(ta, tb); val lo = min(ta, tb)
                    if (r0 + hi * dr >= 0) hi else if (r0 + lo * dr >= 0) lo else continue
                }
                val col = stops.at(t)
                r.blend(px, py, col.r, col.g, col.b, col.a * cov)
            }
        }
    }

    /** Cover of a circle (page pixels) at a page point, softened over one screen pixel. */
    fun circleCover(cx: Double, cy: Double, rad: Double): (Double, Double) -> Double = { x, y ->
        val d = sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy))
        clamp01((rad - d) * scale + 0.5)
    }

    /** A circle filled with one colour. */
    fun disc(cx: Double, cy: Double, rad: Double, c: Rgba) {
        val cover = circleCover(cx, cy, rad)
        for (py in max(0, floor((cy - rad - 1) * scale).toInt()) until min(r.h, kotlin.math.ceil((cy + rad + 1) * scale).toInt()))
            for (px in max(0, floor((cx - rad - 1) * scale).toInt()) until min(r.w, kotlin.math.ceil((cx + rad + 1) * scale).toInt())) {
                val k = cover((px + 0.5) / scale, (py + 0.5) / scale)
                if (k > 0) r.blend(px, py, c.r, c.g, c.b, c.a * k)
            }
    }

    /** A straight line `width` page px wide with round or flat ends. Thin lines fade, as a canvas draws them. */
    fun line(xa: Double, ya: Double, xb: Double, yb: Double, width: Double, c: Rgba, round: Boolean = true) {
        val sw = width * scale
        val half = max(sw, 1.0) / 2
        val fade = min(sw, 1.0)
        val ax = xa * scale; val ay = ya * scale; val bx = xb * scale; val by = yb * scale
        val dx = bx - ax; val dy = by - ay; val l2 = dx * dx + dy * dy
        val pad = half + 1
        for (py in max(0, floor(min(ay, by) - pad).toInt()) until min(r.h, kotlin.math.ceil(max(ay, by) + pad).toInt()))
            for (px in max(0, floor(min(ax, bx) - pad).toInt()) until min(r.w, kotlin.math.ceil(max(ax, bx) + pad).toInt())) {
                val qx = px + 0.5 - ax; val qy = py + 0.5 - ay
                var t = if (l2 > 0) (qx * dx + qy * dy) / l2 else 0.0
                if (!round && (t < 0 || t > 1)) continue
                t = clamp01(t)
                val ex = qx - dx * t; val ey = qy - dy * t
                val d = sqrt(ex * ex + ey * ey)
                val k = clamp01(half + 0.5 - d) * fade
                if (k > 0) r.blend(px, py, c.r, c.g, c.b, c.a * k)
            }
    }

    /** quadraticCurveTo, drawn as short straight pieces. */
    fun quad(x0: Double, y0: Double, cx: Double, cy: Double, x1: Double, y1: Double, width: Double, c: Rgba) {
        val n = 12
        var px = x0; var py = y0
        for (k in 1..n) {
            val t = k / n.toDouble(); val u = 1 - t
            val x = u * u * x0 + 2 * u * t * cx + t * t * x1
            val y = u * u * y0 + 2 * u * t * cy + t * t * y1
            line(px, py, x, y, width, c, round = true)
            px = x; py = y
        }
    }

    /** A filled polygon (page pixels), 4 x 4 samples per screen pixel for soft edges. */
    fun polygon(xs: DoubleArray, ys: DoubleArray, c: Rgba) {
        val minX = xs.min() * scale; val maxX = xs.max() * scale; val minY = ys.min() * scale; val maxY = ys.max() * scale
        for (py in max(0, floor(minY).toInt()) until min(r.h, kotlin.math.ceil(maxY).toInt()))
            for (px in max(0, floor(minX).toInt()) until min(r.w, kotlin.math.ceil(maxX).toInt())) {
                var hit = 0
                for (sy in 0 until 4) for (sx in 0 until 4) {
                    val x = (px + (sx + 0.5) / 4) / scale; val y = (py + (sy + 0.5) / 4) / scale
                    var inside = false
                    var j = xs.size - 1
                    for (i in xs.indices) {
                        if ((ys[i] > y) != (ys[j] > y) && x < (xs[j] - xs[i]) * (y - ys[i]) / (ys[j] - ys[i]) + xs[i]) inside = !inside
                        j = i
                    }
                    if (inside) hit++
                }
                if (hit > 0) r.blend(px, py, c.r, c.g, c.b, c.a * hit / 16.0)
            }
    }

    /** An ellipse-shaped soft blob: radial gradient inside a circle that is rotated and squashed (parchment mottles). */
    fun blob(x: Double, y: Double, rad: Double, ang: Double, sq: Double, stops: Stops) {
        val ca = cos(ang); val sa = sin(ang)
        val ext = rad * max(1.0, sq)
        for (py in max(0, floor((y - ext) * scale).toInt()) until min(r.h, kotlin.math.ceil((y + ext) * scale).toInt()))
            for (px in max(0, floor((x - ext) * scale).toInt()) until min(r.w, kotlin.math.ceil((x + ext) * scale).toInt())) {
                val dx = (px + 0.5) / scale - x; val dy = (py + 0.5) / scale - y
                val lx = dx * ca + dy * sa
                val ly = (-dx * sa + dy * ca) / sq
                val d = sqrt(lx * lx + ly * ly)
                if (d >= rad) continue
                val col = stops.at(d / rad)
                r.blend(px, py, col.r, col.g, col.b, col.a)
            }
    }
}

/** One point of a torn or ripped outline: x = fx * width + dx, y = fy * height + dy (dx, dy in page px). */
data class EdgePt(val fx: Double, val dx: Double, val fy: Double, val dy: Double)
