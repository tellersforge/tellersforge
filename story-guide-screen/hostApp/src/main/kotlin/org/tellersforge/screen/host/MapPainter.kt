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
        (if (VectorMap.isSvg(bytes)) VectorMap.read(bytes) else null)
            ?: runCatching { ImageIO.read(ByteArrayInputStream(bytes)) }.getOrNull() ?: runCatching { decodeOther(bytes) }.getOrNull()

    /** The Table's painting: its zoomed-in part of the map, hidden parts black, and the party marker. No bigger than [maxSide] a side. */
    fun table(map: BufferedImage, state: MapState, maxSide: Int = 1920, closeUps: List<Pair<BufferedImage, MapInset>> = emptyList()): BufferedImage {
        val (l, t, w, h) = state.view()
        val left = l * map.width
        val top = t * map.height
        val srcW = w * map.width
        val srcH = h * map.height
        // A drawn (vector) map is drawn afresh at full size however far it is zoomed; a picture is never blown up.
        val fit = maxSide / maxOf(srcW, srcH).toDouble()
        // A close-up showing in the view is drawn from its own, sharper picture: paint at full size then, so its detail reaches the Table.
        val closeUpShowing = closeUps.any { (_, box) -> box.w * map.width >= srcW * CLOSE_UP_SHARE }
        val scale = if (map is VectorMap || closeUpShowing) fit else minOf(1.0, fit)
        val out = BufferedImage(maxOf(1, (srcW * scale).toInt()), maxOf(1, (srcH * scale).toInt()), BufferedImage.TYPE_INT_RGB)
        val g = out.createGraphics()
        smooth(g)
        if (state.fog) {
            g.color = FOG
            g.fillRect(0, 0, out.width, out.height)
        }
        g.scale(scale, scale)
        g.translate(-left.toDouble(), -top.toDouble())
        if (map is VectorMap) {
            g.color = Color.WHITE
            g.fillRect(0, 0, map.width, map.height)
            map.draw(g)
        } else {
            g.drawImage(map, 0, 0, null)
        }
        // Close-up maps (Danny, 2026-12-11): where the Table is zoomed in far enough on one, its detailed map is drawn in its box.
        closeUps.forEach { (picture, box) ->
            if (box.w * map.width * scale < out.width * CLOSE_UP_SHARE) return@forEach
            g.drawImage(picture, (box.x * map.width).toInt(), (box.y * map.height).toInt(), (box.w * map.width).toInt(), (box.h * map.height).toInt(), null)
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
    fun guide(map: BufferedImage, state: MapState, showFog: Boolean, maxSide: Int = 1400): BufferedImage {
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
        state.marker?.let { marker(g, it.x * map.width, it.y * map.height, maxOf(map.width, map.height) * 0.018) }
        g.dispose()
        return out
    }

    /** A close-up map shows once its box is at least this share of the view's width. */
    const val CLOSE_UP_SHARE = 0.3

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
