package org.tellersforge.screen.host

import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals

class PanelLayoutTest {
    @Test
    fun startsWithTheUsualColumns() {
        val l = PanelLayout()
        assertEquals(listOf(PanelId.Join, PanelId.Table, PanelId.Story), l.inColumn(0))
        assertEquals(listOf(PanelId.Map, PanelId.Fight, PanelId.Heroes), l.inColumn(1))
        assertEquals(listOf(PanelId.Ai), l.inColumn(2))
    }

    @Test
    fun movesHidesPopsAndShifts() {
        var l = PanelLayout().moveTo(PanelId.Ai, 0)
        assertEquals(listOf(PanelId.Join, PanelId.Table, PanelId.Story, PanelId.Ai), l.inColumn(0))
        assertEquals(emptyList(), l.inColumn(2))
        l = l.shift(PanelId.Ai, -1)
        assertEquals(listOf(PanelId.Join, PanelId.Table, PanelId.Ai, PanelId.Story), l.inColumn(0))
        l = l.setShown(PanelId.Table, false)
        assertEquals(listOf(PanelId.Join, PanelId.Ai, PanelId.Story), l.inColumn(0))
        l = l.setPopped(PanelId.Heroes, true)
        assertEquals(listOf(PanelId.Map, PanelId.Fight), l.inColumn(1))
        assertEquals(listOf(PanelId.Heroes), l.windows())
        // Moving a popped-out panel docks it again.
        l = l.moveTo(PanelId.Heroes, 2)
        assertEquals(listOf(PanelId.Heroes), l.inColumn(2))
        assertEquals(emptyList(), l.windows())
    }

    @Test
    fun remembersTheLayout() {
        val f = Files.createTempDirectory("layout").toFile().resolve("screen-layout.json")
        val l = PanelLayout().moveTo(PanelId.Ai, 0).setShown(PanelId.Story, false).setPopped(PanelId.Table, true)
        l.save(f)
        assertEquals(l, PanelLayout.load(f))
        assertEquals(PanelLayout(), PanelLayout.load(f.resolveSibling("missing.json")))
    }
}
