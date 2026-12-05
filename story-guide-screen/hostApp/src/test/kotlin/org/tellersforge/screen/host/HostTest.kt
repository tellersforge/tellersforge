package org.tellersforge.screen.host

import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.RGBLuminanceSource
import com.google.zxing.common.HybridBinarizer
import com.google.zxing.qrcode.QRCodeReader
import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.Hello
import org.tellersforge.screen.connect.JoinLink

/** Automatic checks for the host's saved games, its front door and its QR code. */
class HostTest {
    private fun tempStore() = GameStore(Files.createTempDirectory("tf-games").toFile())

    @Test
    fun sameGameKeepsTheSameIdAndKeyAfterARestart() {
        val store = tempStore()
        val first = store.openOrCreate("The Ember Bridge")
        // A fresh GameStore on the same folder is like opening the app again days later.
        val again = GameStore(store.folder).openOrCreate("The Ember Bridge")
        assertEquals(first, again)
        assertEquals(1, store.all().size)
    }

    @Test
    fun newJoinKeyIsSaved() {
        val store = tempStore()
        val card = store.openOrCreate("The Ember Bridge")
        val renewed = store.renewJoinKey(card)
        assertNotEquals(card.joinKey, renewed.joinKey)
        assertEquals(renewed, GameStore(store.folder).openOrCreate("The Ember Bridge"))
    }

    @Test
    fun hostAnswersWhoAreYouWithoutGivingAwayTheKey() = runBlocking {
        val card = tempStore().openOrCreate("The Ember Bridge")
        val server = HostServer({ card }, SeatBook(Files.createTempFile("seats", ".json").toFile()), HostTable(Files.createTempFile("state", ".json").toFile().apply { delete() }))
        val port = server.start(preferredPort = 47900)
        try {
            val text = HttpClient(CIO).use { it.get("http://127.0.0.1:$port/tf/hello").bodyAsText() }
            val hello = Json.decodeFromString(Hello.serializer(), text)
            assertEquals(card.gameId, hello.gameId)
            assertEquals("The Ember Bridge", hello.gameName)
            assertFalse(text.contains(card.joinKey), "The join key is never sent out.")
        } finally {
            server.stop()
        }
    }

    @Test
    fun hostServesTheBrowserPlayerPage() = runBlocking {
        val card = tempStore().openOrCreate("The Ember Bridge")
        val server = HostServer({ card }, SeatBook(Files.createTempFile("seats", ".json").toFile()), HostTable(Files.createTempFile("state", ".json").toFile().apply { delete() }))
        val port = server.start(preferredPort = 47920)
        try {
            HttpClient(CIO) { followRedirects = true }.use { client ->
                val page = client.get("http://127.0.0.1:$port/play")
                assertEquals("text/html", page.headers["Content-Type"]?.substringBefore(';'))
                val text = page.bodyAsText()
                assertTrue("/tf/sheet" in text && "/tf/join" in text, "The page uses the same doors as the phone app.")
                assertFalse(text.contains(card.joinKey), "The page itself never carries the join key.")
                assertEquals(text, client.get("http://127.0.0.1:$port/").bodyAsText(), "The plain address leads to the page.")
                assertEquals("image/png", client.get("http://127.0.0.1:$port/icon.png").headers["Content-Type"], "The page's icon is the d20.")
            }
        } finally {
            server.stop()
        }
    }

    @Test
    fun theQrCodesWebLinkScansBackToo() {
        val card = tempStore().openOrCreate("Teller's Forge: Ünder the Bridge")
        val link = JoinLink.of(card, "192.168.1.20", 47820)
        assertEquals(link, JoinLink.parse(scan(QrCode.grid(link.toWebText()))))
    }

    @Test
    fun busyPortIsSkipped() {
        val card = tempStore().openOrCreate("The Ember Bridge")
        java.net.ServerSocket(47910).use {
            val server = HostServer({ card }, SeatBook(Files.createTempFile("seats", ".json").toFile()), HostTable(Files.createTempFile("state", ".json").toFile().apply { delete() }))
            try {
                assertEquals(47911, server.start(preferredPort = 47910))
            } finally {
                server.stop()
            }
        }
    }

    @Test
    fun qrCodeScansBackToTheSameJoinLink() {
        // Codes are random, so try many games: one lucky code must not hide a bad one.
        val store = tempStore()
        repeat(200) { i ->
            val card = store.openOrCreate("The Ember Bridge $i")
            val link = JoinLink.of(card, "192.168.1.${i % 250}", 47820)
            assertEquals(link, JoinLink.parse(scan(QrCode.grid(link.toText()))), "Game ${card.gameId}")
        }
    }

    /**
     * Draws the grid as a clean picture, 8 pixels per dot, and reads it the way a
     * scanner reads a printed code. PURE_BARCODE tells the reader the picture is a
     * perfect code with nothing around it, so it never guesses at blur or shadows.
     */
    private fun scan(grid: List<BooleanArray>): String {
        val scale = 8
        val size = grid.size * scale
        val pixels = IntArray(size * size) { i ->
            if (grid[(i / size) / scale][(i % size) / scale]) 0xFF000000.toInt() else 0xFFFFFFFF.toInt()
        }
        val bitmap = BinaryBitmap(HybridBinarizer(RGBLuminanceSource(size, size, pixels)))
        val hints = mapOf(DecodeHintType.PURE_BARCODE to true, DecodeHintType.TRY_HARDER to true)
        return QRCodeReader().decode(bitmap, hints).text
    }

    @Test
    fun pretendNetworkCardsAreSkipped() {
        assertTrue(Network.isHomeCard("wlan0", "Intel(R) Wi-Fi 6 AX201 160MHz"))
        assertTrue(Network.isHomeCard("eth3", "Realtek PCIe GbE Family Controller"))
        assertFalse(Network.isHomeCard("eth7", "VirtualBox Host-Only Ethernet Adapter"))
        assertFalse(Network.isHomeCard("eth9", "Hyper-V Virtual Ethernet Adapter"))
        assertFalse(Network.isHomeCard("docker0", ""))
        assertEquals(listOf("192.168.1.20", "10.0.0.5", "172.20.1.1"), listOf("172.20.1.1", "10.0.0.5", "192.168.1.20").sortedBy(Network::rank))
    }
}
