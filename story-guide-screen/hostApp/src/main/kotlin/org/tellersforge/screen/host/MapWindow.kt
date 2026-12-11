package org.tellersforge.screen.host

import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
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
    /** Picks a map: it opens here and goes up on the Table as a map. */
    fun show(pick: MapPick)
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
 * The Map panel (Danny, 2026-12-11: no separate map window; the controls sit on the
 * map itself). The Story Guide sees the whole map, clean; holding "Hold to see fog"
 * (or brushing) shows what is still hidden. Picking a map here puts it on the Table.
 * The Table screen panel shows exactly what the Table shows.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MapPanel(game: GameSave, pictures: List<StoryPicture>, actions: MapActions) = Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
    val pick = game.mapEdit
    val draft = pick?.let { game.maps[it.id] ?: MapState() }
    val show = game.tableShow
    val onTable = pick != null && show.tableMap != null && show.mapId == pick.id
    // One drop-down for the maps (Danny's games can have a dozen pages), so the map itself keeps the room.
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Words("Map", Look.Text, bold = true)
        DropMenu(
            pick?.name ?: "Pick a map",
            pictures.filter { it.isMap }.map { p -> ((if (pick?.id == p.key) "▶ " else "") + p.name) to { actions.show(MapPick(p.key, p.name)) } } +
                listOf("Add a map to this game…" to { actions.addMap() }, "Open a map file once…" to { actions.pickFile() }),
            Modifier.weight(1f, fill = false),
        )
    }
    if (pick == null || draft == null) {
        Words("Pick a map above: it goes up on the Table with the heroes' dots. Add one with \"Add a map to this game…\" (it is then also handed to the big AI in prep). Maps start hidden from the players; the fog opens where the party goes, and you can uncover more by hand.", Look.Muted)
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
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        if (!onTable) SkinButton("Put this map on the Table", small = true) { actions.sendToTable() }
        else if (!game.mapLive) SkinButton("Update the Table", small = true) { actions.sendToTable() }
        SkinButton(if (game.mapLive) "Live: on" else "Live: off", small = true) { actions.setLive(!game.mapLive) }
        if (show.tableMap != null) SkinButton("Take the map off the Table", small = true) { actions.takeOffTable() }
    }
    // The map takes the rest of the panel and shrinks to fit (the panel doesn't scroll).
    MapCanvas(source, draft, actions, Modifier.weight(1f).fillMaxWidth())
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
    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        MapTool.entries.forEach { t -> SkinButton((if (tool == t) "▶ " else "") + t.label, small = true) { tool = t } }
        BRUSHES.forEach { (name, size) -> SkinButton((if (brush == size) "▶ " else "") + name, small = true) { brush = size } }
        HoldButton("Hold to see fog") { holding = it }
        SkinButton("Undo", small = true) { actions.update { it.undo() } }
        SkinButton("Zoom +", small = true) { actions.update { it.zoomedBy(1.5f) } }
        SkinButton("Zoom −", small = true) { actions.update { it.zoomedBy(1 / 1.5f) } }
        DropMenu(
            "More",
            listOfNotNull(
                "Cover all" to { actions.update { it.copy(fog = true, strokes = emptyList()) } },
                "Uncover all" to { actions.update { it.copy(fog = false) } },
                "Whole map on the Table (no zoom)" to { actions.update { it.copy(zoom = 1f) } },
                draft.marker?.let { "Aim the Table at the party" to { actions.update { m -> m.marker?.let { m.centeredOn(it.x, it.y) } ?: m } } },
                draft.marker?.let { "Remove the party marker" to { actions.update { it.copy(marker = null) } } },
            ),
        )
    }
    Words(
        when (tool) {
            MapTool.Uncover -> "Drag on the map to show parts to the players."
            MapTool.Cover -> "Drag on the map to hide parts again."
            MapTool.Party -> "Click where the party is."
            MapTool.Aim -> "Click where the Table should center (zoom in first)."
        } + if (!draft.fog) " Fog is off for this map." else "",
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
                    // The map sits in a scrolling panel: a brush stroke must not scroll the panel.
                    down.consume()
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
                                change.consume()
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

/** A small drop-down: a box with [label] and an arrow that opens [items] under it. */
@Composable
private fun DropMenu(label: String, items: List<Pair<String, () -> Unit>>, modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        Row(
            Modifier.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Field, RoundedCornerShape(4.dp))
                .clickable { open = !open }.padding(horizontal = 10.dp, vertical = 5.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BasicText(label, Modifier.weight(1f, fill = false), maxLines = 1, overflow = TextOverflow.Ellipsis, style = Look.style(Look.Text, 13.sp))
            BasicText("▾", style = Look.style(Look.Text, 13.sp))
        }
        if (open) Popup(
            alignment = Alignment.TopStart,
            offset = IntOffset(0, with(LocalDensity.current) { 32.dp.roundToPx() }),
            onDismissRequest = { open = false },
            properties = PopupProperties(focusable = true),
        ) {
            Column(
                Modifier.widthIn(min = 200.dp, max = 520.dp).heightIn(max = 420.dp)
                    .border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Panel, RoundedCornerShape(4.dp))
                    .verticalScroll(rememberScrollState()).padding(4.dp),
            ) {
                items.forEach { (text, act) ->
                    BasicText(
                        text,
                        Modifier.fillMaxWidth().clickable { open = false; act() }.padding(horizontal = 10.dp, vertical = 6.dp),
                        style = Look.style(Look.Text, 13.sp),
                    )
                }
            }
        }
    }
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
