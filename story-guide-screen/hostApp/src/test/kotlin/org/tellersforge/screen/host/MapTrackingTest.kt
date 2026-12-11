package org.tellersforge.screen.host

import java.nio.file.Files
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.tellersforge.screen.ai.ContextMapMarkdown

import org.tellersforge.screen.game.MapPick
import org.tellersforge.screen.game.MapState
import org.tellersforge.screen.game.MapSpot
import org.tellersforge.screen.game.StoryMarkdown

/** The big AI marks where each place is on the story's maps during prep; live play follows the party with them. */
class MapTrackingTest {
    private val dir = Files.createTempDirectory("tf-track").toFile()
    private val story = StoryZip.bundled("eggs-over-sunburn")!!
    private val store = GameStore(dir)
    private val card = store.openOrCreate("Tracking")
    private val table = store.table(card, story.pack).apply { addSampleHeroesIfEmpty() }
    private val quiet = object : LocalModel { override fun chat(system: String, user: String, json: Boolean) = "{}" }
    private val desk = AiDesk(store.aiNotesFile(card), store.contextMapFile(card), table, { card.name }, { story }, quiet, { 1L }, Random(1))
    private val region = story.pack.pictures.first { it.name == "Test region map" }

    @Test
    fun theTestContextMapPutsEveryPlaceOnTheRegionMap() {
        val map = assertNotNull(desk.map.value, desk.message.value)
        assertTrue(map.scenes.all { s -> s.spots.single().map == "Test region map" })
        val springs = map.scene("sunburn-springs")!!.spots.single()
        assertEquals(0.28f, springs.x)
        assertEquals(0.68f, springs.y)
    }

    @Test
    fun aBadMapLineIsSaidInPlainWords() {
        val md = "# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** Moon map @ 10, 10\n"
        // A map the story doesn't have: its spot is passed over and the map named, so the rest still works.
        val moon = ContextMapMarkdown.read(md, story.pack)
        assertTrue(moon.scenes.single().spots.isEmpty())
        assertEquals(listOf("Moon map"), moon.missingMaps)
        // Names that differ only in marks still match (file names can't hold commas or apostrophes).
        val loose = ContextMapMarkdown.read("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** test-region map @ 10, 20\n", story.pack)
        assertEquals("Test region map", loose.scenes.single().spots.single().map)
        assertFailsWith<StoryMarkdown.StoryProblem> { ContextMapMarkdown.read("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** somewhere\n", story.pack) }
        // Two maps for one place, joined by ";", with or without % signs.
        val two = ContextMapMarkdown.read("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** test region map @ 10%, 20%; Test town map @ 50, 50\n", story.pack)
        assertEquals(listOf("Test region map", "Test town map"), two.scenes.single().spots.map { it.map })
        // A drawn map still to come (the AI went on in a later reply) is passed over until it is added.
        val later = ContextMapMarkdown.read("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** Test region map @ 10, 20; Camp (drawn) @ 40, 40\n", story.pack)
        assertEquals(listOf("Test region map"), later.scenes.single().spots.map { it.map })
    }

    @Test
    fun closeUpsOnABookMapTheGameOnlyHasAsARedrawStillShow() {
        // A fresh prep import holds only the redrawn "(drawn)" map, but the close-ups still name the book's original.
        val pack = story.pack.copy(pictures = story.pack.pictures.map { if (it.name == "Test region map") it.copy(name = "Test region map (drawn)") else it })
        val md = "# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** Test region map @ 10, 20\n\n## Close-up maps\n\n### Test town map\n- **On:** Test region map @ 20, 50, 10, 8\n"
        val map = ContextMapMarkdown.read(md, pack)
        assertEquals("Test town map", map.insetsOn("Test region map (drawn)").single().map)
        assertEquals("Test region map (drawn)", map.scenes.single().spots.single().map)
        assertTrue(map.missingMaps.isEmpty(), map.missingMaps.toString())
    }

    @Test
    fun aSmallCloseUpInViewDoesntTakeOverBeforeItFillsTheView() {
        // Laptop test, 2026-12-11: zoomed 8x near a town, a smaller close-up beside it took over and the rest went black.
        val town = org.tellersforge.screen.ai.MapInset("Town", "Big", 0.366f, 0.48f, 0.03f, 0.019f)
        val shop = org.tellersforge.screen.ai.MapInset("Shop", "Big", 0.31f, 0.45f, 0.008f, 0.006f)
        fun view(zoom: Float) = MapState(zoom = zoom, centerX = 0.381f, centerY = 0.4895f).view().toFloatArray()
        assertNull(MapPainter.closeUpFor(view(8f), listOf(town, shop)))
        assertEquals(town, MapPainter.closeUpFor(view(40f), listOf(town, shop)))
    }

    @Test
    fun closeUpMapsLayIntoTheBiggerMapAndShowOnAZoomedTable() {
        val md = "# Context map: X\n\n## Scenes\n\n### Camp\n\n## Close-up maps\n\n### Test town map\n- **On:** Test region map @ 20, 50, 10, 8\n\n### Moon map\n- **On:** Test region map @ 1, 1, 5, 5\n"
        val map = ContextMapMarkdown.read(md, story.pack)
        val inset = map.insetsOn("test region map").single()
        assertEquals("Test town map", inset.map)
        assertEquals(0.2f, inset.x, 0.001f)
        assertEquals(0.08f, inset.h, 0.001f)
        assertFailsWith<StoryMarkdown.StoryProblem> { ContextMapMarkdown.read("# Context map: X\n\n## Close-up maps\n\n### Test town map\n- **On:** Test region map\n", story.pack) }
        // On the Table: zoomed out the close-up stays away; zoomed in on its box, it is drawn there.
        val big = java.awt.image.BufferedImage(1000, 1000, java.awt.image.BufferedImage.TYPE_INT_RGB)
        val town = java.awt.image.BufferedImage(100, 80, java.awt.image.BufferedImage.TYPE_INT_RGB).apply { createGraphics().apply { color = java.awt.Color.RED; fillRect(0, 0, 100, 80) } }
        val far = MapPainter.table(big, org.tellersforge.screen.game.MapState(fog = false), 1000, listOf(town to inset))
        assertEquals(0, far.getRGB(250, 540) and 0xFFFFFF)
        val near = MapPainter.table(big, org.tellersforge.screen.game.MapState(fog = false, zoom = 12f, centerX = inset.x + inset.w / 2, centerY = inset.y + inset.h / 2), 1000, listOf(town to inset))
        assertEquals(0xFF0000, near.getRGB(near.width / 2, near.height / 2) and 0xFFFFFF)
        // One layer at a time: around the close-up the bigger map isn't drawn (here: black, not the bigger map's grey).
        big.createGraphics().apply { color = java.awt.Color.GRAY; fillRect(0, 0, 1000, 1000) }
        val alone = MapPainter.table(big, org.tellersforge.screen.game.MapState(fog = false, zoom = 12f, centerX = inset.x + inset.w / 2, centerY = inset.y + inset.h / 2), 1000, listOf(town to inset))
        assertEquals(0, alone.getRGB(2, 2) and 0xFFFFFF)
        // Halfway in, still only the bigger map.
        val half = MapPainter.table(big, org.tellersforge.screen.game.MapState(fog = false, zoom = 3f, centerX = inset.x + inset.w / 2, centerY = inset.y + inset.h / 2), 1000, listOf(town to inset))
        assertEquals(0x808080, half.getRGB(half.width / 2, half.height / 2) and 0xFFFFFF)
        // Zoomed in on a close-up, the Table picture stays full size, so the close-up's detail reaches it.
        assertEquals(1000, maxOf(near.width, near.height))
    }

    @Test
    fun aCloseUpThatIsTheSameMapBlownUpAddsNoDetail() {
        // A bigger map with fine lines; the "close-up" is just its box blown up, the real one has more lines.
        val big = java.awt.image.BufferedImage(800, 800, java.awt.image.BufferedImage.TYPE_INT_RGB).apply {
            createGraphics().apply { color = java.awt.Color.WHITE; fillRect(0, 0, 800, 800); color = java.awt.Color.BLACK; for (i in 0 until 800 step 40) { drawLine(i, 0, i, 800); drawLine(0, i, 800, i) } }
        }
        val box = org.tellersforge.screen.ai.MapInset("Town", "Region", 0.25f, 0.25f, 0.25f, 0.25f)
        val blownUp = java.awt.image.BufferedImage(600, 600, java.awt.image.BufferedImage.TYPE_INT_RGB).apply {
            createGraphics().apply { setRenderingHint(java.awt.RenderingHints.KEY_INTERPOLATION, java.awt.RenderingHints.VALUE_INTERPOLATION_BILINEAR); drawImage(big.getSubimage(200, 200, 200, 200), 0, 0, 600, 600, null) }
        }
        val detailed = java.awt.image.BufferedImage(600, 600, java.awt.image.BufferedImage.TYPE_INT_RGB).apply {
            createGraphics().apply { color = java.awt.Color.WHITE; fillRect(0, 0, 600, 600); color = java.awt.Color.BLACK; for (i in 0 until 600 step 12) { drawLine(i, 0, i, 600); drawLine(0, i, 600, i) }; drawString("Main street", 50, 50) }
        }
        assertTrue(!MapPainter.addsDetail(big, blownUp, box), "the same map blown up adds nothing")
        assertTrue(MapPainter.addsDetail(big, detailed, box), "a map with more on it does")
    }

    @Test
    fun showingAHeroOnTheMapTakesOneClick() {
        val hero = table.view.value.heroes.first().id
        assertNull(table.view.value.tableShow.tableMap)
        // No map on the Table and no AI scene: the story's first map goes up, the party in its middle.
        val note = table.pointOut(hero) { false }
        val save = table.view.value
        assertNotNull(save.tableShow.tableMap)
        assertEquals(story.pack.pictures.first { it.isMap }.key, save.tableShow.mapId)
        assertEquals(MapSpot(0.5f, 0.5f), save.tableShow.tableMap?.marker)
        assertNotNull(note)
        assertEquals(hero, table.pickedHero.value)
        assertTrue(table.tablePreview("G").dots.isNotEmpty())
    }

    @Test
    fun aHeroApartFromThePartyGetsTheirOwnDot() {
        table.followPlaces { desk.placeSpots(it) }
        table.followScene { desk.map.value?.scene(desk.notes.value.sceneId)?.name }
        desk.setScene("sunburn-springs")
        val hero = table.view.value.heroes.first()
        // The AI (or the Story Guide) says the hero is at another place on the map: their dot goes there.
        table.setHeroLocation(hero.id, "Geyser Basins")
        val moved = table.view.value.heroes.first()
        assertEquals(MapSpot(0.5f, 0.58f), moved.spot)
        assertEquals(region.key, moved.spotMap)
        val view = table.tablePreview("G")
        assertEquals(MapSpot(0.5f, 0.58f), view.dotSpots.first())
        assertNull(view.dotSpots.last(), "the others stay with the party")
        // The fog opens around the hero too.
        assertTrue(table.view.value.tableShow.tableMap!!.strokes.any { it.points == listOf(0.5f, 0.58f) })
        // Naming the party's place again brings them back.
        table.setHeroLocation(hero.id, "Sunburn Springs")
        assertEquals("", table.view.value.heroes.first().location)
        assertNull(table.view.value.heroes.first().spot)
        // A place the map doesn't know: no dot of their own.
        table.setHeroLocation(hero.id, "somewhere dark")
        assertNull(table.view.value.heroes.first().spot)
        // Moved by hand on the map.
        table.placeHero(hero.id, 0.2f, 0.3f, null)
        assertEquals(MapSpot(0.2f, 0.3f), table.view.value.heroes.first().spot)
        assertEquals("somewhere dark", table.view.value.heroes.first().location)
        // Put by hand at the party's own place: still apart, with their own dot.
        table.placeHero(hero.id, 0.62f, 0.3f, "Sunburn Springs")
        assertEquals(MapSpot(0.62f, 0.3f), table.view.value.heroes.first().spot)
    }

    @Test
    fun showingAHeroUsesTheAiScenesSpotWhenThereIsOne() {
        val hero = table.view.value.heroes.first().id
        desk.setScene("geyser-basins", moveMarker = false)
        val note = table.pointOut(hero) { desk.markScene() }
        assertNull(note)
        assertEquals(region.key, table.view.value.tableShow.mapId)
        assertEquals(MapSpot(0.5f, 0.58f), table.view.value.tableShow.tableMap?.marker)
    }

    @Test
    fun aMapIsOnlyEverAMapNeverAPictureOverTheTable() {
        table.setTableShow(org.tellersforge.screen.game.TableShow(overlay = region.key, overlayName = region.name))
        table.mendMapOverlay()
        val show = table.view.value.tableShow
        assertNull(show.overlay)
        assertEquals(region.key, show.mapId)
        assertNotNull(show.tableMap)
        // Picking a map puts it up as a map and opens it in the Map panel.
        table.takeMapOffTable()
        table.showMap(MapPick(region.key, region.name))
        assertEquals(region.key, table.view.value.mapEdit?.id)
        assertEquals(region.key, table.view.value.tableShow.mapId)
    }

    @Test
    fun movingTheAiSceneMovesThePartyMarkerAndPutsTheMapOnTheTable() {
        desk.setScene("geyser-basins")
        val save = table.view.value
        assertEquals(region.key, save.mapEdit?.id, "the region map opens in the editor")
        assertEquals(MapSpot(0.5f, 0.58f), save.maps[region.key]?.marker)
        // The map runs itself (Danny, 2026-12-10): the party's map goes up on the Table with the marker.
        assertEquals(region.key, save.tableShow.mapId)
        assertEquals(MapSpot(0.5f, 0.58f), save.tableShow.tableMap?.marker)
        // Travel moves it too.
        desk.travelTo("the-drake-s-nest")
        assertEquals(MapSpot(0.72f, 0.43f), table.view.value.maps[region.key]?.marker)
        assertEquals(MapSpot(0.72f, 0.43f), table.view.value.tableShow.tableMap?.marker, "the Table's dots follow")
    }

    @Test
    fun aPlaceOnSeveralMapsMovesTheMarkerOnEachAndKeepsTheTablesMap() {
        val town = story.pack.pictures.first { it.name == "Test town map" }
        assertTrue(desk.importMap("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** Test region map @ 10, 20; Test town map @ 50, 60\n"), desk.message.value)
        table.showMap(MapPick(town.key, town.name))
        desk.setScene("camp")
        val save = table.view.value
        assertEquals(town.key, save.tableShow.mapId, "the Table keeps the map it shows, since the place is on it")
        assertEquals(MapSpot(0.5f, 0.6f), save.tableShow.tableMap?.marker)
        assertEquals(MapSpot(0.1f, 0.2f), save.maps[region.key]?.marker, "and the other map's marker moved too")
        // An accepted hero move to a place on both maps: the dot shows on the map the Table has up.
        assertTrue(desk.importMap("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** Test region map @ 10, 20; Test town map @ 50, 60\n\n### Ford\n- **Map:** Test region map @ 80, 80; Test town map @ 20, 30\n"), desk.message.value)
        table.followPlaces { desk.placeSpots(it) }
        val hero = table.view.value.heroes.first()
        table.setHeroLocation(hero.id, "Ford")
        val moved = table.view.value.heroes.first()
        assertEquals(town.key, moved.spotMap)
        assertEquals(MapSpot(0.2f, 0.3f), moved.spot)
    }

    @Test
    fun heroesAlreadyWhereThePartyGoesRejoinIt() {
        table.followScene { desk.map.value?.scene(desk.notes.value.sceneId)?.name }
        desk.setScene("sunburn-springs")
        val hero = table.view.value.heroes.first()
        table.setHeroLocation(hero.id, "Geyser Basins")
        assertEquals("Geyser Basins", table.view.value.heroes.first().location)
        desk.setScene("geyser-basins")
        assertEquals("", table.view.value.heroes.first().location, "with the party again")
    }

    @Test
    fun aNamedPartOfAPlacePutsThePartyOnItsOwnSpot() {
        assertTrue(desk.importMap("# Context map: X\n\n## Scenes\n\n### Home\n- **Map:** Test region map @ 50, 50\n\n### Lake\n- **Map:** Test region map @ 40, 40\n- **Area:** West shore = Test region map @ 35.5, 40.25\n- **Area:** Northwest shore = Test region map @ 36, 36\n"), desk.message.value)
        val lake = desk.map.value!!.scene("lake")!!
        assertEquals(listOf("West shore", "Northwest shore"), lake.areas.map { it.name })
        desk.setScene("home")
        // Said at the table: a card for the exact part, and accepting it puts the marker there.
        desk.hear("Everybody heads to the northwest shore of the lake.")
        val card = desk.notes.value.cards.last()
        assertEquals("Northwest shore", card.effect.area, card.toString())
        desk.accept(card.id)
        assertEquals(MapSpot(0.36f, 0.36f), table.view.value.maps[region.key]?.marker)
        assertEquals("Northwest shore", desk.notes.value.area)
        // Moving along the shore, already at the lake: still a card.
        desk.hear("We walk down to the west shore of the lake.")
        assertEquals("West shore", desk.notes.value.cards.last().effect.area)
        // Dropping the party marker on the west shore by hand tells the AI so.
        assertEquals("Lake (West shore)", desk.partyPlaced("Test region map", 0.356f, 0.403f))
        assertEquals("West shore", desk.notes.value.area)
    }

    @Test
    fun theCompassListsThePlacesThatLieThatWay() {
        assertTrue(desk.importMap("# Context map: X\n\n## Scenes\n\n### Home\n- **Map:** Test region map @ 50, 50\n\n### North hill\n- **Map:** Test region map @ 52, 20\n\n### Far north\n- **Map:** Test region map @ 48, 5\n\n### East camp\n- **Map:** Test region map @ 80, 52\n\n### South ford\n- **Map:** Test region map @ 50, 90\n"), desk.message.value)
        val m = desk.map.value!!
        assertEquals(listOf("North hill", "Far north"), m.toward("home", org.tellersforge.screen.ai.Compass.N).map { it.first.name })
        assertEquals(listOf("East camp"), m.toward("home", org.tellersforge.screen.ai.Compass.E).map { it.first.name })
        assertEquals(listOf("South ford"), m.toward("home", org.tellersforge.screen.ai.Compass.S).map { it.first.name })
        assertTrue(m.toward("home", org.tellersforge.screen.ai.Compass.W).isEmpty())
        assertTrue(m.toward("home", org.tellersforge.screen.ai.Compass.NE).isEmpty(), "East camp is east, not north-east")
    }

    @Test
    fun theWalkTakesTheRoadsTimeOrOneWorkedOutFromTheMapsScale() {
        val md = "# Context map: X\n\n## Scenes\n\n### Home\n- **Map:** Test region map @ 50, 50\n- **Leads to:** Hill, Ford\n\n### Hill\n- **Map:** Test region map @ 50, 20\n\n### Ford\n- **Map:** Test region map @ 53, 52\n\n" +
            "## Routes\n\n### Home to Hill\n- **Chance:** 1 in 6\n- **On foot:** about 2 days\n\n## Map scale\n\n- **Test region map:** 20\n"
        assertTrue(desk.importMap(md), desk.message.value)
        val m = desk.map.value!!
        assertEquals("about 2 days", m.footTime("home", "hill"))
        // No road time: 3.6% of the map, a third more for the bends, at a fifth of the map a day: about 2 hours.
        assertEquals("about 2 hours on foot", m.footTime("home", "ford"))
    }

    @Test
    fun withLiveOnTheTableFollowsTheParty() {
        table.editMap(MapPick(region.key, region.name))
        table.showMapOnTable()
        table.setMapLive(true)
        desk.setScene("pit-dogs-camp")
        assertEquals(MapSpot(0.58f, 0.92f), table.view.value.tableShow.tableMap?.marker)
    }

    @Test
    fun placingThePartyNearAPlaceMovesTheAiThere() {
        assertEquals("The Drake's nest", desk.partyPlaced("Test region map", 0.7f, 0.45f))
        assertEquals("the-drake-s-nest", desk.notes.value.sceneId)
        assertNull(desk.partyPlaced("Test region map", 0.05f, 0.05f), "nothing near: the AI's scene stays")
        assertEquals("the-drake-s-nest", desk.notes.value.sceneId)
    }

    @Test
    fun theSmallAiKnowsWhereThePartyIsAndWhatLiesAround() {
        desk.setScene("geyser-basins")
        val context = desk.askAiPacket("Where can we go?")
        assertContains(context, "On the map (Test region map): 50% from the left, 58% from the top.")
        assertContains(context, "Places around (direction, distance): ")
        assertContains(context, "Sunburn Springs: south-west, a fair way")
    }

    @Test
    fun thePrepPacketAsksForMapSpotsAndTheMapsCanBeSaved() {
        val prep = desk.prepPacket()
        assertContains(prep, "- **Map:** <map name> @ <percent from the left>, <percent from the top>")
        assertContains(prep, "I've attached the story's maps as pictures: Test region map, Test town map.")
        val folder = dir.resolve("maps")
        assertEquals(2, saveMaps({ story.file(it.removePrefix("story/")) }, desk.mapPictures(), folder))
        assertTrue(folder.resolve("Test region map.jpg").length() > 1000)
    }

    @Test
    fun aMapAddedToTheGameJoinsTheStorysMapsAndSurvivesARestart() {
        val png = dir.resolve("Wildlands_Player_Map.png").apply { writeBytes(story.file("pictures/test-town-map.jpg")!!) }
        val key = table.addMap(png, "Wildlands Player Map")
        assertTrue(key.startsWith("game/"))
        assertEquals("Wildlands Player Map", table.story.value!!.pictures.first().name)
        val pictures = Pictures(WikiLibrary(null)) { story }.apply { gameMaps = { table.mapsFolder } }
        assertTrue(pictures.bytes(key)!!.isNotEmpty())
        assertNull(pictures.bytes("game/../game-state.json"), "nothing outside the maps folder")
        // The prep packet offers it, and a context map may place scenes on it.
        assertContains(desk.prepPacket(), "Wildlands Player Map")
        val read = ContextMapMarkdown.read("# Context map: X\n\n## Scenes\n\n### Camp\n- **Map:** Wildlands Player Map @ 40, 60\n", table.story.value)
        assertEquals("Wildlands Player Map", read.scenes.single().spots.single().map)
        // Reopening the game (or another story) keeps it.
        val again = store.table(card, story.pack)
        assertEquals("Wildlands Player Map", again.story.value!!.pictures.first().name)
    }
}
