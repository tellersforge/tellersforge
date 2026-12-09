package org.tellersforge.screen.connect

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.Stat
import org.tellersforge.screen.game.StartingHero

/** What came back from the host. */
sealed interface Answer<out T> {
    /** The host said yes. */
    data class Yes<T>(val value: T) : Answer<T>

    /** The host is there but said no, with a reason a player can read. */
    data class No(val message: String) : Answer<Nothing>

    /** The host is on, but the Story Guide has paused hosting. Try again in a moment. */
    data object Paused : Answer<Nothing>

    /** The host couldn't be reached at all (off, asleep, paused, or another Wi-Fi). */
    data class NoHost(val message: String, /** What went wrong underneath, for the log. */ val cause: String = "") : Answer<Nothing>
}

/**
 * The phone's side of the conversation with the host. The same code runs on
 * Android and in the automatic checks on the computer.
 */
class HostClient(private val http: HttpClient) {
    private val json = Json { ignoreUnknownKeys = true }

    /**
     * Show the join key from the QR code and get a seat ticket back. [old] is
     * the seat this phone already had at this game, if any: the host gives that
     * same seat back instead of a new one.
     */
    suspend fun join(link: JoinLink, deviceName: String, old: SeatTicket? = null): Answer<SeatTicket> {
        val mine = old?.takeIf { it.gameId == link.gameId }
        val request = JoinRequest(link.gameId, link.joinKey, deviceName.ifBlank { "Phone" }, mine?.seatId.orEmpty(), mine?.seatToken.orEmpty())
        return when (val answer = post(link.host, link.port, "/tf/join", JoinRequest.serializer(), request, JoinReply.serializer())) {
            is Answer.Yes -> answer.value.let { reply ->
                Answer.Yes(SeatTicket(reply.seat.gameId, reply.seat.gameName, reply.seat.seatId, reply.seatToken, reply.seat.seatNumber, link.host, link.port))
            }
            is Answer.No -> answer
            is Answer.NoHost -> answer
            Answer.Paused -> Answer.Paused
        }
    }

    /** Coming back: show the seat ticket and be let back in. */
    suspend fun checkIn(ticket: SeatTicket): Answer<SeatInfo> =
        post(ticket.host, ticket.port, "/tf/seat", SeatCheck.serializer(), ticket.check(), SeatInfo.serializer())

    /** Fetch this phone's hero sheet, plus notices after [afterNotice]. */
    suspend fun sheet(ticket: SeatTicket, afterNotice: Long): Answer<SheetReply> =
        post(ticket.host, ticket.port, "/tf/sheet", SheetAsk.serializer(), SheetAsk(ticket.check(), afterNotice), SheetReply.serializer())

    /** Ask the Story Guide for a change to this phone's hero. Nothing changes until it's approved. */
    suspend fun ask(ticket: SeatTicket, change: Change): Answer<Request> =
        post(ticket.host, ticket.port, "/tf/ask", ChangeAsk.serializer(), ChangeAsk(ticket.check(), change), Request.serializer())

    /** Send up a new hero for the Story Guide to accept. */
    suspend fun sendHero(ticket: SeatTicket, name: String, stats: List<Stat>, items: List<Item> = emptyList()): Answer<StartingHero> =
        post(ticket.host, ticket.port, "/tf/hero", HeroAsk.serializer(), HeroAsk(ticket.check(), name, stats, items), StartingHero.serializer())

    /** The Table screen fetches a creature's picture (only ones in the fight are served). */
    suspend fun picture(ticket: SeatTicket, key: String): Answer<ByteArray> {
        val response = try {
            http.post("http://${hostForUrl(ticket.host)}:${ticket.port}/tf/picture") {
                contentType(ContentType.Application.Json)
                setBody(json.encodeToString(PictureAsk.serializer(), PictureAsk(ticket.check(), key)))
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            return Answer.NoHost("Can't reach the Story Guide's computer.")
        }
        return when {
            response.status == HttpStatusCode.ServiceUnavailable -> Answer.Paused
            response.status.isSuccess() -> Answer.Yes(response.body<ByteArray>())
            else -> Answer.No(RefusalText.NO_PICTURE)
        }
    }

    private fun SeatTicket.check() = SeatCheck(gameId, seatId, seatToken)

    private suspend fun <Q, A> post(
        host: String,
        port: Int,
        path: String,
        requestSerializer: KSerializer<Q>,
        request: Q,
        answerSerializer: KSerializer<A>,
    ): Answer<A> {
        val response = try {
            http.post("http://${hostForUrl(host)}:$port$path") {
                contentType(ContentType.Application.Json)
                setBody(json.encodeToString(requestSerializer, request))
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            return Answer.NoHost("Can't reach the Story Guide's computer at $host. Check that it's on, hosting, and on the same WiFi.", e.toString().take(300))
        }
        val text = response.bodyAsText()
        if (response.status == HttpStatusCode.ServiceUnavailable) return Answer.Paused
        return if (response.status.isSuccess()) {
            runCatching { Answer.Yes(json.decodeFromString(answerSerializer, text)) }
                .getOrElse { Answer.No(RefusalText.BAD_REQUEST) }
        } else {
            Answer.No(runCatching { json.decodeFromString(Refusal.serializer(), text).message }.getOrDefault(RefusalText.BAD_REQUEST))
        }
    }

    private fun hostForUrl(host: String) = if (':' in host && !host.startsWith("[")) "[$host]" else host
}
