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

    /** Said by the AI when its drawn maps go on in its next reply. */
    const val MORE_MAPS = "MORE MAPS FOLLOW"

    /** A map the AI drew as an SVG vector picture, with its notes for the Story Guide (what to check or improve). */
    data class DrawnMap(val name: String, val svg: String, val notes: List<String>)

    /** A map or picture printed in the book, on [page] (counted from 1, as a PDF reader counts). */
    data class BookPicture(val name: String, val page: Int, val isMap: Boolean)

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
        val text = reply.replace("\r\n", "\n").trim()
        if (text.isEmpty()) throw ReplyProblem("Nothing to paste: copy the AI's whole reply first.")
        var lines = text.lines()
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
     * "- Map: Wildlands map: page 12" or "- Picture: The old mill: page 7".
     * A line without "Map" or "Picture" in front is taken as a map. Names are kept
     * once; lines that don't fit are skipped.
     */
    fun bookPictures(lines: List<String>): List<BookPicture> {
        val line = Regex("""^\s*(?:[-*•]|\d+[.)])?\s*(?:(map|picture|image|art)\s*[:—–-]\s*)?(.+?)\s*[:—–,(-]\s*(?:pdf\s+)?(?:page|p\.?|pg\.?)\s*(\d+)\)?\s*${'$'}""", RegexOption.IGNORE_CASE)
        return lines.mapNotNull { raw ->
            val m = line.find(raw.replace("**", "").replace("`", "")) ?: return@mapNotNull null
            val (kind, name, page) = m.destructured
            val clean = name.trim().trim('"', '*', ' ')
            if (clean.isEmpty()) null else BookPicture(clean, page.toInt(), !kind.lowercase().let { it == "picture" || it == "image" || it == "art" })
        }.filter { it.page >= 1 }.distinctBy { it.name.lowercase() }
    }

    /** "=== STORY FILE ===", also with Markdown bold or heading marks around it. */
    private fun isMark(line: String, mark: String) =
        line.trim().trim('*', '#', ' ', '`').equals(mark, ignoreCase = true) ||
            line.trim().trim('*', '#', ' ', '`').equals(mark.trim('=', ' '), ignoreCase = true)

    /** Drops code fences and the blank lines around the part. */
    private fun clean(lines: List<String>): String =
        lines.filterNot { it.trim().startsWith("```") }.joinToString("\n").trim()
}
