package org.tellersforge.screen.host

import org.tellersforge.screen.ai.AiNotes
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.QuestKeeper
import org.tellersforge.screen.ai.QuestNotes
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class QuestTest {
    private val map = ContextMapMarkdown.read("""
# Test map

## Scenes

### Town
- **Where:** A town.
- **Leads to:** Farm

### Farm
- **Where:** A farm.

## Quests

### Find the eggs
- **Starts:** Town
- **Plot points:** The cook asks for eggs; The party reaches the farm; The eggs are brought back
- **Leads to:** Clear the road
- **Plays at:** Town, Farm

### Clear the road
- **Plot point:** Raiders block the road
- **Plot point:** The raiders are driven off
""".trimIndent())

    @Test
    fun questsComeFromPrep() {
        assertEquals(2, map.quests.size)
        val q = map.quests[0]
        assertEquals("Find the eggs", q.name)
        assertEquals(3, q.points.size)
        assertEquals(listOf("Clear the road"), q.leadsTo)
        assertEquals(listOf("Raiders block the road", "The raiders are driven off"), map.quests[1].points)
    }

    @Test
    fun theLocalAiMarksPrepPlotPointsDoneButCantRewriteThem() {
        val reply = """{"threads":[{"name":"find the eggs","note":"On the way to the farm.","points":[{"text":"The cook asks for eggs","done":true},{"text":"Something made up","done":true}]},
            {"name":"The stranger's map","note":"A stranger gave them a map.","points":["Learn what the map shows"]}],
            "next":["Clear the road","Visit the farm"]}"""
        val n = QuestKeeper.read(reply, map.quests, QuestNotes(), 5L)
        assertNotNull(n)
        val eggs = n.threads[0]
        assertEquals("Find the eggs", eggs.name)
        assertTrue(eggs.fromPrep)
        assertEquals(listOf(true, false, false), eggs.points.map { it.done })
        assertEquals(3, eggs.points.size)
        assertEquals("Learn what the map shows", n.threads[1].points.single().text)
        assertEquals(listOf("Clear the road", "Visit the farm"), n.next)
        assertTrue(n.focus()!!.contains("next plot point: The party reaches the farm"))
        // Once done, a point stays done when the AI forgets it; the Story Guide can untick it.
        val again = QuestKeeper.read("""{"threads":[{"name":"Find the eggs","points":[]}],"next":[]}""", map.quests, n, 6L)!!
        assertTrue(again.threads[0].points[0].done)
        assertFalse(again.toggle("Find the eggs", "The cook asks for eggs").threads[0].points[0].done)
    }

    @Test
    fun madeUpNamesAndJunkAreLeftOut() {
        val reply = "Here you go: {\"threads\":[{\"name\":\"Help Zorbak\",\"note\":\"x\"}],\"next\":[\"Meet Zorbak\",\"Rest at the farm\"]}"
        val n = QuestKeeper.read(reply, map.quests, QuestNotes(), 1L) { "Zorbak" !in it }!!
        assertTrue(n.threads.isEmpty())
        assertEquals(listOf("Rest at the farm"), n.next)
        assertEquals(null, QuestKeeper.read("not json", map.quests, QuestNotes(), 1L))
    }

    @Test
    fun theAskCarriesThePrepQuestsAndWhatIsDone() {
        val old = QuestKeeper.read("""{"threads":[{"name":"Find the eggs","points":[{"text":"The cook asks for eggs","done":true}]}]}""", map.quests, QuestNotes(), 1L)!!
        val ask = QuestKeeper.ask("## Scene", map.quests, old, "They left town.", listOf("We head to the farm"))
        assertTrue("[done] The cook asks for eggs" in ask)
        assertTrue("Leads to: Clear the road" in ask && "JUST SAID" in ask)
        // Old saves without quest notes still load.
        assertEquals(QuestNotes(), kotlinx.serialization.json.Json { ignoreUnknownKeys = true }.decodeFromString(AiNotes.serializer(), "{}").quests)
    }
}
