package org.tellersforge.screen.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.game.Side
import org.tellersforge.screen.game.TableBattle
import org.tellersforge.screen.game.TableFighter
import org.tellersforge.screen.game.MapSpot
import org.tellersforge.screen.game.TableView

/**
 * The Table screen (Danny's design, 2026-12-10), shared by the Table tablet and the
 * host's preview. The map lies under everything, with the heroes as dots where the
 * party is. A picture the Story Guide sends fades in over the map and out again. In a
 * fight, a battle window for each battle group rises from the party's dots; when the
 * turn passes to another group, its window shrinks away and the other one rises.
 */
@Composable
fun TableStage(
    view: TableView,
    map: ImageBitmap?,
    overlay: ImageBitmap?,
    faces: Map<String, ImageBitmap>,
    /** "Reconnecting…" and the like, or null when all is well. */
    status: String? = null,
    /** Shown in the middle when nothing is on the Table (such as the seat number). */
    idle: @Composable () -> Unit = {},
) = BoxWithConstraints(Modifier.fillMaxSize()) {
    val w = maxWidth
    val h = maxHeight
    // Where the party stands on the screen (as fractions of it): the map is fitted, not stretched.
    val origin = remember(map, view.party, w, h) {
        val p = view.party
        if (map == null || p == null || map.width == 0 || map.height == 0) Offset(0.5f, 0.5f)
        else {
            val k = minOf(w.value / map.width, h.value / map.height)
            val dx = (w.value - map.width * k) / 2
            val dy = (h.value - map.height * k) / 2
            Offset((dx + p.x * map.width * k) / w.value, (dy + p.y * map.height * k) / h.value)
        }
    }

    // 1. The map, crossfading when the Story Guide puts up another one.
    Crossfade(map, animationSpec = tween(600)) { m ->
        if (m != null) Image(m, view.pictureCaption, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
    }

    // 2. The heroes as dots where the party is; the one the Story Guide points out lights up with its name.
    // A spot on the map (fractions of what the Table sees) as fractions of the screen: the map is fitted, not stretched.
    val onScreen: (MapSpot) -> Offset = { p ->
        if (map == null || map.width == 0 || map.height == 0) Offset(p.x, p.y)
        else {
            val k = minOf(w.value / map.width, h.value / map.height)
            Offset(((w.value - map.width * k) / 2 + p.x * map.width * k) / w.value, ((h.value - map.height * k) / 2 + p.y * map.height * k) / h.value)
        }
    }
    if (map != null && view.party != null && view.dots.isNotEmpty()) PartyDots(view, origin, w, h, onScreen)

    // 3. The words: in a corner over the map, or large in the middle when there is no map.
    val nothing = map == null && overlay == null && view.battles.isEmpty()
    if (nothing) {
        Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically), horizontalAlignment = Alignment.CenterHorizontally) {
            Say(view.gameName, Look.Text, 34, bold = true)
            status?.let { Say(it, Look.Accent, 18) }
            if (view.place.isNotBlank()) Say(view.place, Look.Accent, 26)
            if (view.situation.isNotBlank()) Say(view.situation, Look.Text, 22)
            if (view.place.isBlank() && view.situation.isBlank()) idle()
        }
    } else if (view.place.isNotBlank() || view.situation.isNotBlank() || status != null || view.pictureCaption.isNotBlank()) {
        Column(
            Modifier.padding(16.dp).widthIn(max = w * 0.42f).skinPanel("table-words").padding(skinPanelPadding().coerceAtMost(18.dp)),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            status?.let { Say(it, Look.Accent, 16, start = true) }
            if (view.place.isNotBlank()) Say(view.place, Look.Accent, 22, bold = true, start = true)
            if (view.situation.isNotBlank()) Say(view.situation, Look.Text, 18, start = true)
            if (view.place.isBlank() && view.pictureCaption.isNotBlank()) Say(view.pictureCaption, Look.Muted, 16, start = true)
        }
    }

    // 4. A picture over the map: fades in, and out again when the Story Guide takes it off.
    val lastOverlay = remember { mutableHolder<Pair<ImageBitmap, String>>() }
    if (overlay != null) lastOverlay.value = overlay to view.overlayName
    AnimatedVisibility(overlay != null, enter = fadeIn(tween(900)), exit = fadeOut(tween(900))) {
        lastOverlay.value?.let { (pic, name) ->
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.55f)).padding(28.dp), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Image(pic, name, contentScale = ContentScale.Fit, modifier = Modifier.weight(1f, fill = false))
                    if (name.isNotBlank()) Say(name, Color.White, 24, bold = true)
                }
            }
        }
    }

    // 5. The fight: the window of the group whose turn it is, rising from the party's spot.
    val fight = view.activeBattle
    val waiting = view.battles.filter { !it.active }
    val from = TransformOrigin(origin.x, origin.y)
    AnimatedVisibility(
        fight != null,
        enter = scaleIn(tween(450), initialScale = 0.05f, transformOrigin = from) + fadeIn(tween(300)),
        exit = scaleOut(tween(400), targetScale = 0.05f, transformOrigin = from) + fadeOut(tween(400)),
    ) {
        val lastFight = remember { mutableHolder<TableBattle>() }
        if (fight != null) lastFight.value = fight
        AnimatedContent(
            targetState = lastFight.value,
            contentKey = { it?.name },
            transitionSpec = {
                // The old window shrinks back to the map, then the next one rises.
                (scaleIn(tween(420, delayMillis = 380), initialScale = 0.05f, transformOrigin = from) + fadeIn(tween(300, delayMillis = 380)))
                    .togetherWith(scaleOut(tween(380), targetScale = 0.05f, transformOrigin = from) + fadeOut(tween(380)))
            },
            modifier = Modifier.fillMaxSize(),
        ) { b ->
            if (b != null) Box(Modifier.fillMaxSize().padding(horizontal = w * 0.05f, vertical = h * 0.06f)) {
                BattleWindow(b, view.round ?: 1, view.battles.size > 1, faces)
            }
        }
    }
    // The other groups' fights wait as small tabs at the foot of the screen.
    if (waiting.isNotEmpty()) {
        Row(Modifier.align(Alignment.BottomStart).padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            waiting.forEach { b ->
                Box(Modifier.skinPanel("battle-tab").padding(horizontal = 14.dp, vertical = 8.dp)) {
                    Say("⚔ ${b.name} · waiting", Look.Text, 16, bold = true)
                }
            }
        }
    }
}

/** A dot for each hero around the party's spot, the picked one bright with its name and the place. */
@Composable
private fun PartyDots(view: TableView, origin: Offset, w: Dp, h: Dp, onScreen: (MapSpot) -> Offset) {
    // Only a picked dot pulses; with none picked nothing animates, so the screen isn't redrawn all the time (2026-12-15: 60% of a core idle).
    val pulse = if (view.pickedDot != null && view.pickedDot in view.dots) rememberInfiniteTransition().animateFloat(1f, 1.6f, infiniteRepeatable(tween(900), RepeatMode.Reverse)).value else 1f
    val n = view.dots.size.coerceIn(1, DOT_COLOURS.size)
    val r = 9.dp
    // Heroes with the party stand in a ring around its spot; a hero apart from the party stands at their own spot.
    val together = (0 until n).filter { view.dotSpots.getOrNull(it) == null }
    val ring = if (together.size <= 1) 0.dp else r * (1.5f + 0.22f * together.size)
    // Each dot's centre, as fractions of the screen (null: off the part of the map the Table sees).
    val centres: List<Offset?> = (0 until n).map { i ->
        val own = view.dotSpots.getOrNull(i)
        if (own != null) onScreen(own).takeIf { own.x in 0f..1f && own.y in 0f..1f }
        else {
            val k = together.indexOf(i)
            val a = -kotlin.math.PI / 2 + k * 2 * kotlin.math.PI / together.size.coerceAtLeast(1)
            Offset(origin.x + (ring.value * kotlin.math.cos(a).toFloat()) / w.value, origin.y + (ring.value * kotlin.math.sin(a).toFloat()) / h.value)
        }
    }
    Canvas(Modifier.fillMaxSize()) {
        repeat(n) { i ->
            val f = centres[i] ?: return@repeat
            val c = Offset(f.x * size.width, f.y * size.height)
            val picked = view.dots.getOrNull(i) == view.pickedDot
            val rr = r.toPx() * if (picked) 1.35f else 1f
            if (picked) drawCircle(DOT_COLOURS[i].copy(alpha = 0.35f), rr * pulse * 1.6f, c)
            drawCircle(Color.Black.copy(alpha = 0.8f), rr * 1.3f, c)
            drawCircle(DOT_COLOURS[i], rr, c)
            if (picked) drawCircle(Color.White, rr * 1.3f, c, style = Stroke(width = 2.dp.toPx()))
        }
    }
    val picked = view.pickedDot ?: return
    val at = centres.getOrNull(view.dots.indexOf(picked)) ?: return
    // The name and the place, beside the hero's dot.
    Column(
        Modifier.offset(x = w * at.x + r * 2.5f, y = h * at.y - 26.dp)
            .clip(RoundedCornerShape(6.dp)).background(Color.Black.copy(alpha = 0.72f)).padding(horizontal = 12.dp, vertical = 6.dp),
    ) {
        Say(picked, Color.White, 22, bold = true, start = true)
        view.pickedPlace.ifBlank { view.place }.takeIf { it.isNotBlank() }?.let { Say(it, Color(0xFFF2C14E), 16, start = true) }
    }
}

/**
 * One battle window, in the spirit of the old console battle screens but our own: the
 * enemies stand across the top with their pictures, the heroes along the bottom, and a
 * message box says what is happening. Heroes' health never shows.
 */
@Composable
private fun BattleWindow(b: TableBattle, round: Int, named: Boolean, faces: Map<String, ImageBitmap>) {
    Column(Modifier.fillMaxSize().skinPanel("battle").padding(skinPanelPadding().coerceAtMost(20.dp)), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Say(if (named) b.name else "Battle", Look.Accent, 22, bold = true, start = true, modifier = Modifier.weight(1f))
            Say("Round $round", Look.Muted, 20)
        }
        val enemies = b.fighters.filter { it.side == Side.ENEMIES }
        val heroes = b.fighters.filter { it.side != Side.ENEMIES }
        // The enemies, across the top and to the right.
        Row(Modifier.fillMaxWidth().weight(1.35f), horizontalArrangement = Arrangement.spacedBy(14.dp, Alignment.End), verticalAlignment = Alignment.Bottom) {
            enemies.take(6).forEach { f -> EnemyCard(f, faces[f.picture], Modifier.weight(1f, fill = false).fillMaxHeight()) }
        }
        // The heroes, along the bottom and to the left.
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            heroes.take(8).forEach { f -> HeroPlate(f) }
        }
        // What happens now.
        Box(Modifier.fillMaxWidth().height(64.dp).border(2.dp, Look.Frame, RoundedCornerShape(6.dp)).padding(horizontal = 18.dp), contentAlignment = Alignment.CenterStart) {
            Crossfade(b.action, animationSpec = tween(250)) { a -> Say(a, Look.Text, 26, bold = true, start = true) }
        }
    }
}

@Composable
private fun EnemyCard(f: TableFighter, face: ImageBitmap?, modifier: Modifier) {
    val lit = f.isTurn || f.inAction
    val glow = if (lit) rememberInfiniteTransition().animateFloat(0.35f, 1f, infiniteRepeatable(tween(700), RepeatMode.Reverse)).value else 1f
    Column(
        modifier.widthIn(max = 260.dp)
            .border(if (lit) 3.dp else 1.dp, if (lit) Look.Accent.copy(alpha = glow) else Look.Frame, RoundedCornerShape(8.dp))
            .padding(8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp, Alignment.Bottom),
    ) {
        if (face != null) Image(face, f.name, contentScale = ContentScale.Fit, modifier = Modifier.weight(1f, fill = false))
        Say((if (f.isTurn) "▶ " else "") + f.name, if (lit) Look.Accent else Look.Text, 20, bold = true)
        f.health?.let { Say(it, Look.Muted, 16) }
    }
}

@Composable
private fun HeroPlate(f: TableFighter) {
    val lit = f.isTurn || f.inAction
    Box(
        Modifier.border(if (lit) 3.dp else 1.dp, if (lit) Look.Accent else Look.Frame, RoundedCornerShape(6.dp)).padding(horizontal = 16.dp, vertical = 10.dp),
    ) {
        Say((if (f.isTurn) "▶ " else "") + f.name, if (lit) Look.Accent else Look.Text, 22, bold = f.isTurn)
    }
}

@Composable
private fun Say(text: String, color: Color, size: Int, bold: Boolean = false, start: Boolean = false, modifier: Modifier = Modifier) =
    BasicText(
        text,
        modifier = modifier,
        maxLines = 3,
        overflow = TextOverflow.Ellipsis,
        style = Look.style(color = color, fontSize = size.sp, fontWeight = if (bold) FontWeight.SemiBold else null, textAlign = if (start) TextAlign.Start else TextAlign.Center),
    )

/** Keeps the last value shown, so a window or picture can fade out showing what it showed. */
private class Holder<T> { var value: T? = null }
private fun <T> mutableHolder() = Holder<T>()

/** Bright, easy to tell apart on a map, none of them the fog's grey. */
/** The heroes' dot colours, in the order of the heroes (the host's map uses the same ones). */
val DOT_COLOURS = listOf(
    Color(0xFFF2C14E), Color(0xFF4EA8F2), Color(0xFFF25C54), Color(0xFF6CD47A), Color(0xFFC77DF2),
    Color(0xFFF29A4E), Color(0xFF4EE0D2), Color(0xFFF27BC1), Color(0xFFE8E8E8), Color(0xFFA3D44E),
)
