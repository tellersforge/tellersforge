package org.tellersforge.screen.host

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Combat
import org.tellersforge.screen.game.Encounter
import org.tellersforge.screen.game.Fighter
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Side
import org.tellersforge.screen.game.roundsText
import org.tellersforge.screen.screens.Look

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
}

/**
 * The combat tracker. Turn order top to bottom (highest Courage first); the
 * current fighter is highlighted, and anyone out of their reach is greyed out.
 * Heroes on the left, enemies on the right of each row's label.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun CombatPanel(game: GameSave, encounters: List<Encounter>, reminders: List<String>, actions: CombatActions) {
    val combat = game.combat
    Head("Combat")
    if (combat == null) {
        Small("No fight going on. Start one: every hero against…", Look.Muted)
        encounters.forEach { e ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Btn(e.name) { actions.startFight(e.id) }
                Small(e.place, Look.Muted)
            }
        }
        if (encounters.isEmpty()) Btn("Start a fight (every hero against the sample creatures)") { actions.startFight(null) }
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
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                Small(if (isTurn) "▶" else " ", Look.Accent, Modifier.width(14.dp))
                // Heroes are indented left, enemies right, so the two sides read apart at a glance.
                val label = if (f.side == Side.HEROES) f.name else "      ${f.name}"
                BasicText(
                    label,
                    modifier = Modifier.width(190.dp).clickable { openBlock = if (openBlock == f.id) null else f.id },
                    style = TextStyle(color = color, fontSize = 14.sp, fontWeight = if (isTurn) FontWeight.SemiBold else FontWeight.Normal),
                )
                Small("Courage ${f.courage}", Look.Muted, Modifier.width(80.dp))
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
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                Small("Group: ${f.group.ifBlank { "none" }}", Look.Muted, Modifier.width(200.dp))
                Mini("Put in \"${groupName.trim().ifBlank { "…" }}\"") { if (groupName.isNotBlank()) actions.setGroup(f.id, groupName) }
                Mini("No group") { actions.setGroup(f.id, "") }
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
        style = TextStyle(color = if (life.current < life.full) Look.Accent else Look.Text, fontSize = 14.sp),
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
private fun Field(value: String, widthDp: Int, onChange: (String) -> Unit) = BasicTextField(
    value = value,
    onValueChange = onChange,
    singleLine = true,
    textStyle = TextStyle(color = Look.Text, fontSize = 13.sp),
    cursorBrush = SolidColor(Look.Accent),
    modifier = Modifier.width(widthDp.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Background).padding(4.dp),
)

@Composable
private fun Head(text: String) = BasicText(text, style = TextStyle(color = Look.Text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color, modifier: Modifier = Modifier) =
    BasicText(text, modifier = modifier, style = TextStyle(color = color, fontSize = 13.sp))

@Composable
private fun Btn(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 6.dp),
    style = TextStyle(color = Look.Text, fontSize = 13.sp),
)

@Composable
private fun Mini(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier.border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).clickable(onClick = onClick).padding(horizontal = 8.dp, vertical = 2.dp),
    style = TextStyle(color = Look.Text, fontSize = 13.sp),
)
