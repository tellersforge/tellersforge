package org.tellersforge.screen.ai

import org.tellersforge.screen.game.Hero

/**
 * Spots moves in the table talk without asking the local AI (Danny, 2026-12-11: hero-move suggestions
 * didn't come through; the small model kept missing them). A line that says someone goes somewhere,
 * and names one of the story's places, becomes a card: the whole party moving there, or one hero.
 * The Story Guide still accepts or declines it.
 */
object MoveSpotter {
    private val going = Regex(
        """\b(go|goes|going|went|gone|head|heads|heading|headed|walk|walks|walking|walked|travel|travels|travell?ing|travell?ed|ride|rides|riding|rode|drive|drives|driving|drove|move|moves|moving|moved|leave|leaves|leaving|left for|set off|sets off|make (?:our|their|his|her|my) way|return|returns|returning|returned|run|runs|ran|sneak|sneaks|snuck|climb|climbs|arrive|arrives|arrived|reach|reaches|reached|get to|gets to|got to|over to|up to|down to|back to)\b""",
        RegexOption.IGNORE_CASE,
    )
    private val together = Regex("""\b(we|us|everyone|everybody|all of (?:us|them|you)|the (?:whole )?(?:group|party|team)|whole group|together|they all|you all|y'all)\b""", RegexOption.IGNORE_CASE)

    /** Whether [text] says someone goes somewhere. */
    fun moving(text: String) = going.containsMatchIn(text)

    /**
     * The longest place name in [text] (loosely: case, marks, and a leading "The" ignored), if any. Failing
     * that, a short form people say at the table: "the lake" for Yellerstone Lake, when only one place has
     * that word in its name (Danny's test, 2026-12-11).
     */
    fun sceneIn(text: String, sceneNames: Collection<String>): String? {
        val said = " " + MapNames.key(text) + " "
        sceneNames.map { it to MapNames.key(it).removePrefix("the ") }
            .filter { (_, k) -> k.length >= 3 && said.contains(" $k ") }
            .maxByOrNull { (_, k) -> k.length }?.first?.let { return it }
        val words = sceneNames.associateWith { n -> MapNames.key(n).split(' ').filter { it.length >= 4 && it !in COMMON } }
        val short = Regex("""\b(?:the|that|this|to|at|by)\s+(?:old\s+|big\s+)?([a-z]{4,})\b""").findAll(said).map { it.groupValues[1] }.toList()
        return short.firstNotNullOfOrNull { w -> words.filterValues { w in it || (w.endsWith("s") && w.dropLast(1) in it) }.keys.singleOrNull() }
    }

    /** Words too common to stand for one place. */
    private val COMMON = setOf("with", "from", "into", "over", "under", "near", "road", "side", "part", "page", "drawn", "complete", "there", "here", "where", "place", "area", "others", "group", "party", "whole")

    /** A move heard in one line of talk: its card text and effect. */
    data class Move(val text: String, val effect: Effect)

    /**
     * The move [line] tells of, if any: a hero named in it (by a word only their name has) goes to the
     * place; with no hero named but words for the whole group, the party moves there. [scenes]: id to name.
     */
    fun spot(line: String, scenes: Map<String, String>, heroes: List<Hero>, partySceneId: String?): Move? {
        if (!moving(line)) return null
        val place = sceneIn(line, scenes.values) ?: return null
        val sceneId = scenes.entries.first { it.value == place }.key
        val said = " " + MapNames.key(line) + " "
        val words = heroes.associateWith { h -> MapNames.key(h.name).split(' ').filter { it.length >= 3 && it != "the" } }
        val named = heroes.filter { h ->
            MapNames.key(h.name).let { said.contains(" $it ") } ||
                words.getValue(h).any { w -> said.contains(" $w ") && heroes.count { o -> w in words.getValue(o) } == 1 }
        }
        return when {
            named.size == 1 && !together.containsMatchIn(line.substringBefore(place)) -> {
                val h = named.single()
                if (h.location.equals(place, true) || (h.location.isBlank() && sceneId == partySceneId)) null
                else Move("${h.name} goes to $place.", Effect(EffectKind.PLACE, target = h.id, name = place))
            }
            named.isEmpty() && together.containsMatchIn(line) && sceneId != partySceneId ->
                Move("The party goes to $place.", Effect(EffectKind.MOVE, name = sceneId))
            else -> null
        }
    }
}
