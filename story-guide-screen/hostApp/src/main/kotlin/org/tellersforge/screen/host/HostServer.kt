package org.tellersforge.screen.host

import io.ktor.http.ContentType
import io.ktor.server.cio.CIO
import io.ktor.server.engine.EmbeddedServer
import io.ktor.server.engine.embeddedServer
import io.ktor.server.response.respondText
import io.ktor.server.routing.get
import io.ktor.server.routing.routing
import java.net.BindException
import java.net.ServerSocket
import kotlinx.serialization.json.Json
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.connect.Hello

/**
 * The host's "front door" on the home Wi-Fi. Phones knock here to join.
 *
 * For now it only answers "who are you?" at `/tf/hello`. Joining with the
 * key and the live hero sheet come in steps 3 and 4.
 */
class HostServer(private val card: GameCard) {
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
        val hello = Json.encodeToString(Hello.serializer(), Hello(AppInfo.NAME, AppInfo.VERSION, card.gameId, card.name))
        server = embeddedServer(CIO, port = chosen, host = "0.0.0.0") {
            routing {
                get("/tf/hello") { call.respondText(hello, ContentType.Application.Json) }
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

    private fun isFree(port: Int) = runCatching { ServerSocket(port).close() }.isSuccess

    companion object {
        const val DEFAULT_PORT = 47820
        const val PORT_TRIES = 10
    }
}
