package org.tellersforge.screen.screens

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class TextSyncTest {
    @Test
    fun lateEchoesOfFastTypingNeverResetTheField() {
        // Seen on the PC test: typing "Marla" fast came out as "Mala".
        val sync = TextSync("")
        assertEquals("M", sync.typed("M"))
        assertEquals("Ma", sync.typed("Ma"))
        assertEquals("Mar", sync.typed("Mar"))
        // The screen catches up late, one old value at a time: none of them may reset the field.
        assertNull(sync.fromScreen("M"))
        assertNull(sync.fromScreen("Ma"))
        assertEquals("Marl", sync.typed("Marl"))
        assertNull(sync.fromScreen("Mar"))
        assertEquals("Marla", sync.typed("Marla"))
        // Skipped echoes are fine too.
        assertNull(sync.fromScreen("Marla"))
    }

    @Test
    fun theScreenCanStillChangeTheText() {
        val sync = TextSync("Wren")
        assertNull(sync.fromScreen("Wren"), "nothing changed")
        assertEquals("Wren o", sync.typed("Wren o"))
        assertNull(sync.fromScreen("Wren o"))
        // "Add" clears the box.
        assertEquals("", sync.fromScreen(""))
        assertNull(sync.typed(""), "the field showing the cleared text isn't sent back")
        // Typing, deleting it all, typing again, then a clear still works.
        sync.typed("a"); sync.typed(""); sync.typed("x")
        assertNull(sync.fromScreen("a")); assertNull(sync.fromScreen("")); assertNull(sync.fromScreen("x"))
        assertEquals("", sync.fromScreen(""))
    }
}
