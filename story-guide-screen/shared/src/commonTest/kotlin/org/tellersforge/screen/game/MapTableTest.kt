package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json

/** Maps with hidden areas: nothing reaches the Table until the Story Guide sends it, and never the map itself. */
class MapTableTest {
    private val region = MapPick("story/pictures/test-region-map.jpg", "Test region map")
    private val town = MapPick("story/pictures/test-town-map.jpg", "Test town map")
    private fun uncover(x: Float, y: Float) = FogStroke(radius = 0.05f, points = listOf(x, y))

    @Test
    fun editingAMapShowsNothingOnTheTable() {
        val game = Game().apply {
            mapEdit = region
            updateMapDraft { it.withStroke(uncover(0.5f, 0.5f)).copy(marker = MapSpot(0.5f, 0.5f)) }
        }
        assertNull(game.tableView("Eggs").picture)
        assertTrue(game.picturesInPlay().isEmpty())
        assertEquals(1, game.mapDraft()!!.strokes.size)
    }

    @Test
    fun sendingPutsThePaintedMapOnTheTableNotThePicture() {
        val game = Game().apply {
            mapEdit = region
            updateMapDraft { it.withStroke(uncover(0.5f, 0.5f)) }
            showMapOnTable(region.key)
        }
        val key = game.tableView("Eggs").picture!!
        assertTrue(key.startsWith("map/"))
        assertEquals("Test region map", game.tableView("Eggs").pictureCaption)
        // The Table may fetch the painted map, never the map picture with its hidden parts.
        assertEquals(setOf(key), game.picturesInPlay())
        assertFalse(region.key in game.picturesInPlay())
    }

    @Test
    fun changesWaitForUpdateUnlessLiveIsOn() {
        val game = Game().apply { mapEdit = region; showMapOnTable(region.key) }
        val before = game.tableView("Eggs").picture
        game.updateMapDraft { it.withStroke(uncover(0.2f, 0.2f)) }
        assertEquals(before, game.tableView("Eggs").picture)
        assertTrue(game.tableShow.tableMap!!.strokes.isEmpty())
        game.mapLive = true
        game.updateMapDraft { it.withStroke(uncover(0.3f, 0.3f)) }
        assertNotEquals(before, game.tableView("Eggs").picture)
        assertEquals(2, game.tableShow.tableMap!!.strokes.size)
    }

    @Test
    fun liveDoesNotTouchTheTableWhileEditingAnotherMap() {
        val game = Game().apply { mapLive = true; mapEdit = region; showMapOnTable(region.key); mapEdit = town }
        game.updateMapDraft { it.withStroke(uncover(0.3f, 0.3f)) }
        assertTrue(game.tableShow.tableMap!!.strokes.isEmpty())
        assertEquals(region.id, game.tableShow.mapId)
    }

    @Test
    fun eachMapKeepsWhatWasExploredAndItIsSaved() {
        val game = Game().apply {
            mapEdit = region; updateMapDraft { it.withStroke(uncover(0.1f, 0.1f)) }
            mapEdit = town; updateMapDraft { it.copy(marker = MapSpot(0.4f, 0.6f)) }
        }
        val json = Json.encodeToString(GameSave.serializer(), game.save())
        val back = Game(Json.decodeFromString(GameSave.serializer(), json))
        assertEquals(MapSpot(0.4f, 0.6f), back.mapDraft()!!.marker)
        back.mapEdit = region
        assertEquals(1, back.mapDraft()!!.strokes.size)
    }

    @Test
    fun takingTheMapOffClearsTheTable() {
        val game = Game().apply { mapEdit = region; showMapOnTable(region.key); takeMapOffTable() }
        assertNull(game.tableView("Eggs").picture)
    }

    @Test
    fun theTableViewStaysInsideTheMap() {
        val zoomed = MapState().zoomedBy(4f).centeredOn(0.99f, 0.01f)
        val (left, top, w, h) = zoomed.view()
        assertEquals(0.25f, w)
        assertEquals(0.25f, h)
        assertEquals(0.75f, left)
        assertEquals(0f, top)
        assertEquals(MapState.MAX_ZOOM, MapState().zoomedBy(100000f).zoom)
        assertEquals(MapState.MIN_ZOOM, MapState().zoomedBy(0.01f).zoom)
    }

    @Test
    fun undoTakesOffTheLastStroke() {
        val m = MapState().withStroke(uncover(0.1f, 0.1f)).withStroke(uncover(0.2f, 0.2f)).undo()
        assertEquals(listOf(0.1f, 0.1f), m.strokes.single().points)
    }

    @Test
    fun theTableCanShowWhatTheStoryGuideSees() {
        val v = MapState().showing(0.30f, 0.40f, 0.10f, 0.05f).view()
        assertEquals(10f, MapState().showing(0.30f, 0.40f, 0.10f, 0.05f).zoom, 0.01f)
        assertEquals(0.30f, v[0], 0.001f)
        assertEquals(0.375f, v[1], 0.001f)
        assertEquals(MapState.MAX_ZOOM, MapState().showing(0.5f, 0.5f, 0.00001f, 0.00001f).zoom)
        assertEquals(1f, MapState().showing(0f, 0f, 1f, 1f).zoom)
    }

    @Test
    fun aZoomedTableSeesAWideScreenShapedPartOfATallMap() {
        // A tall map (height 1.3 x width) zoomed 10x: a tenth of its width, and a screen-shaped height.
        val v = MapState(zoom = 10f, centerX = 0.5f, centerY = 0.5f, shape = 1.3f).view()
        assertEquals(0.1f, v[2], 0.0001f)
        assertEquals(0.1f * MapState.SCREEN / 1.3f, v[3], 0.0001f)
        // In map units it's as wide as a screen: width x 1 / (height x 1.3) = 16 / 9.
        assertEquals(16f / 9f, v[2] / (v[3] * 1.3f), 0.001f)
        // The whole map shows whole.
        assertEquals(listOf(0f, 0f, 1f, 1f), MapState(shape = 1.3f).view())
    }
}
