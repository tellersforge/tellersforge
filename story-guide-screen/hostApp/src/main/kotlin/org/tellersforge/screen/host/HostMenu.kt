package org.tellersforge.screen.host

import androidx.compose.runtime.Composable
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyShortcut
import androidx.compose.ui.window.FrameWindowScope
import androidx.compose.ui.window.MenuBar
import org.tellersforge.screen.game.Encounter
import org.tellersforge.screen.game.GameSave

/**
 * Everything the Story Guide can do, sorted into menus at the top of the host
 * window (Danny's design, 2026-12-10): Games works like a File menu; Clients
 * holds the devices; Contents the story, maps, pictures and looks; Play the fight
 * and the AI helper. The panels keep their buttons too.
 */
class MenuModel(
    val games: List<String>,
    val currentGame: String,
    val hasFile: Boolean,
    val seats: List<Seat>,
    val game: GameSave,
    val encounters: List<Encounter>,
    val paused: Boolean,
    val previewFirst: Boolean,
    val hasDraft: Boolean,
    val listening: Boolean,
    // Games
    val newEmptyGame: () -> Unit,
    val openWizard: () -> Unit,
    val pastePrepResult: () -> Unit,
    val openPrepFile: () -> Unit,
    val openStoryZip: () -> Unit,
    val openGameFile: () -> Unit,
    val openGame: (String) -> Unit,
    val backups: List<String>,
    val openBackup: (String) -> Unit,
    val save: () -> Unit,
    val saveAs: () -> Unit,
    val clearGame: () -> Unit,
    val quit: () -> Unit,
    // Clients
    val copyJoinLink: () -> Unit,
    val newJoinCode: () -> Unit,
    val setPaused: (Boolean) -> Unit,
    val setTable: (String, Boolean) -> Unit,
    val giveHero: (String, String?) -> Unit,
    val removeSeat: (String) -> Unit,
    val setPreviewFirst: (Boolean) -> Unit,
    val sendTableDraft: () -> Unit,
    val discardTableDraft: () -> Unit,
    // Contents
    val openMapEditor: () -> Unit,
    val addMap: () -> Unit,
    val pickTablePicture: () -> Unit,
    val addTablePictures: () -> Unit = {},
    val addStoryHeroes: () -> Unit,
    val nextLook: () -> Unit,
    val previousLook: () -> Unit,
    val storyLook: () -> Unit,
    // Play
    val startEncounter: (String) -> Unit,
    val nextTurn: () -> Unit,
    val endFight: () -> Unit,
    val startListening: () -> Unit,
    val stopListening: () -> Unit,
    val copyPrepPacket: () -> Unit,
    val copyAskAi: () -> Unit,
    // View
    val layout: PanelLayout,
    val setLayout: (PanelLayout) -> Unit,
)

@Composable
fun FrameWindowScope.HostMenuBar(m: MenuModel) = MenuBar {
    Menu("Games", mnemonic = 'G') {
        Menu("New game") {
            Item("Empty game…", onClick = m.newEmptyGame)
            Menu("Game prep") {
                Item("Send to AI wizard…", onClick = m.openWizard)
            }
            Menu("Import game packet") {
                Item("Open the AI's prep zip…", onClick = m.openPrepFile)
                Item("Paste the AI's reply", onClick = m.pastePrepResult)
                Item("Open a story zip…", onClick = m.openStoryZip)
            }
        }
        Item("Open game file…", onClick = m.openGameFile, shortcut = KeyShortcut(Key.O, ctrl = true))
        Menu("Open recent") {
            m.games.forEach { name -> Item(if (name == m.currentGame) "• $name" else name, onClick = { m.openGame(name) }) }
        }
        // Copies kept before a clear or before opening over a game, newest first: one click brings one back.
        Menu("Open a backup") {
            if (m.backups.isEmpty()) Item("No backups yet", enabled = false, onClick = {})
            m.backups.forEach { name -> Item(name, onClick = { m.openBackup(name) }) }
        }
        Separator()
        Item("Save game", onClick = m.save, shortcut = KeyShortcut(Key.S, ctrl = true))
        Item("Save game as…", onClick = m.saveAs, shortcut = KeyShortcut(Key.S, ctrl = true, shift = true))
        Separator()
        Item("Clear game (blank slate)…", onClick = m.clearGame)
        Separator()
        Item("Quit", onClick = m.quit, shortcut = KeyShortcut(Key.Q, ctrl = true))
    }
    Menu("Clients", mnemonic = 'C') {
        Item("Copy join link", onClick = m.copyJoinLink)
        Item("New join code (old QR codes stop working)", onClick = m.newJoinCode)
        CheckboxItem("Pause joining", checked = m.paused, onCheckedChange = m.setPaused)
        Separator()
        if (m.seats.isEmpty()) Item("No seats yet", enabled = false, onClick = {})
        m.seats.forEach { seat ->
            val hero = m.game.heroes.firstOrNull { it.id == seat.heroId }?.name
            Menu("Seat ${seat.number}: ${seat.deviceName}" + when { seat.table -> " (Table)"; hero != null -> " ($hero)"; else -> "" }) {
                CheckboxItem("Table screen", checked = seat.table, onCheckedChange = { m.setTable(seat.seatId, it) })
                if (!seat.table) Menu("Hero") {
                    m.game.heroes.forEach { h -> Item(if (h.id == seat.heroId) "• ${h.name}" else h.name, onClick = { m.giveHero(seat.seatId, h.id) }) }
                    Item("No hero", onClick = { m.giveHero(seat.seatId, null) })
                }
                Item("Remove seat", onClick = { m.removeSeat(seat.seatId) })
            }
        }
        Separator()
        Menu("Table screen") {
            CheckboxItem("Preview first", checked = m.previewFirst, onCheckedChange = m.setPreviewFirst)
            Item("Send preview to Table", enabled = m.hasDraft, onClick = m.sendTableDraft)
            Item("Discard preview", enabled = m.hasDraft, onClick = m.discardTableDraft)
        }
    }
    Menu("Contents", mnemonic = 'O') {
        Menu("Story") {
            Item("Open story zip…", onClick = m.openStoryZip)
            Item("Add the story's heroes", onClick = m.addStoryHeroes)
        }
        Menu("Maps") {
            Item("Show the Map panel", onClick = m.openMapEditor, shortcut = KeyShortcut(Key.M, ctrl = true))
            Item("Add a map to this game…", onClick = m.addMap)
        }
        Menu("Pictures") {
            Item("Add pictures to this game (files or a PDF)…", onClick = m.addTablePictures)
            Item("Show a picture file on the Table…", onClick = m.pickTablePicture)
        }
        Menu("Look") {
            Item("Next look", onClick = m.nextLook)
            Item("Previous look", onClick = m.previousLook)
            Item("Use the story's look", onClick = m.storyLook)
        }
    }
    Menu("View", mnemonic = 'V') {
        val l = m.layout
        PanelId.entries.forEach { p ->
            Menu(p.label) {
                CheckboxItem("Show", checked = l.shown(p), onCheckedChange = { m.setLayout(l.setShown(p, it)) })
                Separator()
                PanelLayout.COLUMN_NAMES.forEachIndexed { c, name ->
                    RadioButtonItem(name, selected = !l.poppedOut(p) && l.column(p) == c, onClick = { m.setLayout(l.moveTo(p, c)) })
                }
                CheckboxItem("In its own window", checked = l.poppedOut(p), onCheckedChange = { m.setLayout(l.setPopped(p, it)) })
                Separator()
                Item("Move up", enabled = !l.poppedOut(p), onClick = { m.setLayout(l.shift(p, -1)) })
                Item("Move down", enabled = !l.poppedOut(p), onClick = { m.setLayout(l.shift(p, 1)) })
            }
        }
        Separator()
        Item("Show all panels", onClick = { m.setLayout(l.copy(hidden = emptySet())) })
        Item("Reset the layout", onClick = { m.setLayout(PanelLayout()) })
    }
    Menu("Play", mnemonic = 'P') {
        Menu("Start an encounter") {
            if (m.encounters.isEmpty()) Item("The story has no encounters", enabled = false, onClick = {})
            m.encounters.forEach { e -> Item(e.name, onClick = { m.startEncounter(e.id) }) }
        }
        Item("Next turn", enabled = m.game.combat != null, onClick = m.nextTurn, shortcut = KeyShortcut(Key.N, ctrl = true))
        Item("End fight", enabled = m.game.combat != null, onClick = m.endFight)
        Separator()
        Menu("AI helper") {
            if (m.listening) Item("Stop listening", onClick = m.stopListening) else Item("Start listening…", onClick = m.startListening)
            Item("Copy prep packet (from the story file)", onClick = m.copyPrepPacket)
            Item("Copy \"Ask AI\" packet", onClick = m.copyAskAi)
        }
    }
}
