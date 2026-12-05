package org.tellersforge.screen.game

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** Automatic checks for the hero's rule book. Names and numbers are made up. */
class GameTest {
    private fun captain() = Hero(
        id = "cs",
        name = "Captain Sweatpants",
        stats = listOf(
            Stat("Life", 8, 8),
            Stat("Attack", 13, 13),
            Stat("Parry", 10, 10),
            Stat("Dodge", 8, 8),
            Stat("Armour", 2, 2),
            Stat("Courage", 13, 13),
        ),
        items = listOf(Item("Healing Draught", 2, "Restores 1d6 Life."), Item("Lantern", 1)),
    )

    private fun gameWithCaptain() = Game().apply { addHero(captain()) }

    @Test
    fun storyGuideChangeAppliesAtOnceAndNotifiesThePlayer() {
        val game = gameWithCaptain()
        game.storyGuideChange("cs", Change.AdjustStat("Life", -2))
        assertEquals(6, game.hero("cs")!!.stat("Life")!!.current)
        assertEquals(listOf("Life −2 (Story Guide)"), game.noticesSince("cs").map { it.text })
        assertTrue(game.requests.isEmpty(), "The Story Guide is never asked for approval.")
    }

    @Test
    fun playerChangeWaitsUntilApproved() {
        val game = gameWithCaptain()
        val request = game.playerRequest("cs", Change.AdjustItem("Healing Draught", -1))
        assertEquals(2, game.hero("cs")!!.item("Healing Draught")!!.count, "Nothing changes before approval.")
        assertEquals(listOf(request), game.requests)

        game.approve(request.id)
        assertEquals(1, game.hero("cs")!!.item("Healing Draught")!!.count)
        assertTrue(game.requests.isEmpty())
        assertEquals("Healing Draught −1: approved", game.noticesSince("cs").last().text)
    }

    @Test
    fun declinedPlayerChangeChangesNothing() {
        val game = gameWithCaptain()
        val request = game.playerRequest("cs", Change.AdjustStat("Life", -1))
        game.decline(request.id)
        assertEquals(8, game.hero("cs")!!.stat("Life")!!.current)
        assertEquals("Life −1: declined", game.noticesSince("cs").last().text)
    }

    @Test
    fun aRequestCanOnlyBeAnsweredOnce() {
        val game = gameWithCaptain()
        val request = game.playerRequest("cs", Change.AdjustStat("Life", -1))
        game.approve(request.id)
        assertFailsWith<IllegalStateException> { game.approve(request.id) }
        assertFailsWith<IllegalStateException> { game.decline(request.id) }
        assertEquals(7, game.hero("cs")!!.stat("Life")!!.current)
    }

    @Test
    fun playerCannotAskForSomethingImpossible() {
        val game = gameWithCaptain()
        assertFailsWith<IllegalArgumentException> { game.playerRequest("cs", Change.AdjustItem("Healing Draught", -3)) }
        assertFailsWith<IllegalArgumentException> { game.playerRequest("cs", Change.AdjustStat("Luck", 1)) }
        assertTrue(game.requests.isEmpty())
    }

    @Test
    fun doubleClickRestoresTheFullTotal() {
        val game = gameWithCaptain()
        game.storyGuideChange("cs", Change.AdjustStat("Life", -5))
        game.storyGuideChange("cs", Change.RestoreStat("Life"))
        assertEquals(Stat("Life", 8, 8), game.hero("cs")!!.stat("Life"))
    }

    @Test
    fun statsStayBetweenZeroAndTheFullTotal() {
        val life = Stat("Life", 3, 8)
        assertEquals(0, life.adjusted(-10).current, "0 Life is the floor; the Story Guide decides what happens.")
        assertEquals(8, life.adjusted(+10).current, "Healing never goes past the full total.")
        assertEquals(Stat("Life", 3, 10), life.withFull(10))
        assertEquals(Stat("Life", 2, 2), life.withFull(2))
    }

    @Test
    fun itemsAreAddedAndRemovedAsNeeded() {
        val game = gameWithCaptain()
        game.storyGuideChange("cs", Change.AdjustItem("Silver coins", 34))
        game.storyGuideChange("cs", Change.AdjustItem("Lantern", -1))
        val hero = game.hero("cs")!!
        assertEquals(34, hero.item("Silver coins")!!.count)
        assertNull(hero.item("Lantern"), "An item that reaches 0 leaves the inventory.")
    }

    @Test
    fun startingHeroIsTrackedOnlyOnceAccepted() {
        val game = Game()
        val waiting = game.submitStartingHero(captain())
        assertNull(game.hero("cs"))
        game.acceptStartingHero(waiting.id)
        // The host picks the id from the name, whatever the phone sent.
        assertEquals("Captain Sweatpants", game.hero("captain-sweatpants")!!.name)
        assertTrue(game.startingHeroes.isEmpty())
    }

    @Test
    fun declinedStartingHeroIsNotTracked() {
        val game = Game()
        game.declineStartingHero(game.submitStartingHero(captain()).id)
        assertNull(game.hero("cs"))
        assertTrue(game.startingHeroes.isEmpty())
    }

    @Test
    fun whileYouWereAwayListsOnlyWhatIsNew() {
        val game = gameWithCaptain()
        game.storyGuideChange("cs", Change.AdjustStat("Life", -2))
        val lastSeen = game.noticesSince("cs").last().number
        game.storyGuideChange("cs", Change.AdjustStat("Life", -1))
        game.decline(game.playerRequest("cs", Change.AdjustItem("Healing Draught", -1)).id)
        assertEquals(
            listOf("Life −1 (Story Guide)", "Healing Draught −1: declined"),
            game.noticesSince("cs", afterNumber = lastSeen).map { it.text },
        )
    }

    @Test
    fun eachPlayerOnlySeesTheirOwnNotices() {
        val game = gameWithCaptain()
        game.addHero(Hero("bill", "Bill", listOf(Stat("Life", 7, 7))))
        game.storyGuideChange("bill", Change.AdjustStat("Life", -3))
        assertTrue(game.noticesSince("cs").isEmpty())
        assertEquals(1, game.noticesSince("bill").size)
    }

    @Test
    fun brokenSheetsAreRefused() {
        assertFailsWith<IllegalArgumentException> { Stat("Life", 9, 8) }
        assertFailsWith<IllegalArgumentException> { Hero("x", "X", listOf(Stat("Life", 1, 1), Stat("Life", 2, 2))) }
    }
}

/** Save and resume: pause tonight, open next week, everything is where you left it. */
class GameSaveTest {
    @Test
    fun gameComesBackExactlyAsItWasSaved() {
        val game = Game()
        game.addHero(Hero("cs", "Captain Sweatpants", listOf(Stat("Life", 8, 8)), listOf(Item("Healing Draught", 2))))
        game.storyGuideChange("cs", Change.AdjustStat("Life", -2))
        val waiting = game.playerRequest("cs", Change.AdjustItem("Healing Draught", -1))

        val text = kotlinx.serialization.json.Json.encodeToString(GameSave.serializer(), game.save())
        val again = Game(kotlinx.serialization.json.Json.decodeFromString(GameSave.serializer(), text))

        assertEquals(game.save(), again.save())
        assertEquals(listOf(waiting), again.requestsFor("cs"))
        // Numbering carries on where it stopped, so old and new requests never clash.
        assertTrue(again.playerRequest("cs", Change.RestoreStat("Life")).id > waiting.id)
    }
}
