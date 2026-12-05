package org.tellersforge.screen.host

import java.io.File
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.Json
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Game
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.Stat

/**
 * The host's master copy of the game (the rule book from step 1), saved to
 * `game-state.json` after every change so nothing is lost if the computer
 * shuts down. Phones and the Story Guide's clicks both come through here,
 * one at a time.
 */
class HostTable(private val file: File) {
    private val json = Json { prettyPrint = true }
    private val game = Game(load())
    private val state = MutableStateFlow(game.save())

    /** Everything, live: the host window redraws when this changes. */
    val view: StateFlow<GameSave> = state.asStateFlow()

    /** Rule 1: the Story Guide's change applies at once; the player gets a notice. */
    @Synchronized
    fun storyGuideChange(heroId: String, change: Change) = changed { game.storyGuideChange(heroId, change) }

    /** Rule 2: a player's change waits for Approve or Decline. Throws if it makes no sense. */
    @Synchronized
    fun playerRequest(heroId: String, change: Change): Request = changed { game.playerRequest(heroId, change) }

    @Synchronized
    fun approve(requestId: Long) = changed { game.approve(requestId) }

    @Synchronized
    fun decline(requestId: Long) = changed { game.decline(requestId) }

    @Synchronized
    fun addHero(hero: Hero) = changed { game.addHero(hero) }

    /** What one phone may see: only its own hero, its new notices and its waiting requests. */
    @Synchronized
    fun sheetFor(heroId: String?, afterNotice: Long) = Triple(
        heroId?.let(game::hero),
        heroId?.let { game.noticesSince(it, afterNotice) }.orEmpty(),
        heroId?.let(game::requestsFor).orEmpty(),
    )

    /** Adds made-up sample heroes to an empty game, so there is something to test with. */
    @Synchronized
    fun addSampleHeroesIfEmpty() {
        if (game.heroes.isNotEmpty()) return
        changed {
            game.addHero(
                Hero(
                    id = "captain-sweatpants",
                    name = "Captain Sweatpants",
                    stats = listOf(
                        Stat("Life", 8, 8), Stat("Attack", 13, 13), Stat("Parry", 10, 10),
                        Stat("Dodge", 8, 8), Stat("Armour", 2, 2), Stat("Courage", 13, 13),
                    ),
                    items = listOf(
                        Item("Healing Draught", 2, "Restores 1d6 Life."), Item("Cutlass", 1, "1d6+2. Blades."),
                        Item("Rope, 15 m", 1), Item("Lantern", 1, "Oil for 2 nights."), Item("Silver coins", 34),
                    ),
                ),
            )
            game.addHero(
                Hero(
                    id = "bill",
                    name = "Bill",
                    stats = listOf(
                        Stat("Life", 7, 7), Stat("Attack", 11, 11), Stat("Parry", 8, 8),
                        Stat("Dodge", 9, 9), Stat("Armour", 1, 1), Stat("Courage", 10, 10),
                    ),
                    items = listOf(Item("Short bow", 1, "1d6. Bows."), Item("Arrows", 20), Item("Bread", 3)),
                ),
            )
        }
    }

    private fun <T> changed(action: () -> T): T {
        val result = action()
        val save = game.save()
        write(save)
        state.value = save
        return result
    }

    private fun write(save: GameSave) {
        file.parentFile?.mkdirs()
        val temp = File(file.path + ".tmp")
        temp.writeText(json.encodeToString(GameSave.serializer(), save))
        if (!temp.renameTo(file)) {
            file.delete()
            check(temp.renameTo(file)) { "Couldn't save ${file.path}." }
        }
    }

    private fun load(): GameSave =
        if (!file.isFile) GameSave()
        else runCatching { json.decodeFromString(GameSave.serializer(), file.readText()) }.getOrDefault(GameSave())
}
