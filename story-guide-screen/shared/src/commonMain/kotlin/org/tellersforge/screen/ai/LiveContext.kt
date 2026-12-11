package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable
import org.tellersforge.screen.game.DiceSystem
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.StoryPack
import org.tellersforge.screen.game.roundsText

/** One line of table talk, written down by Whisper (or typed by the Story Guide). */
@Serializable
data class TalkLine(val atMillis: Long, val text: String)

/**
 * Everything the AI helper keeps for one game, saved beside the game:
 * where the party is, the running summary, the last bits of table talk not yet
 * summarised, the session log of accepted events, tips and waiting cards.
 */
@Serializable
data class AiNotes(
    val sceneId: String? = null,
    /** The named part of the scene the party is in (one of its Areas), or empty. */
    val area: String = "",
    val summary: String = "",
    val talk: List<TalkLine> = emptyList(),
    val lastSummaryAt: Long = 0,
    /** Accepted events and travel, newest last. Feeds the summary and the session recap. */
    val log: List<String> = emptyList(),
    val tips: List<Tip> = emptyList(),
    val cards: List<Suggestion> = emptyList(),
    /** Cards the Story Guide declined lately, so the AI's same idea isn't shown again. */
    val declined: List<String> = emptyList(),
    val nextId: Long = 1,
    /** The quest notes the local AI keeps (Danny's top ask for the AI, 2026-12-11). */
    val quests: QuestNotes = QuestNotes(),
) {
    companion object {
        const val MAX_TIPS = 12
        const val MAX_LOG = 60
    }
}

/**
 * When the raw table talk is shrunk into the running summary (layer 3): every
 * few minutes, or sooner when a lot has been said. The raw talk is then dropped.
 */
object SummaryRule {
    const val EVERY_MILLIS = 4 * 60 * 1000L
    const val MAX_CHARS = 3000

    fun due(notes: AiNotes, now: Long): Boolean {
        if (notes.talk.isEmpty()) return false
        val chars = notes.talk.sumOf { it.text.length }
        return chars >= MAX_CHARS || now - maxOf(notes.lastSummaryAt, notes.talk.first().atMillis) >= EVERY_MILLIS
    }
}

/**
 * Builds what the local AI sees, in layers, so it never gets everything at once:
 *
 * 1. the scene card, always: where the party is, who is present, turn order, conditions;
 * 2. full stats, only for who is in the current scene or fight;
 * 3. the running summary, the session log and the talk since the last summary;
 * 4. drawers, only when the talk calls for them (a name or keyword was said).
 *
 * The app picks the layers by itself from the scene the party is in and the fight running.
 */
object LiveContext {
    /** About 8,000 characters is roughly 2,000 words, which fits small local models well. */
    const val DEFAULT_BUDGET = 8000

    data class Input(
        val gameName: String,
        val save: GameSave,
        val notes: AiNotes,
        val pack: StoryPack? = null,
        val map: ContextMap? = null,
    )

    /** Drawers the talk calls for: one whose name or keyword was said, or one for a place someone named. */
    fun drawersCalledFor(map: ContextMap?, notes: AiNotes, extraText: String = ""): List<Drawer> {
        if (map == null) return emptyList()
        val heard = (notes.talk.joinToString(" ") { it.text } + " " + extraText).lowercase()
        if (heard.isBlank()) return emptyList()
        fun said(word: String) = word.isNotBlank() && Regex("""\b${Regex.escape(word.lowercase().trim())}\b""").containsMatchIn(heard)
        val placesNamed = map.scenes.filter { it.id != notes.sceneId && said(it.name) }.map { it.id }.toSet()
        return map.drawers.filter { d -> said(d.name) || d.keywords.any(::said) || (d.place.isNotEmpty() && d.place in placesNamed) }
    }

    fun build(input: Input, extraText: String = "", budget: Int = DEFAULT_BUDGET): String {
        val (gameName, save, notes, pack, map) = input
        val scene = map?.scene(notes.sceneId)
        val combat = save.combat

        val layer1 = buildString {
            appendLine("## Scene (always)")
            appendLine(partyLine(scene?.name))
            appendLine("Game: $gameName" + (pack?.let { " · story: ${it.name}" } ?: ""))
            appendLine(diceLine(pack?.dice ?: DiceSystem.D20))
            notes.quests.focus()?.let { appendLine(it) }
            if (scene != null) {
                if (scene.where.isNotBlank()) appendLine("What it is like: ${scene.where}")
                if (scene.present.isNotBlank()) appendLine("Also present: ${scene.present}")
                if (scene.notes.isNotBlank()) appendLine("Keep in mind: ${scene.notes}")
                if (scene.leadsTo.isNotEmpty()) appendLine("Can go on to: ${scene.leadsTo.joinToString(", ")}")
                if (notes.area.isNotBlank()) appendLine("Part of the place the party is in: ${notes.area}")
                if (scene.areas.isNotEmpty()) appendLine("Parts of this place: ${scene.areas.joinToString(", ") { it.name }}")
                // Location tracking: where the party is on the story's map, and which places lie around it.
                scene.spots.firstOrNull()?.let { p ->
                    appendLine("On the map (${p.map}): ${(p.x * 100).toInt()}% from the left, ${(p.y * 100).toInt()}% from the top.")
                    // The ground there, from the map sheet: lakes and rivers can't be walked across.
                    map.sheetFor(p.map).takeIf { it.features.isNotEmpty() }?.let { sh -> appendLine("Ground: " + sh.describe(p.x, p.y)) }
                    val around = map.around(scene.id).take(6)
                    if (around.isNotEmpty()) appendLine("Places around (direction, distance): " + around.joinToString("; ") { (s, way) -> "${s.name}: $way" })
                }
            }
            appendLine("Heroes: " + save.heroes.joinToString(", ") { h ->
                h.name + listOfNotNull("group ${h.group}".takeIf { save.heroes.any { it.group != 1 } }, h.location.takeIf { it.isNotBlank() }?.let { "at $it" })
                    .joinToString(", ").let { if (it.isEmpty()) "" else " ($it)" }
            }.ifEmpty { "none yet" })
            // What the players see on the Table (Danny, 2026-12-11: the local AI keeps up with the map too).
            save.tableShow.let { t ->
                val shows = listOfNotNull(
                    t.pictureName.takeIf { t.tableMap != null && it.isNotBlank() }?.let { "the map $it" + if (save.mapLive) "" else " (paused)" },
                    t.overlayName.takeIf { it.isNotBlank() }?.let { "the picture $it" },
                )
                if (shows.isNotEmpty()) appendLine("The Table shows: " + shows.joinToString(", ") + ".")
            }
            if (combat != null) {
                appendLine("In a fight, round ${combat.round}. Turn order (Courage, highest first):")
                combat.fighters.forEachIndexed { i, f ->
                    val marks = listOfNotNull(
                        "now".takeIf { i == combat.turn },
                        f.group.takeIf { it.isNotBlank() }?.let { "at $it" },
                    ).joinToString(", ")
                    appendLine("- ${f.name} (${if (f.heroId != null) "hero" else "enemy"})" + if (marks.isNotEmpty()) " [$marks]" else "")
                }
                if (combat.conditions.isNotEmpty()) {
                    appendLine("Conditions: " + combat.conditions.joinToString("; ") { c ->
                        "${combat.fighter(c.fighterId)?.name ?: c.fighterId}: ${c.name}, ${roundsText(c.roundsLeft)} left"
                    })
                }
            }
        }

        val layer2 = buildString {
            appendLine("## Stats of who is here")
            save.heroes.forEach { appendLine(heroLine(it)) }
            if (combat != null) {
                combat.fighters.mapNotNull { it.creature }.forEach { c ->
                    appendLine("- ${c.name}: " + c.stats.joinToString(" · ") { "${it.name} ${it.current}/${it.full}" } +
                        if (c.notes.isNotBlank()) ". ${c.notes}" else "")
                }
            } else if (scene != null && pack != null) {
                val here = scene.encounters.mapNotNull { id -> pack.encounters.firstOrNull { it.id == id } }
                here.forEach { e ->
                    appendLine("- Possible fight here: ${e.name} (" + e.creatures.map { (id, n) ->
                        (pack.creature(id)?.name ?: id) + if (n > 1) " ×$n" else ""
                    }.joinToString(", ") + ")")
                }
            }
        }

        val summary = buildString {
            appendLine("## What has happened")
            appendLine(notes.summary.ifBlank { "Nothing summarised yet." })
            if (notes.log.isNotEmpty()) {
                appendLine("Session log (newest last):")
                notes.log.takeLast(10).forEach { appendLine("- $it") }
            }
        }

        val drawers = drawersCalledFor(map, notes, extraText)
        val talkLines = notes.talk.map { "- ${it.text}" }

        // Fill to the budget: layers 1–3 first, then drawers, then the newest talk.
        val fixed = layer1 + "\n" + layer2 + "\n" + summary
        var room = budget - fixed.length
        val drawerText = buildString {
            for (d in drawers) {
                val block = "### ${d.name}\n${d.text}\n"
                if (block.length > room) break
                append(block)
                room -= block.length
            }
        }
        val talkText = buildString {
            val kept = ArrayDeque<String>()
            for (line in talkLines.asReversed()) {
                if (line.length + 1 > room) break
                kept.addFirst(line)
                room -= line.length + 1
            }
            kept.forEach { appendLine(it) }
        }
        return buildString {
            append(fixed)
            if (talkText.isNotBlank()) append("\n## Table talk since the summary\n").append(talkText)
            if (drawerText.isNotBlank()) append("\n## Drawers opened by the talk\n").append(drawerText)
        }.trimEnd() + "\n"
    }

    /** The one line that says where the party is, the same in every packet. */
    fun partyLine(sceneName: String?): String =
        if (sceneName != null) "THE PARTY IS AT: $sceneName. Everything happens here until the Story Guide moves them."
        else "The Story Guide hasn't said where the party is. Don't guess a place."

    fun heroLine(h: Hero): String =
        "- ${h.name}: " + h.stats.joinToString(" · ") { "${it.name} ${it.current}/${it.full}" } +
            if (h.items.isNotEmpty()) ". Carries: " + h.items.joinToString(", ") { i ->
                (if (i.count == 1) i.name else "${i.name} ×${i.count}") + if (i.note.isNotBlank()) " (${i.note.take(40)})" else ""
            } else ""

    fun diceLine(dice: DiceSystem) = when (dice) {
        DiceSystem.D20 -> "Rules: Teller's Forge, d20 edition. Numbers are on the d20 scale."
        DiceSystem.D100 -> "Rules: Teller's Forge, d100 edition. Numbers are on the d100 scale; don't use d20 maths."
    }
}
