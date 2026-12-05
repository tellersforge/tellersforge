package org.tellersforge.screen.host

import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.ApplicationCall
import io.ktor.server.cio.CIO
import io.ktor.server.engine.EmbeddedServer
import io.ktor.server.engine.embeddedServer
import io.ktor.server.request.receiveText
import io.ktor.server.response.respondText
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.routing
import java.net.BindException
import java.net.ServerSocket
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.connect.Hello
import org.tellersforge.screen.connect.JoinReply
import org.tellersforge.screen.connect.JoinRequest
import org.tellersforge.screen.connect.Refusal
import org.tellersforge.screen.connect.RefusalText
import org.tellersforge.screen.connect.SeatCheck
import org.tellersforge.screen.connect.SeatInfo

/**
 * The host's "front door" on the home Wi-Fi. Phones knock here.
 *
 * - `/tf/hello`: "who are you?" Answers with the game's name, never the key.
 * - `/tf/join`: a new phone shows the join key from the QR code and gets a seat.
 * - `/tf/seat`: a returning phone shows its seat ticket and is let back in.
 *
 * The live hero sheet comes in step 4.
 */
class HostServer(private val card: () -> GameCard, private val seats: SeatBook) {
    private val json = Json { ignoreUnknownKeys = true }
    private var server: EmbeddedServer<*, *>? = null

    /** The port the door is open on, or null when hosting is off. */
    var port: Int? = null
        private set

    /**
     * Opens the door. Tries the usual port first, then the next few if another
     * program is already using it. Returns the port it got.
     */
    fun start(preferredPort: Int = DEFAULT_PORT): Int {
        check(server == null) { "Hosting is already on." }
        val chosen = (preferredPort until preferredPort + PORT_TRIES).firstOrNull(::isFree)
            ?: throw BindException("Ports $preferredPort to ${preferredPort + PORT_TRIES - 1} are all in use.")
        server = embeddedServer(CIO, port = chosen, host = "0.0.0.0") {
            routing {
                get("/tf/hello") {
                    val game = card()
                    call.respondJson(Hello.serializer(), Hello(AppInfo.NAME, AppInfo.VERSION, game.gameId, game.name))
                }
                post("/tf/join") {
                    val request = call.read(JoinRequest.serializer()) ?: return@post
                    val game = card()
                    when {
                        request.gameId != game.gameId -> call.refuse(HttpStatusCode.NotFound, RefusalText.WRONG_GAME)
                        !SeatBook.sameSecret(request.joinKey, game.joinKey) -> call.refuse(HttpStatusCode.Forbidden, RefusalText.OLD_CODE)
                        else -> {
                            val seat = seats.newSeat(request.deviceName)
                            call.respondJson(JoinReply.serializer(), JoinReply(seat.info(game), seat.seatToken))
                        }
                    }
                }
                post("/tf/seat") {
                    val check = call.read(SeatCheck.serializer()) ?: return@post
                    val game = card()
                    val seat = seats.find(check.seatId, check.seatToken)
                    when {
                        check.gameId != game.gameId -> call.refuse(HttpStatusCode.NotFound, RefusalText.WRONG_GAME)
                        seat == null -> call.refuse(HttpStatusCode.Forbidden, RefusalText.UNKNOWN_SEAT)
                        else -> call.respondJson(SeatInfo.serializer(), seat.info(game))
                    }
                }
            }
        }.start(wait = false)
        port = chosen
        return chosen
    }

    /** Closes the door. Phones will see "Waiting for the Story Guide" (step 5). */
    fun stop() {
        server?.stop(gracePeriodMillis = 200, timeoutMillis = 1_000)
        server = null
        port = null
    }

    private fun Seat.info(game: GameCard) = SeatInfo(game.gameId, game.name, seatId, number)

    private suspend fun <T> ApplicationCall.respondJson(serializer: KSerializer<T>, value: T) =
        respondText(json.encodeToString(serializer, value), ContentType.Application.Json)

    private suspend fun ApplicationCall.refuse(status: HttpStatusCode, message: String) =
        respondText(json.encodeToString(Refusal.serializer(), Refusal(message)), ContentType.Application.Json, status)

    /** Reads a message from a phone, or answers "didn't understand" and returns null. */
    private suspend fun <T> ApplicationCall.read(serializer: KSerializer<T>): T? =
        runCatching { json.decodeFromString(serializer, receiveText()) }.getOrNull()
            ?: run { refuse(HttpStatusCode.BadRequest, RefusalText.BAD_REQUEST); null }

    private fun isFree(port: Int) = runCatching { ServerSocket(port).close() }.isSuccess

    companion object {
        const val DEFAULT_PORT = 47820
        const val PORT_TRIES = 10
    }
}
