package org.tellersforge.screen.host

import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import org.tellersforge.screen.ai.PrepReply
import org.tellersforge.screen.ai.Prompts
import org.tellersforge.screen.game.SkinId

/**
 * Prep from a book: the Story Guide picks the adventure book (PDF, Word…) and
 * its map pictures. They are gathered in one folder to drag into a big online
 * AI's chat, with a packet that asks for the story file and the context map.
 * The AI's reply then becomes the game's story zip.
 */
class BookPrep(
    /** Where the picked files are gathered for the AI, such as "games/<id>/Prep files". */
    val folder: File,
) {
    /** What was gathered, for the packet and the message. */
    data class Gathered(val books: List<String>, val maps: List<String>, val skipped: List<String>)

    /**
     * Empties [folder] and copies the picked [files] into it. Pictures are maps:
     * each one goes to [addMap] (which adds it to the game and gives back its name)
     * and is saved here under that name, so the AI sees the same name as the app.
     * [existingMaps] (name to file) are maps the game already has; they go along too.
     */
    fun gather(files: List<File>, existingMaps: List<Pair<String, File>>, addMap: (File, String) -> String): Gathered {
        folder.mkdirs()
        folder.listFiles().orEmpty().filter { it.isFile }.forEach { it.delete() }
        val books = mutableListOf<String>()
        val maps = linkedMapOf<String, File>()
        val skipped = mutableListOf<String>()
        files.filter { it.isFile }.forEach { f ->
            when (f.extension.lowercase()) {
                in PICTURE_TYPES -> {
                    val name = runCatching { addMap(f, mapName(f)) }.getOrNull()
                    if (name == null) skipped += f.name else maps[name] = f
                }
                in BOOK_TYPES -> { f.copyTo(free(f.name), overwrite = true); books += f.name }
                else -> skipped += f.name
            }
        }
        existingMaps.filter { (name, file) -> file.isFile && maps.keys.none { it.equals(name, ignoreCase = true) } }
            .forEach { (name, file) -> maps[name] = file }
        maps.forEach { (name, file) -> file.copyTo(free(safe(name) + "." + file.extension.lowercase()), overwrite = true) }
        return Gathered(books, maps.keys.toList(), skipped)
    }

    /** The packet for the big AI, naming the gathered books and maps. */
    fun packet(g: Gathered): String = Prompts.bookPrep(g.maps, g.books, SkinId.entries.map { it.label })

    /**
     * Turns the AI's pasted [reply] into a story zip at [target] (story.md and
     * context-map.md), checked first. Returns the opened story and the map text.
     * Throws with a plain message if the reply isn't usable.
     */
    fun build(reply: String, target: File, wiki: WikiLibrary?): Pair<StoryZip, String> {
        val parts = PrepReply.split(reply)
        // The AI was asked for no pictures: any picture lines it wrote anyway would point at files that aren't there.
        val story = parts.story.lines().filterNot { it.trim().startsWith("![") }.joinToString("\n") + "\n"
        val map = parts.contextMap + "\n"
        val files = linkedMapOf("story.md" to story.toByteArray(), StoryZip.CONTEXT_MAP to map.toByteArray())
        val opened = StoryZip.read(files, wiki, "The AI's story file")
        target.parentFile?.mkdirs()
        val temp = File(target.parentFile, target.name + ".tmp")
        ZipOutputStream(temp.outputStream()).use { zip ->
            files.forEach { (name, bytes) -> zip.putNextEntry(ZipEntry(name)); zip.write(bytes); zip.closeEntry() }
        }
        if (!temp.renameTo(target)) { target.delete(); check(temp.renameTo(target)) { "Couldn't save ${target.path}." } }
        return opened to parts.contextMap
    }

    private fun free(name: String) = File(folder, name)

    companion object {
        val BOOK_TYPES = setOf("pdf", "doc", "docx", "odt", "rtf", "txt", "md", "epub")
        val PICTURE_TYPES = setOf("png", "jpg", "jpeg", "webp", "gif")

        /** "Wildlands_Hero_Map-2.jpg" → "Wildlands Hero Map 2". */
        fun mapName(f: File) = f.nameWithoutExtension.replace('_', ' ').replace('-', ' ').replace(Regex("\\s+"), " ").trim()

        private fun safe(name: String) = name.replace(Regex("[^A-Za-z0-9 ._'-]"), "").trim().ifEmpty { "map" }
    }
}
