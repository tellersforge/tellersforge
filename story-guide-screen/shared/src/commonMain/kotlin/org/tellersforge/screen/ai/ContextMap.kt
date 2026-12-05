package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable
import org.tellersforge.screen.game.Bestiary
import org.tellersforge.screen.game.StoryMarkdown
import org.tellersforge.screen.game.StoryPack

/**
 * One place in the story, as the local AI keeps it in mind while the party is there
 * (layer 1 of the live context).
 */
@Serializable
data class SceneCard(
    val id: String,
    val name: String,
    /** What the place is like: look, sound, smell, light. */
    val where: String = "",
    /** Who is here besides the heroes. */
    val present: String = "",
    /** Ids of the story's encounters that can happen here. */
    val encounters: List<String> = emptyList(),
    /** Names of places the party can go next. */
    val leadsTo: List<String> = emptyList(),
    val notes: String = "",
)

/**
 * Material kept out of the AI's view until the table talk calls for it (layer 4),
 * such as a town the party hasn't visited yet or a secret.
 */
@Serializable
data class Drawer(
    val id: String,
    val name: String,
    /** The scene it belongs to, or empty for anywhere. */
    val place: String = "",
    /** Words that open the drawer when someone says them at the table. Its name always counts. */
    val keywords: List<String> = emptyList(),
    val text: String = "",
)

/** "2 in 6", or "30%" (30 in 100). */
@Serializable
data class Chance(val inN: Int, val outOf: Int) {
    init {
        require(outOf > 0) { "A chance needs something to be out of." }
        require(inN in 0..outOf) { "A chance of $inN in $outOf doesn't work." }
    }

    override fun toString() = if (outOf == 100) "$inN%" else "$inN in $outOf"

    companion object {
        fun parse(text: String): Chance? {
            val t = text.trim().lowercase()
            Regex("""^(\d+)\s*%$""").find(t)?.let { return runCatching { Chance(it.groupValues[1].toInt(), 100) }.getOrNull() }
            Regex("""^(\d+)\s*(in|/|out of)\s*(\d+)$""").find(t)?.let {
                return runCatching { Chance(it.groupValues[1].toInt(), it.groupValues[3].toInt()) }.getOrNull()
            }
            return null
        }
    }
}

/** The road between two places, and how likely a random encounter is on the way. Works both ways. */
@Serializable
data class Route(val from: String, val to: String, val chance: Chance, val cards: List<String>) {
    fun joins(a: String, b: String) = (from == a && to == b) || (from == b && to == a)
}

/**
 * A ready-made random encounter for travel, prepared by the big AI during prep or
 * written by hand. Either it starts one of the story's encounters, or it names
 * creatures straight from the story, or it is just something that happens.
 */
@Serializable
data class EncounterCard(
    val id: String,
    val name: String,
    val text: String = "",
    /** A story encounter to start, by id. */
    val encounter: String = "",
    /** Story creature id → how many. */
    val creatures: Map<String, Int> = emptyMap(),
)

/**
 * The context map the big online AI builds during prep: a scene card for each
 * place, drawers sorted by place, the roads between places and the random
 * encounter cards for them. The local AI runs live play from it in layers.
 */
@Serializable
data class ContextMap(
    val title: String,
    val scenes: List<SceneCard> = emptyList(),
    val drawers: List<Drawer> = emptyList(),
    val routes: List<Route> = emptyList(),
    val cards: List<EncounterCard> = emptyList(),
) {
    fun scene(id: String?): SceneCard? = scenes.firstOrNull { it.id == id }

    fun card(id: String): EncounterCard? = cards.firstOrNull { it.id == id }

    /** The road between two scenes (by id), if the map has one. */
    fun route(fromId: String, toId: String): Route? = routes.firstOrNull { it.joins(fromId, toId) }

    /** Scenes the party can travel to from here: the scene's "Leads to" places and every road from it. */
    fun nextScenes(fromId: String): List<SceneCard> {
        val here = scene(fromId) ?: return scenes
        val ids = here.leadsTo.map(StoryMarkdown::slug) +
            routes.filter { it.from == fromId }.map { it.to } + routes.filter { it.to == fromId }.map { it.from }
        return ids.distinct().mapNotNull(::scene)
    }
}

/**
 * Reads a context map written in Markdown, in the same wiki-like layout as the
 * story file:
 *
 *     # Context map: Eggs Over Sunburn
 *
 *     ## Scenes
 *     ### Sunburn Springs
 *     - **Where:** Hot springs camp at dawn, steam everywhere.
 *     - **Present:** The camp cook, a few travellers.
 *     - **Encounters:** Breakfast raid at the Sulfur Spoon
 *     - **Leads to:** Geyser Basins, Pit Dogs Camp
 *     - **Notes:** Short facts the local AI should keep in mind here.
 *
 *     ## Drawers
 *     ### The cook's secret
 *     - **Place:** Sunburn Springs        (left out: anywhere)
 *     - **Keywords:** cook, recipe
 *     Any lines below are the drawer's text.
 *
 *     ## Routes
 *     ### Sunburn Springs to Geyser Basins
 *     - **Chance:** 2 in 6                (or 30%)
 *     - **Cards:** Drakes in the scrub, Bi-son stampede
 *
 *     ## Encounter cards
 *     ### Drakes in the scrub
 *     - **Encounter:** A pair of Young Bearded Drakes    (a story encounter), or
 *     - **Creatures:** Roach ×3                          (story creatures)
 *     - **Text:** Two drakes dart out of the scrub.
 *
 * Problems are said in plain words, like the story file's.
 */
object ContextMapMarkdown {
    fun read(markdown: String, pack: StoryPack? = null): ContextMap {
        val lines = markdown.replace("\r\n", "\n").lines()
        val title = lines.firstOrNull { it.startsWith("# ") }?.removePrefix("# ")?.trim()
            ?: throw StoryMarkdown.StoryProblem("The context map needs a title line starting with \"# \".")
        val sections = split(lines, "## ").associate { (k, v) -> k.lowercase() to v }

        val scenes = entries(sections["scenes"]).map { (name, body) ->
            SceneCard(
                id = StoryMarkdown.slug(name),
                name = name,
                where = field(body, "Where").orEmpty(),
                present = field(body, "Present").orEmpty(),
                encounters = list(field(body, "Encounters")).map { e -> encounterId(title, "scene $name", e, pack) },
                leadsTo = list(field(body, "Leads to")),
                notes = field(body, "Notes").orEmpty(),
            )
        }
        val sceneIds = scenes.map { it.id }.toSet()
        fun sceneId(where: String, name: String): String {
            val id = StoryMarkdown.slug(name)
            if (id !in sceneIds) throw StoryMarkdown.StoryProblem("$title, $where: there is no scene called \"$name\" under ## Scenes.")
            return id
        }
        scenes.forEach { s -> s.leadsTo.forEach { sceneId("scene ${s.name}, Leads to", it) } }

        val drawers = entries(sections["drawers"]).map { (name, body) ->
            Drawer(
                id = StoryMarkdown.slug(name),
                name = name,
                place = field(body, "Place")?.let { sceneId("drawer $name", it) }.orEmpty(),
                keywords = list(field(body, "Keywords")),
                text = body.filterNot { isField(it) }.map { Bestiary.plain(it.trim().removePrefix("- ")) }
                    .filter { it.isNotBlank() }.joinToString("\n"),
            )
        }

        val cards = entries(sections["encounter cards"]).map { (name, body) ->
            val creatures = linkedMapOf<String, Int>()
            list(field(body, "Creatures")).forEach { part ->
                val m = Regex("""^(.*?)\s*[×x](\d+)$""").find(part)
                val (creatureName, count) = if (m != null) m.groupValues[1].trim() to m.groupValues[2].toInt() else part to 1
                val c = pack?.creatures?.firstOrNull { it.name.equals(creatureName, true) || it.id == StoryMarkdown.slug(creatureName) }
                    ?: throw StoryMarkdown.StoryProblem("$title, encounter card $name: the story has no creature called \"$creatureName\".")
                creatures[c.id] = (creatures[c.id] ?: 0) + count
            }
            EncounterCard(
                id = StoryMarkdown.slug(name),
                name = name,
                text = field(body, "Text").orEmpty(),
                encounter = field(body, "Encounter")?.let { encounterId(title, "encounter card $name", it, pack) }.orEmpty(),
                creatures = creatures,
            )
        }
        val cardIds = cards.map { it.id }.toSet()

        val routes = entries(sections["routes"]).map { (name, body) ->
            val parts = name.split(Regex("""\s+to\s+""", RegexOption.IGNORE_CASE))
            if (parts.size != 2) throw StoryMarkdown.StoryProblem("$title, route \"$name\": write it as \"### Place to Place\".")
            val chanceText = field(body, "Chance")
                ?: throw StoryMarkdown.StoryProblem("$title, route $name: add a \"- **Chance:**\" line, such as 2 in 6 or 30%.")
            val chance = Chance.parse(chanceText)
                ?: throw StoryMarkdown.StoryProblem("$title, route $name: the chance must look like 2 in 6 or 30%, not \"$chanceText\".")
            Route(
                from = sceneId("route $name", parts[0].trim()),
                to = sceneId("route $name", parts[1].trim()),
                chance = chance,
                cards = list(field(body, "Cards")).map { c ->
                    StoryMarkdown.slug(c).also {
                        if (it !in cardIds) throw StoryMarkdown.StoryProblem("$title, route $name: there is no encounter card called \"$c\".")
                    }
                },
            )
        }
        dupes(scenes.map { it.id }, "scenes", title)
        dupes(drawers.map { it.id }, "drawers", title)
        dupes(cards.map { it.id }, "encounter cards", title)
        return ContextMap(title, scenes, drawers, routes, cards)
    }

    private fun encounterId(title: String, where: String, name: String, pack: StoryPack?): String {
        val id = StoryMarkdown.slug(name)
        if (pack != null && pack.encounters.none { it.id == id || it.name.equals(name, true) }) {
            throw StoryMarkdown.StoryProblem("$title, $where: the story has no encounter called \"$name\".")
        }
        return pack?.encounters?.firstOrNull { it.id == id || it.name.equals(name, true) }?.id ?: id
    }

    private fun isField(line: String) = Regex("""^\s*-?\s*\*\*[^*]+:\*\*""").containsMatchIn(line)

    private fun field(lines: List<String>, label: String): String? = lines.firstNotNullOfOrNull { line ->
        val p = Bestiary.plain(line.trim().removePrefix("- "))
        if (p.startsWith("$label:", ignoreCase = true)) p.substring(label.length + 1).trim().takeIf { it.isNotEmpty() } else null
    }

    private fun list(text: String?): List<String> =
        text?.split(",")?.map { it.trim() }?.filter { it.isNotEmpty() && !it.equals("none", true) }.orEmpty()

    private fun split(lines: List<String>, marker: String): List<Pair<String, List<String>>> {
        val out = mutableListOf<Pair<String, MutableList<String>>>()
        lines.forEach { line ->
            if (line.startsWith(marker)) out += line.removePrefix(marker).trim() to mutableListOf()
            else out.lastOrNull()?.second?.add(line)
        }
        return out
    }

    private fun entries(section: List<String>?) = section?.let { split(it, "### ") }.orEmpty()

    private fun dupes(ids: List<String>, what: String, title: String) {
        ids.groupBy { it }.filter { it.value.size > 1 }.keys.firstOrNull()
            ?.let { throw StoryMarkdown.StoryProblem("$title: two $what have the same name ($it).") }
    }
}
