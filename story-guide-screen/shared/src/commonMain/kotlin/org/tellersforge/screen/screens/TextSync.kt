package org.tellersforge.screen.screens

/** The bookkeeping behind [rememberSyncedTextState], kept apart so it can be tested on its own. */
class TextSync(initial: String) {
    private var shown = initial
    private val waiting = ArrayDeque<String>()

    /** The field's text changed. Returns the text to send to the screen, or null when nothing changed. */
    fun typed(text: String): String? {
        if (text == shown) return null
        shown = text
        waiting.addLast(text)
        return text
    }

    /**
     * The screen's value changed. Returns the text the field should now show,
     * or null when it is only an echo of something the field sent (or already shows).
     */
    fun fromScreen(value: String): String? {
        val echo = waiting.indexOf(value)
        if (echo >= 0) {
            repeat(echo + 1) { waiting.removeFirst() }
            return null
        }
        if (value == shown) return null
        waiting.clear()
        shown = value
        return value
    }
}
