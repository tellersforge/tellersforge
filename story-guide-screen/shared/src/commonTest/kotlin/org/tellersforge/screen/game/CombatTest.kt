package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** Automatic checks for combat. Names and numbers are made up. */
class CombatTest {
    private fun brute() = Creature(
        "brute", "Ember Brute",
        listOf(Stat("Life", 18, 18), Stat("Attack", 12, 12), Stat("Parry", 8, 8), Stat("Dodge", 7, 7), Stat("Armour", 2, 2), Stat("Courage", 9, 9)),
        "Damage 1d6+2",
    )

    private fun rat() = Creature("rat", "Ash Rat", listOf(Stat("Life", 4, 4), Stat("Courage", 14, 14)))

    private fun game() = Game().apply {
        addHero(Hero("cs", "Captain Sweatpants", listOf(Stat("Life", 8, 8), Stat("Courage", 13, 13))))
        addHero(Hero("bill", "Bill", listOf(Stat("Life", 7, 7), Stat("Courage", 10, 10))))
    }

    @Test
    fun turnOrderIsHighestCourageFirst() {
        val g = game()
        val c = g.startCombat(listOf("cs", "bill"), listOf(brute(), rat()))
        assertEquals(listOf("Ash Rat", "Captain Sweatpants", "Bill", "Ember Brute"), c.fighters.map { it.name })
        assertEquals("Ash Rat", c.current?.name)
        assertEquals(1, c.round)
    }

    @Test
    fun afterTheLastFighterANewRoundStarts() {
        val g = game()
        g.startCombat(listOf("cs"), listOf(brute()))
        g.nextTurn()
        assertEquals("Ember Brute", g.combat!!.current?.name)
        g.nextTurn()
        assertEquals(2, g.combat!!.round)
        assertEquals("Captain Sweatpants", g.combat!!.current?.name)
    }

    @Test
    fun storyGuideCanMoveAFighterAndTheTurnStaysWithTheSameFighter() {
        val g = game()
        g.startCombat(listOf("cs", "bill"), listOf(brute()))
        g.nextTurn() // Bill's turn
        g.updateCombat { it.move("creature:brute", -2) }
        assertEquals(listOf("Ember Brute", "Captain Sweatpants", "Bill"), g.combat!!.fighters.map { it.name })
        assertEquals("Bill", g.combat!!.current?.name)
    }

    @Test
    fun conditionsCountDownEachRoundAndClearWithAReminder() {
        val g = game()
        g.startCombat(listOf("cs"), listOf(brute()))
        g.addCondition("hero:cs", "Poisoned", 2)
        assertEquals("Poisoned, 2 rounds (Story Guide)", g.noticesSince("cs").last().text)
        g.nextTurn(); g.nextTurn() // end of round 1
        assertEquals(1, g.combat!!.conditionsOf("hero:cs").single().roundsLeft)
        assertEquals(listOf("Poisoned, 1 round"), g.battleViewFor("cs")?.yourConditions)
        g.nextTurn()
        val ended = g.nextTurn() // end of round 2
        assertEquals(listOf("Poisoned"), ended.map { it.name })
        assertTrue(g.combat!!.conditionsOf("hero:cs").isEmpty())
        assertEquals("Poisoned has worn off", g.noticesSince("cs").last().text)
    }

    @Test
    fun enemyHealthIsOnlyEverWords() {
        assertEquals(Health.HEALTHY, Combat.health(18, 18))
        assertEquals(Health.HURT, Combat.health(10, 18))
        assertEquals(Health.BADLY_HURT, Combat.health(9, 18))
        assertEquals(Health.DOWN, Combat.health(0, 18))
    }

    @Test
    fun playerSeesOnlyTheTwoFightersAndOnlyTheirOwnLife() {
        val g = game()
        g.startCombat(listOf("cs", "bill"), listOf(brute()))
        g.updateCombat { c -> c.changeCreature("creature:brute") { it.adjust("Life", -5) } }
        g.updateCombat { it.setAttack("creature:brute", "hero:cs") }

        val captain = g.battleViewFor("cs")!!
        assertEquals("Ember Brute", captain.attacker?.name)
        assertEquals("hurt", captain.attacker?.health)
        assertNull(captain.attacker?.life, "Enemy numbers never reach a phone.")
        assertEquals("8 / 8", captain.target?.life)
        assertTrue(captain.yourTurn, "Captain Sweatpants has Courage 13, so goes first.")

        val bill = g.battleViewFor("bill")!!
        assertNull(bill.target?.life, "Bill never sees the Captain's Life.")
        assertFalse(bill.yourTurn)
    }

    @Test
    fun outOfReachFightersAreKnown() {
        val g = game()
        g.startCombat(listOf("cs", "bill"), listOf(brute()))
        g.updateCombat { it.setGroup("hero:cs", "at the bridge").setGroup("creature:brute", "at the bridge").setGroup("hero:bill", "on the ridge") }
        val c = g.combat!!
        val cs = c.fighter("hero:cs")!!; val bill = c.fighter("hero:bill")!!; val brute = c.fighter("creature:brute")!!
        assertTrue(c.inReach(cs, brute))
        assertFalse(c.inReach(bill, brute))
        val linked = c.setLink("on the ridge", "at the bridge", true)
        assertTrue(linked.inReach(bill, brute), "A bow on the ridge can reach the bridge once linked.")
        assertEquals(listOf("at the bridge", "on the ridge"), c.groups)
    }

    @Test
    fun aFightIsSavedWithTheGame() {
        val g = game()
        g.startCombat(listOf("cs"), listOf(brute()))
        g.addCondition("creature:brute", "Burning", 3)
        val again = Game(kotlinx.serialization.json.Json.decodeFromString(GameSave.serializer(), kotlinx.serialization.json.Json.encodeToString(GameSave.serializer(), g.save())))
        assertEquals(g.combat, again.combat)
    }

    @Test
    fun aCreatureCanJoinMidFightByCourageWithoutStealingTheTurn() {
        val g = game()
        g.startCombat(listOf("cs", "bill"), listOf(brute())) // Captain 13, Bill 10, Brute 9
        g.nextTurn() // Bill's turn
        g.addCreatureToFight(rat()) // Courage 14: goes to the top
        g.addCreatureToFight(rat())
        val c = g.combat!!
        assertEquals(listOf("Ash Rat", "Ash Rat 2", "Captain Sweatpants", "Bill", "Ember Brute"), c.fighters.map { it.name })
        assertEquals("Bill", c.current?.name)
        assertEquals(listOf("creature:rat", "creature:rat-2"), c.fighters.take(2).map { it.id })
    }

    @Test
    fun addingACreatureWithNoFightStartsOneWithEveryHero() {
        val g = game()
        g.addCreatureToFight(brute())
        assertEquals(listOf("Captain Sweatpants", "Bill", "Ember Brute"), g.combat!!.fighters.map { it.name })
    }

    @Test
    fun removingAFighterKeepsTheTurnSensible() {
        val g = game()
        g.startCombat(listOf("cs", "bill"), listOf(brute()))
        g.nextTurn() // Bill
        g.addCondition("hero:bill", "Stunned", 2)
        g.updateCombat { it.setAttack("creature:brute", "hero:bill") }
        g.updateCombat { it.removeFighter("hero:bill") }
        val c = g.combat!!
        assertEquals("Ember Brute", c.current?.name)
        assertNull(c.attack)
        assertTrue(c.conditions.isEmpty())
        g.updateCombat { it.removeFighter("hero:cs") }
        assertEquals("Ember Brute", g.combat!!.current?.name)
    }

    @Test
    fun removingAHeroTakesThemOutOfTheFightAndTheirNoticesToo() {
        val g = game()
        g.startCombat(listOf("cs", "bill"), listOf(brute()))
        g.storyGuideChange("bill", Change.AdjustStat("Life", -1))
        g.playerRequest("bill", Change.AdjustStat("Life", +1))
        g.removeHero("bill")
        assertNull(g.hero("bill"))
        assertEquals(listOf("Captain Sweatpants", "Ember Brute"), g.combat!!.fighters.map { it.name })
        assertTrue(g.requests.isEmpty())
        assertTrue(g.noticesSince("bill").isEmpty())
    }
}
