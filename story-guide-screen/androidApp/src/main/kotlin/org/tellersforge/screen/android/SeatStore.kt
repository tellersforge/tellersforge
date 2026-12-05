package org.tellersforge.screen.android

import android.content.Context
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.game.Hero

/**
 * Keeps this phone's seat ticket, its last known hero sheet and its settings in
 * the app's private storage. The ticket means the phone never rescans for the
 * same game; the last sheet shows at once when the app opens.
 */
class SeatStore(context: Context) {
    private val prefs = context.getSharedPreferences("seat", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }

    fun load(): SeatTicket? =
        prefs.getString(TICKET, null)?.let { runCatching { json.decodeFromString(SeatTicket.serializer(), it) }.getOrNull() }

    fun save(ticket: SeatTicket) {
        prefs.edit().putString(TICKET, json.encodeToString(SeatTicket.serializer(), ticket)).apply()
    }

    /** Leaving the game forgets the ticket, the last sheet and the notice count. */
    fun clear() {
        prefs.edit().remove(TICKET).remove(HERO).remove(LAST_NOTICE).apply()
    }

    /** The number of the last notice this phone has shown, for "While you were away". */
    var lastNotice: Long
        get() = prefs.getLong(LAST_NOTICE, 0)
        set(value) = prefs.edit().putLong(LAST_NOTICE, value).apply()

    /** The last hero sheet the host sent, shown at once on opening. */
    var lastHero: Hero?
        get() = prefs.getString(HERO, null)?.let { runCatching { json.decodeFromString(Hero.serializer(), it) }.getOrNull() }
        set(value) {
            if (value == null) prefs.edit().remove(HERO).apply()
            else prefs.edit().putString(HERO, json.encodeToString(Hero.serializer(), value)).apply()
        }

    /** Keep screen on: off by default in Player mode. */
    var keepScreenOn: Boolean
        get() = prefs.getBoolean(KEEP_ON, false)
        set(value) = prefs.edit().putBoolean(KEEP_ON, value).apply()

    private companion object {
        const val TICKET = "ticket"
        const val HERO = "hero"
        const val LAST_NOTICE = "lastNotice"
        const val KEEP_ON = "keepScreenOn"
    }
}
