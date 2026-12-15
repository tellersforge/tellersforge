package org.tellersforge.screen.ai

import kotlinx.serialization.Serializable
import org.tellersforge.screen.game.Bestiary
import org.tellersforge.screen.game.StoryMarkdown
import org.tellersforge.screen.game.StoryPack
import org.tellersforge.screen.game.StoryPicture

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
    /** Where this place is on the story's maps (the big AI reads them off the map pictures during prep). */
    val spots: List<ScenePlace> = emptyList(),
    /**
     * Named parts of a big place ("West shore" of a lake, a town's market), each with its own spots, so a
     * phrase said at the table puts the party on the exact spot when zoomed in (Danny, 2026-12-11).
     */
    val areas: List<SceneArea> = emptyList(),
)

/** A named part of a scene, with where it is on the story's maps. */
@Serializable
data class SceneArea(val name: String, val spots: List<ScenePlace> = emptyList())

/** Walking times and distances in plain words (eight hours' walking a day, about 20 miles). */
object Walk {
    /** Miles walked in a day on foot (8 hours at 2.5 miles an hour). */
    const val MILES_A_DAY = 20f

    /** A walk of [days] in plain words: "about 3 hours on foot", "about 1½ days on foot". */
    fun text(days: Float): String {
        val hours = days * 8
        if (hours < 1f) return "under an hour on foot"
        if (hours < 7f) return "about ${kotlin.math.round(hours).toInt()} hours on foot"
        val halves = kotlin.math.round(days * 2).toInt().coerceAtLeast(2)
        val whole = halves / 2
        val n = if (halves % 2 == 0) "$whole" else "$whole½"
        return "about $n day" + (if (halves == 2) "" else "s") + " on foot"
    }

    /** The distance of a walk of [days], in miles: "about 30 miles". */
    fun miles(days: Float): String {
        val m = days * MILES_A_DAY
        return if (m < 1f) "under a mile" else "about ${kotlin.math.round(m).toInt()} mile" + if (kotlin.math.round(m).toInt() == 1) "" else "s"
    }
}

/** The eight ways the party can set off, with their heading in degrees clockwise from north. */
enum class Compass(val label: String, val degrees: Double) {
    N("N", 0.0), NE("NE", 45.0), E("E", 90.0), SE("SE", 135.0), S("S", 180.0), SW("SW", 225.0), W("W", 270.0), NW("NW", 315.0);

    /** The full name, "north-east". */
    val words: String get() = when (this) {
        N -> "north"; NE -> "north-east"; E -> "east"; SE -> "south-east"; S -> "south"; SW -> "south-west"; W -> "west"; NW -> "north-west"
    }
}

/**
 * A scene's spot on one of the story's maps: [map] is the map's name as the
 * story's ## Pictures writes it; [x] and [y] are fractions (0 left/top, 1 right/bottom).
 */
@Serializable
data class ScenePlace(val map: String, val x: Float, val y: Float)

/**
 * A close-up map that shows part of a bigger one in more detail (Danny, 2026-12-11: like
 * TAK's map layers). [map] is the close-up, [on] the bigger map, and [x], [y], [w], [h]
 * the box it covers on the bigger map, as fractions. Zooming into that box on the bigger
 * map shows the close-up there.
 */
@Serializable
data class MapInset(
    val map: String, val on: String, val x: Float, val y: Float, val w: Float, val h: Float,
    /** How wide the ground the close-up shows is, in miles, from its Size line (0 when not given). */
    val widthMiles: Float = 0f,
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
        /** Also reads what the big AI adds around it: "8 in 12 per day", "about 30% each day", "1 in 6 (at night)". */
        fun parse(text: String): Chance? {
            val t = text.trim().lowercase()
            Regex("""(\d+)\s*(in|/|out of)\s*(\d+)""").find(t)?.let {
                return runCatching { Chance(it.groupValues[1].toInt(), it.groupValues[3].toInt()) }.getOrNull()
            }
            Regex("""(\d+)\s*%""").find(t)?.let { return runCatching { Chance(it.groupValues[1].toInt(), 100) }.getOrNull() }
            return null
        }
    }
}

/** The road between two places, and how likely a random encounter is on the way. Works both ways. */
@Serializable
data class Route(val from: String, val to: String, val chance: Chance, val cards: List<String>, val onFoot: String = "") {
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
/** How the big AI names a clean redraw of a map: "<map name> (drawn)". */
const val DRAWN_SUFFIX = "(drawn)"

data class ContextMap(
    val title: String,
    val scenes: List<SceneCard> = emptyList(),
    val drawers: List<Drawer> = emptyList(),
    val routes: List<Route> = emptyList(),
    val cards: List<EncounterCard> = emptyList(),
    /** Close-up maps laid into bigger ones. */
    val insets: List<MapInset> = emptyList(),
    /** Maps the Map lines name that the story doesn't have (their spots are passed over), to tell the Story Guide. */
    val missingMaps: List<String> = emptyList(),
    /** For each map (by name): how far one day on foot reaches, as a share of the map's width (## Map scale). */
    val dayOnFoot: Map<String, Float> = emptyMap(),
    /** What is on each map (## Map sheet, and the older ## Water): water, roads, ground, heights. */
    val sheets: List<MapSheet> = emptyList(),
    /** Things the big AI added that the book doesn't have (## Additions to review), for the Story Guide to approve. */
    val additions: List<Addition> = emptyList(),
    /** The book's quests with their critical plot points (## Quests), for the quest notes. */
    val quests: List<Quest> = emptyList(),
    /** Roads left out because they couldn't be read, in plain words for the Story Guide. */
    val problems: List<String> = emptyList(),
) {
    fun scene(id: String?): SceneCard? = scenes.firstOrNull { it.id == id }

    /** The sheet for a map (by loose name), or an empty one. */
    fun sheetFor(map: String): MapSheet = sheets.firstOrNull { MapNames.key(it.map) == MapNames.key(map) }
        ?: MapSheet(map, dayOnFoot = dayOnFoot.entries.firstOrNull { MapNames.key(it.key) == MapNames.key(map) }?.value ?: 0f)

    /**
     * How long the walk from one scene to another takes (Danny, 2026-12-11): the road's own "On foot" if the
     * big AI gave one, else worked out from the map's scale and the straight distance (a third more for the
     * road's bends). Empty when neither is known.
     */
    fun footTime(fromId: String, toId: String): String {
        route(fromId, toId)?.onFoot?.takeIf { it.isNotBlank() }?.let { return it }
        val a = scene(fromId)?.spots.orEmpty()
        val b = scene(toId)?.spots.orEmpty()
        for (p in a) {
            val q = b.firstOrNull { it.map.equals(p.map, true) } ?: continue
            val day = dayOnFoot.entries.firstOrNull { MapNames.key(it.key) == MapNames.key(p.map) }?.value ?: continue
            if (day <= 0f) continue
            // Spots are shares of width and height; the scale is a share of the width, so this works for the map's own shape only roughly.
            val dx = q.x - p.x
            val dy = q.y - p.y
            return Walk.text(kotlin.math.sqrt(dx * dx + dy * dy) * 1.33f / day)
        }
        return ""
    }

    /** The close-ups laid into the map called [mapName]. */
    fun insetsOn(mapName: String): List<MapInset> {
        // A redraw ("<map> (drawn)") lines up with its original pixel for pixel, so it carries the original's close-ups too.
        val original = mapName.trim().removeSuffix(DRAWN_SUFFIX).trim()
        return insets.filter { it.on.equals(mapName, true) || it.on.equals(original, true) }.distinctBy { it.map.lowercase() }
    }

    /** The scene's spot on the named map, if it has one. */
    fun spot(sceneId: String?, mapName: String): ScenePlace? = scene(sceneId)?.spots?.firstOrNull { it.map.equals(mapName, true) }

    /**
     * The scene the party is at when the Story Guide puts the party marker at (x, y)
     * on a map: the nearest scene on that map, if one is close enough (within a
     * tenth of the map). Null when nothing is near.
     */
    fun sceneNear(mapName: String, x: Float, y: Float, reach: Float = 0.1f): SceneCard? =
        scenes.mapNotNull { s -> s.spots.firstOrNull { it.map.equals(mapName, true) }?.let { p -> s to ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y)) } }
            .filter { it.second <= reach * reach }.minByOrNull { it.second }?.first

    /** The other scenes on the same map as [sceneId], nearest first, with which way they lie. */
    fun around(sceneId: String?): List<Pair<SceneCard, String>> {
        val here = scene(sceneId)?.spots?.firstOrNull() ?: return emptyList()
        return scenes.filter { it.id != sceneId }.mapNotNull { s ->
            s.spots.firstOrNull { it.map.equals(here.map, true) }?.let { p -> Triple(s, p.x - here.x, p.y - here.y) }
        }.sortedBy { (_, dx, dy) -> dx * dx + dy * dy }.map { (s, dx, dy) -> s to direction(dx, dy) }
    }

    /**
     * The places that lie roughly [way] from the party (Danny, 2026-12-11: an 8-way compass to pick where they
     * set off to): within 35 degrees of that heading from the party's spot ([area]'s spot if it has one), on the
     * same map, nearest first, with how far each is.
     */
    fun toward(sceneId: String?, way: Compass, area: String = ""): List<Pair<SceneCard, String>> {
        val scene = scene(sceneId) ?: return emptyList()
        val here = scene.areas.firstOrNull { it.name.equals(area, true) }?.spots?.firstOrNull() ?: scene.spots.firstOrNull() ?: return emptyList()
        return scenes.filter { it.id != sceneId }.mapNotNull { s ->
            s.spots.firstOrNull { it.map.equals(here.map, true) }?.let { p -> Triple(s, p.x - here.x, p.y - here.y) }
        }.filter { (_, dx, dy) ->
            // Bearing clockwise from north; the map's y grows downward.
            val bearing = (kotlin.math.atan2(dx.toDouble(), (-dy).toDouble()) * 180 / kotlin.math.PI + 360) % 360
            val off = kotlin.math.abs(((bearing - way.degrees + 540) % 360) - 180)
            (dx != 0f || dy != 0f) && off <= 35.0
        }.sortedBy { (_, dx, dy) -> dx * dx + dy * dy }.map { (s, dx, dy) -> s to direction(dx, dy).substringAfter(", ") }
    }

    /** "north-east, near" from a step across the map (y grows downward, north is up). */
    private fun direction(dx: Float, dy: Float): String {
        val d = kotlin.math.sqrt(dx * dx + dy * dy)
        val ns = when { dy < -d * 0.38f -> "north"; dy > d * 0.38f -> "south"; else -> "" }
        val ew = when { dx > d * 0.38f -> "east"; dx < -d * 0.38f -> "west"; else -> "" }
        val way = listOf(ns, ew).filter { it.isNotEmpty() }.joinToString("-").ifEmpty { "here" }
        val far = when { d < 0.12f -> "near"; d < 0.35f -> "a fair way"; else -> "far" }
        return "$way, $far"
    }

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
 *     - **Map:** Region map @ 28, 68      (its spot on a story map: % from left, % from top; ";" between maps)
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
        val missing = mutableListOf<String>()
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
                spots = spots(title, name, field(body, "Map"), pack, missing),
                areas = fields(body, "Area").mapNotNull { a ->
                    val areaName = a.substringBefore('=').trim()
                    if (areaName.isEmpty() || !a.contains('=')) throw StoryMarkdown.StoryProblem("$title, scene $name: an Area line should look like \"West shore = Region map @ 47.5, 55.2\".")
                    SceneArea(areaName, spots(title, "$name, area $areaName", a.substringAfter('='), pack, missing))
                },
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

        // One road the AI wrote oddly is left out (and named), so the rest of the map still loads (2026-12-11: one
        // chance written "8 in 12 per day" kept the whole map, and its close-ups, from loading).
        val routeProblems = mutableListOf<String>()
        val routes = entries(sections["routes"]).mapNotNull { (name, body) -> try {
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
                onFoot = field(body, "On foot").orEmpty(),
                cards = list(field(body, "Cards")).map { c ->
                    StoryMarkdown.slug(c).also {
                        if (it !in cardIds) throw StoryMarkdown.StoryProblem("$title, route $name: there is no encounter card called \"$c\".")
                    }
                },
            )
        } catch (e: StoryMarkdown.StoryProblem) { routeProblems += (e.message ?: name); null } }
        // Close-up maps: "### <close-up map>" with "- **On:** <bigger map> @ left, top, width, height" (percent).
        // A map the story doesn't have (yet) is passed over, so the rest of the paste still works.
        val insets = entries(sections["close-up maps"]).mapNotNull { (name, body) ->
            val on = field(body, "On") ?: return@mapNotNull null
            val m = Regex("""^(.+?)\s*@\s*([\d.]+)\s*%?\s*,\s*([\d.]+)\s*%?\s*,\s*([\d.]+)\s*%?\s*,\s*([\d.]+)\s*%?$""").find(on)
                ?: throw StoryMarkdown.StoryProblem("$title, close-up map $name: the On line should look like \"Region map @ 20, 55, 12, 10\" (left, top, width, height, in percent).")
            val (parent, xs, ys, ws, hs) = m.destructured
            val known = { n: String -> pack?.let { findMap(it, n)?.name } ?: n.trim().takeIf { pack == null } }
            val inset = known(name) ?: return@mapNotNull null
            // The original may not be in the game when only its clean redraw came with the prep: the redraw lines up with it.
            val big = (pack?.let { findMapOrRedraw(it, parent)?.name } ?: parent.trim().takeIf { pack == null }) ?: return@mapNotNull null
            val nums = listOf(xs, ys, ws, hs).map { (it.toFloatOrNull() ?: return@mapNotNull null) / 100f }
            if (nums.any { it < 0f || it > 1f } || nums[2] <= 0f || nums[3] <= 0f) return@mapNotNull null
            // "- **Size:** 400 x 300 yards": the ground it shows, so the app can lay it in at true scale (Danny, 2026-12-15).
            val size = field(body, "Size")?.let { Regex("(?i)([\\d.]+)\\s*(?:x|×|by)\\s*[\\d.]+\\s*(miles?|mi|yards?|yds?|feet|foot|ft|km|metres?|meters?|m)\\b").find(it) }
            val miles = size?.let { m -> (m.groupValues[1].toFloatOrNull() ?: 0f) * when (m.groupValues[2].lowercase().trimEnd('s')) {
                "mile", "mi" -> 1f; "yard", "yd" -> 1f / 1760f; "feet", "foot", "ft" -> 1f / 5280f; "km" -> 0.621371f; else -> 0.000621371f
            } } ?: 0f
            MapInset(inset, big, nums[0], nums[1], nums[2], nums[3], miles)
        }
        dupes(scenes.map { it.id }, "scenes", title)
        dupes(drawers.map { it.id }, "drawers", title)
        dupes(cards.map { it.id }, "encounter cards", title)
        // Map scale: "- **<map name>:** <percent of the map's width one day on foot reaches>".
        val dayOnFoot = sections["map scale"].orEmpty().mapNotNull { line ->
            Regex("""\*\*(.+?):\*\*\s*([\d.]+)""").find(line)?.let { m -> m.groupValues[2].toFloatOrNull()?.let { m.groupValues[1].trim() to it / 100f } }
        }.toMap()
        val sheets = MapSheet.read(sections) { name -> pack?.let { findMapOrRedraw(it, name)?.name } ?: name.trim().takeIf { pack == null && it.isNotEmpty() } }
            .map { sh -> sh.copy(dayOnFoot = dayOnFoot.entries.firstOrNull { MapNames.key(it.key) == MapNames.key(sh.map) }?.value ?: 0f) }
        // Additions to review: "### <what it is>" with Tier, Map ("<map> @ x, y"), Why and SVG id lines.
        val additions = entries(sections["additions to review"]).mapNotNull { (what, body) ->
            val spot = field(body, "Map")?.let { Regex("""^(.+?)\s*@\s*([\d.]+)\s*%?\s*,\s*([\d.]+)\s*%?""").find(it.trim()) } ?: return@mapNotNull null
            val mapName = spot.groupValues[1].trim()
            val known = pack?.let { findMapOrRedraw(it, mapName)?.name } ?: mapName.takeIf { pack == null } ?: return@mapNotNull null
            val tier = field(body, "Tier")?.let { Regex("""\d""").find(it)?.value?.toIntOrNull() } ?: 3
            Addition(
                id = field(body, "SVG id")?.trim()?.takeIf { it.isNotEmpty() } ?: ("add-" + StoryMarkdown.slug(what)),
                tier = tier.coerceIn(2, 3), what = what, map = known,
                x = spot.groupValues[2].toFloat() / 100f, y = spot.groupValues[3].toFloat() / 100f,
                why = field(body, "Why").orEmpty(),
            )
        }
        // Quests: "### <quest>" with Starts, Plot points (";"-separated or one "- " line each), Leads to and Plays at.
        val quests = entries(sections["quests"]).map { (name, body) ->
            val inline = field(body, "Plot points")?.split(';')?.map { it.trim() }?.filter { it.isNotEmpty() }.orEmpty()
            val listed = fields(body, "Plot point")
            Quest(
                id = StoryMarkdown.slug(name), name = name,
                starts = field(body, "Starts").orEmpty(),
                points = (inline + listed).distinct().take(QuestNotes.MAX_POINTS),
                leadsTo = list(field(body, "Leads to")),
                places = list(field(body, "Plays at")),
            )
        }
        return ContextMap(title, scenes, drawers, routes, cards, insets, missing.distinctBy { it.lowercase() }, dayOnFoot, sheets, additions, quests, routeProblems)
    }

    private fun encounterId(title: String, where: String, name: String, pack: StoryPack?): String {
        val id = StoryMarkdown.slug(name)
        if (pack != null && pack.encounters.none { it.id == id || it.name.equals(name, true) }) {
            throw StoryMarkdown.StoryProblem("$title, $where: the story has no encounter called \"$name\".")
        }
        return pack?.encounters?.firstOrNull { it.id == id || it.name.equals(name, true) }?.id ?: id
    }

    /** "Test region map @ 28, 68; Test town map @ 50, 40" (percent from the left, percent from the top). */
    private fun spots(title: String, scene: String, text: String?, pack: StoryPack?, missing: MutableList<String>): List<ScenePlace> =
        text.orEmpty().split(';').map { it.trim() }.filter { it.isNotEmpty() }.mapNotNull { part ->
            val m = Regex("""^(.+?)\s*@\s*(\d+(?:\.\d+)?)\s*%?\s*,\s*(\d+(?:\.\d+)?)\s*%?$""").find(part)
                ?: throw StoryMarkdown.StoryProblem("$title, scene $scene: the Map line should look like \"Region map @ 28, 68\" (percent from the left, percent from the top).")
            val (mapName, xs, ys) = m.destructured
            val x = xs.toFloat()
            val y = ys.toFloat()
            if (x > 100f || y > 100f) throw StoryMarkdown.StoryProblem("$title, scene $scene: map spots go from 0 to 100.")
            val known = pack?.let { findMapOrRedraw(it, mapName) }
            // A map the story doesn't have (yet): an AI-drawn one that went on in a later reply, or one named
            // a little differently. Its spot is passed over, so the rest of the map still works.
            if (pack != null && known == null) {
                if (!mapName.trim().endsWith("(drawn)", ignoreCase = true)) missing += mapName.trim()
                return@mapNotNull null
            }
            ScenePlace(known?.name ?: mapName.trim(), x / 100f, y / 100f)
        }.distinctBy { it.map.lowercase() }

    /**
     * The story's map called [name]: the same name, or failing that the same once case, commas,
     * apostrophes and other marks are left out ("Roose Motor Lodge" finds "'Roose' Motor Lodge").
     */
    fun findMap(pack: StoryPack, name: String): StoryPicture? =
        pack.pictures.firstOrNull { it.name.equals(name.trim(), true) }
            ?: MapNames.key(name).let { k -> pack.pictures.firstOrNull { MapNames.key(it.name) == k } }

    /**
     * As [findMap], or else the map's clean redraw ("<name> (drawn)"), which lines up with it pixel for pixel
     * (2026-12-11: the prep zip carried only the redraw, so every close-up "On" the original was dropped).
     */
    fun findMapOrRedraw(pack: StoryPack, name: String): StoryPicture? =
        findMap(pack, name) ?: if (name.trim().endsWith(DRAWN_SUFFIX, true)) null else findMap(pack, "${name.trim()} $DRAWN_SUFFIX")

    private fun isField(line: String) = Regex("""^\s*-?\s*\*\*[^*]+:\*\*""").containsMatchIn(line)

    private fun field(lines: List<String>, label: String): String? = lines.firstNotNullOfOrNull { line ->
        val p = Bestiary.plain(line.trim().removePrefix("- "))
        if (p.startsWith("$label:", ignoreCase = true)) p.substring(label.length + 1).trim().takeIf { it.isNotEmpty() } else null
    }

    private fun fields(lines: List<String>, label: String): List<String> = lines.mapNotNull { line ->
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

/**
 * Something the big AI added to a map that the book doesn't have (Danny, 2026-12-11): tier 2 is needed by the
 * story (with the book page that calls for it), tier 3 is filler (a shed, a wreck) that can serve as a random
 * encounter or discovery spot. It stays dotted and off the Table until the Story Guide approves it.
 */
@Serializable
data class Addition(val id: String, val tier: Int, val what: String, val map: String, val x: Float, val y: Float, val why: String = "")

/** Map names compared loosely: file names can't hold every mark a map's name has. */
object MapNames {
    /** [name] in lower case, with only letters, digits, brackets and single spaces (dashes count as spaces). */
    fun key(name: String): String =
        name.lowercase().replace(Regex("""[-_]"""), " ").replace(Regex("""[^\p{L}\p{N}() ]"""), "").replace(Regex("""\s+"""), " ").trim()
}
