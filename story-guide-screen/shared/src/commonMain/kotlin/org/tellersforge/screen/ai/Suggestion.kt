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
    /** The party moves to a scene of the context map ([Effect.name] is the scene id): the marker and the place follow. */
    MOVE,
    /** A hero joins another proximity group ([Effect.by] is the group number): the party splits or joins up. */
    GROUP,
    /** A hero is somewhere else than the party ([Effect.name] is where). */
    PLACE,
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
    /** For a move: the named part of the place (an Area of the scene), or empty for the place itself. */
    val area: String = "",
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

    /** [scenes]: the context map's scenes, id to name, so a "scene" the AI names can move the party. */
    fun read(text: String, save: GameSave, pack: StoryPack? = null, limit: Int = 5, scenes: Map<String, String> = emptyMap()): AiReply {
        val obj = parseObject(text) ?: return AiReply(emptyList(), emptyList())
        val tips = (obj["tips"] as? JsonArray).orEmpty().mapNotNull { it.str() }.map(::clean).filter { it.isNotEmpty() }.take(limit)
        val suggestions = (obj["suggestions"] as? JsonArray).orEmpty().mapNotNull { it as? JsonObject }.mapNotNull { s ->
            val t = clean(s["text"].str().orEmpty())
            if (t.isEmpty()) null else t to effectOf(s, save, pack, scenes)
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

    private fun effectOf(s: JsonObject, save: GameSave, pack: StoryPack?, scenes: Map<String, String>): Effect {
        val heroName = s["hero"].str() ?: s["who"].str()
        val hero = heroName?.let { n -> save.heroes.firstOrNull { it.id.equals(n.trim(), true) || it.name.equals(n.trim(), true) } }
        val stat = s["stat"].str()
        val by = s["by"].int()
        val item = s["item"].str()
        val condition = s["condition"].str()
        val rounds = s["rounds"].int()
        val encounter = s["encounter"].str()
        val scene = s["scene"].str()?.trim()?.let { n -> scenes.entries.firstOrNull { it.key.equals(n, true) || it.value.equals(n, true) }?.key }
        val group = s["group"].int()
        // A place the AI wrote loosely is put right to the scene's own name, so it shows on the map; a hero
        // moving to a place named only in the text (the model reached for a group) gets that place (PC test 2026-12-11).
        val named = s["location"].str()?.trim()?.take(80)
        val textPlace = s["text"].str()?.let { t -> if (MoveSpotter.moving(t)) MoveSpotter.sceneIn(t, scenes.values) else null }
        val location = named?.let { n -> MoveSpotter.sceneIn(n, scenes.values) ?: n } ?: textPlace?.takeIf { hero != null && !it.equals(hero.location, true) }
        return when {
            scene != null -> Effect(EffectKind.MOVE, name = scene)
            hero != null && !location.isNullOrEmpty() && !location.equals(hero.location, true) && named == null && textPlace != null ->
                Effect(EffectKind.PLACE, target = hero.id, name = location)
            hero != null && group != null && group in 1..org.tellersforge.screen.game.Game.MAX_GROUPS && group != hero.group ->
                Effect(EffectKind.GROUP, target = hero.id, by = group)
            hero != null && !location.isNullOrEmpty() && !location.equals(hero.location, true) -> Effect(EffectKind.PLACE, target = hero.id, name = location)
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
fun Effect.describe(save: GameSave, pack: StoryPack?, scenes: Map<String, String> = emptyMap()): String {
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
        EffectKind.MOVE -> "The party moves to ${scenes[name] ?: name} (map marker and place follow)"
        EffectKind.GROUP -> "${heroName(target)}: group $by"
        EffectKind.PLACE -> "${heroName(target)} is at $name"
    }
}

/**
 * Small local models often say the same idea twice in other words, or with a
 * different number ("sick from the eggs: Life −2", then "sick from the eggs:
 * Courage −2"; "a Bi-son stampede", then "the Bi-son charges the group").
 * Two ideas count as the same when
 * - most of their words match, or
 * - they make the same change, or
 * - they are about the same hero or creature (the subject) and share a key word
 *   once names are left out, where words of one family count as one
 *   (charge, stampede, rush and attack are all "attack"), or
 * - they share two or more key words whoever they are about: the same event
 *   aimed at another hero.
 */
object SameIdea {
    private val skip = setOf(
        "a", "an", "the", "of", "to", "and", "or", "is", "are", "was", "be", "at", "in", "on", "for", "with", "from",
        "toward", "towards", "it", "its", "this", "that", "their", "his", "her", "they", "he", "she", "by", "as", "up",
        "out", "into", "over", "again", "now", "still", "very", "some", "one", "two", "three",
    )

    /** Words that say nothing about the idea itself. */
    private val generic = setOf(
        "hero", "heroe", "party", "group", "everyone", "get", "feel", "become", "make", "take", "look", "seem", "start",
        "suddenly", "sudden", "nearby", "near", "round", "turn", "lose", "gain", "point", "life", "courage", "parry",
        "dodge", "armour", "luck", "go", "come", "away", "back", "little", "bit",
    )

    /** Word families: every word on the right counts as the word on the left. */
    private val families = mapOf(
        "attack" to listOf("attack", "charge", "stampede", "rush", "ambush", "lunge", "strike", "bite", "thunder", "storm", "pounce", "trample", "gore"),
        "sick" to listOf("sick", "ill", "nausea", "nauseou", "vomit", "queasy", "unwell", "stomach"),
        "appear" to listOf("appear", "emerge", "arrive", "show", "approach", "spot", "spotted"),
        "hurt" to listOf("hurt", "wound", "injure", "injury", "damage", "bleed", "cut"),
        "flee" to listOf("flee", "run", "escape", "retreat", "scatter"),
        "noise" to listOf("noise", "loud", "sound", "crack", "snap", "bang"),
        "erupt" to listOf("erupt", "eruption", "burst", "blast", "explode", "explosion", "spout", "gush"),
        "burn" to listOf("burn", "scald", "scorch", "singe", "sear"),
    )
    private val family: Map<String, String> = families.flatMap { (head, list) -> list.map { stem(it) to head } }.toMap()

    /** Plain word stems: "stampedes", "stampede" → "stampede"; "eating", "eats" → "eat"; "sickness" → "sick". */
    fun stem(word: String): String {
        var w = word.lowercase()
        for (suffix in listOf("ness", "ing", "ed", "es", "s")) {
            if (w.length - suffix.length >= 3 && w.endsWith(suffix)) { w = w.dropLast(suffix.length); break }
        }
        if (w.length > 4 && w.endsWith("e")) w = w.dropLast(1)
        return w
    }

    fun words(text: String): Set<String> =
        text.lowercase().split(Regex("[^a-z0-9]+")).filter { it.length > 1 && it !in skip }.map(::stem).toSet()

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
        EffectKind.MOVE -> a.name == b.name
        EffectKind.GROUP -> a.target == b.target && a.by == b.by
        EffectKind.PLACE -> a.target == b.target && a.name.equals(b.name, true)
        EffectKind.NONE -> false
    }

    /**
     * Knows the game's names, so it can tell what an idea is about.
     * [heroes] maps hero ids to names; [creatures] are creature names
     * (story creatures and fighters); [encounterCreatures] maps an encounter id
     * to the names of its creatures.
     */
    class Matcher(
        private val heroes: Map<String, String>,
        creatures: List<String>,
        private val encounterCreatures: Map<String, List<String>> = emptyMap(),
    ) {
        private fun key(name: String) = name.lowercase().replace(Regex("""\s+\d+$"""), "").replace(Regex("[^a-z0-9]+"), " ").trim()
            .removePrefix("the ").trim()
        private val creatureKeys = creatures.map(::key).filter { it.isNotEmpty() }.distinct()
        private val heroKeys = heroes.mapValues { key(it.value) }
        private val nameWords: Set<String> = (heroKeys.values + creatureKeys).flatMap { words(it) }.toSet()

        private fun mentions(text: String, k: String) = Regex("""\b${Regex.escape(k)}\b""").containsMatchIn(key(text).let { " $it " })

        /** What an idea is about: "hero:<id>" and "creature:<name>". */
        fun subjects(text: String, effect: Effect = Effect()): Set<String> {
            val out = mutableSetOf<String>()
            heroKeys.forEach { (id, k) -> if (k.isNotEmpty() && mentions(text, k)) out += "hero:$id" }
            creatureKeys.forEach { k -> if (mentions(text, k)) out += "creature:$k" }
            when (effect.kind) {
                EffectKind.STAT, EffectKind.ITEM, EffectKind.GROUP, EffectKind.PLACE -> out += "hero:${effect.target}"
                EffectKind.FIGHT -> encounterCreatures[effect.encounter].orEmpty().forEach { out += "creature:${key(it)}" }
                else -> Unit
            }
            return out
        }

        /** The words that carry the idea: names and empty words left out, families joined. */
        fun keyWords(text: String): Set<String> =
            words(text).filter { it !in nameWords && it !in generic }.map { family[it] ?: it }.toSet()

        fun same(aText: String, aEffect: Effect, bText: String, bEffect: Effect): Boolean {
            if (SameIdea.same(aText, bText) || sameChange(aEffect, bEffect)) return true
            val a = keyWords(aText)
            val b = keyWords(bText)
            val shared = a.intersect(b).size
            // The same event aimed at someone else ("a geyser erupts and scalds Wren" / "… soaks Bill"):
            // two or more key words in common, whoever it is about.
            if (shared >= 2) return true
            if (subjects(aText, aEffect).intersect(subjects(bText, bEffect)).isEmpty()) return false
            return shared >= 1
        }
    }
}
