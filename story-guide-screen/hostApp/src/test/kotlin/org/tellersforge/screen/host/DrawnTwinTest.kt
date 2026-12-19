package org.tellersforge.screen.host

import org.tellersforge.screen.game.StoryPicture
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

/** A game saved on a book scan opens on the AI's clean redraw of that map when there is one. */
class DrawnTwinTest {
    private val scan = StoryPicture("White Map, page 1", "game/White-Map-page-1.jpg")
    private val drawn = StoryPicture("White Map, page 1 (drawn)", "game/White-Map-page-1-drawn.svg")
    private val other = StoryPicture("Cody", "game/Cody.svg")

    @Test
    fun aScanFindsItsRedraw() = assertEquals(drawn, drawnTwinOf(scan, listOf(scan, drawn, other)))

    @Test
    fun noRedrawMeansNoSwitch() = assertNull(drawnTwinOf(scan, listOf(scan, other)))

    @Test
    fun aRedrawHasNoTwinOfItsOwn() = assertNull(drawnTwinOf(drawn, listOf(scan, drawn, other)))
}
