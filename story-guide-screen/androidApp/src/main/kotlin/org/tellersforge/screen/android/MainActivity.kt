package org.tellersforge.screen.android

import android.Manifest
import android.content.ClipboardManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import kotlinx.coroutines.launch
import org.tellersforge.screen.connect.Answer
import org.tellersforge.screen.connect.HostClient
import org.tellersforge.screen.connect.JoinLink
import org.tellersforge.screen.connect.RefusalText
import org.tellersforge.screen.connect.SeatTicket

/** Starts the Android app (Player mode for now; Table mode comes later). */
class MainActivity : ComponentActivity() {
    private val http by lazy { HttpClient(CIO) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val store = SeatStore(this)
        val host = HostClient(http)
        setContent { PhoneApp(this, store, host) }
    }

    override fun onDestroy() {
        http.close()
        super.onDestroy()
    }
}

/** Which page the phone is showing. */
sealed interface Page {
    data object Start : Page
    data object Scanning : Page
    data class Busy(val text: String) : Page
    data class Joined(val ticket: SeatTicket, val welcomeBack: Boolean) : Page
    data class Problem(val message: String, val canRetry: Boolean) : Page
}

/** Android 17 and later ask the player before an app may reach the home network. */
private const val LOCAL_NETWORK = "android.permission.ACCESS_LOCAL_NETWORK"
private fun needsLocalNetworkAsk() = Build.VERSION.SDK_INT >= 37

@Composable
fun PhoneApp(activity: ComponentActivity, store: SeatStore, host: HostClient) {
    val scope = rememberCoroutineScope()
    var page by remember { mutableStateOf<Page>(Page.Start) }
    var afterNetworkOk by remember { mutableStateOf<(() -> Unit)?>(null) }

    fun granted(permission: String) =
        ContextCompat.checkSelfPermission(activity, permission) == PackageManager.PERMISSION_GRANTED

    val askNetwork = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        val next = afterNetworkOk
        afterNetworkOk = null
        if (ok) next?.invoke()
        else page = Page.Problem("The app needs permission to reach the Story Guide's computer on your Wi-Fi.", canRetry = true)
    }

    /** Runs [action] once the app may use the home network. */
    fun withNetwork(action: () -> Unit) {
        if (!needsLocalNetworkAsk() || granted(LOCAL_NETWORK)) action()
        else {
            afterNetworkOk = action
            askNetwork.launch(LOCAL_NETWORK)
        }
    }

    fun checkIn(ticket: SeatTicket) = withNetwork {
        page = Page.Busy("Reconnecting to ${ticket.gameName}…")
        scope.launch {
            page = when (val answer = host.checkIn(ticket)) {
                is Answer.Yes -> Page.Joined(ticket, welcomeBack = true)
                is Answer.No -> {
                    if (answer.message == RefusalText.UNKNOWN_SEAT || answer.message == RefusalText.WRONG_GAME) store.clear()
                    Page.Problem(answer.message, canRetry = store.load() != null)
                }
                is Answer.NoHost -> Page.Problem(answer.message, canRetry = true)
            }
        }
    }

    fun join(text: String) {
        val link = JoinLink.parse(text.trim())
        if (link == null) {
            page = Page.Problem("That isn't a Teller's Forge join code.", canRetry = false)
            return
        }
        withNetwork {
            page = Page.Busy("Joining ${link.gameName}…")
            scope.launch {
                page = when (val answer = host.join(link, deviceName())) {
                    is Answer.Yes -> {
                        store.save(answer.value)
                        Page.Joined(answer.value, welcomeBack = false)
                    }
                    is Answer.No -> Page.Problem(answer.message, canRetry = false)
                    is Answer.NoHost -> Page.Problem(answer.message, canRetry = false)
                }
            }
        }
    }

    val askCamera = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        page = if (ok) Page.Scanning
        else Page.Problem("The camera is needed to scan the code. You can paste the join link instead.", canRetry = false)
    }

    // Opening the app: if this phone already has a seat, go straight back in.
    LaunchedEffect(Unit) {
        store.load()?.let(::checkIn)
    }

    when (val current = page) {
        Page.Start -> StartPage(
            onScan = { if (granted(Manifest.permission.CAMERA)) page = Page.Scanning else askCamera.launch(Manifest.permission.CAMERA) },
            onPaste = { join(readClipboard(activity)) },
        )
        Page.Scanning -> ScanPage(activity, onFound = ::join, onCancel = { page = Page.Start })
        is Page.Busy -> BusyPage(current.text)
        is Page.Joined -> JoinedPage(current.ticket, current.welcomeBack, onLeave = {
            store.clear()
            page = Page.Start
        })
        is Page.Problem -> ProblemPage(
            message = current.message,
            onRetry = if (current.canRetry) ({ store.load()?.let(::checkIn) ?: run { page = Page.Start } }) else null,
            onBack = { page = Page.Start },
        )
    }
}

/** The phone's name as the Story Guide will see it in the seat list, such as "Pixel 8". */
private fun deviceName(): String = Build.MODEL.orEmpty().ifBlank { "Phone" }

private fun readClipboard(context: Context): String {
    val clipboard = context.getSystemService(ClipboardManager::class.java)
    return clipboard?.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
}
