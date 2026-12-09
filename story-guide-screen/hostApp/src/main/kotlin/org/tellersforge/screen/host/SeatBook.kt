package org.tellersforge.screen.host

import java.io.File
import java.security.MessageDigest
import java.security.SecureRandom
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.json.Json

/** One phone's permanent seat at one game. [heroId] is the hero the Story Guide gave it, if any. */
@Serializable
data class Seat(
    val seatId: String,
    val seatToken: String,
    val number: Int,
    val deviceName: String,
    val heroId: String? = null,
    /** True when the Story Guide uses this device as the shared Table screen. */
    val table: Boolean = false,
)

/**
 * The list of seats for one game, saved as `seats.json` in the game's folder,
 * so phones are let back in after the host is closed for days.
 */
class SeatBook(private val file: File) {
    private val json = Json { prettyPrint = true }
    private val random = SecureRandom()
    private val state = MutableStateFlow(load())

    /** Every seat, live: the host window redraws when this changes. */
    val seats: StateFlow<List<Seat>> = state.asStateFlow()

    private val seenState = MutableStateFlow<Map<String, Long>>(emptyMap())

    /** When each seat's device last talked to the host (milliseconds), so the Story Guide can tell which seat is live. Not saved. */
    val seen: StateFlow<Map<String, Long>> = seenState.asStateFlow()

    /** A seat's device just talked to the host. Updates at most every few seconds per seat. */
    fun saw(seatId: String, now: Long = System.currentTimeMillis()) {
        val last = seenState.value[seatId]
        if (last == null || now - last >= SEEN_STEP_MS) seenState.value = seenState.value + (seatId to now)
    }

    /** A new phone joins: give it the next seat number and a secret token. */
    @Synchronized
    fun newSeat(deviceName: String): Seat {
        val number = (state.value.maxOfOrNull { it.number } ?: 0) + 1
        val seat = Seat(token(9), token(24), number, deviceName.take(60).ifBlank { "Phone" })
        update(state.value + seat)
        saw(seat.seatId)
        return seat
    }

    /** A returning phone shows its ticket. Returns its seat, or null if the ticket isn't valid. */
    fun find(seatId: String, seatToken: String): Seat? =
        if (seatId.isEmpty() || seatToken.isEmpty()) null
        else state.value.firstOrNull { it.seatId == seatId && sameSecret(it.seatToken, seatToken) }

    /** The Story Guide gives a seat a hero (or takes it away with null). */
    @Synchronized
    fun giveHero(seatId: String, heroId: String?) =
        update(state.value.map { if (it.seatId == seatId) it.copy(heroId = heroId) else it })

    /** The Story Guide makes a device the Table screen (no hero, display only), or a player screen again. */
    @Synchronized
    fun setTable(seatId: String, table: Boolean) =
        update(state.value.map { if (it.seatId == seatId) it.copy(table = table, heroId = if (table) null else it.heroId) else it })

    /** The Story Guide removes a seat (lost phone, player left). */
    @Synchronized
    fun remove(seatId: String) = update(state.value.filter { it.seatId != seatId })

    private fun update(seats: List<Seat>) {
        file.parentFile?.mkdirs()
        val temp = File(file.path + ".tmp")
        temp.writeText(json.encodeToString(ListSerializer(Seat.serializer()), seats))
        if (!temp.renameTo(file)) {
            file.delete()
            check(temp.renameTo(file)) { "Couldn't save ${file.path}." }
        }
        state.value = seats
    }

    private fun load(): List<Seat> =
        if (!file.isFile) emptyList()
        else runCatching { json.decodeFromString(ListSerializer(Seat.serializer()), file.readText()) }.getOrDefault(emptyList())

    private fun token(bytes: Int): String {
        val raw = ByteArray(bytes).also(random::nextBytes)
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(raw)
    }

    companion object {
        /** Compares secrets in a way that doesn't leak how many letters matched. */
        fun sameSecret(a: String, b: String) = MessageDigest.isEqual(a.toByteArray(), b.toByteArray())

        /** How often [saw] moves a seat's time along. */
        const val SEEN_STEP_MS = 3_000L

        /** "connected" while the device keeps talking (phones ask every few seconds), otherwise how long ago. */
        fun seenText(last: Long?, now: Long = System.currentTimeMillis()): String = when {
            last == null -> "not seen since the host started"
            now - last < 20_000 -> "connected"
            now - last < 120_000 -> "seen ${(now - last) / 1000} s ago"
            else -> "seen ${(now - last) / 60_000} min ago"
        }
    }
}
