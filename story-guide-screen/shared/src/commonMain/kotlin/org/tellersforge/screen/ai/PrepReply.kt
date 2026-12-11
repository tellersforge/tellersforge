package org.tellersforge.screen.ai

/**
 * The big AI's answer to the book prep packet ([Prompts.bookPrep]): a story
 * file and a context map, each after its marker line. This splits them apart.
 */
object PrepReply {
    const val STORY_MARK = "=== STORY FILE ==="
    const val MAP_MARK = "=== CONTEXT MAP ==="
    const val PICTURES_MARK = "=== BOOK PICTURES ==="
    const val DRAWN_MARK = "=== DRAWN MAPS ==="

    const val MAP = "map"
    /** The kinds of picture part 3 lists; anything but a map is shown whole on the Table. */
    val KINDS = listOf(MAP, "picture", "creature", "prop", "character", "landscape")

    /** Said by the AI when its drawn maps go on in its next reply. */
    const val MORE_MAPS = "MORE MAPS FOLLOW"

    /** A map the AI drew as an SVG vector picture, with its notes for the Story Guide (what to check or improve). */
    data class DrawnMap(val name: String, val svg: String, val notes: List<String>)

    /**
     * A map or picture for the game: printed in the book on [page] (counted from 1, as a
     * PDF reader counts), or for a creature, a wiki Bestiary page ([bestiary], page 0).
     * [kind] is map, picture, creature, prop, character or landscape.
     */
    data class BookPicture(val name: String, val page: Int, val kind: String = MAP, val bestiary: String = "") {
        val isMap: Boolean get() = kind == MAP
    }

    /**
     * The parts, each trimmed and without code fences. [pictures] is empty when the book has none.
     * A reply with only drawn maps (the AI going on after "$MORE_MAPS") has an empty [story] and [contextMap].
     */
    data class Parts(
        val story: String,
        val contextMap: String,
        val pictures: List<BookPicture> = emptyList(),
        val drawn: List<DrawnMap> = emptyList(),
    ) {
        val mapsOnly: Boolean get() = story.isEmpty() && contextMap.isEmpty()
    }

    /** A problem with the pasted reply, said in plain words for the Story Guide. */
    class ReplyProblem(message: String) : IllegalArgumentException(message)

    fun split(reply: String): Parts {
        val text = reply.replace("\r\n", "\n").removePrefix("\uFEFF").trim()
        if (text.isEmpty()) throw ReplyProblem("Nothing to paste: copy the AI's whole reply first.")
        var lines = text.lines().let { if (it.none { l -> l.startsWith("#") }) restoreMarkdown(it) else it }
        // The book's pictures and the drawn maps come last, each in its own part; take them out first.
        fun takePart(mark: String): List<String>? {
            val at = lines.indexOfFirst { isMark(it, mark) }
            if (at < 0) return null
            val end = lines.withIndex().firstOrNull { (i, l) -> i > at && MARKS.any { isMark(l, it) } }?.index ?: lines.size
            return lines.subList(at + 1, end).also { lines = lines.subList(0, at) + lines.subList(end, lines.size) }
        }
        val pictures = takePart(PICTURES_MARK)?.let { bookPictures(it) }.orEmpty()
        val drawnLines = takePart(DRAWN_MARK)
        val drawn = drawnLines?.let { drawnMaps(it) }.orEmpty()
        if (drawnLines != null && lines.none { isMark(it, STORY_MARK) || isMark(it, MAP_MARK) || it.trim().startsWith("# Context map", true) }) {
            // The AI going on with more drawn maps: nothing else in this reply.
            if (drawn.isEmpty()) throw ReplyProblem("The AI's reply has a \"$DRAWN_MARK\" line but no whole drawn map under it.")
            return Parts("", "", emptyList(), drawn)
        }
        val storyAt = lines.indexOfFirst { isMark(it, STORY_MARK) }
        val mapAt = lines.indexOfFirst { isMark(it, MAP_MARK) }
        val (storyLines, mapLines) = when {
            storyAt >= 0 && mapAt > storyAt -> lines.subList(storyAt + 1, mapAt) to lines.subList(mapAt + 1, lines.size)
            mapAt >= 0 -> lines.subList(if (storyAt in 0 until mapAt) storyAt + 1 else 0, mapAt) to lines.subList(mapAt + 1, lines.size)
            else -> {
                // No marker lines: the context map starts at its own title.
                val at = lines.indexOfFirst { it.trim().startsWith("# Context map", ignoreCase = true) }
                if (at < 0) throw ReplyProblem("This doesn't look like the AI's prep reply: it has no \"$MAP_MARK\" line. Copy the AI's whole reply.")
                lines.subList(if (storyAt in 0 until at) storyAt + 1 else 0, at) to lines.subList(at, lines.size)
            }
        }
        val story = clean(storyLines)
        val map = clean(mapLines)
        if (story.lines().none { it.startsWith("# ") }) throw ReplyProblem("The AI's reply has no story file (a part starting with a \"# \" title line).")
        if (map.isEmpty()) throw ReplyProblem("The AI's reply has no context map.")
        return Parts(story, map, pictures, drawn)
    }

    private val MARKS = listOf(STORY_MARK, MAP_MARK, PICTURES_MARK, DRAWN_MARK)

    /**
     * Puts drawn maps handed over as SVG files ([svgs]: file name without ".svg", and its text) into the
     * reply [text], under its "$DRAWN_MARK" part: each goes with the entry of the same map (keeping the
     * entry's notes), named as the reply names it, since a file name can't hold every mark a map name has
     * ("page 2 (drawn).svg" for "…, page 2 (drawn)"). Maps the reply doesn't list are added under their
     * file name, or the name the context map uses for them.
     */
    fun withSvgFiles(text: String, svgs: List<Pair<String, String>>): String {
        if (svgs.isEmpty()) return text
        var lines = text.replace("\r\n", "\n").removePrefix("\uFEFF").lines()
        if (lines.none { it.startsWith("#") }) lines = restoreMarkdown(lines)
        val at = lines.indexOfFirst { isMark(it, DRAWN_MARK) }
        val end = if (at < 0) lines.size else lines.withIndex().firstOrNull { (i, l) -> i > at && MARKS.any { isMark(l, it) } }?.index ?: lines.size
        val before = if (at < 0) lines else lines.subList(0, at)
        val after = if (at < 0) emptyList() else lines.subList(end, lines.size)
        // The drawn part's entries: name, then its lines (notes, and an SVG if it has one).
        val entries = mutableListOf<Pair<String, MutableList<String>>>()
        if (at >= 0) lines.subList(at + 1, end).forEach { l ->
            if (l.startsWith("### ")) entries += l.removePrefix("### ").trim() to mutableListOf() else entries.lastOrNull()?.second?.add(l)
        }
        // Every map name the reply uses, so a file finds the name the context map knows it by.
        val spot = Regex("""^\s*-\s*\*\*(?:Map|On):\*\*\s*(.+)$""", RegexOption.IGNORE_CASE)
        val known = (lines.filter { it.startsWith("### ") }.map { it.removePrefix("### ").trim() } +
            lines.mapNotNull { spot.find(it)?.groupValues?.get(1) }.flatMap { it.split(';') }.map { it.substringBefore('@').trim() })
            .filter { it.isNotEmpty() }
        svgs.forEach { (file, svg) ->
            val key = MapNames.key(file)
            val entry = entries.firstOrNull { MapNames.key(it.first) == key }
            val body = listOf("```svg", svg.trim(), "```")
            if (entry != null) {
                // The file's SVG replaces any the reply had (cut off, or left out to keep the reply short).
                val kept = entry.second.filterNot { it.trim().startsWith("<") || it.trim().startsWith("```") || it.trim().equals("svg", true) }
                entry.second.clear(); entry.second += kept.dropLastWhile { it.isBlank() } + body
            } else {
                entries += (known.firstOrNull { MapNames.key(it) == key } ?: file) to body.toMutableList()
            }
        }
        val drawn = listOf(DRAWN_MARK) + entries.flatMap { (name, body) -> listOf("", "### $name") + body }
        return (before + drawn + listOf("") + after).joinToString("\n")
    }

    /** Section titles the story file and the context map use ("## Heroes" and so on). */
    private val SECTIONS = setOf(
        "heroes", "creatures", "encounters", "pictures", "scenes", "drawers", "routes", "roads",
        "encounter cards", "cards", "close-up maps",
    )

    /**
     * A reply copied from the chat as shown, not as written (Danny's prep run, 2026-12-11): the Markdown
     * marks are gone, so "## Heroes" reads "Heroes" and "- **Life:** 16" reads "* Life: 16". This puts
     * them back: the first line after a marker line is the part's title, known section names are
     * sections, and any other plain line followed by a list line (or a drawn map's SVG) is an entry.
     * Code blocks are left as they are.
     */
    fun restoreMarkdown(lines: List<String>): List<String> {
        val out = ArrayList<String>(lines.size)
        var inCode = false
        var titleNext = false
        fun nextNonBlank(i: Int) = (i + 1 until lines.size).map { lines[it].trim() }.firstOrNull { it.isNotEmpty() && !it.startsWith("![") }.orEmpty()
        fun isListLine(t: String) = t.startsWith("* ") || t.startsWith("- ") || t.startsWith("• ")
        val keyed = Regex("""^([A-Za-z][A-Za-z '-]{0,30}):\s*(.*)$""")
        val stat = Regex("""^([A-Za-z][A-Za-z &'-]{0,30}?)\s+([-+]?\d.*)$""")
        lines.forEachIndexed { i, raw ->
            val t = raw.trim()
            if (t.startsWith("```")) { inCode = !inCode; out += raw; return@forEachIndexed }
            if (inCode || t.isEmpty() || t.startsWith("<") || t.startsWith("![") || t.startsWith("#")) { out += raw; return@forEachIndexed }
            if (MARKS.any { isMark(t, it) }) {
                // Only the story file and the context map open with a title line.
                titleNext = isMark(t, STORY_MARK) || isMark(t, MAP_MARK)
                out += raw
                return@forEachIndexed
            }
            if (isListLine(t)) {
                val nested = raw.takeWhile { it == ' ' || it == '\t' }.length >= 2
                val body = t.substring(2).trim()
                val k = keyed.find(body)
                val line = when {
                    nested -> body
                    k != null -> "**${k.groupValues[1]}:** ${k.groupValues[2]}".trimEnd()
                    body.split(" · ").all { stat.matches(it.trim()) } ->
                        body.split(" · ").joinToString(" · ") { part -> stat.find(part.trim())!!.let { "**${it.groupValues[1]}** ${it.groupValues[2]}" } }
                    else -> body
                }
                out += (if (nested) "  - " else "- ") + line
                return@forEachIndexed
            }
            val next = nextNonBlank(i)
            out += when {
                titleNext -> { titleNext = false; "# $t" }
                t.lowercase() in SECTIONS -> "## $t"
                t.equals("svg", ignoreCase = true) -> ""
                isListLine(next) || next.startsWith("```") || next.startsWith("<svg") || next.equals("svg", true) -> "### $t"
                else -> raw
            }
        }
        return out
    }

    /**
     * Drawn maps, each under its "### <name>" line: "- Note:" lines, then the SVG
     * (in a code block or not). A map whose SVG was cut off (no closing tag) is left out.
     */
    fun drawnMaps(lines: List<String>): List<DrawnMap> {
        val out = mutableListOf<DrawnMap>()
        var name: String? = null
        val body = mutableListOf<String>()
        fun finish() {
            val n = name?.trim()?.trim('*', '"', ' ')?.takeIf { it.isNotEmpty() } ?: return
            val text = body.joinToString("\n")
            val start = text.indexOf("<svg")
            val end = text.lastIndexOf("</svg>")
            if (start < 0 || end < start) return
            val notes = body.map { it.trim().replace("**", "") }
                .filter { it.startsWith("- Note:", true) || it.startsWith("Note:", true) }
                .map { it.substringAfter(':').trim() }.filter { it.isNotEmpty() }
            out += DrawnMap(n, text.substring(start, end + "</svg>".length).trim() + "\n", notes)
        }
        lines.forEach { line ->
            if (line.startsWith("### ")) { finish(); name = line.removePrefix("### "); body.clear() } else body += line
        }
        finish()
        return out.distinctBy { it.name.lowercase() }
    }

    /**
     * "- Map: Wildlands map: page 12", "- Landscape: The springs: page 7",
     * "- Creature: Crab Mutant: bestiary giant-crab". A line without a kind in front
     * is taken as a map. Names are kept once; lines that don't fit are skipped.
     */
    fun bookPictures(lines: List<String>): List<BookPicture> {
        val kinds = (KINDS + listOf("image", "art", "scene", "item", "person", "npc")).joinToString("|")
        val line = Regex("""^\s*(?:[-*•]|\d+[.)])?\s*(?:($kinds)\s*[:—–-]\s*)?(.+?)\s*[:—–,(-]\s*(?:(?:pdf\s+)?(?:page|p\.?|pg\.?)\s*(\d+)|bestiary\s*[:/]?\s*([a-z0-9-]+))\)?\s*${'$'}""", RegexOption.IGNORE_CASE)
        return lines.mapNotNull { raw ->
            val m = line.find(raw.replace("**", "").replace("`", "")) ?: return@mapNotNull null
            val (kindWord, name, page, bestiary) = m.destructured
            val clean = name.trim().trim('"', '*', ' ')
            val kind = when (kindWord.lowercase()) {
                "", MAP -> MAP
                "image", "art" -> "picture"
                "scene" -> "landscape"
                "item" -> "prop"
                "person", "npc" -> "character"
                else -> kindWord.lowercase()
            }
            when {
                clean.isEmpty() -> null
                bestiary.isNotEmpty() -> BookPicture(clean, 0, if (kind == MAP) "creature" else kind, bestiary.lowercase())
                else -> BookPicture(clean, page.toInt(), kind)
            }
        }.filter { it.page >= 1 || it.bestiary.isNotEmpty() }.distinctBy { it.name.lowercase() + "/" + it.kind }
    }
    /** Whether [line] is the story part's marker line (the reply file that starts the game). */
    fun isStoryMark(line: String) = isMark(line, STORY_MARK)

    /** "=== STORY FILE ===", also with Markdown bold or heading marks around it. */
    private fun isMark(line: String, mark: String) =
        line.trim().trim('*', '#', ' ', '`').equals(mark, ignoreCase = true) ||
            line.trim().trim('*', '#', ' ', '`').equals(mark.trim('=', ' '), ignoreCase = true)

    /** Drops code fences and the blank lines around the part. */
    private fun clean(lines: List<String>): String =
        lines.filterNot { it.trim().startsWith("```") }.joinToString("\n").trim()
}
