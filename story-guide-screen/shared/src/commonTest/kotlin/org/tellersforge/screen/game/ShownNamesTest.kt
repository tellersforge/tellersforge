package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals

class ShownNamesTest {
    @Test fun playersSeeOnlyTheName() {
        assertEquals("Bearded Drake", ShownNames.forPlayers("BE039 Bestiary Bearded Drake"))
        assertEquals("Bearded Drake", ShownNames.forPlayers("BE-039 Bearded Drake"))
        assertEquals("Room 12", ShownNames.forPlayers("Room 12"))
        assertEquals("Bearded Drake", ShownNames.forPlayers("Bearded Drake (BE039 Bestiary)"))
        assertEquals("Wildlands Hero Map", ShownNames.forPlayers("Wildlands_Hero_Map_20261008"))
        assertEquals("Sunrise Tower", ShownNames.forPlayers("Sunrise Tower"))
        // Nothing but a code: keep it rather than show nothing.
        assertEquals("BE039", ShownNames.forPlayers("BE039"))
    }

    @Test fun storyCreaturesBorrowTheBestiaryPicture() {
        val drake = Creature("bearded-drake", "Bearded drake", listOf(Stat("Life", 46, 46)), "", "wiki/Images/BE-039-bestiary-bearded-drake.jpg")
        val md = """
            # Test
            - **Licence:** own copy
            - **Credits:** test

            ## Creatures

            ### Young Bearded Drake
            - **Life** 23 · **Courage** 16

            ### Bearded Drake
            - **Life** 30 · **Courage** 14

            ### Mill Rat
            - **Life** 4 · **Courage** 9
        """.trimIndent()
        val pack = StoryMarkdown.read(md) { id -> drake.takeIf { id == "bearded-drake" } }.pack
        assertEquals(listOf(drake.picture, drake.picture, ""), pack.creatures.map { it.picture })
        // The story's own numbers stay.
        assertEquals(30, pack.creatures[1].stats.first { it.name == "Life" }.full)
    }
}
