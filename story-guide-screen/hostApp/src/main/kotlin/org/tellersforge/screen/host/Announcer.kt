package org.tellersforge.screen.host

import java.net.InetAddress
import javax.jmdns.JmDNS
import javax.jmdns.ServiceInfo
import org.tellersforge.screen.connect.GameCard
import org.tellersforge.screen.connect.JoinLink

/**
 * Announces the game on the home Wi-Fi by name ("find by name"). If the router
 * gives the computer a new address, phones look for their game here instead of
 * using the old address. Only the game id and name are announced, never the key.
 */
class Announcer {
    private var dns: JmDNS? = null

    /** Starts announcing. Never stops the app if it fails; the saved address still works. */
    fun start(card: GameCard, address: String, port: Int) {
        stop()
        dns = runCatching {
            JmDNS.create(InetAddress.getByName(address), "tellers-forge-host").also {
                it.registerService(
                    ServiceInfo.create("${JoinLink.SERVICE_TYPE}.local.", card.name, port, 0, 0, mapOf("game" to card.gameId, "v" to "1")),
                )
            }
        }.getOrNull()
    }

    fun stop() {
        dns?.let { runCatching { it.unregisterAllServices(); it.close() } }
        dns = null
    }
}
