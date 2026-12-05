package org.tellersforge.screen.host

import org.tellersforge.screen.game.Bestiary
import java.io.File

/**
 * The Teller's Forge wiki files on this computer, read as they are.
 *
 * Where the app looks, in order:
 * 1. the folder named by the TF_WIKI setting (an environment variable),
 * 2. "~/Teller's Forge Screen/wiki",
 * 3. a "wiki" folder beside the app or in any folder above it (this is how a
 *    copy of the GitHub repo finds its own wiki).
 */
class WikiLibrary(val folder: File?) {
    /** Every creature page in Bestiary/ that has a stat block, sorted by name. */
    val creatures: List<Bestiary.Entry> by lazy {
        val dir = folder?.resolve("Bestiary") ?: return@lazy emptyList()
        dir.listFiles { f -> f.isFile && f.name.endsWith(".md") }.orEmpty()
            .mapNotNull { f -> runCatching { Bestiary.read(f.nameWithoutExtension, f.readText()) }.getOrNull() }
            .map { e -> if (hasRealPicture(e.creature.picture)) e else e.copy(creature = e.creature.copy(picture = "")) }
            .sortedBy { it.creature.name.lowercase() }
    }

    /**
     * Many wiki pictures are still 1-pixel placeholders. A picture smaller than
     * 1 KB counts as none, so the Table screen doesn't show an empty square.
     */
    private fun hasRealPicture(key: String): Boolean {
        if (!key.startsWith("wiki/")) return false
        val file = folder?.resolve(key.removePrefix("wiki/")) ?: return false
        return file.isFile && file.length() >= 1024
    }

    fun search(query: String, limit: Int = 30) = Bestiary.search(creatures, query, limit)

    companion object {
        fun isWiki(dir: File) = dir.resolve("Bestiary").isDirectory

        fun find(
            setting: String? = System.getenv("TF_WIKI"),
            home: File = File(System.getProperty("user.home")),
            start: File = File(System.getProperty("user.dir")).absoluteFile,
            /** The installed app's own resources folder (set by the installer's launcher). */
            bundled: String? = System.getProperty("compose.application.resources.dir"),
        ): WikiLibrary {
            val candidates = buildList {
                setting?.takeIf { it.isNotBlank() }?.let { add(File(it)) }
                add(home.resolve("Teller's Forge Screen").resolve("wiki"))
                generateSequence(start) { it.parentFile }.forEach { add(it.resolve("wiki")) }
                // Last: the Bestiary that ships inside the installed app.
                bundled?.takeIf { it.isNotBlank() }?.let { add(File(it).resolve("wiki")) }
            }
            return WikiLibrary(candidates.firstOrNull { isWiki(it) })
        }
    }
}
