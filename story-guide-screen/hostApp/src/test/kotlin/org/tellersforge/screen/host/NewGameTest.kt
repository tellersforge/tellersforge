package org.tellersforge.screen.host

import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

/** The Story Guide starts a new game, or opens another, and the app remembers which one is open. */
class NewGameTest {
    @Test
    fun newGamesBecomeTheCurrentOne() {
        val dir = Files.createTempDirectory("tf-games").toFile()
        val store = GameStore(dir)
        val sample = store.current("Eggs Over Sunburn")
        assertEquals("Eggs Over Sunburn", sample.name)
        assertEquals(sample.gameId, store.current("Eggs Over Sunburn").gameId)
        val fresh = store.newGame("  Night at the Mill ")
        assertEquals("Night at the Mill", fresh.name)
        assertEquals(fresh.gameId, GameStore(dir).current("Eggs Over Sunburn").gameId)
        assertContains(assertFailsWith<IllegalArgumentException> { store.newGame("night at the mill") }.message!!, "already")
        assertFailsWith<IllegalArgumentException> { store.newGame(" ") }
        store.setCurrent(sample)
        assertEquals(sample.gameId, store.current("x").gameId)
        assertEquals(listOf("Eggs Over Sunburn", "Night at the Mill"), store.all().map { it.name })
        dir.deleteRecursively()
    }

    @Test
    fun aPdfSavedAsAPictureIsMended() {
        val dir = Files.createTempDirectory("tf-mend").toFile()
        val table = HostTable(java.io.File(dir, "game-state.json"))
        val pdf = MapIntakeTest.pdf(java.io.File(dir, "Player_Map.pdf"), 3, setOf(1, 2, 3))
        // What the older version did: the PDF copied in under a .jpg name.
        val key = table.addMap(pdf, "Player Map")
        assertEquals("game/Player-Map.jpg", key)
        // It was open in the editor and on the Table.
        table.editMap(org.tellersforge.screen.game.MapPick(key, "Player Map"))
        table.showMapOnTable()
        assertEquals(listOf("Player Map"), table.repairPdfMaps())
        assertEquals(listOf("Player Map, page 1", "Player Map, page 2", "Player Map, page 3"), table.view.value.addedMaps.map { it.name })
        table.view.value.addedMaps.forEach { m ->
            val f = java.io.File(table.mapsFolder, m.key.removePrefix("game/"))
            kotlin.test.assertNotNull(javax.imageio.ImageIO.read(f), m.name)
        }
        assertEquals(emptyList(), table.repairPdfMaps())
        // The editor and the Table moved to page 1.
        val first = table.view.value.addedMaps.first().key
        assertEquals(first, table.view.value.mapEdit?.key)
        assertEquals(first, table.tableShow().picture)
        dir.deleteRecursively()
    }

    @Test
    fun storyCreaturesFindTheClosestBestiaryPicture() {
        fun c(id: String, name: String) = org.tellersforge.screen.game.Creature(id, name, emptyList(), "", "wiki/Images/$id.jpg")
        val bestiary = listOf(
            c("giant-crab", "Giant crab"), c("coconut-crab", "Coconut crab"), c("mutant-mongrel-hound", "Mutant mongrel hound"),
            c("giant-bison", "Giant bison"), c("american-bison", "American bison"), c("giant-irradiated-roach", "Giant irradiated roach"),
            c("robot-hound", "Robot hound"), c("sentry-robot", "Sentry robot"), c("bearded-drake", "Bearded drake"),
        )
        val guess = { name: String -> org.tellersforge.screen.game.Bestiary.guessPicture(name, bestiary).removePrefix("wiki/Images/").removeSuffix(".jpg") }
        assertEquals("giant-crab", guess("Crab Mutant"))
        assertEquals("giant-crab", guess("Cooked Crab Mutant"))
        assertEquals("giant-bison", guess("Bi-son"))
        assertEquals("giant-irradiated-roach", guess("Roach Swarm"))
        kotlin.test.assertTrue("robot" in guess("Defense Bot"))
        assertEquals("", guess("Mongo Rider"))
        val withPit = bestiary + c("buried-pit-maw", "Buried pit maw") + c("feral-dog", "Feral dog")
        assertEquals("wiki/Images/feral-dog.jpg", org.tellersforge.screen.game.Bestiary.guessPicture("Pit Dog", withPit))
        assertEquals("", org.tellersforge.screen.game.Bestiary.guessPicture("Pit Dog", bestiary + c("buried-pit-maw", "Buried pit maw")))
    }

    @Test
    fun aFightStartedBeforeThePicturesWereFoundShowsThemNow() {
        val dir = Files.createTempDirectory("tf-fight").toFile()
        val drake = org.tellersforge.screen.game.Creature("bearded-drake", "Bearded Drake", listOf(org.tellersforge.screen.game.Stat("Life", 30, 30), org.tellersforge.screen.game.Stat("Courage", 14, 14)))
        val enc = org.tellersforge.screen.game.Encounter("nest", "Nest", "", mapOf("bearded-drake" to 2))
        val bare = org.tellersforge.screen.game.StoryPack("S", "l", "c", emptyList(), listOf(drake), listOf(enc))
        val table = HostTable(java.io.File(dir, "game-state.json"), bare)
        table.addHero(org.tellersforge.screen.game.Hero("wren", "Wren", listOf(org.tellersforge.screen.game.Stat("Life", 12, 12), org.tellersforge.screen.game.Stat("Courage", 10, 10))))
        table.startEncounter("nest")
        assertEquals(null, table.tableFor(1, "G").table!!.spotlightPicture)
        // The story now knows the drake's picture: the fight already on picks it up.
        table.useStory(bare.copy(creatures = listOf(drake.copy(picture = "wiki/Images/BE-039-bestiary-bearded-drake.jpg"))))
        assertEquals("wiki/Images/BE-039-bestiary-bearded-drake.jpg", table.tableFor(1, "G").table!!.spotlightPicture)
        kotlin.test.assertTrue("wiki/Images/BE-039-bestiary-bearded-drake.jpg" in table.picturesInPlay())
        dir.deleteRecursively()
    }
}
