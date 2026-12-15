package org.tellersforge.screen.host

import java.awt.image.BufferedImage
import java.io.File
import org.tellersforge.screen.game.TableShow

/**
 * Finds a creature's picture by its key: "wiki/Images/…" is a file in the wiki
 * folder, "story/…" is a file in the open story zip. Nothing outside those two
 * places can ever be read, whatever the key says.
 */
class Pictures(private val wiki: WikiLibrary, private val story: () -> StoryZip?) {
    /** The folder of maps the Story Guide added to this game ("game/…" keys). */
    var gameMaps: () -> File? = { null }

    /** Close-up maps laid into a map (by the map's id), with their pictures: the Table shows them when zoomed in on them. */
    /** The close-ups on the map with this id that the Table's view [MapState] can show now (only those are read). */
    var closeUps: (String, org.tellersforge.screen.game.MapState) -> List<Pair<BufferedImage, org.tellersforge.screen.ai.MapInset>> = { _, _ -> emptyList() }

    /** What is on the Table screen, for a picture the Story Guide picked from the computer ("shown/…"). */
    var shown: () -> TableShow = { TableShow() }

    /**
     * A picture for a screen. A drawn (SVG) map goes out as a JPEG, since phones and
     * browsers on the Table may not draw SVG, and an SVG file could carry more than a picture.
     */
    fun bytes(key: String): ByteArray? = raw(key)?.let { b ->
        if (VectorMap.isSvg(b)) VectorMap.read(b)?.let { MapPainter.jpeg(it, 0.9f) } else b
    }

    /** A story, wiki or game picture's own file, as it is (a drawn map's SVG, not a JPEG): for reading its labels here. */
    fun source(key: String): ByteArray? = if (key.startsWith("wiki/") || key.startsWith("story/") || key.startsWith("game/")) raw(key) else null

    private fun raw(key: String): ByteArray? = when {
        key.startsWith("wiki/") -> wiki.folder?.let { inside(it, key.removePrefix("wiki/")) }?.readBytes()
        key.startsWith("story/") -> story()?.file(key.removePrefix("story/"))
        // A map the Story Guide added to this game (its maps folder).
        key.startsWith("game/") -> gameMaps()?.let { inside(it, key.removePrefix("game/")) }?.readBytes()
        // Only the one file the Story Guide picked, and only while it is on the Table as a plain picture (a map goes as "map/…").
        key.startsWith("shown/") -> shown().let { s ->
            when {
                s.overlay == key && s.overlayFile.isNotEmpty() -> s.overlayFile
                s.picture == key && s.pictureFile.isNotEmpty() && s.tableMap == null -> s.pictureFile
                else -> null
            }
        }?.let(::File)?.takeIf { it.isFile && it.length() < MAX_SHOWN }?.readBytes()
        // The map on the Table, painted with its hidden parts blacked out: only the current one.
        key.startsWith("map/") -> shown().takeIf { it.tableKey == key }?.let { show ->
            synchronized(this) {
                painted?.takeIf { it.first == key }?.second ?: run {
                    val map = show.tableMap ?: return@run null
                    val picture = picture(show.mapId, show.picture.orEmpty(), show.pictureFile, map.approved) ?: return@run null
                    MapPainter.jpeg(MapPainter.table(picture, map, closeUps = runCatching { closeUps(show.mapId, map) }.getOrDefault(emptyList())) { sharp(show.mapId, show.picture.orEmpty(), show.pictureFile, map.approved) }).also { painted = key to it }
                }
            }
        }
        else -> null
    }

    /** The last map painted for the Table, so several screens asking at once don't paint it again. */
    private var painted: Pair<String, ByteArray>? = null

    /** The last few map pictures read (the editor's and the Table's), kept: big maps are slow to read. */
    private val decoded = LinkedHashMap<String, BufferedImage>()

    /**
     * A map's picture, read and ready to paint: a story or wiki picture by its [key],
     * or a [file] the Story Guide picked on the computer. Null if it can't be read.
     */
    /** Drawn maps without their filters, for sharp zoomed-in views: the last two read. */
    private val sharpCache = LinkedHashMap<String, VectorMap?>()

    /**
     * A drawn map as vectors that stay sharp at any zoom (its filters left out), or null if [key] isn't a drawn map.
     * A map without filters is the same picture [picture] gives.
     */
    fun sharp(id: String, key: String, file: String = "", approved: List<String>? = null): VectorMap? {
        // For the Table ([approved] given): the AI's unapproved additions are left out, as in [picture].
        val cacheId = if (approved == null) id else "$id#table:" + approved.sorted().joinToString(",")
        synchronized(sharpCache) { if (sharpCache.containsKey(cacheId)) return sharpCache[cacheId] }
        val raw = (if (file.isNotEmpty()) File(file).takeIf { it.isFile && it.length() < MAX_SHOWN }?.readBytes() else source(key)) ?: return null
        val bytes = if (approved == null) raw else VectorMap.withoutAdded(raw, approved)
        val map = if (!VectorMap.isSvg(bytes)) null else VectorMap.read(VectorMap.withoutFilters(bytes))
        synchronized(sharpCache) {
            sharpCache[cacheId] = map
            while (sharpCache.size > 2) sharpCache.remove(sharpCache.keys.first())
        }
        return map
    }

    // Not locked while decoding (only the cache is): the background close-up check held the lock for minutes
    // and the window waited on it (laptop test, 2026-12-11).
    fun picture(id: String, key: String, file: String = "", approved: List<String>? = null): BufferedImage? {
        // For the Table ([approved] given): the AI's unapproved additions are left out of a drawn map.
        val cacheId = if (approved == null) id else "$id#table:" + approved.sorted().joinToString(",")
        synchronized(decoded) { decoded[cacheId]?.let { return it } }
        val bytes = when {
            file.isNotEmpty() -> File(file).takeIf { it.isFile && it.length() < MAX_SHOWN }?.readBytes()
            key.startsWith("wiki/") || key.startsWith("story/") || key.startsWith("game/") -> raw(key)
            else -> null
        } ?: return null
        return MapPainter.decode(if (approved == null) bytes else VectorMap.withoutAdded(bytes, approved))?.also {
            synchronized(decoded) {
                decoded[cacheId] = it
                while (decoded.size > 4) decoded.remove(decoded.keys.first())
            }
        }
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
        /** The biggest file "Add pictures" takes (a PDF of scene sketches can be large). */
        const val MAX_PICTURE_PDF = 300L * 1024 * 1024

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
