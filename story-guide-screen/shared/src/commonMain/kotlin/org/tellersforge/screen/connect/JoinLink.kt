package org.tellersforge.screen.connect

/**
 * Everything a phone needs to join, packed into the text of the QR code:
 * which game, its secret join key, its name, and where the host was last seen.
 *
 * The address is only a first guess. In step 5 the phone also looks for the
 * game by name on the Wi-Fi, so a new address after a router restart is fine.
 *
 * Example: tfscreen://join?v=1&game=ABC…&key=XYZ…&name=The%20Ember%20Bridge&host=192.168.1.20&port=47820
 */
data class JoinLink(
    val gameId: String,
    val joinKey: String,
    val gameName: String,
    val host: String,
    val port: Int,
) {
    fun toText(): String = buildString {
        append(PREFIX)
        append("v=").append(VERSION)
        append("&game=").append(encode(gameId))
        append("&key=").append(encode(joinKey))
        append("&name=").append(encode(gameName))
        append("&host=").append(encode(host))
        append("&port=").append(port)
    }

    companion object {
        const val PREFIX = "tfscreen://join?"

        /** The name the host announces itself under on the Wi-Fi, so phones can find it after an address change. */
        const val SERVICE_TYPE = "_tfscreen._tcp"
        const val VERSION = 1

        fun of(card: GameCard, host: String, port: Int) = JoinLink(card.gameId, card.joinKey, card.name, host, port)

        /** Reads the text of a scanned QR code. Returns null if it isn't a Teller's Forge join code. */
        fun parse(text: String): JoinLink? {
            if (!text.startsWith(PREFIX)) return null
            val fields = text.removePrefix(PREFIX).split('&').mapNotNull { part ->
                val eq = part.indexOf('=')
                if (eq <= 0) null else part.substring(0, eq) to (decode(part.substring(eq + 1)) ?: return null)
            }.toMap()
            if (fields["v"]?.toIntOrNull() != VERSION) return null
            val port = fields["port"]?.toIntOrNull()?.takeIf { it in 1..65535 } ?: return null
            return JoinLink(
                gameId = fields["game"]?.takeIf { it.isNotBlank() } ?: return null,
                joinKey = fields["key"]?.takeIf { it.isNotBlank() } ?: return null,
                gameName = fields["name"]?.takeIf { it.isNotBlank() } ?: return null,
                host = fields["host"]?.takeIf { it.isNotBlank() } ?: return null,
                port = port,
            )
        }
    }
}

private const val HEX = "0123456789ABCDEF"

/** Turns spaces, apostrophes and other special letters into %XX, so names like "Teller's" survive. */
internal fun encode(text: String): String = buildString {
    for (byte in text.encodeToByteArray()) {
        val b = byte.toInt() and 0xFF
        val c = b.toChar()
        if (c.isLetterOrDigit() && b < 128 || c in "-._~") append(c)
        else append('%').append(HEX[b shr 4]).append(HEX[b and 0x0F])
    }
}

/** The reverse of [encode]. Returns null if the text is broken. */
internal fun decode(text: String): String? {
    val bytes = ArrayList<Byte>(text.length)
    var i = 0
    while (i < text.length) {
        val c = text[i]
        if (c == '%') {
            val hi = HEX.indexOf(text.getOrNull(i + 1)?.uppercaseChar() ?: return null)
            val lo = HEX.indexOf(text.getOrNull(i + 2)?.uppercaseChar() ?: return null)
            if (hi < 0 || lo < 0) return null
            bytes += ((hi shl 4) or lo).toByte()
            i += 3
        } else {
            if (c.code > 127) return null
            bytes += c.code.toByte()
            i++
        }
    }
    return bytes.toByteArray().decodeToString()
}
