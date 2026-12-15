package org.tellersforge.screen.host

import org.tellersforge.screen.ai.MapInset

import java.awt.AlphaComposite
import java.awt.BasicStroke
import java.awt.Color
import java.awt.Graphics2D
import java.awt.RenderingHints
import java.awt.geom.Ellipse2D
import java.awt.geom.Path2D
import java.awt.geom.Rectangle2D
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import javax.imageio.IIOImage
import javax.imageio.ImageIO
import javax.imageio.ImageWriteParam
import org.tellersforge.screen.game.FogStroke
import org.tellersforge.screen.game.MapState

/**
 * Paints a map the way a screen should see it. The host does all of this: the
 * Table only ever gets the finished painting, so the hidden parts of a map can't
 * be peeked at from a phone or browser.
 */
object MapPainter {
    /** Reads picture types Java can't (such as WebP). Main sets it to the screen's own picture reader. */
    var decodeOther: (ByteArray) -> BufferedImage? = { null }

    /** The picture in [bytes], or null if it can't be read. */
    fun decode(bytes: ByteArray): BufferedImage? =
        (if (VectorMap.isSvg(bytes)) VectorMap.read(bytes)?.let { if (VectorMap.hasFilters(bytes)) it.flat() else it } else null)
            ?: runCatching { ImageIO.read(ByteArrayInputStream(bytes)) }.getOrNull() ?: runCatching { decodeOther(bytes) }.getOrNull()

    /** The Table's painting: its zoomed-in part of the map, hidden parts black, and the party marker. No bigger than [maxSide] a side. */
    fun table(picture: BufferedImage, state: MapState, maxSide: Int = 1920, closeUps: List<Pair<BufferedImage, MapInset>> = emptyList(), sharp: (() -> BufferedImage?)? = null): BufferedImage {
        val (l, t, w, h) = state.view()
        // Zoomed in past a fixed-size picture's detail, a drawn map is drawn afresh from its vectors (without its
        // filters), so it stays sharp (2026-12-15).
        val map = if (picture !is VectorMap && sharp != null && maxSide / (maxOf(w * picture.width, h * picture.height)) > 1.5f) sharp() ?: picture else picture
        val left = l * map.width
        val top = t * map.height
        val srcW = w * map.width
        val srcH = h * map.height
        // A drawn (vector) map is drawn afresh at full size however far it is zoomed; a picture is never blown up.
        val fit = maxSide / maxOf(srcW, srcH).toDouble()
        // One layer at a time (Danny, 2026-12-11): once a close-up's box fills most of the view, the close-up
        // takes over and the bigger map isn't drawn. Paint at full size then, so its detail reaches the Table.
        val shownUp = closeUpFor(floatArrayOf(l, t, w, h), closeUps.map { it.second })?.takeIf { coverage(floatArrayOf(l, t, w, h), it) >= SWITCH_AT }
        val closeUp = closeUps.firstOrNull { it.second == shownUp }
        val scale = if (map is VectorMap || closeUp != null) fit else minOf(1.0, fit)
        val out = BufferedImage(maxOf(1, (srcW * scale).toInt()), maxOf(1, (srcH * scale).toInt()), BufferedImage.TYPE_INT_RGB)
        val g = out.createGraphics()
        smooth(g)
        if (state.fog) {
            g.color = FOG
            g.fillRect(0, 0, out.width, out.height)
        }
        g.scale(scale, scale)
        g.translate(-left.toDouble(), -top.toDouble())
        if (closeUp != null) {
            // Only the close-up: around its box the view is dark.
            if (!state.fog) { g.color = Color.BLACK; g.fillRect(left.toInt() - 1, top.toInt() - 1, srcW.toInt() + 2, srcH.toInt() + 2) }
            val (picture, box) = closeUp
            drawInBox(g, picture, box.x * map.width.toDouble(), box.y * map.height.toDouble(), box.w * map.width.toDouble(), box.h * map.height.toDouble())
        } else if (map is VectorMap) {
            g.color = Color.WHITE
            g.fillRect(0, 0, map.width, map.height)
            map.draw(g)
        } else {
            g.drawImage(map, 0, 0, null)
        }
        if (state.fog) {
            val fog = fogLayer(map.width, map.height, state.strokes, out.width, out.height, scale, left.toDouble(), top.toDouble(), FOG)
            val placed = g.transform
            g.transform = java.awt.geom.AffineTransform()
            g.drawImage(fog, 0, 0, null)
            g.transform = placed
        }
        // No marker here: the Table draws the players as dots itself, so a selected one can light up
        // with its name without the map being painted again (Danny, 2026-12-10).
        g.dispose()
        return out
    }

    /**
     * The Story Guide's view in the editor: the whole map, no bigger than [maxSide]
     * a side. Clean by default; with [showFog] the hidden parts are shaded. Always
     * shows the party marker and, when zoomed in, the outline of what the Table sees.
     */
    fun guide(map: BufferedImage, state: MapState, showFog: Boolean, maxSide: Int = 1400, withMarker: Boolean = true): BufferedImage {
        val scale = minOf(1.0, maxSide / maxOf(map.width, map.height).toDouble())
        val out = BufferedImage(maxOf(1, (map.width * scale).toInt()), maxOf(1, (map.height * scale).toInt()), BufferedImage.TYPE_INT_RGB)
        val g = out.createGraphics()
        smooth(g)
        g.drawImage(map, 0, 0, out.width, out.height, null)
        if (showFog && state.fog) g.drawImage(fogLayer(map.width, map.height, state.strokes, out.width, out.height, scale, 0.0, 0.0, SHADE), 0, 0, null)
        g.scale(scale, scale)
        if (state.zoom > 1f) {
            val (l, t, w, h) = state.view()
            g.stroke = BasicStroke((3 / scale).toFloat(), BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND, 1f, floatArrayOf((12 / scale).toFloat(), (8 / scale).toFloat()), 0f)
            g.color = GOLD
            g.draw(Rectangle2D.Double(l * map.width.toDouble(), t * map.height.toDouble(), w * map.width.toDouble(), h * map.height.toDouble()))
        }
        if (withMarker) state.marker?.let { marker(g, it.x * map.width, it.y * map.height, maxOf(map.width, map.height) * 0.018) }
        g.dispose()
        return out
    }

    /** A close-up starts to fade in once this share of the view lies inside its box... */
    const val FADE_FROM = 0.5f
    /** ...and has taken over, alone, from this share on. */
    const val SWITCH_AT = 0.75f

    /**
     * How much of the [view] (left, top, width, height, fractions of the map) lies inside [box], from 0 to 1,
     * where 1 is as much as it can at the closest zoom [maxZoom] (the Table's, unless the Story Guide's view says).
     */
    fun coverage(view: FloatArray, box: MapInset, maxZoom: Float = MapState.MAX_ZOOM): Float {
        val (l, t, w, h) = view.toList()
        if (w <= 0f || h <= 0f) return 0f
        val iw = minOf(l + w, box.x + box.w) - maxOf(l, box.x)
        val ih = minOf(t + h, box.y + box.h) - maxOf(t, box.y)
        if (iw <= 0f || ih <= 0f) return 0f
        // A box smaller than the closest view the Table zooms to can never fill the view: count it as full
        // when it fills as much of that closest view as it can.
        val most = minOf(1f, box.w * maxZoom) * minOf(1f, box.h * maxZoom)
        return minOf(1f, (iw * ih) / (w * h) / most)
    }

    /**
     * The one close-up to show for this [view], if any (one layer at a time, Danny 2026-12-11): the box
     * that holds most of the view, from [FADE_FROM] on; when two hold the same, the smaller (more detailed).
     */
    fun closeUpFor(view: FloatArray, insets: List<MapInset>, maxZoom: Float = MapState.MAX_ZOOM): MapInset? =
        insets.map { it to coverage(view, it, maxZoom) }.filter { it.second >= FADE_FROM }
            .sortedWith(compareByDescending<Pair<MapInset, Float>> { (it.second * 100).toInt() }.thenBy { it.first.w * it.first.h })
            .firstOrNull()?.first

    /** Draws [picture] (a drawn map afresh, a picture scaled) into the box at x, y, w, h. */
    private fun drawInBox(g: Graphics2D, picture: BufferedImage, x: Double, y: Double, w: Double, h: Double) {
        val placed = g.transform
        g.translate(x, y)
        g.scale(w / picture.width, h / picture.height)
        if (picture is VectorMap) { g.color = Color.WHITE; g.fillRect(0, 0, picture.width, picture.height); picture.draw(g) } else g.drawImage(picture, 0, 0, null)
        g.transform = placed
    }

    /**
     * Whether the close-up [closeUp] shows more than the bigger [map] already does in its [box] (Danny,
     * 2026-12-11: a close-up that is the same map blown up adds nothing, so only the bigger map is used).
     * Both are drawn at the close-up's own size and their fine detail (the change from pixel to pixel)
     * compared: the close-up must have clearly more.
     */
    fun addsDetail(map: BufferedImage, closeUp: BufferedImage, box: MapInset): Boolean {
        val w = minOf(DETAIL_SIDE, maxOf(64, closeUp.width))
        val h = maxOf(16, (w * (box.h * map.height) / (box.w * map.width)).toInt())
        fun paint(draw: (Graphics2D) -> Unit): BufferedImage = BufferedImage(w, h, BufferedImage.TYPE_INT_RGB).also { img ->
            val g = img.createGraphics(); smooth(g); g.color = Color.WHITE; g.fillRect(0, 0, w, h); draw(g); g.dispose()
        }
        // The bigger map scaled so its box fills the picture.
        val sx = w / (box.w * map.width.toDouble())
        val sy = h / (box.h * map.height.toDouble())
        val big = paint { g -> drawInBox(g, map, -box.x * map.width * sx, -box.y * map.height * sy, map.width * sx, map.height * sy) }
        val small = paint { g -> drawInBox(g, closeUp, 0.0, 0.0, w.toDouble(), h.toDouble()) }
        return detail(small) > detail(big) * DETAIL_GAIN + 0.5
    }

    private const val DETAIL_SIDE = 640
    /** How much more fine detail a close-up needs to count as adding any. */
    private const val DETAIL_GAIN = 1.25

    /** The mean change in brightness between neighbouring pixels: high for sharp lines and small text, low for blur. */
    fun detail(img: BufferedImage): Double {
        var sum = 0.0
        var n = 0
        fun lum(x: Int, y: Int): Int { val c = img.getRGB(x, y); return ((c shr 16 and 255) * 3 + (c shr 8 and 255) * 6 + (c and 255)) / 10 }
        for (y in 0 until img.height - 1) for (x in 0 until img.width - 1) {
            val v = lum(x, y)
            sum += kotlin.math.abs(v - lum(x + 1, y)) + kotlin.math.abs(v - lum(x, y + 1))
            n++
        }
        return if (n == 0) 0.0 else sum / n
    }

    /** A JPEG of [picture], for sending to the Table. */
    fun jpeg(picture: BufferedImage, quality: Float = 0.86f): ByteArray {
        val writer = ImageIO.getImageWritersByFormatName("jpg").next()
        val bytes = ByteArrayOutputStream()
        ImageIO.createImageOutputStream(bytes).use { out ->
            writer.output = out
            val param = writer.defaultWriteParam.apply { compressionMode = ImageWriteParam.MODE_EXPLICIT; compressionQuality = quality }
            writer.write(null, IIOImage(picture, null, null), param)
        }
        writer.dispose()
        return bytes.toByteArray()
    }

    /**
     * The hidden parts as a layer the size of the output: [color] everywhere, with
     * the brush strokes cut out (or painted back in for a Hide stroke), in order.
     */
    private fun fogLayer(mapW: Int, mapH: Int, strokes: List<FogStroke>, outW: Int, outH: Int, scale: Double, left: Double, top: Double, color: Color): BufferedImage {
        val layer = BufferedImage(outW, outH, BufferedImage.TYPE_INT_ARGB)
        val g = layer.createGraphics()
        smooth(g)
        g.color = color
        g.fillRect(0, 0, outW, outH)
        g.scale(scale, scale)
        g.translate(-left, -top)
        strokes.forEach { s ->
            g.composite = if (s.hide) AlphaComposite.Src else AlphaComposite.Clear
            g.color = color
            val r = s.radius * mapW.toDouble()
            g.stroke = BasicStroke((r * 2).toFloat(), BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND)
            val pts = s.points.chunked(2).filter { it.size == 2 }.map { (x, y) -> x * mapW.toDouble() to y * mapH.toDouble() }
            if (pts.size == 1) {
                g.fill(Ellipse2D.Double(pts[0].first - r, pts[0].second - r, r * 2, r * 2))
            } else if (pts.isNotEmpty()) {
                val path = Path2D.Double()
                path.moveTo(pts[0].first, pts[0].second)
                pts.drop(1).forEach { (x, y) -> path.lineTo(x, y) }
                g.draw(path)
            }
        }
        g.dispose()
        return layer
    }

    /** The party marker: a gold ring with a dark edge and a dot, easy to see on any map. */
    private fun marker(g: Graphics2D, x: Float, y: Float, size: Double) {
        val r = size.coerceAtLeast(6.0)
        g.composite = AlphaComposite.SrcOver
        g.stroke = BasicStroke((r * 0.55).toFloat())
        g.color = Color(0, 0, 0, 200)
        g.draw(Ellipse2D.Double(x - r, y - r, r * 2, r * 2))
        g.stroke = BasicStroke((r * 0.3).toFloat())
        g.color = GOLD
        g.draw(Ellipse2D.Double(x - r, y - r, r * 2, r * 2))
        val d = r * 0.45
        g.color = Color(0, 0, 0, 200)
        g.fill(Ellipse2D.Double(x - d - r * 0.08, y - d - r * 0.08, (d + r * 0.08) * 2, (d + r * 0.08) * 2))
        g.color = GOLD
        g.fill(Ellipse2D.Double(x - d, y - d, d * 2, d * 2))
    }

    private fun smooth(g: Graphics2D) {
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR)
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY)
    }

    /** The Table's hidden parts: near black. */
    private val FOG = Color(12, 12, 14)

    /** The editor's hidden parts while the Story Guide holds "Show fog": dark, but the map still shows through. */
    private val SHADE = Color(10, 10, 30, 165)
    private val GOLD = Color(232, 186, 74)
}
