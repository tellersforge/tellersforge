package org.tellersforge.screen.host

import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

/** The Story Guide starts a new game, or opens another, and the app remembers which one is open. */
class NewGameTest {
    @Test
    fun newGamesBecomeTheCurrentOne() {
        val dir = Files.createTempDirectory("tf-games").toFile()
        val store = GameStore(dir)
        val sample = store.current("Eggs Over Sunburn")
        assertEquals("Eggs Over Sunburn", sample.name)
        assertEquals(sample.gameId, store.current("Eggs Over Sunburn").gameId)
        val fresh = store.newGame("  Night at the Mill ")
        assertEquals("Night at the Mill", fresh.name)
        assertEquals(fresh.gameId, GameStore(dir).current("Eggs Over Sunburn").gameId)
        assertContains(assertFailsWith<IllegalArgumentException> { store.newGame("night at the mill") }.message!!, "already")
        assertFailsWith<IllegalArgumentException> { store.newGame(" ") }
        store.setCurrent(sample)
        assertEquals(sample.gameId, store.current("x").gameId)
        assertEquals(listOf("Eggs Over Sunburn", "Night at the Mill"), store.all().map { it.name })
        dir.deleteRecursively()
    }
}
