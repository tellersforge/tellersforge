package org.tellersforge.screen.host

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class WikiLibraryTest {
    /** The repo's own wiki, found by walking up from the build folder. */
    private val repoWiki = WikiLibrary.find(setting = null, home = File("/nonexistent"))

    @Test
    fun readsEveryCreatureInTheRepoWiki() {
        val folder = assertNotNull(repoWiki.folder, "No wiki folder found above ${System.getProperty("user.dir")}")
        val pages = assertNotNull(folder.resolve("Bestiary").listFiles { f -> f.name.endsWith(".md") }).size
        assertEquals(pages, repoWiki.creatures.size, "Some Bestiary pages could not be read")
        repoWiki.creatures.forEach { e ->
            val names = e.creature.stats.map { it.name }
            assertTrue("Life" in names && "Attack" in names && "Courage" in names, "${e.creature.id}: $names")
        }
    }

    @Test
    fun searchFindsALandshark() {
        assertEquals("Burrowing landshark", repoWiki.search("burrowing landshark").first().creature.name)
    }

    @Test
    fun wholeWordMatchesComeFirst() {
        // "pit" should find pit creatures before the many "spitting" ones.
        val top = repoWiki.search("pit", limit = 3).map { it.creature.name.lowercase() }
        top.forEach { assertTrue(Regex("""\bpit\b""").containsMatchIn(it), "$top") }
    }

    @Test
    fun theSettingWinsWhenItPointsAtAWiki() {
        val dir = kotlin.io.path.createTempDirectory("wiki").toFile().also { it.resolve("Bestiary").mkdirs() }
        assertEquals(dir, WikiLibrary.find(setting = dir.path, home = File("/nonexistent")).folder)
        dir.deleteRecursively()
    }

    @Test
    fun theInstalledAppsBestiaryIsTheLastChoice() {
        val res = kotlin.io.path.createTempDirectory("res").toFile().also { it.resolve("wiki/Bestiary").mkdirs() }
        val nowhere = kotlin.io.path.createTempDirectory("start").toFile()
        val found = WikiLibrary.find(setting = null, home = File("/nonexistent"), start = nowhere, bundled = res.path).folder
        assertEquals(res.resolve("wiki"), found)
        res.deleteRecursively(); nowhere.deleteRecursively()
    }
}
