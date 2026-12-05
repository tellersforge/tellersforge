package org.tellersforge.screen.host

import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.JoinLink

/** The game the host opens until game picking arrives. Made-up sample name. */
private const val SAMPLE_GAME = "The Ember Bridge"

/** Starts the Story Guide host app on Windows or Debian. */
fun main() {
    val status = startHosting()
    application {
        Window(
            onCloseRequest = ::exitApplication,
            title = AppInfo.NAME,
            state = rememberWindowState(width = 900.dp, height = 640.dp),
        ) {
            HostScreen(status)
        }
    }
}

/** Opens (or makes) the saved game, opens the door on the Wi-Fi, and builds the QR code text. */
private fun startHosting(): HostStatus {
    val card = GameStore().openOrCreate(SAMPLE_GAME)
    val address = Network.homeAddresses().firstOrNull()
        ?: return HostStatus.Problem(card.name, "This computer doesn't seem to be on a home network. Check the Wi-Fi or cable.")
    return try {
        val server = HostServer(card)
        val port = server.start()
        Runtime.getRuntime().addShutdownHook(Thread { server.stop() })
        HostStatus.Hosting(card.name, "$address:$port", JoinLink.of(card, address, port).toText())
    } catch (e: Exception) {
        HostStatus.Problem(card.name, "Couldn't open the connection: ${e.message}")
    }
}
