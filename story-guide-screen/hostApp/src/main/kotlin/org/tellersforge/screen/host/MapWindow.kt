package org.tellersforge.screen.host

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toComposeImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.awt.image.BufferedImage
import org.tellersforge.screen.game.FogStroke
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.MapPick
import org.tellersforge.screen.game.MapState
import org.tellersforge.screen.game.StoryPicture
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.SkinButton
import org.tellersforge.screen.screens.SkinWall

/** Everything the Story Guide can click in the map editor. */
interface MapActions {
    /** Opens a map from the story in the editor (null closes it). */
    fun edit(pick: MapPick?)
    /** Lets the Story Guide pick a map file from the computer for the editor. */
    fun pickFile()
    /** Adds a map picture to this game for good: it joins the story's maps here and in AI prep. */
    fun addMap()
    /** Changes the map in the editor. */
    fun update(change: (MapState) -> MapState)
    /** The Story Guide puts the party marker here (the AI helper's scene follows when a scene is near). */
    fun placeParty(x: Float, y: Float)
    fun setLive(live: Boolean)
    fun sendToTable()
    fun takeOffTable()
    /** The map's picture, read and ready to paint, or null if it can't be read. */
    fun picture(id: String, key: String, file: String): BufferedImage?
}

/** What a click or drag on the map does. */
private enum class MapTool(val label: String) { Uncover("Uncover"), Cover("Cover"), Party("Party marker"), Aim("Aim the Table") }

/** Brush sizes, as a share of the map's width. */
private val BRUSHES = listOf("Small" to 0.015f, "Medium" to 0.04f, "Large" to 0.09f)

/**
 * The map editor, in its own window. The Story Guide sees the whole map, clean;
 * holding "Hold to see fog" (or brushing) shows what is still hidden. Nothing
 * reaches the Table until "Send to Table" (or with Live on). The preview on the
 * right is exactly what the Table shows now.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MapEditor(game: GameSave, pictures: List<StoryPicture>, actions: MapActions) = SkinWall(Modifier.fillMaxSize()) {
    val pick = game.mapEdit
    val draft = pick?.let { game.maps[it.id] ?: MapState() }
    val show = game.tableShow
    val onTable = pick != null && show.tableMap != null && show.mapId == pick.id
    Row(Modifier.fillMaxSize().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        // Left: the map, as big as fits.
        Column(Modifier.weight(1f).fillMaxHeight(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Words("Map:", Look.Muted)
                pictures.filter { it.isMap }.forEach { p ->
                    SkinButton((if (pick?.id == p.key) "▶ " else "") + p.name, small = true) { actions.edit(MapPick(p.key, p.name)) }
                }
                SkinButton("Add a map to this game…", small = true) { actions.addMap() }
                SkinButton("Open a map file once…", small = true) { actions.pickFile() }
            }
            if (pick == null || draft == null) {
                Words("Pick a map above, or add one with \"Add a map to this game…\" (it is then also handed to the big AI in prep). Maps start fully hidden from the players; you uncover them as the party explores.", Look.Muted)
                return@Column
            }
            // The AI's notes on a map it drew: what to check or improve.
            pictures.firstOrNull { it.key == pick.key }?.notes?.takeIf { it.isNotEmpty() }?.let { notes ->
                Words("AI notes on this map: " + notes.joinToString("  •  "), Look.Accent)
            }
            val source = remember(pick) { actions.picture(pick.id, pick.key, pick.file) }
            if (source == null) {
                Words("Couldn't read this picture. Try a PNG, JPG, SVG or PDF file.", Look.Accent)
                return@Column
            }
            MapCanvas(source, draft, actions, Modifier.weight(1f).fillMaxWidth())
        }
        // Right: the tools, the Table's preview, and sending.
        Column(Modifier.width(340.dp).fillMaxHeight().verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Words("Table screen preview", Look.Text, bold = true)
            TablePreview(game, actions)
            if (pick != null && draft != null) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    SkinButton(if (onTable) "Update Table" else "Send to Table") { actions.sendToTable() }
                    if (show.tableMap != null) SkinButton("Take map off Table", small = true) { actions.takeOffTable() }
                }
                Words(
                    when {
                        onTable && game.mapLive -> "Live: every change goes to the Table at once."
                        onTable -> "The Table shows this map as you last sent it."
                        show.tableMap != null -> "The Table shows another map (${show.pictureName})."
                        else -> "This map is not on the Table."
                    },
                    Look.Muted,
                )
                SkinButton(if (game.mapLive) "Live: on" else "Live: off", small = true) { actions.setLive(!game.mapLive) }
                Words("With Live on, changes reach the Table while this map is on it. Off: nothing changes there until you click Update Table.", Look.Muted)
            }
        }
    }
}

/** The map, with the tools above it. Clicks and drags use the picked tool. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun MapCanvas(source: BufferedImage, draft: MapState, actions: MapActions, modifier: Modifier) = Column(modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
    var tool by remember { mutableStateOf(MapTool.Uncover) }
    var brush by remember { mutableStateOf(BRUSHES[1].second) }
    var holding by remember { mutableStateOf(false) }
    // The stroke being drawn right now, as x, y fractions; it is saved when the mouse button comes up.
    var stroke by remember { mutableStateOf(emptyList<Float>()) }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        MapTool.entries.forEach { t -> SkinButton((if (tool == t) "▶ " else "") + t.label, small = true) { tool = t } }
        Words("Brush:", Look.Muted)
        BRUSHES.forEach { (name, size) -> SkinButton((if (brush == size) "▶ " else "") + name, small = true) { brush = size } }
        HoldButton("Hold to see fog") { holding = it }
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        SkinButton("Undo", small = true) { actions.update { it.undo() } }
        SkinButton("Cover all", small = true) { actions.update { it.copy(fog = true, strokes = emptyList()) } }
        SkinButton("Uncover all", small = true) { actions.update { it.copy(fog = false) } }
        Words("Table zoom:", Look.Muted)
        SkinButton("+", small = true) { actions.update { it.zoomedBy(1.5f) } }
        SkinButton("−", small = true) { actions.update { it.zoomedBy(1 / 1.5f) } }
        SkinButton("Whole map", small = true) { actions.update { it.copy(zoom = 1f) } }
        if (draft.marker != null) {
            SkinButton("Aim at party", small = true) { actions.update { m -> m.marker?.let { m.centeredOn(it.x, it.y) } ?: m } }
            SkinButton("Remove marker", small = true) { actions.update { it.copy(marker = null) } }
        }
    }
    Words(
        when (tool) {
            MapTool.Uncover -> "Drag over the map to show those parts to the players."
            MapTool.Cover -> "Drag over the map to hide those parts again."
            MapTool.Party -> "Click where the party is. Near a place from the AI's context map, the AI helper moves the party there too."
            MapTool.Aim -> "Click the spot the Table should center on (zoom in with +). The gold dashes show what the Table sees."
        } + if (!draft.fog) " The whole map is uncovered now." else "",
        Look.Muted,
    )
    // What the Story Guide sees: the map clean, or with the fog while holding the button or drawing a stroke.
    val shown = if (stroke.isNotEmpty()) draft.withStroke(FogStroke(tool == MapTool.Cover, brush, stroke)) else draft
    val seeFog = holding || stroke.isNotEmpty()
    val bitmap = remember(source, shown, seeFog) { MapPainter.guide(source, shown, seeFog).toComposeImageBitmap() }
    var box by remember { mutableStateOf(IntSize.Zero) }
    // A spot in the box, as fractions of the map (null outside the picture).
    fun spot(at: Offset): Pair<Float, Float>? {
        if (box.width == 0 || box.height == 0) return null
        val scale = minOf(box.width / bitmap.width.toFloat(), box.height / bitmap.height.toFloat())
        val w = bitmap.width * scale
        val h = bitmap.height * scale
        val x = (at.x - (box.width - w) / 2) / w
        val y = (at.y - (box.height - h) / 2) / h
        return if (x in -0.02f..1.02f && y in -0.02f..1.02f) x.coerceIn(0f, 1f) to y.coerceIn(0f, 1f) else null
    }
    Box(
        Modifier.weight(1f).fillMaxWidth().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Color.Black)
            .onSizeChanged { box = it }
            .pointerInput(tool, brush, bitmap.width, bitmap.height, box) {
                awaitEachGesture {
                    val down = awaitFirstDown()
                    val start = spot(down.position) ?: return@awaitEachGesture
                    when (tool) {
                        MapTool.Party -> actions.placeParty(start.first, start.second)
                        MapTool.Aim -> actions.update { it.centeredOn(start.first, start.second) }
                        MapTool.Uncover, MapTool.Cover -> {
                            var points = listOf(start.first, start.second)
                            stroke = points
                            while (true) {
                                val event = awaitPointerEvent()
                                val change = event.changes.firstOrNull() ?: break
                                if (!change.pressed) break
                                val p = spot(change.position) ?: continue
                                // Keep a point only when the mouse moved a bit, so strokes stay small to save.
                                val dx = p.first - points[points.size - 2]
                                val dy = p.second - points[points.size - 1]
                                if (dx * dx + dy * dy > (brush * 0.3f) * (brush * 0.3f)) {
                                    points = points + listOf(p.first, p.second)
                                    stroke = points
                                }
                            }
                            // A single click (one point) uncovers or covers a circle.
                            actions.update { it.withStroke(FogStroke(tool == MapTool.Cover, brush, points)) }
                            stroke = emptyList()
                        }
                    }
                }
            },
        contentAlignment = Alignment.Center,
    ) {
        Image(bitmap, contentDescription = "Map", contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
    }
}

/** Exactly what the Table screen shows now: the painted map, a plain picture, or nothing. */
@Composable
private fun TablePreview(game: GameSave, actions: MapActions) {
    val show = game.tableShow
    val map = show.tableMap
    val picture = show.picture
    Box(Modifier.fillMaxWidth().height(240.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Color.Black), contentAlignment = Alignment.Center) {
        when {
            game.combat != null && show.picture != null ->
                Words("A fight is on: the Table shows the enemy in the spotlight. The map comes back when the fight ends.", Look.Muted, Modifier.padding(10.dp))
            map != null && picture != null -> {
                val painted = remember(show.mapVersion, show.mapId) {
                    actions.picture(show.mapId, picture, show.pictureFile)?.let { MapPainter.table(it, map, 700).toComposeImageBitmap() }
                }
                if (painted != null) Image(painted, contentDescription = "Table preview", contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
                else Words("Couldn't read the map on the Table.", Look.Accent)
            }
            show.picture != null -> Words("The Table shows a picture: ${show.pictureName.ifBlank { "untitled" }}", Look.Muted, Modifier.padding(10.dp))
            else -> Words("No map or picture on the Table.", Look.Muted, Modifier.padding(10.dp))
        }
    }
    if (map != null) Words("On the Table: ${show.pictureName}", Look.Text)
}

/** A button that is "on" only while the mouse button is held down on it. */
@Composable
private fun HoldButton(text: String, onHold: (Boolean) -> Unit) {
    var down by remember { mutableStateOf(false) }
    Box(
        Modifier.border(1.dp, Look.Accent, RoundedCornerShape(4.dp)).background(if (down) Look.Accent else Look.Field)
            .pointerInput(Unit) {
                awaitEachGesture {
                    awaitFirstDown()
                    down = true
                    onHold(true)
                    waitForUpOrCancellation()
                    down = false
                    onHold(false)
                }
            }
            .padding(horizontal = 10.dp, vertical = 5.dp),
    ) { Words(text, if (down) Look.Field else Look.Text) }
}

@Composable
private fun Words(text: String, color: Color, modifier: Modifier = Modifier, bold: Boolean = false) =
    BasicText(text, modifier = modifier, style = Look.style(color, 13.sp, if (bold) FontWeight.SemiBold else FontWeight.Normal))
