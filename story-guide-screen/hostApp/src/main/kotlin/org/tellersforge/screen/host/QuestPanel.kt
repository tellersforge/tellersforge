package org.tellersforge.screen.host

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.ai.Quest
import org.tellersforge.screen.ai.QuestNotes
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.SkinButton
import org.tellersforge.screen.screens.SkinDivider

/**
 * The quest notes, at the top of the action window above the fights (Danny, 2026-12-11): the threads the players
 * are on (current one first) with their critical plot points to tick off, and what could follow. The local AI keeps
 * them up to date after each summary; the Story Guide can tick, start or drop by hand.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun QuestPanel(notes: QuestNotes, prepQuests: List<Quest>, busy: Boolean, actions: AiActions) {
    Head("Quests")
    if (notes.threads.isEmpty()) {
        Small(if (prepQuests.isEmpty()) "No quest notes yet. The AI helper writes them from the table talk after each summary." else "No quest started yet. Start one below, or let the AI helper pick it up from the table talk.", Look.Muted)
    }
    notes.threads.forEachIndexed { i, t ->
        Column(Modifier.padding(top = 4.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BasicText((if (i == 0) "Now: " else "") + t.name, style = Look.style(color = if (i == 0) Look.Accent else Look.Text, fontSize = 14.sp, fontWeight = FontWeight.SemiBold))
                Mini("Drop") { actions.dropThread(t.name) }
            }
            if (t.note.isNotBlank()) Small(t.note, Look.Muted)
            val nextOpen = t.points.indexOfFirst { !it.done }
            t.points.forEachIndexed { j, p ->
                // Click a plot point to tick it off (or back on). The next one still to happen stands out.
                Small(
                    (if (p.done) "[x] " else "[ ] ") + p.text,
                    when { p.done -> Look.Muted; j == nextOpen -> Look.Live; else -> Look.Text },
                    Modifier.padding(start = 12.dp).clickable { actions.togglePoint(t.name, p.text) },
                )
            }
        }
    }
    if (notes.next.isNotEmpty()) {
        Small("Could follow:", Look.Text, Modifier.padding(top = 4.dp))
        notes.next.forEach { Small("- $it", Look.Muted, Modifier.padding(start = 12.dp)) }
    }
    val notStarted = prepQuests.filter { q -> notes.threads.none { it.name == q.name } }
    if (notStarted.isNotEmpty()) {
        Small("Start a quest from prep:", Look.Text, Modifier.padding(top = 4.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            notStarted.forEach { q -> Mini(q.name) { actions.startQuest(q.name) } }
        }
    }
    if (busy) AiWorking()
    Row(Modifier.padding(top = 4.dp)) { Mini(if (busy) "AI is thinking…" else "Update quest notes now") { if (!busy) actions.updateQuests() } }
    SkinDivider()
}

@Composable
private fun Head(text: String) = BasicText(text, style = Look.style(color = Look.Text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color, modifier: Modifier = Modifier) =
    BasicText(text, modifier = modifier, style = Look.style(color = color, fontSize = 13.sp))

@Composable
private fun Mini(text: String, onClick: () -> Unit) = SkinButton(text, small = true, plainFont = 13.sp, plainPadH = 8.dp, onClick = onClick)
