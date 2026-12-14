package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import org.tellersforge.screen.game.StoryPicture

/** A drawn map's labels name pictures ("img 17"); right-clicking near one offers them for the Table (Danny, 2026-12-14). */
class PictureRefsTest {
    private val pictures = (1..44).map { StoryPicture("img $it", "game/img-$it.jpg", isMap = false) } + StoryPicture("The old mill", "game/mill.jpg", isMap = false)

    private fun names(list: List<StoryPicture>) = list.map { it.name }

    @Test
    fun listsAndRangesOfNumberedPicturesAreFound() {
        assertEquals((1..6).map { "img $it" }, names(PictureRefs.refsIn("SUNBURN SPRINGS p.4, 7 | img 1, 2, 3, 4, 5, 6", pictures)))
        assertEquals(listOf("img 17"), names(PictureRefs.refsIn("The big lodge p.13 | img 17", pictures)))
        assertEquals((26..38).map { "img $it" }, names(PictureRefs.refsIn("Region scenes img 26-38: see page 2", pictures)))
        assertEquals(listOf("img 44"), names(PictureRefs.refsIn("Heart Mountain camp (img 44) is just east", pictures)))
        assertEquals(listOf("img 34", "img 35"), names(PictureRefs.refsIn("Pictures img 34 lake serpent, img 35 lake monster dock.", pictures)))
        // A page number isn't a picture, and a picture named outright is found too.
        assertEquals(listOf("The old mill"), names(PictureRefs.refsIn("The old mill p.13", pictures)))
        assertTrue(PictureRefs.refsIn("img 99", pictures).isEmpty())
    }

    @Test
    fun labelsArePlacedOnTheMapAndTheNearestOnesCount() {
        val svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500">
            <text x="400" y="250" font-size="12">SUNBURN SPRINGS</text>
            <text x="400" y="262"><tspan>p.4, 7 | img 1, 2</tspan></text>
            <g><text transform="translate(800, 100)"><tspan x="0" y="0">The big lodge p.13 | img 17</tspan></text></g>
        </svg>"""
        val labels = PictureRefs.labels(svg)
        assertEquals(3, labels.size)
        assertEquals(0.4f, labels[0].x, 0.001f)
        assertEquals(0.5f, labels[0].y, 0.001f)
        assertEquals(0.8f, labels[2].x, 0.001f)
        assertEquals(listOf("img 1", "img 2"), names(PictureRefs.near(labels, 0.41f, 0.51f, pictures)))
        assertEquals(listOf("img 17"), names(PictureRefs.near(labels, 0.81f, 0.2f, pictures)))
        assertTrue(PictureRefs.near(labels, 0.1f, 0.9f, pictures).isEmpty())
    }
}
