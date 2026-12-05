package org.tellersforge.screen.host

import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.screens.HelloScreen

/** Starts the Story Guide host app on Windows or Debian. */
fun main() = application {
    val os = System.getProperty("os.name").orEmpty()
    val platform = when {
        os.startsWith("Windows", ignoreCase = true) -> "Windows host"
        os.contains("Linux", ignoreCase = true) -> "Linux host"
        else -> "host"
    }

    Window(
        onCloseRequest = ::exitApplication,
        title = AppInfo.NAME,
        state = rememberWindowState(width = 900.dp, height = 560.dp),
    ) {
        HelloScreen(platform)
    }
}
