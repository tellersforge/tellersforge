package org.tellersforge.screen.game

import kotlinx.serialization.json.Json
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The app's look: the story's Skin line, the Story Guide's own pick, and the saved game. */
class SkinChoiceTest {
    private val story = """
        # The Old Mill
        - **Licence:** CC BY 4.0
        - **Credits:** Written by A. Writer.

        ## Heroes
        ### Wren
        - **Life** 12 · **Courage** 10
    """.trimIndent()

    private fun withSkin(line: String) = story.replace("- **Credits:**", "- **Skin:** $line\n- **Credits:**")

    @Test
    fun skinNamesAreReadLoosely() {
        assertEquals(SkinId.TavernTable, SkinId.parse("Tavern Table"))
        assertEquals(SkinId.TavernTable, SkinId.parse("tavern-table"))
        assertEquals(SkinId.Wildlands, SkinId.parse("WILDLANDS"))
        assertEquals(SkinId.DeepHauler, SkinId.parse("Deep Hauler"))
        assertEquals(SkinId.Plain, SkinId.parse("plain"))
        assertNull(SkinId.parse("Star Base"))
    }

    @Test
    fun nextGoesRoundAllSkins() {
        var s = SkinId.Plain
        val seen = mutableSetOf<SkinId>()
        repeat(SkinId.entries.size) { seen += s; s = s.next() }
        assertEquals(SkinId.Plain, s)
        assertEquals(SkinId.entries.toSet(), seen)
    }

    @Test
    fun theStorySaysWhichSkin() {
        assertEquals(SkinId.Plain, StoryMarkdown.read(story).pack.skin, "No Skin line: the plain black look.")
        assertEquals(SkinId.Wildlands, StoryMarkdown.read(withSkin("Wildlands")).pack.skin)
        assertEquals(SkinId.DeepHauler, StoryMarkdown.read(withSkin("Deep Hauler")).pack.skin)
        val problem = assertFailsWith<StoryMarkdown.StoryProblem> { StoryMarkdown.read(withSkin("Space Opera")) }
        assertTrue(problem.message!!.contains("Space Opera"))
    }

    @Test
    fun theStoryGuidesPickIsSavedWithTheGame() {
        val game = Game()
        assertNull(game.skin)
        game.skin = SkinId.TavernTable
        val json = Json.encodeToString(GameSave.serializer(), game.save())
        assertTrue(json.contains("tavern-table"))
        assertEquals(SkinId.TavernTable, Game(Json.decodeFromString(GameSave.serializer(), json)).skin)
        // A game saved before skins existed still opens, with the story's own look.
        val old = Json { ignoreUnknownKeys = true }.decodeFromString(GameSave.serializer(), "{}")
        assertNull(Game(old).skin)
    }
}
