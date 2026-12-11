@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package org.tellersforge.screen.host

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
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
import org.tellersforge.screen.ai.CardSource
import org.tellersforge.screen.ai.EffectKind
import org.tellersforge.screen.ai.Suggestion
import org.tellersforge.screen.ai.describe
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.StoryPack
import org.tellersforge.screen.screens.Look
import androidx.compose.foundation.layout.FlowRow
import org.tellersforge.screen.screens.SkinButton
import org.tellersforge.screen.screens.SkinDivider

/**
 * The AI helper, for the Story Guide only: listening, where the party is,
 * quiet tips, Accept / Edit / Decline cards, Ask AI and the prep packet.
 * Nothing here goes to any player or the Table screen.
 */
@Composable
fun AiPanel(view: AiView, game: GameSave, story: StoryPack?, actions: AiActions) {
    Head("AI helper")
    Listen(view.listening, actions, view.micLevel, view.lastPiece)
    view.message?.let { Small(it, Look.Accent) }
    view.done?.let { Small(it, Look.Live) }

    Line()
    Scenes(view, actions)

    Line()
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Btn(if (view.busy) "Thinking…" else "Get tips now") { if (!view.busy) actions.getTips() }
        Btn("Summarise now") { if (!view.busy) actions.summariseNow() }
    }
    if (view.notes.tips.isEmpty() && view.notes.cards.isEmpty()) Small("No tips yet.", Look.Muted)
    view.notes.tips.asReversed().forEach { tip ->
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Small("• ${tip.text}", Look.Text, Modifier.weight(1f))
            SmallBtn("Done") { actions.dismissTip(tip.id) }
        }
    }
    val sceneNames = remember(view.map) { view.map?.scenes.orEmpty().associate { it.id to it.name } }
    view.notes.cards.forEach { Card(it, game, story, actions, sceneNames) }

    Line()
    var talk by remember { mutableStateOf("") }
    Small("Add to the table talk (when not listening, or to correct it):", Look.Muted)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Field(talk, 220) { talk = it }
        SmallBtn("Add") { if (talk.isNotBlank()) { actions.hear(talk); talk = "" } }
    }
    if (view.notes.talk.isNotEmpty()) Small("Heard since the summary: " + view.notes.talk.takeLast(3).joinToString(" … ") { it.text }, Look.Muted)
    if (view.notes.summary.isNotBlank()) Small("Summary: ${view.notes.summary}", Look.Muted)
    if (view.notes.log.isNotEmpty()) Small("Log: " + view.notes.log.takeLast(3).joinToString(" · "), Look.Muted)

    Line()
    var question by remember { mutableStateOf("") }
    Small("Ask an online AI (copies a packet to paste in):", Look.Muted)
    Field(question, 300) { question = it }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Btn(if (view.settings.onlineAi == "Copy only") "Ask AI (copy)" else "Ask AI (${view.settings.onlineAi})") { actions.askAi(question) }
        SmallBtn("Service ›") { actions.changeSettings { it.copy(onlineAi = OnlineAi.next(it.onlineAi)) } }
    }
    SmallBtn("Browser: ${view.settings.browser}  ›") { actions.changeSettings { it.copy(browser = OnlineAi.nextBrowser(it.browser)) } }
    // wraps onto two lines in a narrow panel instead of squeezing a button
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        SmallBtn("Put AI window beside screen") { actions.dockAi() }
        SmallBtn(if (view.settings.dockAi) "After Ask AI: beside screen" else "After Ask AI: leave it") {
            actions.changeSettings { it.copy(dockAi = !it.dockAi) }
        }
    }

    Line()
    Small("Prep: copy the prep packet into a big online AI (such as Claude Opus), then copy its context map and paste it here.", Look.Muted)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Btn("Copy prep packet") { actions.copyPrepPacket() }
        Btn("Paste context map") { actions.pasteContextMap() }
    }
    Small("Maps: attach the story's map pictures to the same chat. The AI marks where each place is, so the party marker and the small AI can follow the party.", Look.Muted)
    SmallBtn("Save maps for the AI") { actions.saveMapsForAi() }

    Line()
    Settings(view.settings, actions)
}

@Composable
private fun Listen(listening: Listening, actions: AiActions, micLevel: Float = 0f, lastPiece: String = "") {
    var asking by remember { mutableStateOf(false) }
    when (listening) {
        Listening.On -> {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.size(12.dp).background(Color(0xFFE5484D), CircleShape))
                BasicText("Listening to the table", style = Look.style(color = Color(0xFFE5484D), fontSize = 15.sp, fontWeight = FontWeight.SemiBold))
            }
            // The microphone's level, so the Story Guide sees it hears them, and what the last piece gave.
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Small("Mic", Look.Muted)
                Box(Modifier.width(120.dp).height(8.dp).background(Look.Muted.copy(alpha = 0.3f))) {
                    Box(Modifier.fillMaxWidth(micLevel.coerceIn(0f, 1f)).fillMaxHeight().background(Color(0xFF4CC38A)))
                }
            }
            if (lastPiece.isNotBlank()) Small(lastPiece, Look.Muted)
            Btn("Stop listening") { actions.stopListening() }
        }
        else -> {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.size(10.dp).background(Look.Muted, CircleShape))
                Small("Not listening", Look.Muted)
            }
            if (listening is Listening.Problem) Small(listening.message, Look.Accent)
            if (!asking) {
                Btn("Start listening…") { asking = true }
            } else {
                Small("Have the players agreed to the app listening? Sound stays on this computer.", Look.Accent)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Btn("Yes, start listening") { asking = false; actions.startListening() }
                    Btn("Not yet") { asking = false }
                }
            }
        }
    }
}

@Composable
private fun Scenes(view: AiView, actions: AiActions) {
    val map = view.map
    if (map == null) {
        Small("No context map yet. Use the prep packet below, or put a context-map.md in the story zip.", Look.Muted)
        return
    }
    val here = map.scene(view.notes.sceneId)
    Small("Scene: ${here?.name ?: "not set"}", Look.Text)
    if (here != null && here.where.isNotBlank()) Small(here.where, Look.Muted)
    val next = here?.let { map.nextScenes(it.id) }.orEmpty()
    if (next.isNotEmpty()) {
        Small("Travel (rolls for a random encounter on the road):", Look.Muted)
        next.forEach { s -> SmallBtn("Travel to ${s.name}") { actions.travelTo(s.id) } }
    }
    // Which way they set off (Danny, 2026-12-11): an 8-way compass; picking a way lists the places that lie that way.
    if (here != null && here.spots.isNotEmpty()) {
        var way by remember { mutableStateOf<org.tellersforge.screen.ai.Compass?>(null) }
        Small("Which way do they go?", Look.Muted)
        val rows = listOf(
            listOf(org.tellersforge.screen.ai.Compass.NW, org.tellersforge.screen.ai.Compass.N, org.tellersforge.screen.ai.Compass.NE),
            listOf(org.tellersforge.screen.ai.Compass.W, null, org.tellersforge.screen.ai.Compass.E),
            listOf(org.tellersforge.screen.ai.Compass.SW, org.tellersforge.screen.ai.Compass.S, org.tellersforge.screen.ai.Compass.SE),
        )
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            rows.forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    row.forEach { c ->
                        Box(Modifier.width(52.dp), contentAlignment = Alignment.Center) {
                            if (c == null) Small("•", Look.Muted)
                            else SmallBtn(if (c == way) "[${c.label}]" else c.label) { way = if (way == c) null else c }
                        }
                    }
                }
            }
        }
        way?.let { w ->
            val ahead = map.toward(here.id, w, view.notes.area)
            if (ahead.isEmpty()) Small("No known place lies ${w.words} of here on the map.", Look.Muted)
            else {
                Small("Places to the ${w.words}, nearest first:", Look.Muted)
                ahead.take(6).forEach { (s, far) -> SmallBtn("Travel to ${s.name} ($far)") { actions.travelTo(s.id); way = null } }
            }
        }
    }
    SmallBtn("Set scene: ${here?.name ?: "none"}  ›") {
        // Cycle through every scene without a roll: none → first → … → none.
        val ids = listOf<String?>(null) + map.scenes.map { it.id }
        actions.setScene(ids[(ids.indexOf(view.notes.sceneId) + 1) % ids.size])
    }
}

/** One suggestion with Accept, Edit and Decline. Edit lets the Story Guide change the words and the number first. */
@Composable
private fun Card(card: Suggestion, game: GameSave, story: StoryPack?, actions: AiActions, scenes: Map<String, String> = emptyMap()) {
    var editing by remember(card.id) { mutableStateOf(false) }
    var text by remember(card.id) { mutableStateOf(card.text) }
    val effect = card.effect
    val numberLabel = when (effect.kind) {
        EffectKind.STAT, EffectKind.ITEM -> "By"
        EffectKind.CONDITION -> "Rounds"
        EffectKind.GROUP -> "Group"
        else -> null
    }
    var number by remember(card.id) { mutableStateOf(if (effect.kind == EffectKind.CONDITION) effect.rounds.toString() else effect.by.toString()) }
    Column(
        Modifier.fillMaxWidth().border(1.dp, Look.Accent, RoundedCornerShape(4.dp)).padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Small(if (card.source == CardSource.TRAVEL) "Travel encounter" else "AI suggests", Look.Accent)
        if (!editing) {
            Small(card.text, Look.Text)
            Small(effect.describe(game, story, scenes), Look.Muted)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                SmallBtn("Accept") { actions.accept(card.id, null) }
                SmallBtn("Edit") { editing = true }
                SmallBtn("Decline") { actions.decline(card.id) }
            }
        } else {
            Field(text, 280) { text = it }
            if (numberLabel != null) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Small(numberLabel, Look.Muted)
                    Field(number, 60) { number = it }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SmallBtn("Accept edited") {
                    val n = number.trim().toIntOrNull()
                    val newEffect = when (effect.kind) {
                        EffectKind.STAT, EffectKind.ITEM -> if (n != null && n != 0) effect.copy(by = n) else effect
                        EffectKind.CONDITION -> if (n != null && n > 0) effect.copy(rounds = n) else effect
                        EffectKind.GROUP -> if (n != null && n in 1..org.tellersforge.screen.game.Game.MAX_GROUPS) effect.copy(by = n) else effect
                        else -> effect
                    }
                    editing = false
                    actions.accept(card.id, card.copy(text = text.trim().ifEmpty { card.text }, effect = newEffect))
                }
                SmallBtn("Cancel") { editing = false; text = card.text }
            }
        }
    }
}

@Composable
private fun Settings(settings: AiSettings, actions: AiActions) {
    var open by remember { mutableStateOf(false) }
    SmallBtn(if (open) "Hide AI settings" else "AI settings") { open = !open }
    if (!open) return
    var ollama by remember { mutableStateOf(settings.ollamaUrl) }
    var whisper by remember { mutableStateOf(settings.whisperUrl) }
    Small("Local AI (Ollama) address", Look.Muted)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Field(ollama, 220) { ollama = it }
        SmallBtn("Save") { actions.changeSettings { it.copy(ollamaUrl = ollama.trim()) } }
    }
    SmallBtn("Model: ${settings.model.ifBlank { "none yet" }}  ›") { actions.nextModel() }
    Small(if (settings.modelChosen) "Picked by you." else "Picked by the app (a general chat model). Click to choose another.", Look.Muted)
    Small("Whisper (whisper-server) address", Look.Muted)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Field(whisper, 220) { whisper = it }
        SmallBtn("Save") { actions.changeSettings { it.copy(whisperUrl = whisper.trim()) } }
    }
    SmallBtn(if (settings.autoTips) "Tips by themselves: on" else "Tips by themselves: off") {
        actions.changeSettings { it.copy(autoTips = !it.autoTips) }
    }
    SmallBtn("Start a new session (clears summary, tips and log)") { actions.newSession() }
}

@Composable
private fun Line() = SkinDivider()

@Composable
private fun Head(text: String) = BasicText(text, style = Look.style(color = Look.Text, fontSize = 18.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color, modifier: Modifier = Modifier) =
    BasicText(text, modifier = modifier, style = Look.style(color = color, fontSize = 13.sp))

@Composable
private fun Btn(text: String, onClick: () -> Unit) = SkinButton(text, small = false, onClick = onClick)

@Composable
private fun SmallBtn(text: String, onClick: () -> Unit) = SkinButton(text, small = true, plainFont = 13.sp, onClick = onClick)

@Composable
private fun Field(value: String, widthDp: Int, onChange: (String) -> Unit) = TextBox(value, widthDp, onChange)
