package org.tellersforge.screen.host

import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import java.nio.file.Files
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlinx.coroutines.runBlocking
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.RefusalText
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.connect.SheetReply
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Stat
import org.tellersforge.screen.game.StartingHero

/** A player types in a starting hero on the phone; the Story Guide accepts or declines it. */
class NewHeroTest {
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

    private fun joined(port: Int): SeatTicket = runBlocking {
        val link = JoinLink.of(card, "127.0.0.1", server.start(port))
        assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
    }

    private fun sheet(t: SeatTicket) = runBlocking { assertIs<Answer.Yes<SheetReply>>(phone.sheet(t, 0)).value }

    private val stats = listOf(Stat("Life", 14, 14), Stat("Courage", 12, 12))

    @Test
    fun acceptedHeroGoesToTheSeatThatSentIt() {
        val t = joined(48110)
        val sent = assertIs<Answer.Yes<StartingHero>>(runBlocking { phone.sendHero(t, "Bill", stats, listOf(Item("Rope", 1))) }).value
        // "bill" is already a sample hero, so the new one gets its own id.
        assertEquals("bill-2", sent.hero.id)
        assertEquals("Bill", sheet(t).startingHero)
        val (hero, seatId) = table.acceptStartingHero(sent.id)
        assertEquals(t.seatId, seatId)
        seats.giveHero(seatId, hero.id)
        val after = sheet(t)
        assertEquals("Bill", after.hero?.name)
        assertEquals(14, after.hero?.stat("Life")?.full)
        assertNull(after.startingHero)
    }

    @Test
    fun declinedHeroLeavesTheSeatFreeToSendAgain() {
        val t = joined(48120)
        val first = assertIs<Answer.Yes<StartingHero>>(runBlocking { phone.sendHero(t, "Wren", stats) }).value
        table.declineStartingHero(first.id)
        assertNull(sheet(t).startingHero)
        assertNull(sheet(t).hero)
        // Sending twice replaces the waiting one; only one per seat.
        runBlocking { phone.sendHero(t, "Wren", stats); phone.sendHero(t, "Wren the Bold", stats) }
        assertEquals(listOf("Wren the Bold"), table.view.value.startingHeroes.map { it.hero.name })
    }

    @Test
    fun aSeatWithAHeroOrABadHeroIsRefused() {
        val t = joined(48130)
        assertEquals(Answer.No(RefusalText.BAD_HERO), runBlocking { phone.sendHero(t, "  ", stats) })
        assertEquals(Answer.No(RefusalText.BAD_HERO), runBlocking { phone.sendHero(t, "Nobody", emptyList()) })
        seats.giveHero(t.seatId, "bill")
        assertEquals(Answer.No(RefusalText.HAS_HERO), runBlocking { phone.sendHero(t, "Wren", stats) })
    }
}
