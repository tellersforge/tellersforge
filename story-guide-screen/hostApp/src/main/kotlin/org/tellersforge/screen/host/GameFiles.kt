package org.tellersforge.screen.host

import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.GameCard

/**
 * Games work like files: a game can be saved to a ".tfgame" file anywhere, opened
 * again from one, started new or cleared. The app keeps working on its own copy
 * in its games folder (saved after every change, so nothing is lost); a game file
 * is a snapshot of that copy: the card, the state, the story, the maps and the AI notes.
 */
class GameFiles(private val store: GameStore, val root: File = standardRoot()) {
    private val json = Json { ignoreUnknownKeys = true }

    /** Where game files are saved and opened from by default: the same place on every machine (Danny, 2026-12-11). */
    val saves: File get() = File(root, "Games")

    /** Where Clear game (and opening over a game) keeps a copy first, so it can be undone by opening it. */
    val backups: File get() = File(root, "Backups")

    /** The backups, newest first. */
    fun recentBackups(max: Int = 15): List<File> =
        backups.listFiles { f -> f.isFile && f.name.endsWith(EXT, true) }.orEmpty().sortedByDescending { it.lastModified() }.take(max)

    /**
     * Copies backups from the old place (beside the games folder) to [backups], leaving the old ones where they
     * are, so none is lost. Returns how many were copied.
     */
    fun moveOldBackups(): Int {
        val old = File(store.folder.parentFile ?: store.folder, "backups")
        if (!old.isDirectory || old.canonicalPath == backups.canonicalPath) return 0
        backups.mkdirs()
        var n = 0
        old.listFiles { f -> f.isFile && f.name.endsWith(EXT, true) }.orEmpty().forEach { f ->
            val to = File(backups, f.name)
            if (!to.exists()) { f.copyTo(to); to.setLastModified(f.lastModified()); n++ }
        }
        return n
    }

    private fun dir(card: GameCard) = File(store.folder, card.gameId)

    /** The game file this game was last saved to or opened from, or null. */
    fun path(card: GameCard): File? =
        File(dir(card), PATH_FILE).takeIf { it.isFile }?.readText()?.trim()?.takeIf { it.isNotEmpty() }?.let(::File)

    /** True when the game changed since it was last saved to its file (or was never saved). */
    fun unsaved(card: GameCard): Boolean {
        val saved = File(dir(card), PATH_FILE).takeIf { it.isFile }?.lastModified() ?: return true
        return dir(card).walkTopDown().filter { it.isFile && it.name != PATH_FILE && !it.path.contains(PREP_DIR) }.any { it.lastModified() > saved }
    }

    /** Saves the game to [target] (".tfgame" is added if missing) and remembers it as the game's file. */
    fun save(card: GameCard, target: File): File {
        val file = if (target.name.endsWith(EXT, ignoreCase = true)) target else File(target.path + EXT)
        file.absoluteFile.parentFile?.mkdirs()
        val temp = File(file.path + ".tmp")
        ZipOutputStream(temp.outputStream()).use { zip ->
            val root = dir(card)
            root.walkTopDown().filter { it.isFile && keep(root, it) }.forEach { f ->
                zip.putNextEntry(ZipEntry(f.relativeTo(root).invariantSeparatorsPath))
                f.inputStream().use { it.copyTo(zip) }
                zip.closeEntry()
            }
        }
        if (!temp.renameTo(file)) { file.delete(); check(temp.renameTo(file)) { "Couldn't save ${file.path}." } }
        File(dir(card), PATH_FILE).writeText(file.absolutePath)
        return file
    }

    /**
     * Opens a game file: its game goes into the games folder (over the working copy of
     * the same game, which is backed up first) and becomes the current game. Returns its card.
     */
    fun open(file: File): GameCard {
        val entries = readZip(file)
        val cardBytes = entries[GameStore.CARD_FILE] ?: throw IllegalArgumentException("${file.name} isn't a Teller's Forge game file.")
        val card = runCatching { json.decodeFromString(GameCard.serializer(), cardBytes.decodeToString()) }
            .getOrElse { throw IllegalArgumentException("${file.name} has a damaged game card.") }
        val target = dir(card)
        if (target.isDirectory) {
            backup(card)
            target.deleteRecursively()
        }
        target.mkdirs()
        entries.forEach { (name, bytes) -> File(target, name).apply { parentFile.mkdirs(); writeBytes(bytes) } }
        File(target, PATH_FILE).writeText(file.absolutePath)
        store.setCurrent(card)
        return card
    }

    /**
     * Clears the game to a blank slate: no story, heroes, fight, maps, Table or AI notes.
     * The card (name, join code) and the seats stay, so devices stay joined. A copy is kept
     * in [backups] first; returns it.
     */
    fun clear(card: GameCard): File {
        val copy = backup(card)
        val root = dir(card)
        root.listFiles().orEmpty().filter { it.name != GameStore.CARD_FILE && it.name != GameStore.SEATS_FILE }.forEach { it.deleteRecursively() }
        return copy
    }

    /** A copy of the game in [backups], named after it and the time. */
    fun backup(card: GameCard): File {
        val stamp = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))
        val safe = card.name.replace(Regex("[^A-Za-z0-9 ._-]"), "").trim().ifEmpty { "game" }
        val keep = path(card)
        var target = File(backups, "$safe-$stamp$EXT")
        var n = 2
        while (target.exists()) target = File(backups, "$safe-$stamp-${n++}$EXT")
        val copy = save(card, target)
        // A backup isn't the game's own file: keep pointing at the one the Story Guide chose.
        File(dir(card), PATH_FILE).let { if (keep != null) it.writeText(keep.absolutePath) else it.delete() }
        return copy
    }

    private fun keep(root: File, f: File): Boolean {
        val rel = f.relativeTo(root).invariantSeparatorsPath
        // The prep copies (book, maps, sheets) go in too, so Clear and Open never lose them.
        return rel != PATH_FILE && !rel.endsWith(".tmp")
    }

    private fun readZip(file: File): Map<String, ByteArray> {
        require(file.isFile) { "No file at ${file.path}." }
        val out = linkedMapOf<String, ByteArray>()
        runCatching {
            ZipInputStream(file.inputStream()).use { zip ->
                generateSequence { zip.nextEntry }.filterNot { it.isDirectory }.forEach { e ->
                    val name = e.name.replace('\\', '/').removePrefix("./")
                    // Nothing may climb out of the game's folder.
                    if (name.split('/').any { it == ".." } || name.startsWith("/")) return@forEach
                    out[name] = zip.readBytes()
                }
            }
        }.getOrElse { throw IllegalArgumentException("${file.name} isn't a game file that can be read.") }
        return out
    }

    companion object {
        /**
         * "Teller's Forge" in the user's Documents folder: on Windows the real Documents folder (also when it is
         * moved, e.g. into OneDrive), elsewhere ~/Documents, or the home folder when there is none.
         */
        fun standardRoot(): File {
            val home = File(System.getProperty("user.home"))
            val docs = if (System.getProperty("os.name").orEmpty().startsWith("Windows"))
                runCatching { javax.swing.filechooser.FileSystemView.getFileSystemView().defaultDirectory }.getOrNull()?.takeIf { it.isDirectory }
            else null
            return File(docs ?: File(home, "Documents").takeIf { it.isDirectory } ?: home, "Teller's Forge")
        }

        /**
         * A folder inside the standard place, made if missing (2026-12-19: one standard place for every
         * Teller's Forge file: saves, backups, prep packets, imports and exports).
         */
        fun standardFolder(name: String): File = File(standardRoot(), name).apply { mkdirs() }

        /** Where file pickers for books, maps, pictures and story zips start. */
        const val IMPORTS = "Imports"
        /** Where files the app hands out (e.g. maps for the AI) go. */
        const val EXPORTS = "Exports"

        /** The user's Downloads folder, where a browser saves the AI's zip, or null if there is none. */
        fun downloads(): File? {
            val home = File(System.getProperty("user.home"))
            // Windows can move Downloads (e.g. to another drive): the shell's own setting says where.
            val moved = if (System.getProperty("os.name").orEmpty().startsWith("Windows")) runCatching {
                val p = ProcessBuilder("reg", "query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders", "/v", "{374DE290-123F-4565-9164-39C4925E467B}")
                    .redirectErrorStream(true).start()
                val out = p.inputStream.bufferedReader().readText().also { p.waitFor() }
                Regex("""REG_EXPAND_SZ\s+(.+)""").find(out)?.groupValues?.get(1)?.trim()
                    ?.replace("%USERPROFILE%", home.path, ignoreCase = true)?.let(::File)
            }.getOrNull() else null
            return listOfNotNull(moved, File(home, "Downloads")).firstOrNull { it.isDirectory }
        }

        const val EXT = ".tfgame"
        /** In the game's folder: where its game file is. */
        const val PATH_FILE = "game-file.txt"
        private const val PREP_DIR = "Prep files"
    }
}
