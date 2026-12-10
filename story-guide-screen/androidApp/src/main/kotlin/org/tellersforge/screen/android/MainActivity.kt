package org.tellersforge.screen.android

import android.Manifest
import android.content.ClipboardManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.asImageBitmap
import org.tellersforge.screen.screens.SkinPlatform
import org.tellersforge.screen.screens.SkinProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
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
import org.tellersforge.screen.connect.SeatTicket

/** Starts the Android app (Player mode for now; Table mode comes later). */
class MainActivity : ComponentActivity() {
    private val http by lazy { HttpClient(CIO) }

    /** True while the app is on screen. The phone only talks to the host then. */
    private val onScreen = mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val store = SeatStore(this)
        val host = HostClient(http)
        useSkinsOnAndroid()
        setContent { PhoneApp(this, store, host, onScreen.value) }
    }

    /** Lets the skins draw on Android: painted textures become pictures; the skins' fonts come from the app's assets. */
    @OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
    private fun useSkinsOnAndroid() {
        SkinPlatform.toImage = { r -> android.graphics.Bitmap.createBitmap(r.px, r.w, r.h, android.graphics.Bitmap.Config.ARGB_8888).asImageBitmap() }
        SkinPlatform.loadFont = { file, weight -> androidx.compose.ui.text.font.Font("fonts/$file", assets, weight) }
    }

    override fun onStart() {
        super.onStart()
        onScreen.value = true // opened, or the screen woke up: reconnect at once
    }

    override fun onStop() {
        onScreen.value = false
        super.onStop()
    }

    /** Keep screen on: the screen stays awake while the app is open. */
    fun keepScreenOn(on: Boolean) {
        if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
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
    data class Joined(val ticket: SeatTicket) : Page
    data class Problem(val message: String, val canRetry: Boolean) : Page
}

/** Android 17 and later ask the player before an app may reach the home network. */
private const val LOCAL_NETWORK = "android.permission.ACCESS_LOCAL_NETWORK"
private fun needsLocalNetworkAsk() = Build.VERSION.SDK_INT >= 37

@Composable
fun PhoneApp(activity: MainActivity, store: SeatStore, host: HostClient, onScreen: Boolean) {
    val scope = rememberCoroutineScope()
    var page by remember { mutableStateOf<Page>(Page.Start) }
    var afterNetworkOk by remember { mutableStateOf<(() -> Unit)?>(null) }

    fun granted(permission: String) =
        ContextCompat.checkSelfPermission(activity, permission) == PackageManager.PERMISSION_GRANTED

    val askNetwork = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        val next = afterNetworkOk
        afterNetworkOk = null
        if (ok) next?.invoke()
        else page = Page.Problem("The app needs permission to reach the Story Guide's computer on your WiFi.", canRetry = true)
    }

    /** Runs [action] once the app may use the home network. */
    fun withNetwork(action: () -> Unit) {
        if (!needsLocalNetworkAsk() || granted(LOCAL_NETWORK)) action()
        else {
            afterNetworkOk = action
            askNetwork.launch(LOCAL_NETWORK)
        }
    }

    // A saved seat goes straight to the sheet: the last known sheet shows at once,
    // and the sheet page reconnects by itself (and finds the host by name if it moved).
    fun checkIn(ticket: SeatTicket) = withNetwork { page = Page.Joined(ticket) }

    fun join(text: String) {
        val link = JoinLink.parse(text.trim())
        if (link == null) {
            page = Page.Problem("That isn't a Teller's Forge join code.", canRetry = false)
            return
        }
        withNetwork {
            page = Page.Busy("Joining ${link.gameName}…")
            scope.launch {
                page = when (val answer = host.join(link, deviceName(activity), store.load())) {
                    is Answer.Yes -> {
                        store.clear()
                        store.save(answer.value)
                        Page.Joined(answer.value)
                    }
                    is Answer.No -> Page.Problem(answer.message, canRetry = false)
                    is Answer.NoHost -> Page.Problem(answer.message, canRetry = false)
                    Answer.Paused -> Page.Problem("The Story Guide has paused hosting. Try again once it resumes.", canRetry = false)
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
        is Page.Joined -> {
            val session = remember(current.ticket.seatId) { PlayerSession(activity, store, host, current.ticket) }
            var keepOn by remember { mutableStateOf(store.keepScreenOn) }
            // Talk to the host only while the app is on screen; restart at once when it comes back.
            LaunchedEffect(session, onScreen) { if (onScreen) session.run() }
            val view by session.view.collectAsState()
            val tableView = view.table
            // Table mode keeps the screen on by default; Player mode follows the switch (off by default).
            LaunchedEffect(keepOn, tableView != null) { activity.keepScreenOn(keepOn || tableView != null) }
            SkinProvider(view.skin) {
            if (tableView != null && view.seatLost == null) TablePage(tableView, view.link, view.spotlightPicture, view.overlayPicture, view.faces, view.ticket.seatNumber) else SheetPage(
                view = view,
                keepScreenOn = keepOn,
                onKeepScreenOn = { keepOn = it; store.keepScreenOn = it },
                onAsk = { change -> scope.launch { session.ask(change) } },
                onSendHero = { name, stats, items -> scope.launch { session.sendHero(name, stats, items) } },
                onDraft = session::updateDraft,
                onGotIt = session::gotIt,
                onDismissMessage = session::clearMessage,
                onRejoin = { store.clear(); page = Page.Start },
                onLeave = { store.clear(); activity.keepScreenOn(false); page = Page.Start },
            )
            }
        }
        is Page.Problem -> ProblemPage(
            message = current.message,
            onRetry = if (current.canRetry) ({ store.load()?.let(::checkIn) ?: run { page = Page.Start } }) else null,
            onBack = { page = Page.Start },
        )
    }
}

/** The phone's name as the Story Guide will see it in the seat list, such as "Pixel 8". */
/**
 * The name the Story Guide sees in the seat list: the device's own name from its
 * settings (such as "Danny's Galaxy Tab S9"), else its model.
 */
private fun deviceName(context: Context): String =
    runCatching { android.provider.Settings.Global.getString(context.contentResolver, android.provider.Settings.Global.DEVICE_NAME) }.getOrNull()
        ?.trim().orEmpty()
        .ifBlank { listOf(Build.MANUFACTURER.orEmpty().replaceFirstChar { it.uppercase() }, Build.MODEL.orEmpty()).filter { it.isNotBlank() }.joinToString(" ") }
        .ifBlank { "Phone" }

private fun readClipboard(context: Context): String {
    val clipboard = context.getSystemService(ClipboardManager::class.java)
    return clipboard?.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
}
