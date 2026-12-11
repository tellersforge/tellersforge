package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.Feature
import org.tellersforge.screen.ai.GridRef
import org.tellersforge.screen.ai.MapFeature
import org.tellersforge.screen.ai.MapSheet
import org.tellersforge.screen.ai.ScenePlace
import org.tellersforge.screen.ai.TravelGrid
import org.tellersforge.screen.ai.WalkRoute

/** The map engine (Danny, 2026-12-11): ground decides travel; lakes and rivers can't be walked across. */
class WaterTest {
    private fun p(x: Float, y: Float) = ScenePlace("m", x, y)
    private val pond = MapFeature(Feature.LAKE, listOf(p(0.4f, 0.4f), p(0.6f, 0.4f), p(0.6f, 0.6f), p(0.4f, 0.6f)))
    private fun grid(vararg f: MapFeature, boat: Boolean = false) = TravelGrid(MapSheet("m", f.toList()), 1f, boat = boat)

    @Test
    fun openGroundIsAStraightLine() {
        val w = assertNotNull(grid(pond).way(0.1f, 0.1f, 0.3f, 0.1f))
        assertEquals(2, w.points.size)
        assertEquals(0.2f, w.length, 0.01f)
    }

    @Test
    fun aLakeIsWalkedAroundOrCrossedByBoat() {
        val walk = assertNotNull(grid(pond).way(0.3f, 0.5f, 0.7f, 0.5f))
        assertTrue(walk.points.size > 2)
        assertTrue(walk.length > 0.45f)
        val boat = assertNotNull(grid(pond, boat = true).way(0.3f, 0.5f, 0.7f, 0.5f))
        assertTrue(boat.length < 0.42f)
    }

    @Test
    fun aRiverIsCrossedAtItsBridgeAndOtherwiseNot() {
        val river = MapFeature(Feature.RIVER, listOf(p(0.5f, 0f), p(0.5f, 1f)))
        assertNull(grid(river).way(0.3f, 0.3f, 0.7f, 0.3f))
        val bridge = MapFeature(Feature.BRIDGE, listOf(p(0.5f, 0.8f)))
        val w = assertNotNull(grid(river, bridge).way(0.3f, 0.3f, 0.7f, 0.3f))
        assertTrue(w.points.any { it.y > 0.7f })
    }

    @Test
    fun roadsAreQuickerAndRoughGroundSlower() {
        val open = assertNotNull(grid().way(0.1f, 0.5f, 0.9f, 0.5f))
        val road = assertNotNull(grid(MapFeature(Feature.MAIN_ROAD, listOf(p(0f, 0.5f), p(1f, 0.5f)))).way(0.1f, 0.5f, 0.9f, 0.5f))
        val marsh = assertNotNull(grid(MapFeature(Feature.MARSH, listOf(p(0f, 0.3f), p(1f, 0.3f), p(1f, 0.7f), p(0f, 0.7f)))).way(0.1f, 0.5f, 0.9f, 0.5f))
        assertTrue(road.effort < open.effort * 0.8f)
        assertTrue(marsh.effort > open.effort * 1.5f)
    }

    @Test
    fun aSpotInTheLakeCantBeReachedOnFoot() {
        assertNull(grid(pond).way(0.1f, 0.1f, 0.5f, 0.5f))
    }

    @Test
    fun gridReferencesGoBothWays() {
        assertEquals("C4 55", GridRef.of(0.255f, 0.355f, 1f))
        val (x, y) = assertNotNull(GridRef.spot("C4", 1f))
        assertEquals(0.25f, x, 0.001f)
        assertEquals(0.35f, y, 0.001f)
        assertNull(GridRef.spot("hello", 1f))
    }

    @Test
    fun boatsAreFoundInItemNames() {
        assertTrue(WalkRoute.BOATS.containsMatchIn("Old fishing boat"))
        assertTrue(!WalkRoute.BOATS.containsMatchIn("Boots of walking"))
    }

    @Test
    fun theContextMapReadsTheMapSheetAndOldWaterLines() {
        val md = """
            # Context map: X

            ## Map sheet

            ### Region map
            - **Lake (Big Lake):** 40, 40; 60, 40; 60, 60; 40, 60
            - **Main road:** 0, 10; 100, 10
            - **Bridge:** 10, 50
            - **Contour 500:** 20, 20; 30, 30
            - **Wood (Pine Hollow):** 70, 70; 80, 70; 80, 80

            ## Water

            ### Long River
            - **River:** Region map @ 10, 0; 10, 100
            - **Crossing:** Region map @ 10, 50

            ## Map scale

            - **Region map:** 10
        """.trimIndent()
        val sheet = ContextMapMarkdown.read(md).sheetFor("region map")
        val types = sheet.features.map { it.type }
        assertEquals(listOf(Feature.LAKE, Feature.MAIN_ROAD, Feature.BRIDGE, Feature.CONTOUR, Feature.WOOD, Feature.RIVER, Feature.FORD), types)
        assertEquals("Big Lake", sheet.features[0].name)
        assertEquals(500f, sheet.features[3].height)
        assertEquals("Pine Hollow", sheet.features[4].name)
        assertEquals(0.1f, sheet.dayOnFoot)
    }

    @Test
    fun theLocalAiHearsWhatGroundThePartyIsOn() {
        val wood = MapFeature(Feature.WOOD, listOf(p(0f, 0f), p(0.3f, 0f), p(0.3f, 0.3f), p(0f, 0.3f)), "Pine Hollow")
        val road = MapFeature(Feature.MAIN_ROAD, listOf(p(0.32f, 0f), p(0.32f, 1f)))
        val words = MapSheet("m", listOf(wood, road, pond)).describe(0.28f, 0.2f)
        assertTrue(words.contains("Pine Hollow (wood)"), words)
        assertTrue(words.contains("main road"), words)
        assertTrue(!words.contains("lake"), words)
    }

    @Test
    fun decksOnStiltsCanBeWalkedOverWater() {
        val deck = MapFeature(Feature.DECK, listOf(p(0.38f, 0.45f), p(0.62f, 0.45f), p(0.62f, 0.55f), p(0.38f, 0.55f)))
        val w = assertNotNull(grid(pond, deck).way(0.3f, 0.5f, 0.7f, 0.5f))
        assertTrue(w.length < 0.42f)
        assertEquals(Feature.DECK, Feature.of("Deck"))
    }
}
