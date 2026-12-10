package org.tellersforge.screen.host

import java.io.File
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration

/**
 * Starts whisper.cpp's `whisper-server` on this computer when listening begins
 * and it isn't running yet, like [OllamaStarter] does for Ollama. It looks in
 * the app's own folder first (`~/Teller's Forge Screen/whisper`, where the server
 * and a `ggml-*.bin` model can simply be unzipped), then the usual places.
 */
object WhisperStarter {
    private val http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build()
    @Volatile private var lastTry = 0L

    /** What [ensure] found, in plain words for the AI panel. */
    sealed interface Result {
        data object Running : Result
        data object NotHere : Result
        data class Missing(val what: String) : Result
        data class Failed(val why: String) : Result
    }

    /** True when something answers at [baseUrl] (whisper-server serves a page at "/"). */
    fun answers(baseUrl: String): Boolean = runCatching {
        http.send(
            HttpRequest.newBuilder(URI(baseUrl.trimEnd('/') + "/")).timeout(Duration.ofSeconds(3)).GET().build(),
            HttpResponse.BodyHandlers.discarding(),
        ).statusCode() < 500
    }.getOrDefault(false)

    /**
     * Makes sure Whisper runs at [baseUrl] (on this computer): starts the server
     * with a model and waits up to [waitSeconds] (loading a model takes a while).
     * Tries at most once a minute.
     */
    @Synchronized
    fun ensure(baseUrl: String, waitSeconds: Int = 60, home: File = File(System.getProperty("user.home"))): Result {
        if (answers(baseUrl)) return Result.Running
        if (!OllamaStarter.isThisComputer(baseUrl)) return Result.NotHere
        val exe = find(home = home) ?: return Result.Missing("whisper-server")
        val model = model(exe, home) ?: return Result.Missing("a Whisper model (ggml-base.en.bin)")
        val now = System.currentTimeMillis()
        if (now - lastTry < 60_000) return Result.Failed("Whisper was started a moment ago and isn't answering yet.")
        lastTry = now
        val port = runCatching { URI(baseUrl).port }.getOrDefault(-1).takeIf { it > 0 } ?: 8080
        val started = runCatching {
            ProcessBuilder(exe.path, "-m", model.path, "--host", "127.0.0.1", "--port", port.toString())
                .directory(exe.parentFile)
                .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .redirectError(ProcessBuilder.Redirect.DISCARD)
                .start()
        }.getOrElse { return Result.Failed("Couldn't start ${exe.name}: ${it.message}") }
        repeat(waitSeconds * 2) {
            Thread.sleep(500)
            if (answers(baseUrl)) return Result.Running
            if (!started.isAlive) return Result.Failed("${exe.name} stopped right after starting (exit code ${started.exitValue()}).")
        }
        return Result.Failed("Whisper didn't answer within $waitSeconds seconds.")
    }

    /** The app's own Whisper folder: unzip whisper.cpp's server and a model here. */
    fun folder(home: File = File(System.getProperty("user.home"))) = File(home, "Teller's Forge Screen/whisper")

    /** Where whisper-server is: the app's folder (or a folder inside it), the usual install places, then the PATH. */
    fun find(
        windows: Boolean = System.getProperty("os.name").orEmpty().startsWith("Windows"),
        env: (String) -> String? = System::getenv,
        home: File = File(System.getProperty("user.home")),
    ): File? {
        val name = if (windows) "whisper-server.exe" else "whisper-server"
        val own = folder(home).let { f -> listOf(File(f, name)) + f.walkTopDown().maxDepth(3).filter { it.name == name }.toList() }
        val usual = if (windows) listOfNotNull(env("LOCALAPPDATA")?.let { File(it, "Programs\\whisper.cpp\\$name") })
        else listOf(File("/usr/local/bin/$name"), File("/usr/bin/$name"))
        val onPath = env("PATH").orEmpty().split(File.pathSeparatorChar).filter { it.isNotBlank() }.map { File(it, name) }
        return (own + usual + onPath).firstOrNull { it.isFile }
    }

    /** A ggml model beside the server or in the app's folder; English "base" first, then the smallest. */
    fun model(exe: File, home: File = File(System.getProperty("user.home"))): File? {
        val places = listOfNotNull(exe.parentFile, File(exe.parentFile, "models"), exe.parentFile?.parentFile?.let { File(it, "models") }, folder(home), File(folder(home), "models"))
        val all = places.distinct().flatMap { d -> d.listFiles().orEmpty().filter { it.isFile && it.name.startsWith("ggml-") && it.name.endsWith(".bin") } }.distinct()
        return all.firstOrNull { it.name == "ggml-base.en.bin" } ?: all.minByOrNull { it.length() }
    }

    /** The AI panel's message when Whisper isn't there. */
    fun missingText(what: String, home: File = File(System.getProperty("user.home"))) =
        "Whisper isn't set up yet: $what is missing. Unzip whisper.cpp's whisper-server and a model (ggml-base.en.bin) into ${folder(home).path}, then press Start listening again."
}
