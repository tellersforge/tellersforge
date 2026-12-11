package org.tellersforge.screen.host

import com.github.weisj.jsvg.SVGDocument
import com.github.weisj.jsvg.parser.LoaderContext
import com.github.weisj.jsvg.parser.SVGLoader
import com.github.weisj.jsvg.view.ViewBox
import java.awt.Color
import java.awt.Graphics2D
import java.awt.RenderingHints
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream

/**
 * A map drawn as an SVG vector picture (the big AI draws these in prep). It acts as
 * a picture [baseSide] pixels on its long side for the editor, but the Table's
 * painting draws the vector itself, so it stays sharp however far the map is zoomed.
 */
class VectorMap private constructor(private val doc: SVGDocument, w: Int, h: Int) : BufferedImage(w, h, TYPE_INT_RGB) {
    init {
        val g = createGraphics()
        g.color = Color.WHITE
        g.fillRect(0, 0, w, h)
        draw(g)
        g.dispose()
    }

    /** Draws the map into the box from (0, 0) to this picture's width and height, under [g]'s own scaling. */
    fun draw(g: Graphics2D) {
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON)
        g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE)
        doc.render(null, g, ViewBox(0f, 0f, width.toFloat(), height.toFloat()))
    }

    /**
     * The map drawn once as a plain picture [side] pixels on its long side. Used for maps with SVG filters
     * (blurs, rough edges): drawn as vectors they took about 13 s each time the zoomed Table repainted
     * (laptop test, 2026-12-11), so they zoom as a big picture instead.
     */
    fun flat(side: Int = FLAT_SIDE): BufferedImage {
        val k = side / maxOf(width, height).toFloat()
        val out = BufferedImage(maxOf(1, (width * k).toInt()), maxOf(1, (height * k).toInt()), TYPE_INT_RGB)
        val g = out.createGraphics()
        g.color = Color.WHITE
        g.fillRect(0, 0, out.width, out.height)
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON)
        doc.render(null, g, ViewBox(0f, 0f, out.width.toFloat(), out.height.toFloat()))
        g.dispose()
        return out
    }

    companion object {
        /** The long side of the picture the editor sees. */
        const val BASE_SIDE = 2048

        /** The long side a map with filters is drawn at once, to zoom as a picture. */
        const val FLAT_SIDE = 4096

        /** True if the SVG in [bytes] uses filters (slow to draw again at every zoom). */
        fun hasFilters(bytes: ByteArray): Boolean = bytes.decodeToString().contains("<filter")

        /** True if [bytes] look like an SVG file. */
        fun isSvg(bytes: ByteArray): Boolean {
            val head = bytes.copyOf(minOf(bytes.size, 1024)).decodeToString().trimStart('﻿', ' ', '\n', '\r', '\t')
            return head.startsWith("<svg") || (head.startsWith("<?xml") || head.startsWith("<!")) && "<svg" in head
        }

        /** Reads an SVG map, or null if [bytes] aren't one that can be drawn. */
        fun read(bytes: ByteArray, baseSide: Int = BASE_SIDE): VectorMap? {
            if (!isSvg(bytes)) return null
            val doc = runCatching { SVGLoader().load(ByteArrayInputStream(bytes), null, LoaderContext.createDefault()) }.getOrNull() ?: return null
            val size = doc.size()
            if (!(size.width > 0f && size.height > 0f)) return null
            val k = baseSide / maxOf(size.width, size.height)
            return VectorMap(doc, maxOf(1, (size.width * k).toInt()), maxOf(1, (size.height * k).toInt()))
        }
    }
}
