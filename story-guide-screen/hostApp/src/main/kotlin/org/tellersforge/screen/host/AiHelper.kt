package org.tellersforge.screen.host

import java.awt.Toolkit
import java.awt.datatransfer.DataFlavor
import java.awt.datatransfer.StringSelection
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.tellersforge.screen.ai.AiNotes
import org.tellersforge.screen.ai.ContextMap
import org.tellersforge.screen.ai.Suggestion
import org.tellersforge.screen.connect.GameCard

/** Everything the Story Guide can do in the AI helper panel. */
interface AiActions {
    fun startListening()
    fun stopListening()
    fun setScene(sceneId: String?)
    fun travelTo(sceneId: String)
    fun copyPrepPacket()
    /** Saves the story's maps as picture files and opens their folder, to attach to the big AI's chat with the prep packet. */
    fun saveMapsForAi()
    fun pasteContextMap()
    fun getTips()
    fun summariseNow()
    fun hear(text: String)
    fun accept(cardId: Long, edited: Suggestion?)
    fun decline(cardId: Long)
    fun dismissTip(tipId: Long)
    fun askAi(question: String)
    /** Put the online AI's window beside the screen: the screen on the left, the AI on the right. */
    fun dockAi()
    fun newSession()
    fun changeSettings(change: (AiSettings) -> AiSettings)
    fun nextModel()
    /** Quest notes (shown in the action window with fights). */
    fun updateQuests() {}
    fun togglePoint(thread: String, point: String) {}
    fun startQuest(name: String) {}
    fun dropThread(name: String) {}
}

/** What the AI panel shows. */
data class AiView(
    val notes: AiNotes,
    val map: ContextMap?,
    val message: String?,
    val busy: Boolean,
    val listening: Listening,
    val settings: AiSettings,
    /** What the last button did, such as "Prep packet copied". */
    val done: String? = null,
    /** How loud the microphone is now, 0 to 1, while listening. */
    val micLevel: Float = 0f,
    /** What happened to the last piece of sound (the words heard, or why none). */
    val lastPiece: String = "",
)

/**
 * Joins the AI helper's parts on the host: the desk (notes, map, cards), the
 * local AI (Ollama), listening (Whisper), the settings and the clipboard.
 * The local AI's slow work runs one job at a time on its own thread, so the
 * screen never freezes.
 */
/** Changes alone (no table talk) make the local AI look again at most this often. */
private const val CHANGE_THINK_MILLIS = 45_000L

class AiHelper(
    store: GameStore,
    card: GameCard,
    table: HostTable,
    gameName: () -> String,
    private val story: () -> StoryZip?,
    private val settingsFile: java.io.File = AiSettings.file(),
    /** Reads a picture by its key (story, wiki or a map added to the game). */
    private val pictureBytes: (String) -> ByteArray? = { null },
) : AiActions {
    /**
     * Where "Save maps for the AI" puts the story's map pictures: a new folder each time under
     * Documents\Teller's Forge\Exports, so nothing the user kept there is ever replaced.
     */
    private val exportsRoot: () -> java.io.File = { GameFiles.standardFolder(GameFiles.EXPORTS) }
    private val gameNameNow = gameName
    private fun newMapsFolder(): java.io.File {
        val stamp = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))
        val game = gameNameNow().replace(Regex("""[^A-Za-z0-9 ._-]"""), "").trim().ifEmpty { "Game" }
        return java.io.File(exportsRoot(), "$game maps for the AI $stamp")
    }
    private val settingsState = MutableStateFlow(AiSettings.load(settingsFile))
    val settings: StateFlow<AiSettings> = settingsState.asStateFlow()

    private val doneState = MutableStateFlow<String?>(null)
    /** What the last button did, in plain words ("Prep packet copied"). */
    val done: StateFlow<String?> = doneState.asStateFlow()

    val desk = AiDesk(store.aiNotesFile(card), store.contextMapFile(card), table, gameName, story)
    private val worker = Executors.newSingleThreadExecutor { Thread(it, "tf-ai").apply { isDaemon = true } }
    private val thinkQueued = AtomicBoolean(false)

    /**
     * Jobs waiting or running, so the model is only unloaded once nothing else is waiting for it.
     * Must stay above the init block, which already queues the first jobs.
     */
    private val jobs = AtomicInteger(0)

    /** The Story Guide screen's own window, so docking can move it to the left. */
    @Volatile var hostWindow: java.awt.Window? = null

    /** Docking waits for the browser on its own thread, so the local AI's jobs never wait behind it. */
    private val docker = Executors.newSingleThreadExecutor { Thread(it, "tf-dock").apply { isDaemon = true } }

    val listener = Listener(
        whisper = { WhisperClient(settingsState.value.whisperUrl) },
        hints = desk::whisperHints,
        heard = { words ->
            desk.hear(words)
            if (settingsState.value.autoTips) queueThink() else queue { if (desk.summariseIfDue()) desk.updateQuests() }
        },
    )

    /** Watches the game for changes the local AI should know about (by hand, players, the map). */
    private val watcher = Executors.newSingleThreadScheduledExecutor { Thread(it, "tf-ai-watch").apply { isDaemon = true } }
    @Volatile private var lastChangeThink = 0L

    init {
        // Every few seconds: log what changed; with tips on, the AI also looks again (at most every 45 s for changes alone).
        watcher.scheduleWithFixedDelay({
            runCatching {
                val lines = desk.noteChanges()
                val now = System.currentTimeMillis()
                if (lines.isNotEmpty() && settingsState.value.autoTips && desk.model != null && now - lastChangeThink > CHANGE_THINK_MILLIS) {
                    lastChangeThink = now
                    queueThink()
                }
            }
        }, 5, 5, java.util.concurrent.TimeUnit.SECONDS)
        useSettings(settingsState.value)
        // Start Ollama with the app (if it is installed and not running yet), so the first tip doesn't wait for it.
        queue { OllamaStarter.ensure(settingsState.value.ollamaUrl) }
    }

    private fun useSettings(s: AiSettings) {
        desk.model = if (s.model.isNotBlank() && s.modelChosen) OllamaClient(s.ollamaUrl, s.model) else null
        if (!s.modelChosen) queue {
            // No model picked yet: take a general chat model, never a custom one (such as a writing model).
            val installed = runCatching { OllamaClient.models(s.ollamaUrl) }.getOrNull() ?: return@queue
            val m = OllamaClient.pickDefault(installed)
            if (m != null) changeSettings { it.copy(model = m, modelChosen = false) }
            else say("No general chat model found in Ollama. Pick a model in AI settings, or install one (ollama pull gemma3:4b).")
        }
    }

    /** Runs hard, then rests: when the last waiting job is done, the local AI gives the computer back. */
    private fun queue(job: () -> Unit) {
        jobs.incrementAndGet()
        worker.execute {
            runCatching(job)
            if (jobs.decrementAndGet() == 0) desk.model?.rest()
        }
    }

    /** Tips after new talk: at most one waiting at a time, so a slow model never builds a queue. */
    private fun queueThink() {
        if (!thinkQueued.compareAndSet(false, true)) return
        queue {
            thinkQueued.set(false)
            // Each new summary means the story moved on: the quest notes catch up too.
            if (desk.summariseIfDue()) desk.updateQuests()
            desk.think()
        }
    }

    private fun say(text: String) { doneState.value = text }

    override fun startListening() {
        doneState.value = null
        // Start Whisper first if it's on this computer and not running yet (the first piece of talk is sent ~20 s in).
        docker.execute {
            when (val r = WhisperStarter.ensure(settingsState.value.whisperUrl)) {
                is WhisperStarter.Result.Missing -> say(WhisperStarter.missingText(r.what))
                is WhisperStarter.Result.Failed -> say(r.why)
                else -> {}
            }
        }
        listener.start()
    }
    override fun stopListening() = listener.stop()
    override fun setScene(sceneId: String?) { runCatching { desk.setScene(sceneId) } }

    override fun travelTo(sceneId: String) {
        runCatching { desk.travelTo(sceneId) }.onSuccess { r ->
            val to = desk.map.value?.scene(sceneId)?.name ?: sceneId
            say(r.describe(to))
        }
    }

    override fun copyPrepPacket() {
        copy(desk.prepPacket())
        say(
            if (mapsFor().isEmpty()) "Prep packet copied. Paste it into a big online AI."
            else "Prep packet copied. Paste it into a big online AI, and attach the map pictures too (Save maps for the AI)."
        )
    }

    /** The story's maps (its ## Pictures), not the encounter pictures. */
    private fun mapsFor() = desk.mapPictures()

    override fun saveMapsForAi() {
        val maps = mapsFor()
        if (maps.isEmpty()) { say("This game has no maps yet. Add one in the Map panel (Add a map to this game…)."); return }
        val mapsFolder = newMapsFolder()
        val saved = runCatching { saveMaps(pictureBytes, maps, mapsFolder) }.getOrElse { say("Couldn't save the maps: ${it.message}"); return }
        runCatching { java.awt.Desktop.getDesktop().open(mapsFolder) }
        say("Saved $saved map${if (saved == 1) "" else "s"} in ${mapsFolder.path}. Drag them into the AI chat with the prep packet.")
    }

    override fun pasteContextMap() {
        val text = runCatching {
            Toolkit.getDefaultToolkit().systemClipboard.getData(DataFlavor.stringFlavor) as? String
        }.getOrNull().orEmpty()
        doneState.value = null
        desk.importMap(text)
    }

    override fun getTips() = queue { desk.think() }
    override fun summariseNow() = queue { if (desk.summariseIfDue(force = true)) desk.updateQuests() }
    override fun updateQuests() = queue { desk.updateQuests() }
    override fun togglePoint(thread: String, point: String) = desk.togglePoint(thread, point)
    override fun startQuest(name: String) = desk.startQuest(name)
    override fun dropThread(name: String) = desk.dropThread(name)
    override fun hear(text: String) { desk.hear(text); if (settingsState.value.autoTips) queueThink() }
    override fun accept(cardId: Long, edited: Suggestion?) { desk.accept(cardId, edited) }
    override fun decline(cardId: Long) = desk.decline(cardId)
    override fun dismissTip(tipId: Long) = desk.dismissTip(tipId)
    override fun newSession() = desk.newSession()

    override fun askAi(question: String) {
        copy(desk.askAiPacket(question))
        val service = settingsState.value.onlineAi
        val url = OnlineAi.services[service].orEmpty()
        if (url.isEmpty()) { say("Ask AI packet copied. Paste it into your AI."); return }
        val browser = settingsState.value.browser
        val note = OnlineAi.open(url, browser)
        say("Ask AI packet copied. Paste it into $service." + (note?.let { " $it" } ?: ""))
        if (settingsState.value.dockAi) dockAi()
    }

    override fun dockAi() {
        val service = settingsState.value.onlineAi.takeIf { it in OnlineAi.services } ?: "Claude"
        docker.execute {
            val problem = runCatching { WindowDock.dock(hostWindow, service, org.tellersforge.screen.AppInfo.NAME) }
                .getOrElse { "Couldn't move the windows (${it.message})." }
            if (problem != null) say(problem)
        }
    }

    override fun changeSettings(change: (AiSettings) -> AiSettings) {
        val next = change(settingsState.value)
        settingsState.value = next
        runCatching { AiSettings.save(next, settingsFile) }
        desk.model = if (next.model.isNotBlank()) OllamaClient(next.ollamaUrl, next.model) else null
    }

    override fun nextModel() = queue {
        val s = settingsState.value
        val models = try { OllamaClient.models(s.ollamaUrl) } catch (e: AiProblem) { say(e.message ?: ""); return@queue }
        if (models.isEmpty()) { say("Ollama has no models installed yet."); return@queue }
        val next = models[(models.indexOf(s.model) + 1).mod(models.size)]
        changeSettings { it.copy(model = next, modelChosen = true) }
        say("Local AI model: $next")
    }

    private fun copy(text: String) = runCatching {
        Toolkit.getDefaultToolkit().systemClipboard.setContents(StringSelection(text), null)
    }
}

