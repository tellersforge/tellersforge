package org.tellersforge.screen.host

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.game.Bestiary
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Combat
import org.tellersforge.screen.game.Encounter
import org.tellersforge.screen.game.Fighter
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Side
import org.tellersforge.screen.game.roundsText
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.SkinButton
import org.tellersforge.screen.screens.SkinDivider

/** Everything the Story Guide can do in a fight. */
interface CombatActions {
    /** Starts a story-pack encounter, or the made-up sample creatures when [encounterId] is null. */
    fun startFight(encounterId: String?)
    fun endFight()
    fun nextTurn()
    fun move(fighterId: String, by: Int)
    fun setGroup(fighterId: String, group: String)
    fun setAttack(attackerId: String, targetId: String)
    fun creatureLife(fighterId: String, by: Int)
    fun creatureRestore(fighterId: String, stat: String)
    fun heroChange(heroId: String, change: Change)
    fun addCondition(fighterId: String, name: String, rounds: Int)
    fun removeCondition(fighterId: String, name: String)
    /** Marks two battle groups as within reach of each other (a bow across the gap), or not. */
    fun setLink(a: String, b: String, linked: Boolean)
    /** Takes a fighter out of the fight (fled, or added by mistake). */
    fun removeFighter(fighterId: String)
    /** Where the wiki was found, or null when there is none on this computer. */
    val bestiaryFolder: String?
    fun searchBestiary(query: String): List<Bestiary.Entry>
    /** Adds a wiki creature to the fight, or starts a fight with every hero against it. */
    fun addCreature(creatureId: String)
}

/**
 * The combat tracker. Turn order top to bottom (highest Courage first); the
 * current fighter is highlighted, and anyone out of their reach is greyed out.
 * Heroes on the left, enemies on the right of each row's label.
 */
@OptIn(ExperimentalFoundationApi::class, ExperimentalLayoutApi::class)
@Composable
fun CombatPanel(game: GameSave, encounters: List<Encounter>, reminders: List<String>, actions: CombatActions) {
    val combat = game.combat
    Head("Combat")
    if (combat == null) {
        Small("No fight going on. Start one: every hero against…", Look.Muted)
        encounters.forEach { e ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Btn(e.name) { actions.startFight(e.id) }
                // the place takes what's left of the row and wraps there (Danny's rule: text never runs out of its frame)
                Small(e.place, Look.Muted, Modifier.weight(1f, fill = false))
            }
        }
        if (encounters.isEmpty()) Small("No encounters in the story yet. Pick creatures from the Bestiary to start a fight.", Look.Muted)
        BestiaryPicker(actions, fightGoingOn = false)
        return
    }
    var attacker by remember { mutableStateOf<String?>(null) }
    var groupName by remember { mutableStateOf("at the bridge") }
    var conditionName by remember { mutableStateOf("Poisoned") }
    var conditionRounds by remember { mutableStateOf("3") }
    var openBlock by remember { mutableStateOf<String?>(null) }

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Small("Round ${combat.round} · ${combat.current?.name ?: ""}'s turn", Look.Accent)
        Btn("Next turn") { attacker = null; actions.nextTurn() }
        Btn("End fight") { actions.endFight() }
    }
    reminders.forEach { Small("Reminder: $it", Look.Accent) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Small("Group name:", Look.Muted)
        Field(groupName, 150) { groupName = it }
        Small("Condition:", Look.Muted)
        Field(conditionName, 110) { conditionName = it }
        Small("Rounds:", Look.Muted)
        Field(conditionRounds, 40) { conditionRounds = it.filter(Char::isDigit).take(2) }
    }
    GroupLinks(combat, actions)
    if (attacker != null) Small("Now pick the target for ${combat.fighter(attacker!!)?.name}.", Look.Accent)
    combat.attack?.let { a ->
        Small("Players see: ${combat.fighter(a.attackerId)?.name} attacks ${combat.fighter(a.targetId)?.name}", Look.Text)
    }

    val current = combat.current
    combat.fighters.forEachIndexed { index, f ->
        val reach = current == null || combat.inReach(current, f)
        val isTurn = index == combat.turn
        val color = when {
            isTurn -> Look.Accent
            !reach -> Look.Frame
            else -> Look.Text
        }
        Column(
            Modifier.fillMaxWidth()
                .border(1.dp, if (isTurn) Look.Accent else Look.Frame, RoundedCornerShape(4.dp))
                .padding(8.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            // Rows wrap: when the column is narrow, buttons move to the next line instead of squeezing their words.
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Small(if (isTurn) "▶" else " ", Look.Accent, Modifier.width(14.dp).align(Alignment.CenterVertically))
                // Heroes are indented left, enemies right, so the two sides read apart at a glance.
                val label = if (f.side == Side.HEROES) f.name else "      ${f.name}"
                BasicText(
                    label,
                    modifier = Modifier.widthIn(min = 120.dp, max = 190.dp).align(Alignment.CenterVertically).clickable { openBlock = if (openBlock == f.id) null else f.id },
                    style = Look.style(color = color, fontSize = 14.sp, fontWeight = if (isTurn) FontWeight.SemiBold else FontWeight.Normal),
                )
                Small("Courage ${f.courage}", Look.Muted, Modifier.width(80.dp).align(Alignment.CenterVertically))
                LifeCell(game, f, actions)
                Mini("▲") { actions.move(f.id, -1) }
                Mini("▼") { actions.move(f.id, +1) }
                Mini(if (attacker == null) "Attacks" else if (attacker == f.id) "Cancel" else "Target") {
                    attacker = when (val a = attacker) {
                        null -> f.id
                        f.id -> null
                        else -> { actions.setAttack(a, f.id); null }
                    }
                }
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Small("Group: ${f.group.ifBlank { "none" }}", Look.Muted, Modifier.widthIn(min = 120.dp, max = 200.dp).align(Alignment.CenterVertically))
                Mini("Put in \"${groupName.trim().ifBlank { "…" }}\"") { if (groupName.isNotBlank()) actions.setGroup(f.id, groupName) }
                Mini("No group") { actions.setGroup(f.id, "") }
                Mini("Leaves the fight") { if (attacker == f.id) attacker = null; actions.removeFighter(f.id) }
                Mini("+ ${conditionName.trim().ifBlank { "condition" }}") {
                    val rounds = conditionRounds.toIntOrNull() ?: 0
                    if (conditionName.isNotBlank() && rounds > 0) actions.addCondition(f.id, conditionName, rounds)
                }
            }
            combat.conditionsOf(f.id).forEach { c ->
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Small("${c.name}, ${roundsText(c.roundsLeft)} left", Look.Accent)
                    Mini("Remove") { actions.removeCondition(f.id, c.name) }
                }
            }
            if (openBlock == f.id) StatBlock(game, f, actions)
        }
    }
    Small("Click a name to see its full stats. Greyed out = out of reach of the fighter whose turn it is.", Look.Muted)
    BestiaryPicker(actions, fightGoingOn = true)
}

/**
 * Which battle groups can reach each other. A group always reaches itself;
 * linking two (say "at the bridge" and "on the ridge") puts everyone in both
 * within reach, for bows, spells or a short dash.
 */
@Composable
private fun GroupLinks(combat: Combat, actions: CombatActions) {
    val groups = combat.groups
    if (groups.size < 2) return
    Small("Groups within reach of each other:", Look.Muted)
    groups.forEachIndexed { i, a ->
        groups.drop(i + 1).forEach { b ->
            val linked = combat.links.any { (x, y) -> (x == a && y == b) || (x == b && y == a) }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Small("\"$a\" and \"$b\"", if (linked) Look.Text else Look.Muted, Modifier.width(320.dp))
                Mini(if (linked) "In reach" else "Out of reach") { actions.setLink(a, b, !linked) }
            }
        }
    }
}

/**
 * Search the wiki Bestiary and add a creature: to the fight going on, or to a
 * new fight with every hero. Shows the best 8 matches.
 */
@Composable
private fun BestiaryPicker(actions: CombatActions, fightGoingOn: Boolean) {
    var query by remember { mutableStateOf("") }
    Head("Wiki Bestiary")
    val folder = actions.bestiaryFolder
    if (folder == null) {
        Small("No wiki found on this computer. Put the Teller's Forge wiki folder in \"Teller's Forge Screen/wiki\" in your home folder.", Look.Muted)
        return
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Small("Find a creature:", Look.Muted)
        Field(query, 220) { query = it }
    }
    if (query.isBlank()) {
        Small("Type part of a name, a kind such as \"undead\", or a catalogue number such as BE-085.", Look.Muted)
        return
    }
    val found = remember(query) { actions.searchBestiary(query) }
    if (found.isEmpty()) Small("Nothing matches \"$query\".", Look.Muted)
    found.forEach { e ->
        val c = e.creature
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Mini(if (fightGoingOn) "Add to fight" else "Fight it") { actions.addCreature(c.id) }
            Column {
                val numbers = c.stats.joinToString(" · ") { "${it.name} ${it.full}" }
                Small("${c.name}${if (e.threat.isNotBlank()) "  (Threat ${e.threat})" else ""}", Look.Text)
                Small(numbers, Look.Muted)
                if (e.summary.isNotBlank()) Small(e.summary.take(140) + if (e.summary.length > 140) "…" else "", Look.Muted)
            }
        }
    }
}

/** Life with − and + beside it. Heroes change through the game, so their player gets a notice. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun LifeCell(game: GameSave, f: Fighter, actions: CombatActions) {
    val life = f.creature?.stat("Life") ?: game.heroes.firstOrNull { it.id == f.heroId }?.stat("Life")
    if (life == null) return
    BasicText(
        "Life ${life.current} / ${life.full}",
        modifier = Modifier.width(100.dp).combinedClickable(onClick = {}, onDoubleClick = {
            if (f.creature != null) actions.creatureRestore(f.id, "Life") else f.heroId?.let { actions.heroChange(it, Change.RestoreStat("Life")) }
        }),
        style = Look.style(color = if (life.current < life.full) Look.Accent else Look.Text, fontSize = 14.sp),
    )
    Mini("−") { if (f.creature != null) actions.creatureLife(f.id, -1) else f.heroId?.let { actions.heroChange(it, Change.AdjustStat("Life", -1)) } }
    Mini("+") { if (f.creature != null) actions.creatureLife(f.id, +1) else f.heroId?.let { actions.heroChange(it, Change.AdjustStat("Life", +1)) } }
}

/** The full stat block, right inside the tracker: no flipping through books. */
@Composable
private fun StatBlock(game: GameSave, f: Fighter, actions: CombatActions) {
    val stats = f.creature?.stats ?: game.heroes.firstOrNull { it.id == f.heroId }?.stats.orEmpty()
    Column(Modifier.padding(start = 20.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        stats.forEach { Small("${it.name} ${it.current} / ${it.full}", Look.Text) }
        f.creature?.notes?.takeIf { it.isNotBlank() }?.let { Small(it, Look.Muted) }
        if (f.creature != null) Small("Players only ever see this enemy as healthy, hurt or badly hurt.", Look.Muted)
    }
}

@Composable
private fun Field(value: String, widthDp: Int, onChange: (String) -> Unit) = TextBox(value, widthDp, onChange)

@Composable
private fun Head(text: String) = BasicText(text, style = Look.style(color = Look.Text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color, modifier: Modifier = Modifier) =
    BasicText(text, modifier = modifier, style = Look.style(color = color, fontSize = 13.sp))

@Composable
private fun Btn(text: String, onClick: () -> Unit) = SkinButton(text, small = false, onClick = onClick)

@Composable
private fun Mini(text: String, onClick: () -> Unit) = SkinButton(text, small = true, plainFont = 13.sp, plainPadH = 8.dp, onClick = onClick)
