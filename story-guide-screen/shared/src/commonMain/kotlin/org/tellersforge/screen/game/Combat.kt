package org.tellersforge.screen.game

import kotlinx.serialization.Serializable

/** Which side a fighter is on. The Story Guide screen shows heroes on one side, enemies on the other. */
@Serializable
enum class Side { HEROES, ENEMIES }

/**
 * An enemy or other creature the Story Guide runs, with its own stat block.
 * [notes] holds anything else from the stat block, such as "Damage 1d6+2".
 */
@Serializable
data class Creature(
    val id: String,
    val name: String,
    val stats: List<Stat>,
    val notes: String = "",
    /**
     * Where its picture is, for the Table screen: "wiki/Images/…jpg" (a file in
     * the wiki folder) or "story/pictures/…" (a file in the story zip). Empty for none.
     */
    val picture: String = "",
) {
    fun stat(name: String): Stat? = stats.firstOrNull { it.name == name }
}

/** One fighter in the turn order: a hero (whose sheet lives in the game) or a creature (whose stats live here). */
@Serializable
data class Fighter(
    val id: String,
    val name: String,
    val side: Side,
    val courage: Int,
    /** For heroes: the hero's id in the game. Null for creatures. */
    val heroId: String? = null,
    /** For creatures: their stat block. Null for heroes. */
    val creature: Creature? = null,
    /** The battle group the fighter stands in, such as "at the bridge". */
    val group: String = "",
)

/** A condition with a countdown, such as Poisoned for 3 rounds. */
@Serializable
data class Condition(val fighterId: String, val name: String, val roundsLeft: Int)

/** Who is attacking whom right now. Players see only these two fighters. */
@Serializable
data class Attack(val attackerId: String, val targetId: String)

/** How a player sees an enemy's health: never numbers. */
enum class Health(val words: String) { HEALTHY("healthy"), HURT("hurt"), BADLY_HURT("badly hurt"), DOWN("down") }

/**
 * One fight. The order follows the rules: Initiative = Courage, highest first,
 * no roll. The Story Guide can move anyone up or down at any time.
 */
@Serializable
data class Combat(
    val fighters: List<Fighter>,
    val round: Int = 1,
    val turn: Int = 0,
    val conditions: List<Condition> = emptyList(),
    val attack: Attack? = null,
    /** Pairs of battle groups that can reach each other. A group can always reach itself. */
    val links: List<Pair<String, String>> = emptyList(),
) {
    val current: Fighter? get() = fighters.getOrNull(turn)

    fun fighter(id: String): Fighter? = fighters.firstOrNull { it.id == id }

    fun conditionsOf(fighterId: String) = conditions.filter { it.fighterId == fighterId }

    /** Groups in use, in the order they first appear. */
    val groups: List<String> get() = fighters.map { it.group }.filter { it.isNotBlank() }.distinct()

    /** Can [a] reach [b]? Same group, or groups the Story Guide linked. No group at all means everyone is in reach. */
    fun inReach(a: Fighter, b: Fighter): Boolean =
        a.group.isBlank() || b.group.isBlank() || a.group == b.group ||
            links.any { (x, y) -> (x == a.group && y == b.group) || (x == b.group && y == a.group) }

    companion object {
        /** Highest Courage first. Ties keep the order they were added in; the Story Guide can swap them. */
        fun start(fighters: List<Fighter>): Combat {
            require(fighters.isNotEmpty()) { "A fight needs at least one fighter." }
            require(fighters.map { it.id }.toSet().size == fighters.size) { "Two fighters share an id." }
            return Combat(fighters.sortedByDescending { it.courage })
        }

        /** Vague health for players: healthy at full, hurt above half, badly hurt at half or below, down at 0. */
        fun health(current: Int, full: Int): Health = when {
            current <= 0 -> Health.DOWN
            current >= full -> Health.HEALTHY
            current * 2 > full -> Health.HURT
            else -> Health.BADLY_HURT
        }
    }
}

/** What happened when the turn moved on: conditions that ran out this round, for reminders. */
data class TurnResult(val combat: Combat, val endedConditions: List<Condition>)

/** Next fighter's turn. After the last fighter, a new round starts and every condition counts down by one. */
fun Combat.nextTurn(): TurnResult {
    val next = turn + 1
    if (next < fighters.size) return TurnResult(copy(turn = next, attack = null), emptyList())
    val counted = conditions.map { it.copy(roundsLeft = it.roundsLeft - 1) }
    val (ended, still) = counted.partition { it.roundsLeft <= 0 }
    return TurnResult(copy(turn = 0, round = round + 1, conditions = still, attack = null), ended)
}

/** The Story Guide moves a fighter one place up (-1) or down (+1). Whose turn it is stays with the same fighter. */
fun Combat.move(fighterId: String, by: Int): Combat {
    val from = fighters.indexOfFirst { it.id == fighterId }
    require(from >= 0) { "No fighter $fighterId." }
    val to = (from + by).coerceIn(0, fighters.lastIndex)
    if (to == from) return this
    val currentId = current?.id
    val list = fighters.toMutableList().apply { add(to, removeAt(from)) }
    return copy(fighters = list, turn = list.indexOfFirst { it.id == currentId }.coerceAtLeast(0))
}

fun Combat.setGroup(fighterId: String, group: String): Combat {
    require(fighter(fighterId) != null) { "No fighter $fighterId." }
    return copy(fighters = fighters.map { if (it.id == fighterId) it.copy(group = group.trim()) else it })
}

/** Link or unlink two battle groups, for example when a bow can reach the ridge from the bridge. */
fun Combat.setLink(a: String, b: String, linked: Boolean): Combat {
    val others = links.filterNot { (x, y) -> (x == a && y == b) || (x == b && y == a) }
    return copy(links = if (linked && a != b) others + (a to b) else others)
}

fun Combat.addCondition(fighterId: String, name: String, rounds: Int): Combat {
    require(fighter(fighterId) != null) { "No fighter $fighterId." }
    require(name.isNotBlank()) { "A condition needs a name." }
    require(rounds > 0) { "A condition lasts at least one round." }
    val others = conditions.filterNot { it.fighterId == fighterId && it.name.equals(name.trim(), ignoreCase = true) }
    return copy(conditions = others + Condition(fighterId, name.trim(), rounds))
}

fun Combat.removeCondition(fighterId: String, name: String): Combat =
    copy(conditions = conditions.filterNot { it.fighterId == fighterId && it.name == name })

/** The Story Guide taps the attacker, then the target. Players see only these two. */
fun Combat.setAttack(attackerId: String, targetId: String): Combat {
    require(fighter(attackerId) != null && fighter(targetId) != null) { "Both fighters must be in the fight." }
    require(attackerId != targetId) { "A fighter can't attack itself." }
    return copy(attack = Attack(attackerId, targetId))
}

/** Change a creature's stat, such as Life −3. Heroes' stats change through the game, so the player is told. */
fun Combat.changeCreature(fighterId: String, change: (Creature) -> Creature): Combat {
    val f = fighter(fighterId)
    requireNotNull(f?.creature) { "Fighter $fighterId is not a creature." }
    return copy(fighters = fighters.map { if (it.id == fighterId) it.copy(creature = change(it.creature!!)) else it })
}

fun Creature.adjust(stat: String, by: Int): Creature {
    require(stat(stat) != null) { "$name has no stat called $stat." }
    return copy(stats = stats.map { if (it.name == stat) it.adjusted(by) else it })
}

fun Creature.restore(stat: String): Creature {
    require(stat(stat) != null) { "$name has no stat called $stat." }
    return copy(stats = stats.map { if (it.name == stat) it.restored() else it })
}

/**
 * A creature joins a fight already going on, such as one picked from the wiki
 * Bestiary. It takes its place by Courage (after anyone with the same Courage),
 * and whose turn it is stays with the same fighter. A second one of the same
 * kind is numbered ("Pit Dog 2").
 */
fun Combat.addCreature(creature: Creature): Combat {
    val taken = fighters.map { it.id }.toSet()
    val baseId = "creature:${creature.id}"
    val (id, c) = if (baseId !in taken) baseId to creature else {
        val n = generateSequence(2) { it + 1 }.first { "$baseId-$it" !in taken }
        "$baseId-$n" to creature.copy(id = "${creature.id}-$n", name = "${creature.name} $n")
    }
    val courage = c.stat("Courage")?.current ?: 0
    val fighter = Fighter(id = id, name = c.name, side = Side.ENEMIES, courage = courage, creature = c)
    val at = fighters.indexOfFirst { it.courage < courage }.let { if (it < 0) fighters.size else it }
    val currentId = current?.id
    val list = fighters.toMutableList().apply { add(at, fighter) }
    return copy(fighters = list, turn = list.indexOfFirst { it.id == currentId }.coerceAtLeast(0))
}

/** A fighter leaves the fight (fled, or added by mistake). If it was their turn, the next fighter's turn starts. */
fun Combat.removeFighter(fighterId: String): Combat {
    val index = fighters.indexOfFirst { it.id == fighterId }
    require(index >= 0) { "No fighter $fighterId." }
    require(fighters.size > 1) { "The last fighter can't leave; end the fight instead." }
    val list = fighters.filterNot { it.id == fighterId }
    val newTurn = when {
        index < turn -> turn - 1
        index == turn -> if (turn >= list.size) 0 else turn
        else -> turn
    }
    return copy(
        fighters = list,
        turn = newTurn,
        conditions = conditions.filterNot { it.fighterId == fighterId },
        attack = attack?.takeUnless { it.attackerId == fighterId || it.targetId == fighterId },
    )
}

/** "1 round", "3 rounds". */
fun roundsText(n: Int): String = if (n == 1) "1 round" else "$n rounds"
