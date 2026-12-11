package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject

/**
 * Quest notes (Danny, 2026-12-11: "the most important thing the AI can help with"): the story threads and quests the
 * players are on now, what could follow from them or from places close by, and the critical plot points of the
 * current quest. The big AI lists the book's quests in prep ("## Quests"); the local AI keeps the notes up to date
 * from the table talk; the Story Guide can tick plot points off by hand. Shown in the action window with fights.
 */
@Serializable
data class Quest(
    val id: String,
    val name: String,
    /** What starts it (a scene, a person asking, an event). */
    val starts: String = "",
    /** The critical plot points, in order. */
    val points: List<String> = emptyList(),
    /** Quests that follow from this one. */
    val leadsTo: List<String> = emptyList(),
    /** Scenes or places where it plays out. */
    val places: List<String> = emptyList(),
)

@Serializable
data class PlotPoint(val text: String, val done: Boolean = false)

/** One thread the players are on, with the AI's short note on where it stands. */
@Serializable
data class QuestThread(
    val name: String,
    val note: String = "",
    val points: List<PlotPoint> = emptyList(),
    /** True when it is one of the quests from prep (its plot points come from there). */
    val fromPrep: Boolean = false,
)

@Serializable
data class QuestNotes(
    val threads: List<QuestThread> = emptyList(),
    /** What could come next: by cause, or from places close by. */
    val next: List<String> = emptyList(),
    val updatedAt: Long = 0,
) {
    /** The current quest's next critical plot point, for the tips. */
    fun focus(): String? = threads.firstOrNull()?.let { t ->
        val next = t.points.firstOrNull { !it.done }?.text
        "Current quest: ${t.name}" + (next?.let { "; next plot point: $it" } ?: "") + (t.note.takeIf { it.isNotBlank() }?.let { " ($it)" } ?: "")
    }

    /** Ticks a plot point on or off (the Story Guide's hand wins over the AI). */
    fun toggle(thread: String, point: String) = copy(threads = threads.map { t ->
        if (t.name != thread) t else t.copy(points = t.points.map { if (it.text == point) it.copy(done = !it.done) else it })
    })

    companion object {
        const val MAX_THREADS = 5
        const val MAX_NEXT = 5
        const val MAX_POINTS = 8
    }
}

object QuestKeeper {
    const val SYSTEM = """You keep the Story Guide's quest notes for a Teller's Forge tabletop game.
Read the game notes, the quests from prep, the summary and the newest table talk. Answer with JSON only, in this form:
{"threads": [{"name": "quest or story thread", "note": "where it stands, one short sentence", "points": [{"text": "critical plot point", "done": false}]}],
 "next": ["a quest or thread that could follow, by cause or from a place close by"]}
Rules:
- threads: the quests and story threads the players are engaged in NOW, the current one first. At most 5.
- For a quest from the prep list, use its exact name and its plot points as written; only set "done" to true when the notes or talk say it happened.
- For a thread not in the list, give up to 5 critical plot points the Story Guide should keep in mind.
- next: at most 5 quests or threads that follow from what the players did, or that start at places close by ("Can go on to", "Places around").
- Keep every sentence short and factual. Never roll dice and never decide what players do.
- Never invent names for people, places, creatures or things. Use only names written in the notes; otherwise describe them."""

    /** The request: the game as it is, the prep quests with what is done so far, and the last notes. */
    fun ask(context: String, quests: List<Quest>, old: QuestNotes, summary: String, justSaid: List<String>): String = buildString {
        append(context).append('\n')
        if (quests.isNotEmpty()) {
            append("\n## Quests from prep\n")
            quests.forEach { q ->
                val doneHere = old.threads.firstOrNull { it.name.equals(q.name, true) }?.points.orEmpty().filter { it.done }.map { it.text }
                append("### ").append(q.name).append('\n')
                if (q.starts.isNotBlank()) append("Starts: ").append(q.starts).append('\n')
                q.points.forEach { p -> append("- ").append(if (p in doneHere) "[done] " else "").append(p).append('\n') }
                if (q.leadsTo.isNotEmpty()) append("Leads to: ").append(q.leadsTo.joinToString(", ")).append('\n')
                if (q.places.isNotEmpty()) append("Plays at: ").append(q.places.joinToString(", ")).append('\n')
            }
        }
        if (old.threads.isNotEmpty() || old.next.isNotEmpty()) {
            append("\n## Your last quest notes\n")
            old.threads.forEach { t -> append("- ").append(t.name).append(t.note.takeIf { it.isNotBlank() }?.let { ": $it" } ?: "").append('\n') }
            if (old.next.isNotEmpty()) append("Could follow: ").append(old.next.joinToString("; ")).append('\n')
        }
        if (summary.isNotBlank()) append("\n## Story so far\n").append(summary).append('\n')
        if (justSaid.isNotEmpty()) {
            append("\n## JUST SAID (newest talk)\n")
            justSaid.forEach { append("- ").append(it).append('\n') }
        }
        append("\nUpdate the quest notes. JSON only.")
    }

    /**
     * Reads the local AI's reply into notes. Quests from prep keep their own plot points (the AI only marks them
     * done, and a point once done stays done unless the Story Guide unticks it). [ok] checks a text for made-up names.
     */
    fun read(reply: String, quests: List<Quest>, old: QuestNotes, now: Long, ok: (String) -> Boolean = { true }): QuestNotes? {
        val root = runCatching { Json.parseToJsonElement(jsonPart(reply)).jsonObject }.getOrNull() ?: return null
        val threads = (root["threads"] as? JsonArray).orEmpty().mapNotNull { el ->
            val o = el as? JsonObject ?: return@mapNotNull null
            val name = o.str("name")?.trim()?.take(80)?.takeIf { it.isNotEmpty() } ?: return@mapNotNull null
            val note = o.str("note")?.trim()?.take(200).orEmpty().takeIf(ok).orEmpty()
            val said = (o["points"] as? JsonArray).orEmpty().mapNotNull { p ->
                when (p) {
                    is JsonPrimitive -> p.contentOrNull?.let { PlotPoint(it.trim()) }
                    is JsonObject -> p.str("text")?.let { PlotPoint(it.trim(), (p["done"] as? JsonPrimitive)?.booleanOrNull == true) }
                    else -> null
                }
            }.filter { it.text.isNotEmpty() }
            val prep = quests.firstOrNull { it.name.equals(name, true) }
            if (prep != null) {
                val was = old.threads.firstOrNull { it.name.equals(prep.name, true) }?.points.orEmpty()
                val points = prep.points.map { p ->
                    val done = was.any { it.text == p && it.done } || said.any { it.done && same(it.text, p) }
                    PlotPoint(p, done)
                }
                QuestThread(prep.name, note, points, fromPrep = true)
            } else {
                if (!ok(name)) return@mapNotNull null
                val was = old.threads.firstOrNull { it.name.equals(name, true) }?.points.orEmpty()
                val points = said.filter { ok(it.text) }.take(QuestNotes.MAX_POINTS).map { p -> p.copy(text = p.text.take(160), done = p.done || was.any { it.done && same(it.text, p.text) }) }
                QuestThread(name, note, points)
            }
        }.distinctBy { it.name.lowercase() }.take(QuestNotes.MAX_THREADS)
        val next = (root["next"] as? JsonArray).orEmpty().mapNotNull { (it as? JsonPrimitive)?.contentOrNull?.trim()?.take(160) }
            .filter { it.isNotEmpty() && ok(it) && threads.none { t -> t.name.equals(it, true) } }.distinct().take(QuestNotes.MAX_NEXT)
        if (threads.isEmpty() && next.isEmpty()) return null
        return QuestNotes(threads, next, now)
    }

    private fun same(a: String, b: String): Boolean {
        val x = a.lowercase().trim().trimEnd('.'); val y = b.lowercase().trim().trimEnd('.')
        return x == y || (x.length > 12 && y.contains(x)) || (y.length > 12 && x.contains(y))
    }

    private fun JsonObject.str(key: String) = (this[key] as? JsonPrimitive)?.contentOrNull

    /** The JSON object in a reply, even when the model wrapped it in a code fence or a sentence. */
    private fun jsonPart(text: String): String {
        val a = text.indexOf('{'); val b = text.lastIndexOf('}')
        return if (a >= 0 && b > a) text.substring(a, b + 1) else text
    }
}
