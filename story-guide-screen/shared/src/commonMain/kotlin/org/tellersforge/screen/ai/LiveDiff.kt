package org.tellersforge.screen.ai

import org.tellersforge.screen.game.GameSave

/**
 * Keeps the local AI in step with the app (Danny, 2026-12-11): what changed in the game since the AI
 * last looked, in short plain lines, whoever changed it: the Story Guide by hand, a player's approved
 * request, the map. The lines go into the session log the AI reads (and its running summary).
 */
object LiveDiff {
    /** What the AI is told about, at one moment. */
    data class Glance(
        val scene: String? = null,
        val place: String = "",
        val situation: String = "",
        val heroes: Map<String, HeroGlance> = emptyMap(),
        val fight: FightGlance? = null,
        val tableMap: String = "",
        val live: Boolean = false,
        val overPicture: String = "",
    )

    data class HeroGlance(val name: String, val location: String, val group: Int, val stats: Map<String, Int>, val items: Map<String, Int>)

    data class FightGlance(val round: Int, val turn: String?, val fighters: Map<String, Int?>)

    fun glance(save: GameSave, sceneName: String?): Glance = Glance(
        scene = sceneName,
        place = save.tableShow.place,
        situation = save.tableShow.situation,
        heroes = save.heroes.associate { h ->
            h.id to HeroGlance(h.name, h.location, h.group, h.stats.associate { it.name to it.current }, h.items.associate { it.name to it.count })
        },
        fight = save.combat?.let { c ->
            FightGlance(c.round, c.current?.name, c.fighters.associate { f ->
                f.name to (f.creature?.stats?.firstOrNull { it.name.equals("Life", true) }?.current
                    ?: save.heroes.firstOrNull { it.id == f.heroId }?.stats?.firstOrNull { it.name.equals("Life", true) }?.current)
            })
        },
        tableMap = if (save.tableShow.tableMap != null) save.tableShow.pictureName else "",
        live = save.mapLive,
        overPicture = save.tableShow.overlayName,
    )

    /** The changes from [was] to [now], one short line each, at most [max]. */
    fun changes(was: Glance, now: Glance, max: Int = 12): List<String> {
        val out = mutableListOf<String>()
        if (now.scene != was.scene && now.scene != null) out += "The party is now at ${now.scene}."
        if (now.place != was.place && now.place.isNotBlank() && now.place != now.scene) out += "Place set to ${now.place}."
        if (now.situation != was.situation && now.situation.isNotBlank()) out += "Situation: ${now.situation}"
        now.heroes.forEach { (id, h) ->
            val o = was.heroes[id]
            if (o == null) { out += "${h.name} joined the game."; return@forEach }
            if (h.location != o.location) out += if (h.location.isBlank()) "${h.name} is back with the party." else "${h.name} is now at ${h.location}."
            if (h.group != o.group) out += "${h.name} is now in group ${h.group}."
            h.stats.forEach { (stat, v) -> o.stats[stat]?.let { if (it != v) out += "${h.name}'s $stat: $it → $v." } }
            h.items.forEach { (item, n) ->
                val before = o.items[item] ?: 0
                if (n != before) out += if (before == 0) "${h.name} got $item" + (if (n > 1) " ×$n." else ".") else "${h.name}'s $item: $before → $n."
            }
            o.items.keys.filter { it !in h.items }.forEach { out += "${h.name} no longer has $it." }
        }
        was.heroes.filterKeys { it !in now.heroes }.values.forEach { out += "${it.name} left the game." }
        val f = now.fight
        val g = was.fight
        when {
            f != null && g == null -> out += "A fight started: " + f.fighters.keys.joinToString(", ") + "."
            f == null && g != null -> out += "The fight is over."
            f != null && g != null -> {
                if (f.round != g.round) out += "Fight round ${f.round}."
                if (f.turn != g.turn && f.turn != null) out += "${f.turn}'s turn."
                f.fighters.forEach { (name, life) -> val before = g.fighters[name]; if (life != null && before != null && life != before) out += "$name's Life: $before → $life." }
                g.fighters.keys.filter { it !in f.fighters }.forEach { out += "$it is out of the fight." }
            }
        }
        if (now.tableMap != was.tableMap) out += if (now.tableMap.isBlank()) "The Table no longer shows a map." else "The Table shows the map ${now.tableMap}."
        if (now.live != was.live) out += if (now.live) "The Table's map is live." else "The Table's map is paused."
        if (now.overPicture != was.overPicture && now.overPicture.isNotBlank()) out += "The Table shows the picture ${now.overPicture}."
        return if (out.size > max) out.take(max - 1) + "…and ${out.size - max + 1} more changes." else out
    }
}
