package org.tellersforge.screen.game

import kotlinx.serialization.Serializable

/**
 * One number on a hero's sheet, such as Life 6 / 8.
 *
 * [current] is the number right now. [full] is the full total, the "restore point"
 * shown beside it. The name is free text, so any genre or edition (d20 or d100)
 * can use its own stats.
 */
@Serializable
data class Stat(val name: String, val current: Int, val full: Int) {
    init {
        require(name.isNotBlank()) { "A stat needs a name." }
        require(full >= 0) { "$name: the full total can't be below 0." }
        require(current in 0..full) { "$name: $current must be between 0 and $full." }
    }

    /** Double-click on a stat: back to its full total. */
    fun restored(): Stat = copy(current = full)

    /** Move the number up or down, never below 0 and never above the full total. */
    fun adjusted(by: Int): Stat = copy(current = (current + by).coerceIn(0, full))

    /** A new full total, for example after a level up. The current number never ends up above it. */
    fun withFull(newFull: Int): Stat = copy(full = newFull, current = current.coerceAtMost(newFull))
}

/** One line of a hero's inventory, such as "Healing Draught ×2". */
@Serializable
data class Item(val name: String, val count: Int, val note: String = "") {
    init {
        require(name.isNotBlank()) { "An item needs a name." }
        require(count >= 0) { "$name: the count can't be below 0." }
    }
}

/**
 * A hero's sheet, as both the host and that player's phone keep it.
 * A hero never changes in place: every change makes a new copy, so an old
 * copy can never be changed by accident behind someone's back.
 */
@Serializable
data class Hero(
    val id: String,
    val name: String,
    val stats: List<Stat>,
    val items: List<Item> = emptyList(),
    /** Where the hero is, typed by the Story Guide. Blank: the party's place on the Table (filled in for you). */
    val location: String = "",
    /** The hero's proximity group: who is close enough to act together. 1 unless the Story Guide splits the party. */
    val group: Int = 1,
    /** Where the hero is on a map when apart from the party (fractions of the map), or null: with the party. */
    val spot: MapSpot? = null,
    /** Which map [spot] is on (its id). */
    val spotMap: String = "",
) {
    init {
        require(id.isNotBlank()) { "A hero needs an id." }
        require(name.isNotBlank()) { "A hero needs a name." }
        require(stats.map { it.name }.toSet().size == stats.size) { "$name has two stats with the same name." }
        require(items.map { it.name }.toSet().size == items.size) { "$name has two items with the same name." }
    }

    fun stat(name: String): Stat? = stats.firstOrNull { it.name == name }

    fun item(name: String): Item? = items.firstOrNull { it.name == name }
}
