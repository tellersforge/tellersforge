package org.tellersforge.screen.host

import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import java.awt.Toolkit
import java.awt.datatransfer.StringSelection
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.JoinLink

/** The game the host opens until game picking arrives. Made-up sample name. */
private const val SAMPLE_GAME = "The Ember Bridge"

/** Starts the Story Guide host app on Windows or Debian. */
fun main() {
    val store = GameStore()
    val card = store.openOrCreate(SAMPLE_GAME)
    val seatBook = store.seatBook(card)
    val status = startHosting(card, seatBook)
    application {
        val seats by seatBook.seats.collectAsState()
        Window(
            onCloseRequest = ::exitApplication,
            title = AppInfo.NAME,
            state = rememberWindowState(width = 900.dp, height = 760.dp),
        ) {
            HostScreen(status, seats, onCopyJoinLink = ::copyToClipboard)
        }
    }
}

/** Opens the door on the Wi-Fi and builds the QR code text. */
private fun startHosting(card: org.tellersforge.screen.connect.GameCard, seatBook: SeatBook): HostStatus {
    val address = Network.homeAddresses().firstOrNull()
        ?: return HostStatus.Problem(card.name, "This computer doesn't seem to be on a home network. Check the Wi-Fi or cable.")
    return try {
        val server = HostServer({ card }, seatBook)
        val port = server.start()
        Runtime.getRuntime().addShutdownHook(Thread { server.stop() })
        HostStatus.Hosting(card.name, "$address:$port", JoinLink.of(card, address, port).toText())
    } catch (e: Exception) {
        HostStatus.Problem(card.name, "Couldn't open the connection: ${e.message}")
    }
}

/** Puts text on the computer's clipboard. The Android emulator shares this clipboard. */
private fun copyToClipboard(text: String) {
    Toolkit.getDefaultToolkit().systemClipboard.setContents(StringSelection(text), null)
}
