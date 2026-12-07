package org.tellersforge.screen.skin

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/*
 * Painters for the "Tavern Table" skin, plus the shared plank table and stains.
 * Port of skins/lib/textures.js. Keep the two in step: the browser page (/play)
 * runs the JavaScript, the app windows run this.
 */
object Tavern {

    // ---------------------------------------------------------------------------------
    // 1. PARCHMENT (port of Danny's parchment.js recipe), tiles seamlessly
    // ---------------------------------------------------------------------------------
    fun parchmentSheet(size: Int, seed: Int): Raster {
        val r = Rand(seed)
        val out = Raster(size, size)
        out.fill(0xFFE7D9B4.toInt())
        val pen = Pen(out)
        val s = size / 1280.0
        fun blob(x: Double, y: Double, rad: Double, dark: Boolean, op: Double) {
            val ang = r() * PI
            val sq = lerp(0.45, 1.35, r())
            val mid = lerp(0.55, 0.85, r())
            val c = if (dark) Rgba(150.0, 128.0, 92.0) else Rgba(248.0, 238.0, 210.0)
            val stops = Stops(0.0 to c.copy(a = op), mid to c.copy(a = op * 0.6), 1.0 to c.copy(a = 0.0))
            for (ox in listOf(-size, 0, size)) for (oy in listOf(-size, 0, size)) {
                val xx = x + ox
                val yy = y + oy
                if (xx + rad < 0 || xx - rad > size || yy + rad < 0 || yy - rad > size) continue
                pen.blob(xx, yy, rad, ang, sq, stops)
            }
        }
        val clusters = 26 + trunc(r() * 14)
        repeat(clusters) {
            val cx = r() * size
            val cy = r() * size
            val spread = lerp(40.0, 340.0, r()) * s
            val n = 8 + trunc(r() * 50)
            val dark = r() < 0.5
            repeat(n) {
                val d = spread * r().pow(0.7)
                val a = r() * 6.283
                val rad = logUniform(r, 7.0, 230.0) * s
                val dk = if (r() < 0.8) dark else !dark
                blob(cx + cos(a) * d, cy + sin(a) * d, rad, dk, lerp(0.02, 0.08, r()))
            }
        }
        repeat(220) {
            val x = r() * size
            val y = r() * size
            val rad = logUniform(r, 5.0, 160.0) * s
            val dk = r() < 0.5
            blob(x, y, rad, dk, lerp(0.015, 0.065, r()))
        }
        return out
    }

    /** Fine paper grain: specks of dark and light, very faint (transparent picture laid over the paper). */
    fun grain(size: Int, seed: Int, strength: Double = 26.0): Raster {
        val r = Rand(seed)
        val out = Raster(size, size)
        for (i in 0 until size * size) {
            val v = if (r() < 0.5) 60.0 else 255.0
            out.put(i, v, v, v, r() * strength)
        }
        return out
    }

    /** Torn edge: bites in page px along all four sides, spacing in fractions. */
    fun tornEdge(seed: Int, big: Boolean): List<EdgePt> {
        val r = Rand(seed)
        val nH = if (big) 70 else 38
        val nV = if (big) 60 else 22
        val pts = ArrayList<EdgePt>()
        fun bite() = if (r() < 0.06) lerp(3.0, 7.0, r()) else r() * 2.4
        for (i in 0..nH) pts += EdgePt(i / nH.toDouble(), 0.0, 0.0, bite())
        for (i in 1..nV) pts += EdgePt(1.0, -bite(), i / nV.toDouble(), 0.0)
        for (i in nH - 1 downTo 0) pts += EdgePt(i / nH.toDouble(), 0.0, 1.0, -bite())
        for (i in nV - 1 downTo 1) pts += EdgePt(0.0, bite(), i / nV.toDouble(), 0.0)
        return pts
    }

    // ---------------------------------------------------------------------------------
    // 2. OAK PLANK TABLE (also the Wildlands barn boards)
    // ---------------------------------------------------------------------------------
    class OakOpt(
        val light: DoubleArray = doubleArrayOf(74.0, 46.0, 25.0),
        val dark: DoubleArray = doubleArrayOf(26.0, 14.0, 6.0),
        val ringDepth: Double = 0.5,
        val fibre: Double = 0.55,
        val scale: Double = 1.0,
        val size: Double = 1.0,
        val cracks: Double = 0.0,
        val nails: Boolean = false,
        val fray: Double = 0.0,
    )

    private class Edge(val w: Grid, val amp: Double, val tilt: Double)
    private class Knot(val x: Double, val y: Double, val rr: Double) { var g = Double.NaN }
    private class Fray(val t: HashMap<Int, Double>, val b: HashMap<Int, Double>, val l: Grid, val r: Grid, val seed: Int, val wear: Grid)
    private class Board(
        val x0: Double, val x1: Double, val hue: Double, var cx: Double, val cy: Double,
        val squeeze: Double, val spacing: Double, val bend: Fbm, val turb: Fbm, val fib: Grid, val fib2: Grid,
        val crack: Grid?, val crackMask: Fbm?, val knots: MutableList<Knot>,
    ) {
        lateinit var eT: Edge
        lateinit var eB: Edge
        var fr: Fray? = null
    }
    private class Row(val top: Double, val h: Double) { val boards = ArrayList<Board>() }

    fun oakTable(pw: Int, ph: Int, seed: Int, opt: OakOpt = OakOpt()): Raster {
        val sc = opt.scale * opt.size
        val r = Rand(seed)
        val out = Raster(pw, ph)
        val wPage = pw / sc
        val hPage = ph / sc
        val rows = ArrayList<Row>()
        var y = -r() * 120
        while (y < hPage) { val h = lerp(150.0, 240.0, r()); rows += Row(y, h); y += h }

        fun mkBoard(x0: Double, len: Double, row: Row): Board {
            val rr = Rand(trunc(r() * 1e9))
            val hue = lerp(0.85, 1.15, rr())
            val cx = x0 + lerp(0.2, 0.8, rr()) * len
            val cyA = lerp(0.35, 1.3, rr())
            val cy = row.h * cyA * (if (rr() < 0.5) -1 else 1) + row.h / 2
            val squeeze = lerp(9.0, 16.0, rr())
            val spacing = lerp(6.0, 11.0, rr())
            val bend = Fbm(3, 1, 3, rr)
            val turb = Fbm(6, 2, 4, rr)
            val fib = Grid(6, max(8, min(70, jsRound(row.h * sc / 2))), rr)
            val fib2 = Grid(30, max(16, min(300, jsRound(row.h * sc / 0.9))), rr)
            val crack = if (opt.cracks != 0.0) Grid(3, 26, rr) else null
            val crackMask = if (opt.cracks != 0.0) Fbm(4, 2, 3, rr) else null
            val b = Board(x0, x0 + len, hue, cx, cy, squeeze, spacing, bend, turb, fib, fib2, crack, crackMask, ArrayList())
            if (rr() < 0.6) { val kx = x0 + lerp(0.15, 0.85, rr()) * len; val ky = row.h * lerp(0.25, 0.75, rr()); b.knots += Knot(kx, ky, lerp(5.0, 11.0, rr())) }
            if (b.knots.isNotEmpty() && rr() < 0.3) { val kx = x0 + lerp(0.15, 0.85, rr()) * len; val ky = row.h * lerp(0.25, 0.75, rr()); b.knots += Knot(kx, ky, lerp(4.0, 8.0, rr())) }
            if (b.knots.isNotEmpty()) b.cx = b.knots[0].x
            for (side in 0..1) {
                val warped = rr() < 0.55
                val g = Grid(max(2, trunc(lerp(2.0, 6.0, rr()))), 1, rr)
                val amp = if (warped) lerp(1.2, 3.5, rr()) else lerp(0.0, 0.4, rr())
                val tilt = (rr() - 0.5) * (if (warped) 2.4 else 1.2)
                val e = Edge(g, amp, tilt)
                if (side == 0) b.eT = e else b.eB = e
            }
            if (opt.fray != 0.0) {
                val n = max(4, jsRound(row.h / 9))
                val l = Grid(1, n, rr)
                val rg = Grid(1, n, rr)
                val fs = trunc(rr() * 1e6)
                val wear = Grid(max(3, jsRound(len / 120)), 1, rr)
                b.fr = Fray(HashMap(), HashMap(), l, rg, fs, wear)
            }
            return b
        }
        for (row in rows) {
            var x = -r() * 900
            while (x < wPage) { val len = lerp(700.0, 2300.0, r()); row.boards += mkBoard(x, len, row); x += len }
        }
        val lc = opt.light
        val dc = opt.dark
        val gap = doubleArrayOf(13.0, 6.0, 2.0)

        // grain at a point of a board
        var qLate = 0.0; var qFib = 0.0; var qFv = 0.0; var qU = 0.0; var qV = 0.0
        fun grainAt(b: Board, row: Row, px: Double, gl: Double) {
            val u = (px - b.x0) / 2400
            val v = gl / row.h
            var gy = gl + (b.bend(u, 0.3) - 0.5) * 40
            for (k in b.knots) {
                if (k.g.isNaN()) k.g = k.y + (b.bend((k.x - b.x0) / 2400, 0.3) - 0.5) * 40
                val dx = (px - k.x) / 3.2
                val dy = gy - k.g
                val d2 = dx * dx + dy * dy
                gy = k.g + dy * (1 - 0.85 * exp(-d2 / (k.rr * k.rr * 6)))
            }
            val rx = (px - b.cx) / b.squeeze
            val ry = gy - b.cy
            val dist = sqrt(rx * rx + ry * ry) + (b.turb(u, v * 0.3) - 0.5) * 34
            val ring = dist / b.spacing
            val fr = ring - floor(ring)
            val ew = min(0.3, max(0.08, 0.35 / (b.spacing * sc)))
            val late = sstep(0.55, 1 - ew, fr) * (1 - sstep(1 - ew, 1.0, fr))
            val fv = dist / row.h
            val fib = b.fib(u, fv) * 0.6 + b.fib2(u, fv) * 0.4
            qU = u; qV = v; qLate = late; qFib = fib; qFv = fv
        }
        fun hardAt(b: Board, row: Row, px: Double, gl: Double): Double {
            grainAt(b, row, px, gl)
            return clamp01(qLate * 1.3 + (0.5 - qFib) * 1.1 + 0.25)
        }
        fun wornDepth(b: Board, row: Row, m: HashMap<Int, Double>, key: Int, x0: Double, y0: Double, dx: Double, dy: Double, maxD: Double): Double {
            m[key]?.let { return it }
            var dpt = 0.0
            var budget = maxD * 0.3
            val st = 0.25
            var s = 0.0
            while (s < maxD) {
                val h = hardAt(b, row, x0 + dx * s, y0 + dy * s)
                val cost = st * (0.15 + 1.6 * h * h)
                if (cost >= budget) { dpt = s + st * budget / cost; break }
                budget -= cost
                dpt = s + st
                s += st
            }
            m[key] = dpt
            return dpt
        }
        fun ef(e: Edge, lx: Double, len: Double): Double {
            val t = lx / len
            return e.amp * e.w(t, 0.0) + max(0.0, e.tilt * (if (e.tilt > 0) t else t - 1))
        }

        for (yy in 0 until ph) {
            for (xx in 0 until pw) {
                val i = yy * pw + xx
                val px = (xx + 0.5) / sc
                val py = (yy + 0.5) / sc
                var row = rows[0]
                for (rw in rows) if (py >= rw.top) row = rw
                val ly = py - row.top
                val aa = 0.5 / sc
                var b = row.boards[0]
                for (bb in row.boards) if (px >= bb.x0) b = bb
                val lx = px - b.x0
                val len = b.x1 - b.x0
                var eT = ly - ef(b.eT, lx, len)
                var eB = row.h - ly - ef(b.eB, lx, len)
                var fx = 0.0
                val fr = b.fr
                if (fr != null && (ly < 10 || row.h - ly < 10 || lx < 8 || len - lx < 8)) {
                    val f = opt.fray
                    val w = lerp(0.45, 1.0, fr.wear(lx / len, 0.0))
                    if (ly < 10) { val y0 = ef(b.eT, lx, len) + 1.25; eT -= wornDepth(b, row, fr.t, xx, px, y0, 0.0, 1.0, 3.5 * f * w) }
                    if (row.h - ly < 10) { val y0 = row.h - ef(b.eB, lx, len) - 1.25; eB -= wornDepth(b, row, fr.b, xx, px, y0, 0.0, -1.0, 3.5 * f * w) }
                    if (lx < 8 || len - lx < 8) {
                        val hy = hash(floor(py * sc).toInt() * 13 + fr.seed)
                        val g = if (lx < len / 2) fr.l else fr.r
                        fx = f * (1.8 * g(0.0, ly / row.h).pow(3) + 0.6 * hy)
                    }
                }
                val edY = min(eT, eB)
                if (edY < 1.25 - aa) { out.put(i, gap[0], gap[1], gap[2]); continue }
                val edX = min(lx, len - lx) - fx
                if (edX < 1.25 - aa) { out.put(i, gap[0], gap[1], gap[2]); continue }
                val gapMix = 1 - min(sstep(1.25 - aa, 1.25 + aa, edY), sstep(1.25 - aa, 1.25 + aa, edX))
                val gl = py - row.top
                grainAt(b, row, px, gl)
                val u = qU; val v = qV; val late = qLate; val fib = qFib; val fv = qFv
                var t = 0.66 - late * opt.ringDepth + (fib - 0.5) * opt.fibre * 2 + (b.turb(u * 0.5, v) - 0.5) * 0.25
                for (k in b.knots) {
                    val dx = (px - k.x) / 1.35
                    val dy = gl - k.y
                    val kd = sqrt(dx * dx + dy * dy) / k.rr
                    if (kd < 2.2) { val kr = sin(kd * 9) * 0.5 + 0.5; t -= (1 - sstep(0.2, 2.2, kd)) * (0.45 + kr * 0.25) }
                }
                if (b.crack != null) {
                    val cv = abs(b.crack.invoke(u, fv) - 0.5)
                    val line = 1 - sstep(0.0, 0.012 * opt.cracks, cv)
                    t -= line * sstep(0.5, 0.68, b.crackMask!!.invoke(u, v)) * 0.55
                }
                val edge = min(ly, row.h - ly) / row.h
                t -= (1 - sstep(0.0, 0.18, edge)) * 0.18
                val endD = min(lx, len - lx)
                t -= (1 - sstep(0.0, 40.0, endD)) * 0.3
                t = clamp01(t)
                var rr = lerp(dc[0], lc[0], t) * b.hue
                var gg = lerp(dc[1], lc[1], t) * b.hue
                var bl = lerp(dc[2], lc[2], t)
                if (eT < 3.2) { rr += 26; gg += 17; bl += 10 }
                if (eB < 3.2) { rr *= 0.5; gg *= 0.5; bl *= 0.5 }
                if (lx < 3.2) { rr += 14; gg += 9; bl += 5 }
                if (lx > len - 3.2) { rr *= 0.55; gg *= 0.55; bl *= 0.55 }
                val n = (r() - 0.5) * 8
                out.put(i, lerp(rr + n, gap[0], gapMix), lerp(gg + n, gap[1], gapMix), lerp(bl + n, gap[2], gapMix))
            }
        }
        val pen = Pen(out, sc)
        if (opt.nails) for (row in rows) for (b in row.boards) for (nx in doubleArrayOf(b.x0 + 20, b.x1 - 20)) for (f in doubleArrayOf(0.3, 0.7)) {
            val x = nx + (r() - 0.5) * 6
            val yN = row.top + row.h * f + (r() - 0.5) * 8
            val halo = Stops(0.0 to Rgba(110.0, 52.0, 18.0, 0.35), 1.0 to Rgba(110.0, 52.0, 18.0, 0.0))
            pen.radial(x, yN + 3, 1.0, x, yN + 6, 22.0, halo, x - 24, yN - 20, x + 24, yN + 32) { _, _ -> 1.0 }
            val head = Stops(0.0 to hex("#8a7a68"), 0.5 to hex("#3b3129"), 1.0 to hex("#14100c"))
            pen.radial(x - 1.2, yN - 1.2, 0.3, x, yN, 4.2, head, x - 5.2, yN - 5.2, x + 5.2, yN + 5.2, pen.circleCover(x, yN, 4.2))
        }
        // vignette over the whole picture in real pixels
        val vp = Pen(out, 1.0)
        val vg = Stops(0.0 to Rgba(255.0, 200.0, 140.0, 0.06), 1.0 to Rgba(0.0, 0.0, 0.0, 0.5))
        val cxV = pw / 2.0
        val cyV = ph / 2.0
        vp.radial(cxV, cyV, min(pw, ph) * 0.15, cxV, cyV, max(pw, ph) * 0.72, vg, 0.0, 0.0, pw.toDouble(), ph.toDouble()) { _, _ -> 1.0 }
        return out
    }

    // ---------------------------------------------------------------------------------
    // 3. TOOLED LEATHER (tileable)
    // ---------------------------------------------------------------------------------
    fun leather(size: Int, seed: Int, base: String = "#4a2516", crease: String = "#1c0c06", cells: Int = 46,
                randomness: Double = 0.85, spotty: Double = 0.35, emboss: Double = 0.45, saturation: Double = 0.7,
                brightness: Double = 1.1, feather: Boolean = true): Raster {
        val r = Rand(seed)
        val out = Raster(size, size)
        val small = Cells(cells, cells, randomness, r)
        val big = Cells(7, 7, 1.0, r)
        val tone = Fbm(4, 4, 5, r)
        val warp = Fbm(3, 3, 3, r)
        val wrinkle = Fbm(2, 16, 3, r)
        val h = FloatArray(size * size)
        val sp = FloatArray(size * size)
        for (y in 0 until size) for (x in 0 until size) {
            var u = x / size.toDouble()
            var w = y / size.toDouble()
            u += (warp(u, w) - 0.5) * 0.04
            w += (warp(w + 0.37, u + 0.11) - 0.5) * 0.04
            val s = small(u, w)
            val ss = sstep(0.0, 0.24, s.f2 - s.f1)
            val sid = s.cellId
            val sf1 = s.f1
            val bg = big(u, w)
            val bc = 1 - sstep(0.0, 0.05, bg.f2 - bg.f1)
            val wr = wrinkle(u, w)
            val k = y * size + x
            h[k] = (ss * 0.55 + sqrt(max(0.0, 1 - sf1)) * 0.25 - bc * 0.6 - abs(wr - 0.5) * 0.25).toFloat()
            sp[k] = ((tone(u, w) - 0.5) * 2 * spotty + (sid - 0.5) * 0.12 - bc * 0.4 + (1 - ss) * -0.35).toFloat()
        }
        if (feather) {
            val t2 = FloatArray(h.size)
            for (y in 0 until size) for (x in 0 until size) {
                var sum = 0.0
                for (j in -1..1) for (q in -1..1) sum += h[((y + j + size) % size) * size + (x + q + size) % size]
                t2[y * size + x] = (sum / 9).toFloat()
            }
            t2.copyInto(h)
        }
        val bb = hex(base)
        val cc = hex(crease)
        for (y in 0 until size) for (x in 0 until size) {
            val k = y * size + x
            val t = clamp01(0.75 + sp[k])
            val xl = (x - 1 + size) % size; val xr = (x + 1) % size; val yu = (y - 1 + size) % size; val yd = (y + 1) % size
            val dx = h[y * size + xr].toDouble() - h[y * size + xl]
            val dy = h[yd * size + x].toDouble() - h[yu * size + x]
            val l = 1 + emboss * (dx + dy)
            val n = (r() - 0.5) * 6
            val rr = lerp(cc.r, bb.r, t) * l + n
            val gg = lerp(cc.g, bb.g, t) * l + n
            val bl = lerp(cc.b, bb.b, t) * l + n
            val yv = 0.299 * rr + 0.587 * gg + 0.114 * bl
            out.put(k, lerp(yv, rr, saturation) * brightness, lerp(yv, gg, saturation) * brightness, lerp(yv, bl, saturation) * brightness)
        }
        return out
    }

    // ---------------------------------------------------------------------------------
    // 4. AGED BRASS (tileable): brushed field + tarnish spots. Sheen is added by the button.
    // ---------------------------------------------------------------------------------
    fun brass(w: Int, h: Int, seed: Int, stroke: Int = 14, strength: Double = 0.22, hi: String = "#f6dc7e",
              lo: String = "#8a6a22", tarnish: String = "#4e4526", tarnishAmt: Double = 0.35): Raster {
        val r = Rand(seed)
        val out = Raster(w, h)
        val field = brushedField(w, h, stroke, r)
        val drift = Grid(2, 4, r)
        val spots = Cells(14, 7, 1.0, r)
        val spotTone = Fbm(6, 3, 3, r)
        val hh = hex(hi); val ll = hex(lo); val tt = hex(tarnish)
        for (y in 0 until h) for (x in 0 until w) {
            val u = x / w.toDouble(); val v = y / h.toDouble(); val k = y * w + x
            val t = clamp01(0.55 + field[k] * strength + (drift(u, v) - 0.5) * 0.3)
            val sp = spots(u, v)
            val ta = (1 - sstep(0.02, 0.12, sp.f1)) * sstep(0.55, 0.75, spotTone(u, v)) * tarnishAmt
            out.put(k, lerp(lerp(ll.r, hh.r, t), tt.r, ta), lerp(lerp(ll.g, hh.g, t), tt.g, ta), lerp(lerp(ll.b, hh.b, t), tt.b, ta))
        }
        return out
    }

    // ---------------------------------------------------------------------------------
    // STAINS: water, ink or aged blood, on a transparent square laid over a page.
    // ---------------------------------------------------------------------------------
    enum class StainType { Water, Ink, Blood }

    fun stain(type: StainType, size: Int, seed: Int, scale: Double = 1.0): Raster {
        val n = jsRound(size * scale)
        val r = Rand(seed)
        val out = Raster(n, n)
        val warp = Fbm(4, 4, 4, r)
        val fib = Fbm(40, 40, 2, r)
        val tone = Fbm(6, 6, 3, r)
        val blobs = ArrayList<DoubleArray>()
        val r0 = n * lerp(0.26, 0.36, r()) * (if (type == StainType.Water) 1.0 else 0.58)
        blobs += doubleArrayOf(n / 2.0, n / 2.0, r0)
        if (type == StainType.Ink) {
            // as in the JS, the count is re-rolled at every check of the loop
            var k = 0
            while (k++ < 6 + trunc(r() * 10)) { val a = r() * 6.28; val q = r0 * lerp(1.15, 1.9, r()); blobs += doubleArrayOf(n / 2.0 + cos(a) * q, n / 2.0 + sin(a) * q, r0 * lerp(0.03, 0.12, r())) }
        }
        if (type == StainType.Blood) {
            var k = 0
            while (k++ < 3 + trunc(r() * 4)) { val a = r() * 6.28; val q = r0 * lerp(0.9, 1.6, r()); blobs += doubleArrayOf(n / 2.0 + cos(a) * q, n / 2.0 + sin(a) * q, r0 * lerp(0.08, 0.3, r())) }
        }
        val sa = r() * 6.28
        val b1 = hex("#6a2414"); val b2 = hex("#3f160c")
        for (y in 0 until n) for (x in 0 until n) {
            val u = x / n.toDouble(); val v = y / n.toDouble(); val i = y * n + x
            var dmin = 9.0
            for (bl in blobs) {
                var dx = x - bl[0]; var dy = y - bl[1]
                val br = bl[2]
                if (type == StainType.Blood && br == r0) {
                    val al = dx * cos(sa) + dy * sin(sa)
                    val pe = -dx * sin(sa) + dy * cos(sa)
                    dx = al / (if (al > 0) 1.8 else 1.0); dy = pe
                }
                val dd = sqrt(dx * dx + dy * dy) / br + (warp(u, v) - 0.5) * (if (br == r0) 0.5 else 0.25)
                if (dd < dmin) dmin = dd
            }
            var a: Double
            val col: Rgba
            when (type) {
                StainType.Water -> {
                    a = (1 - sstep(0.96, 1.0, dmin)) * 0.07 + sstep(0.8, 0.97, dmin) * (1 - sstep(0.97, 1.03, dmin)) * 0.32
                    col = Rgba(112.0, 82.0, 42.0)
                }
                StainType.Ink -> {
                    val e = dmin + (fib(u, v) - 0.5) * 0.22
                    a = (1 - sstep(0.82, 1.04, e)) * lerp(0.45, 0.65, tone(u, v))
                    col = Rgba(22.0, 28.0, 52.0)
                }
                StainType.Blood -> {
                    a = (1 - sstep(0.95, 1.02, dmin)) * (0.42 + sstep(0.7, 0.98, dmin) * 0.3) * lerp(0.8, 1.0, tone(u, v))
                    val m = sstep(0.7, 0.98, dmin)
                    col = Rgba(lerp(b1.r, b2.r, m), lerp(b1.g, b2.g, m), lerp(b1.b, b2.b, m))
                }
            }
            val ed = min(min(x, y), min(n - 1 - x, n - 1 - y)) / n.toDouble()
            a *= sstep(0.0, 0.06, ed)
            out.put(i, col.r, col.g, col.b, (clamp01(a) * 255).roundToInt().toDouble())
        }
        return out
    }
}
