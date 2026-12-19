package org.tellersforge.screen.host

import java.io.File
import java.time.LocalDateTime

/**
 * A small log of errors the app catches and gets past (a map it couldn't read, say), so a failure that only shows
 * as "couldn't read" can be traced afterwards. Kept in the user's cache folder, cut back when it grows past 1 MB.
 */
object AppLog {
    val file: File by lazy {
        val home = File(System.getProperty("user.home"))
        val base = System.getenv("LOCALAPPDATA")?.let(::File) ?: System.getenv("XDG_CACHE_HOME")?.let(::File) ?: File(home, ".cache")
        File(base, "tellers-forge/app.log")
    }

    @Synchronized
    fun error(what: String, e: Throwable) {
        runCatching {
            file.parentFile.mkdirs()
            if (file.length() > 1_000_000) file.writeText(file.readText().takeLast(200_000))
            file.appendText("${LocalDateTime.now()} $what: ${e::class.simpleName}: ${e.message}\n")
        }
        System.err.println("$what: $e")
    }
}
