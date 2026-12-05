package org.tellersforge.screen.connect

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNull

/** Automatic checks for the game ID card and the QR code text. */
class ConnectTest {
    @Test
    fun theWebJoinLinkOpensThePlayPageAndTheAppReadsItToo() {
        val link = JoinLink("ABC234", "KEY234KEY234KEY234KEY234", "Teller's Forge: Ünder the Bridge & Co", "192.168.1.20", 47820)
        val web = link.toWebText()
        assertEquals(true, web.startsWith("http://192.168.1.20:47820/play#v=1&game=ABC234&key="), web)
        assertEquals(link, JoinLink.parse(web))
        val v6 = link.copy(host = "fe80::1")
        assertEquals(v6, JoinLink.parse(v6.toWebText()))
        assertNull(JoinLink.parse("http://192.168.1.20:47820/other#v=1&game=A&key=K&name=N"), "Only the play page counts.")
        assertNull(JoinLink.parse("http://192.168.1.20:47820/play"), "No game details, no join.")
    }

    @Test
    fun newGameGetsAnIdAndASecretKey() {
        val card = GameCard.new("The Ember Bridge", Random(1))
        assertEquals(GameCard.ID_LENGTH, card.gameId.length)
        assertEquals(GameCard.KEY_LENGTH, card.joinKey.length)
        assertNotEquals(card.gameId, GameCard.new("The Ember Bridge", Random(2)).gameId, "Two games never share an id.")
    }

    @Test
    fun newJoinKeyKeepsTheSameGame() {
        val card = GameCard.new("The Ember Bridge", Random(1))
        val renewed = card.withNewJoinKey(Random(9))
        assertEquals(card.gameId, renewed.gameId)
        assertNotEquals(card.joinKey, renewed.joinKey)
    }

    @Test
    fun joinLinkSurvivesTheTripThroughAQrCode() {
        val link = JoinLink("ABC234", "KEY234KEY234KEY234KEY234", "Teller's Forge: Ünder the Bridge & Co", "192.168.1.20", 47820)
        assertEquals(link, JoinLink.parse(link.toText()))
    }

    @Test
    fun joinLinkTextIsPlain() {
        val text = JoinLink("ABC", "KEY", "The Ember Bridge", "192.168.1.20", 47820).toText()
        assertEquals("tfscreen://join?v=1&game=ABC&key=KEY&name=The%20Ember%20Bridge&host=192.168.1.20&port=47820", text)
    }

    @Test
    fun otherQrCodesAreIgnored() {
        assertNull(JoinLink.parse("https://example.com"))
        assertNull(JoinLink.parse("tfscreen://join?v=2&game=A&key=K&name=N&host=h&port=1"), "A newer format is not misread.")
        assertNull(JoinLink.parse("tfscreen://join?v=1&game=A&key=K&name=N&host=h&port=99999"))
        assertNull(JoinLink.parse("tfscreen://join?v=1&game=A&name=N&host=h&port=1"), "A missing key is refused.")
        assertNull(JoinLink.parse("tfscreen://join?v=1&game=A&key=K&name=%G1&host=h&port=1"), "Broken text is refused.")
    }
}
