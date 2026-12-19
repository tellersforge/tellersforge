package org.tellersforge.screen.host

import androidx.compose.foundation.Canvas
import org.tellersforge.screen.ai.Feature
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.toComposeImageBitmap
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.isSecondaryPressed
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.layout.onPlaced
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.LayoutDirection
import java.awt.image.BufferedImage
import org.tellersforge.screen.ai.MapInset
import org.tellersforge.screen.game.FogStroke
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.MapPick
import org.tellersforge.screen.game.MapState
import org.tellersforge.screen.game.MapSpot
import org.tellersforge.screen.game.StoryPicture
import org.tellersforge.screen.screens.DOT_COLOURS
import org.tellersforge.screen.screens.Look

/** Everything the Story Guide can do on the map. */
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
    /** The Story Guide puts a hero here, apart from the party. */
    fun placeHero(heroId: String, x: Float, y: Float) {}
    /** The hero goes back to the party (their dot rejoins the others). */
    fun heroBack(heroId: String) {}
    fun setLive(live: Boolean)
    fun sendToTable()
    fun takeOffTable()
    /** The map's picture, read and ready to paint, or null if it can't be read. */
    fun picture(id: String, key: String, file: String): BufferedImage?
    /** The party sets off to a scene (by id), as the AI helper's Travel does: the road's roll, the marker, the AI's scene. */
    fun travelTo(sceneId: String) {}
    /** The party travels to this spot: to the place there if one is near (with the road's roll), else just to the spot. */
    fun travelHere(x: Float, y: Float) { placeParty(x, y) }
    /** The story's place near this spot on the map open here, if any. */
    fun placeNear(x: Float, y: Float): String? = null
    /** The game's pictures the map's labels near this spot name ("img 17"), nearest first. */
    fun picturesNear(x: Float, y: Float, reach: Float = 0.05f): List<org.tellersforge.screen.game.StoryPicture> = emptyList()
    /** Fades a game picture in over the Table's map. */
    fun showOverTable(picture: org.tellersforge.screen.game.StoryPicture) {}
    /** The map as vectors that stay sharp at any zoom, or null if it isn't a drawn map. */
    fun sharp(pick: MapPick): VectorMap? = null
    /** A small copy of a game picture, for a preview. */
    fun preview(key: String): androidx.compose.ui.graphics.ImageBitmap? = null
}

/** A place the party can travel to from where it is, with its spot on the map shown: drawn as an arrow (Danny, 2026-12-11). */
data class MapWay(val id: String, val name: String, val spot: MapSpot, val onFoot: String = "")

/** What a left drag on an empty part of the map does: move the view (like a web map), or paint the fog. */
private enum class Brush(val label: String) { Off("Move the map"), Uncover("Uncover (paint to show)"), Cover("Cover (paint to hide)") }

/** Brush sizes, as a share of the map's width. */
private val BRUSHES = listOf("Small" to 0.015f, "Medium" to 0.04f, "Large" to 0.09f)

/** What a left drag that started on the party marker or a hero's dot is moving. */
private sealed interface Dragging {
    data object Party : Dragging
    data class OneHero(val id: String) : Dragging
}

/** One line of a menu: an action, or a heading (no action). */
/** One line of a right-click menu. [sub] lines fly out to the side on hover; [preview] shows that picture while the mouse is on the line. */
private data class MenuLine(val text: String, val heading: Boolean = false, val sub: List<MenuLine> = emptyList(), val previewKey: String? = null, val act: (() -> Unit)? = null)

/**
 * The Map panel is the map (Danny, 2026-12-11): it fills the panel, and works like a web
 * map. The mouse wheel zooms, a drag moves the view (right button always; left button when
 * no fog brush is on), a right click opens a menu for that spot. Drag the party marker or a
 * hero's dot to move them. "⚙" opens the settings pop-up; holding "Fog" shows what is still
 * hidden from the players. Picking a map puts it on the Table.
 */
@Composable
fun MapPanel(game: GameSave, pictures: List<StoryPicture>, actions: MapActions, closeUps: List<Pair<MapInset, MapPick>> = emptyList(), places: List<Pair<String, MapSpot>> = emptyList(), ways: List<MapWay> = emptyList(), storyScale: Float = 0f, sheet: org.tellersforge.screen.ai.MapSheet? = null, hasBoat: Boolean = false, additions: List<org.tellersforge.screen.ai.Addition> = emptyList(), mainMap: String? = null, mainCloseUps: Set<String> = emptySet()) = Box(Modifier.fillMaxSize().clipToBounds().background(Color.Black)) {
    val pick = game.mapEdit
    val draft = pick?.let { game.maps[it.id] ?: MapState() }
    // The game's main map (the one prep built, with the close-ups laid in) heads the list (Danny, 2026-12-11).
    // Then its close-ups, then the rest.
    val maps = pictures.filter { it.isMap }.sortedBy { when { it.key == mainMap -> 0; it.name.lowercase() in mainCloseUps -> 1; else -> 2 } }
    // A failed read (say, memory running short for a moment) is tried again a few times, not remembered for good (2026-12-19).
    var readTry by remember(pick) { mutableStateOf(0) }
    val source = pick?.let { p -> remember(p, readTry) { actions.picture(p.id, p.key, p.file) } }
    if (pick != null && source == null && readTry < 3) androidx.compose.runtime.LaunchedEffect(pick, readTry) { kotlinx.coroutines.delay(2000); readTry++ }
    var settings by remember { mutableStateOf(false) }
    var brush by remember { mutableStateOf(Brush.Off) }
    var size by remember { mutableStateOf(BRUSHES[1].second) }
    var holding by remember { mutableStateOf(false) }

    if (pick == null || draft == null || source == null) {
        Column(Modifier.align(Alignment.Center).padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Words(
                when {
                    pick != null && source == null -> "Couldn't read this picture. Try a PNG, JPG, SVG or PDF file."
                    maps.isEmpty() -> "This game has no map yet."
                    else -> "Pick a map: it goes up on the Table with the heroes' dots."
                },
                Look.Text,
            )
            MapChooser(pick, maps, actions, mainMap)
        }
    } else {
        MapView(game, source, draft, brush, size, holding, actions, closeUps, places, storyScale, sheet, hasBoat, additions)
        // A few small controls lie on the map's corners, like a web map's.
        Row(Modifier.align(Alignment.TopStart).padding(8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            MapChooser(pick, maps, actions, mainMap)
            val show = game.tableShow
            val onTable = show.tableMap != null && show.mapId == pick.id
            Chip(
                when {
                    onTable && game.mapLive -> "On the Table · live"
                    onTable -> "On the Table"
                    else -> "Not on the Table"
                },
                if (onTable) Look.Live else Look.Muted,
            )
            if (brush != Brush.Off) Chip("Brush: " + brush.name.lowercase(), Look.Accent) { brush = Brush.Off }
        }
        Row(Modifier.align(Alignment.TopEnd).padding(8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            HoldButton("Hold: see fog") { holding = it }
            Chip("⚙", Look.Text) { settings = !settings }
        }
        if (settings) SettingsPopup(game, draft, brush, { brush = it }, size, { size = it }, actions) { settings = false }
    }
}

/** The map, with zoom and drag like a web map, the party marker and heroes apart from the party on it. */
@Composable
private fun MapView(game: GameSave, source: BufferedImage, draft: MapState, brush: Brush, size: Float, holding: Boolean, actions: MapActions, closeUps: List<Pair<MapInset, MapPick>>, places: List<Pair<String, MapSpot>>, storyScale: Float = 0f, sheet: org.tellersforge.screen.ai.MapSheet? = null, hasBoat: Boolean = false, additions: List<org.tellersforge.screen.ai.Addition> = emptyList()) {
    val pick = game.mapEdit ?: return
    // The view: zoom (1 = the whole map fits) and how far it is moved, in pixels.
    var zoom by remember(pick.id) { mutableStateOf(1f) }
    var pan by remember(pick.id) { mutableStateOf(Offset.Zero) }
    var box by remember { mutableStateOf(IntSize.Zero) }
    // The stroke being painted right now, as x, y fractions; saved when the button comes up.
    var stroke by remember { mutableStateOf(emptyList<Float>()) }
    // Something being dragged, and where it is now (fractions of the map).
    var dragging by remember { mutableStateOf<Dragging?>(null) }
    var dragAt by remember { mutableStateOf<Pair<Float, Float>?>(null) }
    // The right-click menu: where it opens (pixels) and the spot on the map (fractions).
    var menu by remember { mutableStateOf<Pair<Offset, Pair<Float, Float>>?>(null) }
    // Where the mouse is on the map (an arrow runs there from the party, with how far and how long), and a
    // clicked spot asking "Travel here?" (Danny, 2026-12-11).
    var hoverAt by remember { mutableStateOf<Pair<Float, Float>?>(null) }
    // RTS-style controls (Danny, 2026-12-14): click a dot to select it, right-click the map to move it there,
    // click elsewhere to let go, right-click a dot for its options, right-click the map for the map's options.
    var selected by remember(pick.id) { mutableStateOf<Dragging?>(null) }
    var dotMenu by remember { mutableStateOf<Pair<Offset, Dragging>?>(null) }
    // A short note on the map, gone after a few seconds (say, "they can't walk there").
    var notice by remember { mutableStateOf<String?>(null) }
    androidx.compose.runtime.LaunchedEffect(notice) { if (notice != null) { kotlinx.coroutines.delay(3500); notice = null } }
    var showSheet by remember { mutableStateOf(false) }
    // The place pin under the mouse: its name always shows, in front of the others.
    var hoverPlace by remember { mutableStateOf<String?>(null) }

    val shown = if (stroke.isNotEmpty()) draft.withStroke(FogStroke(brush == Brush.Cover, size, stroke)) else draft
    val seeFog = holding || stroke.isNotEmpty()
    val bitmap = remember(source, shown, seeFog) { MapPainter.guide(source, shown, seeFog, maxSide = 2400, withMarker = false).toComposeImageBitmap() }
    // Close-up maps laid into this one (like a GPS map's layers): a box shows where each is; zoom in and it takes over there.
    // Each picture is read only once zooming in comes near its box, away from the screen's thread: reading all of
    // them at once kept the window from opening for minutes (laptop test, 2026-12-11).
    val loadedUps = remember(pick.id) { mutableStateMapOf<String, androidx.compose.ui.graphics.ImageBitmap>() }
    val closeUpPictures = closeUps.map { (inset, p) -> Triple(inset, p, loadedUps[p.key]) }
    // The view zooms in far enough for the smallest close-up to fill it (a town is a few % of a region map).
    val maxZoom = remember(closeUps) { closeUps.minOfOrNull { (b, _) -> minOf(b.w, b.h) }?.let { (1.4f / it).coerceIn(12f, MapState.MAX_ZOOM) } ?: 12f }
    val heroes = game.heroes
    val apart = heroes.withIndex().filter { (_, h) -> h.spot != null && h.spotMap == pick.id && h.location.isNotBlank() }

    // Where the picture sits: fitted to the box, times the zoom, moved by the pan.
    fun scale() = if (box.width == 0) 1f else minOf(box.width / bitmap.width.toFloat(), box.height / bitmap.height.toFloat()) * zoom
    fun topLeft() = Offset((box.width - bitmap.width * scale()) / 2 + pan.x, (box.height - bitmap.height * scale()) / 2 + pan.y)
    fun spot(at: Offset): Pair<Float, Float>? {
        if (box.width == 0) return null
        val tl = topLeft()
        val x = (at.x - tl.x) / (bitmap.width * scale())
        val y = (at.y - tl.y) / (bitmap.height * scale())
        return if (x in 0f..1f && y in 0f..1f) x to y else null
    }
    fun pixel(x: Float, y: Float): Offset { val tl = topLeft(); return Offset(tl.x + x * bitmap.width * scale(), tl.y + y * bitmap.height * scale()) }
    /** What the panel shows now: left, top, width, height, as fractions of the map. */
    fun viewNow(): FloatArray {
        if (box.width == 0) return floatArrayOf(0f, 0f, 1f, 1f)
        val tl = topLeft()
        val w = bitmap.width * scale()
        val h = bitmap.height * scale()
        val l = (-tl.x / w).coerceIn(0f, 1f)
        val t = (-tl.y / h).coerceIn(0f, 1f)
        return floatArrayOf(l, t, ((box.width - tl.x) / w).coerceIn(0f, 1f) - l, ((box.height - tl.y) / h).coerceIn(0f, 1f) - t)
    }
    fun zoomAt(at: Offset, by: Float) {
        val before = topLeft()
        val fx = (at.x - before.x) / (bitmap.width * scale())
        val fy = (at.y - before.y) / (bitmap.height * scale())
        zoom = (zoom * by).coerceIn(1f, maxZoom)
        val s = scale()
        // Keep the spot under the mouse where it was.
        pan = Offset(at.x - fx * bitmap.width * s - (box.width - bitmap.width * s) / 2, at.y - fy * bitmap.height * s - (box.height - bitmap.height * s) / 2)
        if (zoom == 1f) pan = Offset.Zero
    }
    val grab = with(LocalDensity.current) { 16.dp.toPx() }
    // Close-ups the view is coming near (a fifth of the way to taking over): read them in the background.
    val wanted = if (box.width == 0) emptyList() else viewNow().let { v -> closeUps.filter { (b, p) -> p.key !in loadedUps && MapPainter.coverage(v, b, maxZoom) >= 0.1f } }
    androidx.compose.runtime.LaunchedEffect(wanted.map { it.second.key }) {
        for ((_, p) in wanted) {
            val picture = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                runCatching { actions.picture(p.id, p.key, p.file)?.let { MapPainter.guide(it, MapState(fog = false), false, 2000).toComposeImageBitmap() } }.getOrNull()
            }
            if (picture != null) loadedUps[p.key] = picture
        }
    }
    // The view drawn afresh from the map's vectors when zoomed in (2026-12-15), in the background after the view settles.
    var detail by remember(pick.id) { mutableStateOf<Pair<FloatArray, androidx.compose.ui.graphics.ImageBitmap>?>(null) }
    val viewKey = if (box.width == 0 || zoom < 2f) null else viewNow().toList()
    androidx.compose.runtime.LaunchedEffect(viewKey, pick.id, box) {
        val v = viewKey?.toFloatArray() ?: return@LaunchedEffect
        kotlinx.coroutines.delay(150)
        val outW = (v[2] * bitmap.width * scale()).toInt()
        val outH = (v[3] * bitmap.height * scale()).toInt()
        if (outW < 2 || outH < 2 || outW > 6000 || outH > 6000) return@LaunchedEffect
        val img = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
            runCatching {
                val vec = actions.sharp(pick) ?: return@runCatching null
                val out = BufferedImage(outW, outH, BufferedImage.TYPE_INT_RGB)
                val g = out.createGraphics()
                g.color = java.awt.Color.WHITE
                g.fillRect(0, 0, outW, outH)
                g.scale(outW / (v[2] * vec.width).toDouble(), outH / (v[3] * vec.height).toDouble())
                g.translate(-v[0] * vec.width.toDouble(), -v[1] * vec.height.toDouble())
                vec.draw(g)
                g.dispose()
                out.toComposeImageBitmap()
            }.getOrNull()
        }
        if (img != null) detail = v to img
    }
    // What a press at [at] lands on: the party marker or a hero apart from the party.
    fun hit(at: Offset): Dragging? {
        apart.forEach { (_, h) -> val s = h.spot!!; if ((pixel(s.x, s.y) - at).getDistance() <= grab) return Dragging.OneHero(h.id) }
        draft.marker?.let { m -> if ((pixel(m.x, m.y) - at).getDistance() <= grab * 1.3f) return Dragging.Party }
        return null
    }
    // One day on foot as a share of the map's width: the Story Guide's own scale, else the prep's.
    val day = if (draft.dayOnFoot > 0f) draft.dayOnFoot else storyScale
    val aspect = bitmap.height / bitmap.width.toFloat()
    // The way from the party to a spot over the map sheet (Danny, 2026-12-11): roads are quicker, woods, marsh,
    // rough ground and climbs slower; lakes and rivers block walking except at bridges and fords, and a boat
    // can also go on water. Null when the spot can't be reached.
    val grid = remember(sheet, aspect, hasBoat) { org.tellersforge.screen.ai.TravelGrid(sheet ?: org.tellersforge.screen.ai.MapSheet(""), aspect, boat = hasBoat) }
    val ways = remember(grid, draft.marker) { HashMap<Pair<Int, Int>, org.tellersforge.screen.ai.TravelGrid.Way?>() }
    fun routeTo(x: Float, y: Float): org.tellersforge.screen.ai.TravelGrid.Way? {
        val m = draft.marker ?: return null
        val cell = grid.cellOf(x, y)
        val found = ways.getOrPut(cell) { grid.way(m.x, m.y, x, y) } ?: return null
        // The cached way ends at the cell's spot; end it at the mouse itself.
        val pts = found.points.toMutableList().also { it[it.size - 1] = org.tellersforge.screen.ai.WalkRoute.Pt(x, y) }
        return found.copy(points = pts)
    }
    fun walkWords(x: Float, y: Float): String {
        if (draft.marker == null) return ""
        val way = routeTo(x, y) ?: return if (grid.costAt(x, y).isInfinite()) "On the water: they can't walk there" else "Water in the way: they can't get there on foot"
        val slow = way.effort / way.length.coerceAtLeast(0.0001f)
        val ground = when {
            hasBoat && sheet?.water?.isNotEmpty() == true -> ""
            slow < 0.85f -> " (by road)"
            slow > 1.3f -> " (rough going)"
            way.points.size > 2 && sheet?.water?.isNotEmpty() == true -> " (around the water)"
            else -> ""
        }
        val where = " · " + org.tellersforge.screen.ai.GridRef.of(x, y, aspect)
        if (day <= 0f) return "No scale yet: right-click a spot one day's walk from the party and pick \"One day on foot from the party to here\"$where"
        val days = way.days(day)
        // Miles are measured along the way; time follows the ground.
        val miles = org.tellersforge.screen.ai.Walk.miles(way.length / day)
        return "$miles · ${org.tellersforge.screen.ai.Walk.text(days)}$ground$where"
    }

    Box(
        Modifier.fillMaxSize()
            .onSizeChanged { box = it }
            // The wheel zooms around the mouse, like a web map.
            .pointerInput(bitmap.width, bitmap.height, box, draft.marker, places) {
                awaitPointerEventScope {
                    while (true) {
                        val e = awaitPointerEvent()
                        if (e.type == PointerEventType.Move) e.changes.firstOrNull()?.let { c ->
                            if (!c.pressed) {
                                hoverAt = spot(c.position)
                                hoverPlace = places.map { (n, p) -> n to (pixel(p.x, p.y) - c.position).getDistance() }
                                    .filter { it.second <= grab }.minByOrNull { it.second }?.first
                            }
                        }
                        if (e.type == PointerEventType.Exit) hoverAt = null
                        if (e.type == PointerEventType.Scroll) {
                            val c = e.changes.firstOrNull() ?: continue
                            val dy = c.scrollDelta.y
                            if (dy != 0f) zoomAt(c.position, if (dy < 0) 1.3f else 1 / 1.3f)
                            c.consume()
                        }
                    }
                }
            }
            .pointerInput(brush, size, bitmap.width, bitmap.height, box, apart, draft.marker) {
                awaitEachGesture {
                    // Wait for a press of either button (awaitFirstDown only answers the left one).
                    var press = awaitPointerEvent()
                    while (press.type != PointerEventType.Press) press = awaitPointerEvent()
                    val down = press.changes.firstOrNull() ?: return@awaitEachGesture
                    // A press a button on the map already took (say, a note's) isn't a click on the map.
                    if (down.isConsumed) return@awaitEachGesture
                    val right = press.buttons.isSecondaryPressed
                    down.consume()
                    val start = down.position
                    var moved = false
                    val slop = viewConfiguration.touchSlop
                    val what = if (right) null else hit(start)
                    val painting = !right && what == null && brush != Brush.Off && spot(start) != null
                    var points = spot(start)?.let { listOf(it.first, it.second) } ?: emptyList()
                    if (painting) stroke = points
                    if (what != null) { dragging = what; dragAt = spot(start) }
                    var last = start
                    while (true) {
                        val e = awaitPointerEvent()
                        val c = e.changes.firstOrNull() ?: break
                        if (!c.pressed) break
                        c.consume()
                        if ((c.position - start).getDistance() > slop) moved = true
                        when {
                            what != null -> spot(c.position)?.let { dragAt = it }
                            painting -> spot(c.position)?.let { p ->
                                // Keep a point only when the mouse moved a bit, so strokes stay small to save.
                                val dx = p.first - points[points.size - 2]
                                val dy = p.second - points[points.size - 1]
                                if (dx * dx + dy * dy > (size * 0.3f) * (size * 0.3f)) { points = points + listOf(p.first, p.second); stroke = points }
                            }
                            moved -> pan += c.position - last
                        }
                        last = c.position
                    }
                    when {
                        right && !moved -> {
                            val at = spot(start) ?: return@awaitEachGesture
                            val onDot = hit(start)
                            val chosen = selected
                            when {
                                onDot != null -> dotMenu = start to onDot
                                chosen == Dragging.Party -> {
                                    // The party goes there (with the road's roll to a place); not where it can't walk.
                                    val (x, y) = at
                                    if (draft.marker == null || routeTo(x, y) != null || actions.placeNear(x, y) != null) actions.travelHere(x, y)
                                    else notice = walkWords(x, y)
                                }
                                chosen is Dragging.OneHero -> actions.placeHero(chosen.id, at.first, at.second)
                                else -> menu = start to at
                            }
                        }
                        // A click on a dot picks it; a click on the map lets go.
                        !right && what != null && !moved -> { selected = what; dragging = null; dragAt = null }
                        !right && what == null && !painting && !moved -> selected = null
                        what != null -> {
                            dragAt?.let { (x, y) ->
                                when (what) {
                                    Dragging.Party -> actions.placeParty(x, y)
                                    is Dragging.OneHero -> actions.placeHero(what.id, x, y)
                                }
                            }
                            dragging = null; dragAt = null
                        }
                        painting -> {
                            // A single click (one point) uncovers or covers a circle.
                            if (points.size >= 2) actions.update { it.withStroke(FogStroke(brush == Brush.Cover, size, points)) }
                            stroke = emptyList()
                        }
                    }
                }
            },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val tl = topLeft()
            val s = scale()
            // One layer at a time (Danny, 2026-12-11): the close-up that holds most of the view fades in as
            // the bigger map fades out, and takes over alone (not while showing the fog, which it would hide).
            val view = viewNow()
            // The bigger map only fades once the close-up's picture is there to take over (never a black panel).
            val up = if (seeFog) null else MapPainter.closeUpFor(view, closeUpPictures.filter { it.third != null }.map { it.first }, maxZoom)
            val upAlpha = up?.let { ((MapPainter.coverage(view, it, maxZoom) - MapPainter.FADE_FROM) / (MapPainter.SWITCH_AT - MapPainter.FADE_FROM)).coerceIn(0f, 1f) } ?: 0f
            if (upAlpha < 1f) {
                // Only the part of the picture in view is drawn (zoomed far in, the whole would be millions of pixels wide).
                val sx = (view[0] * bitmap.width).toInt().coerceIn(0, bitmap.width - 1)
                val sy = (view[1] * bitmap.height).toInt().coerceIn(0, bitmap.height - 1)
                val sw = kotlin.math.ceil(view[2] * bitmap.width + 1).toInt().coerceIn(1, bitmap.width - sx)
                val sh = kotlin.math.ceil(view[3] * bitmap.height + 1).toInt().coerceIn(1, bitmap.height - sy)
                val a = pixel(sx / bitmap.width.toFloat(), sy / bitmap.height.toFloat())
                val b = pixel((sx + sw) / bitmap.width.toFloat(), (sy + sh) / bitmap.height.toFloat())
                drawImage(bitmap, srcOffset = IntOffset(sx, sy), srcSize = IntSize(sw, sh), dstOffset = IntOffset(a.x.toInt(), a.y.toInt()), dstSize = IntSize((b.x - a.x).toInt().coerceAtLeast(1), (b.y - a.y).toInt().coerceAtLeast(1)), alpha = 1f - upAlpha)
                // Zoomed in, a drawn map is drawn afresh for the view from its vectors, so it stays sharp.
                detail?.let { (v, img) ->
                    if (zoom >= 2f) {
                        val da = pixel(v[0], v[1])
                        val db = pixel(v[0] + v[2], v[1] + v[3])
                        drawImage(img, dstOffset = IntOffset(da.x.toInt(), da.y.toInt()), dstSize = IntSize((db.x - da.x).toInt().coerceAtLeast(1), (db.y - da.y).toInt().coerceAtLeast(1)), alpha = 1f - upAlpha)
                    }
                }
            }
            closeUpPictures.forEach { (box, _, picture) ->
                val a = pixel(box.x, box.y)
                val b = pixel(box.x + box.w, box.y + box.h)
                if (box == up && picture != null && upAlpha > 0f) {
                    drawImage(picture, dstOffset = IntOffset(a.x.toInt(), a.y.toInt()), dstSize = IntSize((b.x - a.x).toInt().coerceAtLeast(1), (b.y - a.y).toInt().coerceAtLeast(1)), alpha = upAlpha)
                }
                // The boxes mark where close-ups are; the one shown alone needs none.
                if (box != up || upAlpha < 1f) drawRect(Color(0xFF4EE0D2), topLeft = a, size = androidx.compose.ui.geometry.Size(b.x - a.x, b.y - a.y), style = Stroke(width = 2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 6f))))
            }
            // The map sheet over the map, to check what prep traced: the grid, then each feature by its type.
            if (showSheet && upAlpha < 1f) {
                val gridInk = Color.White.copy(alpha = 0.35f)
                for (i in 0..10) {
                    drawLine(gridInk, pixel(i / 10f, 0f), pixel(i / 10f, 1f), strokeWidth = 1f)
                    val yy = i / 10f / aspect
                    if (yy <= 1f) drawLine(gridInk, pixel(0f, yy), pixel(1f, yy), strokeWidth = 1f)
                }
                sheet?.features?.forEach { f -> drawFeature(f, ::pixel) }
            }
            // The AI's additions (Danny, 2026-12-11): dotted rings until approved, then solid. Only approved ones reach the Table.
            if (upAlpha < 1f) additions.forEach { a ->
                val c = pixel(a.x, a.y)
                val ok = a.id in draft.approved
                val ink = if (a.tier == 2) Color(0xFFFFB347) else Color(0xFFB0B0B0)
                drawCircle(Color.Black.copy(alpha = 0.5f), 9.dp.toPx(), c, style = Stroke(width = 4.dp.toPx()))
                drawCircle(ink, 9.dp.toPx(), c, style = Stroke(width = 2.dp.toPx(), pathEffect = if (ok) null else PathEffect.dashPathEffect(floatArrayOf(5f, 4f))))
            }
            // The story's places, as the big AI marked them (the Story Guide's view only, never the Table).
            if (upAlpha < 1f) places.forEach { (_, p) ->
                val c = pixel(p.x, p.y)
                drawCircle(Color.Black.copy(alpha = 0.7f), 5.dp.toPx(), c)
                drawCircle(Color(0xFFE8E2D0), 3.5f.dp.toPx(), c)
            }
            val r = 9.dp.toPx()
            // An arrow from the party to the mouse (or to the spot asking "Travel here?"), going around water.
            val target = hoverAt.takeIf { selected == Dragging.Party && dragging == null && stroke.isEmpty() }
            draft.marker?.let { m -> target?.let { (tx, ty) ->
                val route = routeTo(tx, ty)
                val pts = (route?.points ?: listOf(org.tellersforge.screen.ai.WalkRoute.Pt(m.x, m.y), org.tellersforge.screen.ai.WalkRoute.Pt(tx, ty))).map { pixel(it.x, it.y) }
                val a = pts.first()
                val b = pts.last()
                if ((b - a).getDistance() >= r * 3) {
                    val colour = if (route == null) Color(0xFFE5484D) else Color(0xFFFFE08A)
                    val dash = PathEffect.dashPathEffect(floatArrayOf(14f, 8f))
                    pts.zipWithNext().forEachIndexed { i, (p, q) ->
                        val pq = q - p
                        val l = pq.getDistance()
                        val start = if (i == 0 && l > r * 1.8f) p + pq * (r * 1.8f / l) else p
                        drawLine(Color.Black.copy(alpha = 0.6f), start, q, strokeWidth = 6.dp.toPx(), pathEffect = dash)
                        drawLine(colour, start, q, strokeWidth = 3.dp.toPx(), pathEffect = dash)
                    }
                    val last = pts[pts.size - 2]
                    val lv = b - last
                    val ll = lv.getDistance().coerceAtLeast(1f)
                    val u = Offset(lv.x / ll, lv.y / ll)
                    val side = Offset(-u.y, u.x)
                    val head = r * 1.3f
                    val path = androidx.compose.ui.graphics.Path().apply {
                        moveTo(b.x, b.y)
                        lineTo(b.x - u.x * head * 1.6f + side.x * head, b.y - u.y * head * 1.6f + side.y * head)
                        lineTo(b.x - u.x * head * 1.6f - side.x * head, b.y - u.y * head * 1.6f - side.y * head)
                        close()
                    }
                    drawPath(path, Color.Black.copy(alpha = 0.7f), style = Stroke(width = 3.dp.toPx()))
                    drawPath(path, colour)
                }
            } }
            // Heroes apart from the party, each in their own colour (the same as on the Table).
            apart.forEach { (i, h) ->
                val at = if (dragging == Dragging.OneHero(h.id)) dragAt else h.spot!!.let { it.x to it.y }
                at?.let { (x, y) ->
                    val c = pixel(x, y)
                    drawCircle(Color.Black.copy(alpha = 0.8f), r * 1.3f, c)
                    drawCircle(DOT_COLOURS[i % DOT_COLOURS.size], r, c)
                }
            }
            // The party marker, drawn over the map at the same size at every zoom (Danny, 2026-12-11),
            // and over a close-up too; while it is dragged it follows the mouse.
            (if (dragging == Dragging.Party) dragAt else draft.marker?.let { it.x to it.y })?.let { (x, y) ->
                val c = pixel(x, y)
                drawCircle(Color.Black.copy(alpha = 0.8f), r * 1.4f, c, style = Stroke(width = 5.dp.toPx()))
                drawCircle(Color(0xFFF2C14E), r * 1.4f, c, style = Stroke(width = 3.dp.toPx()))
                drawCircle(Color.Black.copy(alpha = 0.8f), r * 0.6f, c)
                drawCircle(Color(0xFFF2C14E), r * 0.5f, c)
            }
            // The selected dot: a white ring around it.
            when (val sel = selected) {
                Dragging.Party -> draft.marker?.let { pixel(it.x, it.y) }
                is Dragging.OneHero -> apart.firstOrNull { it.value.id == sel.id }?.value?.spot?.let { pixel(it.x, it.y) }
                null -> null
            }?.let { c ->
                drawCircle(Color.Black.copy(alpha = 0.8f), r * 2.1f, c, style = Stroke(width = 5.dp.toPx()))
                drawCircle(Color.White, r * 2.1f, c, style = Stroke(width = 2.5f.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 5f))))
            }
        }
        // Each close-up's name at its box's corner.
        closeUpPictures.forEach { (box, p, _) ->
            val a = pixel(box.x, box.y)
            val d = LocalDensity.current
            // Zoomed far out the boxes are specks and their names would pile up: a name shows once its box has room.
            val wide = pixel(box.x + box.w, box.y).x - a.x
            if (a.x >= 0 && a.y >= 0 && wide >= with(d) { 60.dp.toPx() }) Box(
                Modifier.padding(start = with(d) { a.x.toDp() }, top = with(d) { a.y.toDp() })
                    .background(Color(0xCC0E3B38), RoundedCornerShape(3.dp)).padding(horizontal = 5.dp, vertical = 1.dp),
            ) { Words("Close-up: " + p.name, Color.White) }
        }
        // The places' names, once zoomed in enough to have room for them. Names never sit on top of each other
        // (Danny, 2026-12-11): each tries the right, left, above and below of its pin, and one with no free
        // spot waits until zooming in makes room. The name under the mouse always shows, in front.
        run {
            val d = LocalDensity.current
            val charW = with(d) { 6.6.dp.toPx() }
            val lineH = with(d) { 17.dp.toPx() }
            val shown = places.filter { (n, p) -> val at = pixel(p.x, p.y); at.x >= 0 && at.y >= 0 && at.x < box.width && at.y < box.height && (zoom >= 2f || n == hoverPlace) }
            val laid = LabelLayout.lay(shown.map { (n, p) -> val at = pixel(p.x, p.y); Triple(n, LabelLayout.Pt(at.x, at.y), n.length * charW + 10f) }, lineH, box.width.toFloat(), box.height.toFloat(), first = hoverPlace)
            laid.sortedBy { it.first == hoverPlace }.forEach { (name, at) ->
                val lit = name == hoverPlace
                Box(
                    Modifier.padding(start = with(d) { at.x.toDp() }.coerceAtLeast(0.dp), top = with(d) { at.y.toDp() }.coerceAtLeast(0.dp))
                        .background(Color.Black.copy(alpha = if (lit) 0.9f else 0.55f), RoundedCornerShape(3.dp)).padding(horizontal = 4.dp, vertical = 1.dp),
                ) { Words(name, if (lit) Color(0xFFFFE08A) else Color(0xFFE8E2D0), bold = lit) }
            }
        }
        // The names of the heroes apart from the party, beside their dots.
        apart.forEach { (_, h) ->
            val s = h.spot!!
            val p = pixel(s.x, s.y)
            val d = LocalDensity.current
            Box(
                Modifier.padding(start = with(d) { (p.x + grab).toDp() }.coerceAtLeast(0.dp), top = with(d) { (p.y - grab).toDp() }.coerceAtLeast(0.dp))
                    .background(Color.Black.copy(alpha = 0.65f), RoundedCornerShape(4.dp)).padding(horizontal = 6.dp, vertical = 2.dp),
            ) { Words(h.name, Color.White) }
        }
        // Beside the arrow: how far, and how long on foot.
        hoverAt.takeIf { selected == Dragging.Party && dragging == null && stroke.isEmpty() && menu == null }?.let { (tx, ty) ->
            val m = draft.marker
            val at = pixel(tx, ty)
            val d = LocalDensity.current
            if (m != null && (pixel(m.x, m.y) - at).getDistance() >= with(d) { 27.dp.toPx() } && at.x >= 0 && at.y >= 0) Box(
                Modifier.padding(start = with(d) { (at.x + 14).toDp() }, top = with(d) { (at.y + 8).toDp() })
                    .widthIn(max = 280.dp)
                    .background(Color.Black.copy(alpha = 0.82f), RoundedCornerShape(4.dp)).padding(horizontal = 6.dp, vertical = 3.dp),
            ) {
                val near = actions.placeNear(tx, ty)
                Words((if (near != null) "$near · " else "") + walkWords(tx, ty), Color(0xFFFFE08A), bold = near != null)
            }
        }
        // Help along the bottom, small; drawn here so the right-click menus lie over it.
        Box(Modifier.align(Alignment.BottomStart).padding(8.dp).background(Color.Black.copy(alpha = 0.6f), RoundedCornerShape(4.dp)).padding(horizontal = 8.dp, vertical = 3.dp)) {
            Words("Click the party or a hero to select · right-click the map to move them there · click the map to let go · right-click a dot for its options, the map for the map's · drag: move the map · wheel: zoom", Color(0xFFDDDDDD))
        }
        notice?.let { n ->
            Box(Modifier.fillMaxSize().padding(top = 12.dp), contentAlignment = Alignment.TopCenter) {
                Box(Modifier.background(Color(0xEE1A1A1A), RoundedCornerShape(6.dp)).border(1.dp, Color(0xFFF2C14E), RoundedCornerShape(6.dp)).padding(horizontal = 12.dp, vertical = 8.dp)) {
                    Words(n, Color(0xFFFFE08A))
                }
            }
        }
        dotMenu?.let { (at, dot) ->
            val hero = (dot as? Dragging.OneHero)?.let { d -> heroes.firstOrNull { it.id == d.id } }
            val lines = buildList {
                add(MenuLine(hero?.name ?: "The party", heading = true))
                if (selected == dot) add(MenuLine("Let go (deselect)") { selected = null })
                else add(MenuLine("Select (then right-click the map to move)") { selected = dot })
                if (hero != null) add(MenuLine("Back with the party") { actions.heroBack(hero.id); if (selected == dot) selected = null })
                else draft.marker?.let { m ->
                    add(MenuLine("Uncover around the party") { actions.update { it.uncoverAround(m.x, m.y, 0.06f) } })
                    add(MenuLine("Center the Table on the party") { actions.update { it.centeredOn(m.x, m.y) } })
                }
            }
            ContextMenu(at, onClose = { dotMenu = null }, lines = lines)
        }
        menu?.let { (at, where) ->
            val inside = closeUps.filter { (b, _) -> where.first in b.x..(b.x + b.w) && where.second in b.y..(b.y + b.h) }
            val m = draft.marker
            val scaleLine = (if (m == null) emptyList() else listOf(MenuLine("One day on foot from the party to here") {
                // The effort of the way there (its length weighted by the ground) is one day.
                val d = routeTo(where.first, where.second)?.effort ?: run {
                    val dx = where.first - m.x
                    val dy = (where.second - m.y) * aspect
                    kotlin.math.sqrt(dx * dx + dy * dy)
                }
                if (d > 0f) actions.update { it.copy(dayOnFoot = d) }
            })) + MenuLine(if (showSheet) "Hide the map sheet" else "Show the map sheet (grid, water, roads, ground)") { showSheet = !showSheet }
            // An addition near the click: approve it for the Table, or take it back off.
            val near = additions.filter { a -> (pixel(a.x, a.y) - at).getDistance() <= 14.dp.value * 2f }
            val addLines = near.map { a ->
                if (a.id in draft.approved) MenuLine("Take back off the Table: ${a.what}") { actions.update { it.copy(approved = it.approved - a.id) } }
                else MenuLine("Approve for the Table: ${a.what}" + (if (a.tier == 2) " (needed by the story)" else " (filler)")) { actions.update { it.copy(approved = it.approved + a.id) } }
            }
            // Pictures the labels here name (Danny, 2026-12-14): shown over the Table's map with one click.
            // Reach: a twentieth of the map, or about 90 pixels on screen when zoomed in, whichever is more (Danny, 2026-12-15).
            val reach = maxOf(0.05f, with(LocalDensity.current) { 90.dp.toPx() } / (bitmap.width * scale()))
            val named = actions.picturesNear(where.first, where.second, reach).take(14)
            // One line that flies out to the side (Danny, 2026-12-15); each picture previews while the mouse is on it.
            val picLines = if (named.isEmpty()) emptyList() else listOf(MenuLine("Pictures here (${named.size})",
                sub = named.map { p -> MenuLine(p.name, previewKey = p.key) { actions.showOverTable(p) } }))
            ContextMenu(at, onClose = { menu = null }, peek = { actions.preview(it) }, lines = picLines + addLines + scaleLine + inside.map { (_, p) -> MenuLine("Open the close-up map: ${p.name}") { actions.show(p) } } + spotMenu(game, draft, heroes, where, brush, actions, ::viewNow) { zoomAt(at, it) })
        }
    }
}

/** The right-click menu for one spot on the map. */
private fun spotMenu(game: GameSave, draft: MapState, heroes: List<Hero>, at: Pair<Float, Float>, brush: Brush, actions: MapActions, seen: () -> FloatArray, zoom: (Float) -> Unit): List<MenuLine> {
    val (x, y) = at
    val pick = game.mapEdit
    val show = game.tableShow
    val onTable = pick != null && show.tableMap != null && show.mapId == pick.id
    return buildList {
        add(MenuLine("Put the party here") { actions.placeParty(x, y) })
        // The heroes fold into sub-lists, so the menu stays short (click to open one).
        if (heroes.isNotEmpty()) add(MenuLine("Move a hero here", sub = heroes.map { h -> MenuLine(h.name) { actions.placeHero(h.id, x, y) } }))
        heroes.filter { it.location.isNotBlank() && it.spot != null }.takeIf { it.isNotEmpty() }?.let { away ->
            add(MenuLine("Back with the party", sub = away.map { h -> MenuLine(h.name) { actions.heroBack(h.id) } }))
        }
        add(MenuLine("Fog", heading = true))
        add(MenuLine("   Uncover around here") { actions.update { it.uncoverAround(x, y, 0.06f) } })
        add(MenuLine("   Cover around here") { actions.update { it.withStroke(FogStroke(true, 0.06f, listOf(x, y))) } })
        add(MenuLine("   Undo the last fog change") { actions.update { it.undo() } })
        add(MenuLine("The Table", heading = true))
        // One click (Danny, 2026-12-14): the Table shows the part of the map the Story Guide sees here, at once.
        add(MenuLine("   Show the Table what I see now") {
            val v = seen()
            actions.update { it.showing(v[0], v[1], v[2], v[3]) }
            actions.sendToTable()
        })
        if (!onTable) add(MenuLine("   Put this map on the Table") { actions.sendToTable() })
        else if (!game.mapLive) add(MenuLine("   Update the Table (send the fog as it is now)") { actions.sendToTable() })
        add(MenuLine("   Center the Table here") { actions.update { it.centeredOn(x, y) } })
        add(MenuLine("   Table: zoom in here") { actions.update { it.centeredOn(x, y).zoomedBy(1.5f) } })
        if (show.tableMap != null) add(MenuLine("   Take the map off the Table") { actions.takeOffTable() })
    }
}

/** The settings pop-up (the "⚙" on the map): everything that needs more than a right click. */
@Composable
private fun SettingsPopup(
    game: GameSave, draft: MapState, brush: Brush, setBrush: (Brush) -> Unit, size: Float, setSize: (Float) -> Unit,
    actions: MapActions, onClose: () -> Unit,
) = Popup(alignment = Alignment.TopEnd, offset = IntOffset(-8, with(LocalDensity.current) { 44.dp.roundToPx() }), onDismissRequest = onClose, properties = PopupProperties(focusable = true)) {
    Column(
        Modifier.width(300.dp).heightIn(max = 560.dp).border(1.dp, Look.Frame, RoundedCornerShape(6.dp)).background(Look.Panel, RoundedCornerShape(6.dp))
            .verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Words("Map settings", Look.Text, bold = true)
            Words("✕", Look.Text, Modifier.clickable { onClose() })
        }
        Words("Left drag on the map", Look.Muted)
        Brush.entries.forEach { b -> Option(b.label, brush == b) { setBrush(b) } }
        Words("Brush size", Look.Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { BRUSHES.forEach { (name, s) -> Chip((if (size == s) "▶ " else "") + name, Look.Text) { setSize(s) } } }
        Words("Fog", Look.Muted)
        Option("Uncover the whole map", !draft.fog) { actions.update { it.copy(fog = false) } }
        Option("Cover the whole map again", false) { actions.update { it.copy(fog = true, strokes = emptyList()) } }
        Option("Undo the last fog change", false) { actions.update { it.undo() } }
        Words("The Table", Look.Muted)
        Option("Live: fog changes show on the Table at once", game.mapLive) { actions.setLive(!game.mapLive) }
        Option("Table: zoom in", false) { actions.update { it.zoomedBy(1.5f) } }
        Option("Table: zoom out", false) { actions.update { it.zoomedBy(1 / 1.5f) } }
        Option("Table: whole map", draft.zoom <= 1f) { actions.update { it.copy(zoom = 1f) } }
        if (draft.marker != null) Option("Table: center on the party", false) { actions.update { m -> m.marker?.let { m.centeredOn(it.x, it.y) } ?: m } }
        if (draft.marker != null) Option("Remove the party marker", false) { actions.update { it.copy(marker = null) } }
        Words("Maps", Look.Muted)
        Option("Add a map to this game…", false) { actions.addMap() }
        Option("Open a map file once…", false) { actions.pickFile() }
    }
}

/** The map drop-down at the map's top left: picking a map puts it on the Table. */
@Composable
private fun MapChooser(pick: MapPick?, maps: List<StoryPicture>, actions: MapActions, mainMap: String? = null) = DropMenu(
    pick?.name ?: "Pick a map",
    maps.map { p -> ((if (pick?.id == p.key) "▶ " else "") + p.name + (if (p.key == mainMap) "  (main map)" else "")) to { actions.show(MapPick(p.key, p.name)) } } +
        listOf("Add a map to this game…" to { actions.addMap() }, "Open a map file once…" to { actions.pickFile() }),
)

/** A right-click menu at [at] (pixels in the map): it opens at the pointer, and moves up or left when it would run off the window. */
@Composable
private fun ContextMenu(at: Offset, lines: List<MenuLine>, onClose: () -> Unit, peek: (String) -> androidx.compose.ui.graphics.ImageBitmap? = { null }) {
    // Drawn on the map itself, not in a pop-up window (pop-up windows got no mouse hover on the laptop).
    // Danny, 2026-12-15: a side list opens in its own box beside the menu, left or right; it never reshapes the menu
    // and never covers it. The menu, the side list and its picture preview are placed together in one layout pass.
    var open by remember { mutableStateOf<String?>(null) }
    var openTop by remember { mutableStateOf(0) }
    var hovered by remember { mutableStateOf<String?>(null) }
    val side = lines.firstOrNull { it.sub.isNotEmpty() && it.text == open }
    val gap = with(LocalDensity.current) { 4.dp.roundToPx() }
    Box(Modifier.fillMaxSize()) {
        // A click anywhere else closes the menu.
        Box(Modifier.fillMaxSize().pointerInput(Unit) {
            awaitPointerEventScope { while (true) { val e = awaitPointerEvent(); if (e.type == PointerEventType.Press) { e.changes.forEach { it.consume() }; onClose() } } }
        })
        androidx.compose.ui.layout.Layout(
            modifier = Modifier.fillMaxSize(),
            content = {
                MenuBox(Modifier.widthIn(min = 220.dp, max = 360.dp)) {
                    lines.forEach { line ->
                        val act = line.act
                        val src = remember(line.text) { androidx.compose.foundation.interaction.MutableInteractionSource() }
                        val over by src.collectIsHoveredAsState()
                        when {
                            line.sub.isNotEmpty() -> {
                                val shown = open == line.text
                                var top by remember { mutableStateOf(0) }
                                androidx.compose.runtime.LaunchedEffect(over) { if (over && open != line.text) { open = line.text; openTop = top; hovered = null } }
                                Row(
                                    Modifier.fillMaxWidth().onPlaced { top = it.positionInParent().y.toInt() }
                                        .background(if (shown || over) Look.Field else Color.Transparent).hoverable(src)
                                        .clickable { open = if (shown) null else line.text; openTop = top; hovered = null }
                                        .padding(horizontal = 10.dp, vertical = 5.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    BasicText(line.text, Modifier.weight(1f), style = Look.style(Look.Text, 13.sp))
                                    BasicText("▸", style = Look.style(Look.Text, 13.sp))
                                }
                            }
                            line.heading || act == null -> Words(line.text, Look.Muted, Modifier.padding(start = 10.dp, top = 6.dp, end = 10.dp))
                            else -> {
                                androidx.compose.runtime.LaunchedEffect(over) { if (over) { open = null; hovered = null } }
                                Box(Modifier.background(if (over) Look.Field else Color.Transparent).hoverable(src)) { MenuItem(line.text) { onClose(); act() } }
                            }
                        }
                    }
                }
                if (side != null) MenuBox(Modifier.width(320.dp)) {
                    side.sub.forEach { s ->
                        val act = s.act ?: return@forEach
                        val src = remember(s.text) { androidx.compose.foundation.interaction.MutableInteractionSource() }
                        val over by src.collectIsHoveredAsState()
                        androidx.compose.runtime.LaunchedEffect(over) { if (over) hovered = s.previewKey }
                        Box(Modifier.background(if (over) Look.Field else Color.Transparent).hoverable(src)) { MenuItem(s.text) { onClose(); act() } }
                    }
                }
                val key = hovered
                if (side != null && key != null) {
                    val picture by androidx.compose.runtime.produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, key) {
                        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching { peek(key) }.getOrNull() }
                    }
                    Box(
                        Modifier.fillMaxSize().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Color.Black, RoundedCornerShape(4.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        val p = picture
                        if (p == null) Words("Loading…", Look.Muted)
                        else androidx.compose.foundation.Image(p, contentDescription = null, modifier = Modifier.fillMaxSize().padding(2.dp), contentScale = androidx.compose.ui.layout.ContentScale.Fit)
                    }
                }
            },
        ) { parts, c ->
            val w = c.maxWidth
            val h = c.maxHeight
            val loose = c.copy(minWidth = 0, minHeight = 0)
            val menu = parts[0].measure(loose)
            val list = parts.getOrNull(1)?.measure(loose)
            val picPart = parts.getOrNull(2)
            val sideW = list?.width ?: 0
            // The menu opens at the cursor, moved in only as far as it must to fit.
            var mx = at.x.toInt().coerceAtMost(w - menu.width).coerceAtLeast(0)
            val my = at.y.toInt().coerceAtMost(h - menu.height).coerceAtLeast(0)
            // The side list goes right of the menu, else left; with no room on either side the menu slides over.
            var sx = 0
            if (list != null) {
                when {
                    mx + menu.width + gap + sideW <= w -> sx = mx + menu.width + gap
                    mx - gap - sideW >= 0 -> sx = mx - gap - sideW
                    else -> { mx = (w - menu.width - gap - sideW).coerceAtLeast(0); sx = mx + menu.width + gap }
                }
            }
            layout(w, h) {
                menu.place(mx, my)
                if (list != null) {
                    // Level with its line.
                    val ly = (my + openTop).coerceAtMost(h - list.height).coerceAtLeast(0)
                    list.place(sx, ly)
                    // The preview never covers the list or the menu (Danny, 2026-12-15): it takes the biggest free
                    // space beside them (under or over the list, or to either side) and shrinks to fit there.
                    picPart?.let { part ->
                        val pw = 320.dp.roundToPx()
                        val ph = 220.dp.roundToPx()
                        val left = minOf(mx, sx)
                        val right = maxOf(mx + menu.width, sx + list.width)
                        val below = ly + list.height + gap
                        // Free spaces: x, y, width, height.
                        val spaces = listOf(
                            intArrayOf(sx, below, list.width, h - below),
                            intArrayOf(sx, 0, list.width, ly - gap),
                            intArrayOf(0, 0, left - gap, h),
                            intArrayOf(right + gap, 0, w - right - gap, h),
                        )
                        // How big the picture box can be in each, keeping its shape.
                        fun fit(f: IntArray): Pair<Int, Int> {
                            if (f[2] <= 0 || f[3] <= 0) return 0 to 0
                            val k = minOf(1f, f[2].toFloat() / pw, f[3].toFloat() / ph)
                            return (pw * k).toInt() to (ph * k).toInt()
                        }
                        val best = spaces.maxByOrNull { fit(it).first }!!
                        val (fw, fh) = fit(best)
                        if (fw >= 80) {
                            val p = part.measure(androidx.compose.ui.unit.Constraints.fixed(fw, fh))
                            // Level with the list when beside it; at the near edge when under or over it.
                            val py = when {
                                best[3] == h -> ly.coerceAtMost(h - fh).coerceAtLeast(0)
                                best[1] == 0 -> best[1] + best[3] - fh
                                else -> best[1]
                            }
                            val px = if (best[0] < left && best[3] == h) best[0] + best[2] - fw else best[0]
                            p.place(px, py)
                        }
                    }
                }
            }
        }
    }
}

/** A menu's framed box: a scrolling column of lines. */
@Composable
private fun MenuBox(modifier: Modifier, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) = Column(
    modifier.heightIn(max = 600.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Panel, RoundedCornerShape(4.dp))
        .verticalScroll(rememberScrollState()).padding(4.dp),
    content = content,
)

/** One clickable line of a menu. */
@Composable
private fun MenuItem(text: String, onClick: () -> Unit) = BasicText(
    text,
    Modifier.fillMaxWidth().clickable { onClick() }.padding(horizontal = 10.dp, vertical = 5.dp),
    style = Look.style(Look.Text, 13.sp),
)

/** A small drop-down: a box with [label] and an arrow that opens [items] under it. */
@Composable
private fun DropMenu(label: String, items: List<Pair<String, () -> Unit>>, modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        Row(
            Modifier.widthIn(max = 380.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Field, RoundedCornerShape(4.dp))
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

/** A small label on the map; clickable when [onClick] is given. */
@Composable
private fun Chip(text: String, color: Color, onClick: (() -> Unit)? = null) = Box(
    Modifier.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Field, RoundedCornerShape(4.dp))
        .then(if (onClick != null) Modifier.clickable { onClick() } else Modifier)
        .padding(horizontal = 10.dp, vertical = 5.dp),
) { Words(text, color) }

/** One line of the settings pop-up: ● when it is on. */
@Composable
private fun Option(text: String, on: Boolean, onClick: () -> Unit) =
    Words((if (on) "● " else "○ ") + text, Look.Text, Modifier.fillMaxWidth().clickable { onClick() }.padding(vertical = 3.dp))

/** A button that is "on" only while the mouse button is held down on it. */
@Composable
private fun HoldButton(text: String, onHold: (Boolean) -> Unit) {
    var down by remember { mutableStateOf(false) }
    Box(
        Modifier.border(1.dp, Look.Accent, RoundedCornerShape(4.dp)).background(if (down) Look.Accent else Look.Field, RoundedCornerShape(4.dp))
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

/** One map-sheet feature in the default look: blue water, green woods, brown relief, black and red roads. */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawFeature(f: org.tellersforge.screen.ai.MapFeature, pixel: (Float, Float) -> Offset) {
    val pts = f.points.map { pixel(it.x, it.y) }
    fun path(close: Boolean) = androidx.compose.ui.graphics.Path().apply {
        moveTo(pts[0].x, pts[0].y); pts.drop(1).forEach { lineTo(it.x, it.y) }; if (close) close()
    }
    when (f.type.shape) {
        Feature.Shape.AREA -> {
            val ink = when (f.type) {
                Feature.LAKE -> Color(0xFF2F7FD0); Feature.WOOD -> Color(0xFF3E9A47); Feature.SCRUB -> Color(0xFF8DB85A)
                Feature.MARSH -> Color(0xFF3AA6A0); Feature.RUGGED -> Color(0xFF9A6B3F); Feature.MOUNTAIN -> Color(0xFF7A5230)
                Feature.SAND -> Color(0xFFD9C27A); Feature.TOWN -> Color(0xFF555555); else -> Color.Gray
            }
            drawPath(path(true), ink.copy(alpha = 0.35f))
            drawPath(path(true), ink, style = Stroke(width = 1.5f * density))
        }
        Feature.Shape.LINE -> {
            val (ink, w) = when (f.type) {
                Feature.RIVER -> Color(0xFF2F7FD0) to 3f; Feature.STREAM -> Color(0xFF2F7FD0) to 1.5f
                Feature.MAIN_ROAD -> Color(0xFFD03A2F) to 3f; Feature.ROAD -> Color.Black to 2.5f; Feature.TRACK -> Color.Black to 1.5f
                Feature.PATH -> Color.Black to 1f; Feature.CLIFF -> Color.Black to 3.5f; Feature.CONTOUR -> Color(0xFF9A6B3F) to 1f
                else -> Color.Gray to 1.5f
            }
            val dash = if (f.type == Feature.TRACK || f.type == Feature.PATH) PathEffect.dashPathEffect(floatArrayOf(8f, 5f)) else null
            if (f.type == Feature.ROAD || f.type == Feature.MAIN_ROAD) drawPath(path(false), Color.White, style = Stroke(width = (w + 2f) * density))
            drawPath(path(false), ink, style = Stroke(width = w * density, pathEffect = dash))
        }
        Feature.Shape.POINT -> {
            val c = pts[0]
            val ink = when (f.type) { Feature.BRIDGE -> Color.Black; Feature.FORD -> Color(0xFF2F7FD0); else -> Color(0xFF7A5230) }
            drawCircle(Color.White, 6f * density, c)
            drawCircle(ink, 4f * density, c)
        }
    }
}
