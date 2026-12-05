package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class StoryMarkdownTest {
    private val story = """
        # The Old Mill
        - **Licence:** CC BY 4.0
        - **Credits:** Written by A. Writer.

        Some story text the app ignores.

        ## Heroes
        ### Wren
        - **Life** 12 · **Courage** 10
        - **Items:** Rope; Torch ×3: burns 1 hour

        ## Creatures
        ### Mill Rat
        ![Rat](pictures/rat.jpg)
        - **Life** 4 · **Attack** 9
        - **Attributes:** STR 3 COU 14
        - **Notes:** Bites, then runs.
        ### Landshark
        - **Wiki:** burrowing-landshark
        - **Life** 30

        ## Encounters
        ### In the cellar
        - **Place:** Under the mill
        - **Creatures:** Mill Rat ×2, Landshark
    """.trimIndent()

    private val wikiShark = Creature("burrowing-landshark", "Burrowing landshark",
        listOf(Stat("Life", 40, 40), Stat("Attack", 22, 22), Stat("Courage", 18, 18)), "Great bite 2d6+1.")

    @Test
    fun readsHeroesCreaturesAndEncounters() {
        val r = StoryMarkdown.read(story) { if (it == "burrowing-landshark") wikiShark else null }
        val p = r.pack
        assertEquals("The Old Mill", p.name)
        assertEquals("CC BY 4.0", p.licence)
        val wren = p.heroes.single()
        assertEquals("wren", wren.id)
        assertEquals(listOf(Item("Rope", 1), Item("Torch", 3, "burns 1 hour")), wren.items)
        val rat = p.creature("mill-rat")!!
        assertEquals(listOf("Life" to 4, "Attack" to 9, "Courage" to 14), rat.stats.map { it.name to it.full })
        val shark = p.creature("landshark")!!
        assertEquals(listOf("Life" to 30, "Attack" to 22, "Courage" to 18), shark.stats.map { it.name to it.full })
        assertEquals("Landshark", shark.name)
        assertTrue(shark.notes.startsWith("Great bite"))
        assertEquals(mapOf("mill-rat" to 2, "landshark" to 1), p.encounters.single().creatures)
        assertEquals("pictures/rat.jpg", r.pictures["creature:mill-rat"])
        assertEquals("story/pictures/rat.jpg", rat.picture)
    }

    @Test
    fun problemsAreSaidPlainly() {
        assertTrue(assertFailsWith<StoryMarkdown.StoryProblem> { StoryMarkdown.read(story) }.message!!.contains("burrowing-landshark"))
        val badEncounter = story.replace("Mill Rat ×2", "Mill Cat ×2")
        assertTrue(assertFailsWith<StoryMarkdown.StoryProblem> { StoryMarkdown.read(badEncounter) { wikiShark } }.message!!.contains("Mill Cat"))
        val twice = story.replace("### Landshark", "### Mill Rat")
        assertFailsWith<StoryMarkdown.StoryProblem> { StoryMarkdown.read(twice) { wikiShark } }
    }

    @Test
    fun theDiceSystemIsD20UnlessTheStorySaysD100() {
        assertEquals(DiceSystem.D20, StoryMarkdown.read(story) { wikiShark }.pack.dice)
        val d100 = story.replace("- **Credits:**", "- **Dice:** d100\n- **Credits:**")
        assertEquals(DiceSystem.D100, StoryMarkdown.read(d100) { wikiShark }.pack.dice)
        assertFailsWith<StoryMarkdown.StoryProblem> { StoryMarkdown.read(story.replace("- **Credits:**", "- **Dice:** d6\n- **Credits:**")) { wikiShark } }
    }
}
