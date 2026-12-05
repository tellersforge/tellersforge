package org.tellersforge.screen.host

import java.io.File

/**
 * Finds a creature's picture by its key: "wiki/Images/…" is a file in the wiki
 * folder, "story/…" is a file in the open story zip. Nothing outside those two
 * places can ever be read, whatever the key says.
 */
class Pictures(private val wiki: WikiLibrary, private val story: () -> StoryZip?) {
    fun bytes(key: String): ByteArray? = when {
        key.startsWith("wiki/") -> wiki.folder?.let { inside(it, key.removePrefix("wiki/")) }?.readBytes()
        key.startsWith("story/") -> story()?.file(key.removePrefix("story/"))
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
        /** What kind of picture the bytes are, from the file name. */
        fun contentType(key: String): String = when (key.substringAfterLast('.').lowercase()) {
            "png" -> "image/png"
            "webp" -> "image/webp"
            "gif" -> "image/gif"
            else -> "image/jpeg"
        }
    }
}
