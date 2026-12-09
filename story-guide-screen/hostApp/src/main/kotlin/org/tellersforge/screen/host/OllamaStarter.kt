package org.tellersforge.screen.host

import java.io.File
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration

/**
 * Starts Ollama on this computer when it is installed but not running, so the
 * Story Guide never has to start it by hand. Only for an Ollama on this computer
 * (localhost); one at another address is left alone.
 */
object OllamaStarter {
    private val http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build()

    /** When the last start was tried, so a missing Ollama isn't searched for over and over. */
    @Volatile private var lastTry = 0L

    /** True when Ollama answers at [baseUrl]. */
    fun answers(baseUrl: String): Boolean = runCatching {
        http.send(
            HttpRequest.newBuilder(URI(baseUrl.trimEnd('/') + "/api/tags")).timeout(Duration.ofSeconds(3)).GET().build(),
            HttpResponse.BodyHandlers.discarding(),
        ).statusCode() in 200..299
    }.getOrDefault(false)

    /**
     * Makes sure Ollama runs: if it doesn't answer at [baseUrl] (on this computer),
     * starts `ollama serve` and waits up to [waitSeconds] for it. Returns true when
     * Ollama answers. Tries at most once a minute.
     */
    @Synchronized
    fun ensure(baseUrl: String, waitSeconds: Int = 20): Boolean {
        if (answers(baseUrl)) return true
        if (!isThisComputer(baseUrl)) return false
        val now = System.currentTimeMillis()
        if (now - lastTry < 60_000) return false
        lastTry = now
        val exe = find() ?: return false
        val started = runCatching {
            ProcessBuilder(exe.path, "serve")
                .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .redirectError(ProcessBuilder.Redirect.DISCARD)
                .start()
        }.isSuccess
        if (!started) return false
        repeat(waitSeconds * 2) {
            Thread.sleep(500)
            if (answers(baseUrl)) return true
        }
        return false
    }

    /** True for an address on this computer: localhost, 127.x or ::1. */
    fun isThisComputer(baseUrl: String): Boolean {
        val host = runCatching { URI(baseUrl).host }.getOrNull()?.lowercase()?.trim('[', ']') ?: return false
        return host == "localhost" || host.startsWith("127.") || host == "::1"
    }

    /** Where Ollama is installed: its usual install folders, then the PATH. */
    fun find(
        windows: Boolean = System.getProperty("os.name").orEmpty().startsWith("Windows"),
        env: (String) -> String? = System::getenv,
    ): File? {
        val name = if (windows) "ollama.exe" else "ollama"
        val usual = if (windows) {
            listOfNotNull(
                env("LOCALAPPDATA")?.let { File(it, "Programs\\Ollama\\$name") },
                env("ProgramFiles")?.let { File(it, "Ollama\\$name") },
            )
        } else {
            listOf(File("/usr/local/bin/ollama"), File("/usr/bin/ollama"), File("/bin/ollama"), File("/snap/bin/ollama"))
        }
        val onPath = env("PATH").orEmpty().split(File.pathSeparatorChar).filter { it.isNotBlank() }.map { File(it, name) }
        return (usual + onPath).firstOrNull { it.isFile }
    }
}
