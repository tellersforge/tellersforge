package org.tellersforge.screen.ai

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.tellersforge.screen.game.Combat
import org.tellersforge.screen.game.DiceSystem
import org.tellersforge.screen.game.Fighter
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Side
import org.tellersforge.screen.game.Stat
import org.tellersforge.screen.game.StoryMarkdown

class AiTest {
    private val story = StoryMarkdown.read(
        """
        # The Old Mill
        - **Licence:** CC BY 4.0
        - **Credits:** Test.
        - **Dice:** d100

        ## Heroes
        ### Wren
        - **Life** 12 · **Attack** 10 · **Courage** 10
        - **Items:**
          - Torch ×3

        ## Creatures
        ### Mill Rat
        - **Life** 4 · **Attack** 9 · **Courage** 14

        ## Encounters
        ### In the cellar
        - **Place:** Under the mill
        - **Creatures:** Mill Rat ×2
        """.trimIndent(),
    ).pack

    private val mapText = """
        # Context map: The Old Mill

        ## Scenes
        ### The Mill Yard
        - **Where:** Mud, a broken wheel, crows.
        - **Present:** The miller.
        - **Leads to:** The Cellar
        - **Notes:** The miller lies about the rats.

        ### The Cellar
        - **Where:** Dark and wet.
        - **Encounters:** In the cellar
        - **Leads to:** The Mill Yard

        ## Drawers
        ### The miller's debt
        - **Place:** The Mill Yard
        - **Keywords:** money, debt
        The miller owes the baron forty silver.

        ### The Baron's Tower
        - **Keywords:** baron
        A tower on the hill. Guards at the gate.

        ## Routes
        ### The Mill Yard to The Cellar
        - **Chance:** 3 in 6
        - **Cards:** Rats on the stairs, A loose step

        ## Encounter cards
        ### Rats on the stairs
        - **Creatures:** Mill Rat ×2
        - **Text:** Rats pour down the stairs.

        ### A loose step
        - **Text:** A step gives way.
    """.trimIndent()

    private val wren = Hero("wren", "Wren", listOf(Stat("Life", 9, 12), Stat("Attack", 10, 10)), listOf(Item("Torch", 3)))

    @Test
    fun contextMapReadsScenesDrawersRoutesAndCards() {
        val map = ContextMapMarkdown.read(mapText, story)
        assertEquals(listOf("the-mill-yard", "the-cellar"), map.scenes.map { it.id })
        assertEquals(listOf("in-the-cellar"), map.scene("the-cellar")!!.encounters)
        assertEquals("the-mill-yard", map.drawers.first().place)
        assertEquals("The miller owes the baron forty silver.", map.drawers.first().text)
        assertEquals(Chance(3, 6), map.routes.single().chance)
        assertEquals(mapOf("mill-rat" to 2), map.card("rats-on-the-stairs")!!.creatures)
        assertEquals(listOf("the-cellar"), map.nextScenes("the-mill-yard").map { it.id })
        // Roads work both ways.
        assertNotNull(map.route("the-cellar", "the-mill-yard"))
    }

    @Test
    fun contextMapProblemsAreInPlainWords() {
        val badPlace = assertFailsWith<StoryMarkdown.StoryProblem> {
            ContextMapMarkdown.read(mapText.replace("- **Leads to:** The Cellar", "- **Leads to:** The Attic"), story)
        }
        assertTrue("no scene called \"The Attic\"" in badPlace.message!!)
        val badCreature = assertFailsWith<StoryMarkdown.StoryProblem> {
            ContextMapMarkdown.read(mapText.replace("Mill Rat ×2\n- **Text:** Rats", "Wolf ×2\n- **Text:** Rats"), story)
        }
        assertTrue("no creature called \"Wolf\"" in badCreature.message!!)
        // A road that can't be read is left out and named; the rest of the map still loads.
        val badChance = ContextMapMarkdown.read(mapText.replace("3 in 6", "often"), story)
        assertTrue(badChance.routes.isEmpty() && badChance.scenes.isNotEmpty())
        assertTrue("2 in 6 or 30%" in badChance.problems.single())
        // What the big AI writes around a chance is fine.
        assertEquals(Chance(8, 12), Chance.parse("8 in 12 per day"))
        assertEquals(Chance(30, 100), Chance.parse("about 30% each day"))
        assertFailsWith<StoryMarkdown.StoryProblem> { ContextMapMarkdown.read("no title here", story) }
    }

    @Test
    fun chancesReadBothWays() {
        assertEquals(Chance(30, 100), Chance.parse("30%"))
        assertEquals(Chance(2, 6), Chance.parse("2 in 6"))
        assertEquals(Chance(1, 4), Chance.parse("1/4"))
        assertNull(Chance.parse("7 in 6"))
        assertEquals("2 in 6", Chance(2, 6).toString())
    }

    @Test
    fun travelRollsTheRoadAndPicksACard() {
        val map = ContextMapMarkdown.read(mapText, story)
        val results = (0 until 200).map { Travel.roll(map, "the-mill-yard", "the-cellar", Random(it)) }
        assertTrue(results.all { it.rolled in 1..6 })
        assertTrue(results.all { (it.card != null) == (it.rolled!! <= 3) })
        assertEquals(setOf("rats-on-the-stairs", "a-loose-step"), results.mapNotNull { it.card?.id }.toSet())
        // No road: no roll.
        assertNull(Travel.roll(map, null, "the-cellar").rolled)
        assertEquals(EffectKind.FIGHT, Travel.effectOf(map.card("rats-on-the-stairs")!!).kind)
        assertEquals(EffectKind.NONE, Travel.effectOf(map.card("a-loose-step")!!).kind)
    }

    @Test
    fun liveContextHasTheLayersAndOpensDrawersOnlyWhenCalledFor() {
        val map = ContextMapMarkdown.read(mapText, story)
        val save = GameSave(heroes = listOf(wren))
        val quiet = LiveContext.build(LiveContext.Input("Test", save, AiNotes(sceneId = "the-mill-yard"), story, map))
        assertTrue(quiet.lines()[1] == "THE PARTY IS AT: The Mill Yard. Everything happens here until the Story Guide moves them.", "the place comes first")
        assertTrue("What it is like: Mud, a broken wheel, crows." in quiet)
        assertTrue("Keep in mind: The miller lies about the rats." in quiet)
        assertTrue("- Wren: Life 9/12 · Attack 10/10. Carries: Torch ×3" in quiet)
        assertTrue("d100 scale" in quiet, "the dice setting reaches the AI")
        assertFalse("forty silver" in quiet, "drawers stay shut until the talk calls for them")

        val talk = AiNotes(sceneId = "the-mill-yard", talk = listOf(TalkLine(1, "Wren asks the miller about his debt")))
        val opened = LiveContext.build(LiveContext.Input("Test", save, talk, story, map))
        assertTrue("forty silver" in opened)
        assertFalse("Guards at the gate" in opened)
        assertTrue("- Wren asks the miller about his debt" in opened)
    }

    @Test
    fun liveContextShowsTheFightAndKeepsToItsBudget() {
        val rat = story.creature("mill-rat")!!
        val combat = Combat.start(
            listOf(
                Fighter("hero:wren", "Wren", Side.HEROES, 10, heroId = "wren"),
                Fighter("creature:mill-rat", "Mill Rat", Side.ENEMIES, 14, creature = rat),
            ),
        )
        val save = GameSave(heroes = listOf(wren), combat = combat)
        val long = AiNotes(talk = (1..400).map { TalkLine(it.toLong(), "line $it of a very long evening of talk at the table") })
        val text = LiveContext.build(LiveContext.Input("Test", save, long, story, null), budget = 3000)
        assertTrue("In a fight, round 1" in text)
        assertTrue("- Mill Rat (enemy) [now]" in text)
        assertTrue("- Mill Rat: Life 4/4" in text)
        assertTrue(text.length <= 3100)
        assertTrue("line 400 of" in text, "the newest talk is kept")
        assertFalse("line 1 of" in text, "the oldest talk goes first")
    }

    @Test
    fun aiRepliesAreCheckedAgainstTheGame() {
        val rat = story.creature("mill-rat")!!
        val combat = Combat.start(listOf(Fighter("hero:wren", "Wren", Side.HEROES, 10, heroId = "wren"), Fighter("creature:mill-rat", "Mill Rat", Side.ENEMIES, 14, creature = rat)))
        val save = GameSave(heroes = listOf(wren), combat = combat)
        val reply = AiReplyReader.read(
            """Sure! Here you go: {"tips": ["The rat is faster than Wren.", ""],
              "suggestions": [
                {"text": "Wren trips on the stairs.", "hero": "wren", "stat": "Life", "by": -2},
                {"text": "Wren drops a torch.", "hero": "Wren", "item": "Torch", "by": -1},
                {"text": "Wren is bitten and poisoned.", "hero": "Wren", "condition": "Poisoned", "rounds": "3"},
                {"text": "Wren loses Mana.", "hero": "Wren", "stat": "Mana", "by": -1},
                {"text": "Bob falls.", "hero": "Bob", "stat": "Life", "by": -1},
                {"text": "More rats.", "encounter": "In the cellar"}
              ]}""",
            save, story, limit = 10,
        )
        assertEquals(listOf("The rat is faster than Wren."), reply.tips)
        val effects = reply.suggestions.map { it.second }
        assertEquals(Effect(EffectKind.STAT, target = "wren", stat = "Life", by = -2), effects[0])
        assertEquals(Effect(EffectKind.ITEM, target = "wren", name = "Torch", by = -1), effects[1])
        assertEquals(Effect(EffectKind.CONDITION, target = "hero:wren", name = "Poisoned", rounds = 3), effects[2])
        assertEquals(EffectKind.NONE, effects[3].kind, "an unknown stat becomes a plain event")
        assertEquals(EffectKind.NONE, effects[4].kind, "an unknown hero becomes a plain event")
        assertEquals(Effect(EffectKind.FIGHT, encounter = "in-the-cellar"), effects[5])
        assertEquals("Starts a fight: Mill Rat ×2", effects[5].describe(save, story))
        assertEquals("Wren: Life −2", effects[0].describe(save, story))

        // Out of a fight a condition can't be tracked, so it stays a plain event.
        val noFight = AiReplyReader.read("""{"suggestions":[{"text":"x","hero":"Wren","condition":"Poisoned","rounds":2}]}""", GameSave(heroes = listOf(wren)))
        assertEquals(EffectKind.NONE, noFight.suggestions.single().second.kind)
        // Rubbish in, nothing out.
        assertEquals(AiReply(emptyList(), emptyList()), AiReplyReader.read("I don't know", save))
    }

    @Test
    fun theNameGuardKnowsPossessivesAndPlurals() {
        val given = "Heroes: Wren, The Universalist, The Scout Sniper. Creatures: Mill Rat, Roach. Place: The Mill Yard."
        // Seen on the PC test: possessives were taken for made-up names.
        assertEquals(emptyList(), NameGuard.invented("Wren's torch is low. The Universalist's wrench works. The Sniper’s rifle is ready.", given))
        assertEquals(emptyList(), NameGuard.invented("Roaches swarm the Mill Yard. The Universalists' camp is quiet.", given))
        assertEquals(emptyList(), NameGuard.invented("Meanwhile, after the fight, Wren rests.", given))
        assertEquals(listOf("Elara"), NameGuard.invented("Elara's bow sings. Wren follows.", given))
        assertEquals(listOf("Bolvar"), NameGuard.invented("A trader called Bolvar waves.", given))
    }

    @Test
    fun everyPromptSaysWhereThePartyIs() {
        assertTrue(Prompts.live("ctx", emptyList(), "Geyser Basins").contains("THE PARTY IS AT: Geyser Basins."))
        assertTrue(Prompts.summary("", emptyList(), emptyList(), "Geyser Basins").startsWith("THE PARTY IS AT: Geyser Basins."))
        assertTrue(Prompts.live("ctx", emptyList(), null).contains("Don't guess a place."))
        assertTrue("Never place them" in Prompts.LIVE_SYSTEM)
    }

    @Test
    fun summaryIsDueAfterAWhileOrALotOfTalk() {
        assertFalse(SummaryRule.due(AiNotes(), 10_000_000))
        val fresh = AiNotes(talk = listOf(TalkLine(1000, "hello")), lastSummaryAt = 0)
        assertFalse(SummaryRule.due(fresh, 1000 + 60_000))
        assertTrue(SummaryRule.due(fresh, 1000 + SummaryRule.EVERY_MILLIS))
        val lots = AiNotes(talk = listOf(TalkLine(1000, "x".repeat(SummaryRule.MAX_CHARS))))
        assertTrue(SummaryRule.due(lots, 1001))
    }

    @Test
    fun packetsCarryTheQuestionTheDiceAndTheFormat() {
        val ask = Prompts.askAi("## Scene (always)\nWhere: here\n", "What now?")
        assertTrue(ask.contains("Where: here") && ask.contains("## My question\nWhat now?"))
        val prep = Prompts.prep("# The Old Mill\nPlot goes here.", story)
        assertTrue("## Encounter cards" in prep)
        assertTrue("In the cellar" in prep)
        assertTrue("Plot goes here." in prep)
        assertTrue(LiveContext.diceLine(DiceSystem.D100) in prep)
    }

    @Test
    fun theLocalAiCanMoveThePartySplitItAndPlaceAHero() {
        val wren = Hero("wren", "Wren", listOf(Stat("Life", 12, 12)))
        val bo = Hero("bo", "Bo", listOf(Stat("Life", 12, 12)), group = 2)
        val save = GameSave(heroes = listOf(wren, bo))
        val scenes = mapOf("geyser-basins" to "Geyser Basins")
        val reply = AiReplyReader.read(
            """{"suggestions":[
              {"text":"The party heads to the basins","scene":"Geyser Basins"},
              {"text":"Wren scouts ahead alone","hero":"Wren","group":3},
              {"text":"Bo stays on the diner roof","hero":"Bo","location":"the diner roof"},
              {"text":"Off the map","scene":"Nowhere Town"},
              {"text":"Bo already in 2","hero":"Bo","group":2}]}""",
            save, scenes = scenes,
        )
        val effects = reply.suggestions.map { it.second }
        assertEquals(Effect(EffectKind.MOVE, name = "geyser-basins"), effects[0])
        assertEquals(Effect(EffectKind.GROUP, target = "wren", by = 3), effects[1])
        assertEquals(Effect(EffectKind.PLACE, target = "bo", name = "the diner roof"), effects[2])
        // An unknown scene, or a group the hero is already in, is just an event.
        assertEquals(EffectKind.NONE, effects[3].kind)
        assertEquals(EffectKind.NONE, effects[4].kind)
        assertEquals("The party moves to Geyser Basins (map marker and place follow)", effects[0].describe(save, null, scenes))
        assertEquals("Wren: group 3", effects[1].describe(save, null))
    }
}
