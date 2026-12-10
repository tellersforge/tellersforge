package org.tellersforge.screen.host

import java.io.File
import java.security.SecureRandom
import kotlin.random.asKotlinRandom
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.game.StoryPack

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

    /** The game the app opens at start: the one picked last, else [fallback] (opened or made). */
    fun current(fallback: String): GameCard {
        val id = File(folder, CURRENT_FILE).takeIf { it.isFile }?.readText()?.trim().orEmpty()
        return all().firstOrNull { it.gameId == id } ?: openOrCreate(fallback)
    }

    /** Makes [card] the game the app opens at start. */
    fun setCurrent(card: GameCard) {
        folder.mkdirs()
        File(folder, CURRENT_FILE).writeText(card.gameId)
    }

    /**
     * Makes a new, empty game called [name] (no story, no heroes) and makes it the
     * current one. Throws with a plain message if the name is empty or already used.
     */
    fun newGame(name: String): GameCard {
        val n = name.trim()
        require(n.isNotEmpty()) { "Give the new game a name." }
        require(all().none { it.name.equals(n, ignoreCase = true) }) { "There is already a game called $n." }
        return GameCard.new(n, random).also { save(it); setCurrent(it) }
    }

    /** Gives a game a new join key and saves it. Old QR codes and seats stop working. */
    fun renewJoinKey(card: GameCard): GameCard = card.withNewJoinKey(random).also(::save)

    /** The seats saved with this game. */
    fun seatBook(card: GameCard) = SeatBook(File(File(folder, card.gameId), SEATS_FILE))

    /** The heroes, requests and notices saved with this game. */
    fun table(card: GameCard, pack: StoryPack? = null) = HostTable(File(File(folder, card.gameId), STATE_FILE), pack)

    /**
     * The story zip the Story Guide opened for this game, copied into the game's
     * folder as story.zip so the game still opens if the original is moved.
     */
    fun storyFile(card: GameCard) = File(File(folder, card.gameId), STORY_FILE)

    /** The AI helper's notes for this game: scene, summary, tips and cards. */
    fun aiNotesFile(card: GameCard) = File(File(folder, card.gameId), AI_NOTES_FILE)

    /** The context map the Story Guide pasted in for this game. */
    fun contextMapFile(card: GameCard) = File(File(folder, card.gameId), StoryZip.CONTEXT_MAP)

    /** Copies a story zip into the game's folder after checking that it opens. */
    fun useStory(card: GameCard, zip: File, wiki: WikiLibrary?): StoryZip {
        val story = StoryZip.open(zip, wiki)
        val target = storyFile(card).apply { parentFile.mkdirs() }
        if (zip.canonicalFile != target.canonicalFile) zip.copyTo(target, overwrite = true)
        return story
    }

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
        const val STORY_FILE = "story.zip"
        const val AI_NOTES_FILE = "ai-notes.json"
        /** Beside the games: which game the app opens at start. */
        const val CURRENT_FILE = "current-game.txt"
        fun defaultFolder() = File(System.getProperty("user.home"), "Teller's Forge Screen/games")
    }
}
