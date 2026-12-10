package org.tellersforge.screen.host.skin

import org.jetbrains.skia.BlendMode
import org.jetbrains.skia.Bitmap
import org.jetbrains.skia.Color4f
import org.jetbrains.skia.ColorAlphaType
import org.jetbrains.skia.ColorSpace
import org.jetbrains.skia.ColorType
import org.jetbrains.skia.Data
import org.jetbrains.skia.FilterMipmap
import org.jetbrains.skia.FilterMode
import org.jetbrains.skia.FilterTileMode
import org.jetbrains.skia.Font
import org.jetbrains.skia.FontMgr
import org.jetbrains.skia.FontStyle
import org.jetbrains.skia.Gradient
import org.jetbrains.skia.ImageFilter
import org.jetbrains.skia.ImageInfo
import org.jetbrains.skia.Matrix33
import org.jetbrains.skia.MipmapMode
import org.jetbrains.skia.Paint
import org.jetbrains.skia.PaintMode
import org.jetbrains.skia.PaintStrokeCap
import org.jetbrains.skia.PaintStrokeJoin
import org.jetbrains.skia.Path
import org.jetbrains.skia.PathBuilder
import org.jetbrains.skia.PathEffect
import org.jetbrains.skia.PathFillMode
import org.jetbrains.skia.Rect
import org.jetbrains.skia.SamplingMode
import org.jetbrains.skia.Shader
import org.jetbrains.skia.Surface
import org.jetbrains.skia.Typeface
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.sqrt

/**
 * The Kotlin half of the stand-in canvas (canvas-shim.js): every canvas the skins' painters
 * make is a Skia raster surface here, and each JavaScript call draws one whole shape.
 * One bridge belongs to one JavaScript engine and is only ever used from that engine's thread.
 *
 * The numbers follow the browser canvas rules: paths arrive already in device pixels, styles in
 * the "state" array built by canvas-shim.js (see Ctx._state there for the order).
 */
class SkiaCanvasBridge {
    private val surfaces = HashMap<Int, Surface>()
    private var next = 1

    fun create(w: Int, h: Int): Int {
        val id = next++
        surfaces[id] = Surface.makeRaster(ImageInfo(max(1, w), max(1, h), ColorType.RGBA_8888, ColorAlphaType.PREMUL))
        return id
    }

    fun release(id: Int) { surfaces.remove(id)?.close() }

    fun releaseAll() { surfaces.values.forEach { it.close() }; surfaces.clear() }

    fun liveCount(): Int = surfaces.size

    /** Takes the finished picture out of the bridge (the caller owns it from now on). */
    fun take(id: Int): Surface? = surfaces.remove(id)

    fun save(id: Int) { surfaces[id]?.canvas?.save() }
    fun restore(id: Int) { surfaces[id]?.canvas?.restore() }

    // ---- paths ----

    private fun path(p: DoubleArray, evenOdd: Boolean): Path {
        val b = PathBuilder()
        var i = 0
        while (i < p.size) {
            when (p[i].toInt()) {
                0 -> { b.moveTo(p[i + 1].toFloat(), p[i + 2].toFloat()); i += 3 }
                1 -> { b.lineTo(p[i + 1].toFloat(), p[i + 2].toFloat()); i += 3 }
                2 -> { b.quadTo(p[i + 1].toFloat(), p[i + 2].toFloat(), p[i + 3].toFloat(), p[i + 4].toFloat()); i += 5 }
                3 -> { b.cubicTo(p[i + 1].toFloat(), p[i + 2].toFloat(), p[i + 3].toFloat(), p[i + 4].toFloat(), p[i + 5].toFloat(), p[i + 6].toFloat()); i += 7 }
                4 -> { b.closePath(); i += 1 }
                else -> i = p.size
            }
        }
        val path = b.detach()
        path.fillMode = if (evenOdd) PathFillMode.EVEN_ODD else PathFillMode.WINDING
        return path
    }

    private fun matrixOf(a: Double, b: Double, c: Double, d: Double, e: Double, f: Double) =
        Matrix33(a.toFloat(), c.toFloat(), e.toFloat(), b.toFloat(), d.toFloat(), f.toFloat(), 0f, 0f, 1f)

    /** The transform in force when the shape is drawn (state[25..30]). */
    private fun ctm(st: DoubleArray) = matrixOf(st[25], st[26], st[27], st[28], st[29], st[30])

    private fun scaleOf(st: DoubleArray): Double = sqrt(abs(st[25] * st[28] - st[26] * st[27])).coerceAtLeast(1e-6)

    // ---- paints ----

    private fun gradient(stops: DoubleArray): Gradient? {
        val n = stops.size / 5
        if (n == 0) return null
        val cols = ArrayList<Color4f>()
        val pos = ArrayList<Float>()
        // canvas gradients keep stops in the order added; equal offsets make a hard edge
        val order = (0 until n).sortedWith(compareBy({ stops[it * 5] }, { it }))
        for (k in order) {
            cols += Color4f((stops[k * 5 + 1] / 255).toFloat(), (stops[k * 5 + 2] / 255).toFloat(), (stops[k * 5 + 3] / 255).toFloat(), stops[k * 5 + 4].toFloat())
            pos += stops[k * 5].toFloat()
        }
        if (cols.size == 1) { cols += cols[0]; pos[0] = 0f; pos += 1f }
        return Gradient(
            Gradient.Colors(cols.toTypedArray(), pos.toFloatArray(), FilterTileMode.CLAMP, ColorSpace.sRGB),
            Gradient.Interpolation(Gradient.Interpolation.InPremul.NO, Gradient.Interpolation.ColorSpace.DESTINATION, Gradient.Interpolation.HueMethod.SHORTER),
        )
    }

    private val blends = arrayOf(
        BlendMode.SRC_OVER, BlendMode.MULTIPLY, BlendMode.SCREEN, BlendMode.OVERLAY, BlendMode.DARKEN, BlendMode.LIGHTEN,
        BlendMode.COLOR_DODGE, BlendMode.COLOR_BURN, BlendMode.HARD_LIGHT, BlendMode.SOFT_LIGHT, BlendMode.DIFFERENCE, BlendMode.EXCLUSION,
        BlendMode.HUE, BlendMode.SATURATION, BlendMode.COLOR, BlendMode.LUMINOSITY, BlendMode.DST_OUT, BlendMode.DST_IN, BlendMode.SRC_ATOP,
        BlendMode.SRC_IN, BlendMode.SRC_OUT, BlendMode.DST_OVER, BlendMode.DST_ATOP, BlendMode.PLUS, BlendMode.SRC, BlendMode.XOR,
    )

    /**
     * A Skia paint for a canvas state. [local] is the matrix the shape is drawn with: the identity
     * for fills (paths are already in device pixels), the canvas transform for strokes and images.
     * Gradients and patterns always follow the canvas transform; shadows and blur never do.
     */
    private fun paintOf(st: DoubleArray, stops: DoubleArray, local: Matrix33?, localScale: Double): Paint {
        val p = Paint()
        p.isAntiAlias = true
        val alpha = st[11].coerceIn(0.0, 1.0)
        val m = ctm(st)
        // shapes drawn in device pixels need their shader moved by the canvas transform; shapes drawn
        // with the transform already get it from the canvas
        val shaderMatrix = if (local == null) m else null
        when (st[0].toInt()) {
            1 -> gradient(stops)?.let { g -> p.shader = Shader.makeLinearGradient(st[5].toFloat(), st[6].toFloat(), st[8].toFloat(), st[9].toFloat(), g, shaderMatrix) }
            2 -> gradient(stops)?.let { g -> p.shader = Shader.makeTwoPointConicalGradient(st[5].toFloat(), st[6].toFloat(), st[7].toFloat(), st[8].toFloat(), st[9].toFloat(), st[10].toFloat(), g, shaderMatrix) }
            4 -> gradient(stops)?.let { g ->
                val deg = Math.toDegrees(st[7]).toFloat()
                val rot = Matrix33.makeRotate(deg, st[5].toFloat(), st[6].toFloat())
                p.shader = Shader.makeSweepGradient(st[5].toFloat(), st[6].toFloat(), g, if (shaderMatrix != null) shaderMatrix.makeConcat(rot) else rot)
            }
            3 -> {
                val src = surfaces[st[31].toInt()]
                if (src != null) {
                    val img = src.makeImageSnapshot()
                    val rep = st[32].toInt()
                    val tx = if (rep == 0 || rep == 1) FilterTileMode.REPEAT else FilterTileMode.DECAL
                    val ty = if (rep == 0 || rep == 2) FilterTileMode.REPEAT else FilterTileMode.DECAL
                    val pm = matrixOf(st[33], st[34], st[35], st[36], st[37], st[38])
                    val lm = if (shaderMatrix != null) shaderMatrix.makeConcat(pm) else pm
                    p.shader = img.makeShader(tx, ty, SamplingMode.LINEAR, lm)
                }
            }
            else -> p.color4f = Color4f((st[1] / 255).toFloat(), (st[2] / 255).toFloat(), (st[3] / 255).toFloat(), st[4].toFloat())
        }
        if (st[0].toInt() == 0 || p.shader == null) p.color4f = Color4f((st[1] / 255).toFloat(), (st[2] / 255).toFloat(), (st[3] / 255).toFloat(), (st[4] * alpha).toFloat())
        else p.setAlphaf(alpha.toFloat())
        p.blendMode = blends.getOrElse(st[12].toInt()) { BlendMode.SRC_OVER }
        // blur filter, then the shadow under the shape (both in device pixels)
        var filter: ImageFilter? = null
        val blur = st[24]
        if (blur > 0) filter = ImageFilter.makeBlur((blur / localScale).toFloat(), (blur / localScale).toFloat(), FilterTileMode.DECAL, null, null)
        val shA = st[21]
        if (shA > 0 && (st[17] > 0 || st[22] != 0.0 || st[23] != 0.0)) {
            val sigma = (st[17] / 2 / localScale).toFloat()
            var dx = st[22]
            var dy = st[23]
            if (local != null) {
                // the offset is in device pixels: turn it back through the transform's linear part
                val a = st[25]; val b = st[26]; val c = st[27]; val d = st[28]
                val det = a * d - b * c
                if (abs(det) > 1e-12) { val ix = (d * dx - c * dy) / det; val iy = (-b * dx + a * dy) / det; dx = ix; dy = iy }
            }
            val col = argb(st[18], st[19], st[20], shA)
            filter = ImageFilter.makeDropShadow(dx.toFloat(), dy.toFloat(), sigma, sigma, col, filter, null)
        }
        if (filter != null) p.imageFilter = filter
        return p
    }

    private fun argb(r: Double, g: Double, b: Double, a: Double): Int =
        ((a.coerceIn(0.0, 1.0) * 255 + 0.5).toInt() shl 24) or (r.toInt().coerceIn(0, 255) shl 16) or (g.toInt().coerceIn(0, 255) shl 8) or b.toInt().coerceIn(0, 255)

    // ---- drawing ----

    fun fill(id: Int, p: DoubleArray, evenOdd: Int, st: DoubleArray, stops: DoubleArray) {
        val s = surfaces[id] ?: return
        val c = s.canvas
        val paint = paintOf(st, stops, null, 1.0)
        c.resetMatrix()
        if (st[12].toInt() == 24) {
            // "copy": the shape replaces what was there
            paint.blendMode = BlendMode.SRC
        }
        c.drawPath(path(p, evenOdd == 1), paint)
        paint.close()
    }

    fun stroke(id: Int, p: DoubleArray, st: DoubleArray, stops: DoubleArray, dash: DoubleArray) {
        val s = surfaces[id] ?: return
        val c = s.canvas
        val a = st[25]; val b = st[26]; val cc = st[27]; val d = st[28]; val e = st[29]; val f = st[30]
        val det = a * d - b * cc
        if (abs(det) < 1e-12) return
        val k = scaleOf(st)
        val paint = paintOf(st, stops, ctm(st), k)
        paint.mode = PaintMode.STROKE
        paint.strokeWidth = st[13].toFloat()
        paint.strokeCap = when (st[14].toInt()) { 1 -> PaintStrokeCap.ROUND; 2 -> PaintStrokeCap.SQUARE; else -> PaintStrokeCap.BUTT }
        paint.strokeJoin = when (st[15].toInt()) { 1 -> PaintStrokeJoin.ROUND; 2 -> PaintStrokeJoin.BEVEL; else -> PaintStrokeJoin.MITER }
        paint.strokeMiter = st[16].toFloat()
        if (dash.size >= 2 && dash.any { it > 0 }) {
            val dd = if (dash.size % 2 == 1) dash + dash else dash
            paint.pathEffect = PathEffect.makeDash(dd.map { it.toFloat() }.toFloatArray(), st[39].toFloat())
        }
        // the path is in device pixels; take it back to the canvas's own units so the line width follows the transform
        val ia = d / det; val ib = -b / det; val ic = -cc / det; val id2 = a / det
        val ie = -(ia * e + ic * f); val iff = -(ib * e + id2 * f)
        val q = DoubleArray(p.size)
        var i = 0
        while (i < p.size) {
            val op = p[i].toInt()
            q[i] = p[i]
            val n = when (op) { 0, 1 -> 1; 2 -> 2; 3 -> 3; else -> 0 }
            for (j in 0 until n) {
                val x = p[i + 1 + j * 2]; val y = p[i + 2 + j * 2]
                q[i + 1 + j * 2] = ia * x + ic * y + ie
                q[i + 2 + j * 2] = ib * x + id2 * y + iff
            }
            i += 1 + n * 2
            if (op > 4) break
        }
        c.setMatrix(ctm(st))
        c.drawPath(path(q, false), paint)
        c.resetMatrix()
        paint.close()
    }

    fun clip(id: Int, p: DoubleArray, evenOdd: Int) {
        val s = surfaces[id] ?: return
        s.canvas.resetMatrix()
        s.canvas.clipPath(path(p, evenOdd == 1), true)
    }

    /** a = [sx, sy, sw, sh, dx, dy, dw, dh, smooth] */
    fun drawImage(id: Int, src: Int, a: DoubleArray, st: DoubleArray) {
        val s = surfaces[id] ?: return
        val from = surfaces[src] ?: return
        val img = from.makeImageSnapshot()
        val paint = paintOf(st, DoubleArray(0), ctm(st), scaleOf(st))
        paint.color4f = Color4f(0f, 0f, 0f, st[11].toFloat().coerceIn(0f, 1f))
        val c = s.canvas
        c.setMatrix(ctm(st))
        val sampling = if (a[8] > 0) SamplingMode.LINEAR else SamplingMode.DEFAULT
        c.drawImageRect(img, Rect.makeXYWH(a[0].toFloat(), a[1].toFloat(), a[2].toFloat(), a[3].toFloat()),
            Rect.makeXYWH(a[4].toFloat(), a[5].toFloat(), a[6].toFloat(), a[7].toFloat()), sampling, paint, false)
        c.resetMatrix()
        paint.close()
        img.close()
    }

    fun putImageData(id: Int, bytes: ByteArray, w: Int, h: Int, dx: Int, dy: Int, x0: Int, y0: Int, dw: Int, dh: Int) {
        val s = surfaces[id] ?: return
        val bx = max(0, x0); val by = max(0, y0)
        val ex = minOf(w, x0 + dw); val ey = minOf(h, y0 + dh)
        if (ex <= bx || ey <= by) return
        val cw = ex - bx; val ch = ey - by
        val data = if (cw == w && ch == h) bytes else ByteArray(cw * ch * 4).also { out ->
            for (y in 0 until ch) System.arraycopy(bytes, ((by + y) * w + bx) * 4, out, y * cw * 4, cw * 4)
        }
        val bm = Bitmap()
        val info = ImageInfo(cw, ch, ColorType.RGBA_8888, ColorAlphaType.UNPREMUL)
        bm.installPixels(info, data, cw * 4)
        s.writePixels(bm, dx + bx, dy + by)
        bm.close()
    }

    fun getImageData(id: Int, x: Int, y: Int, w: Int, h: Int): ByteArray {
        val s = surfaces[id] ?: return ByteArray(w * h * 4)
        val bm = Bitmap()
        bm.allocPixels(ImageInfo(w, h, ColorType.RGBA_8888, ColorAlphaType.UNPREMUL))
        s.readPixels(bm, x, y)
        val out = bm.readPixels(ImageInfo(w, h, ColorType.RGBA_8888, ColorAlphaType.UNPREMUL), w * 4, 0, 0) ?: ByteArray(w * h * 4)
        bm.close()
        return out
    }

    // ---- text (rare in the painters: a few printed labels) ----

    fun text(id: Int, t: String, x: Double, y: Double, maxW: Double, font: String, align: String, baseline: String, stroke: Int, st: DoubleArray, stops: DoubleArray) {
        val s = surfaces[id] ?: return
        val f = fontOf(font)
        var w = f.measureTextWidth(t).toDouble()
        var sx = 1.0
        if (maxW > 0 && w > maxW) { sx = maxW / w; w = maxW }
        val ox = when (align) { "center" -> -w / 2; "right", "end" -> -w; else -> 0.0 }
        val m = f.metrics
        val oy = when (baseline) {
            "middle" -> (-m.ascent - m.descent) / 2.0
            "top", "hanging" -> -m.ascent.toDouble()
            "bottom", "ideographic" -> -m.descent.toDouble()
            else -> 0.0
        }
        val paint = paintOf(st, stops, ctm(st), scaleOf(st))
        if (stroke == 1) { paint.mode = PaintMode.STROKE; paint.strokeWidth = st[13].toFloat() }
        val c = s.canvas
        c.setMatrix(ctm(st).makeConcat(Matrix33.makeTranslate((x + ox).toFloat(), (y + oy).toFloat())).makeConcat(Matrix33.makeScale(sx.toFloat(), 1f)))
        c.drawString(t, 0f, 0f, f, paint)
        c.resetMatrix()
        paint.close()
    }

    fun measure(font: String, t: String): Double = fontOf(font).measureTextWidth(t).toDouble()

    private val fonts = HashMap<String, Font>()

    private fun fontOf(css: String): Font = fonts.getOrPut(css) {
        // "italic 700 15px 'Some Name', serif"
        val size = Regex("""([\d.]+)px""").find(css)?.groupValues?.get(1)?.toFloatOrNull() ?: 10f
        val bold = Regex("""\b(bold|[6-9]00)\b""").containsMatchIn(css)
        val italic = css.contains("italic")
        val fams = css.substringAfter("px").substringAfter(" ", "").split(',').map { it.trim().trim('\'', '"') }.filter { it.isNotEmpty() }
        val style = when { bold && italic -> FontStyle.BOLD_ITALIC; bold -> FontStyle.BOLD; italic -> FontStyle.ITALIC; else -> FontStyle.NORMAL }
        val tf = fams.firstNotNullOfOrNull { PainterFonts.typeface(it, bold, italic) }
            ?: fams.firstNotNullOfOrNull { FontMgr.default.matchFamilyStyle(it, style) }
            ?: FontMgr.default.matchFamilyStyle("serif", style)
            ?: FontMgr.default.legacyMakeTypeface("", style)
        Font(tf, size)
    }
}

/**
 * The skins' fonts (the app's own files in web/fonts, listed in SkinLooks.fonts), for the few
 * painters that print a word or two. Loaded the first time a painter asks for a family.
 */
object PainterFonts {
    private val faces = HashMap<String, Typeface?>()

    fun typeface(family: String, bold: Boolean, italic: Boolean): Typeface? = synchronized(faces) {
        faces.getOrPut("${family.lowercase()}|$bold|$italic") {
            val files = org.tellersforge.screen.screens.SkinLooks.fonts.entries.firstOrNull { it.key.equals(family, ignoreCase = true) }?.value ?: return@getOrPut null
            val want = if (bold) 700 else 400
            val pick = files.filter { it.third == italic }.ifEmpty { files }.minByOrNull { kotlin.math.abs(it.second - want) } ?: return@getOrPut null
            val bytes = PainterFonts::class.java.getResourceAsStream("/web/fonts/${pick.first}")?.use { it.readBytes() } ?: return@getOrPut null
            FontMgr.default.makeFromData(Data.makeFromBytes(bytes))
        }
    }
}
