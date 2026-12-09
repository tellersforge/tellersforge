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

        val (opened, mapText) = prep.build(reply(), File(dir, "game/story-from-book.zip"), null)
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

    @Test fun refusesAStoryFileWithoutALicence() {
        val dir = Files.createTempDirectory("bookprep").toFile()
        val bad = reply().replace("- **Licence:** The Story Guide's own copy, for private play\n", "")
        val e = assertFailsWith<Exception> { BookPrep(dir).build(bad, File(dir, "x.zip"), null) }
        assertContains(e.message!!, "Licence")
        assertTrue(!File(dir, "x.zip").exists())
        dir.deleteRecursively()
    }
}
