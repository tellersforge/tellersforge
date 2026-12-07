package org.tellersforge.screen.skin

import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/**
 * The skin painters. The pictures themselves were checked by eye and against the
 * JavaScript previews in skins/; these tests make sure the same seed always paints
 * the same picture (so a texture never changes between runs) and that each
 * painter fills the size it was asked for.
 */
class PaintersTest {
    private fun same(a: Raster, b: Raster) = assertContentEquals(a.px, b.px)
    private fun alpha(c: Int) = c ushr 24

    @Test
    fun sameSeedSamePicture() {
        same(Tavern.leather(64, 7), Tavern.leather(64, 7))
        same(Tavern.brass(80, 24, 3), Tavern.brass(80, 24, 3))
        same(Wild.manila(64, 5), Wild.manila(64, 5))
        same(Wild.corrugated(90, 30, 2), Wild.corrugated(90, 30, 2))
        same(Haul.deckMat(60, 40, 1), Haul.deckMat(60, 40, 1))
        same(Haul.aluminium(60, 40, 4), Haul.aluminium(60, 40, 4))
        same(Haul.screen(60, 40, 9), Haul.screen(60, 40, 9))
    }

    @Test
    fun anotherSeedAnotherPicture() {
        assertFalse(Tavern.leather(64, 7).px.contentEquals(Tavern.leather(64, 8).px))
        assertFalse(Wild.manila(64, 5).px.contentEquals(Wild.manila(64, 6).px))
    }

    @Test
    fun paintsTheSizeAsked() {
        val oak = Tavern.oakTable(120, 70, 1)
        assertEquals(120, oak.w); assertEquals(70, oak.h)
        val e = Wild.enamel(110, 36, 2)
        assertEquals(110 * 36, e.px.size)
        // Walls and plates are solid all over.
        assertTrue(oak.px.all { alpha(it) == 255 })
        assertTrue(Haul.aluminium(50, 30, 1).px.all { alpha(it) == 255 })
    }

    @Test
    fun aStainFadesOutBeforeItsEdge() {
        // Danny's rule: a stain never ends in a hard cut and never spills off its sheet.
        for (type in Tavern.StainType.entries) {
            val s = Tavern.stain(type, 96, 11)
            for (i in 0 until 96) {
                listOf(s.get(i, 0), s.get(i, 95), s.get(0, i), s.get(95, i)).forEach {
                    assertTrue(alpha(it) <= 8, "$type stain reaches its edge")
                }
            }
            assertTrue(s.px.any { alpha(it) > 20 }, "$type stain is empty")
        }
    }

    @Test
    fun noiseStaysInRange() {
        val r = Rand(42)
        repeat(1000) { val v = r(); assertTrue(v >= 0.0 && v < 1.0) }
    }
}
