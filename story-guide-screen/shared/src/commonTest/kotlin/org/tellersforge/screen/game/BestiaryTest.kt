package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class BestiaryTest {
    private val page = """
        # Burrowing landshark

        ![Burrowing landshark](../Images/BE-085.jpg){.illus}

        *Catalogue: BE-085*
        *Set: Expansion*

        *[Hybrid and chimeric](../Species_Families/hybrid-and-chimeric.md) · huge quadruped · burrower*

        A huge, armour-plated beast with a shark-like head.

        ## Stat block

        - **Attack** 22 (rerolls 1) · **Parry** — · **Dodge** -2 · **Armour** 3 · **Life** 40 · **Threat** 5+
        - **Attacks (2 a round):** great bite 2d6+1; claws 2d6
        - **Attributes:** STR 25 DEX 10 AGI 10 END 22 INT 2 WIS 9 PER 9 CHA 2 COU 18
        - **Skills:** [Tracking](../Skills/tracking.md) +5
        - **Powers:** [Burrowing](../Powers/burrowing.md) 3
        - **Behaviour:** erupts from below. **Morale:** fights to the death.

        ## Not to be confused with
        - **Attack** 99
    """.trimIndent()

    @Test
    fun readsAWikiStatBlock() {
        val e = Bestiary.read("burrowing-landshark", page)!!
        val c = e.creature
        assertEquals("Burrowing landshark", c.name)
        assertEquals(listOf("Life" to 40, "Attack" to 22, "Armour" to 3, "Courage" to 18), c.stats.map { it.name to it.full })
        assertEquals("BE-085", e.catalogue)
        assertEquals("5+", e.threat)
        assertEquals("A huge, armour-plated beast with a shark-like head.", e.summary)
        assertTrue(e.tags.startsWith("Hybrid and chimeric · huge quadruped"))
        assertTrue("Attacks (2 a round): great bite 2d6+1; claws 2d6" in c.notes, c.notes)
        assertTrue("Skills: Tracking +5" in c.notes, c.notes)
        assertTrue("Dodge -2" in c.notes && "Attack (rerolls 1)" in c.notes, c.notes)
        assertTrue("Behaviour: erupts from below. Morale: fights to the death." in c.notes, c.notes)
    }

    @Test
    fun aPageWithoutAStatBlockIsSkipped() {
        assertNull(Bestiary.read("x", "# Something\n\nJust words."))
    }

    @Test
    fun searchPutsNameMatchesFirst() {
        val a = Bestiary.read("a", page)!!
        val b = Bestiary.read("b", page.replace("# Burrowing landshark", "# Great burrower"))!!
        assertEquals(listOf("Burrowing landshark", "Great burrower"), Bestiary.search(listOf(b, a), "burrow").map { it.creature.name })
        assertEquals(listOf("Burrowing landshark"), Bestiary.search(listOf(a, b), "be-085").take(1).map { it.creature.name })
    }
}
