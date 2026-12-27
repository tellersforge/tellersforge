package org.tellersforge.screen.host

import java.io.ByteArrayOutputStream
import java.io.File
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.util.UUID
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** A problem talking to the local AI or Whisper, said in plain words. */
class AiProblem(message: String) : Exception(message)

/** What the screen says while the local AI works, [seconds] after it started. */
fun workingText(seconds: Long): String = "The AI is thinking… " + if (seconds < 60) "$seconds s" else "${seconds / 60} min ${seconds % 60} s"

/** The local AI, as the AI helper uses it: one question in, one answer out. */
interface LocalModel {
    /** Asks the model. With [json] the model is told to answer in JSON. Slow: call it off the screen's thread. */
    fun chat(system: String, user: String, json: Boolean = false): String

    /** The work is done for now: gives the computer's memory and graphics card back. The next [chat] loads the model again. */
    fun rest() {}
}

/**
 * The AI helper's settings on this computer (not per game), saved in
 * `~/Teller's Forge Screen/ai-settings.json`.
 */
@Serializable
data class AiSettings(
    /** Where Ollama listens. It is the local AI already set up for the Writing Suite. */
    val ollamaUrl: String = "http://localhost:11434",
    /** The Ollama model to use; empty means the first general chat model installed (never a custom one). */
    val model: String = "",
    /**
     * True once the Story Guide picked the model in AI settings. Until then the
     * app picks a general chat model by itself each start (and replaces an older
     * automatic pick, such as a custom writing model picked by list order).
     */
    val modelChosen: Boolean = false,
    /** Where whisper.cpp's server listens (its /inference door). */
    val whisperUrl: String = "http://127.0.0.1:8080",
    /** Which online AI the "Ask AI" button opens. */
    val onlineAi: String = "Claude",
    /** Which browser it opens in: the one signed in to the AI service. */
    val browser: String = "System default",
    /** Ask the local AI for tips by itself after each new bit of table talk. */
    val autoTips: Boolean = true,
    /** After Ask AI opens the AI, put its window beside the screen (screen left, AI right). */
    val dockAi: Boolean = true,
) {
    companion object {
        private val json = Json { prettyPrint = true; ignoreUnknownKeys = true }

        fun file(home: File = File(System.getProperty("user.home"))) = File(home, "Teller's Forge Screen/ai-settings.json")

        fun load(f: File = file()): AiSettings =
            if (!f.isFile) AiSettings() else runCatching { json.decodeFromString(serializer(), f.readText()) }.getOrDefault(AiSettings())

        fun save(settings: AiSettings, f: File = file()) {
            f.parentFile?.mkdirs()
            f.writeText(json.encodeToString(serializer(), settings))
        }
    }
}

/** The online AIs the "Ask AI" button can open. The packet is copied either way; the Story Guide pastes it in. */
object OnlineAi {
    val services = linkedMapOf(
        "Claude" to "https://claude.ai/new",
        "ChatGPT" to "https://chatgpt.com/",
        "Gemini" to "https://gemini.google.com/app",
        "Copy only" to "",
    )

    fun next(current: String): String {
        val names = services.keys.toList()
        return names[(names.indexOf(current) + 1).mod(names.size)]
    }

    val browsers = listOf("System default", "Chrome", "Edge", "Firefox")

    fun nextBrowser(current: String): String = browsers[(browsers.indexOf(current) + 1).mod(browsers.size)]

    /** How to start a browser by name on this computer, tried in order. */
    fun commands(browser: String, url: String, windows: Boolean): List<List<String>> {
        if (windows) {
            // "start" finds browsers that Windows knows by name (chrome, msedge, firefox).
            val exe = mapOf("Chrome" to "chrome", "Edge" to "msedge", "Firefox" to "firefox")[browser] ?: return emptyList()
            return listOf(listOf("cmd", "/c", "start", "", exe, url))
        }
        val names = when (browser) {
            "Chrome" -> listOf("google-chrome", "google-chrome-stable", "chromium", "chromium-browser")
            "Edge" -> listOf("microsoft-edge", "microsoft-edge-stable")
            "Firefox" -> listOf("firefox")
            else -> emptyList()
        }
        return names.map { listOf(it, url) }
    }

    /**
     * Opens [url] in the chosen browser. Falls back to the system's default
     * browser; returns a plain note when it had to.
     */
    fun open(url: String, browser: String): String? {
        val windows = System.getProperty("os.name").orEmpty().startsWith("Windows")
        for (cmd in commands(browser, url, windows)) {
            val ok = runCatching {
                val p = ProcessBuilder(cmd).redirectErrorStream(true).start()
                // "start" returns at once; a missing Linux browser fails at once too.
                !p.waitFor(3, java.util.concurrent.TimeUnit.SECONDS) || p.exitValue() == 0
            }.getOrDefault(false)
            if (ok) return null
        }
        runCatching { java.awt.Desktop.getDesktop().browse(URI(url)) }
            .onFailure { return "Couldn't open a browser. The packet is copied; open your AI by hand." }
        return if (browser == "System default") null else "Couldn't find $browser, so the default browser opened."
    }
}

private val http: HttpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()
private val lenient = Json { ignoreUnknownKeys = true; isLenient = true }

/**
 * Talks to Ollama on this computer (`/api/chat` and `/api/tags`). No internet, no
 * paid service: everything stays on the Story Guide's computer.
 */
class OllamaClient(private val baseUrl: String, private val model: String) : LocalModel {
    override fun chat(system: String, user: String, json: Boolean): String {
        val body = buildJsonObject {
            put("model", model)
            put("stream", false)
            if (json) put("format", "json")
            put("messages", buildJsonArray {
                add(buildJsonObject { put("role", "system"); put("content", system) })
                add(buildJsonObject { put("role", "user"); put("content", user) })
            })
            put("options", buildJsonObject { put("temperature", 0.4) })
            // Long enough for the next question of the same run; [rest] unloads it as soon as the run is over.
            put("keep_alive", KEEP_BETWEEN_QUESTIONS)
        }
        inUse += baseUrl to model
        val reply = send(
            HttpRequest.newBuilder(uri("/api/chat")).timeout(PATIENCE)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build(),
        )
        val obj = runCatching { lenient.parseToJsonElement(reply).jsonObject }.getOrNull()
            ?: throw AiProblem("Ollama sent back something the app can't read.")
        (obj["error"] as? JsonPrimitive)?.let { throw AiProblem("Ollama says: ${it.content}") }
        return (obj["message"] as? JsonObject)?.get("content")?.jsonPrimitive?.content
            ?: throw AiProblem("Ollama's answer had no text.")
    }

    override fun rest() {
        // Every model this app used, so changing the model or a setting during a run leaves none behind.
        // Only those: resting never loads a model just to unload it, and never touches another program's.
        for (used in inUse.toList()) {
            inUse -= used
            val (address, name) = used
            val body = buildJsonObject { put("model", name); put("keep_alive", 0) }
            // If this fails, Ollama unloads the model by itself after KEEP_BETWEEN_QUESTIONS.
            runCatching {
                http.send(
                    HttpRequest.newBuilder(URI(address.trimEnd('/') + "/api/generate")).timeout(Duration.ofSeconds(30))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build(),
                    HttpResponse.BodyHandlers.discarding(),
                )
            }
        }
    }

    private fun uri(path: String) = runCatching { URI(baseUrl.trimEnd('/') + path) }
        .getOrElse { throw AiProblem("The Ollama address \"$baseUrl\" isn't a web address.") }

    private fun send(request: HttpRequest): String {
        val response = try {
            try {
                http.send(request, HttpResponse.BodyHandlers.ofString())
            } catch (e: java.net.ConnectException) {
                // Ollama is installed but not running: start it and ask again.
                if (!OllamaStarter.ensure(baseUrl)) throw e
                http.send(request, HttpResponse.BodyHandlers.ofString())
            }
        } catch (e: java.net.http.HttpTimeoutException) {
            throw AiProblem("Ollama didn't answer within ${PATIENCE.toMinutes()} minutes. A smaller model may help.")
        } catch (e: Exception) {
            throw AiProblem("Can't reach Ollama at $baseUrl. The app tried to start it; is Ollama installed?")
        }
        if (response.statusCode() == 404) throw AiProblem("Ollama doesn't have the model \"$model\". Pick another in AI settings.")
        if (response.statusCode() !in 200..299) throw AiProblem("Ollama answered with an error (${response.statusCode()}).")
        return response.body()
    }

    companion object {
        /** How long to wait for one answer. A big model on a small computer is slow but good, so the app waits. */
        val PATIENCE: Duration = Duration.ofMinutes(30)

        private const val KEEP_BETWEEN_QUESTIONS = "5m"

        /** The address and name of each model this app has asked something since it last rested. */
        private val inUse: MutableSet<Pair<String, String>> = java.util.concurrent.ConcurrentHashMap.newKeySet()

        /**
         * General chat models the app may pick by itself, best first. Anything
         * else, such as a custom model built for another job (a writing model),
         * is only used when the Story Guide picks it in AI settings.
         */
        val GENERAL_MODELS = listOf("gemma3", "llama3.1", "llama3.2", "llama3.3", "llama3", "qwen3", "qwen2.5", "mistral", "phi4", "gemma2", "phi3")

        /** The model to use when none is picked: the first general chat model installed, never a custom one. */
        fun pickDefault(installed: List<String>): String? {
            fun family(name: String) = name.substringBefore(':')
            for (f in GENERAL_MODELS) {
                val matches = installed.filter { family(it) == f }
                // Prefer the plain or "latest" tag over a size we don't know is best.
                if (matches.isNotEmpty()) return matches.firstOrNull { it == f || it.endsWith(":latest") } ?: matches.first()
            }
            return null
        }

        /** The models installed in Ollama, by name. Throws [AiProblem] when Ollama can't be reached. */
        fun models(baseUrl: String): List<String> {
            // Start Ollama first if it is installed but not running.
            OllamaStarter.ensure(baseUrl)
            val response = try {
                http.send(
                    HttpRequest.newBuilder(URI(baseUrl.trimEnd('/') + "/api/tags")).timeout(Duration.ofSeconds(5)).GET().build(),
                    HttpResponse.BodyHandlers.ofString(),
                )
            } catch (e: Exception) {
                throw AiProblem("Can't reach Ollama at $baseUrl. The app tried to start it; is Ollama installed?")
            }
            if (response.statusCode() !in 200..299) throw AiProblem("Ollama answered with an error (${response.statusCode()}).")
            val obj = runCatching { lenient.parseToJsonElement(response.body()).jsonObject }.getOrNull() ?: return emptyList()
            return (obj["models"] as? JsonArray).orEmpty().mapNotNull { (it as? JsonObject)?.get("name")?.jsonPrimitive?.content }
        }
    }
}

/**
 * Sends a piece of recorded sound to whisper.cpp's server on this computer and
 * gets the words back. Nothing leaves the computer.
 */
class WhisperClient(private val baseUrl: String) {
    /** [wav] is a whole WAV file. [prompt] hints names Whisper should know (heroes, places). */
    fun transcribe(wav: ByteArray, prompt: String = ""): String {
        val boundary = "tf-" + UUID.randomUUID().toString().replace("-", "")
        val body = ByteArrayOutputStream().apply {
            fun text(name: String, value: String) {
                write("--$boundary\r\nContent-Disposition: form-data; name=\"$name\"\r\n\r\n$value\r\n".toByteArray())
            }
            write("--$boundary\r\nContent-Disposition: form-data; name=\"file\"; filename=\"talk.wav\"\r\nContent-Type: audio/wav\r\n\r\n".toByteArray())
            write(wav)
            write("\r\n".toByteArray())
            text("temperature", "0.0")
            text("response_format", "json")
            if (prompt.isNotBlank()) text("prompt", prompt)
            write("--$boundary--\r\n".toByteArray())
        }.toByteArray()
        val uri = runCatching { URI(baseUrl.trimEnd('/') + "/inference") }
            .getOrElse { throw AiProblem("The Whisper address \"$baseUrl\" isn't a web address.") }
        val response = try {
            http.send(
                HttpRequest.newBuilder(uri).timeout(Duration.ofMinutes(2))
                    .header("Content-Type", "multipart/form-data; boundary=$boundary")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body)).build(),
                HttpResponse.BodyHandlers.ofString(),
            )
        } catch (e: Exception) {
            throw AiProblem("Can't reach Whisper at $baseUrl. Is whisper-server running?")
        }
        if (response.statusCode() !in 200..299) throw AiProblem("Whisper answered with an error (${response.statusCode()}).")
        val obj = runCatching { lenient.parseToJsonElement(response.body()).jsonObject }.getOrNull()
            ?: return response.body().trim()
        (obj["error"] as? JsonPrimitive)?.let { throw AiProblem("Whisper says: ${it.content}") }
        return obj["text"]?.jsonPrimitive?.content?.trim().orEmpty()
    }

    companion object {
        /**
         * Whisper sometimes "hears" these in silence or noise. Lines that are only
         * one of them, or only a [bracketed] sound, are dropped.
         */
        private val noise = setOf("thank you.", "thanks for watching!", "thank you for watching.", "you", "bye.", ".")

        fun clean(text: String): String {
            val t = text.replace(Regex("""\[[^\]]*]|\([^)]*\)"""), " ").replace(Regex("\\s+"), " ").trim()
            return if (t.lowercase() in noise) "" else t
        }
    }
}
