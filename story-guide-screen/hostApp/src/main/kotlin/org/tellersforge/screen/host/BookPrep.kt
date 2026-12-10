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
     * A short PDF with "map" in its name is a map sheet: its pages become map
     * pictures (see [MapIntake.add]).
     * [existingMaps] (name to file) are maps the game already has; they go along too.
     */
    fun gather(
        files: List<File>,
        existingMaps: List<Pair<String, File>>,
        addMap: (File, String) -> String,
    ): Gathered {
        folder.mkdirs()
        folder.listFiles().orEmpty().filter { it.isFile }.forEach { it.delete() }
        val books = mutableListOf<String>()
        val maps = linkedMapOf<String, File>()
        val skipped = mutableListOf<String>()
        files.filter { it.isFile }.forEach { f ->
            when {
                MapIntake.isPdf(f) && isMapSheet(f) -> {
                    // Each page drawn as a picture; the AI gets the same pictures the app keeps.
                    val shown = mutableListOf<Pair<String, File>>()
                    val names = runCatching {
                        MapIntake.add(f, mapName(f), { null }) { picture, name ->
                            val key = addMap(picture, name)
                            val kept = File(folder, ".page-" + shown.size + ".jpg").also { picture.copyTo(it, overwrite = true) }
                            shown += key to kept
                            key
                        }
                    }.getOrNull()
                    if (names.isNullOrEmpty()) skipped += f.name else shown.forEach { (name, file) -> maps[name] = file }
                }
                f.extension.lowercase() in PICTURE_TYPES -> {
                    val name = runCatching { addMap(f, mapName(f)) }.getOrNull()
                    if (name == null) skipped += f.name else maps[name] = f
                }
                f.extension.lowercase() in BOOK_TYPES -> { f.copyTo(free(f.name), overwrite = true); books += f.name }
                else -> skipped += f.name
            }
        }
        existingMaps.filter { (name, file) -> file.isFile && maps.keys.none { it.equals(name, ignoreCase = true) } }
            .forEach { (name, file) -> maps[name] = file }
        maps.forEach { (name, file) -> file.copyTo(free(safe(name) + "." + file.extension.lowercase()), overwrite = true) }
        folder.listFiles().orEmpty().filter { it.name.startsWith(".page-") }.forEach { it.delete() }
        return Gathered(books, maps.keys.toList(), skipped)
    }

    /** The packet for the big AI, naming the gathered books and maps. */
    fun packet(g: Gathered): String = Prompts.bookPrep(g.maps, g.books, SkinId.entries.map { it.label })

    /**
     * Turns the AI's pasted [reply] into a story zip at [target] (story.md and
     * context-map.md), checked first. Returns the opened story, the map text and the book's pictures.
     * Throws with a plain message if the reply isn't usable.
     */
    fun build(reply: String, target: File, wiki: WikiLibrary?): Built {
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
        return Built(opened, parts.contextMap, parts.pictures)
    }

    /** The story made from the AI's reply, its context map, and the maps and pictures it found in the book. */
    data class Built(val story: StoryZip, val contextMap: String, val pictures: List<PrepReply.BookPicture>)

    /** What came out of the book: the names added, and the lines that couldn't be used, in plain words. */
    data class BookPictures(val maps: List<String>, val pictures: List<String>, val missed: List<String>)

    /**
     * Cuts the maps and pictures the AI listed out of the book (the biggest PDF in
     * [folder]) and adds each one to the game through [addMap] (picture, name → key),
     * so the Story Guide can pick them at once. One named like a map handed to the AI
     * (a picture in [folder]) is left out, so the Story Guide's own map isn't replaced.
     * One added before under the same name is replaced.
     */
    fun addBookPictures(pictures: List<PrepReply.BookPicture>, addMap: (File, String) -> String): BookPictures {
        val handed = folder.listFiles().orEmpty().filter { it.extension.lowercase() in PICTURE_TYPES }.map { it.nameWithoutExtension }
        val wanted = pictures.filter { p -> handed.none { it.equals(safe(p.name), ignoreCase = true) } }
        if (wanted.isEmpty()) return BookPictures(emptyList(), emptyList(), emptyList())
        val book = folder.listFiles().orEmpty().filter { it.isFile && MapIntake.isPdf(it) }.maxByOrNull { it.length() }
            ?: return BookPictures(emptyList(), emptyList(), listOf("the book's maps and pictures: no PDF of the book in ${folder.name}"))
        val work = java.nio.file.Files.createTempDirectory("tf-book-pages").toFile()
        try {
            val drawn = MapIntake.renderPages(book, wanted.map { it.page }, work)
            val maps = mutableListOf<String>()
            val shown = mutableListOf<String>()
            val missed = mutableListOf<String>()
            wanted.forEach { p ->
                val picture = drawn[p.page]
                if (picture == null) { missed += "${p.name} (the book has no page ${p.page})"; return@forEach }
                runCatching { addMap(picture, p.name) }
                    .onSuccess { if (p.isMap) maps += p.name else shown += p.name }
                    .onFailure { missed += "${p.name} (${it.message})" }
            }
            return BookPictures(maps, shown, missed)
        } catch (e: Exception) {
            return BookPictures(emptyList(), emptyList(), listOf("the book's maps and pictures (${e.message})"))
        } finally {
            work.deleteRecursively()
        }
    }

    private fun free(name: String) = File(folder, name)

    companion object {
        val BOOK_TYPES = setOf("pdf", "doc", "docx", "odt", "rtf", "txt", "md", "epub")
        val PICTURE_TYPES = setOf("png", "jpg", "jpeg", "webp", "gif")

        /** "Wildlands_Hero_Map-2.jpg" → "Wildlands Hero Map 2". */
        /** A PDF that is a map sheet rather than the book: "map" in its file name, and only a few pages. */
        fun isMapSheet(f: File) = f.nameWithoutExtension.contains("map", ignoreCase = true) &&
            (runCatching { MapIntake.pageCount(f) }.getOrNull() ?: Int.MAX_VALUE) <= MapIntake.ALL_PAGES_UP_TO

        fun mapName(f: File) = f.nameWithoutExtension.replace('_', ' ').replace('-', ' ').replace(Regex("\\s+"), " ").trim()

        private fun safe(name: String) = name.replace(Regex("[^A-Za-z0-9 ._'-]"), "").trim().ifEmpty { "map" }
    }
}
