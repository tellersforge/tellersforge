package org.tellersforge.screen.host

import java.io.File
import java.security.SecureRandom
import kotlin.random.asKotlinRandom
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.GameCard

/**
 * Where saved games live on the Story Guide's computer. Each game has its own
 * folder, named by its game id, with a `game-card.json` file inside.
 *
 * Default place: a "Teller's Forge Screen" folder in the user's home folder.
 */
class GameStore(val folder: File = defaultFolder()) {
    private val json = Json { prettyPrint = true }
    private val random = SecureRandom().asKotlinRandom()

    /** Every saved game's ID card. */
    fun all(): List<GameCard> =
        folder.listFiles().orEmpty().filter { it.isDirectory }.mapNotNull { load(it) }.sortedBy { it.name }

    /** Opens the saved game with this name, or makes a new one. The id and key never change once made. */
    fun openOrCreate(name: String): GameCard =
        all().firstOrNull { it.name.equals(name.trim(), ignoreCase = true) } ?: GameCard.new(name, random).also(::save)

    /** Gives a game a new join key and saves it. Old QR codes and seats stop working. */
    fun renewJoinKey(card: GameCard): GameCard = card.withNewJoinKey(random).also(::save)

    /** The seats saved with this game. */
    fun seatBook(card: GameCard) = SeatBook(File(File(folder, card.gameId), SEATS_FILE))

    /** The heroes, requests and notices saved with this game. */
    fun table(card: GameCard) = HostTable(File(File(folder, card.gameId), STATE_FILE))

    fun save(card: GameCard) {
        val dir = File(folder, card.gameId).apply { mkdirs() }
        val file = File(dir, CARD_FILE)
        val temp = File(dir, "$CARD_FILE.tmp")
        temp.writeText(json.encodeToString(GameCard.serializer(), card))
        // Write to a spare file first, then swap, so a crash can't leave half a file.
        if (!temp.renameTo(file)) {
            file.delete()
            check(temp.renameTo(file)) { "Couldn't save ${file.path}." }
        }
    }

    private fun load(dir: File): GameCard? {
        val file = File(dir, CARD_FILE)
        if (!file.isFile) return null
        return runCatching { json.decodeFromString(GameCard.serializer(), file.readText()) }.getOrNull()
    }

    companion object {
        const val CARD_FILE = "game-card.json"
        const val SEATS_FILE = "seats.json"
        const val STATE_FILE = "game-state.json"
        fun defaultFolder() = File(System.getProperty("user.home"), "Teller's Forge Screen/games")
    }
}
