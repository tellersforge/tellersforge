package org.tellersforge.screen.android

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import org.tellersforge.screen.connect.JoinLink

/**
 * Looks on the Wi-Fi for the host announcing this game ("find by name").
 * Used when the last known address stops working, for example after a router
 * restart gave the computer a new address. Returns the new address and port, or null.
 */
suspend fun findGameOnWifi(context: Context, gameId: String, timeoutMillis: Long = 6_000): Pair<String, Int>? {
    val nsd = context.getSystemService(NsdManager::class.java) ?: return null
    return withTimeoutOrNull(timeoutMillis) {
        suspendCancellableCoroutine { cont ->
            val done = AtomicBoolean(false)
            val started = AtomicBoolean(false)
            lateinit var discovery: NsdManager.DiscoveryListener

            fun finish(result: Pair<String, Int>?) {
                if (!done.compareAndSet(false, true)) return
                if (started.get()) runCatching { nsd.stopServiceDiscovery(discovery) }
                if (cont.isActive) cont.resume(result)
            }

            discovery = object : NsdManager.DiscoveryListener {
                override fun onDiscoveryStarted(serviceType: String) = started.set(true)
                override fun onDiscoveryStopped(serviceType: String) {}
                override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) = finish(null)
                override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {}
                override fun onServiceLost(serviceInfo: NsdServiceInfo) {}

                override fun onServiceFound(serviceInfo: NsdServiceInfo) {
                    @Suppress("DEPRECATION") // the newer call needs Android 14; this one works on every version
                    nsd.resolveService(serviceInfo, object : NsdManager.ResolveListener {
                        override fun onResolveFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
                        override fun onServiceResolved(info: NsdServiceInfo) {
                            val game = info.attributes["game"]?.decodeToString()
                            @Suppress("DEPRECATION")
                            val host = info.host?.hostAddress
                            if (game == gameId && host != null) finish(host to info.port)
                        }
                    })
                }
            }
            cont.invokeOnCancellation { finish(null) }
            nsd.discoverServices(JoinLink.SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, discovery)
        }
    }
}
