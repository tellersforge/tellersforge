package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json
import org.tellersforge.screen.game.StoryPack

/** The Eggs Over Sunburn test pack loads and runs a fight. */
class StoryPackTest {
    private val pack: StoryPack = run {
        // The checks read the file straight from the sample-game folder.
        val file = listOf("../sample-game/eggs-over-sunburn.json", "sample-game/eggs-over-sunburn.json",
            "/home/user/tellersforge/story-guide-screen/sample-game/eggs-over-sunburn.json").map(::File).first { it.isFile }
        Json { ignoreUnknownKeys = true }.decodeFromString(StoryPack.serializer(), file.readText())
    }

    @Test
    fun everyEncounterNamesCreaturesThatExist() {
        assertEquals(3, pack.heroes.size)
        pack.encounters.forEach { e -> assertTrue(pack.creaturesFor(e.id).isNotEmpty(), e.name) }
        assertTrue(pack.licence.isNotBlank() && pack.credits.isNotBlank(), "A story pack always carries its licence and credits.")
    }

    @Test
    fun severalOfAKindAreNumbered() {
        assertEquals(listOf("Pit Dogs Handler", "Pit Dog 1", "Pit Dog 2", "Pit Dog 3"), pack.creaturesFor("pit-dogs").map { it.name })
    }

    @Test
    fun breakfastRaidStartsWithTheCrabFirst() {
        val store = GameStore(Files.createTempDirectory("tf-games").toFile())
        val table = store.table(store.openOrCreate("Eggs Over Sunburn"), pack).apply { addSampleHeroesIfEmpty() }
        table.startEncounter("breakfast-raid")
        val order = table.view.value.combat!!.fighters.map { it.name }
        // Crab Mutant Courage 14 beats the heroes' 11; the heroes keep their sheet order.
        assertEquals(listOf("Crab Mutant", "The Scout Drifter", "The Scout Sniper", "The Universalist"), order)
    }
}
