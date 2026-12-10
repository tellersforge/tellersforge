package org.tellersforge.screen.game

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Which edition of the rules a story uses. The app never rolls dice, so this
 * doesn't change any maths in the app today; it tells the Story Guide (and later
 * the AI helper and any check helpers) which scale the numbers are on.
 * The d100 rules aren't finished yet.
 */
@Serializable
enum class DiceSystem(val label: String) {
    @SerialName("d20") D20("d20"),
    @SerialName("d100") D100("d100");

    companion object {
        /** "d20", "D100", "d 100" → the system; null for anything else. */
        fun parse(text: String): DiceSystem? = when (text.lowercase().replace(" ", "")) {
            "d20" -> D20
            "d100", "d%" -> D100
            else -> null
        }
    }
}

/**
 * The app's look (skin), chosen per story on two axes: era x style. Every skin's
 * textures are painted in code (skins/ in the Teller's Forge project). [Plain] is
 * the original black screen with thin grey frames.
 */
@Serializable
enum class SkinId(val label: String, val era: String) {
    @SerialName("plain") Plain("Plain black", "any"),
    @SerialName("tavern-table") TavernTable("Tavern Table", "fantasy"),
    @SerialName("wildlands") Wildlands("Wildlands", "post-apocalyptic"),
    @SerialName("deep-hauler") DeepHauler("Deep Hauler", "far-future sci-fi");

    /** The next skin, for the Story Guide's "Skin ›" button. */
    fun next(): SkinId = entries[(ordinal + 1) % entries.size]

    companion object {
        /** "Tavern Table", "tavern-table", "wildlands", "Deep Hauler", "plain" → the skin; null for anything else. */
        fun parse(text: String): SkinId? {
            val k = text.lowercase().replace(Regex("[^a-z]+"), "")
            return entries.firstOrNull { it.label.lowercase().replace(Regex("[^a-z]+"), "") == k || it.name.lowercase() == k }
                ?: when (k) { "plain", "black", "none" -> Plain; "tavern" -> TavernTable; "hauler" -> DeepHauler; else -> null }
        }
    }
}

/** A map or scenery picture in a story, for the Table screen. [key] is "story/<path in the zip>". */
@Serializable
data class StoryPicture(val name: String, val key: String, val notes: List<String> = emptyList())

/**
 * A ready-made fight from a story: which creatures, how many, and where.
 * [creatures] maps a creature id from the pack to how many of them appear.
 */
@Serializable
data class Encounter(val id: String, val name: String, val place: String = "", val creatures: Map<String, Int>, val notes: String = "")

/**
 * A story's game data for the app: heroes, creatures and encounters, with the
 * story's own licence and credits kept beside it (the hard division rule).
 *
 * This is a simple test format. How stories really get into the app is still
 * open and is settled in Milestone 3.
 */
@Serializable
data class StoryPack(
    val name: String,
    val licence: String,
    val credits: String,
    val heroes: List<Hero> = emptyList(),
    val creatures: List<Creature> = emptyList(),
    val encounters: List<Encounter> = emptyList(),
    val dice: DiceSystem = DiceSystem.D20,
    /** The look the story asks for (its brief's Skin line); the Story Guide can switch it in the app. */
    val skin: SkinId = SkinId.Plain,
    /** Maps and scenery the Story Guide can put on the Table screen (## Pictures, plus encounter pictures). */
    val pictures: List<StoryPicture> = emptyList(),
) {
    fun creature(id: String) = creatures.firstOrNull { it.id == id }

    /**
     * The story's heroes that a game doesn't have yet. A hero counts as already
     * there when the id or the name matches (ignoring case and a leading "The"),
     * so a save made before ids changed never gets a second copy.
     */
    fun heroesMissingFrom(existing: List<Hero>): List<Hero> = heroes.filter { h ->
        existing.none { e -> e.id == h.id || sameName(e.name, h.name) || sameName(e.id, h.id) }
    }

    private fun sameName(a: String, b: String): Boolean {
        fun key(x: String) = x.lowercase().replace(Regex("[^a-z0-9]+"), " ").trim().removePrefix("the ").trim()
        return key(a) == key(b)
    }

    /** The creatures of one encounter, numbered when there is more than one of a kind ("Pit Dog 2"). */
    fun creaturesFor(encounterId: String): List<Creature> {
        val encounter = encounters.firstOrNull { it.id == encounterId } ?: error("No encounter $encounterId.")
        return creaturesFrom(encounter.creatures, "Encounter ${encounter.name}")
    }

    /** Creatures by id and count, numbered when there is more than one of a kind ("Pit Dog 2"). */
    fun creaturesFrom(counts: Map<String, Int>, label: String = "The list"): List<Creature> =
        counts.flatMap { (id, count) ->
            val base = creature(id) ?: error("$label names a creature $id that isn't in the pack.")
            List(count) { i -> if (count == 1) base else base.copy(id = "${base.id}-${i + 1}", name = "${base.name} ${i + 1}") }
        }
}
