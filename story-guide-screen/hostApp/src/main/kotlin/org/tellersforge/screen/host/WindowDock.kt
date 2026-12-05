package org.tellersforge.screen.host

import com.sun.jna.Native
import com.sun.jna.platform.win32.User32
import com.sun.jna.platform.win32.WinDef
import com.sun.jna.platform.win32.WinUser
import java.awt.GraphicsEnvironment
import java.awt.Rectangle
import java.awt.Window
import java.util.concurrent.TimeUnit

/**
 * Puts the Story Guide screen and the online AI's window side by side: the
 * screen on the left, the AI on the right. The AI window is found by its title
 * (a browser tab titled "Claude", "ChatGPT" or "Gemini", or the AI's own app),
 * browser windows first.
 *
 * Windows: through the system's window calls. Linux: through `wmctrl`, when it
 * is installed. Anything else: nothing moves, and a plain note says why.
 */
object WindowDock {
    /** How much of the screen width the Story Guide screen keeps. */
    const val SCREEN_SHARE = 0.62

    private val browsers = listOf("Google Chrome", "Microsoft Edge", "Mozilla Firefox", "Chromium", "Firefox")

    /** The left and right parts of [area]: the Story Guide screen, then the AI window. */
    fun split(area: Rectangle, share: Double = SCREEN_SHARE): Pair<Rectangle, Rectangle> {
        val left = (area.width * share).toInt()
        return Rectangle(area.x, area.y, left, area.height) to Rectangle(area.x + left, area.y, area.width - left, area.height)
    }

    /**
     * Which title to pick among open windows: a browser window showing the AI
     * first, then (unless [browserOnly]) any window naming it, such as the AI's
     * own app.
     */
    fun pick(titles: List<String>, keyword: String, own: String, browserOnly: Boolean = false): String? {
        val named = titles.filter { it.contains(keyword, ignoreCase = true) && !it.contains(own, ignoreCase = true) }
        return named.firstOrNull { t -> browsers.any { t.endsWith(it) } } ?: named.firstOrNull().takeUnless { browserOnly }
    }

    /** The words the AI's window title holds, by service name. */
    fun keyword(service: String) = when (service) {
        "Gemini" -> "Gemini"
        "ChatGPT" -> "ChatGPT"
        else -> "Claude"
    }

    /**
     * Docks [host] on the left and the AI's window on the right. Waits up to
     * [waitSeconds] for the AI window to appear (a browser takes a moment).
     * Returns a plain note when it couldn't, or null when it worked.
     */
    fun dock(host: Window?, service: String, ownTitle: String, waitSeconds: Int = 12): String? {
        val area = runCatching { GraphicsEnvironment.getLocalGraphicsEnvironment().maximumWindowBounds }.getOrNull()
            ?: return "Couldn't read the screen size, so the windows weren't moved."
        val (left, right) = split(area)
        val windows = System.getProperty("os.name").orEmpty().startsWith("Windows")
        val key = keyword(service)
        val deadline = System.currentTimeMillis() + waitSeconds * 1000L
        while (true) {
            // The browser tab takes a moment to open: look for it first, and take the AI's own app only near the end.
            val browserOnly = System.currentTimeMillis() < deadline - 3000
            val moved = try {
                if (windows) moveOnWindows(key, ownTitle, right, browserOnly) else moveOnLinux(key, ownTitle, right, browserOnly)
            } catch (e: UnsupportedOperationException) {
                return e.message
            }
            if (moved) break
            if (System.currentTimeMillis() > deadline) return "Couldn't find the $service window to put beside the screen."
            Thread.sleep(500)
        }
        host?.let { java.awt.EventQueue.invokeLater { (it as? java.awt.Frame)?.extendedState = java.awt.Frame.NORMAL; it.bounds = left } }
        return null
    }

    private fun moveOnWindows(key: String, own: String, to: Rectangle, browserOnly: Boolean): Boolean {
        val user32 = User32.INSTANCE
        val found = mutableListOf<Pair<WinDef.HWND, String>>()
        user32.EnumWindows({ hwnd, _ ->
            if (user32.IsWindowVisible(hwnd)) {
                val buffer = CharArray(512)
                user32.GetWindowText(hwnd, buffer, buffer.size)
                val title = Native.toString(buffer)
                if (title.isNotBlank()) found += hwnd to title
            }
            true
        }, null)
        val title = pick(found.map { it.second }, key, own, browserOnly) ?: return false
        val hwnd = found.first { it.second == title }.first
        user32.ShowWindow(hwnd, WinUser.SW_RESTORE)
        user32.SetWindowPos(hwnd, null, to.x, to.y, to.width, to.height, WinUser.SWP_NOZORDER or WinUser.SWP_SHOWWINDOW)
        user32.SetForegroundWindow(hwnd)
        return true
    }

    private fun moveOnLinux(key: String, own: String, to: Rectangle, browserOnly: Boolean): Boolean {
        val list = runCatching { run("wmctrl", "-l") }.getOrNull()
            ?: throw UnsupportedOperationException("To put the AI window beside the screen on Linux, install wmctrl (sudo apt install wmctrl).")
        // wmctrl -l: "0x03a00007  0 host Title words…"
        val rows = list.lines().filter { it.isNotBlank() }.map { line ->
            val parts = line.split(Regex("\\s+"), limit = 4)
            parts[0] to parts.getOrElse(3) { "" }
        }
        val title = pick(rows.map { it.second }, key, own, browserOnly) ?: return false
        val id = rows.first { it.second == title }.first
        run("wmctrl", "-i", "-r", id, "-b", "remove,maximized_vert,maximized_horz")
        run("wmctrl", "-i", "-r", id, "-e", "0,${to.x},${to.y},${to.width},${to.height}")
        return true
    }

    private fun run(vararg cmd: String): String {
        val p = ProcessBuilder(*cmd).redirectErrorStream(true).start()
        val out = p.inputStream.bufferedReader().readText()
        check(p.waitFor(5, TimeUnit.SECONDS) && p.exitValue() == 0) { "${cmd.first()} failed" }
        return out
    }
}
