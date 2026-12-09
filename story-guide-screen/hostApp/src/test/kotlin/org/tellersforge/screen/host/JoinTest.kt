package org.tellersforge.screen.host

import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import java.nio.file.Files
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotEquals
import kotlinx.coroutines.runBlocking
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.RefusalText
import org.tellersforge.screen.connect.SeatTicket

/**
 * A real host and a pretend phone talk over the network on this computer.
 * The phone side is the exact code the Android app uses.
 */
class JoinTest {
    private val store = GameStore(Files.createTempDirectory("tf-games").toFile())
    private val http = HttpClient(CIO)
    private val phone = HostClient(http)
    private val servers = mutableListOf<HostServer>()

    @AfterTest
    fun tidyUp() {
        servers.forEach { it.stop() }
        http.close()
    }

    /** Opens the door for the sample game and returns the QR code link. */
    private fun host(preferredPort: Int): JoinLink {
        val card = store.openOrCreate("The Ember Bridge")
        val server = HostServer({ store.openOrCreate("The Ember Bridge") }, store.seatBook(card), store.table(card))
        servers += server
        return JoinLink.of(card, "127.0.0.1", server.start(preferredPort))
    }

    @Test
    fun phoneScansAndGetsASeat() = runBlocking {
        val link = host(47920)
        val ticket = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        assertEquals("The Ember Bridge", ticket.gameName)
        assertEquals(1, ticket.seatNumber)
        assertEquals(listOf("Pixel 8"), store.seatBook(store.openOrCreate("The Ember Bridge")).seats.value.map { it.deviceName })
    }

    @Test
    fun secondPhoneGetsTheNextSeat() = runBlocking {
        val link = host(47930)
        phone.join(link, "Pixel 8")
        val second = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Galaxy Tab")).value
        assertEquals(2, second.seatNumber)
    }

    @Test
    fun scanningAgainGivesBackTheSameSeat() = runBlocking {
        val link = host(47985)
        val first = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        val again = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8", first)).value
        assertEquals(first.seatId, again.seatId)
        assertEquals(first.seatToken, again.seatToken)
        val book = store.seatBook(store.openOrCreate("The Ember Bridge"))
        assertEquals(1, book.seats.value.size, "No extra seat was made.")
        // A made-up old ticket doesn't take over a seat: it just gets a new one.
        val fake = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Other", first.copy(seatToken = "wrong"))).value
        assertNotEquals(first.seatId, fake.seatId)
        // A ticket from another game is ignored.
        val other = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8", first.copy(gameId = "elsewhere"))).value
        assertEquals(3, other.seatNumber)
    }

    @Test
    fun seatsShowWhenTheirDeviceLastTalked() {
        assertEquals("not seen since the host started", SeatBook.seenText(null, 100_000))
        assertEquals("connected", SeatBook.seenText(95_000, 100_000))
        assertEquals("seen 30 s ago", SeatBook.seenText(70_000, 100_000))
        assertEquals("seen 5 min ago", SeatBook.seenText(0, 300_000))
    }

    @Test
    fun phoneIsLetBackInAfterTheHostWasClosedForDays() = runBlocking {
        val link = host(47940)
        val ticket = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        servers.forEach { it.stop() }
        servers.clear()

        // "Days later": a brand-new host on the same saved game, with nothing kept in memory.
        val reopened = host(47940)
        val back = assertIs<Answer.Yes<*>>(phone.checkIn(ticket.copy(port = reopened.port))).value
        assertEquals(ticket.seatId, (back as org.tellersforge.screen.connect.SeatInfo).seatId)
        assertEquals(1, store.seatBook(store.openOrCreate("The Ember Bridge")).seats.value.size, "No extra seat was made.")
    }

    @Test
    fun oldQrCodeIsRefusedAfterANewJoinKey() = runBlocking {
        val link = host(47950)
        store.renewJoinKey(store.openOrCreate("The Ember Bridge"))
        assertEquals(Answer.No(RefusalText.OLD_CODE), phone.join(link, "Pixel 8"))
    }

    @Test
    fun codeForAnotherGameIsRefused() = runBlocking {
        val link = host(47960)
        assertEquals(Answer.No(RefusalText.WRONG_GAME), phone.join(link.copy(gameId = "SOMETHINGELSE"), "Pixel 8"))
    }

    @Test
    fun removedSeatIsNotLetBackIn() = runBlocking {
        val link = host(47970)
        val ticket = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        store.seatBook(store.openOrCreate("The Ember Bridge")).let { book ->
            // A fresh SeatBook reads the same file, like the host's own one would.
            book.remove(ticket.seatId)
        }
        // The running host still holds its own copy in memory, so restart it to pick up the change.
        servers.forEach { it.stop() }
        servers.clear()
        val reopened = host(47970)
        assertEquals(Answer.No(RefusalText.UNKNOWN_SEAT), phone.checkIn(ticket.copy(port = reopened.port)))
    }

    @Test
    fun forgedTicketIsRefused() = runBlocking {
        val link = host(47980)
        val ticket = assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Pixel 8")).value
        val forged = ticket.copy(seatToken = "guess")
        assertNotEquals(ticket.seatToken, forged.seatToken)
        assertEquals(Answer.No(RefusalText.UNKNOWN_SEAT), phone.checkIn(forged))
    }

    @Test
    fun hostThatIsOffIsReportedPlainly() = runBlocking {
        val link = JoinLink("A", "KEY", "The Ember Bridge", "127.0.0.1", 47999)
        assertIs<Answer.NoHost>(phone.join(link, "Pixel 8"))
        Unit
    }
}
