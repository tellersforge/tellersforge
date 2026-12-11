package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.ScenePlace
import org.tellersforge.screen.ai.WalkRoute
import org.tellersforge.screen.ai.WaterBody

/** Lakes and rivers can't be walked across (Danny, 2026-12-11): the route goes around them or over a crossing. */
class WaterTest {
    private fun p(x: Float, y: Float) = ScenePlace("m", x, y)
    private val pond = WaterBody("Pond", "m", lake = listOf(p(0.4f, 0.4f), p(0.6f, 0.4f), p(0.6f, 0.6f), p(0.4f, 0.6f)))

    @Test
    fun aClearWayIsAStraightLine() {
        val r = assertNotNull(WalkRoute.route(WalkRoute.Pt(0.1f, 0.1f), WalkRoute.Pt(0.3f, 0.1f), listOf(pond), 1f))
        assertEquals(2, r.size)
    }

    @Test
    fun aLakeIsWalkedAround() {
        val a = WalkRoute.Pt(0.3f, 0.5f)
        val b = WalkRoute.Pt(0.7f, 0.5f)
        val r = assertNotNull(WalkRoute.route(a, b, listOf(pond), 1f))
        assertTrue(r.size > 2)
        assertTrue(WalkRoute.length(r, 1f) > 0.4f)
    }

    @Test
    fun aRiverIsCrossedAtItsBridgeAndOtherwiseNot() {
        // A river from top to bottom edge: no way around its ends.
        val river = WaterBody("River", "m", river = listOf(p(0.5f, -0.1f), p(0.5f, 1.1f)))
        val a = WalkRoute.Pt(0.3f, 0.3f)
        val b = WalkRoute.Pt(0.7f, 0.3f)
        // It runs off the map at both ends, so with no crossing there's no way over on foot.
        assertNull(WalkRoute.route(a, b, listOf(river), 1f))
        val bridged = river.copy(crossings = listOf(p(0.5f, 0.8f)))
        val r = assertNotNull(WalkRoute.route(a, b, listOf(bridged), 1f))
        assertTrue(r.any { kotlin.math.abs(it.x - 0.5f) < 0.001f && kotlin.math.abs(it.y - 0.8f) < 0.001f })
    }

    @Test
    fun aRiverEndingOnTheMapIsWalkedAround() {
        val river = WaterBody("Creek", "m", river = listOf(p(0.5f, 0.2f), p(0.5f, 1.1f)))
        val r = assertNotNull(WalkRoute.route(WalkRoute.Pt(0.3f, 0.5f), WalkRoute.Pt(0.7f, 0.5f), listOf(river), 1f))
        assertTrue(r.any { it.y < 0.2f })
    }

    @Test
    fun aSpotInTheLakeCantBeReachedOnFoot() {
        assertNull(WalkRoute.route(WalkRoute.Pt(0.1f, 0.1f), WalkRoute.Pt(0.5f, 0.5f), listOf(pond), 1f))
    }

    @Test
    fun boatsAreFoundInItemNames() {
        assertTrue(WalkRoute.BOATS.containsMatchIn("Old fishing boat"))
        assertTrue(!WalkRoute.BOATS.containsMatchIn("Boots of walking"))
    }

    @Test
    fun theContextMapReadsWater() {
        val md = """
            # Context map: X

            ## Water

            ### Big Lake
            - **Lake:** Region map @ 40, 40; 60, 40; 60, 60; 40, 60

            ### Long River
            - **River:** Region map @ 10, 0; 10, 100
            - **Crossing:** Region map @ 10, 50
        """.trimIndent()
        val water = ContextMapMarkdown.read(md).water
        assertEquals(2, water.size)
        assertEquals(4, water.first { it.name == "Big Lake" }.lake.size)
        val river = water.first { it.name == "Long River" }
        assertEquals(0.5f, river.crossings.single().y)
    }
}
