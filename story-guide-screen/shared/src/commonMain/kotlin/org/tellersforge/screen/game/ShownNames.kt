package org.tellersforge.screen.game

/**
 * Names the players see on the Table and their phones. A picture's name often
 * comes from its file name, with a catalog number and a source in it
 * ("BE039 Bestiary Bearded Drake"); players only see the name ("Bearded Drake").
 */
object ShownNames {
    /** Words that only say where a picture came from. */
    private val SOURCE_WORDS = setOf("bestiary", "lexicon", "wiki", "catalog", "catalogue", "img", "dsc", "scan")

    /** Catalog numbers and the like: "BE039", "IMG1234", "20261008", "039", "v2" (but not "Room 12"). */
    private val CODE = Regex("""^(?:[A-Za-z]{1,4}\d{2,}[A-Za-z]?|\d{3,}|v\d+)$""")

    /** A catalog number written with a dash: "BE-039". */
    private val DASHED_CODE = Regex("""\b[A-Z]{1,4}-\d{2,}[A-Za-z]?\b""")

    /** [name] without catalog numbers, source words or dates. Kept as it is if nothing would be left. */
    fun forPlayers(name: String): String {
        val words = name.replace(DASHED_CODE, " ").replace('_', ' ').split(Regex("\\s+")).filter { it.isNotEmpty() }
        val kept = words.filterNot { w ->
            val bare = w.trim('-', '–', '—', ',', '.', ':', '(', ')', '[', ']', '#')
            bare.isEmpty() || CODE.matches(bare) || bare.lowercase() in SOURCE_WORDS
        }
        val text = kept.joinToString(" ").trim(' ', '-', '–', '—', ',', ':', '.')
        return text.ifEmpty { name.trim() }
    }
}
