package org.tellersforge.screen.host

import java.awt.Rectangle
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class WindowDockTest {
    private val own = "Teller's Forge Story Guide Screen"

    @Test
    fun theScreenKeepsTheLeftAndTheAiGetsTheRest() {
        val (left, right) = WindowDock.split(Rectangle(0, 0, 1920, 1040))
        assertEquals(Rectangle(0, 0, 1190, 1040), left)
        assertEquals(Rectangle(1190, 0, 730, 1040), right)
    }

    @Test
    fun aBrowserTabBeatsTheAisOwnApp() {
        val titles = listOf("Claude", "Notes", "New chat - Claude - Google Chrome", own)
        assertEquals("New chat - Claude - Google Chrome", WindowDock.pick(titles, "Claude", own))
    }

    @Test
    fun theAppIsTakenOnlyWhenNoBrowserIsAskedFor() {
        val titles = listOf("Claude", own)
        assertEquals("Claude", WindowDock.pick(titles, "Claude", own))
        assertNull(WindowDock.pick(titles, "Claude", own, browserOnly = true))
    }

    @Test
    fun neverPicksItsOwnWindowOrAnUnrelatedOne() {
        assertNull(WindowDock.pick(listOf("$own - Claude tips", "Mail - Microsoft Edge"), "Claude", own))
        assertEquals("ChatGPT - Microsoft Edge", WindowDock.pick(listOf("ChatGPT - Microsoft Edge"), WindowDock.keyword("ChatGPT"), own))
    }
}
