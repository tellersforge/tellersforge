package org.tellersforge.screen.connect

import kotlinx.serialization.Serializable
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.Stat
import org.tellersforge.screen.game.BattleView
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Notice
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.TableView

/**
 * A phone asks to join, using what it read from the QR code. A phone that
 * already has a seat at this game sends its old ticket too ([seatId] and
 * [seatToken]), so scanning again gives it the same seat, not a new one.
 */
@Serializable
data class JoinRequest(
    val gameId: String,
    val joinKey: String,
    val deviceName: String,
    val seatId: String = "",
    val seatToken: String = "",
)

/**
 * The phone's private seat ticket for one game. The host hands it out the first
 * time a phone joins. After that the phone shows the ticket instead of rescanning.
 * [host] and [port] are where the host was last seen.
 */
@Serializable
data class SeatTicket(
    val gameId: String,
    val gameName: String,
    val seatId: String,
    val seatToken: String,
    val seatNumber: Int,
    val host: String,
    val port: Int,
)

/** The host's yes to a first join: the seat, plus its secret token, sent this once. */
@Serializable
data class JoinReply(val seat: SeatInfo, val seatToken: String)

/** A phone shows its ticket: "I'm seat X, let me back in." */
@Serializable
data class SeatCheck(val gameId: String, val seatId: String, val seatToken: String)

/** The host's answer to a joined or returning phone. */
@Serializable
data class SeatInfo(val gameId: String, val gameName: String, val seatId: String, val seatNumber: Int)

/** A phone asks for its hero sheet and any notices after number [afterNotice]. */
@Serializable
data class SheetAsk(val seat: SeatCheck, val afterNotice: Long = 0)

/**
 * The phone's view of the game: its own hero (or none yet), new notices, and
 * its requests still waiting for the Story Guide. Never anyone else's hero.
 */
@Serializable
data class SheetReply(
    val seatNumber: Int,
    val hero: Hero? = null,
    val notices: List<Notice> = emptyList(),
    val waiting: List<Request> = emptyList(),
    /** The fight as this player sees it, or null when nobody is fighting. */
    val battle: BattleView? = null,
    /** Set when the Story Guide made this device the Table screen: show this instead of a hero sheet. */
    val table: TableView? = null,
    /** The name of the new hero this seat sent up, while it waits for the Story Guide. */
    val startingHero: String? = null,
    /** The game's look, so the phone and the Table screen wear the same skin as the Story Guide's screen. */
    val skin: SkinId = SkinId.Plain,
)

/** The Table screen asks for a picture by its key (see Creature.picture). */
@Serializable
data class PictureAsk(val seat: SeatCheck, val key: String)

/** A player sends up a new hero they typed in. The Story Guide accepts or declines it. */
@Serializable
data class HeroAsk(val seat: SeatCheck, val name: String, val stats: List<Stat>, val items: List<Item> = emptyList())

/** A player asks for a change to their own hero. It waits for the Story Guide. */
@Serializable
data class ChangeAsk(val seat: SeatCheck, val change: Change)

/** The host's answer when it says no, in plain words a player can read. */
@Serializable
data class Refusal(val message: String)

/** Plain-English refusals, kept in one place so host and phone agree. */
object RefusalText {
    const val WRONG_GAME = "This code is for a different game than the one the Story Guide has open."
    const val OLD_CODE = "This code is out of date. Ask the Story Guide to show the new one."
    const val UNKNOWN_SEAT = "The Story Guide removed this seat. Scan the game's code to join again."
    const val PAUSED = "The Story Guide has paused hosting."
    const val NO_HERO = "The Story Guide hasn't given you a hero yet."
    const val NO_PICTURE = "That picture isn't available."
    const val HAS_HERO = "This seat already has a hero."
    const val BAD_HERO = "That hero needs a name and at least one number."
    const val BAD_REQUEST = "The host didn't understand the phone. Make sure both apps are up to date."
}
