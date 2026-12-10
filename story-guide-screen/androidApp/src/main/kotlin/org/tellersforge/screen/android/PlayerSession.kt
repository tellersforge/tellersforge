package org.tellersforge.screen.android

import android.content.Context
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.game.BattleView
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Stat
import org.tellersforge.screen.game.Notice
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.TableView

/** The connection dot: green = live, amber = reconnecting or waiting. */
enum class Link { LIVE, RECONNECTING, PAUSED }

/** Everything the hero sheet page shows. */
data class SheetView(
    val ticket: SeatTicket,
    val hero: Hero?,
    val link: Link = Link.RECONNECTING,
    val waiting: List<Request> = emptyList(),
    /** The fight as this player sees it, or null when nobody is fighting. */
    val battle: BattleView? = null,
    /** Set when the Story Guide made this device the Table screen. */
    val table: TableView? = null,
    /** The Table screen's map, once fetched. */
    val spotlightPicture: ByteArray? = null,
    /** The picture shown over the map, once fetched. */
    val overlayPicture: ByteArray? = null,
    /** The enemies' pictures in the battle windows, by key. */
    val faces: Map<String, ByteArray> = emptyMap(),
    /** Notices that arrived while the app was closed or the screen was off. */
    val whileAway: List<Notice> = emptyList(),
    /** The latest few notices while the app is open, such as "Life −2 (Story Guide)". */
    val recent: List<Notice> = emptyList(),
    /** A one-line message for the player, such as a refused request. */
    val message: String? = null,
    /** What the player has typed into the new-hero form. Kept here so a Decline doesn't wipe it. */
    val draft: HeroDraft = HeroDraft(),
    /** The name of the new hero this player sent up, while it waits for the Story Guide. */
    val startingHero: String? = null,
    /** The seat was removed or the game changed: the phone must join again. */
    val seatLost: String? = null,
    /** The game's look, sent by the Story Guide's computer. */
    val skin: SkinId = SkinId.Plain,
)

/** The stats every Teller's Forge hero has (rules, chapter 6). Life and Courage are needed; the rest may be "none", such as Parry with only a gun. */
val STARTING_STATS = listOf("Life", "Attack", "Parry", "Dodge", "Armour", "Courage", "Ranged Attack", "Luck")
val NEEDED_STATS = setOf("Life", "Courage")

/** The new-hero form as typed so far. [numbers] lines up with [STARTING_STATS]. */
data class HeroDraft(
    val name: String = "",
    val numbers: List<String> = STARTING_STATS.map { "" },
    val items: String = "",
)

/**
 * Keeps one phone in step with the host: asks for its hero sheet every second or
 * so while the app is on screen, shows changes, and finds the host again if it
 * moved to a new address. Nothing runs while the app is in the background.
 */
class PlayerSession(private val context: Context, private val store: SeatStore, private val host: HostClient, ticket: SeatTicket) {
    private val state = MutableStateFlow(SheetView(ticket, store.lastHero))
    val view: StateFlow<SheetView> = state.asStateFlow()

    /**
     * Runs while the app is on screen. [returning] is true when the app was just
     * opened or the screen woke up, so new notices go under "While you were away".
     */
    suspend fun run() {
        var returning = true
        var failures = 0
        while (true) {
            val ticket = state.value.ticket
            val seenBefore = store.lastNotice
            when (val answer = host.sheet(ticket, seenBefore)) {
                is Answer.Yes -> {
                    failures = 0
                    val reply = answer.value
                    // A brand-new seat has seen nothing yet: don't list the hero's whole history as "while you were away".
                    val away = returning && seenBefore > 0
                    reply.notices.lastOrNull()?.let { store.lastNotice = it.number }
                    store.lastHero = reply.hero
                    state.update { old ->
                        // A new hero that stopped waiting without becoming this seat's hero was declined.
                        val declined = old.startingHero != null && reply.startingHero == null && reply.hero == null
                        old.copy(
                            startingHero = reply.startingHero,
                            message = if (declined) "The Story Guide didn't accept ${old.startingHero}. Talk it over, then send it again." else old.message,
                            hero = reply.hero,
                            // Once the hero is accepted the form is done with.
                            draft = if (reply.hero != null) HeroDraft() else old.draft,
                            link = Link.LIVE,
                            waiting = reply.waiting,
                            battle = reply.battle,
                            table = reply.table,
                            skin = reply.skin,
                            whileAway = if (away) old.whileAway + reply.notices else old.whileAway,
                            recent = if (away) old.recent else (old.recent + reply.notices).takeLast(3),
                        )
                    }
                    returning = false
                    showTablePictures(ticket, reply.table)
                }
                Answer.Paused -> state.update { it.copy(link = Link.PAUSED) }
                is Answer.No -> {
                    state.update { it.copy(seatLost = answer.message) }
                    return
                }
                is Answer.NoHost -> {
                    failures++
                    android.util.Log.w("TellersForge", "Sheet request failed ($failures in a row): ${answer.cause}")
                    // One slow answer on busy WiFi isn't worth a warning: say "Reconnecting…" only after two misses in a row.
                    if (failures >= 2) state.update { it.copy(link = Link.RECONNECTING) }
                    // After a few misses, look for the game by name in case the computer's address changed.
                    if (failures % 3 == 0) {
                        findGameOnWifi(context, ticket.gameId)?.let { (newHost, newPort) ->
                            if (newHost != ticket.host || newPort != ticket.port) {
                                val moved = ticket.copy(host = newHost, port = newPort)
                                store.save(moved)
                                state.update { it.copy(ticket = moved) }
                            }
                        }
                    }
                }
            }
            delay(if (state.value.link == Link.LIVE) LIVE_PAUSE else RETRY_PAUSE)
        }
    }

    private val pictureCache = LinkedHashMap<String, ByteArray>()

    /** Fetches the Table's pictures (map, overlay, enemies) once each and keeps the last few. */
    private suspend fun showTablePictures(ticket: SeatTicket, table: org.tellersforge.screen.game.TableView?) {
        suspend fun fetch(key: String?): ByteArray? {
            if (key == null) return null
            return pictureCache[key] ?: (host.picture(ticket, key) as? Answer.Yes)?.value?.also {
                pictureCache[key] = it
                while (pictureCache.size > 16) pictureCache.remove(pictureCache.keys.first())
            }
        }
        val map = fetch(table?.picture)
        val overlay = fetch(table?.overlayPicture)
        val keys = table?.battles.orEmpty().flatMap { b -> b.fighters.mapNotNull { it.picture } }.distinct()
        val faces = keys.mapNotNull { k -> fetch(k)?.let { k to it } }.toMap()
        state.update { it.copy(spotlightPicture = map, overlayPicture = overlay, faces = faces) }
    }

    /** The player asks for a change. It waits for the Story Guide's Approve or Decline. */
    suspend fun ask(change: Change) {
        when (val answer = host.ask(state.value.ticket, change)) {
            is Answer.Yes -> state.update { it.copy(waiting = it.waiting + answer.value, message = null) }
            is Answer.No -> state.update { it.copy(message = answer.message) }
            Answer.Paused -> state.update { it.copy(message = "The Story Guide has paused hosting. Try again in a moment.") }
            is Answer.NoHost -> state.update { it.copy(message = "Can't reach the Story Guide right now. Try again in a moment.") }
        }
    }

    /** The player sends up a new hero they typed in. It waits for the Story Guide's Accept or Decline. */
    suspend fun sendHero(name: String, stats: List<Stat>, items: List<Item>) {
        when (val answer = host.sendHero(state.value.ticket, name, stats, items)) {
            is Answer.Yes -> state.update { it.copy(startingHero = answer.value.hero.name, message = null) }
            is Answer.No -> state.update { it.copy(message = answer.message) }
            Answer.Paused -> state.update { it.copy(message = "The Story Guide has paused hosting. Try again in a moment.") }
            is Answer.NoHost -> state.update { it.copy(message = "Can't reach the Story Guide right now. Try again in a moment.") }
        }
    }

    fun updateDraft(draft: HeroDraft) = state.update { it.copy(draft = draft) }

    fun gotIt() = state.update { it.copy(whileAway = emptyList()) }

    fun clearMessage() = state.update { it.copy(message = null) }

    private companion object {
        const val LIVE_PAUSE = 1_500L
        const val RETRY_PAUSE = 3_000L
    }
}
