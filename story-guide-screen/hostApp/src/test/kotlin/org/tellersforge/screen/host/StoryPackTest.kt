package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertTrue
import org.tellersforge.screen.game.StoryMarkdown

/** The Eggs Over Sunburn test story loads, runs a fight, and works as a zip. */
class StoryPackTest {
    private val folder = listOf("../sample-game/eggs-over-sunburn", "sample-game/eggs-over-sunburn",
        "/home/user/tellersforge/story-guide-screen/sample-game/eggs-over-sunburn").map(::File).first { it.isDirectory }
    private val story = StoryZip.openFolder(folder)
    private val pack = story.pack

    @Test
    fun theTestStoryShipsInsideTheApp() {
        assertNotNull(StoryZip.bundled("eggs-over-sunburn"))
    }

    @Test
    fun everyEncounterNamesCreaturesThatExist() {
        assertEquals(3, pack.heroes.size)
        assertEquals(11, pack.creatures.size)
        assertEquals(7, pack.encounters.size)
        pack.encounters.forEach { e -> assertTrue(pack.creaturesFor(e.id).isNotEmpty(), e.name) }
        assertTrue(pack.licence.isNotBlank() && pack.credits.isNotBlank(), "A story pack always carries its licence and credits.")
        val drifter = pack.heroes.first()
        assertEquals(listOf("Life", "Attack", "Parry", "Dodge", "Armour", "Courage", "Ranged Attack", "Luck"), drifter.stats.map { it.name })
        assertEquals(12, drifter.items.first { it.name == "Tabs" }.count)
        assertTrue(drifter.items.first { it.name == "Hard Boiled-ed eggs" }.note.startsWith("Eat: roll d6."))
    }

    @Test
    fun severalOfAKindAreNumbered() {
        assertEquals(listOf("Pit Dogs Handler", "Pit Dog 1", "Pit Dog 2", "Pit Dog 3"), pack.creaturesFor("pit-dogs-and-their-handler").map { it.name })
    }

    @Test
    fun breakfastRaidStartsWithTheCrabFirst() {
        val store = GameStore(Files.createTempDirectory("tf-games").toFile())
        val table = store.table(store.openOrCreate("Eggs Over Sunburn"), pack).apply { addSampleHeroesIfEmpty() }
        table.startEncounter("breakfast-raid-at-the-sulfur-spoon")
        val order = table.view.value.combat!!.fighters.map { it.name }
        // Crab Mutant Courage 14 beats the heroes' 11; the heroes keep their sheet order.
        assertEquals(listOf("Crab Mutant", "The Scout Drifter", "The Scout Sniper", "The Universalist"), order)
    }

    /** The test story's map pictures, for a zip made from it. */
    private fun maps(top: String = "") = File(folder, "pictures").listFiles()!!.map { "${top}pictures/${it.name}" to it.readBytes() }.toTypedArray()

    private fun zip(vararg files: Pair<String, ByteArray>): File {
        val f = Files.createTempFile("story", ".zip").toFile()
        ZipOutputStream(f.outputStream()).use { z -> files.forEach { (n, b) -> z.putNextEntry(ZipEntry(n)); z.write(b); z.closeEntry() } }
        return f
    }

    @Test
    fun aZipWithPicturesInsideATopFolderOpens() {
        val md = File(folder, "story.md").readText().replace("### Crab Mutant\n", "### Crab Mutant\n\n![Crab](pictures/crab.jpg)\n")
        val z = zip("My story/story.md" to md.toByteArray(), "My story/pictures/crab.jpg" to byteArrayOf(1, 2, 3), *maps("My story/"))
        val s = StoryZip.open(z)
        assertEquals("Eggs Over Sunburn", s.pack.name)
        assertEquals(listOf<Byte>(1, 2, 3), s.picture("creature:crab-mutant")!!.toList())
        z.delete()
    }

    @Test
    fun aMissingPictureOrLicenceIsExplainedPlainly() {
        val md = File(folder, "story.md").readText()
        val noPic = zip("story.md" to md.replace("### Roach\n", "### Roach\n![R](pictures/roach.png)\n").toByteArray())
        assertTrue(assertFailsWith<StoryMarkdown.StoryProblem> { StoryZip.open(noPic) }.message!!.contains("pictures/roach.png"))
        val noLicence = zip("story.md" to md.lines().filterNot { it.startsWith("- **Licence:**") }.joinToString("\n").toByteArray())
        assertTrue(assertFailsWith<StoryMarkdown.StoryProblem> { StoryZip.open(noLicence) }.message!!.contains("Licence"))
        val notZip = Files.createTempFile("bad", ".zip").toFile().apply { writeText("hello") }
        assertFailsWith<StoryMarkdown.StoryProblem> { StoryZip.open(notZip) }
        listOf(noPic, noLicence, notZip).forEach { it.delete() }
    }

    @Test
    fun theStoryZipIsKeptWithTheGame() {
        val store = GameStore(Files.createTempDirectory("tf-games").toFile())
        val card = store.openOrCreate("Test")
        val z = zip("story.md" to File(folder, "story.md").readBytes(), *maps())
        store.useStory(card, z, null)
        assertTrue(store.storyFile(card).isFile)
        z.delete()
    }

    @Test
    fun anOlderSaveWithOldHeroIdsGetsNoDuplicates() {
        val store = GameStore(Files.createTempDirectory("tf-games").toFile())
        val table = store.table(store.openOrCreate("Old save"), pack)
        // Heroes as the older JSON test pack named them.
        listOf("scout-drifter" to "The Scout Drifter", "universalist" to "The Universalist").forEach { (id, name) ->
            table.addHero(pack.heroes.first { it.name == name }.copy(id = id))
        }
        assertEquals(listOf("The Scout Sniper"), pack.heroesMissingFrom(table.view.value.heroes).map { it.name })
        assertEquals(1, table.addStoryHeroes())
        assertEquals(0, table.addStoryHeroes())
        assertEquals(3, table.view.value.heroes.size)
    }
}
