package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import org.apache.pdfbox.Loader
import org.apache.pdfbox.contentstream.PDFStreamEngine
import org.apache.pdfbox.contentstream.operator.Operator
import org.apache.pdfbox.contentstream.operator.DrawObject
import org.apache.pdfbox.contentstream.operator.state.Concatenate
import org.apache.pdfbox.contentstream.operator.state.Restore
import org.apache.pdfbox.contentstream.operator.state.Save
import org.apache.pdfbox.contentstream.operator.state.SetMatrix
import org.apache.pdfbox.cos.COSBase
import org.apache.pdfbox.cos.COSName
import org.apache.pdfbox.pdmodel.PDPage
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject
import org.apache.pdfbox.rendering.ImageType
import org.apache.pdfbox.rendering.PDFRenderer

/**
 * Brings maps into a game, whatever they come in: a picture as it is, or a PDF
 * (a map sheet, or pages of the adventure book) turned into one picture a page.
 * The Story Guide can then pick each one in the map editor and on the Table panel.
 */
object MapIntake {
    /** A PDF with this many pages or fewer is taken whole; a longer one asks which pages are maps. */
    const val ALL_PAGES_UP_TO = 6

    /** The longest side of a map made from a PDF page, in pixels. */
    const val MAX_SIDE = 4096

    /** Sharpest a PDF page is drawn (dots per inch), for small pages. */
    private const val MAX_DPI = 300f

    fun isPdf(f: File) = f.extension.equals("pdf", ignoreCase = true)

    /** "Wildlands_Hero_Map-2.jpg" → "Wildlands Hero Map 2". */
    fun title(f: File) = f.nameWithoutExtension.replace('_', ' ').replace('-', ' ').replace(Regex("\\s+"), " ").trim()

    /** How many pages [pdf] has. Throws with a plain message if it isn't a PDF that can be read. */
    fun pageCount(pdf: File): Int = open(pdf) { it.numberOfPages }

    /**
     * Draws [pages] of [pdf] (counted from 1, as a PDF reader counts them) as JPEG
     * pictures in [folder]. Each picture is cut to the page's art (its biggest picture,
     * when that covers a good part of the page), so the page's margins and text are
     * left out; a page without one is drawn whole. Pages the PDF doesn't have are
     * left out. Returns page to picture.
     */
    fun renderPages(pdf: File, pages: List<Int>, folder: File): Map<Int, File> = open(pdf) { doc ->
        folder.mkdirs()
        val renderer = PDFRenderer(doc)
        pages.distinct().filter { it in 1..doc.numberOfPages }.associateWith { page ->
            val pdPage = doc.getPage(page - 1)
            val box = pdPage.cropBox
            val art = artBox(pdPage)
            val longest = maxOf(art?.width ?: box.width, art?.height ?: box.height).coerceAtLeast(1f)
            val dpi = minOf(MAX_DPI, MAX_SIDE * 72f / longest)
            var image = renderer.renderImageWithDPI(page - 1, dpi, ImageType.RGB)
            if (art != null && pdPage.rotation % 360 == 0) {
                val k = dpi / 72f
                val left = ((art.x - box.lowerLeftX) * k).toInt().coerceIn(0, image.width - 1)
                val top = ((box.upperRightY - (art.y + art.height)) * k).toInt().coerceIn(0, image.height - 1)
                val w = (art.width * k).toInt().coerceIn(1, image.width - left)
                val h = (art.height * k).toInt().coerceIn(1, image.height - top)
                image = image.getSubimage(left, top, w, h)
            }
            File(folder, "${pdf.nameWithoutExtension}-page-$page.jpg").apply { writeBytes(MapPainter.jpeg(image, 0.9f)) }
        }
    }

    /** Where a picture is drawn on a page, in PDF points from the page's lower left. */
    data class Art(val x: Float, val y: Float, val width: Float, val height: Float)

    /** The page's biggest drawn picture, if it covers at least a fifth of the page; else null. */
    fun artBox(page: PDPage): Art? {
        val found = mutableListOf<Art>()
        val engine = object : PDFStreamEngine() {
            init {
                addOperator(DrawObject(this))
                addOperator(Concatenate(this))
                addOperator(Save(this))
                addOperator(Restore(this))
                addOperator(SetMatrix(this))
            }

            override fun processOperator(operator: Operator, operands: List<COSBase>) {
                if (operator.name == "Do") {
                    val name = operands.firstOrNull() as? COSName
                    val x = name?.let { runCatching { resources?.getXObject(it) }.getOrNull() }
                    if (x is PDImageXObject) {
                        val m = graphicsState.currentTransformationMatrix
                        // The picture fills the unit square under the current matrix.
                        val xs = listOf(m.transformPoint(0f, 0f), m.transformPoint(1f, 0f), m.transformPoint(0f, 1f), m.transformPoint(1f, 1f))
                        val minX = xs.minOf { it.x }; val maxX = xs.maxOf { it.x }
                        val minY = xs.minOf { it.y }; val maxY = xs.maxOf { it.y }
                        found += Art(minX.toFloat(), minY.toFloat(), (maxX - minX).toFloat(), (maxY - minY).toFloat())
                        return
                    }
                }
                super.processOperator(operator, operands)
            }
        }
        runCatching { engine.processPage(page) }
        val box = page.cropBox
        // Keep only the part on the page (pictures often run past its edge).
        val onPage = found.mapNotNull { a ->
            val l = maxOf(a.x, box.lowerLeftX); val r = minOf(a.x + a.width, box.upperRightX)
            val b = maxOf(a.y, box.lowerLeftY); val t = minOf(a.y + a.height, box.upperRightY)
            if (r - l < 1f || t - b < 1f) null else Art(l, b, r - l, t - b)
        }
        val biggest = onPage.maxByOrNull { it.width * it.height } ?: return null
        return biggest.takeIf { it.width * it.height >= box.width * box.height / 5f }
    }

    /**
     * Adds the map in [file] to the game through [addMap] (picture, name → key).
     * A picture goes in as it is, named [title]. A PDF goes in one map a page: all
     * pages when it has few, else the pages [pickPages] chooses (given the page count;
     * null or empty adds nothing). Returns the keys added.
     */
    fun add(file: File, title: String, pickPages: (Int) -> List<Int>?, addMap: (File, String) -> String): List<String> {
        if (!isPdf(file)) return listOf(addMap(file, title))
        val count = pageCount(file)
        val pages = if (count <= ALL_PAGES_UP_TO) (1..count).toList() else pickPages(count).orEmpty()
        if (pages.isEmpty()) return emptyList()
        val work = Files.createTempDirectory("tf-map-pages").toFile()
        try {
            val drawn = renderPages(file, pages, work)
            return drawn.map { (page, picture) -> addMap(picture, if (drawn.size == 1 && count == 1) title else "$title, page $page") }
        } finally {
            work.deleteRecursively()
        }
    }

    /** "3, 12-14" → [3, 12, 13, 14]. Anything that isn't a page number is skipped. */
    fun parsePages(text: String, count: Int): List<Int> =
        text.split(',', ';', ' ').map { it.trim() }.filter { it.isNotEmpty() }.flatMap { part ->
            val range = Regex("""^(\d+)\s*[-–]\s*(\d+)$""").find(part)
            when {
                range != null -> { val (a, b) = range.destructured; (a.toInt()..b.toInt()).toList() }
                part.toIntOrNull() != null -> listOf(part.toInt())
                else -> emptyList()
            }
        }.filter { it in 1..count }.distinct()

    private fun <T> open(pdf: File, use: (org.apache.pdfbox.pdmodel.PDDocument) -> T): T {
        val doc = try {
            Loader.loadPDF(pdf)
        } catch (e: Exception) {
            throw IllegalArgumentException("Couldn't read ${pdf.name} as a PDF: ${e.message}")
        }
        return doc.use(use)
    }
}
