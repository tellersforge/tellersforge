package org.tellersforge.screen.skin

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/*
 * Painters for the "Deep Hauler" skin (far future, a tired working freighter).
 * Port of skins/hauler/hauler.js; keep the two in step. Every painter takes real
 * screen pixels plus `scale` (screen pixels per page pixel), so fine detail stays
 * one screen pixel in size.
 */
object Haul {

    /** Rubber deck mat with raised round studs, lit from the top left; dust between the studs. */
    fun deckMat(w: Int, h: Int, seed: Int, scale: Double = 1.0, pitch: Double = 17.0, radius: Double = 5.2,
                base: String = "#2a2c2d", dust: String = "#77726a"): Raster {
        val sc = scale
        val r = Rand(seed)
        val out = Raster(w, h)
        val cw = w / sc; val ch = h / sc
        val dustN = Fbm(5, 4, 5, r)
        val traffic = Fbm(2, 2, 3, r)
        val scuff = Fbm(40, 30, 3, r)
        val b = hex(base); val d = hex(dust)
        val p = pitch; val rr = radius
        fun prof(dd: Double) = 1 - sstep(rr - 1.3, rr + 0.5, dd)
        for (yy in 0 until h) for (xx in 0 until w) {
            val px = (xx + 0.5) / sc; val py = (yy + 0.5) / sc
            val row = floor(py / p).toInt()
            val ox = if ((row and 1) != 0) p / 2 else 0.0
            val fx = ((px + ox) % p) - p / 2; val fy = (py % p) - p / 2
            val dd = hypot(fx, fy)
            val hh = prof(dd)
            val dh = prof(dd - 0.4) - prof(dd + 0.4)
            val lit = if (dd > 0.01) dh * (-(fx + fy) / dd) * 0.7071 else 0.0
            val u = px / cw; val v = py / ch
            var k = 1 + lit * 0.9 + hh * 0.06
            val t = traffic(u, v)
            k += hh * sstep(0.45, 0.8, t) * 0.08
            val gc = lerp(0.45, 1.0, hh)
            k += (scuff(u, v) - 0.5) * 0.08 * gc
            val hv = toInt32(xx * 73856093.0) xor toInt32(yy * 19349663.0)
            k += ((hv.toLong() and 0xffffffffL) / 4294967296.0 - 0.5) * 0.07 * gc
            k *= lerp(0.84, 1.0, hh)
            val dust = sstep(0.42, 0.85, dustN(u, v)) * (1 - hh) * 0.22 + (1 - hh) * 0.03
            out.put(yy * w + xx, lerp(b.r * k, d.r, dust), lerp(b.g * k, d.g, dust), lerp(b.b * k, d.b, dust))
        }
        val vp = Pen(out, 1.0)
        val vg = Stops(0.0 to Rgba(0.0, 0.0, 0.0, 0.0), 1.0 to Rgba(0.0, 0.0, 0.0, 0.45))
        vp.radial(w / 2.0, h / 2.0, min(w, h) * 0.2, w / 2.0, h / 2.0, max(w, h) * 0.75, vg, 0.0, 0.0, w.toDouble(), h.toDouble()) { _, _ -> 1.0 }
        return out
    }

    /** Brushed aluminium plate painted at one panel's own size: grain, faint scratches, bevel, corner screws. */
    fun aluminium(w: Int, h: Int, seed: Int, scale: Double = 1.0, base: String = "#b4babd", dark: String = "#8e9599",
                  stroke: Double = 40.0, strength: Double = 0.032, screws: Boolean = true, bevel: Boolean = true): Raster {
        val sc = scale
        val r = Rand(seed)
        val out = Raster(w, h)
        val field = brushedField(w, h, jsRound(stroke * sc), r)
        val tone = Fbm(3, 2, 4, r)
        val smudge = Fbm(6, 4, 4, r)
        val a = hex(base); val dk = hex(dark)
        for (yy in 0 until h) for (xx in 0 until w) {
            val u = xx / w.toDouble(); val v = yy / h.toDouble()
            val t = clamp01(0.55 + (tone(u, v) - 0.5) * 0.5 - v * 0.15)
            val k = 1 + field[yy * w + xx] * strength + (smudge(u, v) - 0.5) * 0.05
            out.put(yy * w + xx, lerp(dk.r, a.r, t) * k, lerp(dk.g, a.g, t) * k, lerp(dk.b, a.b, t) * k * 1.01)
        }
        val pen = Pen(out, sc)
        val pw = w / sc; val ph = h / sc
        val cnt = jsRound(pw * ph / 16000)
        repeat(cnt) {
            val x = r() * pw; val y = r() * ph; val l = lerp(20.0, 140.0, r()); val an = (r() - 0.5) * 0.5; val lite = r() < 0.6
            val c = if (lite) Rgba(255.0, 255.0, 255.0, lerp(0.05, 0.12, r())) else Rgba(30.0, 35.0, 40.0, lerp(0.03, 0.08, r()))
            val cy = y + sin(an) * l / 2 + (r() - 0.5) * 3
            pen.quad(x, y, x + l / 2, cy, x + cos(an) * l, y + sin(an) * l, 1 / sc, c)
        }
        if (bevel) {
            val lt = Rgba(255.0, 255.0, 255.0, 0.55); val sh = Rgba(20.0, 24.0, 28.0, 0.55)
            pen.rect(0.0, 0.0, pw, 1.0, lt); pen.rect(0.0, 0.0, 1.0, ph, lt)
            pen.rect(0.0, ph - 1, pw, 1.0, sh); pen.rect(pw - 1, 0.0, 1.0, ph, sh)
        }
        if (screws) for ((x, y) in listOf(10.0 to 10.0, pw - 10 to 10.0, 10.0 to ph - 10, pw - 10 to ph - 10)) screw(pen, x, y, r)
        return out
    }

    /** A socket-head screw: domed head lit top-left, hex socket, thin shadow ring. */
    private fun screw(pen: Pen, x: Double, y: Double, r: Rand) {
        val rad = 4.2
        pen.disc(x + 0.5, y + 0.7, rad + 0.6, Rgba(0.0, 0.0, 0.0, 0.35))
        val hg = Stops(0.0 to hex("#e6eaec"), 0.6 to hex("#9aa1a5"), 1.0 to hex("#5d6468"))
        pen.radial(x - 1.5, y - 1.5, 0.3, x, y, rad, hg, x - rad - 1, y - rad - 1, x + rad + 1, y + rad + 1, pen.circleCover(x, y, rad))
        val a0 = r() * PI / 3
        val xs = DoubleArray(6) { k -> x + cos(a0 + k * PI / 3) * 1.7 }
        val ys = DoubleArray(6) { k -> y + sin(a0 + k * PI / 3) * 1.7 }
        pen.polygon(xs, ys, hex("#25292c"))
    }

    /** Worn hazard-stripe paint for the header band: wear heavier near the band's edges, steel showing through. */
    fun hazard(w: Int, h: Int, seed: Int, scale: Double = 1.0, period: Double = 30.0, wear: Double = 0.71,
               yellow: String = "#c99a2a", black: String = "#1c1d1e", steel: String = "#5d6266"): Raster {
        val sc = scale
        val r = Rand(seed)
        val out = Raster(w, h)
        val cw = w / sc; val ch = h / sc
        val wearN = Fbm(max(4, jsRound(cw / 40)), 2, 5, r, 0.6)
        val fade = Fbm(6, 1, 3, r)
        val steelF = brushedField(w, h, jsRound(30 * sc), r)
        val y1 = hex(yellow); val k0 = hex(black); val s = hex(steel)
        for (yy in 0 until h) for (xx in 0 until w) {
            val px = (xx + 0.5) / sc; val py = (yy + 0.5) / sc; val u = px / cw; val v = py / ch
            val st = ((px + py) / period) % 1
            val aa = 0.7 / (period * sc)
            val yel = sstep(0.5 - aa, 0.5 + aa, st) * (1 - sstep(1 - aa, 1.0, st))
            val f = 1 + (fade(u, v) - 0.5) * 0.25
            var c0 = lerp(k0.r, y1.r * f, yel); var c1 = lerp(k0.g, y1.g * f, yel); var c2 = lerp(k0.b, y1.b * f * 0.95, yel)
            val edge = min(py, ch - py) / ch
            val wv = wearN(u, v) + (1 - sstep(0.0, 0.35, edge)) * 0.22
            val t0 = wear; val t1 = t0 + 0.02
            val gone = sstep(t0, t1, wv)
            val rim = sstep(t0 - 0.05, t0, wv) * (1 - gone)
            val sk = 1 + steelF[yy * w + xx] * 0.12
            c0 = lerp(c0, s.r * sk, gone); c1 = lerp(c1, s.g * sk, gone); c2 = lerp(c2, s.b * sk, gone)
            val rk = 1 - rim * 0.35
            out.put(yy * w + xx, c0 * rk, c1 * rk, c2 * rk)
        }
        return out
    }

    /** Frosted acrylic grain (tile): one-screen-pixel specks of white over transparency, plus faint milky clouds. */
    fun frost(w: Int, h: Int, seed: Int): Raster {
        val r = Rand(seed)
        val out = Raster(w, h)
        val cloud = Fbm(4, 4, 4, r)
        for (k in 0 until w * h) {
            val v = r(); val x = k % w; val y = k / w
            val cl = cloud(x / w.toDouble(), y / h.toDouble())
            out.put(k, 255.0, 255.0, 255.0, jsRound(abs(v - 0.5) * 2 * 12 + sstep(0.4, 0.75, cl) * 3).toDouble())
        }
        return out
    }

    /** Dark screen glass, painted at one display's own size (never tiled). */
    fun screen(w: Int, h: Int, seed: Int): Raster {
        val r = Rand(seed)
        val out = Raster(w, h)
        for (yy in 0 until h) for (xx in 0 until w) {
            val u = xx / w.toDouble() - 0.5; val v = yy / h.toDouble() - 0.5
            val k = 1 - min(1.0, (u * u + v * v) * 1.4) * 0.35 + (r() - 0.5) * 0.12
            out.put(yy * w + xx, 11 * k, 14 * k, 16 * k)
        }
        return out
    }
}
