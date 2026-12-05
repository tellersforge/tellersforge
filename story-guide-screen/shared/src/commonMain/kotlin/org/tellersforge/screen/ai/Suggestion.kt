package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.intOrNull
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.StoryPack

/** What accepting a card does to the game. */
@Serializable
enum class EffectKind {
    /** Nothing changes in the numbers; the event goes into the session log. */
    NONE,
    /** A hero's stat goes up or down, such as Life −2. */
    STAT,
    /** A hero gains or uses up items. */
    ITEM,
    /** A fighter gets a condition with a countdown, such as Poisoned for 3 rounds (only in a fight). */
    CONDITION,
    /** A fight starts: a story encounter, or story creatures. */
    FIGHT,
}

/**
 * The change behind a card, kept flat so the Story Guide can edit the numbers
 * before accepting. [target] is a hero id (STAT, ITEM) or a fighter id (CONDITION).
 */
@Serializable
data class Effect(
    val kind: EffectKind = EffectKind.NONE,
    val target: String = "",
    val stat: String = "",
    val by: Int = 0,
    /** Condition or item name. */
    val name: String = "",
    val rounds: Int = 0,
    val encounter: String = "",
    val creatures: Map<String, Int> = emptyMap(),
)

/** Where a card came from. */
@Serializable
enum class CardSource { AI, TRAVEL }

/**
 * An event or change the AI suggests, shown to the Story Guide with
 * Accept, Edit and Decline. Nothing happens until Accept.
 */
@Serializable
data class Suggestion(val id: Long, val text: String, val effect: Effect = Effect(), val source: CardSource = CardSource.AI)

/** A quiet tip for the Story Guide's message window. */
@Serializable
data class Tip(val id: Long, val text: String)

/** What the local AI answered: tips and suggestions, already checked against the game. */
data class AiReply(val tips: List<String>, val suggestions: List<Pair<String, Effect>>)

/**
 * Reads the local AI's JSON answer. The AI is asked for
 *
 *     {"tips": ["…"], "suggestions": [{"text": "…", "hero": "Bill", "stat": "Life", "by": -2}]}
 *
 * and each suggestion is checked against the game: an unknown hero, stat or
 * fighter turns it into a plain event (text only), so a wrong guess can never
 * change the wrong number. A small local model may wrap the JSON in other text;
 * the first {…} block is used.
 */
object AiReplyReader {
    private val json = Json { ignoreUnknownKeys = true; isLenient = true }

    fun read(text: String, save: GameSave, pack: StoryPack? = null, limit: Int = 5): AiReply {
        val obj = parseObject(text) ?: return AiReply(emptyList(), emptyList())
        val tips = (obj["tips"] as? JsonArray).orEmpty().mapNotNull { it.str() }.map(::clean).filter { it.isNotEmpty() }.take(limit)
        val suggestions = (obj["suggestions"] as? JsonArray).orEmpty().mapNotNull { it as? JsonObject }.mapNotNull { s ->
            val t = clean(s["text"].str().orEmpty())
            if (t.isEmpty()) null else t to effectOf(s, save, pack)
        }.take(limit)
        return AiReply(tips, suggestions)
    }

    private fun parseObject(text: String): JsonObject? {
        runCatching { return json.parseToJsonElement(text.trim()) as? JsonObject }
        val start = text.indexOf('{')
        val end = text.lastIndexOf('}')
        if (start < 0 || end <= start) return null
        return runCatching { json.parseToJsonElement(text.substring(start, end + 1)) as? JsonObject }.getOrNull()
    }

    private fun effectOf(s: JsonObject, save: GameSave, pack: StoryPack?): Effect {
        val heroName = s["hero"].str() ?: s["who"].str()
        val hero = heroName?.let { n -> save.heroes.firstOrNull { it.id.equals(n.trim(), true) || it.name.equals(n.trim(), true) } }
        val stat = s["stat"].str()
        val by = s["by"].int()
        val item = s["item"].str()
        val condition = s["condition"].str()
        val rounds = s["rounds"].int()
        val encounter = s["encounter"].str()
        return when {
            hero != null && stat != null && by != null && by != 0 && hero.stat(stat.trim()) != null ->
                Effect(EffectKind.STAT, target = hero.id, stat = hero.stat(stat.trim())!!.name, by = by)
            hero != null && item != null && by != null && by != 0 &&
                (by > 0 || (hero.item(item.trim())?.count ?: 0) >= -by) ->
                Effect(EffectKind.ITEM, target = hero.id, name = item.trim(), by = by)
            condition != null && rounds != null && rounds > 0 -> {
                val fighters = save.combat?.fighters.orEmpty()
                val f = fighters.firstOrNull { it.heroId != null && it.heroId == hero?.id }
                    ?: heroName?.let { n -> fighters.firstOrNull { it.name.equals(n.trim(), true) } }
                if (f == null) Effect() else Effect(EffectKind.CONDITION, target = f.id, name = condition.trim(), rounds = rounds)
            }
            encounter != null && pack != null -> pack.encounters.firstOrNull { it.name.equals(encounter.trim(), true) || it.id == encounter.trim() }
                ?.let { Effect(EffectKind.FIGHT, encounter = it.id) } ?: Effect()
            else -> Effect()
        }
    }

    private fun JsonElement?.str(): String? = (this as? JsonPrimitive)?.takeIf { it.isString }?.content
    private fun JsonElement?.int(): Int? = (this as? JsonPrimitive)?.let { it.intOrNull ?: it.content.trim().toIntOrNull() }
    private fun clean(s: String) = s.trim().replace(Regex("\\s+"), " ").take(300)
}

/** Short words for what accepting a card will do, for the card itself. */
fun Effect.describe(save: GameSave, pack: StoryPack?): String {
    fun heroName(id: String) = save.heroes.firstOrNull { it.id == id }?.name ?: id
    fun signed(n: Int) = if (n < 0) "−${-n}" else "+$n"
    return when (kind) {
        EffectKind.NONE -> "No numbers change; it goes in the session log."
        EffectKind.STAT -> "${heroName(target)}: $stat ${signed(by)}"
        EffectKind.ITEM -> "${heroName(target)}: $name ${signed(by)}"
        EffectKind.CONDITION -> "${save.combat?.fighter(target)?.name ?: target}: $name, ${org.tellersforge.screen.game.roundsText(rounds)}"
        EffectKind.FIGHT -> {
            val e = pack?.encounters?.firstOrNull { it.id == encounter }
            val who = if (e != null) e.creatures else creatures
            val names = who.map { (id, n) -> (pack?.creature(id)?.name ?: id) + if (n > 1) " ×$n" else "" }
            "Starts a fight: " + names.joinToString(", ")
        }
    }
}

/**
 * Small local models often say the same thing twice in other words
 * ("A Bi-son stampedes toward the heroes" / "A Bi-son stampede thunders toward the party").
 * Two texts count as the same idea when most of their words match.
 */
object SameIdea {
    private val skip = setOf("a", "an", "the", "of", "to", "and", "is", "are", "at", "in", "on", "for", "with", "toward", "towards", "it", "its")

    fun words(text: String): Set<String> =
        text.lowercase().split(Regex("[^a-z0-9]+")).filter { it.length > 1 && it !in skip }
            .map { it.removeSuffix("s").removeSuffix("e") }.toSet()

    /** True when the two texts share at least [share] of the smaller one's words. */
    fun same(a: String, b: String, share: Double = 0.6): Boolean {
        val x = words(a)
        val y = words(b)
        if (x.isEmpty() || y.isEmpty()) return a.trim().equals(b.trim(), ignoreCase = true)
        val common = x.intersect(y).size.toDouble()
        return common / minOf(x.size, y.size) >= share
    }

    /** Same change: both start the same fight, or change the same hero's same stat or item, or give the same condition. */
    fun sameChange(a: Effect, b: Effect): Boolean = a.kind != EffectKind.NONE && a.kind == b.kind && when (a.kind) {
        EffectKind.FIGHT -> a.encounter == b.encounter && a.creatures == b.creatures
        EffectKind.STAT -> a.target == b.target && a.stat == b.stat
        EffectKind.ITEM -> a.target == b.target && a.name.equals(b.name, true)
        EffectKind.CONDITION -> a.target == b.target && a.name.equals(b.name, true)
        EffectKind.NONE -> false
    }
}
