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
        """\b(go|goes|going|went|gone|head|heads|heading|headed|walk|walks|walking|walked|travel|travels|travell?ing|travell?ed|ride|rides|riding|rode|drive|drives|driving|drove|move|moves|moving|moved|leave|leaves|leaving|left for|set off|sets off|make (?:our|their|his|her|my) way|return|returns|returning|returned|run|runs|ran|sneak|sneaks|snuck|climb|climbs|arrive|arrives|arrived|reach|reaches|reached|get to|gets to|got to|over to|up to|down to|back to|wander|wanders|wandered|wandering|stroll|strolls|strolled|strolling|hike|hikes|hiked|hiking|march|marches|marched|marching|trek|treks|trekked|trekking|wade|wades|waded|swim|swims|swam|made it to|make it to|makes it to|end up|ends up|ended up|camp at|camps at|camped at|now at|(?:are|is|were|was|'re|'s) (?:now )?(?:at|on|by|in|near|inside)(?= (?:the )?[A-Za-z']+))\b""",
        RegexOption.IGNORE_CASE,
    )
    private val together = Regex("""\b(we|us|everyone|everybody|all of (?:us|them|you)|the (?:whole )?(?:group|party|team)|whole group|together|they all|they|they.re|you all|y'all)\b""", RegexOption.IGNORE_CASE)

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
        // Whisper splits made-up names ("Yeller Stonelik"): two words heard together count as one too.
        val spoken = said.trim().split(' ').filter { it.isNotEmpty() }
        val heard = (spoken + spoken.zipWithNext { a, b -> a + b }).filter { it.length >= 4 }
        fun near(a: String, b: String) = a == b || (a.endsWith("s") && a.dropLast(1) == b) ||
            (minOf(a.length, b.length) >= 6 && kotlin.math.abs(a.length - b.length) <= 2 && edits(a, b) <= 2) ||
            // A long name with a bit more run on ("yellerstonelik" for Yellerstone Lake).
            (b.length >= 7 && a.length > b.length && edits(a.take(b.length), b) <= 1)
        // Every word of a place's name heard, spelled close enough (Whisper hears "Yellowstone" for "Yellerstone").
        val full = sceneNames.filter { n -> words.getValue(n).isNotEmpty() && words.getValue(n).all { w -> heard.any { near(it, w) } } }
        val most = full.maxOfOrNull { words.getValue(it).size }
        if (most != null) {
            val best = full.filter { words.getValue(it).size == most }
            // Two places fit just as well ("the lodge"): don't guess.
            if (best.size == 1 && (most >= 2 || sceneNames.count { n -> words.getValue(n).any { w -> heard.any { near(it, w) } } } == 1)) return best.single()
            if (best.size > 1 || most < 2) return null
        }
        // Else one word that only one place's name has ("the lake"); when a few places share it ("Yellowstone" for
        // Yellerstone Lake and Sutton Yellerstone Ranch), the one whose name is shortest, if only one is.
        return heard.firstNotNullOfOrNull { h ->
            val fits = words.filterValues { ws -> ws.any { near(h, it) } }
            fits.keys.singleOrNull() ?: fits.minOfOrNull { it.value.size }?.let { least -> fits.filterValues { it.size == least }.keys.singleOrNull() }
        }
    }

    /** How many letters must change to turn [a] into [b]. */
    private fun edits(a: String, b: String): Int {
        var prev = IntArray(b.length + 1) { it }
        for (i in 1..a.length) {
            val cur = IntArray(b.length + 1)
            cur[0] = i
            for (j in 1..b.length) cur[j] = minOf(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1)
            prev = cur
        }
        return prev[b.length]
    }

    /** Words too common to stand for one place. */
    private val COMMON = setOf("with", "from", "into", "over", "under", "near", "road", "side", "part", "page", "drawn", "complete", "there", "here", "where", "place", "area", "others", "group", "party", "whole")

    /**
     * The named part of a place said in [text] ("the west shore"), among [areaNames]: every word of its name heard
     * (small words left out); the one with most words wins, so "northwest shore" beats "shore".
     */
    fun areaIn(text: String, areaNames: List<String>): String? {
        val said = " " + MapNames.key(text) + " "
        return areaNames.map { it to MapNames.key(it).split(' ').filter { w -> w.length >= 3 && w !in SMALL } }
            .filter { (_, ws) -> ws.isNotEmpty() && ws.all { said.contains(" $it ") } }
            .maxByOrNull { it.second.size }?.first
    }

    private val SMALL = setOf("the", "and", "of", "side", "part")

    /** Why [talk] gave no move, in plain words, for the heard log. */
    fun why(talk: String, scenes: Map<String, String>, partySceneId: String?): String {
        if (!moving(talk)) return "no move (no going word)"
        val place = sceneIn(talk, scenes.values) ?: return "no move (no place of the story named)"
        val id = scenes.entries.firstOrNull { it.value == place }?.key
        return if (id != null && id == partySceneId) "no move (the party is already at $place)" else "no move ($place named, but not who goes)"
    }

    /** A move heard in one line of talk: its card text and effect. */
    data class Move(val text: String, val effect: Effect)

    /**
     * The move [line] tells of, if any: a hero named in it (by a word only their name has) goes to the
     * place; with no hero named but words for the whole group, the party moves there. [scenes]: id to name.
     */
    fun spot(
        line: String, scenes: Map<String, String>, heroes: List<Hero>, partySceneId: String?,
        areas: Map<String, List<String>> = emptyMap(), partyArea: String = "",
    ): Move? {
        if (!moving(line)) return null
        val place = sceneIn(line, scenes.values) ?: return null
        val sceneId = scenes.entries.first { it.value == place }.key
        val area = areaIn(line, areas[sceneId].orEmpty()).orEmpty()
        val there = if (area.isEmpty()) place else "$place ($area)"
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
            named.isEmpty() && together.containsMatchIn(line) && (sceneId != partySceneId || (area.isNotEmpty() && !area.equals(partyArea, true))) ->
                Move("The party goes to $there.", Effect(EffectKind.MOVE, name = sceneId, area = area))
            else -> null
        }
    }
}
