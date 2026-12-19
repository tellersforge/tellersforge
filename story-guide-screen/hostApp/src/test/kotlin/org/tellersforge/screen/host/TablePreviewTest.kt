package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.tellersforge.screen.game.TableShow

/** The Story Guide sees the Table screen first and decides what to send. */
class TablePreviewTest {
    private val dir = Files.createTempDirectory("tf-preview").toFile()
    private val table = HostTable(File(dir, "game-state.json"))

    @Test
    fun changesWaitInThePreviewUntilSent() {
        assertTrue(table.previewFirst.value)
        table.proposeTableShow(TableShow(place = "The diner", situation = "Smoke on the road."))
        // The Table and the players see nothing yet; the preview shows it.
        assertEquals("", table.tableFor(1, "Game").table!!.place)
        assertEquals("The diner", table.tablePreview("Game").place)
        assertEquals("The diner", table.tableDraft.value!!.place)
        // A second change builds on the draft.
        table.proposeTableShow(table.tableShowOrDraft().copy(picture = "wiki/Images/x.jpg", pictureName = "BE039 Bestiary Bearded Drake"))
        assertEquals("Bearded Drake", table.tablePreview("Game").overlayName)
        assertTrue(table.picturesInPlay().isEmpty())
        table.sendTableDraft()
        assertNull(table.tableDraft.value)
        assertEquals("The diner", table.tableFor(1, "Game").table!!.place)
        assertEquals(setOf("wiki/Images/x.jpg"), table.picturesInPlay())
        dir.deleteRecursively()
    }

    @Test
    fun discardKeepsTheTableAndOffSendsAtOnce() {
        table.proposeTableShow(TableShow(place = "Camp"))
        table.discardTableDraft()
        assertNull(table.tableDraft.value)
        assertEquals("", table.tableShow().place)
        // Turning "Preview first" off sends what waits, and later changes go straight on.
        table.proposeTableShow(TableShow(place = "Camp"))
        table.setPreviewFirst(false)
        assertEquals("Camp", table.tableShow().place)
        table.proposeTableShow(TableShow(place = "Road"))
        assertEquals("Road", table.tableShow().place)
        assertNull(table.tableDraft.value)
        dir.deleteRecursively()
    }

    @Test
    fun zoomOnThePreviewWaitsForSendEvenWithPreviewFirstOff() {
        table.setPreviewFirst(false)
        table.draftTableShow(TableShow(place = "Zoomed"))
        assertEquals("", table.tableShow().place)
        assertEquals("Zoomed", table.tableDraft.value?.place)
        table.sendTableDraft()
        assertEquals("Zoomed", table.tableShow().place)
        assertNull(table.tableDraft.value)
        dir.deleteRecursively()
    }

    @Test
    fun theSamePictureAddedAgainIsKeptOnce() {
        val pic = File(dir, "page.jpg").apply { writeBytes(byteArrayOf(1, 2, 3)) }
        val key = table.addMap(pic, "White map, page 1")
        assertEquals(key, table.addMap(pic, "White map, page 1"))
        assertEquals(1, table.mapsFolder.list()!!.size)
        // A book picture is kept out of the map list but offered for the Table.
        val poster = File(dir, "poster.jpg").apply { writeBytes(byteArrayOf(4, 5)) }
        table.addMap(poster, "Poster", isMap = false)
        assertEquals(listOf(true, false), table.view.value.addedMaps.map { it.isMap })
        dir.deleteRecursively()
    }
}
