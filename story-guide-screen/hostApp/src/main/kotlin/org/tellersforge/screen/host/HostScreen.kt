package org.tellersforge.screen.host

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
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
import org.tellersforge.screen.screens.Look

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
    /** Adds the story's heroes that aren't in the game yet. */
    fun addStoryHeroes()
}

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
) {
    Row(Modifier.fillMaxSize().background(Look.Background).padding(16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        Panel(Modifier.width(320.dp).fillMaxHeight()) {
            JoinPanel(status, card, paused, actions)
            Divider()
            SeatPanel(seats, game.heroes, actions)
            Divider()
            StoryPanel(story, storyMessage, game.heroes, actions)
        }
        Panel(Modifier.weight(1f).fillMaxHeight()) {
            RequestPanel(game, actions)
            CombatPanel(game, encounters, reminders, combatActions)
            Divider()
            game.heroes.forEach { HeroCard(it, actions) }
            Small("${AppInfo.NAME} · version ${AppInfo.VERSION}", Look.Muted)
        }
        if (aiPanel != null) Panel(Modifier.width(360.dp).fillMaxHeight()) { aiPanel() }
    }
}

@Composable
private fun JoinPanel(status: HostStatus, card: GameCard, paused: Boolean, actions: HostActions) {
    var copied by remember(card.joinKey) { mutableStateOf(false) }
    when (status) {
        is HostStatus.Hosting -> {
            val joinText = JoinLink.of(card, status.address, status.port).toWebText()
            Title(status.gameName)
            if (paused) StatusLine(Look.Accent, "Hosting paused") else StatusLine(Look.Live, "Hosting on your Wi-Fi")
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
            StatusLine(Look.Accent, "Not hosting")
            Small(status.message, Look.Text)
            Small("The Story Guide screen still works on its own.", Look.Muted)
        }
    }
}

/** Every phone with a seat. Click "Hero:" to give that seat the next hero (or none). */
/** Which story is open, its licence and credits, and a button to open another story zip. */
@Composable
private fun StoryPanel(story: StoryPack?, message: String?, heroes: List<Hero>, actions: HostActions) {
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
    Button("Open story zip…") { actions.openStory() }
    message?.let { Small(it, Look.Accent) }
}

@Composable
private fun SeatPanel(seats: List<Seat>, heroes: List<Hero>, actions: HostActions) {
    Heading("Seats")
    if (seats.isEmpty()) Small("No players have joined yet.", Look.Muted)
    seats.sortedBy { it.number }.forEach { seat ->
        val hero = heroes.firstOrNull { it.id == seat.heroId }
        Small("Seat ${seat.number}: ${seat.deviceName}${if (seat.table) " · Table screen" else ""}", Look.Text)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun HeroCard(hero: Hero, actions: HostActions) {
    Column(
        Modifier.fillMaxWidth().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Heading(hero.name)
        hero.stats.forEach { stat ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Small(stat.name, Look.Text, Modifier.width(90.dp))
                BasicText(
                    "${stat.current} / ${stat.full}",
                    modifier = Modifier.width(70.dp).combinedClickable(
                        onClick = {},
                        onDoubleClick = { actions.change(hero.id, Change.RestoreStat(stat.name)) },
                    ),
                    style = TextStyle(color = if (stat.current < stat.full) Look.Accent else Look.Text, fontSize = 15.sp),
                )
                SmallButton("−") { actions.change(hero.id, Change.AdjustStat(stat.name, -1)) }
                SmallButton("+") { actions.change(hero.id, Change.AdjustStat(stat.name, +1)) }
            }
        }
        if (hero.items.isNotEmpty()) Small("Inventory", Look.Muted)
        hero.items.forEach { item ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Small("${item.name} ×${item.count}", Look.Text, Modifier.width(168.dp))
                SmallButton("−") { actions.change(hero.id, Change.AdjustItem(item.name, -1)) }
                SmallButton("+") { actions.change(hero.id, Change.AdjustItem(item.name, +1)) }
            }
        }
        Small("Double-click a number to restore it to its full total.", Look.Muted)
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

// Building blocks: black background, thin grey frames, one amber highlight.

@Composable
private fun Panel(modifier: Modifier, content: @Composable () -> Unit) {
    Column(
        modifier
            .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
            .background(Look.Panel, RoundedCornerShape(4.dp))
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) { content() }
}

@Composable
private fun Divider() = Box(Modifier.fillMaxWidth().height(1.dp).background(Look.Frame))

@Composable
private fun Title(text: String) =
    BasicText(text, style = TextStyle(color = Look.Text, fontSize = 22.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Heading(text: String) =
    BasicText(text, style = TextStyle(color = Look.Text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color, modifier: Modifier = Modifier) =
    BasicText(text, modifier = modifier, style = TextStyle(color = color, fontSize = 13.sp))

@Composable
private fun Button(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier
        .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
        .clickable(onClick = onClick)
        .padding(horizontal = 12.dp, vertical = 6.dp),
    style = TextStyle(color = Look.Text, fontSize = 13.sp),
)

@Composable
private fun SmallButton(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier
        .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
        .clickable(onClick = onClick)
        .padding(horizontal = 10.dp, vertical = 2.dp),
    style = TextStyle(color = Look.Text, fontSize = 14.sp),
)

@Composable
private fun StatusLine(dot: Color, text: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.size(10.dp).background(dot, CircleShape))
        BasicText(text, style = TextStyle(color = dot, fontSize = 15.sp))
    }
}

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
