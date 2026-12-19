package org.tellersforge.screen.host

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.max
import androidx.compose.ui.unit.sp
import java.io.File
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.SkinButton
import org.tellersforge.screen.screens.SkinWall
import org.tellersforge.screen.screens.skinPanel
import org.tellersforge.screen.screens.skinPanelContent
import org.tellersforge.screen.screens.skinPanelInset
import org.tellersforge.screen.screens.skinPanelPadding

/** What the "Send to AI" wizard collects, and what it hands back to the host to do. */
class WizardActions(
    /** Gathers the files, copies the packet and opens the folder; returns what to tell the Story Guide. */
    val prepare: (books: List<File>, maps: List<File>, sheets: List<File>, askFirst: Boolean, brief: WorldBrief?, realPlace: String?) -> String,
    /** Opens the AI's web page in the browser picked in the AI helper; returns a problem to show, or null. */
    val openAi: (String) -> String?,
    /** Makes the game from the AI's reply on the clipboard; returns what happened. */
    val pasteReply: () -> String,
    /** Makes the game from the AI's reply saved as Markdown files; returns what happened. */
    val openReply: () -> String,
    /** Closes the wizard and goes to the new game. */
    val finish: () -> Unit = {},
)

/**
 * Game prep > Send to AI: step by step, the Story Guide picks the AI, the book
 * files, the maps and the character sheets, and whether the AI may ask questions
 * first. The app gathers them, copies a packet and opens the AI; the AI's reply,
 * pasted back, becomes the game (story, context map, maps, pictures, drawn maps).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PrepWizard(actions: WizardActions) = SkinWall(Modifier.fillMaxSize()) {
    var step by remember { mutableStateOf(0) }
    var ai by remember { mutableStateOf("Claude") }
    var books by remember { mutableStateOf(emptyList<File>()) }
    var maps by remember { mutableStateOf(emptyList<File>()) }
    var sheets by remember { mutableStateOf(emptyList<File>()) }
    var askFirst by remember { mutableStateOf(true) }
    val briefs = remember { runCatching { WorldBrief.builtIn() }.getOrDefault(emptyList()) }
    var brief by remember { mutableStateOf<WorldBrief?>(briefs.firstOrNull()) }
    var isReal by remember { mutableStateOf(false) }
    var realName by remember { mutableStateOf("") }
    var message by remember { mutableStateOf<String?>(null) }
    val steps = listOf("AI", "Book", "Maps", "Character sheets", "Questions and setting", "Send", "Paste the reply")
    // The text sits on a panel (parchment, card, plate or the skin's page), never straight on the wall:
    // on a dark wall, such as wood planks, the panel's ink can't be read (Danny, 2026-12-11).
    val inset = skinPanelInset()
    Column(Modifier.fillMaxSize().padding(16.dp).skinPanel("prep").padding(inset).clipToBounds().verticalScroll(rememberScrollState())) {
    Column(
        Modifier.fillMaxWidth().skinPanelContent("prep").padding(max(0.dp, skinPanelPadding() - inset)),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Say("Game prep: send to AI", Look.Text, 22, bold = true)
        Say(steps.mapIndexed { i, s -> if (i == step) "[${i + 1}. $s]" else "${i + 1}. $s" }.joinToString("   "), Look.Text, 13)
        when (step) {
            0 -> {
                Say("Which AI will read the book? Use its most capable model (such as Claude Opus): the bigger the model, the better the maps and the game data.", Look.Text)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    OnlineAi.services.keys.forEach { name -> SkinButton(if (name == ai) "• $name" else name, small = true) { ai = name } }
                }
                // A way straight to the import (Danny, 2026-12-11: with a zip already made, there was no way past the steps).
                Say("Already have the AI's prep zip? Skip straight to opening it.", Look.Text)
                SkinButton("I already have the zip ›", small = true) { message = null; step = 6 }
            }
            1 -> FileStep(
                "The adventure book: PDF, Word, ODT, RTF, text, Markdown or EPUB, or a Google Docs shortcut (.gdoc; the AI then has to open its link). Pick one or more.",
                books, BookPrep.BOOK_TYPES + BookPrep.LINK_TYPES, "Pick the adventure book",
            ) { books = it; if (it.isNotEmpty()) message = null }
            2 -> FileStep(
                "Maps to hand the AI besides the ones printed in the book: pictures, PDFs or SVG files. Maps already in this game go along by themselves. You can skip this.",
                maps, BookPrep.PICTURE_TYPES + "pdf", "Pick maps",
            ) { maps = it }
            3 -> FileStep(
                "The heroes' character sheets (PDF, Word or pictures). The AI makes one hero for each. You can skip this.",
                sheets, BookPrep.BOOK_TYPES + BookPrep.PICTURE_TYPES, "Pick character sheets",
            ) { sheets = it }
            4 -> {
                Say("May the AI ask you a few questions before it writes (where the game starts, which heroes play, house rules)?", Look.Text)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SkinButton(if (askFirst) "• Yes, ask me first" else "Yes, ask me first", small = true) { askFirst = true }
                    SkinButton(if (!askFirst) "• No, go straight on" else "No, go straight on", small = true) { askFirst = false }
                }
                Say("Which setting is the book in? Its world brief tells the AI the era, how places are built and how towns are laid out.", Look.Text)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    briefs.forEach { b -> SkinButton(if (b == brief) "• ${b.title}" else b.title, small = true) { brief = b } }
                    SkinButton(if (brief == null) "• None" else "None", small = true) { brief = null }
                }
                Say("Is the map an adaptation of a real place? Then the AI may use the real world's roads, rivers, ground and landmarks, and doesn't have to follow the book's map strictly.", Look.Text)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    SkinButton(if (!isReal) "• No, follow the map" else "No, follow the map", small = true) { isReal = false }
                    SkinButton(if (isReal) "• Yes, a real place" else "Yes, a real place", small = true) { isReal = true }
                }
                if (isReal) {
                    Say("Which place? (for example Yellowstone National Park). You can leave it blank if the book says.", Look.Text)
                    TextBox(realName, 320) { realName = it }
                }
            }
            5 -> {
                // The book by name and size, so a wrong pick shows (2026-12-11: a battery-box PDF went instead of the adventure).
                val bookNames = remember(books) { books.joinToString("; ") { f -> f.name + (if (f.extension.equals("pdf", true)) runCatching { " (${MapIntake.pageCount(f)} pages)" }.getOrDefault("") else "") } }
                Say("Book: ${bookNames.ifEmpty { "none picked" }}", Look.Live, bold = true)
                Say("Ready: ${books.size} book file(s), ${maps.size} extra map(s), ${sheets.size} character sheet(s). Questions first: ${if (askFirst) "yes" else "no"}. Setting: ${brief?.title ?: "none"}. Real place: ${if (isReal) realName.ifBlank { "yes" } else "no"}.", Look.Text)
                Say("Send copies the packet, opens the folder with the files, and opens $ai. In $ai: start a new chat, drag every file from the folder in, paste, and send. The instructions are also in the folder as \"${BookPrep.INSTRUCTIONS_FILE}\", so if the paste comes out empty or wrong, type \"Follow ${BookPrep.INSTRUCTIONS_FILE}\" instead. Answer its questions if it asks. When it is done, download the zip it made.", Look.Text)
                SkinButton("Send") {
                    // The AI can't make a game without the book.
                    if (books.isEmpty()) { message = "Pick the book first (step 2: Book)."; step = 1; return@SkinButton }
                    val prepared = actions.prepare(books, maps, sheets, askFirst, brief, if (isReal) realName else null)
                    val url = OnlineAi.services[ai].orEmpty()
                    message = prepared + (if (url.isNotEmpty()) actions.openAi(url)?.let { " $it" }.orEmpty() else "")
                    step = 6
                }
            }
            else -> {
                Say("The AI hands everything back in one zip: download it and press Open the prep zip. If it wrote the reply in the chat instead, copy all of it and press Paste the reply. If it stopped with \"${org.tellersforge.screen.ai.PrepReply.MORE_MAPS}\", tell it to continue and open (or paste) that part too.", Look.Text)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    SkinButton("Open the prep zip…") { message = actions.openReply() }
                    SkinButton("Paste the reply") { message = actions.pasteReply() }
                }
            }
        }
        val made = message?.contains(MADE) == true
        if (made) {
            // A clear finish (Danny, 2026-12-11: after the import nothing said it was done, so it looked like nothing happened).
            Say("Your game is ready.", Look.Live, size = 22, bold = true)
            SkinButton("Start the game") { actions.finish() }
            message?.let { Say(it, Look.Muted) }
        } else message?.let { Say(it, Look.Text, bold = true) }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (step > 0) SkinButton("‹ Back", small = true) { step -= 1 }
            if (step < 5) SkinButton("Next ›", small = true) {
                // The AI can't make a game without the book, so that step can't be skipped.
                if (step == 1 && books.isEmpty()) message = "Pick the book first." else step += 1
            }
        }
    }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FileStep(text: String, files: List<File>, types: Set<String>, title: String, onFiles: (List<File>) -> Unit) {
    Say(text, Look.Text)
    files.forEach { f ->
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Say(f.name, Look.Text)
            SkinButton("Remove", small = true) { onFiles(files - f) }
        }
    }
    SkinButton("Add files…", small = true) {
        val dialog = java.awt.FileDialog(null as java.awt.Frame?, title, java.awt.FileDialog.LOAD)
        dialog.directory = GameFiles.standardFolder(GameFiles.IMPORTS).path
        dialog.isMultipleMode = true
        dialog.setFilenameFilter { _, name -> name.substringAfterLast('.').lowercase() in types }
        dialog.isVisible = true
        onFiles((files + dialog.files.orEmpty().filter { it.isFile }).distinctBy { it.absolutePath })
    }
}

@Composable
private fun Say(text: String, color: Color, size: Int = 15, bold: Boolean = false) =
    BasicText(text, style = Look.style(color = color, fontSize = size.sp, fontWeight = if (bold) FontWeight.SemiBold else null))

/** How the host's import message starts when the game was made. */
private const val MADE = "Made the story"
