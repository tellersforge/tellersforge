package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class LabelLayoutTest {
    @Test
    fun namesNeverCoverEachOther() {
        val pins = listOf(Triple("Yellerstone Lake", LabelLayout.Pt(100f, 100f), 120f), Triple("Steve's Farm", LabelLayout.Pt(104f, 103f), 90f), Triple("Far away", LabelLayout.Pt(400f, 300f), 60f))
        val laid = LabelLayout.lay(pins, 16f, 800f, 600f)
        val boxes = laid.map { (n, p) -> Triple(p, pins.first { it.first == n }.third, n) }
        for (i in boxes.indices) for (j in i + 1 until boxes.size) {
            val (a, aw) = boxes[i]; val (b, bw) = boxes[j]
            assertTrue(!(a.x < b.x + bw && b.x < a.x + aw && a.y < b.y + 16f && b.y < a.y + 16f), "${boxes[i].third} covers ${boxes[j].third}")
        }
        assertEquals(3, laid.size)
        // The name under the mouse always shows, even when crowded.
        assertTrue(LabelLayout.lay(pins, 16f, 130f, 120f, first = "Steve's Farm").any { it.first == "Steve's Farm" })
    }
}
