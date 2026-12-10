package org.tellersforge.screen.host

import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import java.io.File
import java.nio.file.Files
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.coroutines.runBlocking
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.connect.SheetReply
import org.tellersforge.screen.game.TableShow
import org.tellersforge.screen.game.setAttack

/** The Table screen shows the picture of the enemy in the spotlight, and only pictures in play are served. */
class PictureTest {
    private val wikiDir = Files.createTempDirectory("wiki").toFile().apply {
        resolve("Bestiary").mkdirs(); resolve("Images").mkdirs()
        resolve("Images/BE-1-rat.jpg").writeBytes(ByteArray(2048) { 7 })
        resolve("secret.txt").writeText("not for phones")
        resolve("Bestiary/mill-rat.md").writeText(
            """
            # Mill rat
            ![Mill rat](../Images/BE-1-rat.jpg){.illus}
            ## Stat block
            - **Attack** 9 · **Parry** — · **Dodge** 9 · **Armour** 0 · **Life** 4 · **Threat** minor
            - **Attributes:** STR 3 COU 14
            """.trimIndent(),
        )
    }
    private val wiki = WikiLibrary(wikiDir)
    private val store = GameStore(Files.createTempDirectory("tf-games").toFile())
    private val card = store.openOrCreate("The Ember Bridge")
    private val seats = store.seatBook(card)
    private val table = store.table(card).apply { addSampleHeroesIfEmpty() }
    private val pictures = Pictures(wiki) { null }.apply { shown = { table.tableShow() } }
    private val server = HostServer({ card }, seats, table, pictures)
    private val http = HttpClient(CIO)
    private val phone = HostClient(http)

    @AfterTest
    fun tidyUp() {
        server.stop(); http.close(); wikiDir.deleteRecursively()
    }

    private fun tableSeat(port: Int): SeatTicket = runBlocking {
        val link = JoinLink.of(card, "127.0.0.1", server.start(port))
        assertIs<Answer.Yes<SeatTicket>>(phone.join(link, "Tablet")).value.also { seats.setTable(it.seatId, true) }
    }

    @Test
    fun wikiCreaturesCarryTheirPicture() {
        assertEquals("wiki/Images/BE-1-rat.jpg", wiki.creatures.single().creature.picture)
    }

    @Test
    fun placeholderPicturesCountAsNone() {
        wikiDir.resolve("Images/BE-1-rat.jpg").writeBytes(byteArrayOf(1))
        assertEquals("", WikiLibrary(wikiDir).creatures.single().creature.picture)
    }

    @Test
    fun theTableShowsTheEnemyInTheSpotlightAndCanFetchItsPicture() {
        val t = tableSeat(48210)
        table.addCreature(wiki.creatures.single().creature) // Courage 14: the rat goes first
        val view = runBlocking { assertIs<Answer.Yes<SheetReply>>(phone.sheet(t, 0)).value }.table!!
        assertEquals("Mill rat", view.spotlightName)
        assertEquals("wiki/Images/BE-1-rat.jpg", view.spotlightPicture)
        assertContentEquals(ByteArray(2048) { 7 }, assertIs<Answer.Yes<ByteArray>>(runBlocking { phone.picture(t, view.spotlightPicture!!) }).value)
        // The attack target wins over whose turn it is only when it's an enemy with a picture.
        table.updateFight { it.setAttack("hero:bill", "creature:mill-rat") }
        assertEquals("Mill rat", runBlocking { assertIs<Answer.Yes<SheetReply>>(phone.sheet(t, 0)).value }.table!!.spotlightName)
    }

    @Test
    fun onlyPicturesInPlayAreServed() {
        val t = tableSeat(48220)
        assertIs<Answer.No>(runBlocking { phone.picture(t, "wiki/Images/BE-1-rat.jpg") }, "No fight yet")
        table.addCreature(wiki.creatures.single().creature)
        assertIs<Answer.No>(runBlocking { phone.picture(t, "wiki/secret.txt") })
        assertIs<Answer.No>(runBlocking { phone.picture(t, "wiki/../../etc/passwd") })
        assertNull(Pictures(wiki) { null }.bytes("wiki/../secret.txt"))
        assertTrue(Pictures(wiki) { null }.bytes("wiki/Images/BE-1-rat.jpg")!!.isNotEmpty())
    }

    @Test
    fun theTableGetsTheMapOrSceneryTheStoryGuidePutUpAndNothingElse() {
        val t = tableSeat(48221)
        val map = File(wikiDir.parentFile, "tf-map-${System.nanoTime()}.png").apply { writeBytes(ByteArray(512) { 3 }) }
        try {
            val key = Pictures.shownKey(map, 1)
            assertIs<Answer.No>(runBlocking { phone.picture(t, key) }, "Not on the Table yet")
            table.setTableShow(TableShow("Sunburn Springs", "Morning.", key, "Local map", map.absolutePath))
            val view = assertIs<Answer.Yes<SheetReply>>(runBlocking { phone.sheet(t, 0) }).value.table!!
            assertEquals("Sunburn Springs", view.place)
            // A plain picture (not a map) shows over the map.
            assertEquals(key, view.overlayPicture)
            assertContentEquals(map.readBytes(), assertIs<Answer.Yes<ByteArray>>(runBlocking { phone.picture(t, key) }).value)
            // An old key, or one made up by a phone, gets nothing.
            assertIs<Answer.No>(runBlocking { phone.picture(t, Pictures.shownKey(map, 2)) })
            table.setTableShow(TableShow())
            assertIs<Answer.No>(runBlocking { phone.picture(t, key) }, "Taken down")
        } finally {
            map.delete()
        }
    }
}
