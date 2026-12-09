package org.tellersforge.screen.host

import java.io.File
import org.tellersforge.screen.game.TableShow

/**
 * Finds a creature's picture by its key: "wiki/Images/…" is a file in the wiki
 * folder, "story/…" is a file in the open story zip. Nothing outside those two
 * places can ever be read, whatever the key says.
 */
class Pictures(private val wiki: WikiLibrary, private val story: () -> StoryZip?) {
    /** What is on the Table screen, for a picture the Story Guide picked from the computer ("shown/…"). */
    var shown: () -> TableShow = { TableShow() }

    fun bytes(key: String): ByteArray? = when {
        key.startsWith("wiki/") -> wiki.folder?.let { inside(it, key.removePrefix("wiki/")) }?.readBytes()
        key.startsWith("story/") -> story()?.file(key.removePrefix("story/"))
        // Only the one file the Story Guide picked, and only while it is on the Table.
        key.startsWith("shown/") -> shown().takeIf { it.picture == key && it.pictureFile.isNotEmpty() }
            ?.let { File(it.pictureFile) }?.takeIf { it.isFile && it.length() < MAX_SHOWN }?.readBytes()
        else -> null
    }

    /** The file at [path] under [root], or null if it isn't there or would climb out of [root]. */
    private fun inside(root: File, path: String): File? {
        if (path.split('/', '\\').any { it == ".." }) return null
        val base = root.canonicalFile
        val file = File(base, path).canonicalFile
        return file.takeIf { it.isFile && it.path.startsWith(base.path + File.separator) }
    }

    companion object {
        /** The biggest picture file the Story Guide can put on the Table (50 MB). */
        const val MAX_SHOWN = 50L * 1024 * 1024

        /** The key for a picture file picked from the computer: a counter keeps the Table from showing an old copy. */
        fun shownKey(file: File, number: Long): String =
            "shown/$number." + file.extension.lowercase().takeIf { it in setOf("png", "jpg", "jpeg", "webp", "gif") }.orEmpty().ifEmpty { "jpg" }

        /** What kind of picture the bytes are, from the file name. */
        fun contentType(key: String): String = when (key.substringAfterLast('.').lowercase()) {
            "png" -> "image/png"
            "webp" -> "image/webp"
            "gif" -> "image/gif"
            else -> "image/jpeg"
        }
    }
}
