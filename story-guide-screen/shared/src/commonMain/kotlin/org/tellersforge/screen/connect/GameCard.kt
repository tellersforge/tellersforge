package org.tellersforge.screen.connect

import kotlin.random.Random
import kotlinx.serialization.Serializable

/**
 * The "ID card" of one saved game. It is made once, saved with the game, and
 * never changes, so the same QR code keeps working across pauses, restarts and days.
 *
 * [gameId] says which game this is. [joinKey] is the secret a phone must show to
 * join; the Story Guide can make a new one (for example after a phone is lost),
 * which stops the old QR code from working.
 */
@Serializable
data class GameCard(val gameId: String, val name: String, val joinKey: String) {
    init {
        require(gameId.isNotBlank()) { "A game needs an id." }
        require(name.isNotBlank()) { "A game needs a name." }
        require(joinKey.length >= 16) { "The join key is too short to be safe." }
    }

    /** The same game with a fresh join key. Old QR codes stop working. */
    fun withNewJoinKey(random: Random): GameCard = copy(joinKey = randomCode(KEY_LENGTH, random))

    companion object {
        const val ID_LENGTH = 12
        const val KEY_LENGTH = 24

        /** A brand-new game. The host passes in a secure source of randomness. */
        fun new(name: String, random: Random): GameCard =
            GameCard(randomCode(ID_LENGTH, random), name.trim(), randomCode(KEY_LENGTH, random))
    }
}

// Letters and digits that are easy to read aloud: no 0/O, 1/I/L.
private const val ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"

internal fun randomCode(length: Int, random: Random): String =
    buildString(length) { repeat(length) { append(ALPHABET[random.nextInt(ALPHABET.length)]) } }
