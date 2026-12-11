package org.tellersforge.screen.host

import java.io.File
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** The panels of the Story Guide's screen, each one movable, hideable and able to pop out. */
enum class PanelId(val key: String, val label: String, val home: Int) {
    Join("join", "Joining and seats", 0),
    Table("table", "Table screen", 0),
    Story("story", "Game, story and look", 0),
    /** The map itself, with its controls on it (Danny, 2026-12-11: no separate map window). */
    Map("map", "Map", 1),
    /** What is happening now: quest notes, requests and fights (Danny, 2026-12-11). */
    Fight("main", "Quests, requests and fight", 1),
    Heroes("heroes", "Heroes", 1),
    Ai("ai", "AI helper", 2),
    ;

    companion object {
        fun of(key: String) = entries.firstOrNull { it.key == key }
    }
}

/**
 * How the Story Guide laid out the screen (Danny, 2026-12-10): which column each panel
 * sits in (0 left, 1 middle, 2 right), which are hidden, and which have a window of
 * their own. Remembered between runs; panels not named sit in their home column.
 */
@Serializable
data class PanelLayout(
    val columns: Map<String, Int> = emptyMap(),
    val hidden: Set<String> = emptySet(),
    val popped: Set<String> = emptySet(),
    /** The order of the panels inside their columns (keys); unnamed ones come after, in the usual order. */
    val order: List<String> = emptyList(),
) {
    fun column(p: PanelId) = (columns[p.key] ?: p.home).coerceIn(0, COLUMNS - 1)
    fun shown(p: PanelId) = p.key !in hidden
    fun poppedOut(p: PanelId) = p.key in popped

    /** The panels shown docked in column [c], top to bottom. */
    fun inColumn(c: Int): List<PanelId> = sorted().filter { column(it) == c && shown(it) && !poppedOut(it) }

    /** The panels shown in windows of their own. */
    fun windows(): List<PanelId> = sorted().filter { shown(it) && poppedOut(it) }

    fun moveTo(p: PanelId, c: Int) = copy(
        columns = columns + (p.key to c.coerceIn(0, COLUMNS - 1)),
        popped = popped - p.key,
        hidden = hidden - p.key,
        // A moved panel goes to the bottom of its new column.
        order = sorted().map { it.key }.filter { it != p.key } + p.key,
    )

    /** Moves [p] one place up (by -1) or down (by 1) in its column. */
    fun shift(p: PanelId, by: Int): PanelLayout {
        val keys = sorted().map { it.key }.toMutableList()
        val mates = inColumn(column(p)).map { it.key }
        val i = mates.indexOf(p.key)
        val j = i + by
        if (i < 0 || j !in mates.indices) return this
        val a = keys.indexOf(mates[i]); val b = keys.indexOf(mates[j])
        keys[a] = mates[j]; keys[b] = mates[i]
        return copy(order = keys)
    }

    fun setShown(p: PanelId, on: Boolean) = copy(hidden = if (on) hidden - p.key else hidden + p.key)
    fun setPopped(p: PanelId, on: Boolean) = copy(popped = if (on) popped + p.key else popped - p.key, hidden = hidden - p.key)

    private fun sorted(): List<PanelId> {
        val rank = order.withIndex().associate { (i, k) -> k to i }
        // The Map panel came later: in a layout saved before it, it starts at the top of its column.
        return PanelId.entries.sortedWith(compareBy({ rank[it.key] ?: if (it == PanelId.Map) -1 else (order.size + it.ordinal) }, { it.ordinal }))
    }

    fun save(file: File) {
        runCatching { file.parentFile?.mkdirs(); file.writeText(json.encodeToString(serializer(), this)) }
    }

    companion object {
        const val COLUMNS = 3
        val COLUMN_NAMES = listOf("Left column", "Middle column", "Right column")
        private val json = Json { ignoreUnknownKeys = true; prettyPrint = true }

        fun load(file: File): PanelLayout =
            runCatching { json.decodeFromString(serializer(), file.readText()) }.getOrNull() ?: PanelLayout()

        /** Beside the games folder, so it is the same for every game. */
        fun file(store: GameStore) = File(store.folder.parentFile ?: store.folder, "screen-layout.json")
    }
}
