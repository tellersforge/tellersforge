package org.tellersforge.screen.ai

/**
 * The AI must never make up names for people, places or things: new characters
 * and names need the owner's approval. Local models still do it now and then
 * (a summary once called a hero "Elara"), so the app checks every answer:
 * a capitalised word that appears nowhere in what the AI was given counts as
 * an invented name.
 */
object NameGuard {
    /** Common words that start sentences or are capitalised anyway, so they never count as names. */
    private val ordinary = setOf(
        "a", "an", "the", "they", "them", "their", "he", "she", "his", "her", "it", "its", "we", "you", "your", "i",
        "this", "that", "these", "those", "there", "then", "than", "when", "while", "after", "before", "during",
        "meanwhile", "later", "soon", "now", "next", "finally", "first", "second", "third", "also", "but", "and", "or",
        "so", "if", "as", "at", "in", "on", "by", "with", "without", "to", "from", "for", "of", "no", "not", "nothing",
        "everyone", "someone", "something", "all", "both", "each", "one", "two", "three", "some", "many", "most",
        "remember", "consider", "keep", "watch", "ask", "let", "maybe", "perhaps", "since", "because", "though",
        "although", "however", "still", "yet", "once", "again", "here", "what", "who", "where", "why", "how",
        "story", "guide", "player", "players", "hero", "heroes", "party", "game", "round", "rounds", "turn",
        "life", "courage", "attack", "parry", "dodge", "armour", "armor", "luck", "ranged", "notes", "scene",
        "ok", "okay", "yes", "suddenly", "nearby", "near", "around", "outside", "inside", "above", "below",
    )

    /** Names in [output] that appear nowhere in [given] (case is ignored when looking them up). */
    fun invented(output: String, given: String): List<String> {
        val known = given.lowercase()
        fun found(w: String) = Regex("""\b${Regex.escape(w)}\b""").containsMatchIn(known)
        return Regex("""\b[A-Z][a-z]{2,}(?:['’][a-z]*)?""").findAll(output).map { it.value }
            .filter { w -> forms(w).none { it in ordinary || found(it) } }
            .map { bare(it) }.distinct().toList()
    }

    /** "Wren's" → "Wren"; "Universalists'" → "Universalists". */
    private fun bare(word: String) = word.replace(Regex("""['’][a-z]*$"""), "")

    /**
     * The ways a word may appear in the notes: as written, without a possessive
     * ("Wren's", "Sniper’s", "Universalists'"), and as a plain plural's single
     * ("Roaches" → "Roach", "Drakes" → "Drake").
     */
    internal fun forms(word: String): List<String> {
        val base = bare(word).lowercase()
        val out = mutableListOf(word.lowercase(), base)
        if (base.endsWith("es") && base.length > 4) out += base.dropLast(2)
        if (base.endsWith("s") && base.length > 3) out += base.dropLast(1)
        return out.distinct()
    }
}
