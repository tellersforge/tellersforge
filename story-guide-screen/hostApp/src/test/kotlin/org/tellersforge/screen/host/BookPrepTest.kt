package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.PrepReply
import org.tellersforge.screen.game.DiceSystem
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.game.StoryPicture

class BookPrepTest {
    private val story = """
        # The Old Mill

        - **Licence:** The Story Guide's own copy, for private play
        - **Credits:** Test book
        - **Dice:** d20
        - **Skin:** Tavern Table

        ## Creatures

        ### Mill Rat
        ![Mill Rat](pictures/rat.jpg)
        - **Life** 4 · **Attack** 9 · **Dodge** 9 · **Courage** 14
        - **Notes:** Bites 1d4.

        ## Encounters

        ### In the cellar
        - **Place:** Cellar
        - **Creatures:** Mill Rat ×2
        - **Notes:** They flee at fire.
    """.trimIndent()

    private val map = """
        # Context map: The Old Mill

        ## Scenes

        ### Mill yard
        - **Where:** A muddy yard.
        - **Leads to:** Cellar
        - **Map:** Valley map @ 40, 60

        ### Cellar
        - **Where:** Dark and damp.
        - **Encounters:** In the cellar
        - **Leads to:** Mill yard
    """.trimIndent()

    private fun reply() = "Here you go.\n\n**${PrepReply.STORY_MARK}**\n```markdown\n$story\n```\n\n${PrepReply.MAP_MARK}\n```\n$map\n```\n"

    @Test fun splitsTheReplyAtTheMarkers() {
        val parts = PrepReply.split(reply())
        assertTrue(parts.story.startsWith("# The Old Mill"))
        assertTrue(parts.contextMap.startsWith("# Context map: The Old Mill"))
        assertTrue("```" !in parts.story && "```" !in parts.contextMap)
    }

    @Test fun splitsWithoutMarkersAtTheMapTitle() {
        val parts = PrepReply.split("$story\n\n$map")
        assertTrue(parts.story.trim().endsWith("They flee at fire."))
        assertTrue(parts.contextMap.startsWith("# Context map"))
    }

    @Test fun saysPlainlyWhenTheReplyIsWrong() {
        assertContains(assertFailsWith<PrepReply.ReplyProblem> { PrepReply.split("") }.message!!, "Nothing to paste")
        assertContains(assertFailsWith<PrepReply.ReplyProblem> { PrepReply.split("Sorry, I can't read PDFs.") }.message!!, "prep reply")
    }

    @Test fun gathersTheBookAndMapsAndBuildsTheStory() {
        val dir = Files.createTempDirectory("bookprep").toFile()
        val book = File(dir, "Old_Mill_Book.pdf").apply { writeBytes(byteArrayOf(1, 2, 3)) }
        val valley = File(dir, "Valley_map.jpg").apply { writeBytes(byteArrayOf(9)) }
        val old = File(dir, "town.png").apply { writeBytes(byteArrayOf(8)) }
        val odd = File(dir, "notes.xyz").apply { writeText("x") }
        val added = mutableListOf<String>()
        val prep = BookPrep(File(dir, "game/Prep files"))
        File(prep.folder, "stale.txt").apply { parentFile.mkdirs(); writeText("old") }

        val g = prep.gather(listOf(book, valley, odd), listOf("Town map" to old)) { _, name -> added += name; name }
        assertEquals(listOf("Old_Mill_Book.pdf"), g.books)
        assertEquals(listOf("Valley map", "Town map"), g.maps)
        assertEquals(listOf("Valley map"), added)
        assertEquals(listOf("notes.xyz"), g.skipped)
        assertEquals(setOf("Old_Mill_Book.pdf", "Valley map.jpg", "Town map.png"), prep.folder.list()!!.toSet())

        val packet = prep.packet(g)
        assertContains(packet, PrepReply.STORY_MARK)
        assertContains(packet, PrepReply.MAP_MARK)
        assertContains(packet, "Old_Mill_Book.pdf")
        assertContains(packet, "Valley map, Town map")
        assertContains(packet, "Never invent a name")
        SkinId.entries.forEach { assertContains(packet, it.label) }

        val built = prep.build(reply(), File(dir, "game/story-from-book.zip"), null)
        val opened = built.story
        val mapText = built.contextMap
        assertEquals("The Old Mill", opened.pack.name)
        assertEquals(DiceSystem.D20, opened.pack.dice)
        assertEquals(SkinId.TavernTable, opened.pack.skin)
        assertEquals(listOf("Mill Rat"), opened.pack.creatures.map { it.name })
        assertEquals(2, opened.pack.encounters.single().creatures.values.sum())
        // The zip reopens the same, with the context map inside; the stray picture line is gone.
        val again = StoryZip.open(File(dir, "game/story-from-book.zip"))
        assertEquals("The Old Mill", again.pack.name)
        assertTrue("![" !in again.markdown)
        assertEquals(mapText.trim(), again.contextMap!!.trim())
        // The map checks against the story with the game's maps added, as the app does.
        val withMaps = opened.pack.copy(pictures = listOf(StoryPicture("Valley map", "game/Valley-map.jpg")))
        val read = ContextMapMarkdown.read(mapText, withMaps)
        assertEquals(2, read.scenes.size)
        dir.deleteRecursively()
    }

    @Test fun readsTheBooksPicturesPart() {
        val text = reply() + "\n${PrepReply.PICTURES_MARK}\n- Map: Valley of the mill: page 4\n- **Picture:** The old mill — page 2\n* Cellar plan (page 9)\nNot a line\n- Map: Valley of the mill: page 5\n"
        val parts = PrepReply.split(text)
        assertEquals(
            listOf(
                PrepReply.BookPicture("Valley of the mill", 4, true),
                PrepReply.BookPicture("The old mill", 2, false),
                PrepReply.BookPicture("Cellar plan", 9, true),
            ),
            parts.pictures,
        )
        // The pictures part doesn't end up in the context map.
        assertTrue(PrepReply.PICTURES_MARK.trim('=', ' ') !in parts.contextMap && "page 4" !in parts.contextMap)
        assertTrue(PrepReply.split(reply()).pictures.isEmpty())
        assertTrue(PrepReply.split(reply() + "\n${PrepReply.PICTURES_MARK}\n").pictures.isEmpty())
    }

    @Test fun cutsTheBooksMapsOutOfThePdf() {
        val dir = Files.createTempDirectory("bookprep").toFile()
        val prep = BookPrep(File(dir, "Prep files"))
        val book = MapIntakeTest.pdf(File(dir, "Book.pdf"), pages = 8, artOn = setOf(3))
        val handed = File(dir, "Valley map.jpg").apply { writeBytes(byteArrayOf(1)) }
        prep.gather(listOf(book, handed), emptyList()) { _, name -> name }
        val added = mutableMapOf<String, java.awt.image.BufferedImage>()
        val got = prep.addBookPictures(
            listOf(
                PrepReply.BookPicture("River map", 3, true),
                PrepReply.BookPicture("Title page", 1, false),
                PrepReply.BookPicture("Valley map", 5, true),  // named like a map the Story Guide handed in: left alone
                PrepReply.BookPicture("Lost map", 30, true),
            ),
        ) { f, name -> added[name] = javax.imageio.ImageIO.read(f); name }
        assertEquals(listOf("River map"), got.maps)
        assertEquals(listOf("Title page"), got.pictures)
        assertEquals(1, got.missed.size)
        assertContains(got.missed.single(), "no page 30")
        // Page 3's map is cut out of the page: about the art's shape (2:1), not the page's.
        val river = added.getValue("River map")
        assertTrue(river.width > river.height * 1.8 && river.width < river.height * 2.2, "${river.width}x${river.height}")
        // Page 1 has no art, so it is drawn whole: the page's shape.
        val title = added.getValue("Title page")
        assertTrue(title.height > title.width)
        dir.deleteRecursively()
    }

    @Test fun takesAShortMapPdfAsMaps() {
        val dir = Files.createTempDirectory("bookprep").toFile()
        val prep = BookPrep(File(dir, "Prep files"))
        val book = MapIntakeTest.pdf(File(dir, "Mill_Book.pdf"), pages = 8, artOn = emptySet())
        val sheet = MapIntakeTest.pdf(File(dir, "Mill_White_Map.pdf"), pages = 1, artOn = setOf(1))
        val added = mutableListOf<String>()
        val g = prep.gather(listOf(book, sheet), emptyList()) { _, name -> added += name; name }
        assertEquals(listOf("Mill_Book.pdf"), g.books)
        assertEquals(listOf("Mill White Map"), g.maps)
        assertEquals(listOf("Mill White Map"), added)
        assertEquals(setOf("Mill_Book.pdf", "Mill White Map.jpg"), prep.folder.list()!!.toSet())
        dir.deleteRecursively()
    }

    @Test fun refusesAStoryFileWithoutALicence() {
        val dir = Files.createTempDirectory("bookprep").toFile()
        val bad = reply().replace("- **Licence:** The Story Guide's own copy, for private play\n", "")
        val e = assertFailsWith<Exception> { BookPrep(dir).build(bad, File(dir, "x.zip"), null) }
        assertContains(e.message!!, "Licence")
        assertTrue(!File(dir, "x.zip").exists())
        dir.deleteRecursively()
    }
}
