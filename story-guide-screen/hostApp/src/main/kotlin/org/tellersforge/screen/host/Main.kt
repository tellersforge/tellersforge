package org.tellersforge.screen.host

import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import java.awt.Toolkit
import java.awt.datatransfer.StringSelection
import kotlinx.coroutines.flow.MutableStateFlow
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.game.Change

/** The game the host opens until game picking arrives. Made-up sample name. */
private const val SAMPLE_GAME = "The Ember Bridge"

/** Starts the Story Guide host app on Windows or Debian. */
fun main() {
    val store = GameStore()
    val cardState = MutableStateFlow(store.openOrCreate(SAMPLE_GAME))
    val card = cardState.value
    val seatBook = store.seatBook(card)
    val table = store.table(card).apply { addSampleHeroesIfEmpty() }
    val server = HostServer({ cardState.value }, seatBook, table)
    val announcer = Announcer()
    val status = startHosting(card, server, announcer)
    Runtime.getRuntime().addShutdownHook(Thread { announcer.stop(); server.stop() })

    application {
        val seats by seatBook.seats.collectAsState()
        val game by table.view.collectAsState()
        val currentCard by cardState.collectAsState()
        var paused by remember { mutableStateOf(false) }
        val actions = remember {
            object : HostActions {
                override fun copyJoinLink(text: String) =
                    Toolkit.getDefaultToolkit().systemClipboard.setContents(StringSelection(text), null)
                override fun setPaused(value: Boolean) {
                    server.paused = value
                    paused = value
                }
                override fun newJoinCode() { cardState.value = store.renewJoinKey(cardState.value) }
                override fun removeSeat(seatId: String) = seatBook.remove(seatId)
                override fun giveHero(seatId: String, heroId: String?) = seatBook.giveHero(seatId, heroId)
                override fun change(heroId: String, change: Change) { runCatching { table.storyGuideChange(heroId, change) } }
                override fun approve(requestId: Long) { runCatching { table.approve(requestId) } }
                override fun decline(requestId: Long) { runCatching { table.decline(requestId) } }
            }
        }
        Window(
            onCloseRequest = ::exitApplication,
            title = AppInfo.NAME,
            state = rememberWindowState(width = 1100.dp, height = 800.dp),
        ) {
            HostScreen(status, currentCard, paused, seats, game, actions)
        }
    }
}

/** Opens the door on the Wi-Fi, announces the game by name, and builds the QR code text. */
private fun startHosting(card: GameCard, server: HostServer, announcer: Announcer): HostStatus {
    val address = Network.homeAddresses().firstOrNull()
        ?: return HostStatus.Problem(card.name, "This computer doesn't seem to be on a home network. Check the Wi-Fi or cable.")
    return try {
        val port = server.start()
        announcer.start(card, address, port)
        HostStatus.Hosting(card.name, address, port)
    } catch (e: Exception) {
        HostStatus.Problem(card.name, "Couldn't open the connection: ${e.message}")
    }
}
