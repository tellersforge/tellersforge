package org.tellersforge.screen.host

import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.painter.BitmapPainter
import androidx.compose.ui.graphics.toAwtImage
import androidx.compose.ui.graphics.toComposeImageBitmap
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import java.awt.Toolkit
import java.awt.datatransfer.StringSelection
import kotlinx.coroutines.flow.MutableStateFlow
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.game.TableShow
import org.tellersforge.screen.game.MapPick
import org.tellersforge.screen.game.MapState
import org.tellersforge.screen.game.MapSpot
import org.tellersforge.screen.screens.SkinProvider
import org.tellersforge.screen.screens.SkinPlatform
import org.tellersforge.screen.game.adjust
import org.tellersforge.screen.game.changeCreature
import org.tellersforge.screen.game.move
import org.tellersforge.screen.game.removeCondition
import org.tellersforge.screen.game.removeFighter
import org.tellersforge.screen.game.restore
import org.tellersforge.screen.game.setAttack
import org.tellersforge.screen.game.setGroup
import org.tellersforge.screen.game.setLink

/** The game the host opens until game picking arrives: the Eggs Over Sunburn test game. */
private const val SAMPLE_GAME = "Eggs Over Sunburn"
private const val SAMPLE_STORY = "eggs-over-sunburn"

/** Starts the Story Guide host app on Windows or Debian. */
fun main(args: Array<String>) {
    // After "New game" or "Open game" the app starts itself again: wait for the old one to let go of the network port.
    args.firstOrNull { it.startsWith(WAIT_ARG) }?.removePrefix(WAIT_ARG)?.toLongOrNull()?.let { pid ->
        runCatching { java.util.Optional.ofNullable(ProcessHandle.of(pid).orElse(null)).ifPresent { it.onExit().get(15, java.util.concurrent.TimeUnit.SECONDS) } }
    }
    useSkinsOnDesktop()
    MapPainter.decodeOther = { bytes -> org.jetbrains.skia.Image.makeFromEncoded(bytes).toComposeImageBitmap().toAwtImage() }
    val store = GameStore()
    val cardState = MutableStateFlow(store.current(SAMPLE_GAME))
    val card = cardState.value
    val seatBook = store.seatBook(card)
    val wiki = WikiLibrary.find()
    // The game's own story zip if the Story Guide opened one, otherwise the test story that ships with the app.
    var startMessage: String? = null
    val savedStory = store.storyFile(card).takeIf { it.isFile }?.let { f ->
        runCatching { StoryZip.open(f, wiki) }.onFailure { startMessage = "Couldn't open the saved story: ${it.message}" }.getOrNull()
    }
    // Only the sample game falls back to the test story; a new game starts empty, waiting for its book.
    val isSample = card.name.equals(SAMPLE_GAME, ignoreCase = true)
    val story = savedStory ?: if (isSample) StoryZip.bundled(SAMPLE_STORY, wiki) else null
    if (story == null && startMessage == null) startMessage = "New game ${card.name}. Next: press Prep from a book… (or Open story zip…)."
    val openStoryZip = java.util.concurrent.atomic.AtomicReference(story)
    val table = store.table(card, story?.pack).apply { if (isSample) addSampleHeroesIfEmpty() }
    // Maps an older version saved as PDFs under a picture's name are turned into real pictures.
    // A map shown as a picture over the Table (older saves) becomes the Table's map itself.
    runCatching { table.mendMapOverlay() }
    runCatching { table.repairPdfMaps() }.getOrNull()?.takeIf { it.isNotEmpty() }?.let { startMessage = "Mended the map ${it.joinToString(", ")}: each page is now a map in the Map panel." }
    val pictures = Pictures(wiki) { openStoryZip.get() }.apply { shown = { table.tableShow() }; gameMaps = { table.mapsFolder } }
    val server = HostServer({ cardState.value }, seatBook, table, pictures)
    val announcer = Announcer()
    val bookPrep = BookPrep(java.io.File(store.storyFile(card).parentFile, "Prep files"))
    val ai = AiHelper(store, card, table, { cardState.value.name }, { openStoryZip.get() }, pictureBytes = { pictures.bytes(it) })
    // Heroes' places and the Table's place follow the AI helper's scene (where it has the party).
    table.followScene { ai.desk.map.value?.scene(ai.desk.notes.value.sceneId)?.name }
    table.followPlaces { name -> ai.desk.placeSpots(name) }
    // The zoomed Table sees a screen-shaped part of the map: it needs each map's shape.
    table.mapShape = { id -> runCatching { (if (java.io.File(id).isFile) pictures.picture(id, "", id) else pictures.picture(id, id))?.let { it.height / it.width.toFloat() } }.getOrNull() ?: 0f }
    // Close-up maps from the AI's context map, laid into the bigger maps (on the Table and in the Map panel).
    // Only the close-ups the Table's view is inside are read: reading all of them held the window back for minutes.
    pictures.closeUps = { mapId, state ->
        val view = state.view().toFloatArray()
        closeUpsOf(table, ai.desk.map.value, mapId, pictures).filter { (inset, _) -> MapPainter.coverage(view, inset) >= MapPainter.FADE_FROM }
            .mapNotNull { (inset, pick) -> pictures.picture(pick.id, pick.key)?.let { it to inset } }
    }
    val status = startHosting(card, server, announcer)
    val files = GameFiles(store)
    runCatching { files.saves.mkdirs(); files.moveOldBackups() }
    Runtime.getRuntime().addShutdownHook(Thread { ai.listener.stop(); announcer.stop(); server.stop() })

    application {
        val seats by seatBook.seats.collectAsState()
        val seenSeats by seatBook.seen.collectAsState()
        val game by table.view.collectAsState()
        val currentCard by cardState.collectAsState()
        var paused by remember { mutableStateOf(false) }
        var reminders by remember { mutableStateOf(emptyList<String>()) }
        val currentStory by table.story.collectAsState()
        val tableDraft by table.tableDraft.collectAsState()
        val previewFirst by table.previewFirst.collectAsState()
        val pickedHero by table.pickedHero.collectAsState()
        var storyMessage by remember { mutableStateOf(startMessage) }
        // A note under the hero card after "Show on the map" had to guess where the party is.
        var pointNote by remember { mutableStateOf<String?>(null) }
        var wizardOpen by remember { mutableStateOf(false) }
        // Where the panels sit (View menu), the same for every game and remembered between runs.
        val layoutFile = remember { PanelLayout.file(store) }
        var layout by remember { mutableStateOf(PanelLayout.load(layoutFile)) }
        val setLayout: (PanelLayout) -> Unit = { layout = it; it.save(layoutFile) }
        // What the game looked like when last saved to its file, for the "*" in the title.
        var savedGame by remember { mutableStateOf(if (files.path(card) != null && !files.unsaved(card)) table.view.value else null) }
        var gameFile by remember { mutableStateOf(files.path(card)) }
        /** Gathers the book, maps and character sheets for the big AI and copies its packet. Says what happened. */
        fun prepare(books: List<java.io.File>, maps: List<java.io.File>, sheets: List<java.io.File>, askFirst: Boolean, brief: WorldBrief? = null, realPlace: String? = null): String = runCatching {
            val existing = table.view.value.addedMaps.filter { it.isMap }.map { it.name to java.io.File(table.mapsFolder, it.key.removePrefix("game/")) }
            val g = bookPrep.gather(books + maps, existing, sheets) { f, name -> table.addMap(f, name); name }
            // Only Bestiary pages with real pictures are worth offering.
            val bestiary = wiki.creatures.filter { it.creature.picture.isNotEmpty() }.map { it.creature.id }
            val briefFile = brief?.let { bookPrep.addWorldBrief(it) }
            val packet = bookPrep.packet(g, bestiary, askFirst, briefFile, realPlace)
            // The instructions also go in the folder as a file, so they reach the AI with the other files even
            // when the clipboard gets overwritten on the way (copying the files in Explorer does that).
            java.io.File(bookPrep.folder, BookPrep.INSTRUCTIONS_FILE).writeText(packet)
            Toolkit.getDefaultToolkit().systemClipboard.setContents(StringSelection(packet), null)
            runCatching { java.awt.Desktop.getDesktop().open(bookPrep.folder) }
            buildString {
                append("Prep packet copied. ")
                if (g.books.isEmpty() && g.links.isEmpty()) append("No book picked (PDF or Word): the AI needs one. ")
                append("Drag all ${bookPrep.folder.listFiles().orEmpty().count { it.isFile && !it.name.startsWith(".") }} files in the folder that opened into a new chat with a big online AI (such as Claude Opus), then send. The instructions are on the clipboard and also in the file \"${BookPrep.INSTRUCTIONS_FILE}\": paste them, or just type \"Follow ${BookPrep.INSTRUCTIONS_FILE}\". ")
                if (g.links.isNotEmpty()) append("The Google Docs go as links in the packet; if the AI can't open them, download them as PDF and add those. ")
                append("It hands everything back in one zip: download it and open it (Games > New game > Import game packet > Open the AI's prep zip…). If it writes the reply in the chat instead, copy all of it and use Paste the AI's reply.")
                if (g.skipped.isNotEmpty()) append(" Skipped: ${g.skipped.joinToString(", ")}.")
            }
        }.getOrElse { "Couldn't gather the files: ${it.message}" }

        /** Makes the game from the big AI's reply text. Says what happened. */
        fun useReply(text: String, replyMadeAt: Long? = null): String {
            return try {
                val parts = org.tellersforge.screen.ai.PrepReply.split(text)
                val addDrawn = { f: java.io.File, title: String, notes: List<String> -> table.addMap(f, title, notes) }
                if (parts.mapsOnly) {
                    // The AI going on with more drawn maps: add them, then read the context map again so their spots count.
                    val drawn = bookPrep.addDrawnMaps(parts.drawn, addDrawn)
                    ai.desk.reloadMap()
                    buildString {
                        append("Added ${drawn.names.size} drawn maps: ${drawn.names.joinToString(", ")}. ")
                        if (drawn.notes > 0) append("They carry ${drawn.notes} notes for you, shown under each map in the Map panel. ")
                        if (drawn.missed.isNotEmpty()) append("Couldn't draw: ${drawn.missed.joinToString(", ")}. ")
                        if (parts.drawn.isNotEmpty() && text.contains(org.tellersforge.screen.ai.PrepReply.MORE_MAPS)) append("The AI has more: tell it to continue, then paste again.")
                    }
                } else {
                    val made = java.io.File(bookPrep.folder.parentFile, "story-from-book.zip")
                    val built = bookPrep.build(parts, made, wiki)
                    // The maps and pictures printed in the book, cut out, and the maps the AI drew, so all are ready
                    // to pick (before the context map is read, since its spots name them).
                    val fromBook = bookPrep.addBookPictures(
                        built.pictures,
                        bestiary = { id -> wiki.creatures.firstOrNull { it.creature.id == id }?.creature?.picture?.takeIf { it.isNotEmpty() } },
                        replyMadeAt = replyMadeAt,
                    ) { f, title, isMap -> table.addMap(f, title, isMap = isMap) }
                    val drawn = bookPrep.addDrawnMaps(built.drawn, addDrawn)
                    // New maps the AI described by type: the app paints them in the story's look.
                    val style = org.tellersforge.screen.ai.MapStyle.forSkin(built.story.pack.skin.takeIf { it != SkinId.Plain } ?: game.skin)
                    val painted = bookPrep.addPaintedMaps(built.contextMap, style, drawn.names, addDrawn)
                    val opened = store.useStory(cardState.value, made, wiki)
                    openStoryZip.set(opened)
                    table.useStory(opened.pack)
                    // Pictures the AI chose for the story's creatures (from the book or the Bestiary).
                    table.setCreaturePictures(fromBook.creatures)
                    // The pasted map becomes this game's context map (it replaces any earlier one).
                    ai.desk.importMap(opened.contextMap.orEmpty())
                    val p = opened.pack
                    buildString {
                        append("Made the story ${p.name} from the AI's reply: ${p.heroes.size} heroes, ${p.creatures.size} creatures, ${p.encounters.size} encounters. ")
                        if (fromBook.maps.isNotEmpty()) append("Maps from the book, ready in the Map panel: ${fromBook.maps.joinToString(", ")}. ")
                        if (fromBook.pictures.isNotEmpty()) append("Pictures from the book, ready for the Table: ${fromBook.pictures.joinToString(", ")}. ")
                        if (fromBook.creatures.isNotEmpty()) append("Creature pictures: ${fromBook.creatures.size}. ")
                        if (fromBook.missed.isNotEmpty()) append("Couldn't cut out: ${fromBook.missed.joinToString("; ")}. ")
                        if (drawn.names.isNotEmpty()) append("Maps the AI drew: ${drawn.names.joinToString(", ")}. ")
                        if (drawn.notes > 0) append("They carry ${drawn.notes} notes for you, shown under each map in the Map panel. ")
                        if (drawn.missed.isNotEmpty()) append("Couldn't draw: ${drawn.missed.joinToString(", ")}. ")
                        if (painted.names.isNotEmpty()) append("Maps the app painted from the AI's map sheet (${style.name} look): ${painted.names.joinToString(", ")}. ")
                        if (painted.missed.isNotEmpty()) append("Couldn't paint: ${painted.missed.joinToString(", ")}. ")
                        if (text.contains(org.tellersforge.screen.ai.PrepReply.MORE_MAPS)) append("The AI has more maps: tell it to continue, then press Paste prep result again with its next reply. ")
                        append("The context map is in the AI helper.")
                    }
                }
            } catch (e: Exception) {
                "Couldn't use the AI's reply: ${e.message}"
            }
        }

        /** Makes the game from the big AI's reply on the clipboard. Says what happened. */
        fun pasteReply(): String = useReply(
            runCatching {
                Toolkit.getDefaultToolkit().systemClipboard.getData(java.awt.datatransfer.DataFlavor.stringFlavor) as? String
            }.getOrNull().orEmpty(),
        )

        /** Moves files into Documents\Teller's Forge\Prep packets\<date time>; returns that folder, or null. */
        fun List<java.io.File>.moveToPrepPackets(): java.io.File? = runCatching {
            val stamp = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))
            val to = java.io.File(files.root, "Prep packets/$stamp").also { it.mkdirs() }
            forEach { f ->
                val dest = java.io.File(to, f.name)
                f.copyTo(dest, overwrite = true)
                if (dest.length() == f.length()) f.delete()
            }
            to
        }.getOrNull()

        /**
         * Makes the game from the AI's reply saved as Markdown files (Danny, 2026-12-11: the reply is long, so
         * the AI hands it over as a file). Several files: the one with the story goes first, then the rest
         * (the AI going on with more drawn maps), each read on its own.
         */
        fun openReplyFile(): String {
            val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Open the AI's prep zip (or its reply file and maps)", java.awt.FileDialog.LOAD)
            dialog.isMultipleMode = true
            // The AI's zip lands in the user's Downloads folder, so look there first (Danny, 2026-12-11).
            GameFiles.downloads()?.let { dialog.directory = it.absolutePath }
            dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in setOf("md", "markdown", "txt", "svg", "zip") }
            dialog.isVisible = true
            val files = dialog.files.orEmpty().filter { it.isFile }
            if (files.isEmpty()) return "No reply file picked."
            fun read(f: java.io.File) = runCatching { f.readText().removePrefix("\uFEFF") }.getOrElse { _ -> "" }
            // Drawn maps handed over as SVG files, loose or in a zip (Danny's prep run, 2026-12-11).
            val svgs = mutableListOf<Pair<String, String>>()
            val zipped = mutableListOf<Pair<java.io.File, String>>()
            files.filter { it.extension.equals("svg", true) }.forEach { svgs += it.nameWithoutExtension to read(it) }
            files.filter { it.extension.equals("zip", true) }.forEach { z ->
                runCatching {
                    java.util.zip.ZipFile(z).use { zip ->
                        zip.entries().asSequence().filter { !it.isDirectory && it.size < 20_000_000 && !it.name.substringAfterLast('/').startsWith(".") }.forEach { e ->
                            val name = e.name.substringAfterLast('/')
                            val ext = name.substringAfterLast('.', "").lowercase()
                            val body = { zip.getInputStream(e).use { it.readBytes().decodeToString() }.removePrefix("\uFEFF") }
                            when (ext) {
                                "svg" -> svgs += name.substringBeforeLast('.') to body()
                                // Danny (2026-12-11): all the prep comes in one zip, the reply file included.
                                "md", "markdown", "txt" -> zipped += java.io.File(z.parentFile, name) to body()
                            }
                        }
                    }
                }
            }
            val texts = (files.filter { it.extension.lowercase() in setOf("md", "markdown", "txt") }.map { it to read(it) } + zipped)
                .filter { (_, t) -> t.isNotBlank() }.sortedBy { (f, _) -> f.name.lowercase() }
            val ordered = texts.sortedByDescending { (_, t) -> t.lines().any { org.tellersforge.screen.ai.PrepReply.isStoryMark(it) } }
            if (ordered.isEmpty()) {
                // Only maps: they go with the game's prep reply as more drawn maps.
                if (svgs.isEmpty()) return "No reply or map files in what was picked."
                return useReply(org.tellersforge.screen.ai.PrepReply.withSvgFiles(org.tellersforge.screen.ai.PrepReply.DRAWN_MARK, svgs))
            }
            // The maps go into the reply that has the story (or the first one).
            val said = ordered.mapIndexed { i, (f, t) ->
                val text = if (i == 0) org.tellersforge.screen.ai.PrepReply.withSvgFiles(t, svgs) else t
                (if (ordered.size > 1) "${f.name}: " else "") + useReply(text, files.maxOf { it.lastModified() })
            }.joinToString("\n")
            // Once used, the picked files move out of Downloads into the app's own place (Danny, 2026-12-11).
            if (!said.contains("Couldn't use")) files.moveToPrepPackets()?.let { return "$said Moved the files to $it." }
            return said
        }


        val mapActions = remember {
            object : MapActions {
                override fun edit(pick: MapPick?) { runCatching { table.editMap(pick) } }
                override fun show(pick: MapPick) { runCatching { table.showMap(pick) } }
                override fun pickFile() {
                    val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Pick a map picture or PDF", java.awt.FileDialog.LOAD)
                    dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
                    dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in MAP_FILE_TYPES }
                    dialog.isVisible = true
                    val name = dialog.file ?: return
                    val file = java.io.File(dialog.directory, name)
                    if (!file.isFile || file.length() >= Pictures.MAX_SHOWN) return
                    // A PDF has to be drawn as a picture first, so it is added to the game like "Add a map".
                    if (MapIntake.isPdf(file)) { addMapFile(file); return }
                    runCatching { table.editMap(MapPick("", file.nameWithoutExtension.replace('_', ' ').replace('-', ' '), file.absolutePath)) }
                }
                override fun addMap() {
                    val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Add a map to this game", java.awt.FileDialog.LOAD)
                    dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
                    dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in MAP_FILE_TYPES }
                    dialog.isVisible = true
                    val name = dialog.file ?: return
                    val file = java.io.File(dialog.directory, name)
                    if (!file.isFile || file.length() >= Pictures.MAX_SHOWN) return
                    addMapFile(file)
                }
                /** Adds a picture or a PDF's pages to the game and opens the first in the editor. */
                fun addMapFile(file: java.io.File) {
                    runCatching {
                        val keys = MapIntake.add(file, MapIntake.title(file), ::askMapPages) { f, title -> table.addMap(f, title) }
                        keys.firstOrNull()?.let { key -> table.story.value?.pictures?.firstOrNull { it.key == key }?.let { table.showMap(MapPick(it.key, it.name)) } }
                    }.onFailure {
                        javax.swing.JOptionPane.showMessageDialog(null, "Couldn't add ${file.name}: ${it.message}", "Add a map", javax.swing.JOptionPane.WARNING_MESSAGE)
                    }
                }
                override fun update(change: (MapState) -> MapState) { runCatching { table.updateMapDraft(change) } }
                override fun placeParty(x: Float, y: Float) {
                    // The party sees where it stands: on a fogged map, the area around the new spot opens, as when the AI moves them.
                    runCatching { table.updateMapDraft { m -> m.copy(marker = MapSpot(x, y)).let { if (it.fog) it.uncoverAround(x, y) else it } } }
                    runCatching { table.uncoverPartyOnTable(x, y) }
                    // The map is the Table's resting picture: placing the party on a map when the Table has none puts it up.
                    if (table.tableShow().tableMap == null) runCatching { table.showMapOnTable() }
                    table.view.value.mapEdit?.let { pick -> runCatching { ai.desk.partyPlaced(pick.name, x, y) } }
                }
                override fun placeHero(heroId: String, x: Float, y: Float) {
                    val place = table.view.value.mapEdit?.let { pick -> runCatching { ai.desk.placeAt(pick.name, x, y) }.getOrNull() }
                    runCatching { table.placeHero(heroId, x, y, place) }
                }
                override fun heroBack(heroId: String) { runCatching { table.setHeroLocation(heroId, "") } }
                override fun setLive(live: Boolean) { runCatching { table.setMapLive(live) } }
                override fun sendToTable() { runCatching { table.showMapOnTable() } }
                override fun takeOffTable() { runCatching { table.takeMapOffTable() } }
                override fun picture(id: String, key: String, file: String) = runCatching { pictures.picture(id, key, file) }
                    .onFailure { AppLog.error("Reading map picture $key", it) }.getOrNull()
                override fun travelTo(sceneId: String) { runCatching { ai.travelTo(sceneId) } }
                override fun picturesNear(x: Float, y: Float, reach: Float): List<org.tellersforge.screen.game.StoryPicture> = runCatching {
                    val pick = table.view.value.mapEdit ?: return@runCatching emptyList()
                    val shown = table.story.value?.pictures.orEmpty().filter { !it.isMap }
                    if (shown.isEmpty()) return@runCatching emptyList()
                    fun labelsOf(id: String, key: String, file: String) = mapLabels.getOrPut(id) {
                        val bytes = if (file.isNotEmpty()) java.io.File(file).takeIf { it.isFile }?.readBytes() else pictures.source(key)
                        bytes?.takeIf { VectorMap.isSvg(it) }?.let { PictureRefs.labels(it.decodeToString()) }.orEmpty()
                    }
                    PictureRefs.near(labelsOf(pick.id, pick.key, pick.file), x, y, shown, reach).ifEmpty {
                        // A close-up has no notes of its own: the bigger map's labels over its box count (Danny, 2026-12-14).
                        val maps = table.story.value?.pictures.orEmpty()
                        ai.desk.map.value?.insets.orEmpty().filter { org.tellersforge.screen.ai.MapNames.key(it.map) == org.tellersforge.screen.ai.MapNames.key(pick.name) }.flatMap { inset ->
                            val big = maps.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.name) == org.tellersforge.screen.ai.MapNames.key(inset.on) }
                                ?: maps.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.name) == org.tellersforge.screen.ai.MapNames.key(inset.on + " " + org.tellersforge.screen.ai.DRAWN_SUFFIX) }
                                ?: return@flatMap emptyList()
                            val padX = inset.w * 0.3f
                            val padY = inset.h * 0.3f
                            labelsOf(big.key, big.key, "").filter { l -> l.x in (inset.x - padX)..(inset.x + inset.w + padX) && l.y in (inset.y - padY)..(inset.y + inset.h + padY) }
                                .flatMap { PictureRefs.refsIn(it.text, shown) }
                        }.distinct()
                    }
                }.getOrDefault(emptyList())
                override fun sharp(pick: MapPick): VectorMap? = runCatching { pictures.sharp(pick.id, pick.key, pick.file) }.getOrNull()
                override fun preview(key: String): androidx.compose.ui.graphics.ImageBitmap? =
                    pictures.picture(key, key)?.let { MapPainter.guide(it, MapState(fog = false), false, 720, withMarker = false).toComposeImageBitmap() }
                override fun showOverTable(picture: org.tellersforge.screen.game.StoryPicture) {
                    runCatching { table.proposeTableShow(table.tableShowOrDraft().copy(overlay = picture.key, overlayName = picture.name, overlayFile = "")) }
                }
                override fun placeNear(x: Float, y: Float): String? = table.view.value.mapEdit?.let { pick -> runCatching { ai.desk.map.value?.sceneNear(pick.name, x, y, 0.03f)?.name }.getOrNull() }
                override fun travelHere(x: Float, y: Float) {
                    // A place right there: travel to it (the road's roll, the marker on every map); else just go to the spot.
                    val pick = table.view.value.mapEdit
                    val near = pick?.let { runCatching { ai.desk.map.value?.sceneNear(it.name, x, y, 0.03f) }.getOrNull() }
                    if (near != null && near.id != ai.desk.notes.value.sceneId) runCatching { ai.travelTo(near.id) } else placeParty(x, y)
                }
            }
        }
        val actions = remember {
            object : HostActions {
                override fun copyJoinLink(text: String) =
                    Toolkit.getDefaultToolkit().systemClipboard.setContents(StringSelection(text), null)
                override fun setPaused(value: Boolean) {
                    server.paused = value
                    paused = value
                }
                override fun newJoinCode() { cardState.value = store.renewJoinKey(cardState.value) }
                override fun removeSeat(seatId: String) = seatBook.remove(seatId)
                override fun setTable(seatId: String, table: Boolean) = seatBook.setTable(seatId, table)
                override fun giveHero(seatId: String, heroId: String?) = seatBook.giveHero(seatId, heroId)
                override fun change(heroId: String, change: Change) { runCatching { table.storyGuideChange(heroId, change) } }
                override fun approve(requestId: Long) { runCatching { table.approve(requestId) } }
                override fun decline(requestId: Long) { runCatching { table.decline(requestId) } }
                override fun openStory() {
                    val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Open a story zip", java.awt.FileDialog.LOAD)
                    dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
                    dialog.setFilenameFilter { _, name -> name.endsWith(".zip", ignoreCase = true) }
                    dialog.isVisible = true
                    val name = dialog.file ?: return
                    val file = java.io.File(dialog.directory, name)
                    storyMessage = try {
                        val opened = store.useStory(cardState.value, file, wiki)
                        openStoryZip.set(opened)
                        table.useStory(opened.pack)
                        ai.desk.reloadMap()
                        "Opened ${opened.pack.name}."
                    } catch (e: Exception) {
                        "Couldn't open ${file.name}: ${e.message}"
                    }
                }
                override fun prepFromBook() {
                    val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Pick the adventure book and its maps", java.awt.FileDialog.LOAD)
                    dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
                    dialog.isMultipleMode = true
                    dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in BookPrep.BOOK_TYPES + BookPrep.PICTURE_TYPES + BookPrep.LINK_TYPES }  // a short "…map….pdf" is taken as a map
                    dialog.isVisible = true
                    val picked = dialog.files.orEmpty().toList()
                    if (picked.isEmpty()) return
                    storyMessage = prepare(picked, emptyList(), emptyList(), false)
                }
                override fun pastePrepResult() { storyMessage = pasteReply() }
                override fun openPrepFile() { storyMessage = openReplyFile() }
                override fun acceptHero(startingId: Long) {
                    runCatching {
                        val (hero, seatId) = table.acceptStartingHero(startingId)
                        if (seatId.isNotEmpty() && seatBook.seats.value.any { it.seatId == seatId && it.heroId == null }) seatBook.giveHero(seatId, hero.id)
                    }
                }
                override fun removeHero(heroId: String) {
                    runCatching {
                        table.removeHero(heroId)
                        seatBook.seats.value.filter { it.heroId == heroId }.forEach { seatBook.giveHero(it.seatId, null) }
                    }
                }
                override fun declineHero(startingId: Long) { runCatching { table.declineStartingHero(startingId) } }
                override fun addStoryHeroes() { runCatching { table.addStoryHeroes() } }
                override fun setSkin(skin: SkinId?) { runCatching { table.setSkin(skin) } }
                override fun showOnTable(show: TableShow) { runCatching { table.proposeTableShow(show) } }
                override fun draftOnTable(show: TableShow) { runCatching { table.draftTableShow(show) } }
                override fun setPreviewFirst(on: Boolean) { runCatching { table.setPreviewFirst(on) } }
                override fun sendTableDraft() { runCatching { table.sendTableDraft() } }
                override fun discardTableDraft() { table.discardTableDraft() }
                override fun pickHero(heroId: String?) {
                    // One click shows the hero (Danny, 2026-12-11): the map goes up and the party gets a spot if needed.
                    pointNote = if (heroId == null) { table.pickHero(null); null } else runCatching { table.pointOut(heroId) { ai.desk.markScene() } }.getOrElse { it.message }
                }
                override fun setHeroLocation(heroId: String, location: String) { runCatching { table.setHeroLocation(heroId, location) } }
                override fun setHeroGroup(heroId: String, group: Int) { runCatching { table.setHeroGroup(heroId, group) } }
                override fun nearby(heroId: String) = runCatching { table.nearby(heroId) }.getOrDefault(emptyList())
                override fun openMapEditor() { setLayout(layout.setShown(PanelId.Map, true)) }
                override fun showMap(key: String, name: String) { runCatching { table.showMap(MapPick(key, name)) } }
                override fun games(): List<String> = store.all().map { it.name }
                override fun newGame() {
                    val name = javax.swing.JOptionPane.showInputDialog(null, "Name of the new game:", "New game", javax.swing.JOptionPane.QUESTION_MESSAGE) ?: return
                    storyMessage = runCatching { store.newGame(name); if (!restartApp()) "Made ${name.trim()}. Close and start the app again to open it." else null }
                        .getOrElse { "Couldn't make the game: ${it.message}" }
                }
                override fun openGame(name: String) {
                    val pick = store.all().firstOrNull { it.name == name } ?: return
                    if (pick.gameId == cardState.value.gameId) return
                    store.setCurrent(pick)
                    if (!restartApp()) storyMessage = "Close and start the app again to open $name."
                }
                override fun previewOf(key: String): androidx.compose.ui.graphics.ImageBitmap? =
                    pictures.picture(key, key)?.let { MapPainter.guide(it, MapState(fog = false), false, 720, withMarker = false).toComposeImageBitmap() }
                override fun addTablePictures() {
                    val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Add pictures to this game", java.awt.FileDialog.LOAD)
                    dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
                    dialog.isMultipleMode = true
                    dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in setOf("png", "jpg", "jpeg", "webp", "gif", "pdf") }
                    dialog.isVisible = true
                    val files = dialog.files.orEmpty().filter { it.isFile && it.length() < Pictures.MAX_PICTURE_PDF }
                    if (files.isEmpty()) return
                    // A PDF of pictures (one per page): each page is named with a word and its number, as the book calls them.
                    val word = if (files.any { MapIntake.isPdf(it) }) (javax.swing.JOptionPane.showInputDialog(
                        null,
                        "Each page of the PDF becomes a picture, named with a word and its page number.\nThe word (for example img, so the pages are img 1, img 2, ...):",
                        "Add pictures", javax.swing.JOptionPane.QUESTION_MESSAGE, null, null, "img",
                    ) as? String ?: return).trim().ifEmpty { "img" } else ""
                    // Drawing a big PDF's pages takes a while: done in the background, then said in one message.
                    Thread({
                        val added = mutableListOf<String>()
                        val failed = mutableListOf<String>()
                        files.forEach { f ->
                            runCatching {
                                if (MapIntake.isPdf(f)) {
                                    val work = java.nio.file.Files.createTempDirectory("tf-pictures").toFile()
                                    try {
                                        val pages = MapIntake.renderPages(f, (1..minOf(MapIntake.pageCount(f), 300)).toList(), work)
                                        pages.toSortedMap().forEach { (n, page) -> table.addMap(page, "$word $n", isMap = false); added += "$word $n" }
                                    } finally { work.deleteRecursively() }
                                } else {
                                    val name = MapIntake.title(f)
                                    table.addMap(f, name, isMap = false); added += name
                                }
                            }.onFailure { failed += "${f.name} (${it.message})" }
                        }
                        val text = buildString {
                            if (added.isNotEmpty()) append("Added ${added.size} picture" + (if (added.size == 1) "" else "s") + ": " + (if (added.size > 3) "${added.first()} to ${added.last()}" else added.joinToString(", ")) + ". They're under \"Picture over the map\" in the Table screen panel.")
                            if (failed.isNotEmpty()) append((if (isNotEmpty()) "\n" else "") + "Couldn't add: " + failed.joinToString("; "))
                        }
                        javax.swing.SwingUtilities.invokeLater { javax.swing.JOptionPane.showMessageDialog(null, text, "Add pictures", javax.swing.JOptionPane.INFORMATION_MESSAGE) }
                    }, "add pictures").apply { isDaemon = true }.start()
                }
                override fun pickTablePicture() {
                    val dialog = java.awt.FileDialog(null as java.awt.Frame?, "Pick a picture to show over the Table's map", java.awt.FileDialog.LOAD)
                    dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
                    dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in setOf("png", "jpg", "jpeg", "webp", "gif") }
                    dialog.isVisible = true
                    val name = dialog.file ?: return
                    val file = java.io.File(dialog.directory, name)
                    if (!file.isFile || file.length() >= Pictures.MAX_SHOWN) return
                    val show = table.tableShowOrDraft()
                    runCatching {
                        table.proposeTableShow(
                            // It fades in over the map; the map stays under it.
                            show.copy(
                                overlay = Pictures.shownKey(file, System.currentTimeMillis()),
                                overlayName = file.nameWithoutExtension.replace('_', ' ').replace('-', ' '),
                                overlayFile = file.absolutePath,
                            ),
                        )
                    }
                }
            }
        }
        val combatActions = remember {
            object : CombatActions {
                private fun safely(action: () -> Unit) { runCatching(action) }
                override fun startFight(encounterId: String?) = safely {
                    if (encounterId == null) table.startSampleFight() else table.startEncounter(encounterId)
                    reminders = emptyList()
                }
                override fun endFight() = safely { table.endFight(); reminders = emptyList() }
                override fun nextTurn() = safely {
                    val ended = table.nextTurn()
                    val names = table.view.value.combat?.fighters.orEmpty()
                    reminders = ended.map { c -> "${c.name} has worn off ${names.firstOrNull { it.id == c.fighterId }?.name ?: ""}".trim() }
                }
                override fun move(fighterId: String, by: Int) = safely { table.updateFight { it.move(fighterId, by) } }
                override fun setGroup(fighterId: String, group: String) = safely { table.updateFight { it.setGroup(fighterId, group) } }
                override fun setAttack(attackerId: String, targetId: String) = safely { table.updateFight { it.setAttack(attackerId, targetId) } }
                override fun creatureLife(fighterId: String, by: Int) = safely { table.updateFight { c -> c.changeCreature(fighterId) { it.adjust("Life", by) } } }
                override fun creatureRestore(fighterId: String, stat: String) = safely { table.updateFight { c -> c.changeCreature(fighterId) { it.restore(stat) } } }
                override fun heroChange(heroId: String, change: Change) = safely { table.storyGuideChange(heroId, change) }
                override fun addCondition(fighterId: String, name: String, rounds: Int) = safely { table.addCondition(fighterId, name, rounds) }
                override fun removeCondition(fighterId: String, name: String) = safely { table.updateFight { it.removeCondition(fighterId, name) } }
                override fun setLink(a: String, b: String, linked: Boolean) = safely { table.updateFight { it.setLink(a, b, linked) } }
                override fun removeFighter(fighterId: String) = safely { table.updateFight { it.removeFighter(fighterId) } }
                override val bestiaryFolder: String? get() = wiki.folder?.path
                override fun searchBestiary(query: String) = runCatching { wiki.search(query, limit = 8) }.getOrDefault(emptyList())
                override fun addCreature(creatureId: String) = safely {
                    wiki.creatures.firstOrNull { it.creature.id == creatureId }?.let { table.addCreature(it.creature) }
                }
            }
        }
        Window(
            onCloseRequest = ::exitApplication,
            // The game, its file, and "*" when it changed since it was saved.
            title = currentCard.name + (gameFile?.let { " · ${it.name}" } ?: "") + (if (savedGame != game) " *" else "") + " · " + AppInfo.NAME,
            // The Teller's Forge d20 icon in the title bar and taskbar (owner's rule: the d20 icon wherever it's shown small).
            icon = remember { appIcon() },
            state = rememberWindowState(width = 1480.dp, height = 860.dp),
        ) {
            ai.hostWindow = window
            val listeningNow by ai.listener.status.collectAsState()
            HostMenuBar(
                MenuModel(
                    games = remember(currentCard) { store.all().map { it.name } },
                    currentGame = currentCard.name,
                    hasFile = gameFile != null,
                    seats = seats,
                    game = game,
                    encounters = currentStory?.encounters.orEmpty(),
                    paused = paused,
                    previewFirst = previewFirst,
                    hasDraft = tableDraft != null,
                    listening = listeningNow == Listening.On,
                    newEmptyGame = { actions.newGame() },
                    openWizard = { wizardOpen = true },
                    pastePrepResult = { actions.pastePrepResult() },
                    openPrepFile = { actions.openPrepFile() },
                    openStoryZip = { actions.openStory() },
                    openGameFile = {
                        val dialog = java.awt.FileDialog(window, "Open a game file", java.awt.FileDialog.LOAD)
                        dialog.directory = files.saves.apply { mkdirs() }.path
                        dialog.setFilenameFilter { _, name -> name.endsWith(GameFiles.EXT, ignoreCase = true) }
                        dialog.isVisible = true
                        dialog.file?.let { name ->
                            val file = java.io.File(dialog.directory, name)
                            storyMessage = runCatching {
                                files.open(file)
                                if (!restartApp()) "Opened ${file.name}. Close and start the app again to see it." else null
                            }.getOrElse { "Couldn't open ${file.name}: ${it.message}" }
                        }
                    },
                    backups = files.recentBackups().map { it.name.removeSuffix(GameFiles.EXT) },
                    openBackup = { name ->
                        val file = java.io.File(files.backups, name + GameFiles.EXT)
                        storyMessage = runCatching {
                            files.open(file)
                            if (!restartApp()) "Opened the backup ${file.name}. Close and start the app again to see it." else null
                        }.getOrElse { "Couldn't open ${file.name}: ${it.message}" }
                    },
                    openGame = { actions.openGame(it) },
                    save = {
                        val target = gameFile ?: askSaveFile(window, cardState.value.name, saves = files.saves)
                        if (target != null) storyMessage = runCatching {
                            val saved = files.save(cardState.value, target)
                            gameFile = saved; savedGame = table.view.value
                            "Saved to ${saved.path}."
                        }.getOrElse { "Couldn't save: ${it.message}" }
                    },
                    saveAs = {
                        askSaveFile(window, cardState.value.name, gameFile, files.saves)?.let { target ->
                            storyMessage = runCatching {
                                val saved = files.save(cardState.value, target)
                                gameFile = saved; savedGame = table.view.value
                                "Saved to ${saved.path}."
                            }.getOrElse { "Couldn't save: ${it.message}" }
                        }
                    },
                    clearGame = {
                        val sure = javax.swing.JOptionPane.showConfirmDialog(
                            window,
                            "Clear ${cardState.value.name} to a blank slate?\nThe story, heroes, fight, maps, Table and AI notes go. Joined devices stay.\nA copy is kept in ${files.backups.path} first.",
                            "Clear game",
                            javax.swing.JOptionPane.OK_CANCEL_OPTION,
                            javax.swing.JOptionPane.WARNING_MESSAGE,
                        )
                        if (sure == javax.swing.JOptionPane.OK_OPTION) storyMessage = runCatching {
                            val copy = files.clear(cardState.value)
                            if (!restartApp()) "Cleared (a copy is in ${copy.name}). Close and start the app again." else null
                        }.getOrElse { "Couldn't clear the game: ${it.message}" }
                    },
                    quit = ::exitApplication,
                    copyJoinLink = {
                        (status as? HostStatus.Hosting)?.let { h ->
                            actions.copyJoinLink(org.tellersforge.screen.connect.JoinLink.of(cardState.value, h.address, h.port).toWebText())
                        }
                    },
                    newJoinCode = { actions.newJoinCode() },
                    setPaused = { actions.setPaused(it) },
                    setTable = { id, on -> actions.setTable(id, on) },
                    giveHero = { id, hero -> actions.giveHero(id, hero) },
                    removeSeat = { actions.removeSeat(it) },
                    setPreviewFirst = { actions.setPreviewFirst(it) },
                    sendTableDraft = { actions.sendTableDraft() },
                    discardTableDraft = { actions.discardTableDraft() },
                    openMapEditor = { setLayout(layout.setShown(PanelId.Map, true)) },
                    addMap = { mapActions.addMap() },
                    pickTablePicture = { actions.pickTablePicture() },
                    addTablePictures = { actions.addTablePictures() },
                    addStoryHeroes = { actions.addStoryHeroes() },
                    nextLook = { actions.setSkin((game.skin ?: currentStory?.skin ?: SkinId.Plain).next()) },
                    previousLook = { actions.setSkin((game.skin ?: currentStory?.skin ?: SkinId.Plain).previous()) },
                    storyLook = { actions.setSkin(null) },
                    startEncounter = { combatActions.startFight(it) },
                    nextTurn = { combatActions.nextTurn() },
                    endFight = { combatActions.endFight() },
                    startListening = { ai.startListening() },
                    stopListening = { ai.stopListening() },
                    copyPrepPacket = { ai.copyPrepPacket() },
                    copyAskAi = {
                        javax.swing.JOptionPane.showInputDialog(window, "What do you want to ask the AI?", "Ask AI", javax.swing.JOptionPane.QUESTION_MESSAGE)
                            ?.takeIf { it.isNotBlank() }?.let { ai.askAi(it) }
                    },
                    layout = layout,
                    setLayout = setLayout,
                ),
            )
            // The AI helper's current scene, offered as the Table screen's place.
            val sceneNotes by ai.desk.notes.collectAsState()
            val sceneMap by ai.desk.map.collectAsState()
            val aiScene = sceneMap?.scene(sceneNotes.sceneId)?.name
            HostScreen(
                status, currentCard, paused, seats, game, currentStory?.encounters.orEmpty(), reminders, actions, combatActions,
                story = currentStory, storyMessage = storyMessage,
                sceneName = aiScene,
                seen = seenSeats,
                layout = layout,
                onLayout = setLayout,
                pickedHero = pickedHero,
                pointNote = pointNote,
                mapPanel = {
                    val contextMap by ai.desk.map.collectAsState()
                    val aiNotes by ai.desk.notes.collectAsState()
                    val storyMaps = currentStory?.pictures.orEmpty().filter { it.isMap }
                    val main = remember(contextMap, storyMaps) { mainMapOf(contextMap, storyMaps) }
                    // With no map open (a new or imported game), the main map opens by itself, on the Table too (fog applies): no picking needed.
                    // A game saved on a book scan opens on that map's clean redraw instead, when prep drew one (2026-12-19:
                    // the scan looked blurry next to the drawn map). Only when the game opens: picking the scan later sticks.
                    LaunchedEffect(main?.key, game.mapEdit == null) {
                        val open = game.mapEdit?.let { e -> storyMaps.firstOrNull { it.key == e.id } }
                        val drawn = open?.let { drawnTwinOf(it, storyMaps) }
                        when {
                            main != null && open == null -> mapActions.show(MapPick(main.key, main.name))
                            drawn != null -> mapActions.show(MapPick(drawn.key, drawn.name))
                        }
                    }
                    MapPanel(game, currentStory?.pictures.orEmpty(), mapActions, game.mapEdit?.let { closeUpsOf(table, contextMap, it.id, pictures) }.orEmpty(), placesOn(contextMap, game.mapEdit?.name), waysOn(contextMap, game.mapEdit?.name, aiNotes.sceneId),
                        storyScale = contextMap?.dayOnFoot?.entries?.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.key) == org.tellersforge.screen.ai.MapNames.key(game.mapEdit?.name.orEmpty()) }?.value ?: 0f,
                        sheet = contextMap?.sheetFor(game.mapEdit?.name.orEmpty()),
                        additions = contextMap?.additions.orEmpty().filter { org.tellersforge.screen.ai.MapNames.key(it.map) == org.tellersforge.screen.ai.MapNames.key(game.mapEdit?.name.orEmpty()) },
                        hasBoat = game.heroes.any { h -> h.items.any { org.tellersforge.screen.ai.WalkRoute.BOATS.containsMatchIn(it.name) } },
                        mainMap = main?.key,
                        mainCloseUps = main?.let { m -> contextMap?.insetsOn(m.name).orEmpty().map { it.map.lowercase() }.toSet() }.orEmpty())
                },
                partyPlace = aiScene ?: game.tableShow.place,
                preview = run {
                    // What the Table would show (the draft, or what it shows now), with its pictures as the Table gets them.
                    val view = remember(game, tableDraft, currentCard.name, pickedHero) { table.tablePreview(currentCard.name) }
                    val show = (tableDraft ?: game.tableShow).withOverlaySlot()
                    fun decode(b: ByteArray?) = b?.let { runCatching { org.jetbrains.skia.Image.makeFromEncoded(it).toComposeImageBitmap() }.getOrNull() }
                    // Painted in the background, so a big map never holds the window back.
                    val bitmap by androidx.compose.runtime.produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, show.picture, show.pictureFile, show.tableMap) {
                        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { decode(previewPicture(pictures, show)) }
                    }
                    val overlay = remember(show.overlay, show.overlayFile) { decode(previewOverlay(pictures, show)) }
                    val keys = view.battles.flatMap { b -> b.fighters.mapNotNull { it.picture } }.distinct()
                    val faces = remember(keys) { keys.mapNotNull { k -> decode(runCatching { pictures.bytes(k) }.getOrNull())?.let { k to it } }.toMap() }
                    TablePreviewState(view, bitmap, tableDraft, previewFirst, overlay, faces)
                },
                questPanel = {
                    val notes by ai.desk.notes.collectAsState()
                    val map by ai.desk.map.collectAsState()
                    val busy by ai.desk.busy.collectAsState()
                    QuestPanel(notes.quests, map?.quests.orEmpty(), busy, ai)
                },
                aiPanel = {
                    val notes by ai.desk.notes.collectAsState()
                    val map by ai.desk.map.collectAsState()
                    val message by ai.desk.message.collectAsState()
                    val busy by ai.desk.busy.collectAsState()
                    val listening by ai.listener.status.collectAsState()
                    val settings by ai.settings.collectAsState()
                    val done by ai.done.collectAsState()
                    val micLevel by ai.listener.level.collectAsState()
                    val lastPiece by ai.listener.lastPiece.collectAsState()
                    AiPanel(AiView(notes, map, message, busy, listening, settings, done, micLevel, lastPiece), game, currentStory, ai)
                },
            )
        }
        // The Send to AI wizard (Games > New game > Game prep), in a window of its own.
        if (wizardOpen) {
            Window(
                onCloseRequest = { wizardOpen = false },
                title = "Game prep · " + AppInfo.NAME,
                icon = remember { appIcon() },
                state = rememberWindowState(width = 900.dp, height = 760.dp),
            ) {
                SkinProvider(game.skin ?: currentStory?.skin ?: SkinId.Plain) {
                    PrepWizard(WizardActions(::prepare, { url -> OnlineAi.open(url, ai.settings.value.browser) }, { pasteReply().also { storyMessage = it } }, { openReplyFile().also { storyMessage = it } }, finish = { wizardOpen = false }))
                }
            }
        }
    }
}

/** Opens the door on the Wi-Fi, announces the game by name, and builds the QR code text. */
private const val WAIT_ARG = "--after="

/** Starts the app again (to open another game) and closes this one. */
private fun restartApp(): Boolean {
    val me = ProcessHandle.current()
    val command = me.info().command().orElse(null) ?: return false
    val args = me.info().arguments().orElse(emptyArray()).filterNot { it.startsWith(WAIT_ARG) }
    return runCatching {
        ProcessBuilder(listOf(command) + args + "$WAIT_ARG${me.pid()}").inheritIO().start()
        kotlin.system.exitProcess(0)
    }.isSuccess
}

private fun startHosting(card: GameCard, server: HostServer, announcer: Announcer): HostStatus {
    val address = Network.homeAddresses().firstOrNull()
        ?: return HostStatus.Problem(card.name, "This computer doesn't seem to be on a home network. Check the WiFi or cable.")
    return try {
        val port = server.start()
        announcer.start(card, address, port)
        HostStatus.Hosting(card.name, address, port)
    } catch (e: Exception) {
        HostStatus.Problem(card.name, "Couldn't open the connection: ${e.message}")
    }
}

/**
 * Lets the skins draw on the computer: painted textures become pictures, and the
 * skins' fonts come from the app's own files (web/fonts, also served to browsers).
 */
private fun useSkinsOnDesktop() {
    SkinPlatform.toImage = { r ->
        java.awt.image.BufferedImage(r.w, r.h, java.awt.image.BufferedImage.TYPE_INT_ARGB).apply { setRGB(0, 0, r.w, r.h, r.px, 0, r.w) }.toComposeImageBitmap()
    }
    SkinPlatform.loadFont = { file, weight ->
        HostServer::class.java.getResourceAsStream("/web/fonts/$file")?.use { androidx.compose.ui.text.platform.Font(file, it.readBytes(), weight) }
    }
    SkinPlatform.loadItalicFont = { file, weight ->
        HostServer::class.java.getResourceAsStream("/web/fonts/$file")?.use {
            androidx.compose.ui.text.platform.Font(file, it.readBytes(), weight, androidx.compose.ui.text.font.FontStyle.Italic)
        }
    }
    // The other skins run their own JavaScript painters (skins/ in the Teller's Forge project) in
    // the V8 engine. If the engine can't start on this computer, those skins show as Plain.
    SkinPlatform.jsPaint = { skin, role, w, h, seed, scale, extra ->
        org.tellersforge.screen.host.skin.JsSkins.paint(skin, role, w, h, seed, scale, extra)?.toComposeImageBitmap()
    }
    SkinPlatform.jsDecor = { skin, w, h, seed, scale, free ->
        org.tellersforge.screen.host.skin.JsSkins.decor(skin, w, h, seed, scale, free)?.let { d ->
            org.tellersforge.screen.screens.JsDecor(d.image.toComposeImageBitmap(), d.lit?.toComposeImageBitmap(), d.blinks.map {
                org.tellersforge.screen.screens.Blink(it.sx, it.sy, it.x, it.y, it.w, it.h, it.period, it.duty > 0.5f, it.phase)
            })
        }
    }
}

/** The d20 icon from the app's own files, or null (the default icon) if it can't be read. */
private fun appIcon(): BitmapPainter? = runCatching {
    HostServer::class.java.getResourceAsStream("/web/icon.png")!!.use { javax.imageio.ImageIO.read(it) }.toComposeImageBitmap()
}.getOrNull()?.let(::BitmapPainter)

/** Asks where to save the game file; starts in Documents\\Teller's Forge\\Games (or beside [current]) with the game's name. */
private fun askSaveFile(owner: java.awt.Frame, name: String, current: java.io.File? = null, saves: java.io.File = GameFiles.standardRoot().resolve("Games")): java.io.File? {
    val dialog = java.awt.FileDialog(owner, "Save the game", java.awt.FileDialog.SAVE)
    dialog.directory = (current?.parentFile ?: saves.apply { mkdirs() }).path
    dialog.file = current?.name ?: (name.replace(Regex("[^A-Za-z0-9 ._-]"), "").trim().ifEmpty { "game" } + GameFiles.EXT)
    dialog.isVisible = true
    val file = dialog.file ?: return null
    return java.io.File(dialog.directory, file)
}

/** Files the map buttons take: pictures, and PDFs (drawn one map a page). */
private val MAP_FILE_TYPES = BookPrep.PICTURE_TYPES + "pdf"

/** Asks which pages of a long PDF are maps ("3, 12-14"). Null when the Story Guide cancels. */
private fun askMapPages(count: Int): List<Int>? {
    val answer = javax.swing.JOptionPane.showInputDialog(
        null,
        "This PDF has $count pages. Which pages are maps?\nFor example: 3, 12-14",
        "Add a map",
        javax.swing.JOptionPane.QUESTION_MESSAGE,
    ) ?: return null
    return MapIntake.parsePages(answer, count).takeIf { it.isNotEmpty() }
}

/**
 * The game's main map: the one most close-ups are laid into (the region map prep built), else the one most
 * scenes have a spot on, else the first map. Its clean redraw ("<name> (drawn)") wins when there is one: it carries the
 * same close-ups and spots, and reads better than a scan of a mostly white page (Danny, 2026-12-11: the map looked blank).
 */
internal fun mainMapOf(contextMap: org.tellersforge.screen.ai.ContextMap?, maps: List<org.tellersforge.screen.game.StoryPicture>): org.tellersforge.screen.game.StoryPicture? {
    if (maps.isEmpty()) return null
    fun count(name: String) = (contextMap?.insets.orEmpty().count { it.on.equals(name, true) } * 100) +
        contextMap?.scenes.orEmpty().count { s -> s.spots.any { it.map.equals(name, true) } }
    val best = maps.maxByOrNull { count(it.name) }?.takeIf { count(it.name) > 0 } ?: return maps.first()
    return maps.firstOrNull { it.name.equals("${best.name} ${org.tellersforge.screen.ai.DRAWN_SUFFIX}", true) } ?: best
}

/** The clean redraw of [map] ("<name> (drawn)") among [maps], or null if prep drew none or [map] is one itself. */
internal fun drawnTwinOf(map: org.tellersforge.screen.game.StoryPicture, maps: List<org.tellersforge.screen.game.StoryPicture>): org.tellersforge.screen.game.StoryPicture? =
    maps.firstOrNull { it.key != map.key && it.name.equals("${map.name} ${org.tellersforge.screen.ai.DRAWN_SUFFIX}", true) }

/**
 * The close-up maps laid into the map [mapId], each with the pick that opens it. A close-up that is only
 * the same map blown up is left out (Danny, 2026-12-11): the check runs once per close-up, in the
 * background unless [wait]; until it is done the close-up counts.
 */
private fun closeUpsOf(table: HostTable, contextMap: org.tellersforge.screen.ai.ContextMap?, mapId: String, pictures: Pictures? = null, wait: Boolean = false): List<Pair<org.tellersforge.screen.ai.MapInset, MapPick>> {
    val maps = table.story.value?.pictures.orEmpty()
    val name = maps.firstOrNull { it.key == mapId }?.name ?: return emptyList()
    return contextMap?.insetsOn(name).orEmpty().mapNotNull { inset -> maps.firstOrNull { it.name.equals(inset.map, true) }?.let { inset to MapPick(it.key, it.name) } }
        .filter { (inset, pick) -> pictures == null || addsDetail(pictures, mapId, inset, pick, wait) }
        .map { (inset, pick) -> (if (pictures == null) inset else atTrueScale(pictures, contextMap, name, mapId, inset, pick)) to pick }
}

/** Each drawn map's size (its viewBox) and the miles its width covers by its scale bar, read once. */
private val mapMeasure = java.util.concurrent.ConcurrentHashMap<String, Pair<Pair<Float, Float>?, Float?>>()

private fun measure(pictures: Pictures, key: String): Pair<Pair<Float, Float>?, Float?> = mapMeasure.getOrPut(key) {
    val svg = pictures.source(key)?.takeIf { VectorMap.isSvg(it) }?.decodeToString()
    if (svg == null) null to null else MapScale.size(svg) to runCatching { MapScale.widthMiles(svg) }.getOrNull()
}

/**
 * [inset] at the size of the ground its close-up really shows (Danny, 2026-12-15): its Size line, else its scale bar,
 * against the bigger map's day on foot. Left as prep gave it when either scale is unknown.
 */
private fun atTrueScale(pictures: Pictures, contextMap: org.tellersforge.screen.ai.ContextMap?, bigName: String, bigKey: String, inset: org.tellersforge.screen.ai.MapInset, pick: MapPick): org.tellersforge.screen.ai.MapInset = runCatching {
    val m = contextMap ?: return@runCatching inset
    val key = org.tellersforge.screen.ai.MapNames.key(bigName)
    val day = m.dayOnFoot.entries.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.key) == key }?.value
        ?: m.dayOnFoot.entries.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.key + " " + org.tellersforge.screen.ai.DRAWN_SUFFIX) == key }?.value
        ?: return@runCatching inset
    if (day <= 0f) return@runCatching inset
    val bigMiles = org.tellersforge.screen.ai.Walk.MILES_A_DAY / day
    val (bigSize, _) = measure(pictures, bigKey)
    val bigAspect = bigSize?.let { it.second / it.first } ?: pictures.picture(bigKey, bigKey)?.let { it.height / it.width.toFloat() } ?: return@runCatching inset
    val (closeSize, barMiles) = measure(pictures, pick.key)
    val closeAspect = closeSize?.let { it.second / it.first } ?: pictures.picture(pick.id, pick.key)?.let { it.height / it.width.toFloat() } ?: return@runCatching inset
    val closeMiles = inset.widthMiles.takeIf { it > 0f } ?: barMiles ?: return@runCatching inset
    MapScale.trueBox(inset, bigMiles, bigAspect, closeMiles, closeAspect)
}.getOrDefault(inset)

/** The context map's places marked on the map called [mapName], by name. */
private fun placesOn(contextMap: org.tellersforge.screen.ai.ContextMap?, mapName: String?): List<Pair<String, org.tellersforge.screen.game.MapSpot>> {
    val key = org.tellersforge.screen.ai.MapNames.key(mapName ?: return emptyList())
    return contextMap?.scenes.orEmpty().mapNotNull { sc ->
        sc.spots.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.map) == key }?.let { sc.name to org.tellersforge.screen.game.MapSpot(it.x, it.y) }
    }
}

/** The places the party can travel to from [sceneId], with their spots on the map called [mapName] (the map's travel arrows). */
private fun waysOn(contextMap: org.tellersforge.screen.ai.ContextMap?, mapName: String?, sceneId: String?): List<MapWay> {
    val key = org.tellersforge.screen.ai.MapNames.key(mapName ?: return emptyList())
    val m = contextMap ?: return emptyList()
    if (m.scene(sceneId) == null) return emptyList()
    return m.nextScenes(sceneId!!).mapNotNull { sc ->
        sc.spots.firstOrNull { org.tellersforge.screen.ai.MapNames.key(it.map) == key }?.let { MapWay(sc.id, sc.name, org.tellersforge.screen.game.MapSpot(it.x, it.y), m.footTime(sceneId, sc.id)) }
    }
}

/** Each map's text labels, read once (for the pictures they name). */
private val mapLabels = java.util.concurrent.ConcurrentHashMap<String, List<PictureRefs.Label>>()

/** Close-ups already checked: big map key + close-up key + box → whether it adds detail. */
private val detailChecked = java.util.concurrent.ConcurrentHashMap<String, Boolean>()
private val detailChecking = java.util.concurrent.ConcurrentHashMap.newKeySet<String>()
/** Read where the close-ups are listed, so the Map panel shows the checked list once a check is done. */
private val detailVersion = androidx.compose.runtime.mutableStateOf(0)
private val detailWorker = java.util.concurrent.Executors.newSingleThreadExecutor { r -> Thread(r, "close-up check").apply { isDaemon = true } }

private fun addsDetail(pictures: Pictures, mapId: String, inset: org.tellersforge.screen.ai.MapInset, pick: MapPick, wait: Boolean): Boolean {
    val key = "$mapId|${pick.key}|${inset.x},${inset.y},${inset.w},${inset.h}"
    detailVersion.value
    detailChecked[key]?.let { return it }
    val check = {
        val big = pictures.picture(mapId, mapId)
        val small = pictures.picture(pick.id, pick.key)
        val adds = if (big == null || small == null) true else runCatching { MapPainter.addsDetail(big, small, inset) }.getOrDefault(true)
        detailChecked[key] = adds
        if (!adds) detailVersion.value += 1
        adds
    }
    if (wait) return check()
    if (detailChecking.add(key)) detailWorker.execute { runCatching { check() } }
    return true
}

/** The map the Table would show for [show], painted as the Table gets it. */
private fun previewPicture(pictures: Pictures, show: TableShow): ByteArray? = runCatching {
    val key = show.picture ?: return@runCatching null
    val map = show.tableMap
    when {
        map != null -> pictures.picture(show.mapId, key, show.pictureFile, map.approved)?.let { MapPainter.jpeg(MapPainter.table(it, map, 1280, runCatching { pictures.closeUps(show.mapId, map) }.getOrDefault(emptyList())) { pictures.sharp(show.mapId, key, show.pictureFile, map.approved) }) }
        show.pictureFile.isNotEmpty() -> java.io.File(show.pictureFile).takeIf { it.isFile && it.length() < Pictures.MAX_SHOWN }?.readBytes()
        else -> pictures.bytes(key)
    }
}.getOrNull()

/** The picture shown over the map, as the Table gets it. */
private fun previewOverlay(pictures: Pictures, show: TableShow): ByteArray? = runCatching {
    val key = show.overlay ?: return@runCatching null
    if (show.overlayFile.isNotEmpty()) java.io.File(show.overlayFile).takeIf { it.isFile && it.length() < Pictures.MAX_SHOWN }?.readBytes()
    else pictures.bytes(key)
}.getOrNull()
