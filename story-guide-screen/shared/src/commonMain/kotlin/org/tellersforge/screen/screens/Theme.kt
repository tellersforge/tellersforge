package org.tellersforge.screen.screens

import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.skin.Raster

/**
 * The colours text and frames use on one kind of surface. A skin has one ink
 * for its panels and may have another for lifted sections (the Deep Hauler's
 * hero card is a black screen, so its text is light).
 */
class Ink(
    val background: Color,
    val panel: Color,
    val frame: Color,
    val text: Color,
    val muted: Color,
    /** What needs attention: whose turn, a stat below full, a paused game. */
    val accent: Color,
    /** "Hosting", "Live": all is well. */
    val live: Color,
    /** The AI helper's own words. */
    val ai: Color,
    /** Behind a text box. */
    val field: Color,
)

/** The approved plain look: black background, thin grey frames, one amber highlight. */
private val PlainInk = Ink(
    background = Color(0xFF000000), panel = Color(0xFF0B0B0B), frame = Color(0xFF3A3A3A), text = Color(0xFFF2F2F2),
    muted = Color(0xFF9A9A9A), accent = Color(0xFFF0B429), live = Color(0xFF3DDC84), ai = Color(0xFFF2F2F2), field = Color(0xFF000000),
)

/** Iron-gall ink on parchment; madder red, verdigris, indigo (skins/tavern-table). */
private val TavernInk = Ink(
    background = Color(0xFF2A170B), panel = Color(0xFFE7D9B4), frame = Color(0x735A3A1E), text = Color(0xFF2B1D12),
    muted = Color(0xFF5A3A1E), accent = Color(0xFF7A2A1A), live = Color(0xFF365E4E), ai = Color(0xFF2C3A5E), field = Color(0x59FFFAEB),
)

/** Pencil and marker on manila; rust red, sage, denim (skins/wildlands). */
private val WildInk = Ink(
    background = Color(0xFF5A5248), panel = Color(0xFFD5C196), frame = Color(0x663C2D19), text = Color(0xFF2A2520),
    muted = Color(0xFF5B5040), accent = Color(0xFF9B3B1C), live = Color(0xFF4D6B4A), ai = Color(0xFF3D4F63), field = Color(0x4DFFFAEB),
)

/** Dark print on aluminium; one amber for "now", status green (skins/hauler). */
private val HaulInk = Ink(
    background = Color(0xFF2A2C2D), panel = Color(0xFFB4BABD), frame = Color(0x591E2428), text = Color(0xFF1C2125),
    muted = Color(0xFF4A5359), accent = Color(0xFF8A4C0A), live = Color(0xFF3F7D5C), ai = Color(0xFF2D4C63), field = Color(0x59FFFFFF),
)

/** The Deep Hauler's black hero screen: soft white text, warm amber numbers. */
private val HaulScreenInk = Ink(
    background = Color(0xFF0B0E10), panel = Color(0xFF0B0E10), frame = Color(0x33DFE8EA), text = Color(0xFFDFE8EA),
    muted = Color(0xFF93A3A9), accent = Color(0xFFF0B45A), live = Color(0xFF5FD08F), ai = Color(0xFFBFD8E2), field = Color(0x22FFFFFF),
)

/**
 * The hooks each app fills in when it starts, because pictures and font files
 * are made differently on a computer and on Android. Until they are set, skins
 * fall back to plain colours and the system font.
 */
object SkinPlatform {
    /** Turns a painted Raster into a picture Compose can draw. */
    var toImage: ((Raster) -> ImageBitmap)? = null

    /** Loads one font file by name (for example "Alegreya-Regular.ttf"), or null if it can't. */
    var loadFont: ((file: String, weight: FontWeight) -> Font?)? = null

    /** Loads one font file in italic, or null if it can't (falls back to [loadFont]'s upright face). */
    var loadItalicFont: ((file: String, weight: FontWeight) -> Font?)? = null

    /**
     * Paints one part of a JavaScript skin (SkinId.js): role is wall, header, page, hero, button or
     * status; w and h in screen pixels; scale = screen pixels per dp; extra = a small JavaScript
     * object of options. Set only where the app can run the skins' JavaScript (the host app);
     * where it is null those skins show as Plain.
     */
    var jsPaint: ((skin: String, role: String, w: Int, h: Int, seed: Int, scale: Double, extra: String) -> ImageBitmap?)? = null

    /** Paints a page's decor (small things lying on it) on a clear picture; free says where text and buttons are. */
    var jsDecor: ((skin: String, w: Int, h: Int, seed: Int, scale: Double, free: String) -> JsDecor?)? = null
}

/**
 * A page's decor: the picture, and for Star Liner its blinking lamps (their lit look in [lit], where and
 * how fast each blinks in [blinks], screen pixels of the page).
 */
class JsDecor(val image: ImageBitmap, val lit: ImageBitmap? = null, val blinks: List<Blink> = emptyList())

/** One blinking lamp: where its lit look is in the lit picture (sx, sy), its box on the page, seconds per blink, and where in the blink it starts (0 to 1). Long = lit most of the time. */
class Blink(val sx: Int, val sy: Int, val x: Int, val y: Int, val w: Int, val h: Int, val period: Float, val long: Boolean, val phase: Float) {
    /** How lit the lamp is at [seconds] (the preview's blinkS and blinkL: a quick warm-up and cool-down). */
    fun lit(seconds: Float): Float {
        val p = ((seconds / period + phase) % 1f + 1f) % 1f
        val (offA, offB, onA, onB) = if (long) listOf(0.30f, 0.36f, 0.58f, 0.64f) else listOf(0.06f, 0.12f, 0.52f, 0.58f)
        return when {
            p < offA -> 1f
            p < offB -> 1f - (p - offA) / (offB - offA)
            p < onA -> 0f
            p < onB -> (p - onA) / (onB - onA)
            else -> 1f
        }
    }
}

/** The skin as this app can show it: JavaScript skins show as Plain where their painters can't run. */
fun shownSkin(skin: SkinId): SkinId = if (skin.js && (SkinPlatform.jsPaint == null || SkinLooks.all[skin.folder] == null)) SkinId.Plain else skin

/** The JavaScript skin's look (colours, fonts), or null for Plain and the Kotlin-painted skins. */
fun jsLook(skin: SkinId): JsLook? = if (skin.js) SkinLooks.all[skin.folder] else null

/** The fonts each skin uses, loaded once. Missing files fall back to the system font. */
object SkinFonts {
    private fun family(vararg files: Pair<String, FontWeight>): FontFamily {
        val load = SkinPlatform.loadFont ?: return FontFamily.Default
        val fonts = files.mapNotNull { (f, w) -> runCatching { load(f, w) }.getOrNull() }
        return if (fonts.isEmpty()) FontFamily.Default else FontFamily(fonts)
    }
    val fell by lazy { family("IMFellEnglish-Regular.ttf" to FontWeight.Normal) }
    val alegreya by lazy { family("Alegreya-Regular.ttf" to FontWeight.Normal, "Alegreya-SemiBold.ttf" to FontWeight.SemiBold) }
    val rye by lazy { family("Rye-Regular.ttf" to FontWeight.Normal) }
    val marker by lazy { family("PermanentMarker-Regular.ttf" to FontWeight.Normal) }
    val kalam by lazy { family("Kalam-Regular.ttf" to FontWeight.Normal, "Kalam-Bold.ttf" to FontWeight.Bold) }
    val robotoSlab by lazy { family("RobotoSlab-SemiBold.ttf" to FontWeight.SemiBold) }
    val sairaStencil by lazy { family("SairaStencilOne-Regular.ttf" to FontWeight.Normal) }
    val chakra by lazy { family("ChakraPetch-Regular.ttf" to FontWeight.Normal, "ChakraPetch-SemiBold.ttf" to FontWeight.SemiBold) }
    val barlow by lazy { family("Barlow-Regular.ttf" to FontWeight.Normal, "Barlow-SemiBold.ttf" to FontWeight.SemiBold) }
    val shareTech by lazy { family("ShareTechMono-Regular.ttf" to FontWeight.Normal) }

    private val byName = HashMap<String, FontFamily>()

    /** A font family of the JavaScript skins (SkinLooks.fonts), loaded once; the system font if it can't load. */
    fun of(family: String): FontFamily = byName.getOrPut(family) {
        val load = SkinPlatform.loadFont ?: return@getOrPut FontFamily.Default
        val fonts = SkinLooks.fonts[family].orEmpty().mapNotNull { (file, w, italic) ->
            runCatching { if (italic) SkinPlatform.loadItalicFont?.invoke(file, FontWeight(w)) else load(file, FontWeight(w)) }.getOrNull()
        }
        if (fonts.isEmpty()) FontFamily.Default else FontFamily(fonts)
    }

    /** Every font file the skins use, for the browser page and the installers. */
    val files = listOf(
        "IMFellEnglish-Regular.ttf", "Alegreya-Regular.ttf", "Alegreya-SemiBold.ttf", "Rye-Regular.ttf", "PermanentMarker-Regular.ttf",
        "Kalam-Regular.ttf", "Kalam-Bold.ttf", "RobotoSlab-SemiBold.ttf", "SairaStencilOne-Regular.ttf", "ChakraPetch-Regular.ttf",
        "ChakraPetch-SemiBold.ttf", "Barlow-Regular.ttf", "Barlow-SemiBold.ttf", "ShareTechMono-Regular.ttf",
    )
}

/** Which skin is being worn, and the ink of the surface being drawn on. */
val LocalSkin = compositionLocalOf { SkinId.Plain }
val LocalInk = compositionLocalOf { PlainInk }

/** A skin's panel ink and lifted-section ink. */
fun inkFor(skin: SkinId): Ink = when (skin) {
    SkinId.Plain -> PlainInk
    SkinId.TavernTable -> TavernInk
    SkinId.Wildlands -> WildInk
    SkinId.DeepHauler -> HaulInk
    else -> jsLook(skin)?.ink ?: PlainInk
}

fun liftedInkFor(skin: SkinId): Ink = when {
    skin == SkinId.DeepHauler -> HaulScreenInk
    skin.js -> jsLook(skin)?.heroInk ?: PlainInk
    else -> inkFor(skin)
}

/**
 * The colours and text styles every screen uses. They follow the skin being
 * worn (LocalSkin) and the surface being drawn on (LocalInk), so the same code
 * draws the plain black screen and every skin.
 */
object Look {
    val Background: Color @Composable get() = LocalInk.current.background
    val Panel: Color @Composable get() = LocalInk.current.panel
    val Frame: Color @Composable get() = LocalInk.current.frame
    val Text: Color @Composable get() = LocalInk.current.text
    val Muted: Color @Composable get() = LocalInk.current.muted
    val Accent: Color @Composable get() = LocalInk.current.accent
    val Live: Color @Composable get() = LocalInk.current.live
    val Ai: Color @Composable get() = LocalInk.current.ai
    val Field: Color @Composable get() = LocalInk.current.field

    /**
     * A text style in the skin's fonts: titles and headings (semi-bold, 16 sp and
     * up) in the skin's heading face, everything else in its text face.
     */
    @Composable
    fun style(color: Color, fontSize: TextUnit = 14.sp, fontWeight: FontWeight? = null, textAlign: TextAlign? = null): TextStyle {
        val skin = LocalSkin.current
        val heading = fontWeight != null && fontWeight >= FontWeight.SemiBold && fontSize.value >= 16f
        if (skin == SkinId.Plain) return TextStyle(color = color, fontSize = fontSize, fontWeight = fontWeight, textAlign = textAlign ?: TextAlign.Unspecified)
        val size = fontSize * when (skin) { SkinId.Wildlands -> 1.1f; else -> 1.06f }
        jsLook(skin)?.let { j ->
            val (family, weight) = if (heading) SkinFonts.of(j.head) to FontWeight(j.headWeight) else SkinFonts.of(j.body) to (fontWeight ?: FontWeight.Normal)
            return TextStyle(color = color, fontSize = size, fontWeight = weight, fontFamily = family, textAlign = textAlign ?: TextAlign.Unspecified)
        }
        val (family, weight) = when (skin) {
            SkinId.TavernTable -> if (heading) SkinFonts.fell to FontWeight.Normal else SkinFonts.alegreya to (fontWeight ?: FontWeight.Normal)
            SkinId.Wildlands -> if (heading) SkinFonts.marker to FontWeight.Normal else SkinFonts.kalam to (if (fontWeight != null && fontWeight >= FontWeight.SemiBold) FontWeight.Bold else FontWeight.Normal)
            SkinId.DeepHauler -> if (heading) SkinFonts.chakra to FontWeight.SemiBold else SkinFonts.barlow to (fontWeight ?: FontWeight.Normal)
            else -> FontFamily.Default to fontWeight
        }
        return TextStyle(color = color, fontSize = size, fontWeight = weight, fontFamily = family, textAlign = textAlign ?: TextAlign.Unspecified)
    }

    /** Numbers on a stat line (the Deep Hauler shows them in its monospace screen face). */
    @Composable
    fun numberStyle(color: Color, fontSize: TextUnit = 15.sp): TextStyle {
        jsLook(LocalSkin.current)?.let { j -> return TextStyle(color = color, fontSize = fontSize * 1.06f, fontFamily = SkinFonts.of(j.numbers), fontWeight = FontWeight(j.numbersWeight)) }
        return if (LocalSkin.current == SkinId.DeepHauler) TextStyle(color = color, fontSize = fontSize * 1.08f, fontFamily = SkinFonts.shareTech)
        else style(color, fontSize)
    }
}
