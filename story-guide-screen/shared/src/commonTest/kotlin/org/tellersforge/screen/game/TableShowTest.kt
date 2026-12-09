package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json

/** What the Story Guide puts on the Table screen: place, situation and a map or scenery picture. */
class TableShowTest {
    private fun hero() = Hero("wren", "Wren", listOf(Stat("Life", 12, 12), Stat("Courage", 10, 10)))
    private fun crab() = Creature("crab", "Crab Mutant", listOf(Stat("Life", 21, 21), Stat("Courage", 14, 14)), picture = "story/pictures/crab.jpg")

    @Test
    fun nothingReachesTheTableUntilTheStoryGuidePutsItThere() {
        val view = Game().apply { addHero(hero()) }.tableView("Eggs Over Sunburn")
        assertEquals("", view.place)
        assertEquals("", view.situation)
        assertNull(view.picture)
        assertTrue(Game().picturesInPlay().isEmpty())
    }

    @Test
    fun placeSituationAndPictureShowOutsideAFight() {
        val game = Game().apply {
            tableShow = TableShow("Sunburn Springs", "Morning. Smoke over the diner.", "story/pictures/map.jpg", "Local map")
        }
        val view = game.tableView("Eggs Over Sunburn")
        assertEquals("Sunburn Springs", view.place)
        assertEquals("Morning. Smoke over the diner.", view.situation)
        assertEquals("story/pictures/map.jpg", view.picture)
        assertEquals("Local map", view.pictureCaption)
        assertNull(view.round)
        // The Table may fetch the shown picture, and nothing else.
        assertEquals(setOf("story/pictures/map.jpg"), game.picturesInPlay())
    }

    @Test
    fun inAFightTheEnemyInTheSpotlightTakesThePicturesPlaceButTheWordsStay() {
        val game = Game().apply {
            addHero(hero())
            tableShow = TableShow("Sunburn Springs", "The crabs attack.", "story/pictures/map.jpg", "Local map")
            startCombat(listOf("wren"), listOf(crab()))
        }
        val view = game.tableView("Eggs Over Sunburn")
        assertEquals(1, view.round)
        assertEquals("Sunburn Springs", view.place)
        assertEquals("The crabs attack.", view.situation)
        assertEquals("story/pictures/crab.jpg", view.picture)
        assertEquals("Crab Mutant", view.pictureCaption)
        // Heroes' health never shows on the Table.
        assertNull(view.fighters.first { it.side == Side.HEROES }.health)
    }

    @Test
    fun theHostsFilePathNeverLeavesTheHost() {
        val game = Game().apply { tableShow = TableShow(picture = "shown/1.jpg", pictureName = "Map", pictureFile = "C:/Users/someone/map.jpg") }
        val sent = Json.encodeToString(TableView.serializer(), game.tableView("Game"))
        assertTrue("someone" !in sent, sent)
        assertTrue("shown/1.jpg" in sent)
    }

    @Test
    fun whatIsOnTheTableIsSavedWithTheGame() {
        val show = TableShow("Geyser Basins", "Steam everywhere.")
        val again = Game(Game().apply { tableShow = show }.save())
        assertEquals(show, again.tableShow)
    }

    @Test
    fun aStorysPicturesSectionListsMapsAndScenery() {
        val pack = StoryMarkdown.read(
            """
            # Test
            - **Licence:** CC BY 4.0
            - **Credits:** Test.

            ## Encounters

            ## Pictures
            ### World map
            ![World map](pictures/world.jpg)
            ### No picture here
            - just words
            """.trimIndent(),
        )
        assertEquals(listOf(StoryPicture("World map", "story/pictures/world.jpg")), pack.pack.pictures)
        assertEquals("pictures/world.jpg", pack.pictures["picture:world-map"])
    }
}
