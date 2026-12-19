package org.tellersforge.screen.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.skin.EdgePt
import org.tellersforge.screen.skin.Haul
import org.tellersforge.screen.skin.Rand
import org.tellersforge.screen.skin.Raster
import org.tellersforge.screen.skin.Tavern
import org.tellersforge.screen.skin.Wild

/*
 * The skinned building blocks every screen is made of: the wall behind
 * everything, the header bar, panels, lifted sections (the hero card),
 * buttons, rules and status lights. With the plain skin they draw the
 * original black screen. With a textured skin they paint their textures in
 * code (skin/ painters, ported from skins/ in the Teller's Forge project),
 * following Danny's review rules (skins/README.md):
 *  - fine detail is painted at the screen's real pixel size and repainted
 *    when the size or zoom changes, never stretched;
 *  - buttons, panels and screens are each painted at their own size, so
 *    nothing shows a repeating tile;
 *  - emboss light comes from the top left.
 */

/** The game's base seed for every texture, so the screen looks the same each time the app opens. */
private const val SEED = 1207

/** Wears a skin: everything inside draws in its colours, fonts and textures. */
@Composable
fun SkinProvider(skin: SkinId, content: @Composable () -> Unit) {
    val shown = shownSkin(skin)
    CompositionLocalProvider(LocalSkin provides shown, LocalInk provides inkFor(shown)) { content() }
}

/** True inside a Wildlands notebook page: rows draw a faded blue rule under themselves. */
private val LocalRuled = compositionLocalOf { false }

// ---------------------------------------------------------------------------------------
// Painting textures off the screen thread, and keeping them
// ---------------------------------------------------------------------------------------

private object TextureCache {
    private val lock = Mutex()
    private val map = LinkedHashMap<String, ImageBitmap>()
    private const val MAX = 400

    suspend fun get(key: String, paint: () -> Raster): ImageBitmap? {
        lock.withLock { map[key]?.let { return it } }
        val toImage = SkinPlatform.toImage ?: return null
        val img = runCatching { toImage(paint()) }.getOrNull() ?: return null
        lock.withLock {
            map[key] = img
            while (map.size > MAX) map.remove(map.keys.first())
        }
        return img
    }

    /** The same for a picture painted straight into an ImageBitmap (the JavaScript skins). */
    suspend fun getImage(key: String, paint: () -> ImageBitmap?): ImageBitmap? {
        lock.withLock { map[key]?.let { return it } }
        val img = runCatching { paint() }.getOrNull() ?: return null
        lock.withLock {
            map[key] = img
            while (map.size > MAX) map.remove(map.keys.first())
        }
        return img
    }
}

/**
 * One part of a JavaScript skin (wall, header, page, hero, button or status), painted by the
 * skin's own painters for this size in screen pixels (see SkinPlatform.jsPaint). Like [painted],
 * the last picture stays up until the new one is ready.
 */
@Composable
private fun jsPainted(skin: SkinId, role: String, w: Int, h: Int, seed: Int, extra: String = "{}", wait: Boolean = false, scale: Float? = null): ImageBitmap? {
    val dpr = scale ?: LocalDensity.current.density
    val image by produceState<ImageBitmap?>(null, skin, role, w, h, seed, extra, dpr) {
        if (w < 4 || h < 4) return@produceState
        val paint = SkinPlatform.jsPaint ?: return@produceState
        if (wait) delay(180)
        value = withContext(Dispatchers.Default) {
            TextureCache.getImage("js:${skin.folder}:$role:$seed:$extra:$dpr:${w}x$h") { paint(skin.folder, role, w, h, seed, dpr.toDouble(), extra) }
        }
    }
    return image
}

/** How far a JavaScript skin's page and hero pictures reach past the element, for their drop shadow (TFApp.PAD in app-skins.js). */
private const val JS_PAD_DP = 16

/**
 * A texture painted for one size in screen pixels. Painting happens on a
 * background thread; a big texture waits a moment first, so dragging the
 * window edge doesn't repaint on every step. The last picture stays up
 * until the new one is ready.
 */
@Composable
private fun painted(key: String, w: Int, h: Int, wait: Boolean = false, paint: (Int, Int) -> Raster): ImageBitmap? {
    val image by produceState<ImageBitmap?>(null, key, w, h) {
        if (w < 4 || h < 4) return@produceState
        if (wait) delay(180)
        value = withContext(Dispatchers.Default) { TextureCache.get("$key:${w}x$h") { paint(w, h) } }
    }
    return image
}

/** A tile painted once (its size doesn't depend on the element). */
@Composable
private fun tile(key: String, paint: () -> Raster): ImageBitmap? = painted(key, 1000, 1000) { _, _ -> paint() }

/** Draws a tile over the whole area, `tw` x `th` screen pixels per copy, shifted by `off`. */
private fun DrawScope.tiled(img: ImageBitmap?, tw: Float = img?.width?.toFloat() ?: 0f, th: Float = img?.height?.toFloat() ?: 0f, off: Offset = Offset.Zero, alpha: Float = 1f) {
    if (img == null || tw < 1 || th < 1) return
    val sx = -(((off.x % tw) + tw) % tw)
    val sy = -(((off.y % th) + th) % th)
    val dw = ceil(tw).toInt()
    val dh = ceil(th).toInt()
    var y = sy
    while (y < size.height) {
        var x = sx
        while (x < size.width) {
            drawImage(img, srcOffset = IntOffset.Zero, srcSize = IntSize(img.width, img.height),
                dstOffset = IntOffset(x.roundToInt(), y.roundToInt()), dstSize = IntSize(dw, dh), alpha = alpha)
            x += tw
        }
        y += th
    }
}

/** Draws a picture painted for exactly this element. */
private fun DrawScope.whole(img: ImageBitmap?, alpha: Float = 1f) {
    if (img == null) return
    drawImage(img, srcOffset = IntOffset.Zero, srcSize = IntSize(img.width, img.height), dstOffset = IntOffset.Zero,
        dstSize = IntSize(size.width.roundToInt(), size.height.roundToInt()), alpha = alpha)
}

/** CSS "inset box-shadow": a soft dark band just inside every edge. */
private fun DrawScope.insetGlow(color: Color, width: Float) {
    val w = min(width, min(size.width, size.height) / 2)
    drawRect(Brush.verticalGradient(listOf(color, Color.Transparent), 0f, w), Offset.Zero, Size(size.width, w))
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, color), size.height - w, size.height), Offset(0f, size.height - w), Size(size.width, w))
    drawRect(Brush.horizontalGradient(listOf(color, Color.Transparent), 0f, w), Offset.Zero, Size(w, size.height))
    drawRect(Brush.horizontalGradient(listOf(Color.Transparent, color), size.width - w, size.width), Offset(size.width - w, 0f), Size(w, size.height))
}

/** CSS "radial-gradient(ellipse at center, transparent X%, colour 100%)": darker toward the edges. */
private fun DrawScope.edgeVignette(color: Color, from: Float) {
    val r = hypot(size.width / 2, size.height / 2)
    drawRect(Brush.radialGradient(0f to Color.Transparent, from to Color.Transparent, 1f to color, center = center, radius = max(1f, r)))
}

/** A soft round spot of colour (CSS radial-gradient circle, colour to transparent). */
private fun DrawScope.spot(cx: Float, cy: Float, radius: Float, color: Color) {
    drawRect(Brush.radialGradient(listOf(color, Color.Transparent), center = Offset(cx, cy), radius = max(1f, radius)))
}

/** A torn or ripped outline (page px bites, like the previews' clip-paths). */
private class EdgeShape(private val pts: List<EdgePt>) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val d = density.density
        val p = Path()
        pts.forEachIndexed { i, e ->
            val x = (e.fx * size.width + e.dx * d).toFloat()
            val y = (e.fy * size.height + e.dy * d).toFloat()
            if (i == 0) p.moveTo(x, y) else p.lineTo(x, y)
        }
        p.close()
        return Outline.Generic(p)
    }
}

private fun keyOf(text: String): Int = text.fold(17) { a, c -> a * 31 + c.code }

// ---------------------------------------------------------------------------------------
// The wall behind everything
// ---------------------------------------------------------------------------------------

/** The whole-window background: oak table, barn boards, deck mat, or black. Painted at full screen resolution. */
@Composable
fun SkinWall(modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    val skin = LocalSkin.current
    val dpr = LocalDensity.current.density
    var sz by remember { mutableStateOf(IntSize.Zero) }
    // never more than a 4K screen's worth of pixels
    val w = min(3840, sz.width)
    val h = min(2400, sz.height)
    val img = when (skin) {
        SkinId.TavernTable -> painted("oak", w, h, wait = true) { a, b -> Tavern.oakTable(a, b, SEED + 3, Tavern.OakOpt(scale = dpr.toDouble())) }
        SkinId.Wildlands -> painted("barn", w, h, wait = true) { a, b -> Wild.barnBoards(a, b, SEED + 3, dpr.toDouble()) }
        SkinId.DeepHauler -> painted("deck", w, h, wait = true) { a, b -> Haul.deckMat(a, b, SEED + 3, dpr.toDouble()) }
        SkinId.Plain -> null
        // the JavaScript skins' wall comes back already darkened (as in their previews)
        else -> jsPainted(skin, "wall", w, h, SEED + 3, wait = true)
    }
    Box(
        modifier.onSizeChanged { sz = it }
            .background(Look.Background)
            .drawBehind {
                if (img != null && skin.js) {
                    drawImage(img, srcOffset = IntOffset.Zero, srcSize = IntSize(img.width, img.height), dstOffset = IntOffset.Zero, dstSize = IntSize(max(img.width, size.width.roundToInt()), max(img.height, size.height.roundToInt())))
                } else if (img != null) {
                    drawImage(img, srcOffset = IntOffset.Zero, srcSize = IntSize(img.width, img.height), dstOffset = IntOffset.Zero, dstSize = IntSize(max(img.width, size.width.roundToInt()), max(img.height, size.height.roundToInt())))
                    // Danny (2026-12-07): every skin's wall is darkened to half, with a soft shade toward the edges
                    drawRect(Color(0f, 0f, 0f, 0.5f))
                    drawRect(Brush.radialGradient(listOf(Color(0f, 0f, 0f, 0.05f), Color(0f, 0f, 0f, 0.25f)), center = androidx.compose.ui.geometry.Offset(size.width / 2, size.height * 0.4f), radius = max(size.width, size.height) * 0.7f))
                }
            },
        content = content,
    )
}

// ---------------------------------------------------------------------------------------
// Header bar
// ---------------------------------------------------------------------------------------

/**
 * The bar across the top: tooled leather with saddle stitching, a rusted tin
 * awning, or the freighter's beam with worn hazard paint. The plain skin has none.
 */
@Composable
fun SkinHeader(title: String, subtitle: String, modifier: Modifier = Modifier, end: @Composable RowScope.() -> Unit = {}) {
    val skin = LocalSkin.current
    if (skin == SkinId.Plain) return
    jsLook(skin)?.let { j -> return JsHeader(skin, j, title, subtitle, modifier, end) }
    val dpr = LocalDensity.current.density
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val leather = if (skin == SkinId.TavernTable) tile("leather:$dpr") { Tavern.leather((384 * dpr).roundToInt(), SEED + 91) } else null
    // One sheet painted the bar's whole size, never a repeated tile (2026-12-19: the repeat showed).
    val steel = if (skin == SkinId.Wildlands) painted("steel", sz.width, sz.height, wait = true) { a, b -> Wild.corrugated(a, b, SEED + 91, dpr.toDouble()) } else null
    val beam = if (skin == SkinId.DeepHauler) painted("beam", sz.width, sz.height, wait = true) { a, b ->
        Haul.aluminium(a, b, SEED + 61, dpr.toDouble(), base = "#4a5054", dark = "#2c3135", strength = 0.09, screws = false)
    } else null
    val band = (18 * dpr).roundToInt()
    val hazard = if (skin == SkinId.DeepHauler) painted("hazard", sz.width, band, wait = true) { a, b -> Haul.hazard(a, b, SEED + 77, dpr.toDouble()) } else null
    val (titleStyle, subColor) = when (skin) {
        SkinId.TavernTable -> Look.style(Color(0xFFE6C983), 24.sp).copy(fontFamily = SkinFonts.fell) to Color(0xFFCFAE73)
        SkinId.Wildlands -> Look.style(Color(0xFFF1E9D4), 22.sp).copy(fontFamily = SkinFonts.rye) to Color(0xFFF1E9D4)
        else -> Look.style(Color(0xFFE6E2D6), 24.sp).copy(fontFamily = SkinFonts.sairaStencil) to Color(0xFFC9CDD0)
    }
    Row(
        modifier.fillMaxWidth()
            .onSizeChanged { sz = it }
            .shadow(8.dp, RoundedCornerShape(0.dp), clip = false, ambientColor = Color.Black, spotColor = Color.Black)
            .drawBehind {
                when (skin) {
                    SkinId.TavernTable -> {
                        drawRect(Color(0xFF3A1D10))
                        tiled(leather)
                        stitching()
                    }
                    SkinId.Wildlands -> {
                        drawRect(Color(0xFF8E918C))
                        whole(steel)
                        drawRect(Color(0x59000000), Offset(0f, size.height - 2 * dpr), Size(size.width, 2 * dpr))
                    }
                    else -> {
                        drawRect(Color(0xFF3A3F43))
                        whole(beam)
                        val top = size.height - band
                        if (hazard != null) drawImage(hazard, dstOffset = IntOffset(0, top.roundToInt()), dstSize = IntSize(hazard.width, hazard.height))
                        drawRect(Color(0x99000000), Offset(0f, top), Size(size.width, dpr))
                    }
                }
            }
            .padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = if (skin == SkinId.DeepHauler) 30.dp else 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        BasicText(title, style = titleStyle.copy(shadow = androidx.compose.ui.graphics.Shadow(Color(0xCC000000), Offset(0f, 1.5f), 3f)))
        BasicText(subtitle, Modifier.padding(start = 14.dp), style = Look.style(subColor, 14.sp))
        Box(Modifier.weight(1f))
        end()
    }
}

/** A JavaScript skin's bar across the top, painted by its own header painter. */
@Composable
private fun JsHeader(skin: SkinId, j: JsLook, title: String, subtitle: String, modifier: Modifier, end: @Composable RowScope.() -> Unit) {
    val dpr = LocalDensity.current.density
    var sz by remember { mutableStateOf(IntSize.Zero) }
    var titleW by remember { mutableStateOf(0) }
    // a header that leaves the title's place clear (the Tea House beam) is told how wide the title is
    val clear = ((titleW / dpr) + 20 + 40).roundToInt()
    val bar = jsPainted(skin, "header", sz.width, sz.height, SEED + 61, extra = "{clearLeft:$clear}", wait = true)
    val t = j.title
    val titleStyle = TextStyle(
        color = t.color, fontSize = t.size.coerceIn(24f, 30f).sp, fontFamily = SkinFonts.of(t.family), fontWeight = FontWeight(t.weight),
        letterSpacing = t.letterSpacing.toDouble().em(),
        shadow = t.glow?.let { androidx.compose.ui.graphics.Shadow(it.color, Offset(it.dx * dpr, it.dy * dpr), it.blur * dpr) }
            ?: androidx.compose.ui.graphics.Shadow(Color(0x99000000), Offset(0f, 1.5f), 3f),
    )
    Row(
        modifier.fillMaxWidth()
            .onSizeChanged { sz = it }
            .shadow(8.dp, RoundedCornerShape(0.dp), clip = false, ambientColor = Color.Black, spotColor = Color.Black)
            .drawBehind {
                drawRect(j.ink.background)
                whole(bar)
            }
            .padding(start = 20.dp, end = 20.dp, top = j.barTop.dp, bottom = j.barBottom.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        BasicText(if (t.upper) title.uppercase() else title, Modifier.onSizeChanged { titleW = it.width }, style = titleStyle)
        BasicText(subtitle, Modifier.padding(start = 14.dp), style = Look.style(j.subtitle, 14.sp))
        Box(Modifier.weight(1f))
        end()
    }
}

/**
 * Saddle stitching round the leather header (approved by Danny 2026-12-07):
 * holes every 6 px, a straight 2 px stitch on every other interval, round
 * thread (highlight toward the top left, shadow on the far side).
 */
private fun DrawScope.stitching() {
    val d = density
    val o = 6 * d
    val pitch = 6 * d
    val corners = listOf(Offset(o, o), Offset(size.width - o, o), Offset(size.width - o, size.height - o), Offset(o, size.height - o))
    for (c in 0 until 4) {
        val a = corners[c]
        val b = corners[(c + 1) % 4]
        val len = hypot(b.x - a.x, b.y - a.y)
        val m = max(2, (len / pitch).roundToInt())
        fun pt(k: Int) = Offset(a.x + (b.x - a.x) * k / m, a.y + (b.y - a.y) * k / m)
        for (k in 0 until m) {
            val h = pt(k)
            val r = 1.35f * d
            drawCircle(Brush.radialGradient(0f to Color(0xD9000000), 0.65f to Color(0xB30D0603), 1f to Color(0x59C8925A), center = Offset(h.x - 0.1f * r, h.y - 0.2f * r), radius = r * 1.2f), r, h)
            if (k % 2 == 0) {
                val p0 = pt(k)
                val p1 = pt(k + 1)
                val ux = (p1.x - p0.x) / (len / m)
                val uy = (p1.y - p0.y) / (len / m)
                var nx = -uy
                var ny = ux
                if (nx + ny > 0) { nx = -nx; ny = -ny }
                val e = 1.1f * d
                fun seg(off: Float, w: Float, col: Color) = drawLine(
                    col, Offset(p0.x + ux * e + nx * off * d, p0.y + uy * e + ny * off * d), Offset(p1.x - ux * e + nx * off * d, p1.y - uy * e + ny * off * d),
                    strokeWidth = w * d, cap = StrokeCap.Butt, alpha = 0.85f,
                )
                seg(0f, 2f, Color(0xFF47361F))
                seg(-0.65f, 0.7f, Color(0xFF211508))
                seg(0.4f, 0.7f, Color(0xFF655B44))
            }
        }
    }
}

// ---------------------------------------------------------------------------------------
// Panels and lifted sections
// ---------------------------------------------------------------------------------------

/**
 * A panel (one of the screen's columns): parchment with torn edges, a manila
 * card taped to the wall, or a brushed aluminium plate screwed down at the
 * corners. Put scrolling inside it, after this modifier.
 */
@Composable
fun Modifier.skinPanel(key: String): Modifier {
    val skin = LocalSkin.current
    val dpr = LocalDensity.current.density
    val seed = SEED + keyOf(key)
    return when (skin) {
        SkinId.Plain -> this.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Panel, RoundedCornerShape(4.dp))
        SkinId.TavernTable -> this.parchment(seed, big = true, lighter = false, dpr = dpr)
        SkinId.Wildlands -> this.manilaCard(seed, dpr)
        SkinId.DeepHauler -> this.aluPlate(seed, dpr)
        else -> this.jsPage(skin, seed)
    }
}

/** Panel padding per skin (the aluminium plate leaves room for its corner screws). */
@Composable
fun skinPanelPadding() = when (LocalSkin.current) {
    SkinId.Plain -> 16.dp
    SkinId.DeepHauler -> 24.dp
    else -> jsLook(LocalSkin.current)?.pagePad?.dp ?: 20.dp
}

/** The order panels were first seen in, so the decor list can be shared out between them. */
private val panelOrder = mutableMapOf<String, Int>()

/**
 * A JavaScript skin's panel: its page painter at this size, with the drop shadow round it. Until the
 * picture is painted, a plain sheet in the page's colour, so the text is readable at once.
 * The decor lies on the panel's content instead (see [skinPanelContent]), so it scrolls with it.
 */
@Composable
private fun Modifier.jsPage(skin: SkinId, seed: Int): Modifier {
    val dpr = LocalDensity.current.density
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val pad = (JS_PAD_DP * dpr).roundToInt()
    val page = jsPainted(skin, "page", sz.width, sz.height, seed, wait = true)
    val blank = Look.Panel
    return this
        .onSizeChanged { sz = it }
        .drawBehind {
            if (page != null) drawImage(page, dstOffset = IntOffset(-pad, -pad), dstSize = IntSize(page.width, page.height))
            else drawRect(blank)
        }
}

/**
 * How far in from a panel's edge its scrolling content starts: inside the painted frame, so content
 * never runs over or past it (Danny, PC test 2026-12-10). Plain and the Kotlin skins keep 0.
 */
@Composable
fun skinPanelInset(): Dp = if (LocalSkin.current.js) 14.dp else 0.dp

/**
 * Goes on a panel's content, inside its scrolling: a JavaScript skin's decor lying on the page, so it
 * scrolls with the text (Danny's rule: decor scrolls with the content, never fixed behind it). Decor
 * goes only where the content leaves the page empty (Danny's rule: never on text or buttons): the
 * content is drawn into a layer, and once it has stopped changing size, the empty places are read
 * from it. Star Liner's decor is its dead controls, in a strip of their own at the foot, with
 * blinking lamps.
 */
@Composable
fun Modifier.skinPanelContent(key: String): Modifier {
    val skin = LocalSkin.current
    if (!skin.js) return this
    val dpr = LocalDensity.current.density
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val layer = rememberGraphicsLayer()
    val pageNo = remember(key) { panelOrder.getOrPut(key) { panelOrder.size } }
    var free by remember(skin) { mutableStateOf<String?>(null) }
    LaunchedEffect(skin, sz) {
        free = null
        if (sz.width < 60 || sz.height < 60 || SkinPlatform.jsDecor == null) return@LaunchedEffect
        delay(1200)
        val shot = runCatching { layer.toImageBitmap() }.getOrNull() ?: return@LaunchedEffect
        free = withContext(Dispatchers.Default) { occupancy(shot, dpr, pageNo, max(3, panelOrder.size)) }
    }
    val decor by produceState<JsDecor?>(null, skin, sz, free) {
        val f = free ?: return@produceState
        val paint = SkinPlatform.jsDecor ?: return@produceState
        value = withContext(Dispatchers.Default) { runCatching { paint(skin.folder, sz.width, sz.height, SEED, dpr.toDouble(), f) }.getOrNull() }
    }
    // Star Liner's blinking lamps: a clock in seconds, read only while drawing, so only the drawing repeats
    val clock = remember { mutableStateOf(0f) }
    val blinking = decor?.let { it.lit != null && it.blinks.isNotEmpty() } == true
    LaunchedEffect(blinking) {
        if (!blinking) return@LaunchedEffect
        val start = withFrameMillis { it }
        while (true) withFrameMillis { clock.value = (it - start) / 1000f }
    }
    return this
        .onSizeChanged { sz = it }
        .drawWithContent {
            decor?.let { d ->
                if (free != null) {
                    drawImage(d.image, dstOffset = IntOffset.Zero, dstSize = IntSize(d.image.width, d.image.height))
                    val lit = d.lit
                    if (lit != null) {
                        val t = clock.value
                        for (b in d.blinks) {
                            val a = b.lit(t)
                            if (a > 0.01f) drawImage(lit, srcOffset = IntOffset(b.sx, b.sy), srcSize = IntSize(b.w, b.h), dstOffset = IntOffset(b.x, b.y), dstSize = IntSize(b.w, b.h), alpha = a)
                        }
                    }
                }
            }
            layer.record { this@drawWithContent.drawContent() }
            drawLayer(layer)
        }
        // Star Liner's dead controls (lamps, toggles, a lever, knobs, jewels) get their own strip at the foot of each page
        .then(if (skin == SkinId.Starliner) Modifier.padding(bottom = 150.dp) else Modifier)
}

/**
 * Where a panel's content is, as the decor painter wants it: the page cut into 6 dp cells, 1 where
 * anything is drawn (text, buttons, pictures, the hero card), 0 where the page shows.
 */
private fun occupancy(shot: ImageBitmap, dpr: Float, page: Int, pages: Int): String {
    val pm = shot.toPixelMap()
    val cell = 6 * dpr
    val nx = ceil(pm.width / cell).toInt()
    val ny = ceil(pm.height / cell).toInt()
    val occ = CharArray(nx * ny) { '0' }
    val step = max(1, (dpr / 1.5f).roundToInt())
    var y = 0
    while (y < pm.height) {
        var x = 0
        while (x < pm.width) {
            if (pm[x, y].alpha > 0.15f) occ[(y / cell).toInt().coerceAtMost(ny - 1) * nx + (x / cell).toInt().coerceAtMost(nx - 1)] = '1'
            x += step
        }
        y += step
    }
    return "{g:6,nx:$nx,ny:$ny,occ:'${occ.concatToString()}',page:$page,pages:$pages}"
}

@Composable
private fun Modifier.parchment(seed: Int, big: Boolean, lighter: Boolean, dpr: Float): Modifier {
    val sheet = tile("parch") { Tavern.parchmentSheet(1280, SEED + 11) }
    val grain = tile("grain:$dpr") { Tavern.grain((256 * dpr).roundToInt(), SEED + 5) }
    val look = remember(seed) {
        val r = Rand(seed * 31 + 7919)
        val off = Offset(-(r() * 1400).toInt().toFloat(), -(r() * 1100).toInt().toFloat())
        val s1 = Offset((0.1 + r() * 0.8).toFloat(), (0.1 + r() * 0.8).toFloat())
        val s2 = Offset((0.1 + r() * 0.8).toFloat(), (0.1 + r() * 0.8).toFloat())
        val h = 38 + r() * 8
        val s = 45 + r() * 20
        val l = 84 + r() * 6
        val t1 = hsla(h, s, l, 0.22)
        val t2 = hsla(h - 4, s + 8, l - 9, 0.30)
        val tilt = ((r() - 0.5) * 0.7).toFloat()
        Look5(off, s1, s2, t1, t2, tilt, EdgeShape(Tavern.tornEdge(seed * 13, big)))
    }
    return this
        .then(if (!big) Modifier.graphicsLayer(rotationZ = look.tilt) else Modifier)
        .shadow(10.dp, look.shape, clip = true, ambientColor = Color(0xFF190C02), spotColor = Color(0xFF0A0400))
        .drawBehind {
            drawRect(if (lighter) Color(0xFFEFE3C2) else Color(0xFFE7D9B4))
            tiled(sheet, 2560 * dpr, 2560 * dpr, look.off * dpr, alpha = if (lighter) 0.75f else 1f)
            tiled(grain, off = look.off * dpr)
            drawRect(Brush.linearGradient(listOf(look.t1, look.t2), Offset.Zero, Offset(size.width * 0.34f, size.height)))
            spot(size.width * look.s1.x, size.height * look.s1.y, max(size.width, size.height) * 0.24f, Color(0x2B8C5C26))
            spot(size.width * look.s2.x, size.height * look.s2.y, max(size.width, size.height) * 0.32f, Color(0x1C784E1C))
            edgeVignette(Color(0x4D734619), 0.58f)
            insetGlow(Color(0x61693E12), 14 * dpr)
        }
}

private class Look5(val off: Offset, val s1: Offset, val s2: Offset, val t1: Color, val t2: Color, val tilt: Float, val shape: Shape)

private fun hsla(h: Double, s: Double, l: Double, a: Double): Color = Color.hsl(((h % 360) + 360).toFloat() % 360, (s / 100).toFloat().coerceIn(0f, 1f), (l / 100).toFloat().coerceIn(0f, 1f), a.toFloat())

@Composable
private fun Modifier.manilaCard(seed: Int, dpr: Float): Modifier {
    val card = tile("manila:$dpr") { Wild.manila(512, SEED + 11, scale = dpr.toDouble()) }
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val look = remember(seed) {
        val r = Rand(seed * 31 + 7919)
        val off = Offset(-(r() * 500).toInt().toFloat(), -(r() * 500).toInt().toFloat())
        val s1 = Offset((0.1 + r() * 0.8).toFloat(), (0.1 + r() * 0.8).toFloat())
        val tapes = if (r() < 0.5) 1 else 2
        val tape = List(tapes) { k -> Triple(k, ((r() - 0.5) * 7).toFloat(), EdgeShape(Wild.tapeEdge(seed * 7 + k))) }
        Card(off, s1, tape, stainRoll(seed))
    }
    val stain = look.stain?.let { s -> tile("stain:${s.type}:$seed:$dpr") { Tavern.stain(s.type, s.size, seed * 13, dpr.toDouble()) } }
    val shape = RoundedCornerShape(3.dp, 5.dp, 6.dp, 3.dp)
    return this
        .onSizeChanged { sz = it }
        .shadow(9.dp, shape, clip = false, ambientColor = Color(0xFF140C04), spotColor = Color(0xFF0A0600))
        .drawWithContent {
            val p = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithContent)) }
            clipPath(p) {
                drawRect(Color(0xFFD5C196))
                tiled(card, off = look.off * dpr)
                drawRect(Brush.linearGradient(listOf(Color(0x1AFFFAEB), Color(0x1A785A32)), Offset.Zero, Offset(size.width * 0.17f, size.height)))
                spot(size.width * look.s1.x, size.height * look.s1.y, max(size.width, size.height) * 0.2f, Color(0x24785528))
                edgeVignette(Color(0x386E5028), 0.62f)
                look.stain?.let { s ->
                    if (stain != null) {
                        // In a corner, fully on the card (never cut by its edge), and paler for ink and
                        // blood, so a stain never hides the text written over it (PC test 2026-12-07).
                        val sw = min(s.size * dpr, min(size.width, size.height))
                        val x = if (s.x < 0.5f) 0f else size.width - sw
                        val y = if (s.y < 0.5f) 0f else size.height - sw
                        val alpha = if (s.type == Tavern.StainType.Water) 0.8f else 0.45f
                        rotate(s.turn, Offset(x + sw / 2, y + sw / 2)) {
                            drawImage(stain, dstOffset = IntOffset(x.roundToInt(), y.roundToInt()), dstSize = IntSize(sw.roundToInt(), sw.roundToInt()), alpha = alpha)
                        }
                    }
                }
            }
            drawContent()
            // masking tape strips hang over the card's top edge
            look.tape.forEach { (k, turn, edge) ->
                val tw = 92 * dpr
                val th = 24 * dpr
                val x = if (look.tape.size == 1) size.width / 2 - 46 * dpr else if (k == 1) size.width - 110 * dpr else 18 * dpr
                val y = -11 * dpr
                rotate(turn, Offset(x + tw / 2, y + th / 2)) {
                    val tp = Path().apply { addOutline(edge.createOutline(Size(tw, th), layoutDirection, this@drawWithContent)); translate(Offset(x, y)) }
                    clipPath(tp) {
                        drawRect(Brush.verticalGradient(listOf(Color(0xD1ECE2C4), Color(0xC7DED0AA)), y, y + th), Offset(x, y), Size(tw, th))
                    }
                }
            }
        }
}

private class Card(val off: Offset, val s1: Offset, val tape: List<Triple<Int, Float, Shape>>, val stain: StainRoll?)
private class StainRoll(val type: Tavern.StainType, val size: Int, val x: Float, val y: Float, val turn: Float)

/** Danny's rule: any page may carry a water, ink or aged blood stain, rolled separately for each surface (33%). */
private fun stainRoll(seed: Int): StainRoll? {
    val r = Rand(seed * 41 + 977)
    if (r() >= 0.33) return null
    val type = Tavern.StainType.entries[(r() * 3).toInt()]
    val size = ((130 + r() * 120) * (if (type == Tavern.StainType.Water) 1.0 else 1.6)).roundToInt()
    return StainRoll(type, size, r().toFloat(), r().toFloat(), (r() * 360).toInt().toFloat())
}

@Composable
private fun Modifier.aluPlate(seed: Int, dpr: Float): Modifier {
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val plate = painted("alu:$seed:$dpr", sz.width, sz.height, wait = true) { a, b -> Haul.aluminium(a, b, seed, dpr.toDouble()) }
    return this
        .onSizeChanged { sz = it }
        .shadow(8.dp, RoundedCornerShape(0.dp), clip = true, ambientColor = Color.Black, spotColor = Color.Black)
        .drawBehind {
            drawRect(Color(0xFFB4BABD))
            whole(plate)
        }
}

/**
 * A lifted section on a panel (the hero card): a second parchment sheet, a
 * notebook page ripped out, or the freighter's black glass screen.
 */
@Composable
fun SkinLifted(key: String, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    val skin = LocalSkin.current
    val dpr = LocalDensity.current.density
    val seed = SEED + keyOf("lift:$key")
    when (skin) {
        SkinId.Plain -> Column(modifier.fillMaxWidth().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).padding(12.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(6.dp), content = content)
        SkinId.TavernTable -> Column(modifier.fillMaxWidth().parchment(seed, big = false, lighter = true, dpr = dpr).padding(horizontal = 18.dp, vertical = 16.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(6.dp), content = content)
        SkinId.Wildlands -> NotebookPage(seed, dpr, modifier, content)
        SkinId.DeepHauler -> CompositionLocalProvider(LocalInk provides liftedInkFor(skin)) {
            GlassScreen(seed, dpr, modifier, content)
        }
        else -> CompositionLocalProvider(LocalInk provides liftedInkFor(skin)) {
            JsHero(skin, seed, modifier, content)
        }
    }
}

/** A JavaScript skin's hero card, painted by its hero painter, with its drop shadow. */
@Composable
private fun JsHero(skin: SkinId, seed: Int, modifier: Modifier, content: @Composable ColumnScope.() -> Unit) {
    val dpr = LocalDensity.current.density
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val pad = (JS_PAD_DP * dpr).roundToInt()
    val card = jsPainted(skin, "hero", sz.width, sz.height, seed, wait = true)
    val panel = Look.Panel
    Column(
        modifier.fillMaxWidth()
            .onSizeChanged { sz = it }
            .drawBehind {
                if (card != null) drawImage(card, dstOffset = IntOffset(-pad, -pad), dstSize = IntSize(card.width, card.height))
                else drawRect(panel)
            }
            .padding(horizontal = 22.dp, vertical = 16.dp),
        verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(6.dp),
        content = content,
    )
}

@Composable
private fun NotebookPage(seed: Int, dpr: Float, modifier: Modifier, content: @Composable ColumnScope.() -> Unit) {
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val page = painted("nb:$seed:$dpr", sz.width, sz.height, wait = true) { a, b -> Wild.notebook(a, b, seed * 3, dpr.toDouble(), margin = 22.0) }
    val shape = remember(seed) { EdgeShape(Wild.rippedEdge(seed * 5)) }
    val tilt = remember(seed) { ((Rand(seed)() - 0.5) * 1.2).toFloat() }
    CompositionLocalProvider(LocalRuled provides true) {
        Column(
            modifier.fillMaxWidth()
                .graphicsLayer(rotationZ = tilt)
                .onSizeChanged { sz = it }
                .shadow(6.dp, shape, clip = true, ambientColor = Color(0xFF140C04), spotColor = Color(0xFF0A0600))
                .drawBehind { drawRect(Color(0xFFEFE4C2)); whole(page) }
                .padding(start = 30.dp, end = 18.dp, top = 14.dp, bottom = 18.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(4.dp),
            content = content,
        )
    }
}

@Composable
private fun GlassScreen(seed: Int, dpr: Float, modifier: Modifier, content: @Composable ColumnScope.() -> Unit) {
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val glass = painted("scr:$seed:$dpr", sz.width, sz.height, wait = true) { a, b -> Haul.screen(a, b, seed) }
    val shape = RoundedCornerShape(12.dp)
    Column(
        modifier
            // the bezel: a thin dark ring, then the metal frame the glass sits in
            .border(5.dp, Color(0xFF3D4549), RoundedCornerShape(15.dp))
            .padding(3.dp)
            .border(2.dp, Color(0xFF15181A), shape)
            .onSizeChanged { sz = it }
            .drawBehind {
                val p = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawBehind)) }
                clipPath(p) {
                    drawRect(Color(0xFF0B0E10))
                    whole(glass)
                    // the glass bulges a little: a faint curved reflection up in the top left, darker edges
                    drawRect(Brush.radialGradient(0f to Color(0x1ADCEBF2), 0.45f to Color(0x0DDCEBF2), 1f to Color.Transparent,
                        center = Offset(size.width * 0.22f, size.height * 0.08f), radius = max(1f, size.width * 0.5f)))
                    drawRect(Brush.linearGradient(0.3f to Color.Transparent, 0.38f to Color(0x09FFFFFF), 0.46f to Color.Transparent,
                        start = Offset.Zero, end = Offset(size.width * 0.34f, size.height)))
                    insetGlow(Color(0xB3000000), 22 * dpr)
                    drawRect(Color(0x38C8E1EB), Offset(0f, 0f), Size(size.width, dpr))
                }
            }
            .padding(horizontal = 22.dp, vertical = 14.dp),
        content = content,
    )
}

/** A row on a lifted section. On a Wildlands notebook page it draws a faded blue rule under itself. */
@Composable
fun Modifier.skinRule(): Modifier =
    if (!LocalRuled.current) this
    else this.drawBehind {
        val y = size.height + 1.5f * density
        drawLine(Color(0x6B5C80A8), Offset(-40 * density, y), Offset(size.width + 40 * density, y), strokeWidth = density)
    }

// ---------------------------------------------------------------------------------------
// Buttons, rules and status lights
// ---------------------------------------------------------------------------------------

/**
 * A button in the skin: aged brass with a sharp sheen, a chipped porcelain
 * enamel plate, or a frosted acrylic key that lights from behind when the
 * pointer is on it. Plain: a thin grey frame.
 */
@Composable
fun SkinButton(
    text: String,
    small: Boolean = false,
    modifier: Modifier = Modifier,
    /** The plain skin's own sizes, so the plain screen stays exactly as approved. */
    plainFont: androidx.compose.ui.unit.TextUnit = if (small) 14.sp else 13.sp,
    plainPadH: androidx.compose.ui.unit.Dp = if (small) 10.dp else 12.dp,
    onClick: () -> Unit,
) {
    val skin = LocalSkin.current
    val dpr = LocalDensity.current.density
    val src = remember { MutableInteractionSource() }
    val hovered by src.collectIsHoveredAsState()
    val pressed by src.collectIsPressedAsState()
    val focused by src.collectIsFocusedAsState()
    if (skin == SkinId.Plain) {
        BasicText(
            text,
            modifier = modifier
                .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
                .clickable(onClick = onClick)
                .padding(horizontal = plainPadH, vertical = if (small) 2.dp else 6.dp),
            style = Look.style(Look.Text, plainFont),
        )
        return
    }
    var sz by remember { mutableStateOf(IntSize.Zero) }
    val padH = if (small) 9.dp else 13.dp
    val padV = if (small) 4.dp else 8.dp
    val minH = if (small) 28.dp else 36.dp
    val base = Modifier
        .hoverable(src)
        .clickable(interactionSource = src, indication = null, onClick = onClick)
        .then(if (pressed) Modifier.graphicsLayer(translationY = dpr) else Modifier)
        .onSizeChanged { sz = it }
    jsLook(skin)?.let { j ->
        val seed = SEED * 17 + keyOf(text) * 101
        val b = j.button
        val shown = if (b.upper) text.uppercase() else text
        val style = TextStyle(
            color = b.color, fontSize = if (small) 13.sp else 14.5.sp, fontFamily = SkinFonts.of(b.family), fontWeight = FontWeight(b.weight),
            letterSpacing = b.letterSpacing.toDouble().em(),
            shadow = b.glow?.let { g -> androidx.compose.ui.graphics.Shadow(g.color, Offset(g.dx * dpr, g.dy * dpr), g.blur * dpr) },
        )
        var textW by remember { mutableStateOf(0) }
        val plate = jsPainted(skin, "button", sz.width, sz.height, seed, extra = "{textW:${(textW / dpr).roundToInt()}}")
        val frame = Look.Frame
        Box(
            modifier.then(base)
                .drawBehind {
                    if (plate != null) whole(plate) else drawRoundRect(frame, cornerRadius = CornerRadius(4 * dpr))
                    if (pressed) drawRect(Brush.verticalGradient(0f to Color(0x9E140A00), 3 * dpr / max(1f, size.height) to Color(0x4D140A00), 1f to Color(0x0F140A00)))
                    else if (hovered) drawRect(Color(0x14FFFFFF))
                }
                .then(if (focused) Modifier.border(2.dp, Look.Accent, RoundedCornerShape(4.dp)) else Modifier)
                .defaultMinSize(minHeight = if (small) 32.dp else 42.dp)
                .padding(horizontal = if (small) 12.dp else j.buttonPadH.coerceAtLeast(14).dp, vertical = if (small) 5.dp else 9.dp),
            contentAlignment = Alignment.Center,
        ) {
            // A halo round the letters (a shadow with no offset): the previews stack three, which keeps the
            // letters readable on a busy plate such as Roman Villa's mosaic; Compose takes one, so stack the text.
            val halo = b.glow?.let { it.dx == 0f && it.dy == 0f } == true
            if (halo) repeat(2) { BasicText(shown, style = style.copy(shadow = style.shadow?.let { it.copy(blurRadius = it.blurRadius * 2) })) }
            BasicText(shown, Modifier.onSizeChanged { textW = it.width }, style = style)
        }
        return
    }
    when (skin) {
        SkinId.TavernTable -> {
            val brass = tile("brass:$dpr") { Tavern.brass((512 * dpr).roundToInt(), (256 * dpr).roundToInt(), SEED + 47, stroke = max(1, (14 * dpr).roundToInt())) }
            val shape = RoundedCornerShape(4.dp)
            ButtonBox(text, small, modifier.then(base)
                .shadow(2.dp, shape, clip = false, ambientColor = Color(0xFF1E0F00), spotColor = Color(0xFF1E0F00))
                .drawBehind {
                    val p = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawBehind)) }
                    clipPath(p) {
                        drawRect(Color(0xFFB8973F))
                        // the brass grain a little calmer than the preview, so it never breaks up the letters
                        tiled(brass, off = Offset(keyOf(text) % 300f, keyOf(text) % 120f), alpha = 0.7f)
                        // polished metal mirrors the room: a bright band, a hard drop to dark, a soft rise
                        // (sheen kept softer than the preview: on small buttons the bright band washed out the letters)
                        drawRect(Brush.verticalGradient(0f to Color(0x59FFFAE1), 0.38f to Color(0x33FFF6CD), 0.47f to Color(0x08FFF0BE),
                            0.53f to Color(0x4D231600), 0.75f to Color(0x1F231600), 1f to Color(0x26FFEBAA)))
                        drawRect(Brush.linearGradient(0.2f to Color.Transparent, 0.42f to Color(0x24FFFCEB), 0.6f to Color.Transparent,
                            start = Offset.Zero, end = Offset(size.width, size.height * 0.18f)))
                        if (pressed) insetGlow(Color(0x99281400), 3 * dpr)
                        else {
                            drawRect(Color(0x8CFFF0C8), Offset.Zero, Size(size.width, dpr))
                            drawRect(Color(0x733C2305), Offset(0f, size.height - 2 * dpr), Size(size.width, 2 * dpr))
                        }
                        if (hovered) drawRect(Color(0x14FFFFFF))
                    }
                    drawPath(p, Color(0xFF4A3210), style = Stroke(dpr))
                }
                .defaultMinSize(minHeight = minH)
                .padding(horizontal = padH, vertical = padV),
                // no light under-shadow here: on the desktop it smeared parts of the letters (PC test 2026-12-07)
                Look.style(Color(0xFF1A0F04), if (small) 14.5.sp else 15.sp, FontWeight.SemiBold).copy(fontFamily = SkinFonts.alegreya),
                focused,
            )
        }
        SkinId.Wildlands -> {
            val seed = SEED * 17 + keyOf(text) * 101
            val plate = painted("enamel:$seed:$dpr", sz.width, sz.height) { a, b -> Wild.enamel(a, b, seed, edge = 6.0, scale = dpr.toDouble(), wear = 0.71) }
            val shape = RoundedCornerShape(7.dp)
            ButtonBox(text, small, modifier.then(base)
                .shadow(3.dp, shape, clip = false, ambientColor = Color(0xFF140A00), spotColor = Color(0xFF140A00))
                .drawBehind {
                    val p = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawBehind)) }
                    clipPath(p) {
                        drawRect(Color(0xFFE8DFC6))
                        whole(plate)
                        // glossy glass: a sharp window reflection across the top half
                        drawRect(Brush.verticalGradient(0f to Color(0x99FFFFFF), 0.38f to Color(0x47FFFFFF), 0.40f to Color.Transparent,
                            0.82f to Color.Transparent, 1f to Color(0x2EFFFFFF)))
                        drawRect(Brush.radialGradient(listOf(Color(0x24000000), Color.Transparent), center = Offset(size.width / 2, size.height * 1.2f), radius = size.width * 0.6f))
                        if (pressed) insetGlow(Color(0x73281400), 3 * dpr)
                        if (hovered) drawRect(Color(0x0FFFFFFF))
                        // the rolled dark rim (inside the plate)
                        drawPath(p, Color(0xFF1D2226), style = Stroke(3f * dpr))
                    }
                }
                .defaultMinSize(minHeight = minH)
                .padding(horizontal = padH, vertical = padV),
                Look.style(Color(0xFF1F2A33), if (small) 13.sp else 13.5.sp).copy(fontFamily = SkinFonts.robotoSlab, fontWeight = FontWeight.SemiBold, letterSpacing = 0.02.em()),
                focused,
            )
        }
        SkinId.DeepHauler -> {
            val frost = tile("frost:$dpr") { Haul.frost((256 * dpr).roundToInt(), (256 * dpr).roundToInt(), SEED + 5) }
            val lit = hovered || pressed || focused
            val shape = RoundedCornerShape(3.dp)
            ButtonBox(text, small, modifier.then(base)
                .then(if (lit) Modifier.shadow(6.dp, shape, clip = false, ambientColor = Color(0xFFC8EBF5), spotColor = Color(0xFFC8EBF5)) else Modifier.shadow(2.dp, shape, clip = false))
                .drawBehind {
                    val p = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawBehind)) }
                    clipPath(p) {
                        // unlit: the lamp behind is off, so the milky acrylic is dull grey. Lit: brightest in the middle.
                        val stops = if (lit) arrayOf(0f to Color(0xFFF4FBFC), 0.45f to Color(0xFFD9EBF0), 1f to Color(0xFF9FB8C1))
                        else arrayOf(0f to Color(0xFF8F9A9E), 0.55f to Color(0xFF7B878C), 1f to Color(0xFF5F6A6F))
                        scale(1f, size.height / max(1f, size.width) * 1.56f, center) {
                            drawRect(Brush.radialGradient(*stops, center = center, radius = max(1f, size.width * 0.9f)), topLeft = Offset(0f, -size.height * 10), size = Size(size.width, size.height * 21))
                        }
                        tiled(frost)
                        insetGlow(if (lit) Color(0x8C78A0AF) else Color(0x731E282D), 8 * dpr)
                    }
                    drawPath(p, Color(0xFF1A2023), style = Stroke(dpr * 2))
                    drawRoundRect(if (lit) Color(0xD9FFFFFF) else Color(0x47FFFFFF), Offset(dpr * 1.5f, dpr * 1.5f), Size(size.width - dpr * 3, size.height - dpr * 3),
                        CornerRadius(2 * dpr), style = Stroke(dpr))
                }
                .defaultMinSize(minHeight = minH)
                .padding(horizontal = padH, vertical = padV),
                Look.style(if (lit) Color(0xFF1E2A31) else Color(0xFF1B2328), if (small) 12.5.sp else 13.sp).copy(fontFamily = SkinFonts.chakra, fontWeight = FontWeight.SemiBold, letterSpacing = 0.04.em()),
                focused,
            )
        }
        else -> {}
    }
}

private fun Double.em() = androidx.compose.ui.unit.TextUnit(this.toFloat(), androidx.compose.ui.unit.TextUnitType.Em)

@Composable
private fun ButtonBox(text: String, small: Boolean, modifier: Modifier, style: androidx.compose.ui.text.TextStyle, focused: Boolean) {
    Box(modifier.then(if (focused) Modifier.border(2.dp, Look.Accent, RoundedCornerShape(5.dp)) else Modifier), contentAlignment = Alignment.Center) {
        BasicText(text, style = style)
    }
}

/** A thin rule between parts of a panel: faded ink, a pencil dash line, or an engraved groove. */
@Composable
fun SkinDivider() {
    when (LocalSkin.current) {
        SkinId.Plain -> Box(Modifier.fillMaxWidth().height(1.dp).background(Look.Frame))
        SkinId.TavernTable -> Box(Modifier.fillMaxWidth().padding(vertical = 6.dp).height(1.dp).background(
            Brush.horizontalGradient(listOf(Color.Transparent, Color(0x735A3A1E), Color.Transparent))))
        SkinId.Wildlands -> Box(Modifier.fillMaxWidth().padding(vertical = 6.dp).height(2.dp).drawBehind {
            var x = 0f
            val dash = 6 * density
            while (x < size.width) { drawLine(Color(0x663C2D19), Offset(x, size.height / 2), Offset(min(size.width, x + dash), size.height / 2), 1.5f * density); x += dash * 1.8f }
        })
        SkinId.DeepHauler -> Box(Modifier.fillMaxWidth().padding(vertical = 6.dp).height(2.dp).drawBehind {
            drawRect(Color(0x591E2428), Offset.Zero, Size(size.width, density))
            drawRect(Color(0x73FFFFFF), Offset(0f, density), Size(size.width, density))
        })
        else -> Box(Modifier.fillMaxWidth().padding(vertical = 8.dp).height(1.dp).background(Look.Frame))
    }
}

/**
 * A status light with its words. The Deep Hauler's is a real LED in a bezel:
 * lit, it glows; off, it is still there as a dark lens (Danny's rule).
 */
@Composable
fun SkinStatus(color: Color, text: String, on: Boolean = true) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        val skin = LocalSkin.current
        if (skin.js) {
            // the skin's own lamp, 30 x 32 in its preview, here at three quarters of that
            val dpr = LocalDensity.current.density
            val lamp = jsPainted(skin, "status", 30, 32, SEED + 41 + if (on) 0 else 7, extra = "{on:$on}", scale = dpr * 0.75f)
            Box(Modifier.padding(end = 8.dp).size(22.5.dp, 24.dp).drawBehind { whole(lamp) })
            BasicText(text, style = Look.style(if (on) Look.Live else Look.Muted, 15.sp, FontWeight.SemiBold))
        } else if (skin == SkinId.DeepHauler) {
            Box(Modifier.padding(end = 10.dp).size(9.dp).drawBehind {
                val r = size.minDimension / 2
                drawCircle(Color(0x73000000), r + 2.5f * density)
                drawCircle(Color(0xFF59636A), r + 1.5f * density)
                if (on) {
                    drawCircle(Color(0x665FD08F), r + 5f * density)
                    drawCircle(Brush.radialGradient(0f to Color(0xFFC9FFDC), 0.45f to Color(0xFF5FD08F), 1f to Color(0xFF2F8A57), center = center, radius = r), r)
                } else {
                    drawCircle(Brush.radialGradient(listOf(Color(0xFF2F4A3B), Color(0xFF16221B)), center = Offset(center.x, center.y + r * 0.1f), radius = r * 1.3f), r)
                }
                drawCircle(Color(if (on) 0xD9FFFFFF else 0x73FFFFFF), r * 0.28f, Offset(center.x - r * 0.3f, center.y - r * 0.4f))
            })
            BasicText(text, style = Look.style(Look.Live.takeIf { on } ?: Look.Muted, 15.sp, FontWeight.SemiBold))
        } else {
            Box(Modifier.padding(end = 8.dp).size(10.dp).background(color, CircleShape))
            BasicText(text, style = Look.style(color, 15.sp, if (LocalSkin.current == SkinId.Plain) null else FontWeight.SemiBold))
        }
    }
}

// ---------------------------------------------------------------------------------------
// A hero sheet on a lifted section
// ---------------------------------------------------------------------------------------

/** One line of a hero sheet: a label, its number, and the keys that change it. */
class SheetRow(
    val label: String,
    val value: String = "",
    /** Shown in the highlight colour (a stat below its full total). */
    val highlight: Boolean = false,
    val onDoubleClick: (() -> Unit)? = null,
    val keys: List<Pair<String, () -> Unit>> = emptyList(),
    /** A small grey line under the label (an item's note). */
    val note: String = "",
    /** A sub-heading such as "Inventory": no number, no keys. */
    val header: Boolean = false,
)

/**
 * A hero sheet on the skin's lifted section. On the Deep Hauler it is a black
 * glass screen and its keys sit just off the glass on the metal, one set lined
 * up with each row (Danny's rule: screens of that era have no touch buttons).
 */
@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
fun SkinSheet(
    key: String,
    title: String,
    rows: List<SheetRow>,
    labelWidth: androidx.compose.ui.unit.Dp? = null,
    valueWidth: androidx.compose.ui.unit.Dp? = null,
    titleSize: androidx.compose.ui.unit.TextUnit = 16.sp,
    /** More beside the title, at the right (the host's hero cards put location and group there). */
    headerExtra: (@Composable androidx.compose.foundation.layout.RowScope.() -> Unit)? = null,
    /** More to the right of the rows, under [headerExtra] (the host's hero cards list who is in the hero's group there). */
    side: (@Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit)? = null,
) {
    @Composable
    fun Value(r: SheetRow, fixed: Boolean) = BasicText(
        r.value,
        modifier = (if (fixed && valueWidth != null) Modifier.width(valueWidth) else Modifier)
            .then(if (r.onDoubleClick != null) Modifier.combinedClickable(onClick = {}, onDoubleClick = r.onDoubleClick) else Modifier)
            .padding(horizontal = 4.dp),
        style = Look.numberStyle(if (r.highlight) Look.Accent else Look.Text, 15.sp),
    )
    @Composable
    fun Label(r: SheetRow, modifier: Modifier) = Column(modifier) {
        BasicText(r.label, style = Look.style(if (r.header) Look.Muted else Look.Text, 13.sp))
        if (r.note.isNotBlank()) BasicText(r.note, style = Look.style(Look.Muted, 11.sp))
    }
    val heading: @Composable () -> Unit = {
        if (headerExtra == null) BasicText(title, style = Look.style(Look.Text, titleSize, FontWeight.SemiBold))
        else Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(10.dp)) {
            BasicText(title, modifier = Modifier.weight(1f), style = Look.style(Look.Text, titleSize, FontWeight.SemiBold))
            headerExtra()
        }
    }
    if (LocalSkin.current != SkinId.DeepHauler) {
        SkinLifted(key) {
            heading()
            val lines: @Composable (Modifier) -> Unit = { m ->
                Column(m) {
                    rows.forEach { r ->
                        Row(Modifier.fillMaxWidth().skinRule(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                            Label(r, if (labelWidth != null) Modifier.width(labelWidth) else Modifier.weight(1f))
                            if (!r.header) {
                                Value(r, fixed = true)
                                r.keys.forEach { (k, act) -> SkinButton(k, small = true, onClick = act) }
                            }
                        }
                    }
                }
            }
            if (side == null || labelWidth == null) {
                lines(Modifier.fillMaxWidth())
                if (side != null) Column(content = side)
            } else Row(horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(16.dp)) {
                lines(Modifier.width(androidx.compose.foundation.layout.IntrinsicSize.Max))
                Column(Modifier.weight(1f).padding(top = 6.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(4.dp), content = side)
            }
        }
        return
    }
    val rowH = 36.dp
    val headH = 46.dp
    Row(horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(14.dp)) {
        SkinLifted(key, Modifier.weight(1f)) {
            Box(Modifier.height(headH - 14.dp), contentAlignment = Alignment.BottomStart) { heading() }
            rows.forEach { r ->
                Row(Modifier.fillMaxWidth().height(rowH), verticalAlignment = Alignment.CenterVertically) {
                    Label(r, Modifier.weight(1f))
                    if (!r.header) Value(r, fixed = false)
                }
            }
        }
        // the keys, on the metal beside the glass, level with the rows (frame 3 dp + glass padding 14 dp + heading)
        if (rows.any { it.keys.isNotEmpty() }) Column(Modifier.padding(top = 3.dp + 14.dp + headH - 14.dp)) {
            rows.forEach { r ->
                Row(Modifier.height(rowH), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(6.dp)) {
                    r.keys.forEach { (k, act) -> SkinButton(k, small = true, onClick = act) }
                }
            }
        }
        if (side != null) Column(Modifier.weight(1f).padding(top = 3.dp + 14.dp + headH - 14.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(4.dp), content = side)
    }
}
