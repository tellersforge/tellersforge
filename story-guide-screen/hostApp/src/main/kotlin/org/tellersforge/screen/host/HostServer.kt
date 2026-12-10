package org.tellersforge.screen.host

import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.withCharset
import io.ktor.server.response.header
import io.ktor.server.response.respond
import io.ktor.server.response.respondRedirect
import io.ktor.server.application.ApplicationCall
import io.ktor.server.cio.CIO
import io.ktor.server.engine.EmbeddedServer
import io.ktor.server.engine.embeddedServer
import io.ktor.server.request.receiveText
import io.ktor.server.response.respondBytes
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
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.JoinReply
import org.tellersforge.screen.connect.JoinRequest
import org.tellersforge.screen.connect.Refusal
import org.tellersforge.screen.connect.RefusalText
import org.tellersforge.screen.connect.SeatCheck
import org.tellersforge.screen.connect.SeatInfo
import org.tellersforge.screen.connect.SheetAsk
import org.tellersforge.screen.connect.SheetReply
import org.tellersforge.screen.connect.ChangeAsk
import org.tellersforge.screen.connect.HeroAsk
import org.tellersforge.screen.connect.PictureAsk
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.StartingHero

/**
 * The host's "front door" on the home Wi-Fi. Phones knock here.
 *
 * - `/tf/hello`: "who are you?" Answers with the game's name, never the key.
 * - `/tf/join`: a new phone shows the join key from the QR code and gets a seat.
 * - `/tf/seat`: a returning phone shows its seat ticket and is let back in.
 * - `/tf/sheet`: a phone asks for its own hero sheet and new notices (every second or two).
 * - `/tf/ask`: a phone asks for a change; it waits for the Story Guide's Approve or Decline.
 * - `/play`: the browser player and Table page, for devices without the app. It
 *   uses the same doors. The QR code's link opens it.
 */
class HostServer(
    private val card: () -> GameCard,
    private val seats: SeatBook,
    private val table: HostTable,
    private val pictures: Pictures? = null,
) {
    private val json = Json { ignoreUnknownKeys = true }
    private val playPage: ByteArray? by lazy { HostServer::class.java.getResourceAsStream("/web/play.html")?.use { it.readBytes() } }
    private val iconPng: ByteArray? by lazy { HostServer::class.java.getResourceAsStream("/web/icon.png")?.use { it.readBytes() } }
    private var server: EmbeddedServer<*, *>? = null

    /**
     * Paused: the door stays open, but phones are told "the Story Guide has paused
     * hosting" and wait. They come back on their own when hosting resumes.
     */
    @Volatile
    var paused: Boolean = false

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
                get("/") { call.respondRedirect(JoinLink.WEB_PATH) }
                get(JoinLink.WEB_PATH) {
                    val page = playPage ?: return@get call.respond(HttpStatusCode.NotFound)
                    call.response.header(HttpHeaders.CacheControl, "no-store")
                    call.respondBytes(page, ContentType.Text.Html.withCharset(Charsets.UTF_8))
                }
                get("/icon.png") {
                    val icon = iconPng ?: return@get call.respond(HttpStatusCode.NotFound)
                    call.respondBytes(icon, ContentType.Image.PNG)
                }
                // The skins for the browser page: their painters (skins/ in the Teller's Forge project,
                // copied in by the build) and fonts. Only plain file names, so nothing else can be read.
                get("/skin/{file}") {
                    val name = call.parameters["file"].orEmpty()
                    if (!Regex("[A-Za-z0-9._-]+\\.(js|ttf)").matches(name)) return@get call.respond(HttpStatusCode.NotFound)
                    val folder = if (name.endsWith(".js")) "/web/skin/" else "/web/fonts/"
                    val bytes = HostServer::class.java.getResourceAsStream(folder + name)?.use { it.readBytes() }
                        ?: return@get call.respond(HttpStatusCode.NotFound)
                    call.response.header(HttpHeaders.CacheControl, "max-age=86400")
                    call.respondBytes(bytes, if (name.endsWith(".js")) ContentType.Application.JavaScript else ContentType("font", "ttf"))
                }
                // Every skin's own painters (skins/<skin>/*.js, copied in by the build), the app's
                // catalogue of them and the list of scripts in load order. One folder deep, plain names only.
                get("/skins/{dir}/{file}") {
                    val dir = call.parameters["dir"].orEmpty()
                    val name = call.parameters["file"].orEmpty()
                    if (!Regex("[A-Za-z0-9_-]+").matches(dir) || !Regex("[A-Za-z0-9._-]+\\.(js|txt)").matches(name) || name.startsWith("."))
                        return@get call.respond(HttpStatusCode.NotFound)
                    val bytes = HostServer::class.java.getResourceAsStream("/web/skins/$dir/$name")?.use { it.readBytes() }
                        ?: return@get call.respond(HttpStatusCode.NotFound)
                    call.response.header(HttpHeaders.CacheControl, "max-age=86400")
                    call.respondBytes(bytes, if (name.endsWith(".js")) ContentType.Application.JavaScript else ContentType.Text.Plain)
                }
                get("/tf/hello") {
                    val game = card()
                    call.respondJson(Hello.serializer(), Hello(AppInfo.NAME, AppInfo.VERSION, game.gameId, game.name))
                }
                post("/tf/join") {
                    val request = call.read(JoinRequest.serializer()) ?: return@post
                    val game = card()
                    when {
                        paused -> call.refuse(HttpStatusCode.ServiceUnavailable, RefusalText.PAUSED)
                        request.gameId != game.gameId -> call.refuse(HttpStatusCode.NotFound, RefusalText.WRONG_GAME)
                        !SeatBook.sameSecret(request.joinKey, game.joinKey) -> call.refuse(HttpStatusCode.Forbidden, RefusalText.OLD_CODE)
                        else -> {
                            // Scanning again with a valid old ticket gives back the same seat.
                            val seat = seats.find(request.seatId, request.seatToken)?.also { seats.saw(it.seatId) }
                                ?: seats.newSeat(request.deviceName)
                            call.respondJson(JoinReply.serializer(), JoinReply(seat.info(game), seat.seatToken))
                        }
                    }
                }
                post("/tf/seat") {
                    val check = call.read(SeatCheck.serializer()) ?: return@post
                    val seat = call.seatFor(check) ?: return@post
                    call.respondJson(SeatInfo.serializer(), seat.info(card()))
                }
                post("/tf/sheet") {
                    val ask = call.read(SheetAsk.serializer()) ?: return@post
                    val seat = call.seatFor(ask.seat) ?: return@post
                    val reply = if (seat.table) table.tableFor(seat.number, card().name) else table.sheetFor(seat.number, seat.heroId, ask.afterNotice, seat.seatId)
                    call.respondJson(SheetReply.serializer(), reply)
                }
                post("/tf/ask") {
                    val ask = call.read(ChangeAsk.serializer()) ?: return@post
                    val seat = call.seatFor(ask.seat) ?: return@post
                    val heroId = seat.heroId ?: return@post call.refuse(HttpStatusCode.Conflict, RefusalText.NO_HERO)
                    // A player can only ever ask about their own hero: the hero comes from the seat, not the phone.
                    val request = try {
                        table.playerRequest(heroId, ask.change)
                    } catch (e: IllegalArgumentException) {
                        return@post call.refuse(HttpStatusCode.Conflict, e.message ?: RefusalText.BAD_REQUEST)
                    } catch (e: IllegalStateException) {
                        return@post call.refuse(HttpStatusCode.Conflict, e.message ?: RefusalText.BAD_REQUEST)
                    }
                    call.respondJson(Request.serializer(), request)
                }
                post("/tf/picture") {
                    val ask = call.read(PictureAsk.serializer()) ?: return@post
                    call.seatFor(ask.seat) ?: return@post
                    // Only pictures of creatures in the fight right now: a phone can't browse the computer.
                    val bytes = if (ask.key in table.picturesInPlay()) pictures?.bytes(ask.key) else null
                    if (bytes == null) return@post call.refuse(HttpStatusCode.NotFound, RefusalText.NO_PICTURE)
                    call.respondBytes(bytes, ContentType.parse(Pictures.contentType(ask.key)))
                }
                post("/tf/hero") {
                    val ask = call.read(HeroAsk.serializer()) ?: return@post
                    val seat = call.seatFor(ask.seat) ?: return@post
                    if (seat.heroId != null) return@post call.refuse(HttpStatusCode.Conflict, RefusalText.HAS_HERO)
                    val hero = runCatching { Hero("new", ask.name.trim().take(60), ask.stats, ask.items) }.getOrNull()
                    if (hero == null || hero.name.isBlank() || hero.stats.isEmpty() || hero.stats.size > 30 || hero.items.size > 100) {
                        return@post call.refuse(HttpStatusCode.Conflict, RefusalText.BAD_HERO)
                    }
                    call.respondJson(StartingHero.serializer(), table.submitStartingHero(hero, seat.seatId))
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

    /** Checks a phone's seat ticket. Answers "no" and returns null if it isn't valid. */
    private suspend fun ApplicationCall.seatFor(check: SeatCheck): Seat? {
        val seat = seats.find(check.seatId, check.seatToken)
        return when {
            paused -> null.also { refuse(HttpStatusCode.ServiceUnavailable, RefusalText.PAUSED) }
            check.gameId != card().gameId -> null.also { refuse(HttpStatusCode.NotFound, RefusalText.WRONG_GAME) }
            seat == null -> null.also { refuse(HttpStatusCode.Forbidden, RefusalText.UNKNOWN_SEAT) }
            else -> seat.also { seats.saw(it.seatId) }
        }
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
