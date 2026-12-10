package org.tellersforge.screen.game

/**
 * Reads a story's Markdown file (the one inside a story zip) into a [StoryPack].
 * The layout follows the wiki, so a Story Guide who knows the wiki can write one:
 *
 *     # Eggs Over Sunburn
 *     - **Licence:** CC BY 4.0
 *     - **Credits:** Written by …
 *     - **Dice:** d20               (or d100; d20 when left out)
 *     - **Skin:** Tavern Table      (or Wildlands, Deep Hauler, Plain; Plain when left out)
 *
 *     ## Heroes
 *     ### The Scout Drifter
 *     - **Life** 16 · **Attack** 11 · **Courage** 11 · **Luck** 10
 *     - **Items:**
 *       - Revolver: 2d6+4
 *       - Tabs ×12
 *
 *     ## Creatures
 *     ### Crab Mutant
 *     ![Crab Mutant](pictures/crab-mutant.jpg)
 *     - **Life** 21 · **Attack** 17 · **Parry** 14 · **Courage** 14
 *     - **Notes:** Pincers 1d6+3, two a round.
 *
 *     ### Pit Dog
 *     - **Wiki:** pit-dog            (takes the wiki Bestiary page; numbers given here win)
 *
 *     ## Encounters
 *     ### Pit Dogs and their handler
 *     - **Place:** Pit Dogs Camp
 *     - **Creatures:** Pit Dogs Handler, Pit Dog ×3
 *     - **Notes:** The dogs never flee while the handler is alive.
 *
 *     ## Pictures                    (maps and scenery the Story Guide can put on the Table screen)
 *     ### World map
 *     ![World map](pictures/world-map.jpg)
 *
 * Anything else (story text, other sections) is kept out of the game data and
 * ignored here. Licence and credits are required: every story carries its own
 * (the hard division rule).
 */
object StoryMarkdown {
    /** A problem in the story file, said in plain words for the Story Guide. */
    class StoryProblem(message: String) : IllegalArgumentException(message)

    /** What was read: the pack, plus the picture each creature or encounter points at (file paths inside the zip). */
    data class Result(val pack: StoryPack, val pictures: Map<String, String>)

    /**
     * Reads [markdown]. [wiki] looks up a wiki Bestiary creature by its page name
     * (such as "pit-dog"), for creatures written as "**Wiki:** pit-dog".
     */
    fun read(markdown: String, wiki: (String) -> Creature? = { null }): Result {
        val lines = markdown.lines()
        val title = lines.firstOrNull { it.startsWith("# ") }?.removePrefix("# ")?.trim()
            ?: throw StoryProblem("The story file needs a title line starting with \"# \".")
        val top = lines.takeWhile { !it.startsWith("## ") }
        val licence = field(top, "Licence") ?: field(top, "License")
            ?: throw StoryProblem("$title: add a \"- **Licence:**\" line under the title. Every story carries its own licence.")
        val credits = field(top, "Credits")
            ?: throw StoryProblem("$title: add a \"- **Credits:**\" line under the title.")

        val dice = field(top, "Dice")?.let { DiceSystem.parse(it) ?: throw StoryProblem("$title: the Dice line must say d20 or d100, not \"$it\".") }
            ?: DiceSystem.D20
        val skin = field(top, "Skin")?.let {
            SkinId.parse(it) ?: throw StoryProblem("$title: the Skin line must name a skin (${SkinId.entries.joinToString(", ") { s -> s.label }}), not \"$it\".")
        } ?: SkinId.Plain
        val sections = sections(lines, "## ")
        val pictures = mutableMapOf<String, String>()

        val heroes = entries(sections["heroes"]).map { (name, body) -> readHero(title, name, body) }
        val creatures = entries(sections["creatures"]).map { (name, body) ->
            readCreature(title, name, body, wiki).let { c ->
                val own = picture(body)
                own?.let { pictures["creature:${c.id}"] = it }
                if (own != null) c.copy(picture = "story/${own.removePrefix("./")}") else c
            }
        }
        val encounters = entries(sections["encounters"]).map { (name, body) ->
            readEncounter(title, name, body, creatures).also { e -> picture(body)?.let { pictures["encounter:${e.id}"] = it } }
        }
        // Maps and scenery for the Table screen: the ## Pictures section, then any encounter's own picture.
        val tablePictures = entries(sections["pictures"]).mapNotNull { (name, body) ->
            picture(body)?.let { StoryPicture(name, "story/${it.removePrefix("./")}") }
        } + encounters.mapNotNull { e -> pictures["encounter:${e.id}"]?.let { StoryPicture(e.name, "story/${it.removePrefix("./")}") } }
        entries(sections["pictures"]).forEach { (name, body) -> picture(body)?.let { pictures["picture:${slug(name)}"] = it } }
        dupes(heroes.map { it.id }, "heroes", title)
        dupes(creatures.map { it.id }, "creatures", title)
        dupes(encounters.map { it.id }, "encounters", title)
        return Result(StoryPack(title, licence, credits, heroes, creatures, encounters, dice, skin, tablePictures.distinctBy { it.key }), pictures)
    }

    /** "The Scout Drifter" → "the-scout-drifter". */
    fun slug(name: String): String =
        name.lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-').ifEmpty { "x" }

    private fun readHero(story: String, name: String, body: List<String>): Hero {
        val stats = numbers(body)
        if (stats.isEmpty()) throw StoryProblem("$story, hero $name: add a numbers line such as \"- **Life** 16 · **Courage** 11\".")
        val items = itemLines(body).map { line ->
            val (left, note) = line.indexOf(": ").let { if (it < 0) line to "" else line.substring(0, it) to line.substring(it + 2) }
            val m = Regex("""^(.*?)\s*[×x](\d+)$""").find(left.trim())
            val (itemName, count) = if (m != null) m.groupValues[1] to m.groupValues[2].toInt() else left.trim() to 1
            Item(itemName.trim(), count, note.trim())
        }
        return runCatching { Hero(slug(name), name, stats, items) }
            .getOrElse { throw StoryProblem("$story, hero $name: ${it.message}") }
    }

    private fun readCreature(story: String, name: String, body: List<String>, wiki: (String) -> Creature?): Creature {
        val wikiId = field(body, "Wiki")
        val base = wikiId?.let { wiki(it) ?: throw StoryProblem("$story, creature $name: the wiki has no Bestiary page \"$it\".") }
        val given = numbers(body)
        if (base == null && given.isEmpty()) {
            throw StoryProblem("$story, creature $name: add a numbers line such as \"- **Life** 18 · **Courage** 9\", or \"- **Wiki:** page-name\".")
        }
        val stats = (base?.stats.orEmpty().map { s -> given.firstOrNull { it.name == s.name } ?: s }) +
            given.filter { g -> base?.stats.orEmpty().none { it.name == g.name } }
        val notes = listOfNotNull(base?.notes?.takeIf { it.isNotBlank() }, field(body, "Notes")).joinToString(" ")
        // A creature with its own numbers still gets the Bestiary's picture when the wiki has one by that name.
        val picture = base?.picture?.takeIf { it.isNotEmpty() } ?: bestiaryPicture(name, wiki)
        return Creature(slug(name), name, stats, notes, picture)
    }

    /**
     * The wiki Bestiary's picture for a creature called [name]: its page by the same
     * name, else without the first words ("Young Bearded Drake" → "bearded-drake"). Empty if none.
     */
    private fun bestiaryPicture(name: String, wiki: (String) -> Creature?): String {
        val words = slug(name).split('-')
        return words.indices.asSequence()
            .map { words.drop(it).joinToString("-") }
            .filter { it.length >= 3 }
            .firstNotNullOfOrNull { id -> runCatching { wiki(id) }.getOrNull()?.picture?.takeIf { it.isNotEmpty() } }
            .orEmpty()
    }

    private fun readEncounter(story: String, name: String, body: List<String>, creatures: List<Creature>): Encounter {
        val list = field(body, "Creatures") ?: throw StoryProblem("$story, encounter $name: add a \"- **Creatures:**\" line.")
        val counts = linkedMapOf<String, Int>()
        list.split(",").map { it.trim() }.filter { it.isNotEmpty() }.forEach { part ->
            val m = Regex("""^(.*?)\s*[×x](\d+)$""").find(part)
            val (creatureName, count) = if (m != null) m.groupValues[1].trim() to m.groupValues[2].toInt() else part to 1
            val c = creatures.firstOrNull { it.name.equals(creatureName, ignoreCase = true) || it.id == slug(creatureName) }
                ?: throw StoryProblem("$story, encounter $name: there is no creature called \"$creatureName\" under ## Creatures.")
            counts[c.id] = (counts[c.id] ?: 0) + count
        }
        return Encounter(slug(name), name, field(body, "Place").orEmpty(), counts, field(body, "Notes").orEmpty())
    }

    /** Every "**Name** N" on the numbers lines (lines made of · separated fields), in order. Threat is not a stat. */
    internal fun numbers(body: List<String>): List<Stat> {
        val out = mutableListOf<Stat>()
        body.filter { it.startsWith("- **") && !it.substringAfter("- **").substringBefore("**").endsWith(":") }.forEach { line ->
            Bestiary.plain(line.removePrefix("- ")).split("·").forEach { part ->
                val m = Regex("""^(.+?)\s+(\d+)\b""").find(part.trim()) ?: return@forEach
                val statName = m.groupValues[1].trim()
                if (statName != "Threat" && out.none { it.name == statName }) out += m.groupValues[2].toInt().let { Stat(statName, it, it) }
            }
        }
        // Wiki-style attribute lines give Courage as COU.
        if (out.none { it.name == "Courage" }) {
            field(body, "Attributes")?.let { Regex("""\bCOU (\d+)""").find(it) }?.groupValues?.get(1)?.toInt()
                ?.let { out += Stat("Courage", it, it) }
        }
        return out
    }

    private fun itemLines(body: List<String>): List<String> {
        val start = body.indexOfFirst { Bestiary.plain(it.removePrefix("- ")).startsWith("Items:") }
        if (start < 0) return emptyList()
        val inline = Bestiary.plain(body[start].removePrefix("- ")).removePrefix("Items:").trim()
        val nested = body.drop(start + 1).takeWhile { it.startsWith("  ") || it.startsWith("\t") }
            .map { it.trim() }.filter { it.startsWith("- ") }.map { Bestiary.plain(it.removePrefix("- ")) }
        return (if (inline.isNotEmpty()) inline.split(";").map { it.trim() } else emptyList()) + nested
    }

    /** "- **Label:** value" → value, plain text. */
    private fun field(lines: List<String>, label: String): String? = lines.firstNotNullOfOrNull { line ->
        val p = Bestiary.plain(line.trim().removePrefix("- "))
        if (p.startsWith("$label:", ignoreCase = true)) p.substring(label.length + 1).trim().takeIf { it.isNotEmpty() } else null
    }

    private fun picture(body: List<String>): String? =
        body.firstNotNullOfOrNull { Regex("""!\[[^\]]*]\(([^)\s]+)""").find(it)?.groupValues?.get(1) }

    /** Splits lines into (heading, lines below it) by heading marker, in order. */
    private fun split(lines: List<String>, marker: String): List<Pair<String, List<String>>> {
        val out = mutableListOf<Pair<String, MutableList<String>>>()
        lines.forEach { line ->
            if (line.startsWith(marker)) out += line.removePrefix(marker).trim() to mutableListOf()
            else out.lastOrNull()?.second?.add(line)
        }
        return out
    }

    private fun sections(lines: List<String>, marker: String): Map<String, List<String>> =
        split(lines, marker).associate { (k, v) -> k.lowercase() to v }

    private fun entries(section: List<String>?): List<Pair<String, List<String>>> = section?.let { split(it, "### ") }.orEmpty()

    private fun dupes(ids: List<String>, what: String, story: String) {
        ids.groupBy { it }.filter { it.value.size > 1 }.keys.firstOrNull()
            ?.let { throw StoryProblem("$story: two $what have the same name ($it).") }
    }
}
