package org.tellersforge.screen.host

import java.io.File
import java.util.zip.ZipFile
import org.tellersforge.screen.game.Bestiary
import org.tellersforge.screen.game.StoryMarkdown
import org.tellersforge.screen.game.StoryPack

/**
 * A story as the Story Guide shares it: one `.zip` file holding
 * - the story's Markdown file (`story.md`, or the only other `.md` file),
 * - its pictures (any folder; the Markdown points at them), and
 * - optionally a licence file. The licence and credits lines in the story file are required.
 *
 * The same layout also works as a plain folder, which is how the test story
 * ships inside the app.
 */
class StoryZip private constructor(
    val pack: StoryPack,
    /** "creature:crab-mutant" → the picture's path inside the zip. */
    val pictures: Map<String, String>,
    private val files: Map<String, ByteArray>,
    /** The story file's whole text, for the prep packet (the big AI reads the plot from it). */
    val markdown: String = "",
    /** The story's own context map (`context-map.md` beside the story file), if it ships with one. */
    val contextMap: String? = null,
) {
    /** The bytes of a picture, for showing on screens. */
    fun picture(key: String): ByteArray? = pictures[key]?.let { files[it] }

    /** Any file in the story by its path inside the zip, such as "pictures/crab.jpg". */
    fun file(path: String): ByteArray? = files[path.removePrefix("./")]

    companion object {
        /** A context map that ships inside the story zip, beside the story file. */
        const val CONTEXT_MAP = "context-map.md"
        private const val MAX_FILES = 2000
        private const val MAX_BYTES = 200L * 1024 * 1024

        /** Opens a story zip. Throws [StoryMarkdown.StoryProblem] with a plain message if something is wrong. */
        fun open(zip: File, wiki: WikiLibrary? = null): StoryZip {
            val files = linkedMapOf<String, ByteArray>()
            try {
                ZipFile(zip).use { z ->
                    var total = 0L
                    z.entries().asSequence().filter { !it.isDirectory }.forEach { e ->
                        if (files.size >= MAX_FILES) throw StoryMarkdown.StoryProblem("${zip.name} holds too many files.")
                        total += e.size.coerceAtLeast(0)
                        if (total > MAX_BYTES) throw StoryMarkdown.StoryProblem("${zip.name} is too big (over 200 MB).")
                        files[clean(e.name) ?: return@forEach] = z.getInputStream(e).use { it.readBytes() }
                    }
                }
            } catch (e: java.util.zip.ZipException) {
                throw StoryMarkdown.StoryProblem("${zip.name} isn't a zip file the app can open.")
            }
            return read(files, wiki, zip.name)
        }

        /** Opens a story laid out as a folder (same contents as a zip). */
        fun openFolder(dir: File, wiki: WikiLibrary? = null): StoryZip {
            val files = dir.walkTopDown().filter { it.isFile }.associate { f ->
                f.relativeTo(dir).invariantSeparatorsPath to f.readBytes()
            }
            return read(files, wiki, dir.name)
        }

        /** Reads a story that ships inside the app, from a resource folder such as "eggs-over-sunburn". */
        fun bundled(folder: String, wiki: WikiLibrary? = null): StoryZip? {
            val loader = StoryZip::class.java.classLoader
            val md = loader.getResource("$folder/story.md")?.readBytes() ?: return null
            val files = linkedMapOf("story.md" to md)
            loader.getResource("$folder/$CONTEXT_MAP")?.readBytes()?.let { files[CONTEXT_MAP] = it }
            // The pictures the story names, such as its test maps.
            Regex("""\]\((?:\./)?([A-Za-z0-9_./-]+)\)""").findAll(md.decodeToString()).map { it.groupValues[1] }
                .filter { ".." !in it }.distinct()
                .forEach { path -> loader.getResource("$folder/$path")?.readBytes()?.let { files[path] = it } }
            return runCatching { read(files, wiki, folder, checkPictures = false) }.getOrNull()
        }

        internal fun read(files: Map<String, ByteArray>, wiki: WikiLibrary?, label: String, checkPictures: Boolean = true): StoryZip {
            // A zip made from a folder often has everything inside one top folder: look through it.
            val top = files.keys.map { it.substringBefore('/', "") }.distinct()
            val inner = if (top.size == 1 && top[0].isNotEmpty()) files.mapKeys { it.key.substringAfter('/') } else files
            val markdowns = inner.keys.filter {
                !it.contains('/') && it.endsWith(".md", ignoreCase = true) && !it.equals(CONTEXT_MAP, ignoreCase = true)
            }
            val storyName = markdowns.firstOrNull { it.equals("story.md", ignoreCase = true) }
                ?: markdowns.filterNot { it.lowercase().startsWith("licen") || it.lowercase().startsWith("readme") }.singleOrNull()
                ?: throw StoryMarkdown.StoryProblem(
                    if (markdowns.isEmpty()) "$label has no story file. Put a story.md file in it."
                    else "$label has several Markdown files. Name the story file story.md."
                )
            val markdown = inner.getValue(storyName).decodeToString()
            val read = StoryMarkdown.read(markdown) { id ->
                wiki?.creatures?.firstOrNull { it.creature.id == id }?.creature
            }
            // A creature with no picture of its own and no Bestiary page by its name gets the closest Bestiary picture.
            val bestiary = wiki?.creatures.orEmpty().map { it.creature }
            val result = if (bestiary.isEmpty()) read else read.copy(
                pack = read.pack.copy(creatures = read.pack.creatures.map { c ->
                    if (c.picture.isNotEmpty()) c else c.copy(picture = Bestiary.guessPicture(c.name, bestiary))
                }),
            )
            if (checkPictures) {
                result.pictures.values.firstOrNull { clean(it) !in inner }?.let {
                    throw StoryMarkdown.StoryProblem("$label: the picture \"$it\" named in $storyName isn't in the zip.")
                }
            }
            val map = inner.entries.firstOrNull { it.key.equals(CONTEXT_MAP, ignoreCase = true) }?.value?.decodeToString()
            return StoryZip(result.pack, result.pictures.mapValues { clean(it.value) ?: it.value }, inner, markdown, map)
        }

        /** Zip paths: forward slashes, no leading "./", and never anything that climbs out of the story ("../"). */
        private fun clean(path: String): String? {
            val p = path.replace('\\', '/').removePrefix("./").trimStart('/')
            if (p.isEmpty() || p.split('/').any { it == ".." }) return null
            return p
        }
    }
}
