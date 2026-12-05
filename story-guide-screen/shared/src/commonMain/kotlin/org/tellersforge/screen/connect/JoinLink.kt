package org.tellersforge.screen.connect

/**
 * Everything a phone needs to join, packed into the text of the QR code:
 * which game, its secret join key, its name, and where the host was last seen.
 *
 * The address is only a first guess. In step 5 the phone also looks for the
 * game by name on the Wi-Fi, so a new address after a router restart is fine.
 *
 * Example: tfscreen://join?v=1&game=ABC…&key=XYZ…&name=The%20Ember%20Bridge&host=192.168.1.20&port=47820
 *
 * The QR code shows the web form instead, so a phone's own camera opens it in
 * the browser (no app needed), and the Teller's Forge app reads it too:
 * http://192.168.1.20:47820/play#v=1&game=ABC…&key=XYZ…&name=The%20Ember%20Bridge
 * The key sits after "#", which a browser never sends over the network.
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

    /** The web form: opens the browser player page on the host. */
    fun toWebText(): String = buildString {
        append("http://").append(if (':' in host) "[$host]" else host).append(':').append(port).append(WEB_PATH).append('#')
        append("v=").append(VERSION)
        append("&game=").append(encode(gameId))
        append("&key=").append(encode(joinKey))
        append("&name=").append(encode(gameName))
    }

    companion object {
        const val PREFIX = "tfscreen://join?"
        const val WEB_PATH = "/play"

        /** The name the host announces itself under on the Wi-Fi, so phones can find it after an address change. */
        const val SERVICE_TYPE = "_tfscreen._tcp"
        const val VERSION = 1

        fun of(card: GameCard, host: String, port: Int) = JoinLink(card.gameId, card.joinKey, card.name, host, port)

        /** Reads the text of a scanned QR code. Returns null if it isn't a Teller's Forge join code. */
        fun parse(text: String): JoinLink? {
            if (text.startsWith("http://")) return parseWeb(text)
            if (!text.startsWith(PREFIX)) return null
            return fromFields(fields(text.removePrefix(PREFIX)) ?: return null)
        }

        /** Reads the web form: http://host:port/play#v=1&game=…&key=…&name=… */
        private fun parseWeb(text: String): JoinLink? {
            val hash = text.indexOf('#').takeIf { it > 0 } ?: return null
            val address = text.substring("http://".length, hash)
            if (!address.endsWith(WEB_PATH)) return null
            val authority = address.removeSuffix(WEB_PATH)
            val (host, port) = if (authority.startsWith("[")) {
                val close = authority.indexOf(']').takeIf { it > 0 } ?: return null
                authority.substring(1, close) to authority.substring(close + 1).removePrefix(":")
            } else {
                val colon = authority.lastIndexOf(':').takeIf { it > 0 } ?: return null
                authority.substring(0, colon) to authority.substring(colon + 1)
            }
            val f = fields(text.substring(hash + 1)) ?: return null
            return fromFields(f + mapOf("host" to host, "port" to port))
        }

        private fun fields(query: String): Map<String, String>? {
            return query.split('&').mapNotNull { part ->
                val eq = part.indexOf('=')
                if (eq <= 0) null else part.substring(0, eq) to (decode(part.substring(eq + 1)) ?: return null)
            }.toMap()
        }

        private fun fromFields(fields: Map<String, String>): JoinLink? {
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
