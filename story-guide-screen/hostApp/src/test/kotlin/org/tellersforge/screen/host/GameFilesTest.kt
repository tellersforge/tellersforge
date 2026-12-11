package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Stat

/** Games work like files: save, open, clear. */
class GameFilesTest {
    private val dir = Files.createTempDirectory("tf-files").toFile()
    private val store = GameStore(File(dir, "games"))
    private val files = GameFiles(store, File(dir, "Documents/Teller's Forge"))

    private fun hero(id: String) = Hero(id, id.replaceFirstChar { it.uppercase() }, listOf(Stat("Life", 10, 10), Stat("Courage", 9, 9)))

    @Test
    fun oldBackupsAreCopiedToTheStandardPlaceAndListedNewestFirst() {
        val old = File(dir, "backups").apply { mkdirs() }
        File(old, "A-1.tfgame").apply { writeText("a"); setLastModified(1_000_000L) }
        File(old, "B-2.tfgame").apply { writeText("b"); setLastModified(2_000_000L) }
        assertEquals(2, files.moveOldBackups())
        assertEquals(0, files.moveOldBackups(), "copied once")
        assertTrue(File(old, "A-1.tfgame").isFile, "the old ones stay")
        assertEquals(listOf("B-2.tfgame", "A-1.tfgame"), files.recentBackups().map { it.name })
        assertEquals(File(dir, "Documents/Teller's Forge/Games"), files.saves)
    }

    @Test
    fun saveOpenAndClear() {
        val card = store.newGame("Mill")
        store.table(card).addHero(hero("wren"))
        File(store.storyFile(card).parentFile, "Prep files/book.pdf").apply { parentFile.mkdirs(); writeText("big") }
        assertTrue(files.unsaved(card))
        val saved = files.save(card, File(dir, "My games/Mill"))
        assertEquals("Mill.tfgame", saved.name)
        assertEquals(saved.absolutePath, files.path(card)!!.absolutePath)
        // The prep folder goes in the file too.
        assertTrue(java.util.zip.ZipFile(saved).use { z -> z.entries().toList().any { it.name.startsWith("Prep files") } })

        // Changed after saving, then opened from the file again: back to the saved state, the working copy backed up.
        Thread.sleep(20)
        store.table(card).addHero(hero("ash"))
        assertTrue(files.unsaved(card))
        val opened = files.open(saved)
        assertEquals(card.gameId, opened.gameId)
        assertEquals(listOf("wren"), store.table(opened).view.value.heroes.map { it.id })
        assertEquals(1, files.backups.listFiles()!!.size)
        assertEquals(card.gameId, store.current("x").gameId)

        // Clear: a blank slate, but the same game (name, join code) and a backup first.
        files.clear(opened)
        assertTrue(store.table(opened).view.value.heroes.isEmpty())
        assertEquals("Mill", store.all().single().name)
        assertEquals(2, files.backups.listFiles()!!.size)
        // A backup is not the game's own file.
        assertEquals(saved.absolutePath, files.path(opened)?.absolutePath ?: saved.absolutePath)
        dir.deleteRecursively()
    }

    @Test
    fun aFileThatIsntAGameIsSaidPlainly() {
        val bad = File(dir, "x.tfgame").apply { writeText("nope") }
        assertContains(assertFailsWith<IllegalArgumentException> { files.open(bad) }.message!!, "x.tfgame")
        dir.deleteRecursively()
    }
}
