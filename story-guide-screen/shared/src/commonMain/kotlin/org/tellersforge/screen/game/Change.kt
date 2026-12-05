package org.tellersforge.screen.game

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * One change to one hero's sheet. Both the Story Guide and a player describe
 * changes the same way; what differs is who may make them stick (see [Game]).
 */
@Serializable
sealed interface Change {
    /** The hero after the change. Throws if the change makes no sense for this hero. */
    fun applyTo(hero: Hero): Hero

    /** Short text for notices, such as "Life −2". */
    fun describe(): String

    /** Move a stat up or down, such as Life −2. */
    @Serializable
    @SerialName("adjust-stat")
    data class AdjustStat(val stat: String, val by: Int) : Change {
        override fun applyTo(hero: Hero) = hero.replaceStat(stat) { it.adjusted(by) }
        override fun describe() = "$stat ${signed(by)}"
    }

    /** Put a stat back to its full total (the double-click). */
    @Serializable
    @SerialName("restore-stat")
    data class RestoreStat(val stat: String) : Change {
        override fun applyTo(hero: Hero) = hero.replaceStat(stat) { it.restored() }
        override fun describe() = "$stat restored"
    }

    /** Give a stat a new full total, for example after a level up. */
    @Serializable
    @SerialName("set-full")
    data class SetFull(val stat: String, val full: Int) : Change {
        override fun applyTo(hero: Hero) = hero.replaceStat(stat) { it.withFull(full) }
        override fun describe() = "$stat full total now $full"
    }

    /**
     * Use up, gain or drop items, such as "Healing Draught −1".
     * A new item is added if the hero doesn't have it yet; an item that reaches 0 is removed.
     */
    @Serializable
    @SerialName("adjust-item")
    data class AdjustItem(val item: String, val by: Int, val note: String = "") : Change {
        override fun applyTo(hero: Hero): Hero {
            val old = hero.item(item)
            val newCount = (old?.count ?: 0) + by
            require(newCount >= 0) { "${hero.name} doesn't have ${-by} × $item." }
            val others = hero.items.filter { it.name != item }
            val items = if (newCount == 0) others else {
                val updated = old?.copy(count = newCount) ?: Item(item, newCount, note)
                if (old == null) others + updated else hero.items.map { if (it.name == item) updated else it }
            }
            return hero.copy(items = items)
        }
        override fun describe() = "$item ${signed(by)}"
    }
}

private fun signed(n: Int) = if (n < 0) "−${-n}" else "+$n"

private fun Hero.replaceStat(name: String, change: (Stat) -> Stat): Hero {
    require(stat(name) != null) { "${this.name} has no stat called $name." }
    return copy(stats = stats.map { if (it.name == name) change(it) else it })
}
