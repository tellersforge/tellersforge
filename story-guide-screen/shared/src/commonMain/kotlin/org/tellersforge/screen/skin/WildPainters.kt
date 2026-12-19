package org.tellersforge.screen.skin

import kotlin.math.roundToInt
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/*
 * Painters for the "Wildlands" skin (post-apocalyptic, salvage). Port of
 * skins/wildlands/wildlands.js; keep the two in step.
 */
object Wild {

    /** Sun-bleached barn boards: the shared plank table, grey and dried out, with cracks, nails and frayed edges. */
    fun barnBoards(w: Int, h: Int, seed: Int, scale: Double) = Tavern.oakTable(
        w, h, seed,
        Tavern.OakOpt(
            light = doubleArrayOf(146.0, 142.0, 134.0), dark = doubleArrayOf(56.0, 54.0, 50.0),
            ringDepth = 0.38, fibre = 0.85, cracks = 1.0, nails = true, fray = 1.0, size = 0.6, scale = scale,
        ),
    )

    /** Manila card (tileable): soft blotches and thousands of faint short fibres. */
    fun manila(size: Int, seed: Int, base: String = "#d5c196", fibres: Int = 14000, scale: Double = 1.0): Raster {
        val r = Rand(seed)
        val n = jsRound(size * scale)
        val out = Raster(n, n)
        val tone = Fbm(3, 3, 5, r)
        val fine = Fbm(24, 24, 2, r)
        val b = hex(base)
        for (y in 0 until n) for (x in 0 until n) {
            val u = x / n.toDouble(); val v = y / n.toDouble()
            val k = 1 + (tone(u, v) - 0.5) * 0.24 + (fine(u, v) - 0.5) * 0.06
            out.put(y * n + x, b.r * k, b.g * k, b.b * k * 0.98)
        }
        val pen = Pen(out, scale)
        val s = size.toDouble()
        repeat(fibres) {
            val x = r() * s; val y = r() * s; val a = r() * PI; val l = lerp(2.0, 9.0, r()); val dark = r() < 0.6
            val c = if (dark) Rgba(90.0, 62.0, 30.0, lerp(0.08, 0.22, r())) else Rgba(255.0, 246.0, 220.0, lerp(0.12, 0.3, r()))
            val lw = lerp(0.4, 1.0, r())
            for (ox in doubleArrayOf(-s, 0.0, s)) for (oy in doubleArrayOf(-s, 0.0, s)) {
                val xx = x + ox; val yy = y + oy
                if (xx < -10 || xx > s + 10 || yy < -10 || yy > s + 10) continue
                pen.line(xx, yy, xx + cos(a) * l, yy + sin(a) * l, lw, c)
            }
        }
        return out
    }

    /** Rusted corrugated steel (tiles both ways): galvanised spangle, rust as screen-pixel speckles, ridges lit from the left. */
    fun corrugated(w: Int, h: Int, seed: Int, scale: Double = 1.0, pitch: Double = 22.0, rustAt: Double = 0.52,
                   metal: String = "#8e918c", rustLight: String = "#9c5a2e", rustDark: String = "#4e2f1d"): Raster {
        val r = Rand(seed)
        val out = Raster(w, h)
        val s = scale
        // Noise cells keep the size they have on a 512 x 192 dp sheet, however wide the bar: painted as one
        // sheet across the whole header, the rust spreads at random and never repeats (2026-12-19).
        fun cells(n: Int, over: Int, of: Double) = maxOf(1, jsRound(n * over / (of * s)))
        val blotch = Fbm(cells(4, w, 512.0), cells(2, h, 192.0), 5, r)
        val streak = Grid(jsRound(w / 6.0 / s), cells(3, h, 192.0), r)
        val spangle = Cells(jsRound(w / 34.0 / s), jsRound(h / 34.0 / s), 1.0, r)
        val pits = Cells(jsRound(w / 7.0 / s), jsRound(h / 7.0 / s), 1.0, r)
        val rtone = Fbm(cells(8, w, 512.0), cells(4, h, 192.0), 4, r)
        val dirt = Fbm(cells(6, w, 512.0), cells(3, h, 192.0), 3, r)
        val dens = Fbm(cells(10, w, 512.0), cells(5, h, 192.0), 4, r)
        val m = hex(metal); val rl = hex(rustLight); val rd = hex(rustDark)
        val per = w / jsRound(w / (pitch * s)).toDouble()
        for (y in 0 until h) for (x in 0 until w) {
            val u = x / w.toDouble(); val v = y / h.toDouble()
            val ph = 2 * PI * x / per
            val valley = 0.5 - 0.5 * sin(ph)
            val light = 1 + 0.32 * cos(ph)
            val sp = spangle(u, v)
            val sk = (0.92 + sp.cellId * 0.14)
            val dk = (0.97 + (dirt(u, v) - 0.5) * 0.12)
            var c0 = m.r * sk * dk; var c1 = m.g * sk * dk; var c2 = m.b * sk * dk
            val mm = blotch(u, v) * 0.75 + (streak(u, v) - 0.5) * 0.5 + valley * 0.12 + sstep(0.7, 1.0, v) * 0.08
            val rust = sstep(rustAt, rustAt + 0.1, mm) * lerp(0.675, 0.925, dens(u, v))
            if (rust > 0) {
                val grain = if (r() < rust) 1.0 else 0.0
                val tq = clamp01(rtone(u, v) * 1.4 - 0.2 + (r() - 0.5) * 0.5)
                var q0 = lerp(rd.r, rl.r, tq); var q1 = lerp(rd.g, rl.g, tq); var q2 = lerp(rd.b, rl.b, tq)
                val p = pits(u, v)
                if (p.f1 < 0.12) { val f = (1 - p.f1 / 0.12) * 0.6; q0 = lerp(q0, 40.0, f); q1 = lerp(q1, 24.0, f); q2 = lerp(q2, 14.0, f) }
                val f = rust * 0.35 + grain * 0.6
                c0 = lerp(c0, q0, f); c1 = lerp(c1, q1, f); c2 = lerp(c2, q2, f)
            }
            val rim = sstep(rustAt - 0.03, rustAt, mm) * (1 - sstep(rustAt, rustAt + 0.03, mm))
            val rk = 1 - rim * 0.18
            c0 *= rk; c1 *= rk; c2 *= rk
            val n = (r() - 0.5) * 6
            out.put(y * w + x, c0 * light + n, c1 * light + n, c2 * light + n)
        }
        return out
    }

    /**
     * Chipped porcelain enamel. With `edge` (page px) it paints one button: chips
     * stay near its rim, sparse, never under the words. The gloss is drawn by the button.
     */
    fun enamel(w: Int, h: Int, seed: Int, edge: Double = 0.0, scale: Double = 1.0, wear: Double = 0.7,
               paint: String = "#e8dfc6", ground: String = "#1d2226", steel: String = "#3d3b38", rust: String = "#6e3f22"): Raster {
        val r = Rand(seed)
        val out = Raster(w, h)
        val wearN = Fbm(20, 10, 5, r, 0.6)
        val haze = Fbm(3, 2, 3, r)
        val rtone = Fbm(16, 8, 3, r)
        val p = hex(paint); val gr = hex(ground); val st = hex(steel); val ru = hex(rust)
        val t0 = wear; val t1 = t0 + 0.018
        val wv = FloatArray(w * h)
        val e = if (edge != 0.0) edge * scale else 0.0
        for (y in 0 until h) for (x in 0 until w) {
            var k = wearN(x / w.toDouble(), y / h.toDouble())
            if (e != 0.0) {
                val de = min(min(x, y), min(w - 1 - x, h - 1 - y)).toDouble()
                k += (1 - sstep(0.0, e, de)) * 0.05 - sstep(e * 0.6, e * 1.4, de) * 0.5
            }
            wv[y * w + x] = k.toFloat()
        }
        fun at(x: Int, y: Int): Double = if (e != 0.0) wv[min(h - 1, max(0, y)) * w + min(w - 1, max(0, x))].toDouble()
        else wv[((y + h) % h) * w + (x + w) % w].toDouble()
        val o = max(1, jsRound(2 * scale))
        for (y in 0 until h) for (x in 0 until w) {
            val u = x / w.toDouble(); val v = y / h.toDouble(); val k = at(x, y)
            var c0: Double; var c1: Double; var c2: Double
            if (k < t0) {
                val hz = 0.985 + (haze(u, v) - 0.5) * 0.04
                c0 = p.r * hz; c1 = p.g * hz; c2 = p.b * hz
                if (at(x + o, y + o) >= t0) { c0 *= 0.62; c1 *= 0.62; c2 *= 0.62 }
                else if (at(x - o, y - o) >= t0) { c0 = min(255.0, c0 * 1.12 + 18); c1 = min(255.0, c1 * 1.12 + 18); c2 = min(255.0, c2 * 1.12 + 18) }
            } else if (k < t1) { c0 = gr.r; c1 = gr.g; c2 = gr.b }
            else { val t = clamp01(rtone(u, v) * 1.6 - 0.2); c0 = lerp(st.r, ru.r, t); c1 = lerp(st.g, ru.g, t); c2 = lerp(st.b, ru.b, t) }
            out.put(y * w + x, c0, c1, c2)
        }
        return out
    }

    /**
     * Notebook page ripped out (one card, its own size): yellowed ruled paper with
     * rules at `lines` (page px from the top), a red margin, foxing and fibres.
     */
    fun notebook(w: Int, h: Int, seed: Int, scale: Double = 1.0, lines: List<Double> = emptyList(), margin: Double = 0.0,
                 base: String = "#efe4c2", aged: String = "#c9ab6e"): Raster {
        val s = scale
        val r = Rand(seed)
        val out = Raster(w, h)
        val blot = Fbm(3, 2, 5, r)
        val fine = Fbm(30, 12, 2, r)
        val b = hex(base); val a = hex(aged)
        val fox = List(6) { doubleArrayOf(r() * w, r() * h, lerp(1.5, 5.0, r()) * s) }
        for (y in 0 until h) for (x in 0 until w) {
            val u = x / w.toDouble(); val v = y / h.toDouble()
            val de = min(min(x, y), min(w - x, h - y)) / s
            var age = (1 - sstep(0.0, 26.0, de)) * 0.55 + sstep(0.45, 0.8, blot(u, v)) * 0.35 + 0.12
            for (f in fox) { val q = hypot(x - f[0], y - f[1]) / f[2]; if (q < 1) age += (1 - q) * 0.5 }
            val t = clamp01(age)
            val k = 1 + (fine(u, v) - 0.5) * 0.05 + (r() - 0.5) * 0.03
            out.put(y * w + x, lerp(b.r, a.r, t) * k, lerp(b.g, a.g, t) * k, lerp(b.b, a.b, t) * k)
        }
        val pen = Pen(out, s)
        val pw = w / s; val ph = h / s
        for (ly in lines) {
            var x = 0.0
            while (x < pw) {
                pen.line(x, ly + 0.5, x + 6.2, ly + 0.5, 1.0, Rgba(92.0, 128.0, 168.0, lerp(0.28, 0.5, fine(x / pw, ly / ph))), round = false)
                x += 6
            }
        }
        if (margin != 0.0) pen.line(margin + 0.5, 0.0, margin + 0.5, ph, 1.2, Rgba(176.0, 84.0, 72.0, 0.55), round = false)
        val cnt = kotlin.math.ceil(pw * ph / 60).toInt()
        for (nn in 0 until cnt) {
            val x = r() * pw; val y = r() * ph; val an = r() * PI; val l = lerp(2.0, 6.0, r())
            val c = Rgba(120.0, 90.0, 45.0, lerp(0.04, 0.1, r()))
            pen.line(x, y, x + cos(an) * l, y + sin(an) * l, 0.5, c)
        }
        return out
    }

    /** The torn-from-the-spiral left edge plus three clean, slightly worn sides. */
    fun rippedEdge(seed: Int): List<EdgePt> {
        val r = Rand(seed)
        val pts = ArrayList<EdgePt>()
        val n = 60
        fun small() = (r() * 1.2 * 10).let { jsRound(it) / 10.0 }
        pts += EdgePt(0.0, 14.0, 0.0, small())
        for (i in 1..30) pts += EdgePt(i / 30.0, 0.0, 0.0, small())
        for (i in 1..20) pts += EdgePt(1.0, -small(), i / 20.0, 0.0)
        for (i in 29 downTo 1) pts += EdgePt(i / 30.0, 0.0, 1.0, -small())
        for (i in n downTo 0) {
            var b = lerp(3.0, 10.0, r())
            if (i % 6 == 3) b = lerp(0.0, 2.0, r())
            if (r() < 0.12) b += lerp(2.0, 5.0, r())
            pts += EdgePt(0.0, b, i / n.toDouble(), 0.0)
        }
        return pts
    }

    /** Masking tape strip: torn, ragged short ends. */
    fun tapeEdge(seed: Int): List<EdgePt> {
        val r = Rand(seed)
        val l = ArrayList<EdgePt>(); val rt = ArrayList<EdgePt>()
        val n = 9
        for (k in 0..n) {
            l += EdgePt(0.0, r() * 6, k / n.toDouble(), 0.0)
            rt += EdgePt(1.0, -r() * 6, (n - k) / n.toDouble(), 0.0)
        }
        return l + rt
    }
}
