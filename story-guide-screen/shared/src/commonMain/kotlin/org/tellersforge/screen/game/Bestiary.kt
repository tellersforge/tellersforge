package org.tellersforge.screen.game

/**
 * Reads creatures straight from the Teller's Forge wiki's Bestiary pages, as
 * they are (no cleaned copy). Each page has a "## Stat block" list such as:
 *
 *     - **Attack** 22 · **Parry** — · **Dodge** 5 · **Armour** 3 · **Life** 40 · **Threat** 5
 *     - **Attacks (2 a round):** great bite 2d6+1; claws 2d6
 *     - **Attributes:** STR 25 DEX 10 ... COU 18
 *
 * The numbers the app tracks become stats (Life, Attack, Parry, Dodge, Armour,
 * Courage). Everything else the Story Guide needs at the table goes in the notes.
 */
object Bestiary {
    /** Words that say little about what a creature looks like. */
    private val PLAIN_WORDS = setOf("a", "an", "the", "of", "and", "young", "old", "adult", "baby", "small", "big", "giant", "great",
        "swarm", "pack", "handler", "rider", "leader", "boss", "elder", "cooked", "dead", "wild")

    /** Same-meaning words between a story's names and the Bestiary's. */
    private val SAME = mapOf("bot" to "robot", "dogs" to "dog", "hounds" to "hound")

    /** What a name is: its last telling word ("Pit Dogs Handler" → "dog", "Crab Mutant" → "mutant"). */
    private fun head(name: String): String? {
        val raw = name.lowercase().split(Regex("[^a-z]+")).filter { it.isNotEmpty() }
            .map { w -> SAME[w] ?: if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w.dropLast(1) else w }
        return raw.lastOrNull { it !in PLAIN_WORDS }
    }

    private fun words(text: String): Set<String> {
        val raw = text.lowercase().split(Regex("[^a-z]+")).filter { it.isNotEmpty() }
        val joined = text.lowercase().replace(Regex("[^a-z ]"), "").split(' ').filter { it.isNotEmpty() }  // "Bi-son" → "bison"
        return (raw + joined).map { w -> SAME[w] ?: if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w.dropLast(1) else w }.toSet()
    }

    /**
     * The Bestiary picture that best fits a story creature called [name], from
     * [entries], or empty if none fits: the page sharing the most telling words
     * with the name ("Crab Mutant" → a crab page), the shortest page on a tie.
     */
    fun guessPicture(name: String, entries: List<Creature>): String {
        val wanted = words(name) - PLAIN_WORDS
        if (wanted.isEmpty()) return ""
        return entries.asSequence()
            .filter { it.picture.isNotEmpty() }
            .map { c -> c to (words(c.name) + words(c.id)).intersect(wanted).size }
            // A shared word must be what one of the two is ("Pit Dog" is a dog, so a "buried pit maw" doesn't fit it).
            .filter { (c, n) -> n > 0 && (head(name) in words(c.name) + words(c.id) || head(c.name) in wanted) }
            .sortedWith(compareByDescending<Pair<Creature, Int>> { it.second }.thenBy { (words(it.first.name) - PLAIN_WORDS).size }.thenBy { it.first.id })
            .firstOrNull()?.first?.picture.orEmpty()
    }

    /** One creature page, read. [summary] is the first plain paragraph, for the picker. */
    data class Entry(val creature: Creature, val catalogue: String, val tags: String, val summary: String, val threat: String)

    /** Reads one Bestiary page. [id] is the file name without ".md". Null if the page has no stat block. */
    fun read(id: String, markdown: String): Entry? {
        val lines = markdown.lines()
        val name = lines.firstOrNull { it.startsWith("# ") }?.removePrefix("# ")?.trim() ?: return null
        val blockStart = lines.indexOfFirst { it.trim().equals("## Stat block", ignoreCase = true) }
        if (blockStart < 0) return null
        val block = lines.drop(blockStart + 1).takeWhile { !it.startsWith("## ") }
            .filter { it.startsWith("- ") }.map { plain(it.removePrefix("- ")) }

        val numbers = block.firstOrNull { it.startsWith("Attack ") } ?: return null
        val fields = numbers.split("·").map { it.trim() }.associate { part ->
            val space = part.indexOf(' ')
            if (space < 0) part to "" else part.substring(0, space) to part.substring(space + 1).trim()
        }
        val labelled = block.filter { it.contains(':') }.associate { line ->
            line.substringBefore(':').trim() to line.substringAfter(':').trim()
        }
        val courage = labelled["Attributes"]?.let { Regex("""\bCOU (\d+)""").find(it)?.groupValues?.get(1)?.toInt() }

        val stats = mutableListOf<Stat>()
        val extraNotes = mutableListOf<String>()
        fun add(statName: String, raw: String?) {
            val n = raw?.let { Regex("""^-?\d+""").find(it)?.value?.toInt() } ?: return
            if (n >= 0) stats += Stat(statName, n, n) else extraNotes += "$statName $n"
            val rest = raw.substringAfter(n.toString(), "").trim()
            if (rest.isNotEmpty()) extraNotes += "$statName $rest"
        }
        add("Life", fields["Life"])
        add("Attack", fields["Attack"])
        add("Parry", fields["Parry"])
        add("Dodge", fields["Dodge"])
        add("Armour", fields["Armour"])
        courage?.let { stats += Stat("Courage", it, it) }

        val threat = fields["Threat"].orEmpty()
        val notes = buildList {
            block.filter { it.startsWith("Attacks") }.forEach { add(it) }
            labelled["Skills"]?.takeIf { it.isNotBlank() && it != "—" }?.let { add("Skills: $it") }
            labelled["Powers"]?.takeIf { it.isNotBlank() && it != "—" }?.let { add("Powers: $it") }
            block.firstOrNull { it.startsWith("Behaviour") }?.let { add(it) }
            addAll(extraNotes)
            if (threat.isNotEmpty()) add("Threat $threat")
        }.joinToString(" ")

        val italic = lines.filter { it.startsWith("*") && it.endsWith("*") && !it.startsWith("**") }.map { plain(it.trim('*')) }
        val catalogue = italic.firstOrNull { it.startsWith("Catalogue:") }?.removePrefix("Catalogue:")?.trim().orEmpty()
        val tags = italic.firstOrNull { it.contains(" · ") }.orEmpty()
        val summary = lines.drop(1).takeWhile { !it.startsWith("## ") }
            .firstOrNull { it.isNotBlank() && !it.startsWith("*") && !it.startsWith("!") && !it.startsWith("#") }
            ?.let { plain(it) }.orEmpty()

        val picture = lines.firstNotNullOfOrNull { Regex("""!\[[^\]]*]\(\.\./(Images/[^)\s]+)\)""").find(it)?.groupValues?.get(1) }
            ?.let { "wiki/$it" }.orEmpty()
        return Entry(Creature(id, name, stats, notes, picture), catalogue, tags, summary, threat)
    }

    /** Finds creatures by name, tag or catalogue number. Whole-word name matches come first ("pit" finds Pit Dog before Spitting Cobra). */
    fun search(entries: List<Entry>, query: String, limit: Int = 30): List<Entry> {
        val q = query.trim().lowercase()
        if (q.isEmpty()) return entries.sortedBy { it.creature.name.lowercase() }.take(limit)
        val word = Regex("""\b${Regex.escape(q)}""")
        val wholeWord = Regex("""\b${Regex.escape(q)}\b""")
        return entries.mapNotNull { e ->
            val name = e.creature.name.lowercase()
            when {
                name == q -> 0 to e
                wholeWord.containsMatchIn(name) -> 1 to e
                word.containsMatchIn(name) -> 2 to e
                e.catalogue.lowercase() == q -> 2 to e
                name.contains(q) -> 3 to e
                wholeWord.containsMatchIn(e.tags.lowercase()) -> 4 to e
                else -> null
            }
        }.sortedWith(compareBy({ it.first }, { it.second.creature.name.lowercase() })).map { it.second }.take(limit)
    }

    /** Markdown to plain text: links keep their words, bold and italic marks go. */
    internal fun plain(text: String): String = text
        .replace(Regex("""!\[[^\]]*]\([^)]*\)(\{[^}]*\})?"""), "")
        .replace(Regex("""\[([^\]]*)]\([^)]*\)"""), "$1")
        .replace("**", "").replace(Regex("""(?<!\w)\*|\*(?!\w)"""), "")
        .trim()
}
