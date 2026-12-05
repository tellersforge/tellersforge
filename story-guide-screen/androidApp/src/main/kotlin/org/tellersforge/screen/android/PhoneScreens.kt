package org.tellersforge.screen.android

import androidx.activity.ComponentActivity
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.screens.Look

/** First page: join a game by scanning the host's QR code, or by pasting its join link. */
@Composable
fun StartPage(onScan: () -> Unit, onPaste: () -> Unit) = Frame {
    Title("Teller's Forge")
    Line("Join the Story Guide's game", Look.Muted)
    Button("Scan the Story Guide's code", onScan)
    Button("Paste join link", onPaste)
    Line("Version ${AppInfo.VERSION}", Look.Muted, small = true)
}

@Composable
fun ScanPage(activity: ComponentActivity, onFound: (String) -> Unit, onCancel: () -> Unit) = Frame {
    Line("Point the camera at the code on the Story Guide's screen.", Look.Text)
    QrScanner(activity, onFound, Modifier.fillMaxWidth().aspectRatio(1f).border(1.dp, Look.Frame))
    Button("Cancel", onCancel)
}

@Composable
fun BusyPage(text: String) = Frame {
    Line(text, Look.Accent)
}

/**
 * The player's hero sheet. Story Guide changes appear at once with a notice;
 * the player's own changes are only requests until the Story Guide approves them.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun SheetPage(
    view: SheetView,
    keepScreenOn: Boolean,
    onKeepScreenOn: (Boolean) -> Unit,
    onAsk: (Change) -> Unit,
    onGotIt: () -> Unit,
    onDismissMessage: () -> Unit,
    onRejoin: () -> Unit,
    onLeave: () -> Unit,
) = Frame(scroll = true) {
    if (view.seatLost != null) {
        Line(view.seatLost, Look.Accent)
        Button("Join again", onRejoin)
        return@Frame
    }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        val (dot, label) = when (view.link) {
            Link.LIVE -> Look.Live to "Live"
            Link.RECONNECTING -> Look.Accent to "Reconnecting…"
            Link.PAUSED -> Look.Accent to "Waiting"
        }
        Box(Modifier.size(10.dp).background(dot, CircleShape))
        Line("$label · ${view.ticket.gameName} · Seat ${view.ticket.seatNumber}", dot, small = true)
    }
    if (view.link == Link.PAUSED) Line("Waiting for the Story Guide to resume ${view.ticket.gameName}… Showing your last known sheet.", Look.Muted, small = true)

    if (view.whileAway.isNotEmpty()) {
        Box(Modifier.fillMaxWidth().border(1.dp, Look.Accent, RoundedCornerShape(4.dp)).padding(12.dp)) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Line("While you were away", Look.Accent)
                view.whileAway.forEach { Line(it.text, Look.Text, small = true) }
                Button("Got it", onGotIt)
            }
        }
    }
    view.message?.let { Line(it, Look.Accent, small = true, modifier = Modifier.clickable(onClick = onDismissMessage)) }

    val hero = view.hero
    if (hero == null) {
        Line("Your hero sheet will appear here once the Story Guide gives you a hero.", Look.Muted)
    } else {
        Title(hero.name)
        hero.stats.forEach { stat ->
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Line(stat.name, Look.Text, modifier = Modifier.weight(1f))
                Line(
                    "${stat.current} / ${stat.full}",
                    if (stat.current < stat.full) Look.Accent else Look.Text,
                    modifier = Modifier.combinedClickable(onClick = {}, onDoubleClick = { onAsk(Change.RestoreStat(stat.name)) }).padding(horizontal = 8.dp),
                )
                SmallButton("\u2212") { onAsk(Change.AdjustStat(stat.name, -1)) }
                SmallButton("+") { onAsk(Change.AdjustStat(stat.name, +1)) }
            }
        }
        Line("Double-tap a stat to ask for it to be restored to its full total.", Look.Muted, small = true)
        if (hero.items.isNotEmpty()) Line("Inventory", Look.Muted)
        hero.items.forEach { item ->
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Column(Modifier.weight(1f)) {
                    Line("${item.name} \u00d7${item.count}", Look.Text)
                    if (item.note.isNotBlank()) Line(item.note, Look.Muted, small = true)
                }
                SmallButton("Use") { onAsk(Change.AdjustItem(item.name, -1)) }
            }
        }
    }
    view.waiting.forEach { Line("\u29d7 Waiting for the Story Guide: ${it.change.describe()}", Look.Accent, small = true) }
    view.recent.forEach { Line(it.text, Look.Muted, small = true) }
    Button(if (keepScreenOn) "Keep screen on: On" else "Keep screen on: Off") { onKeepScreenOn(!keepScreenOn) }
    Button("Leave this game", onLeave)
}

@Composable
fun ProblemPage(message: String, onRetry: (() -> Unit)?, onBack: () -> Unit) = Frame {
    Line(message, Look.Accent)
    if (onRetry != null) Button("Try again", onRetry)
    Button("Back", onBack)
}

// The building blocks: black page, thin grey frame, white text, one amber highlight.

@Composable
private fun Frame(scroll: Boolean = false, content: @Composable ColumnScope.() -> Unit) {
    Box(Modifier.fillMaxSize().background(Look.Background).safeDrawingPadding().padding(20.dp), contentAlignment = Alignment.Center) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .then(if (scroll) Modifier.verticalScroll(rememberScrollState()) else Modifier)
                .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
                .background(Look.Panel, RoundedCornerShape(4.dp))
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) { content() }
    }
}

@Composable
private fun Title(text: String) = BasicText(
    text,
    style = TextStyle(color = Look.Text, fontSize = 24.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center),
)

@Composable
private fun Line(text: String, color: Color, small: Boolean = false, modifier: Modifier = Modifier) = BasicText(
    text,
    modifier = modifier,
    style = TextStyle(color = color, fontSize = if (small) 12.sp else 16.sp, textAlign = TextAlign.Center),
)

@Composable
private fun Button(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier
        .fillMaxWidth()
        .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
        .clickable(onClick = onClick)
        .padding(vertical = 14.dp),
    style = TextStyle(color = Look.Text, fontSize = 17.sp, textAlign = TextAlign.Center),
)

@Composable
private fun SmallButton(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier
        .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
        .clickable(onClick = onClick)
        .padding(horizontal = 14.dp, vertical = 8.dp),
    style = TextStyle(color = Look.Text, fontSize = 16.sp, textAlign = TextAlign.Center),
)
