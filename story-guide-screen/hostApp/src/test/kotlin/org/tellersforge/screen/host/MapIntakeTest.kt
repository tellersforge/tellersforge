package org.tellersforge.screen.host

import java.awt.Color
import java.awt.image.BufferedImage
import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import org.apache.pdfbox.pdmodel.PDDocument
import org.apache.pdfbox.pdmodel.PDPage
import org.apache.pdfbox.pdmodel.PDPageContentStream
import org.apache.pdfbox.pdmodel.common.PDRectangle
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory

class MapIntakeTest {
    companion object {
        /** A letter-size test PDF; pages in [artOn] carry a 2:1 picture in the middle. */
        fun pdf(target: File, pages: Int, artOn: Set<Int>): File {
            PDDocument().use { doc ->
                val art = BufferedImage(200, 100, BufferedImage.TYPE_INT_RGB).apply {
                    createGraphics().apply { color = Color(30, 120, 60); fillRect(0, 0, 200, 100); dispose() }
                }
                val image = LosslessFactory.createFromImage(doc, art)
                repeat(pages) { i ->
                    val page = PDPage(PDRectangle.LETTER)
                    doc.addPage(page)
                    if (i + 1 in artOn) PDPageContentStream(doc, page).use { it.drawImage(image, 56f, 300f, 500f, 250f) }
                }
                doc.save(target)
            }
            return target
        }
    }

    @Test fun shortPdfsGoInWholeOneMapAPage() {
        val dir = Files.createTempDirectory("mapintake").toFile()
        val one = pdf(File(dir, "Valley_Map.pdf"), 1, setOf(1))
        val two = pdf(File(dir, "Town_Maps.pdf"), 2, setOf(1, 2))
        val added = mutableListOf<Pair<String, BufferedImage>>()
        val add: (File, String) -> String = { f, name -> added += name to javax.imageio.ImageIO.read(f); "game/$name" }
        assertEquals(listOf("game/Valley Map"), MapIntake.add(one, MapIntake.title(one), { error("not asked") }, add))
        assertEquals(listOf("game/Town Maps, page 1", "game/Town Maps, page 2"), MapIntake.add(two, MapIntake.title(two), { error("not asked") }, add))
        // Cut to the picture, as sharp as allowed: 500 points wide at 300 dpi.
        val (_, valley) = added.first()
        assertTrue(valley.width in 2000..2100 && valley.height in 1000..1050, "${valley.width}x${valley.height}")
        dir.deleteRecursively()
    }

    @Test fun longPdfsAskWhichPages() {
        val dir = Files.createTempDirectory("mapintake").toFile()
        val book = pdf(File(dir, "Book.pdf"), 10, setOf(4))
        var asked = 0
        val names = mutableListOf<String>()
        MapIntake.add(book, "Book", { asked = it; MapIntake.parsePages("4, 9-12, x", it) }) { _, name -> names += name; name }
        assertEquals(10, asked)
        assertEquals(listOf("Book, page 4", "Book, page 9", "Book, page 10"), names)
        assertTrue(MapIntake.add(book, "Book", { null }) { _, _ -> error("nothing to add") }.isEmpty())
        dir.deleteRecursively()
    }

    @Test fun readsPageLists() {
        assertEquals(listOf(3, 12, 13, 14), MapIntake.parsePages("3, 12-14", 20))
        assertEquals(listOf(2), MapIntake.parsePages("2; 2 99", 5))
        assertEquals(emptyList(), MapIntake.parsePages("none", 5))
    }
}
