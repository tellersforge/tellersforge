package org.tellersforge.screen.host

import java.net.Inet4Address
import java.net.NetworkInterface

/**
 * Finds this computer's address on the home Wi-Fi or cable network, such as
 * 192.168.1.20. Skips the "pretend" network cards that VirtualBox, WSL,
 * VPNs and similar programs add, because phones can't reach those.
 */
object Network {
    private val skipInDescription = listOf("virtual", "vethernet", "vmware", "hyper-v", "wsl", "docker", "vpn", "loopback", "bluetooth", "tap-windows")
    private val skipNameStarts = listOf("tap", "tun", "docker", "veth", "vbox", "virbr", "wsl", "br-")

    fun homeAddresses(): List<String> = runCatching {
        NetworkInterface.getNetworkInterfaces().toList()
            .filter { it.isUp && !it.isLoopback && !it.isVirtual }
            .filter { nic -> isHomeCard(nic.name, nic.displayName.orEmpty()) }
            .flatMap { nic -> nic.inetAddresses.toList() }
            .filterIsInstance<Inet4Address>()
            .filter { it.isSiteLocalAddress }
            .map { it.hostAddress }
            .sortedBy { rank(it) }
    }.getOrDefault(emptyList())

    internal fun isHomeCard(name: String, description: String) =
        skipInDescription.none { description.lowercase().contains(it) } && skipNameStarts.none { name.lowercase().startsWith(it) }

    /** Home routers usually hand out 192.168.x.x, so those come first. */
    internal fun rank(address: String) = when {
        address.startsWith("192.168.") -> 0
        address.startsWith("10.") -> 1
        else -> 2
    }
}
