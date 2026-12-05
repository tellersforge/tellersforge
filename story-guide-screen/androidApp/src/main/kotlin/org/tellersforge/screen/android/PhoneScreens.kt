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
import org.tellersforge.screen.game.BattleView
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.FighterView
import org.tellersforge.screen.game.Side
import org.tellersforge.screen.game.TableView
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.Image
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import android.graphics.BitmapFactory
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import kotlinx.coroutines.flow.drop
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.KeyboardType
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Stat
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
    onSendHero: (String, List<Stat>, List<Item>) -> Unit,
    onDraft: (HeroDraft) -> Unit,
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
    view.battle?.let { BattleCard(it) }
    view.message?.let { Line(it, Look.Accent, small = true, modifier = Modifier.clickable(onClick = onDismissMessage)) }
    // Notices sit near the top so players see them without scrolling (newest first).
    view.waiting.forEach { Line("\u29d7 Waiting for the Story Guide: ${it.change.describe()}", Look.Accent, small = true) }
    view.recent.asReversed().forEach { Line(it.text, Look.Muted, small = true) }

    val hero = view.hero
    if (hero == null) {
        if (view.startingHero != null) {
            Line("Waiting for the Story Guide to accept ${view.startingHero}…", Look.Accent)
        } else {
            Line("Your hero sheet will appear here once the Story Guide gives you a hero. Or type in your own starting hero:", Look.Muted)
            NewHeroForm(view.draft, onDraft, onSendHero)
        }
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
    Button(if (keepScreenOn) "Keep screen on: On" else "Keep screen on: Off") { onKeepScreenOn(!keepScreenOn) }
    Button("Leave this game", onLeave)
}

/**
 * The fight, the way a classic console battle screen shows it: only the two
 * fighters involved, facing each other. Enemies show "healthy, hurt, badly hurt",
 * never numbers; only your own hero shows Life.
 */
@Composable
fun BattleCard(battle: BattleView) {
    Column(
        Modifier.fillMaxWidth().border(1.dp, if (battle.yourTurn) Look.Accent else Look.Frame, RoundedCornerShape(4.dp)).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Line(
            if (battle.yourTurn) "\u25b6 Your turn \u00b7 Round ${battle.round}" else "${battle.turnName}'s turn \u00b7 Round ${battle.round}",
            if (battle.yourTurn) Look.Accent else Look.Muted,
        )
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceEvenly) {
            FighterBox(battle.attacker, Modifier.weight(1f))
            if (battle.target != null) Line("VS", Look.Muted, small = true)
            if (battle.target != null) FighterBox(battle.target, Modifier.weight(1f))
        }
        // Labelled as the player's own, so it never reads as belonging to whoever is on screen above.
        if (battle.yourConditions.isNotEmpty()) {
            Line("You: ${battle.yourConditions.joinToString(" \u00b7 ")}", Look.Accent, small = true)
        }
    }
}

@Composable
private fun FighterBox(f: FighterView?, modifier: Modifier) {
    if (f == null) return
    Column(
        modifier.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).padding(8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Line(f.name, if (f.side == Side.ENEMIES) Look.Accent else Look.Text)
        f.health?.let { Line(it, Look.Muted, small = true) }
        f.life?.let { Line("Life $it", Look.Text, small = true) }
    }
}

/**
 * The shared Table screen: no buttons, no touch controls. The Story Guide decides
 * what it shows. In a fight: whose turn it is and who stands where. Heroes' health never shows.
 */
@Composable
fun TablePage(view: TableView, link: Link, picture: ByteArray? = null) {
    Box(Modifier.fillMaxSize().background(Look.Background).safeDrawingPadding().padding(24.dp)) {
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            BasicText(view.gameName, style = TextStyle(color = Look.Text, fontSize = 34.sp, fontWeight = FontWeight.SemiBold))
            if (link != Link.LIVE) Line(if (link == Link.PAUSED) "Waiting for the Story Guide…" else "Reconnecting…", Look.Accent, small = true)
            if (view.round == null) {
                Line("Table screen", Look.Muted)
            } else {
                Line("Round ${view.round}", Look.Accent)
                // The enemy in the spotlight, as big as fits: what the heroes are facing.
                val image = remember(picture) {
                    picture?.let { runCatching { decodeScaled(it, 1600)?.asImageBitmap() }.getOrNull() }
                }
                if (image != null) {
                    Image(
                        bitmap = image,
                        contentDescription = view.spotlightName,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxWidth().heightIn(max = 360.dp),
                    )
                    view.spotlightName?.let { Line(it, Look.Accent) }
                }
                view.fighters.forEach { f ->
                    Row(
                        Modifier.fillMaxWidth()
                            .border(1.dp, if (f.isTurn) Look.Accent else Look.Frame, RoundedCornerShape(4.dp))
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        BasicText(
                            // Enemies are set in from the right side of the name column, like the host's tracker,
                            // so the two sides read apart without greying anyone out.
                            (if (f.isTurn) "\u25b6 " else "   ") + (if (f.side == Side.ENEMIES) "      " else "") + f.name,
                            modifier = Modifier.weight(1f),
                            style = TextStyle(
                                color = if (f.isTurn) Look.Accent else Look.Text,
                                fontSize = 24.sp,
                                fontWeight = if (f.isTurn) FontWeight.SemiBold else FontWeight.Normal,
                            ),
                        )
                        f.health?.let { Line(it, Look.Muted) }
                        if (f.group.isNotBlank()) Line("  \u00b7 ${f.group}", Look.Muted, small = true)
                    }
                }
            }
        }
    }
}

/** Decodes a picture no bigger than [maxSide] pixels a side, so a huge wiki image can't run the tablet out of memory. */
private fun decodeScaled(bytes: ByteArray, maxSide: Int): android.graphics.Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / sample > maxSide) sample *= 2
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
}

@Composable
fun ProblemPage(message: String, onRetry: (() -> Unit)?, onBack: () -> Unit) = Frame {
    Line(message, Look.Accent)
    if (onRetry != null) Button("Try again", onRetry)
    Button("Back", onBack)
}

// The building blocks: black page, thin grey frame, white text, one amber highlight.

/**
 * A player types in a starting hero: a name, numbers and an inventory, one item
 * per line ("Rope", "Torch ×3", "Knife: 1d4"). It goes to the Story Guide, who
 * accepts or declines it. What's typed lives in the session, so it survives a Decline.
 *
 * No number is filled in for the player: in the rules each value comes from the
 * hero's own attributes (chapter 6), so there is no default to guess. Life and
 * Courage are needed (Courage sets the turn order); a blank other stat means
 * "none", like Parry for someone with only a gun.
 */
@Composable
private fun NewHeroForm(draft: HeroDraft, onDraft: (HeroDraft) -> Unit, onSend: (String, List<Stat>, List<Item>) -> Unit) {
    var problem by remember { mutableStateOf<String?>(null) }
    Column(Modifier.fillMaxWidth().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Line("New hero", Look.Text)
        Input("Name", draft.name) { onDraft(draft.copy(name = it.take(60))) }
        STARTING_STATS.forEachIndexed { i, stat ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Line(if (stat in NEEDED_STATS) "$stat *" else stat, Look.Text, modifier = Modifier.weight(1f))
                Input(if (stat in NEEDED_STATS) "" else "none", draft.numbers[i], Modifier.width(80.dp), number = true) { typed ->
                    onDraft(draft.copy(numbers = draft.numbers.toMutableList().also { it[i] = typed.filter(Char::isDigit).take(4) }))
                }
            }
        }
        Line("* needed. Leave a number blank if your hero has none.", Look.Muted, small = true)
        Line("Inventory, one item per line, such as \"Torch ×3\" or \"Knife: 1d4\"", Look.Muted, small = true)
        Input("", draft.items, Modifier.fillMaxWidth().height(110.dp), singleLine = false) { onDraft(draft.copy(items = it.take(2000))) }
        problem?.let { Line(it, Look.Accent, small = true) }
        Button("Send to the Story Guide") {
            val stats = STARTING_STATS.mapIndexedNotNull { i, stat -> draft.numbers[i].toIntOrNull()?.let { Stat(stat, it, it) } }
            val parsed = parseItems(draft.items)
            val missing = NEEDED_STATS.filter { n -> stats.none { it.name == n } }
            problem = when {
                draft.name.isBlank() -> "Give your hero a name."
                missing.isNotEmpty() -> "Fill in ${missing.joinToString(" and ")}."
                parsed.map { it.name.lowercase() }.toSet().size != parsed.size -> "Two items have the same name. Put them on one line with ×, such as \"Torch ×2\"."
                else -> null
            }
            if (problem == null) onSend(draft.name.trim(), stats, parsed)
        }
    }
}

/** "Torch ×3: lasts an hour" → Torch, 3, "lasts an hour". "x3" works too. */
internal fun parseItems(text: String): List<Item> = text.lines().map { it.trim() }.filter { it.isNotEmpty() }.take(100).map { line ->
    val (left, note) = line.indexOf(':').let { if (it < 0) line to "" else line.substring(0, it) to line.substring(it + 1) }
    val m = Regex("""^(.*?)\s*[×xX]\s*(\d+)$""").find(left.trim())
    val (itemName, count) = if (m != null && m.groupValues[1].isNotBlank()) m.groupValues[1] to m.groupValues[2].toInt() else left.trim() to 1
    Item(itemName.trim().ifBlank { "Item" }, count.coerceAtLeast(1), note.trim())
}

@Composable
private fun Input(
    hint: String,
    value: String,
    modifier: Modifier = Modifier.fillMaxWidth(),
    number: Boolean = false,
    singleLine: Boolean = true,
    onChange: (String) -> Unit,
) = Box(modifier.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).padding(8.dp)) {
    if (value.isEmpty() && hint.isNotEmpty()) Line(hint, Look.Muted, small = true)
    // Compose's newer text field (the value/onValueChange one is deprecated), used the simple way:
    // the text goes in, every change comes back.
    val state = rememberTextFieldState(value)
    val latest by rememberUpdatedState(onChange)
    LaunchedEffect(state) { snapshotFlow { state.text.toString() }.drop(1).collect { latest(it) } }
    LaunchedEffect(value) { if (state.text.toString() != value) state.setTextAndPlaceCursorAtEnd(value) }
    BasicTextField(
        state = state,
        lineLimits = if (singleLine) TextFieldLineLimits.SingleLine else TextFieldLineLimits.MultiLine(),
        textStyle = TextStyle(color = Look.Text, fontSize = 16.sp),
        cursorBrush = SolidColor(Look.Accent),
        keyboardOptions = KeyboardOptions(keyboardType = if (number) KeyboardType.Number else KeyboardType.Text),
        modifier = Modifier.fillMaxWidth(),
    )
}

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
