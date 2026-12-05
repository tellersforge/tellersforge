package org.tellersforge.screen.host

import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import java.nio.file.Files
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.RefusalText
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.connect.SheetReply
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.adjust
import org.tellersforge.screen.game.changeCreature
import org.tellersforge.screen.game.setAttack

/** Step 4 and 5: a real host and the real phone code track a hero together. */
class SheetTest {
    private val store = GameStore(Files.createTempDirectory("tf-games").toFile())
    private val card = store.openOrCreate("The Ember Bridge")
    private val seats = store.seatBook(card)
    private val table = store.table(card).apply { addSampleHeroesIfEmpty() }
    private val server = HostServer({ card }, seats, table)
    private val http = HttpClient(CIO)
    private val phone = HostClient(http)

    @AfterTest
    fun tidyUp() {
        server.stop()
        http.close()
    }

    private fun joinedPhone(port: Int, heroId: String? = "captain-sweatpants"): SeatTicket = runBlocking {
        val link = JoinLink.of(card, "127.0.0.1", server.start(port))
        val ticket = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        if (heroId != null) seats.giveHero(ticket.seatId, heroId)
        ticket
    }

    private fun sheet(ticket: SeatTicket, after: Long = 0) =
        runBlocking { assertIs<Answer.Yes<SheetReply>>(phone.sheet(ticket, after)).value }

    @Test
    fun phoneWithoutAHeroSeesNoSheet() {
        val ticket = joinedPhone(48010, heroId = null)
        assertNull(sheet(ticket).hero)
        assertEquals(Answer.No(RefusalText.NO_HERO), runBlocking { phone.ask(ticket, Change.AdjustStat("Life", -1)) })
    }

    @Test
    fun phoneSeesOnlyItsOwnHero() {
        val ticket = joinedPhone(48020)
        val reply = sheet(ticket)
        assertEquals("Captain Sweatpants", reply.hero?.name)
        table.storyGuideChange("bill", Change.AdjustStat("Life", -3))
        assertTrue(sheet(ticket).notices.isEmpty(), "Bill's notices never reach the Captain's phone.")
    }

    @Test
    fun storyGuideClickShowsUpOnThePhoneAsANotice() {
        val ticket = joinedPhone(48030)
        table.storyGuideChange("captain-sweatpants", Change.AdjustStat("Life", -2))
        val reply = sheet(ticket)
        assertEquals(6, reply.hero!!.stat("Life")!!.current)
        assertEquals(listOf("Life −2 (Story Guide)"), reply.notices.map { it.text })
    }

    @Test
    fun playerRequestWaitsThenApprovalAppliesIt() {
        val ticket = joinedPhone(48040)
        val request = assertIs<Answer.Yes<Request>>(runBlocking { phone.ask(ticket, Change.AdjustItem("Healing Draught", -1)) }).value
        val before = sheet(ticket)
        assertEquals(2, before.hero!!.item("Healing Draught")!!.count, "Nothing changes before the Story Guide answers.")
        assertEquals(listOf(request), before.waiting)

        table.approve(request.id)
        val after = sheet(ticket)
        assertEquals(1, after.hero!!.item("Healing Draught")!!.count)
        assertTrue(after.waiting.isEmpty())
        assertEquals("Healing Draught −1: approved", after.notices.last().text)
    }

    @Test
    fun impossibleRequestIsRefusedPlainly() {
        val ticket = joinedPhone(48050)
        val answer = runBlocking { phone.ask(ticket, Change.AdjustItem("Healing Draught", -5)) }
        assertIs<Answer.No>(answer)
        assertTrue(table.view.value.requests.isEmpty())
    }

    @Test
    fun whileYouWereAwayListsOnlyTheNewNotices() {
        val ticket = joinedPhone(48060)
        table.storyGuideChange("captain-sweatpants", Change.AdjustStat("Life", -1))
        val seen = sheet(ticket).notices.last().number
        // The phone is put away; two things happen.
        table.storyGuideChange("captain-sweatpants", Change.AdjustStat("Life", -2))
        table.decline(table.playerRequest("captain-sweatpants", Change.AdjustItem("Lantern", -1)).id)
        assertEquals(
            listOf("Life −2 (Story Guide)", "Lantern −1: declined"),
            sheet(ticket, after = seen).notices.map { it.text },
        )
    }

    @Test
    fun pausedHostTellsThePhoneToWaitThenLetsItBackIn() {
        val ticket = joinedPhone(48070)
        server.paused = true
        assertEquals(Answer.Paused, runBlocking { phone.sheet(ticket, 0) })
        assertEquals(Answer.Paused, runBlocking { phone.checkIn(ticket) })
        server.paused = false
        assertEquals("Captain Sweatpants", sheet(ticket).hero?.name)
    }

    @Test
    fun heroesAndChangesSurviveAHostRestart() {
        table.storyGuideChange("captain-sweatpants", Change.AdjustStat("Life", -3))
        val reopened = store.table(card)
        reopened.addSampleHeroesIfEmpty() // must not reset the heroes
        assertEquals(5, reopened.view.value.heroes.first { it.id == "captain-sweatpants" }.stat("Life")!!.current)
    }
}

/** Milestone 2: the phone sees the fight, but only what a player should. */
class BattleSheetTest {
    private val store = GameStore(Files.createTempDirectory("tf-games").toFile())
    private val card = store.openOrCreate("The Ember Bridge")
    private val seats = store.seatBook(card)
    private val table = store.table(card).apply { addSampleHeroesIfEmpty() }
    private val server = HostServer({ card }, seats, table)
    private val http = HttpClient(CIO)
    private val phone = HostClient(http)

    @AfterTest
    fun tidyUp() {
        server.stop()
        http.close()
    }

    @Test
    fun phoneSeesTheMatchupWithVagueEnemyHealth() = runBlocking {
        val link = JoinLink.of(card, "127.0.0.1", server.start(48110))
        val ticket = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        seats.giveHero(ticket.seatId, "captain-sweatpants")

        assertNull(assertIs<Answer.Yes<SheetReply>>(phone.sheet(ticket, 0)).value.battle, "No fight, no battle view.")

        table.startSampleFight()
        table.updateFight { c -> c.changeCreature("creature:ember-brute") { it.adjust("Life", -12) }.setAttack("creature:ember-brute", "hero:captain-sweatpants") }
        val battle = assertIs<Answer.Yes<SheetReply>>(phone.sheet(ticket, 0)).value.battle!!
        assertEquals("Ember Brute", battle.attacker?.name)
        assertEquals("badly hurt", battle.attacker?.health)
        assertEquals("8 / 8", battle.target?.life)
        assertTrue(battle.yourTurn, "Captain Sweatpants has the highest Courage (13).")
    }
}
