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
import org.tellersforge.screen.game.adjust
import org.tellersforge.screen.game.changeCreature
import org.tellersforge.screen.game.move
import org.tellersforge.screen.game.removeCondition
import org.tellersforge.screen.game.removeFighter
import org.tellersforge.screen.game.restore
import org.tellersforge.screen.game.setAttack
import org.tellersforge.screen.game.setGroup

/** The game the host opens until game picking arrives: the Eggs Over Sunburn test game. */
private const val SAMPLE_GAME = "Eggs Over Sunburn"
private const val SAMPLE_PACK = "eggs-over-sunburn.json"

/** Starts the Story Guide host app on Windows or Debian. */
fun main() {
    val store = GameStore()
    val cardState = MutableStateFlow(store.openOrCreate(SAMPLE_GAME))
    val card = cardState.value
    val seatBook = store.seatBook(card)
    val table = store.table(card, GameStore.bundledPack(SAMPLE_PACK)).apply { addSampleHeroesIfEmpty() }
    val wiki = WikiLibrary.find()
    val server = HostServer({ cardState.value }, seatBook, table)
    val announcer = Announcer()
    val status = startHosting(card, server, announcer)
    Runtime.getRuntime().addShutdownHook(Thread { announcer.stop(); server.stop() })

    application {
        val seats by seatBook.seats.collectAsState()
        val game by table.view.collectAsState()
        val currentCard by cardState.collectAsState()
        var paused by remember { mutableStateOf(false) }
        var reminders by remember { mutableStateOf(emptyList<String>()) }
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
                override fun setTable(seatId: String, table: Boolean) = seatBook.setTable(seatId, table)
                override fun giveHero(seatId: String, heroId: String?) = seatBook.giveHero(seatId, heroId)
                override fun change(heroId: String, change: Change) { runCatching { table.storyGuideChange(heroId, change) } }
                override fun approve(requestId: Long) { runCatching { table.approve(requestId) } }
                override fun decline(requestId: Long) { runCatching { table.decline(requestId) } }
            }
        }
        val combatActions = remember {
            object : CombatActions {
                private fun safely(action: () -> Unit) { runCatching(action) }
                override fun startFight(encounterId: String?) = safely {
                    if (encounterId == null) table.startSampleFight() else table.startEncounter(encounterId)
                    reminders = emptyList()
                }
                override fun endFight() = safely { table.endFight(); reminders = emptyList() }
                override fun nextTurn() = safely {
                    val ended = table.nextTurn()
                    val names = table.view.value.combat?.fighters.orEmpty()
                    reminders = ended.map { c -> "${c.name} has worn off ${names.firstOrNull { it.id == c.fighterId }?.name ?: ""}".trim() }
                }
                override fun move(fighterId: String, by: Int) = safely { table.updateFight { it.move(fighterId, by) } }
                override fun setGroup(fighterId: String, group: String) = safely { table.updateFight { it.setGroup(fighterId, group) } }
                override fun setAttack(attackerId: String, targetId: String) = safely { table.updateFight { it.setAttack(attackerId, targetId) } }
                override fun creatureLife(fighterId: String, by: Int) = safely { table.updateFight { c -> c.changeCreature(fighterId) { it.adjust("Life", by) } } }
                override fun creatureRestore(fighterId: String, stat: String) = safely { table.updateFight { c -> c.changeCreature(fighterId) { it.restore(stat) } } }
                override fun heroChange(heroId: String, change: Change) = safely { table.storyGuideChange(heroId, change) }
                override fun addCondition(fighterId: String, name: String, rounds: Int) = safely { table.addCondition(fighterId, name, rounds) }
                override fun removeCondition(fighterId: String, name: String) = safely { table.updateFight { it.removeCondition(fighterId, name) } }
                override fun removeFighter(fighterId: String) = safely { table.updateFight { it.removeFighter(fighterId) } }
                override val bestiaryFolder: String? get() = wiki.folder?.path
                override fun searchBestiary(query: String) = runCatching { wiki.search(query, limit = 8) }.getOrDefault(emptyList())
                override fun addCreature(creatureId: String) = safely {
                    wiki.creatures.firstOrNull { it.creature.id == creatureId }?.let { table.addCreature(it.creature) }
                }
            }
        }
        Window(
            onCloseRequest = ::exitApplication,
            title = AppInfo.NAME,
            state = rememberWindowState(width = 1100.dp, height = 800.dp),
        ) {
            HostScreen(status, currentCard, paused, seats, game, table.encounters, reminders, actions, combatActions)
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
