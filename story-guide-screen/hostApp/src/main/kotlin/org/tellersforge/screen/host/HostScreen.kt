package org.tellersforge.screen.host

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import org.tellersforge.screen.screens.skinPanelContent
import org.tellersforge.screen.screens.skinPanelInset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.max
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Encounter
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.DiceSystem
import org.tellersforge.screen.game.StoryPack
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.game.StoryPicture
import org.tellersforge.screen.game.TableShow
import org.tellersforge.screen.screens.LocalSkin
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.SkinButton
import org.tellersforge.screen.screens.SkinDivider
import org.tellersforge.screen.screens.SkinHeader
import org.tellersforge.screen.screens.SheetRow
import org.tellersforge.screen.screens.SkinSheet
import org.tellersforge.screen.screens.SkinProvider
import org.tellersforge.screen.screens.SkinStatus
import org.tellersforge.screen.screens.SkinWall
import org.tellersforge.screen.screens.skinPanel
import org.tellersforge.screen.screens.skinPanelPadding

/** What the host window shows about the connection. */
sealed interface HostStatus {
    /** Hosting is on at this home-network address and port. */
    data class Hosting(val gameName: String, val address: String, val port: Int) : HostStatus

    /** Hosting couldn't start. The Story Guide screen still works on its own (solo mode). */
    data class Problem(val gameName: String, val message: String) : HostStatus
}

/** Everything the Story Guide can click. */
interface HostActions {
    fun copyJoinLink(text: String)
    fun setPaused(value: Boolean)
    fun newJoinCode()
    fun removeSeat(seatId: String)
    fun giveHero(seatId: String, heroId: String?)
    fun setTable(seatId: String, table: Boolean)
    fun change(heroId: String, change: Change)
    fun approve(requestId: Long)
    fun decline(requestId: Long)
    /** Takes a hero out of the game; any seat holding them is left without a hero. */
    fun removeHero(heroId: String)
    /** A new hero a player typed in: accept gives it to their seat; decline sends them back to the form. */
    fun acceptHero(startingId: Long)
    fun declineHero(startingId: Long)
    /** Lets the Story Guide pick a story .zip file and opens it for this game. */
    fun openStory()
    /** Pick the adventure book and its maps; they're gathered for a big online AI with a prep packet on the clipboard. */
    fun prepFromBook()
    /** Make the game's story from the big AI's reply to the book prep packet (on the clipboard). */
    fun pastePrepResult()
    /** Make the game's story from the AI's reply saved as Markdown files. */
    fun openPrepFile()
    /** Adds the story's heroes that aren't in the game yet. */
    fun addStoryHeroes()
    /** Picks the game's look (skin); null goes back to the story's own Skin line. */
    fun setSkin(skin: SkinId?)
    /** Puts a place, a situation or a picture on the Table screen (an empty [TableShow] clears it). */
    fun showOnTable(show: TableShow)
    /** Puts a Table change in the preview to wait for "Send to Table", even with "Preview first" off. */
    fun draftOnTable(show: TableShow) { showOnTable(show) }
    /** Lets the Story Guide pick a map or scenery picture file from the computer for the Table screen. */
    fun pickTablePicture()
    /** Adds pictures to this game for the Table: picture files, or every page of a PDF (named "img 1", "img 2"... or as asked). */
    fun addTablePictures() {}
    /** A small copy of a game picture, to preview it before it goes to the Table. */
    fun previewOf(key: String): androidx.compose.ui.graphics.ImageBitmap? = null
    /** Shows the Map panel (fog of war, party marker, the Table's zoom). */
    fun openMapEditor()
    /** Puts a map on the Table as a map, and opens it in the Map panel. */
    fun showMap(key: String, name: String) {}
    /** On: Table changes wait in the preview until sent. Off: they go at once. */
    fun setPreviewFirst(on: Boolean)
    /** The saved games' names. */
    fun games(): List<String>
    /** Asks for a name, makes a new empty game and opens it (the app starts again). */
    fun newGame()
    /** Opens another saved game (the app starts again). */
    fun openGame(name: String)
    /** Sends what waits in the preview to the Table. */
    fun sendTableDraft()
    /** Drops what waits in the preview; the Table keeps what it shows. */
    fun discardTableDraft()
    /** Points out a hero on the Table's map (null: nobody). */
    fun pickHero(heroId: String?) {}
    /** Where a hero is (blank: follow the party's place). */
    fun setHeroLocation(heroId: String, location: String) {}
    /** Moves a hero to another proximity group. */
    fun setHeroGroup(heroId: String, group: Int) {}
    /** Everyone in a hero's proximity group: name and what they are. */
    fun nearby(heroId: String): List<Pair<String, String>> = emptyList()
}

/** The host's Table preview: what the Table would show, its picture, and whether it waits to be sent. */
class TablePreviewState(
    val view: org.tellersforge.screen.game.TableView,
    val picture: androidx.compose.ui.graphics.ImageBitmap?,
    /** The changes waiting to be sent, or null when the preview is what the Table shows now. */
    val draft: TableShow?,
    val previewFirst: Boolean,
    /** The picture shown over the map. */
    val overlay: androidx.compose.ui.graphics.ImageBitmap? = null,
    /** The enemies' pictures in the battle windows, by key. */
    val faces: Map<String, androidx.compose.ui.graphics.ImageBitmap> = emptyMap(),
)

/**
 * The Story Guide's screen: joining and seats on the left, requests and heroes on
 * the right. The Story Guide sees everything; nothing here goes to the Table screen.
 */
@Composable
fun HostScreen(
    status: HostStatus,
    card: GameCard,
    paused: Boolean,
    seats: List<Seat>,
    game: GameSave,
    encounters: List<Encounter>,
    reminders: List<String>,
    actions: HostActions,
    combatActions: CombatActions,
    story: StoryPack? = null,
    storyMessage: String? = null,
    /** The AI helper panel, shown as a third column. */
    aiPanel: (@Composable () -> Unit)? = null,
    /** The AI helper's current scene, offered as the Table screen's place. */
    sceneName: String? = null,
    /** When each seat's device last talked to the host. */
    seen: Map<String, Long> = emptyMap(),
    /** The Table preview, or null before the host has one. */
    preview: TablePreviewState? = null,
    /** Where each panel sits (View menu): column, hidden, or in a window of its own. */
    layout: PanelLayout = PanelLayout(),
    onLayout: (PanelLayout) -> Unit = {},
    /** The hero pointed out on the Table's map, if any. */
    pickedHero: String? = null,
    /** Where the party is (the AI helper's scene, else the Table's place): heroes' Location fills in from it. */
    partyPlace: String? = null,
    /** A note under the pointed-out hero, when showing them had to guess where the party is. */
    pointNote: String? = null,
    /** The Map panel: the map with its controls on it. */
    mapPanel: (@Composable () -> Unit)? = null,
    /** The quest notes, shown at the top of the action window with the fights. */
    questPanel: (@Composable () -> Unit)? = null,
) {
    // The look: the Story Guide's pick for this game, else the story's Skin line.
    val skin = game.skin ?: story?.skin ?: SkinId.Plain
    SkinProvider(skin) {
        SkinWall(Modifier.fillMaxSize()) {
            Column(Modifier.fillMaxSize()) {
                SkinHeader("Teller's Forge Story Guide", when (status) { is HostStatus.Hosting -> status.gameName; is HostStatus.Problem -> status.gameName })
                val gap = if (skin == SkinId.Plain) 16.dp else 22.dp
                // Columns that fit the window: the side columns give up width first, and the middle
                // never gets narrower than MIN_MAIN (below that, the whole row scrolls sideways).
                // What each panel holds; the View menu says where it goes.
                val body: @Composable (PanelId) -> Unit = { id ->
                    when (id) {
                        PanelId.Join -> { JoinPanel(status, card, paused, actions); Divider(); SeatPanel(seats, game.heroes, seen, actions) }
                        PanelId.Table -> TablePanel(game.tableShow, seats.any { it.table }, story?.pictures.orEmpty(), sceneName, preview, actions)
                        PanelId.Story -> StoryPanel(story, storyMessage, game.heroes, skin, game.skin != null, card.name, actions)
                        PanelId.Fight -> { questPanel?.invoke(); RequestPanel(game, actions); CombatPanel(game, encounters, reminders, combatActions) }
                        PanelId.Heroes -> {
                            Title("Heroes")
                            if (game.heroes.isEmpty()) Small("No heroes yet.", Look.Muted)
                            game.heroes.forEach { HeroCard(it, actions, picked = it.id == pickedHero, partyPlace = partyPlace ?: game.tableShow.place, note = if (it.id == pickedHero) pointNote else null) }
                            Small("${AppInfo.NAME} · version ${AppInfo.VERSION}", Look.Muted)
                        }
                        PanelId.Ai -> aiPanel?.invoke()
                        PanelId.Map -> mapPanel?.invoke()
                    }
                }
                val has: (PanelId) -> Boolean = { (it != PanelId.Ai || aiPanel != null) && (it != PanelId.Map || mapPanel != null) }
                BoxWithConstraints(Modifier.fillMaxSize()) {
                    val cols = (0 until PanelLayout.COLUMNS).map { c -> layout.inColumn(c).filter(has) }
                    val used = cols.indices.filter { cols[it].isNotEmpty() }
                    // The middle column takes the spare width; with no middle, the right-most one does.
                    val wide = if (1 in used) 1 else used.lastOrNull() ?: 1
                    val sideW = listOf(
                        ((maxWidth - gap * 4) * 0.26f).coerceIn(250.dp, 320.dp),
                        0.dp,
                        ((maxWidth - gap * 4) * 0.28f).coerceIn(300.dp, 360.dp),
                    )
                    val fixed = used.filter { it != wide }.fold(0.dp) { a, c -> a + sideW[c] }
                    val need = fixed + MIN_MAIN + gap * (used.size + 1)
                    // Below the narrowest useful width the whole row scrolls sideways.
                    val narrow = need > maxWidth
                    Row(
                        Modifier.then(if (narrow) Modifier.horizontalScroll(rememberScrollState()) else Modifier)
                            .width(if (narrow) need else maxWidth).fillMaxHeight().padding(gap),
                        horizontalArrangement = Arrangement.spacedBy(gap),
                    ) {
                        used.forEach { c ->
                            BoxWithConstraints((if (c == wide) Modifier.weight(1f) else Modifier.width(sideW[c])).fillMaxHeight()) {
                                val ids = cols[c]
                                val total = ids.fold(0.dp) { a, id -> a + minHeight(id) } + gap * (ids.size - 1)
                                if (total <= maxHeight) {
                                    // They fit: share the height, each in proportion to what it needs.
                                    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(gap)) {
                                        ids.forEach { id -> Panel(id.key, Modifier.fillMaxWidth().weight(minHeight(id).value)) { WindowButton(false) { onLayout(layout.setPopped(id, true)) }; body(id) } }
                                    }
                                } else {
                                    // A crowded column: each panel keeps a usable height (the join panel its whole
                                    // QR code), and the column scrolls as a whole page.
                                    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(gap)) {
                                        ids.forEach { id -> Panel(id.key, Modifier.fillMaxWidth().height(minHeight(id))) { WindowButton(false) { onLayout(layout.setPopped(id, true)) }; body(id) } }
                                    }
                                }
                            }
                        }
                        if (used.isEmpty()) Small("Every panel is hidden or in its own window. Show them again from the View menu.", Look.Text)
                    }
                }
                // Panels popped out into windows of their own (they can sit on a second screen).
                layout.windows().filter(has).forEach { id ->
                    androidx.compose.ui.window.Window(
                        onCloseRequest = { onLayout(layout.setPopped(id, false)) },
                        title = "${id.label} · ${AppInfo.NAME}",
                        state = androidx.compose.ui.window.rememberWindowState(width = if (id == PanelId.Map) 1100.dp else 520.dp, height = if (id == PanelId.Map) 860.dp else 760.dp),
                    ) {
                        SkinProvider(skin) {
                            SkinWall(Modifier.fillMaxSize()) {
                                Panel(id.key, Modifier.fillMaxSize().padding(gap)) { WindowButton(true) { onLayout(layout.setPopped(id, false)) }; body(id) }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun JoinPanel(status: HostStatus, card: GameCard, paused: Boolean, actions: HostActions) {
    var copied by remember(card.joinKey) { mutableStateOf(false) }
    when (status) {
        is HostStatus.Hosting -> {
            val joinText = JoinLink.of(card, status.address, status.port).toWebText()
            Title(status.gameName)
            if (paused) StatusLine(Look.Accent, "Hosting paused", on = false) else StatusLine(Look.Live, "Hosting on your WiFi")
            Button(if (paused) "Resume hosting" else "Pause hosting") { actions.setPaused(!paused) }
            QrPicture(joinText)
            Small("Players: scan this with the phone's camera (opens the browser) or the Teller's Forge app.", Look.Text)
            Small("Address: ${status.address}:${status.port}", Look.Muted)
            Button(if (copied) "Join link copied" else "Copy join link") {
                actions.copyJoinLink(joinText)
                copied = true
            }
            Button("Make a new join code") { actions.newJoinCode() }
            Small("A new code stops the old one from working. Phones that already have a seat keep it.", Look.Muted)
        }
        is HostStatus.Problem -> {
            Title(status.gameName)
            StatusLine(Look.Accent, "Not hosting", on = false)
            Small(status.message, Look.Text)
            Small("The Story Guide screen still works on its own.", Look.Muted)
        }
    }
}

/** Every phone with a seat. Click "Hero:" to give that seat the next hero (or none). */
/** Which story is open, its licence and credits, and a button to open another story zip. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StoryPanel(story: StoryPack?, message: String?, heroes: List<Hero>, skin: SkinId, picked: Boolean, gameName: String, actions: HostActions) {
    Title("Game")
    Small(gameName, Look.Text)
    Small("New, open, save and clear games in the Games menu at the top.", Look.Muted)
    Title("Story")
    if (story == null) {
        Small("No story open.", Look.Muted)
    } else {
        Small(story.name, Look.Text)
        Small("${story.heroes.size} heroes · ${story.creatures.size} creatures · ${story.encounters.size} encounters", Look.Muted)
        Small("Dice: ${story.dice.label}" + if (story.dice == DiceSystem.D100) " (the d100 rules aren't finished yet; numbers are tracked the same way)" else "", Look.Muted)
        Small("Licence: ${story.licence}", Look.Muted)
        Small("Credits: ${story.credits}", Look.Muted)
        val missing = story.heroesMissingFrom(heroes).size
        if (missing > 0) Button("Add the story's heroes ($missing)") { actions.addStoryHeroes() }
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Button("Open story zip…") { actions.openStory() }
        Button("Prep from a book…") { actions.prepFromBook() }
        Button("Open prep zip…") { actions.openPrepFile() }
        Button("Paste prep result") { actions.pastePrepResult() }
    }
    Small("Prep from a book: pick the book (PDF or Word) and any extra maps. Maps and pictures printed in the book are cut out for you when you paste the result. Drag the files from the folder that opens into a big online AI's chat, paste the packet, send, then copy its whole reply and press Paste prep result.", Look.Muted)
    message?.let { Small(it, Look.Accent) }
    // The look: set by the story's Skin line; the Story Guide can switch it for this game.
    Small("Look: ${skin.label} (${skin.era})" + if (picked) ", picked here" else if (story != null) ", from the story" else "", Look.Muted)
    var showAll by remember { mutableStateOf(false) }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Button("‹  Back") { actions.setSkin(skin.previous()) }
        Button("Next look  ›") { actions.setSkin(skin.next()) }
        Button(if (showAll) "Hide the list" else "All looks (${SkinId.entries.size})…") { showAll = !showAll }
        if (picked) Button("Use the story's look") { actions.setSkin(null) }
    }
    // Every look by name: click one to try it (each look paints itself the first time, which takes a moment).
    if (showAll) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            SkinId.entries.forEach { s ->
                SkinButton(if (s == skin) "• ${s.label}" else s.label, small = true) { actions.setSkin(s) }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SeatPanel(seats: List<Seat>, heroes: List<Hero>, seen: Map<String, Long>, actions: HostActions) {
    Heading("Seats")
    if (seats.isEmpty()) Small("No players have joined yet.", Look.Muted)
    // Ticks so "connected" turns into "seen … ago" when a device goes quiet.
    var now by remember { mutableStateOf(System.currentTimeMillis()) }
    androidx.compose.runtime.LaunchedEffect(Unit) {
        while (true) { kotlinx.coroutines.delay(5_000); now = System.currentTimeMillis() }
    }
    seats.sortedBy { it.number }.forEach { seat ->
        val hero = heroes.firstOrNull { it.id == seat.heroId }
        Small("Seat ${seat.number}: ${seat.deviceName}${if (seat.table) " · Table screen" else ""}", Look.Text)
        Small(SeatBook.seenText(seen[seat.seatId], now), if (SeatBook.seenText(seen[seat.seatId], now) == "connected") Look.Live else Look.Muted)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            if (!seat.table) {
                Button("Hero: ${hero?.name ?: "none"}  ›") {
                    // Cycle: none → first hero → second hero → … → none.
                    val ids = listOf<String?>(null) + heroes.map { it.id }
                    actions.giveHero(seat.seatId, ids[(ids.indexOf(seat.heroId) + 1) % ids.size])
                }
            }
            Button(if (seat.table) "Make player screen" else "Make Table screen") { actions.setTable(seat.seatId, !seat.table) }
            Button("Remove") { actions.removeSeat(seat.seatId) }
        }
    }
}

/**
 * What the Table screen shows besides a fight: where the party is, the situation,
 * and a map or scenery picture. Nothing reaches the Table unless it is put here.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TablePanel(onTable: TableShow, hasTable: Boolean, pictures: List<StoryPicture>, sceneName: String?, preview: TablePreviewState?, actions: HostActions) {
    Heading("Table screen")
    if (!hasTable) Small("No Table screen yet: click \"Make Table screen\" on a seat above. You can set this up anyway.", Look.Muted)
    // What the players will see: the draft while one waits, else what the Table shows now.
    val draft = preview?.draft
    val show = (draft ?: onTable).withOverlaySlot()
    if (preview != null) {
        Small(if (draft != null) "Preview: not sent yet" else "On the Table now", if (draft != null) Look.Accent else Look.Muted)
        // Scroll to zoom and drag to move what the Table sees (2026-12-19). It waits in the preview until "Send to Table".
        val tableMap = show.tableMap
        val picture = preview.picture
        TablePreview(
            preview.view, picture, overlay = preview.overlay, faces = preview.faces,
            modifier = if (tableMap == null || picture == null) Modifier else Modifier.previewMapControls(tableMap, picture.width, picture.height) { m ->
                actions.draftOnTable(show.copy(tableMap = m, mapVersion = show.mapVersion + 1))
            },
        )
        if (tableMap != null && picture != null) Small("Scroll on the preview to zoom, drag to move. Send to Table applies it.", Look.Muted)
        if (draft != null) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Button("Send to Table") { actions.sendTableDraft() }
                SmallButton("Discard") { actions.discardTableDraft() }
            }
        }
        SmallButton(if (preview.previewFirst) "Preview first: on" else "Preview first: off (changes go at once)") { actions.setPreviewFirst(!preview.previewFirst) }
    }
    Small("Only what you send reaches the Table, plus the fight's turn order. Heroes' health never shows there.", Look.Muted)
    // The words, typed here and put up with "Show on Table".
    var place by remember(show.place) { mutableStateOf(show.place) }
    var situation by remember(show.situation) { mutableStateOf(show.situation) }
    Small("Place", Look.Muted)
    TextBox(place, 240) { place = it }
    if (sceneName != null && sceneName != place) SmallButton("Use the AI scene: $sceneName") { place = sceneName }
    Small("Situation", Look.Muted)
    TextBox(situation, 240) { situation = it }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Button(if (preview?.previewFirst == true) "Put in preview" else "Show on Table") { actions.showOnTable(show.copy(place = place, situation = situation)) }
        if (show.place.isNotBlank() || show.situation.isNotBlank()) Button("Clear words") { actions.showOnTable(show.copy(place = "", situation = "")) }
    }
    Small("Map on the Table (fog, party marker and zoom are on the Map panel)", Look.Muted)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        pictures.filter { it.isMap }.forEach { p ->
            SmallButton((if (show.tableMap != null && show.mapId == p.key) "▶ " else "") + p.name) { actions.showMap(p.key, p.name) }
        }
    }
    if (show.tableMap != null) SmallButton("Take the map off the Table") {
        actions.showOnTable(show.copy(picture = null, pictureName = "", pictureFile = "", tableMap = null, mapId = ""))
    }
    Small("Picture over the map (fades in; the map stays under it)", Look.Muted)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        // Maps are only ever maps (Danny, 2026-12-11): they are not offered as pictures over the map.
        pictures.filter { !it.isMap }.forEach { p ->
            // Hovering shows the picture first (Danny, 2026-12-14); a click sends it.
            PicturePeek(p.key, actions) {
                SmallButton((if (show.overlay == p.key) "▶ " else "") + p.name) {
                    actions.showOnTable(show.copy(overlay = p.key, overlayName = p.name, overlayFile = ""))
                }
            }
        }
        SmallButton("Pick a picture file…") { actions.pickTablePicture() }
        SmallButton("Add pictures to this game (files or a PDF)…") { actions.addTablePictures() }
        if (show.overlay != null) SmallButton("Fade the picture out") { actions.showOnTable(show.copy(overlay = null, overlayName = "", overlayFile = "")) }
    }
    Small("In a fight, a battle window for each battle group rises from the party's dots on the map.", Look.Muted)
}

/** [content] with a preview of the game picture [key] that shows while the mouse is over it. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun PicturePeek(key: String, actions: HostActions, content: @Composable () -> Unit) {
    androidx.compose.foundation.TooltipArea(
        tooltip = {
            val picture by androidx.compose.runtime.produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, key) {
                value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching { actions.previewOf(key) }.getOrNull() }
            }
            Box(Modifier.background(Color.Black).padding(4.dp)) {
                val p = picture
                if (p == null) Small("Loading the picture…", Look.Muted)
                else androidx.compose.foundation.Image(p, contentDescription = null, modifier = Modifier.sizeIn(maxWidth = 360.dp, maxHeight = 280.dp))
            }
        },
        delayMillis = 300,
        content = content,
    )
}

/** Player changes waiting for Approve or Decline. Nothing sticks until the Story Guide answers. */
@Composable
private fun RequestPanel(game: GameSave, actions: HostActions) {
    if (game.requests.isEmpty() && game.startingHeroes.isEmpty()) return
    Heading("Waiting for you")
    game.startingHeroes.forEach { s ->
        val h = s.hero
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Small("New hero from a player: ${h.name}", Look.Accent)
                SmallButton("Accept") { actions.acceptHero(s.id) }
                SmallButton("Decline") { actions.declineHero(s.id) }
            }
            Small(h.stats.joinToString(" · ") { "${it.name} ${it.full}" }, Look.Text)
            if (h.items.isNotEmpty()) Small(h.items.joinToString(", ") { if (it.count == 1) it.name else "${it.name} ×${it.count}" }, Look.Muted)
        }
    }
    game.requests.forEach { request ->
        val heroName = game.heroes.firstOrNull { it.id == request.heroId }?.name ?: request.heroId
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Small("$heroName asks: ${request.change.describe()}", Look.Accent)
            SmallButton("Approve") { actions.approve(request.id) }
            SmallButton("Decline") { actions.decline(request.id) }
        }
    }
    Divider()
}

/** One hero's sheet with − and + beside each number. Double-click a number to restore its full total. */
@OptIn(ExperimentalFoundationApi::class, ExperimentalLayoutApi::class)
@Composable
private fun HeroCard(hero: Hero, actions: HostActions, picked: Boolean = false, partyPlace: String = "", note: String? = null) {
    val rows = hero.stats.map { stat ->
        SheetRow(
            stat.name, "${stat.current} / ${stat.full}", highlight = stat.current < stat.full,
            onDoubleClick = { actions.change(hero.id, Change.RestoreStat(stat.name)) },
            keys = listOf("−" to { actions.change(hero.id, Change.AdjustStat(stat.name, -1)) }, "+" to { actions.change(hero.id, Change.AdjustStat(stat.name, +1)) }),
        )
    } + (if (hero.items.isNotEmpty()) listOf(SheetRow("Inventory", header = true)) else emptyList()) + hero.items.map { item ->
        SheetRow(
            item.name, "×${item.count}",
            keys = listOf("−" to { actions.change(hero.id, Change.AdjustItem(item.name, -1)) }, "+" to { actions.change(hero.id, Change.AdjustItem(item.name, +1)) }),
        )
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        var choosing by remember(hero.id) { mutableStateOf(false) }
        SkinSheet(hero.id, hero.name, rows, labelWidth = 110.dp, valueWidth = 76.dp, headerExtra = {
            // Where the hero is: filled in from the party's place unless typed over (Danny, 2026-12-10).
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Small("Location" + if (hero.location.isBlank()) " (auto)" else "", Look.Muted)
                var typed by remember(hero.id, partyPlace, hero.location.isBlank()) { mutableStateOf(hero.location.ifBlank { partyPlace }) }
                TextBox(typed, 170) {
                    typed = it
                    // Typing the party's place, or nothing, goes back to following the party.
                    actions.setHeroLocation(hero.id, if (it.trim() == partyPlace.trim()) "" else it)
                }
                // Apart from the party (their own dot on the map): one click brings them back.
                if (hero.location.isNotBlank() && hero.spot != null) SmallButton("Back with the party") { actions.setHeroLocation(hero.id, "") }
            }
            // The proximity group: 1 unless the party splits up; a fight moves it too.
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Small("Group", Look.Muted)
                // A real drop-down: a box with the number that opens the list of groups under it.
                Box {
                    Box(
                        Modifier.width(72.dp).height(34.dp)
                            .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
                            .background(Look.Panel, RoundedCornerShape(4.dp))
                            .clickable { choosing = !choosing }
                            .padding(horizontal = 10.dp),
                        contentAlignment = Alignment.CenterStart,
                    ) {
                        // Number on the left, arrow pinned right, so a wide digit never pushes the arrow out.
                        BasicText("${hero.group}", style = Look.style(Look.Text, 16.sp, FontWeight.SemiBold))
                        BasicText("▾", Modifier.align(Alignment.CenterEnd), style = Look.style(Look.Text, 16.sp, FontWeight.SemiBold))
                    }
                    if (choosing) androidx.compose.ui.window.Popup(
                        alignment = Alignment.TopStart,
                        offset = androidx.compose.ui.unit.IntOffset(0, with(LocalDensity.current) { 38.dp.roundToPx() }),
                        onDismissRequest = { choosing = false },
                        properties = androidx.compose.ui.window.PopupProperties(focusable = true),
                    ) {
                        Column(
                            Modifier.width(64.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Panel, RoundedCornerShape(4.dp)).padding(vertical = 4.dp),
                        ) {
                            (1..org.tellersforge.screen.game.Game.MAX_GROUPS).forEach { n ->
                                BasicText(
                                    if (n == hero.group) "• $n" else "   $n",
                                    modifier = Modifier.fillMaxWidth().clickable { actions.setHeroGroup(hero.id, n); choosing = false }.padding(horizontal = 10.dp, vertical = 5.dp),
                                    style = Look.style(if (n == hero.group) Look.Accent else Look.Text, 16.sp, FontWeight.SemiBold),
                                )
                            }
                        }
                    }
                }
            }
        }, side = {
            // Everyone in the same proximity group, beside the stats (Danny, 2026-12-10).
            val near = actions.nearby(hero.id)
            Small("In group ${hero.group}", Look.Muted)
            if (near.isEmpty()) Small("Nobody else", Look.Muted)
            near.forEach { (name, kind) -> Small(if (kind == "hero") name else "$name ($kind)", if (kind == "creature") Look.Accent else Look.Text) }
        })

        // Lights up this hero's dot on the Table's map, with their name and where they are.
        SmallButton(if (picked) "● Shown on the Table map (click to stop)" else "Show on the Table map") { actions.pickHero(if (picked) null else hero.id) }
        // The dots stand where the party marker is: without a map on the Table, or a marker on it, there is nowhere to show them.
        if (picked && note != null) Small(note, Look.Accent)
        HeroCardFoot(hero, actions)
    }
}

@Composable
private fun HeroCardFoot(hero: Hero, actions: HostActions) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Small("Double-click a number to restore it to its full total.", Look.Muted)
        // A new item for the inventory, such as loot. Applies at once; the player gets a notice.
        var newItem by remember(hero.id) { mutableStateOf("") }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            TextBox(newItem, 170) { newItem = it }
            SmallButton("Add item") {
                val name = newItem.trim().take(60)
                if (name.isNotEmpty()) {
                    actions.change(hero.id, Change.AdjustItem(name, 1))
                    newItem = ""
                }
            }
        }
        var confirm by remember(hero.id) { mutableStateOf(false) }
        if (!confirm) {
            SmallButton("Remove hero") { confirm = true }
        } else {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Small("Remove ${hero.name} from the game? Their sheet is gone for good.", Look.Accent)
                SmallButton("Yes, remove") { confirm = false; actions.removeHero(hero.id) }
                SmallButton("Keep") { confirm = false }
            }
        }
    }
}

// Building blocks: they wear the game's skin (shared screens/SkinParts.kt).

@Composable
private fun Panel(key: String, modifier: Modifier, content: @Composable () -> Unit) {
    // The content scrolls inside the painted frame (clipped there), and the skin's decor lies on the
    // content, so it scrolls with it. The content reaches at least the panel's height, so the decor can
    // use the empty page below a short list. The Map panel doesn't scroll: the map shrinks to fit.
    val fits = key == PanelId.Map.key
    val inset = skinPanelInset()
    val density = LocalDensity.current
    var viewH by remember { mutableStateOf(0) }
    Column(
        modifier
            .skinPanel(key)
            .padding(inset)
            .onSizeChanged { viewH = it.height }
            .clipToBounds()
            .then(if (fits) Modifier else Modifier.verticalScroll(rememberScrollState())),
    ) {
        Column(
            (if (fits) Modifier.fillMaxSize() else Modifier.fillMaxWidth().heightIn(min = with(density) { viewH.toDp() }))
                .skinPanelContent(key)
                .padding(max(0.dp, skinPanelPadding() - inset)),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) { content() }
    }
}

@Composable
private fun Divider() = SkinDivider()

/** The least height a panel needs to be usable in a shared column (the join panel: its whole QR code). */
private fun minHeight(id: PanelId) = when (id) {
    PanelId.Join -> 600.dp
    PanelId.Table -> 520.dp
    PanelId.Story -> 380.dp
    PanelId.Fight -> 520.dp
    PanelId.Heroes -> 440.dp
    PanelId.Ai -> 520.dp
    PanelId.Map -> 720.dp
}

/** A small button at a panel's top right: "Own window" pops the panel out (drag it anywhere, even a second screen); "Put back" docks it. */
@Composable
private fun WindowButton(popped: Boolean, onClick: () -> Unit) =
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) { SmallButton(if (popped) "Put back in the main window" else "⧉ Own window", onClick) }

@Composable
private fun Title(text: String) =
    BasicText(text, style = Look.style(Look.Text, 22.sp, FontWeight.SemiBold))

@Composable
private fun Heading(text: String) =
    BasicText(text, style = Look.style(Look.Text, 16.sp, FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color, modifier: Modifier = Modifier) =
    BasicText(text, modifier = modifier, style = Look.style(color, 13.sp))

@Composable
private fun Button(text: String, onClick: () -> Unit) = SkinButton(text, small = false, onClick = onClick)

@Composable
private fun SmallButton(text: String, onClick: () -> Unit) = SkinButton(text, small = true, onClick = onClick)

@Composable
private fun StatusLine(dot: Color, text: String, on: Boolean = true) = SkinStatus(dot, text, on)

/** Draws the QR code: black dots on white, so phone cameras read it easily even in a dark room. */
@Composable
private fun QrPicture(text: String) {
    val grid = remember(text) { QrCode.grid(text) }
    Canvas(Modifier.size(220.dp).background(Color.White)) {
        val cell = size.width / grid.size
        grid.forEachIndexed { y, row ->
            row.forEachIndexed { x, dark ->
                if (dark) drawRect(Color.Black, Offset(x * cell, y * cell), Size(cell + 0.5f, cell + 0.5f))
            }
        }
    }
}

/** The middle column (requests, combat, hero cards) is never squeezed below this. */
private val MIN_MAIN = 460.dp

/**
 * Scroll to zoom and drag to move the map in the Table preview. [mapW] x [mapH] is the painted picture of what the
 * Table sees now; it is fitted (not stretched) into the 1280 x 800 Table screen the preview shows.
 */
@Composable
private fun Modifier.previewMapControls(map: org.tellersforge.screen.game.MapState, mapW: Int, mapH: Int, change: (org.tellersforge.screen.game.MapState) -> Unit): Modifier {
    // A spot in the preview (pixels, in a box [size] big) as a fraction of the painted picture, or null off it.
    fun onPicture(at: Offset, size: androidx.compose.ui.unit.IntSize): Offset {
        val sw = 1280f; val sh = 800f
        val sx = at.x / size.width * sw
        val sy = at.y / size.height * sh
        val k = minOf(sw / mapW, sh / mapH)
        return Offset((sx - (sw - mapW * k) / 2) / (mapW * k), (sy - (sh - mapH * k) / 2) / (mapH * k))
    }
    fun pixelsToPicture(d: Offset, size: androidx.compose.ui.unit.IntSize): Offset {
        val k = minOf(1280f / mapW, 800f / mapH)
        return Offset(d.x / size.width * 1280f / (mapW * k), d.y / size.height * 800f / (mapH * k))
    }
    // The latest map, so a drag adds up its moves without waiting for the preview to catch up.
    val latest = remember { arrayOf(map) }
    latest[0] = map
    return this
        .pointerInput(mapW, mapH) {
            awaitPointerEventScope {
                while (true) {
                    val e = awaitPointerEvent()
                    if (e.type != androidx.compose.ui.input.pointer.PointerEventType.Scroll) continue
                    val c = e.changes.firstOrNull() ?: continue
                    val dy = c.scrollDelta.y
                    if (dy == 0f) continue
                    c.consume()
                    val m = latest[0]
                    val (l, t, w, h) = m.view()
                    val f = onPicture(c.position, size).let { Offset(it.x.coerceIn(0f, 1f), it.y.coerceIn(0f, 1f)) }
                    val px = l + f.x * w
                    val py = t + f.y * h
                    val z = m.zoomedBy(if (dy < 0) 1.3f else 1 / 1.3f)
                    val (_, _, w2, h2) = z.view()
                    // The spot under the mouse stays put.
                    val next = z.centeredOn(px - f.x * w2 + w2 / 2, py - f.y * h2 + h2 / 2)
                    latest[0] = next
                    change(next)
                }
            }
        }
        .pointerInput(mapW, mapH) {
            detectDragGestures { c, drag ->
                c.consume()
                val m = latest[0]
                val (l, t, w, h) = m.view()
                val d = pixelsToPicture(drag, size)
                // Start from where the view really sits (at an edge its center is held in).
                val next = m.centeredOn(l + w / 2 - d.x * w, t + h / 2 - d.y * h)
                latest[0] = next
                change(next)
            }
        }
}
