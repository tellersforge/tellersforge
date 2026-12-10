package org.tellersforge.screen.ai

/**
 * The big AI's answer to the book prep packet ([Prompts.bookPrep]): a story
 * file and a context map, each after its marker line. This splits them apart.
 */
object PrepReply {
    const val STORY_MARK = "=== STORY FILE ==="
    const val MAP_MARK = "=== CONTEXT MAP ==="
    const val PICTURES_MARK = "=== BOOK PICTURES ==="

    /** A map or picture printed in the book, on [page] (counted from 1, as a PDF reader counts). */
    data class BookPicture(val name: String, val page: Int, val isMap: Boolean)

    /** The parts, each trimmed and without code fences. [pictures] is empty when the book has none. */
    data class Parts(val story: String, val contextMap: String, val pictures: List<BookPicture> = emptyList())

    /** A problem with the pasted reply, said in plain words for the Story Guide. */
    class ReplyProblem(message: String) : IllegalArgumentException(message)

    fun split(reply: String): Parts {
        val text = reply.replace("\r\n", "\n").trim()
        if (text.isEmpty()) throw ReplyProblem("Nothing to paste: copy the AI's whole reply first.")
        var lines = text.lines()
        // The book's pictures come last, in their own part; take them out first.
        val picturesAt = lines.indexOfFirst { isMark(it, PICTURES_MARK) }
        var pictures = emptyList<BookPicture>()
        if (picturesAt >= 0) {
            val end = lines.withIndex().firstOrNull { (i, l) -> i > picturesAt && (isMark(l, STORY_MARK) || isMark(l, MAP_MARK)) }?.index ?: lines.size
            pictures = bookPictures(lines.subList(picturesAt + 1, end))
            lines = lines.subList(0, picturesAt) + lines.subList(end, lines.size)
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
        return Parts(story, map, pictures)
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
