package org.tellersforge.screen.host

import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import java.awt.Color
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.File
import java.nio.file.Files
import javax.imageio.ImageIO
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.connect.SheetReply
import org.tellersforge.screen.game.FogStroke
import org.tellersforge.screen.game.MapPick
import org.tellersforge.screen.game.MapSpot
import org.tellersforge.screen.game.MapState

/** Maps with hidden areas, end to end: the editor, the painting, and what the Table can fetch. */
class MapTest {
    private val dir = Files.createTempDirectory("tf-map").toFile()
    private val store = GameStore(File(dir, "games"))
    private val card = store.openOrCreate("Map Night")
    private val seats = store.seatBook(card)
    private val story = StoryZip.bundled("eggs-over-sunburn")!!
    private val table = store.table(card, story.pack)
    private val pictures = Pictures(WikiLibrary(null)) { story }.apply { shown = { table.tableShow() } }
    private val server = HostServer({ card }, seats, table, pictures)
    private val http = HttpClient(CIO)
    private val phone = HostClient(http)

    @AfterTest
    fun tidyUp() { server.stop(); http.close(); dir.deleteRecursively() }

    /** A map: white on the left half, red on the right. */
    private fun twoColourMap(): File = File(dir, "two.png").apply {
        val img = BufferedImage(400, 200, BufferedImage.TYPE_INT_RGB)
        val g = img.createGraphics()
        g.color = Color.WHITE; g.fillRect(0, 0, 200, 200)
        g.color = Color.RED; g.fillRect(200, 0, 200, 200)
        g.dispose()
        ImageIO.write(img, "png", this)
    }

    private fun tableSeat(port: Int): SeatTicket = runBlocking {
        val link = JoinLink.of(card, "127.0.0.1", server.start(port))
        assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Tablet")).value.also { seats.setTable(it.seatId, true) }
    }

    @Test
    fun theTestStoryShipsTwoMaps() {
        assertEquals(listOf("Test region map", "Test town map"), story.pack.pictures.map { it.name })
        assertNotNull(pictures.picture("r", story.pack.pictures[0].key))
    }

    @Test
    fun hiddenPartsArePaintedBlackUncoveredPartsShowTheMap() {
        val map = ImageIO.read(twoColourMap())
        val state = MapState().withStroke(FogStroke(radius = 0.06f, points = listOf(0.25f, 0.5f)))
        val out = MapPainter.table(map, state)
        assertEquals(Color.WHITE.rgb, out.getRGB(100, 100), "uncovered: the map shows")
        assertTrue(Color(out.getRGB(300, 100)).red < 30, "hidden: black, not red")
        // Uncover all: the whole map.
        assertEquals(Color.RED.rgb, MapPainter.table(map, state.copy(fog = false)).getRGB(300, 100))
        // Cover again over the same spot.
        val covered = state.withStroke(FogStroke(hide = true, radius = 0.1f, points = listOf(0.25f, 0.5f)))
        assertTrue(Color(MapPainter.table(map, covered).getRGB(100, 100)).red < 30)
    }

    @Test
    fun zoomShowsOnlyPartOfTheMap() {
        val map = ImageIO.read(twoColourMap())
        val out = MapPainter.table(map, MapState(fog = false).zoomedBy(2f).centeredOn(0.9f, 0.5f))
        assertEquals(200, out.width)
        assertEquals(Color.RED.rgb, out.getRGB(10, 50))
    }

    @Test
    fun theGuideSeesTheMapCleanUnlessHoldingShowFog() {
        val map = ImageIO.read(twoColourMap())
        val state = MapState(marker = MapSpot(0.1f, 0.1f))
        assertEquals(Color.RED.rgb, MapPainter.guide(map, state, showFog = false).getRGB(300, 100))
        val shaded = Color(MapPainter.guide(map, state, showFog = true).getRGB(300, 100))
        assertTrue(shaded.red in 40..200, "fog shaded but the map still shows: ${shaded.red}")
    }

    @Test
    fun theTableGetsOnlyThePaintedMapAfterTheStoryGuideSendsIt() {
        val t = tableSeat(48330)
        val pick = story.pack.pictures.first()
        table.editMap(MapPick(pick.key, pick.name))
        table.updateMapDraft { it.withStroke(FogStroke(radius = 0.1f, points = listOf(0.5f, 0.5f))) }
        val before = assertIs<Answer.Yes<SheetReply>>(runBlocking { phone.sheet(t, 0) }).value.table!!
        assertEquals(null, before.picture, "Editing alone shows nothing")
        assertIs<Answer.No>(runBlocking { phone.picture(t, pick.key) })

        table.showMapOnTable()
        val view = assertIs<Answer.Yes<SheetReply>>(runBlocking { phone.sheet(t, 0) }).value.table!!
        val key = view.picture!!
        assertTrue(key.startsWith("map/"))
        val jpeg = assertIs<Answer.Yes<ByteArray>>(runBlocking { phone.picture(t, key) }).value
        val img = ImageIO.read(ByteArrayInputStream(jpeg))
        assertTrue(Color(img.getRGB(5, 5)).red < 40, "corner still hidden")
        // The map picture itself stays out of reach, and so do old paintings.
        assertIs<Answer.No>(runBlocking { phone.picture(t, pick.key) })
        table.setMapLive(true)
        table.updateMapDraft { it.copy(marker = MapSpot(0.5f, 0.5f)) }
        assertIs<Answer.No>(runBlocking { phone.picture(t, key) })
        table.takeMapOffTable()
        assertEquals(null, assertIs<Answer.Yes<SheetReply>>(runBlocking { phone.sheet(t, 0) }).value.table!!.picture)
    }
}
