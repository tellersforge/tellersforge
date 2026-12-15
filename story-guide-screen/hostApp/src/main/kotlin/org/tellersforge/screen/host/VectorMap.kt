package org.tellersforge.screen.host

import com.github.weisj.jsvg.SVGDocument
import com.github.weisj.jsvg.parser.DocumentLimits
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

        /**
         * The SVG without the AI's additions the Story Guide hasn't approved (Danny, 2026-12-11): each addition is
         * one `<g class="tf-added" id="...">` group, kept off the Table until its id is in [approved].
         */
        fun withoutAdded(bytes: ByteArray, approved: Collection<String>): ByteArray {
            if (!isSvg(bytes)) return bytes
            val text = bytes.decodeToString()
            if (!text.contains("tf-added")) return bytes
            val group = Regex("""<g\b[^>]*\bclass\s*=\s*["'][^"']*\btf-added\b[^"']*["'][^>]*?(/>|>.*?</g\s*>)""", RegexOption.DOT_MATCHES_ALL)
            return group.replace(text) { m ->
                val id = Regex("""\bid\s*=\s*["']([^"']+)["']""").find(m.value.substringBefore('>'))?.groupValues?.get(1)
                if (id != null && id in approved) m.value else ""
            }.encodeToByteArray()
        }

        /**
         * The SVG without its filters (grain, rough edges, blurs): drawn as vectors it stays sharp and quick however
         * far the map is zoomed, where the filtered map is a fixed-size picture that blurs (2026-12-15).
         */
        fun withoutFilters(bytes: ByteArray): ByteArray {
            if (!isSvg(bytes)) return bytes
            val text = bytes.decodeToString()
            if (!text.contains("<filter")) return bytes
            return text.replace(Regex("<filter\\b.*?</filter\\s*>", RegexOption.DOT_MATCHES_ALL), "")
                .replace(Regex("\\sfilter\\s*=\\s*[\"']url\\([^)]*\\)[\"']"), "")
                .encodeToByteArray()
        }

        /** True if [bytes] look like an SVG file. */
        fun isSvg(bytes: ByteArray): Boolean {
            val head = bytes.copyOf(minOf(bytes.size, 1024)).decodeToString().trimStart('﻿', ' ', '\n', '\r', '\t')
            return head.startsWith("<svg") || (head.startsWith("<?xml") || head.startsWith("<!")) && "<svg" in head
        }

        /**
         * The SVG reader's settings. Its usual limit of 2000 drawn shapes is far too low for a painted street-level
         * map, which scatters thousands of small pieces (no repeating tiles), so the app allows many more.
         */
        private val LOADER: LoaderContext = LoaderContext.builder()
            .documentLimits(DocumentLimits(DocumentLimits.DEFAULT_MAX_NESTING_DEPTH, DocumentLimits.DEFAULT_MAX_USE_NESTING_DEPTH, MAX_SHAPES))
            .build()
        const val MAX_SHAPES = 400_000

        /** Reads an SVG map, or null if [bytes] aren't one that can be drawn. */
        fun read(bytes: ByteArray, baseSide: Int = BASE_SIDE): VectorMap? {
            if (!isSvg(bytes)) return null
            val doc = runCatching { SVGLoader().load(ByteArrayInputStream(bytes), null, LOADER) }.getOrNull() ?: return null
            val size = doc.size()
            if (!(size.width > 0f && size.height > 0f)) return null
            val k = baseSide / maxOf(size.width, size.height)
            return VectorMap(doc, maxOf(1, (size.width * k).toInt()), maxOf(1, (size.height * k).toInt()))
        }
    }
}
