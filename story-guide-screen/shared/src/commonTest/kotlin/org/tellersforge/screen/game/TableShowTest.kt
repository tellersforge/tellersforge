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
        // A picture that isn't a map shows over the map, in the overlay.
        assertNull(view.picture)
        assertEquals("story/pictures/map.jpg", view.overlayPicture)
        assertEquals("Local map", view.overlayName)
        assertNull(view.round)
        // The Table may fetch the shown picture, and nothing else.
        assertEquals(setOf("story/pictures/map.jpg"), game.picturesInPlay())
    }

    @Test
    fun inAFightTheBattleWindowShowsTheEnemyAndThePictureStays() {
        val game = Game().apply {
            addHero(hero())
            tableShow = TableShow("Sunburn Springs", "The crabs attack.", "story/pictures/map.jpg", "Local map")
            startCombat(listOf("wren"), listOf(crab()))
        }
        val view = game.tableView("Eggs Over Sunburn")
        assertEquals(1, view.round)
        assertEquals("Sunburn Springs", view.place)
        assertEquals("The crabs attack.", view.situation)
        assertEquals("story/pictures/map.jpg", view.overlayPicture)
        val battle = view.activeBattle!!
        assertEquals("story/pictures/crab.jpg", battle.fighters.first { it.side == Side.ENEMIES }.picture)
        assertTrue(battle.action.endsWith("'s turn"), battle.action)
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
    fun anOldGamesSceneryPictureMovesOverTheMap() {
        val old = GameSave(tableShow = TableShow(picture = "story/pictures/diner.jpg", pictureName = "Diner"))
        val show = Game(old).tableShow
        assertNull(show.picture)
        assertEquals("story/pictures/diner.jpg", show.overlay)
        assertEquals("Diner", show.overlayName)
    }

    @Test
    fun eachBattleGroupGetsAWindowAndTheTurnPicksTheActiveOne() {
        val game = Game().apply {
            addHero(hero())
            addHero(Hero("bo", "Bo", listOf(Stat("Life", 12, 12), Stat("Courage", 3, 3))))
            startCombat(listOf("wren", "bo"), listOf(crab()))
        }
        val c = game.combat!!
        game.updateCombat { it.setGroup("hero:wren", "Diner").setGroup("creature:crab", "Diner").setGroup("hero:bo", "Road") }
        var view = game.tableView("G")
        assertEquals(listOf("Diner", "Road"), view.battles.map { it.name })
        assertEquals(listOf("Crab Mutant", "Wren"), view.battles[0].fighters.map { it.name }.sorted())
        // Crab (Courage 14) goes first: its window is in front.
        assertEquals("Diner", view.activeBattle!!.name)
        assertEquals("Waiting", view.battles[1].action)
        game.updateCombat { it.copy(turn = it.fighters.indexOfFirst { f -> f.id == "hero:bo" }) }
        view = game.tableView("G")
        assertEquals("Road", view.activeBattle!!.name)
        // Linked groups can reach each other, so they share one window.
        game.updateCombat { it.setLink("Diner", "Road", true) }
        assertEquals(1, game.tableView("G").battles.size)
        assertTrue(c.fighters.isNotEmpty())
    }

    @Test
    fun heroesHaveAPlaceAndAProximityGroupThatFollowTheFight() {
        val game = Game().apply {
            addHero(hero())
            addHero(Hero("bo", "Bo", listOf(Stat("Life", 12, 12), Stat("Courage", 3, 3))))
            tableShow = TableShow(place = "Sunburn Springs")
        }
        // The place follows the party until the Story Guide types one.
        assertEquals("Sunburn Springs", game.placeOf(game.hero("wren")!!))
        game.setHeroLocation("wren", "Diner roof")
        assertEquals("Diner roof", game.placeOf(game.hero("wren")!!))
        game.setHeroLocation("wren", "")
        assertEquals("Sunburn Springs", game.placeOf(game.hero("wren")!!))
        // Everyone starts in group 1, together.
        assertEquals(1, game.hero("bo")!!.group)
        assertEquals(listOf("Bo" to "hero"), game.nearby("wren"))
        // A fight puts each hero in their group; creatures meet the biggest group.
        game.setHeroGroup("bo", 2)
        game.startCombat(listOf("wren", "bo"), listOf(crab()))
        assertEquals("Group 1", game.combat!!.fighter("creature:crab")!!.group)
        assertEquals("Group 2", game.combat!!.fighter("hero:bo")!!.group)
        assertEquals(listOf("Crab Mutant" to "creature"), game.nearby("wren"))
        assertEquals(emptyList(), game.nearby("bo"))
        // Moving Bo's fighter in the fight moves Bo's group too.
        game.updateCombat { it.setGroup("hero:bo", "Group 1") }
        assertEquals(1, game.hero("bo")!!.group)
        // And the Story Guide's dropdown moves the fighter.
        game.setHeroGroup("wren", 3)
        assertEquals("Group 3", game.combat!!.fighter("hero:wren")!!.group)
    }

    @Test
    fun placingThePartyReachesTheTableEvenWithLiveOff() {
        val game = Game().apply {
            addHero(hero())
            mapEdit = MapPick("story/pictures/map.jpg", "Map")
            showMapOnTable("story/pictures/map.jpg")
        }
        assertNull(game.tableView("G").party)
        val version = game.tableShow.mapVersion
        game.updateMapDraft { it.copy(marker = MapSpot(0.3f, 0.6f)) }
        val view = game.tableView("G")
        assertEquals(0.3f, view.party!!.x, 0.001f)
        assertEquals(listOf("Wren"), view.dots)
        // Only the marker went: no new painting of the map (the fog stays as sent).
        assertEquals(version, game.tableShow.mapVersion)
    }

    @Test
    fun theMapGoesUpByItselfAndThePlaceFollowsTheAiScene() {
        val game = Game().apply { addHero(hero()); tableShow = TableShow(place = "Old place") }
        game.sceneName = { "Geyser Basins" }
        assertEquals("Geyser Basins", game.placeOf(game.hero("wren")!!))
        game.maps["story/pictures/map.jpg"] = MapState(marker = MapSpot(0.5f, 0.5f))
        game.putMapOnTable(MapPick("story/pictures/map.jpg", "Region map"))
        val view = game.tableView("G")
        assertEquals("map/${game.tableShow.mapVersion}.jpg", view.scenePicture)
        assertEquals(0.5f, view.party!!.x, 0.001f)
    }

    @Test
    fun arrivingOnAFoggedMapUncoversTheSpotOnce() {
        val m = MapState().uncoverAround(0.6f, 0.3f)
        assertEquals(listOf(0.6f, 0.3f), m.strokes.single().points)
        assertEquals(1, m.uncoverAround(0.6f, 0.3f).strokes.size)
        assertEquals(2, m.uncoverAround(0.4f, 0.5f).strokes.size)
        assertEquals(2, m.uncoverAround(0.4f, 0.5f).uncoverAround(0.6f, 0.3f).strokes.size)
    }

    @Test
    fun aSecondArrivalOnTheSameMapOpensItsPatchOnTheTableWithLiveOff() {
        val game = Game().apply {
            maps["story/pictures/map.jpg"] = MapState().uncoverAround(0.6f, 0.3f)
            putMapOnTable(MapPick("story/pictures/map.jpg", "Map"))
        }
        val version = game.tableShow.mapVersion
        game.updateMap("story/pictures/map.jpg") { it.copy(marker = MapSpot(0.4f, 0.5f)).uncoverAround(0.4f, 0.5f) }
        game.uncoverOnTable(0.4f, 0.5f)
        assertEquals(2, game.tableShow.tableMap!!.strokes.size)
        assertEquals(version + 1, game.tableShow.mapVersion)
        game.uncoverOnTable(0.4f, 0.5f)
        assertEquals(version + 1, game.tableShow.mapVersion)
    }

    @Test
    fun aZoomedInTableFollowsThePartyOffTheEdge() {
        val game = Game().apply {
            maps["m"] = MapState(fog = false, marker = MapSpot(0.5f, 0.5f), zoom = 4f)
            putMapOnTable(MapPick("m", "Map"))
        }
        game.updateMap("m") { it.copy(marker = MapSpot(0.9f, 0.1f)) }
        val t = game.tableShow.tableMap!!
        assertEquals(0.9f, t.centerX, 0.001f)
        assertEquals(0.1f, t.centerY, 0.001f)
        assertTrue(game.tableView("G").party != null)
    }

    @Test
    fun aMapGoingUpClearsThePictureOverItAndANewSceneClearsATypedPlace() {
        val game = Game().apply {
            addHero(hero())
            tableShow = TableShow(place = "Sunburn Springs", overlay = "story/pictures/page1.jpg", overlayName = "Page 1")
            maps["story/pictures/map.jpg"] = MapState(marker = MapSpot(0.5f, 0.5f))
        }
        game.sceneName = { "Geyser Basins" }
        game.putMapOnTable(MapPick("story/pictures/map.jpg", "Region map"))
        val view = game.tableView("G")
        assertNull(view.overlayPicture)
        assertEquals(listOf("Wren"), view.dots)
        assertEquals("Sunburn Springs", view.place)
        game.sceneChanged()
        assertEquals("Geyser Basins", game.tableView("G").place)
    }

    @Test
    fun thePartySpotIsWhereTheMarkerSitsInWhatTheTableSees() {
        val map = MapState(fog = false, marker = MapSpot(0.75f, 0.25f), zoom = 2f, centerX = 0.75f, centerY = 0.25f)
        val game = Game().apply { tableShow = TableShow(picture = "story/pictures/map.jpg", pictureName = "Map", tableMap = map, mapId = "m") }
        game.addHero(hero())
        game.pickedHero = "wren"
        val seen = game.tableView("G")
        assertEquals(listOf("Wren"), seen.dots)
        assertEquals("Wren", seen.pickedDot)
        assertEquals("", seen.pickedPlace)
        game.setHeroLocation("wren", "The old mill")
        assertEquals("The old mill", game.tableView("G").pickedPlace)
        val spot = seen.party!!
        assertEquals(0.5f, spot.x, 0.001f)
        assertEquals(0.5f, spot.y, 0.001f)
        // A marker outside the part the Table sees gives no spot.
        game.tableShow = game.tableShow.copy(tableMap = map.copy(centerX = 0.25f, centerY = 0.75f))
        assertNull(game.tableView("G").party)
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
