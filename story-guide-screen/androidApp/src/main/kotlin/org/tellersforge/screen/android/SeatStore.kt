package org.tellersforge.screen.android

import android.content.Context
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.SeatTicket

/**
 * Keeps this phone's seat ticket in the app's private storage, so the phone
 * never has to rescan the QR code for the same game.
 */
class SeatStore(context: Context) {
    private val prefs = context.getSharedPreferences("seat", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }

    fun load(): SeatTicket? =
        prefs.getString(KEY, null)?.let { runCatching { json.decodeFromString(SeatTicket.serializer(), it) }.getOrNull() }

    fun save(ticket: SeatTicket) {
        prefs.edit().putString(KEY, json.encodeToString(SeatTicket.serializer(), ticket)).apply()
    }

    fun clear() {
        prefs.edit().remove(KEY).apply()
    }

    private companion object {
        const val KEY = "ticket"
    }
}
