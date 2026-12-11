package org.tellersforge.screen.host

import org.tellersforge.screen.ai.MapNames
import org.tellersforge.screen.ai.MapStyle
import org.tellersforge.screen.ai.MapSheet
import org.tellersforge.screen.ai.MapPainter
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
    data class Gathered(
        val books: List<String>,
        val maps: List<String>,
        val skipped: List<String>,
        val sheets: List<String> = emptyList(),
        /** Links to online books (such as Google Docs), which the AI opens itself. */
        val links: List<String> = emptyList(),
    )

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
        sheets: List<File> = emptyList(),
        addMap: (File, String) -> String,
    ): Gathered {
        folder.mkdirs()
        folder.listFiles().orEmpty().filter { it.isFile }.forEach { it.delete() }
        val books = mutableListOf<String>()
        val maps = linkedMapOf<String, File>()
        val skipped = mutableListOf<String>()
        val links = mutableListOf<String>()
        files.filter { it.isFile }.forEach { f ->
            when {
                // A Google Docs shortcut (Drive for desktop): it holds only a link, for the AI to open.
                f.extension.lowercase() in LINK_TYPES -> {
                    val link = googleLink(f)
                    if (link != null) { links += link; books += f.name } else skipped += f.name
                }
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
        val bookFiles = books.filter { File(folder, it).isFile }
        File(folder, BOOKS_FILE).writeText(bookFiles.joinToString("\n"))
        val sheetNames = sheets.filter { it.isFile }.mapNotNull { f ->
            if (f.extension.lowercase() in BOOK_TYPES + PICTURE_TYPES) { f.copyTo(free("Sheet - " + f.name), overwrite = true); "Sheet - " + f.name } else { skipped += f.name; null }
        }
        return Gathered(bookFiles, maps.keys.toList(), skipped, sheetNames, links)
    }

    /** The packet for the big AI, naming the gathered books, maps and sheets (and the world brief, if one went in). */
    fun packet(g: Gathered, bestiary: List<String> = emptyList(), askFirst: Boolean = false, worldBrief: String? = null, realPlace: String? = null): String =
        Prompts.bookPrep(g.maps, g.books, SkinId.entries.map { it.label }, g.sheets, g.links, bestiary, askFirst, worldBrief, realPlace)

    /** Puts a setting's world brief in the prep folder for the AI to read. Returns its file name. */
    fun addWorldBrief(brief: WorldBrief): String {
        folder.listFiles().orEmpty().filter { it.name.startsWith(WorldBrief.FILE_START) }.forEach { it.delete() }
        val name = WorldBrief.FILE_START + brief.title + ".md"
        File(folder, safe(name)).writeText(brief.text)
        return safe(name)
    }

    /**
     * Turns the AI's pasted [reply] into a story zip at [target] (story.md and
     * context-map.md), checked first. Returns the opened story, the map text and the book's pictures.
     * Throws with a plain message if the reply isn't usable.
     */
    fun build(reply: String, target: File, wiki: WikiLibrary?): Built = build(PrepReply.split(reply), target, wiki)

    /** As [build] for a reply already split. Not for a reply with only drawn maps. */
    fun build(parts: PrepReply.Parts, target: File, wiki: WikiLibrary?): Built {
        require(!parts.mapsOnly) { "This reply only has drawn maps." }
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
        return Built(opened, parts.contextMap, parts.pictures, parts.drawn)
    }

    /** The story made from the AI's reply, its context map, the maps and pictures it found in the book, and the maps it drew. */
    data class Built(
        val story: StoryZip,
        val contextMap: String,
        val pictures: List<PrepReply.BookPicture>,
        val drawn: List<PrepReply.DrawnMap> = emptyList(),
    )

    /**
     * Paints the new maps the AI described by type ("### <name> (new, 600 x 400 ft)" in its "## Map sheet") in the
     * skin's look and adds them like drawn maps (Danny, 2026-12-11: the textures live in the app; the AI only says what
     * is where). One the AI also drew itself is left alone. Says which were painted.
     */
    fun addPaintedMaps(contextMap: String, style: MapStyle, skip: Collection<String>, addMap: (File, String, List<String>) -> String): DrawnAdded {
        val sheets = MapSheet.toPaint(MapSheet.sections(contextMap)).filter { sh -> skip.none { MapNames.key(it) == MapNames.key(sh.map) } }
        if (sheets.isEmpty()) return DrawnAdded(emptyList(), 0, emptyList())
        val work = java.nio.file.Files.createTempDirectory("tf-painted-maps").toFile()
        try {
            val names = mutableListOf<String>()
            val missed = mutableListOf<String>()
            sheets.forEachIndexed { i, sh ->
                val file = File(work, "painted-$i.svg")
                runCatching { file.writeText(MapPainter.paint(sh, style)); addMap(file, sh.map, emptyList()) }
                    .onSuccess { names += sh.map }
                    .onFailure { missed += sh.map }
            }
            return DrawnAdded(names, 0, missed)
        } finally {
            work.deleteRecursively()
        }
    }

    /** The drawn maps added, how many notes they carry, and the ones that couldn't be drawn. */
    data class DrawnAdded(val names: List<String>, val notes: Int, val missed: List<String>)

    /**
     * Adds the maps the AI drew to the game through [addMap] (SVG file, name, notes → key),
     * each checked first: one that can't be drawn is left out and named in [DrawnAdded.missed].
     */
    fun addDrawnMaps(drawn: List<PrepReply.DrawnMap>, addMap: (File, String, List<String>) -> String): DrawnAdded {
        if (drawn.isEmpty()) return DrawnAdded(emptyList(), 0, emptyList())
        val work = java.nio.file.Files.createTempDirectory("tf-drawn-maps").toFile()
        try {
            val names = mutableListOf<String>()
            val missed = mutableListOf<String>()
            var notes = 0
            drawn.forEachIndexed { i, d ->
                val bytes = d.svg.toByteArray()
                if (VectorMap.read(bytes, 64) == null) { missed += d.name; return@forEachIndexed }
                val file = File(work, "drawn-$i.svg").apply { writeBytes(bytes) }
                runCatching { addMap(file, d.name, d.notes) }
                    .onSuccess { names += d.name; notes += d.notes.size }
                    .onFailure { missed += d.name }
            }
            return DrawnAdded(names, notes, missed)
        } finally {
            work.deleteRecursively()
        }
    }

    /** What came out of the book: the names added, and the lines that couldn't be used, in plain words. */
    data class BookPictures(
        val maps: List<String>,
        val pictures: List<String>,
        val missed: List<String>,
        /** Story creature name → its picture's key, for creatures the AI gave a picture. */
        val creatures: Map<String, String> = emptyMap(),
    )

    /**
     * Cuts the maps and pictures the AI listed out of the book (the first book PDF
     * gathered, else the biggest PDF in [folder]) and adds each one to the game through
     * [addMap] (picture, name, is it a map → key), so the Story Guide can pick them at once.
     * A creature's picture can instead be a Bestiary page: [bestiary] gives that page's
     * picture key. One named like a map handed to the AI (a picture in [folder]) is left
     * out, so the Story Guide's own map isn't replaced. One added before under the same name is replaced.
     */
    fun addBookPictures(
        pictures: List<PrepReply.BookPicture>,
        bestiary: (String) -> String? = { null },
        /**
         * When the reply came as a file (the AI's zip): its time. A book picked in the wizard after that wasn't the one
         * the AI read (Danny, 2026-12-11: a PDF picked later gave the game a "cover" from the wrong file), so it isn't used.
         */
        replyMadeAt: Long? = null,
        addMap: (File, String, Boolean) -> String,
    ): BookPictures {
        val handed = folder.listFiles().orEmpty().filter { it.extension.lowercase() in PICTURE_TYPES }.map { it.nameWithoutExtension }
        val wanted = pictures.filter { p -> p.kind == "creature" || handed.none { it.equals(safe(p.name), ignoreCase = true) } }
        if (wanted.isEmpty()) return BookPictures(emptyList(), emptyList(), emptyList())
        val creatures = linkedMapOf<String, String>()
        val missed = mutableListOf<String>()
        wanted.filter { it.bestiary.isNotEmpty() }.forEach { p ->
            val key = bestiary(p.bestiary)
            if (key.isNullOrEmpty()) missed += "${p.name} (the Bestiary has no picture for ${p.bestiary})" else creatures[p.name] = key
        }
        val fromBook = wanted.filter { it.bestiary.isEmpty() }
        if (fromBook.isEmpty()) return BookPictures(emptyList(), emptyList(), missed, creatures)
        val record = File(folder, BOOKS_FILE)
        // Sent with this prep: picked (and recorded) before the AI's reply was made.
        fun sentBefore(f: File) = replyMadeAt == null || f.lastModified() <= replyMadeAt
        val books = record.takeIf { it.isFile && sentBefore(it) }?.readLines().orEmpty().map { File(folder, it) }
        val book = books.firstOrNull { it.isFile && MapIntake.isPdf(it) }
            ?: (if (replyMadeAt == null) folder.listFiles().orEmpty().filter { it.isFile && MapIntake.isPdf(it) }.maxByOrNull { it.length() } else null)
            ?: return BookPictures(emptyList(), emptyList(), missed + "the book's maps and pictures: no PDF of the book in ${folder.name}", creatures)
        val work = java.nio.file.Files.createTempDirectory("tf-book-pages").toFile()
        try {
            val drawn = MapIntake.renderPages(book, fromBook.map { it.page }, work)
            val maps = mutableListOf<String>()
            val shown = mutableListOf<String>()
            fromBook.forEach { p ->
                val picture = drawn[p.page]
                if (picture == null) { missed += "${p.name} (the book has no page ${p.page})"; return@forEach }
                runCatching { addMap(picture, p.name, p.isMap) }
                    .onSuccess { key ->
                        when {
                            p.isMap -> maps += p.name
                            p.kind == "creature" -> { creatures[p.name] = key; shown += p.name }
                            else -> shown += p.name
                        }
                    }
                    .onFailure { missed += "${p.name} (${it.message})" }
            }
            return BookPictures(maps, shown, missed, creatures)
        } catch (e: Exception) {
            return BookPictures(emptyList(), emptyList(), missed + "the book's maps and pictures (${e.message})", creatures)
        } finally {
            work.deleteRecursively()
        }
    }

    private fun free(name: String) = File(folder, name)

    companion object {
        /** In the prep folder: the books' file names, the main book first (to cut pictures from). */
        const val BOOKS_FILE = ".books"
        /** The prep instructions, written beside the files so they reach the AI even if the clipboard is lost. */
        const val INSTRUCTIONS_FILE = "00 Instructions for the AI - read first.md"

        val BOOK_TYPES = setOf("pdf", "doc", "docx", "odt", "rtf", "txt", "md", "epub")
        /** Google Docs, Sheets and Slides shortcuts: small files holding the document's link. */
        val LINK_TYPES = setOf("gdoc", "gsheet", "gslides")

        /** The web link in a Google Docs shortcut file, or null. */
        fun googleLink(f: File): String? = runCatching {
            Regex(""""(?:url|doc_url)"\s*:\s*"([^"]+)"""").find(f.readText())?.groupValues?.get(1)?.replace("\\/", "/")
                ?: Regex(""""doc_id"\s*:\s*"([^"]+)"""").find(f.readText())?.groupValues?.get(1)?.let { "https://docs.google.com/document/d/$it" }
        }.getOrNull()

        val PICTURE_TYPES = setOf("png", "jpg", "jpeg", "webp", "gif", "svg")

        /** "Wildlands_Hero_Map-2.jpg" → "Wildlands Hero Map 2". */
        /** A PDF that is a map sheet rather than the book: "map" in its file name, and only a few pages. */
        fun isMapSheet(f: File) = f.nameWithoutExtension.contains("map", ignoreCase = true) &&
            (runCatching { MapIntake.pageCount(f) }.getOrNull() ?: Int.MAX_VALUE) <= MapIntake.ALL_PAGES_UP_TO

        fun mapName(f: File) = f.nameWithoutExtension.replace('_', ' ').replace('-', ' ').replace(Regex("\\s+"), " ").trim()

        private fun safe(name: String) = name.replace(Regex("[^A-Za-z0-9 ._'-]"), "").trim().ifEmpty { "map" }
    }
}

/** A setting's world brief (Danny, 2026-12-11): era, technology, how places are built and laid out, map style. */
data class WorldBrief(val title: String, val text: String) {
    companion object {
        const val FILE_START = "01 World brief - "

        /** The world briefs that come with the app. */
        fun builtIn(): List<WorldBrief> {
            val index = WorldBrief::class.java.getResourceAsStream("/world-briefs/index.txt")?.bufferedReader()?.readLines().orEmpty()
            return index.map { it.trim() }.filter { it.endsWith(".md") }.mapNotNull { name ->
                WorldBrief::class.java.getResourceAsStream("/world-briefs/$name")?.bufferedReader()?.readText()?.let(::of)
            }
        }

        /** A brief from its Markdown: the title is its first heading, without "World brief:". */
        fun of(text: String): WorldBrief {
            val head = text.lineSequence().firstOrNull { it.startsWith("# ") }?.removePrefix("# ")?.trim().orEmpty()
            return WorldBrief(head.substringAfter("World brief:").trim().ifEmpty { "Setting" }, text)
        }
    }
}
