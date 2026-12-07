package org.tellersforge.screen.skin

import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.sqrt

/*
 * The noise helpers every skin painter uses. This is a line-for-line port of
 * skins/lib/textures.js (the approved browser previews), so the same seed paints
 * the same texture in the app as in the preview.
 *
 * Sources (see skins/tavern-table/SOURCES.md):
 *  - Value noise and turbulence: Lode Vandevenne, https://lodev.org/cgtutor/randomnoise.html
 *  - fBm: Inigo Quilez, https://iquilezles.org/articles/fbm
 *  - Cellular (Worley) noise: The Book of Shaders ch. 12, https://thebookofshaders.com/12/
 */

/** mulberry32: a tiny random number maker. Same seed in, same numbers out, every time. */
class Rand(seed: Int) {
    private var a = seed
    fun next(): Double {
        a += 0x6D2B79F5
        var t = a
        t = (t xor (t ushr 15)) * (t or 1)
        t = t xor (t + (t xor (t ushr 7)) * (t or 61))
        return ((t xor (t ushr 14)).toLong() and 0xffffffffL) / 4294967296.0
    }
    operator fun invoke() = next()
}

internal fun lerp(a: Double, b: Double, t: Double) = a + (b - a) * t
internal fun smooth(t: Double) = t * t * (3 - 2 * t)
internal fun clamp01(v: Double) = if (v < 0) 0.0 else if (v > 1) 1.0 else v
internal fun sstep(e0: Double, e1: Double, x: Double): Double { val t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t) }
internal fun logUniform(r: Rand, lo: Double, hi: Double) = exp(lerp(ln(lo), ln(hi), r()))

/** JS `x | 0` for the small positive numbers the painters use. */
internal fun trunc(x: Double): Int = x.toInt()

/** JS Math.round: halves go up. */
internal fun jsRound(x: Double): Int = floor(x + 0.5).toInt()

/** The small integer hash from textures.js (Thomas Wang style). */
internal fun hash(n0: Int): Double {
    var n = (n0 xor 61) xor (n0 ushr 16)
    n *= 9
    n = n xor (n ushr 4)
    n *= 0x27d4eb2d
    n = n xor (n ushr 15)
    return (n.toLong() and 0xffffffffL) / 4294967296.0
}

/** JS ToInt32 of a whole number held in a Double. */
internal fun toInt32(x: Double): Int = x.toLong().toInt()

/** Value noise on a wrapping grid, cx wide and cy tall (lodev "smoothNoise"). Input 0..1 wraps. */
class Grid(private val cx: Int, private val cy: Int, rand: Rand) {
    private val v = FloatArray(cx * cy).also { for (i in it.indices) it[i] = rand().toFloat() }
    operator fun invoke(u: Double, w: Double): Double {
        var x = u * cx
        var y = w * cy
        x -= floor(x / cx) * cx
        y -= floor(y / cy) * cy
        val x0 = x.toInt() % cx
        val y0 = y.toInt() % cy
        val x1 = (x0 + 1) % cx
        val y1 = (y0 + 1) % cy
        val fx = smooth(x - x0)
        val fy = smooth(y - y0)
        val a = v[y0 * cx + x0].toDouble()
        val b = v[y0 * cx + x1].toDouble()
        val c = v[y1 * cx + x0].toDouble()
        val d = v[y1 * cx + x1].toDouble()
        return lerp(lerp(a, b, fx), lerp(c, d, fx), fy)
    }
}

/** fBm (Quilez): octaves, each twice as fine and `gain` as strong. Result 0..1. */
class Fbm(cx: Int, cy: Int, private val octaves: Int, rand: Rand, private val gain: Double = 0.5) {
    private val gs = Array(octaves) { o -> Grid(cx shl o, cy shl o, rand) }
    private val norm: Double = run {
        var n = 0.0
        var a = 1.0
        repeat(octaves) { n += a; a *= gain }
        n
    }
    operator fun invoke(u: Double, w: Double): Double {
        var s = 0.0
        var a = 1.0
        for (o in 0 until octaves) { s += gs[o](u, w) * a; a *= gain }
        return s / norm
    }
}

/** Cellular (Worley) noise: one jittered point per cell, wrapping. f1/f2 = nearest distances, id = the nearest cell's random tone. */
class Cells(private val nx: Int, private val ny: Int, randomness: Double, rand: Rand) {
    private val px = FloatArray(nx * ny)
    private val py = FloatArray(nx * ny)
    private val id = FloatArray(nx * ny)
    init {
        for (j in 0 until ny) for (i in 0 until nx) {
            val k = j * nx + i
            px[k] = (0.5 + (rand() - 0.5) * randomness).toFloat()
            py[k] = (0.5 + (rand() - 0.5) * randomness).toFloat()
            id[k] = rand().toFloat()
        }
    }
    var f1 = 0.0; private set
    var f2 = 0.0; private set
    var cellId = 0.0; private set
    operator fun invoke(u: Double, w: Double): Cells {
        val x = u * nx
        val y = w * ny
        val ix = floor(x).toInt()
        val iy = floor(y).toInt()
        var b1 = 9.0
        var b2 = 9.0
        var best = 0.0
        for (dj in -1..1) for (di in -1..1) {
            val cx = ix + di
            val cy = iy + dj
            val k = (((cy % ny) + ny) % ny) * nx + (((cx % nx) + nx) % nx)
            val dx = cx + px[k] - x
            val dy = cy + py[k] - y
            val d = sqrt(dx * dx + dy * dy)
            if (d < b1) { b2 = b1; b1 = d; best = id[k].toDouble() } else if (d < b2) b2 = d
        }
        f1 = b1; f2 = b2; cellId = best
        return this
    }
}

/**
 * Brushed field: random speckle, then a sideways blur `len` px long (wrapping, two
 * passes so strokes taper). Contrast is put back afterwards.
 */
fun brushedField(w: Int, h: Int, len: Int, r: Rand): FloatArray {
    var a = FloatArray(w * h)
    var b = FloatArray(w * h)
    for (k in a.indices) a[k] = (r() - 0.5).toFloat()
    val n = maxOf(1, len)
    val half = n shr 1
    repeat(2) {
        for (y in 0 until h) {
            val o = y * w
            var sum = 0.0
            for (k in -half until n - half) sum += a[o + ((k % w) + w) % w]
            for (x in 0 until w) {
                b[o + x] = (sum / n).toFloat()
                sum += a[o + (x + n - half) % w] - a[o + ((x - half) % w + w) % w]
            }
        }
        val t = a; a = b; b = t
    }
    val gain = sqrt(n.toDouble()) * 1.6
    for (k in a.indices) a[k] = (a[k] * gain).toFloat()
    return a
}
