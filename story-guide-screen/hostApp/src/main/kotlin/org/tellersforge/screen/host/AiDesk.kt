package org.tellersforge.screen.host

import java.io.File
import kotlin.random.Random
import kotlinx.coroutines.flow.MutableStateFlow
import org.tellersforge.screen.game.MapSpot
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.Json
import org.tellersforge.screen.ai.AiNotes
import org.tellersforge.screen.ai.AiReplyReader
import org.tellersforge.screen.ai.CardSource
import org.tellersforge.screen.ai.ContextMap
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.Effect
import org.tellersforge.screen.ai.EffectKind
import org.tellersforge.screen.ai.LiveContext
import org.tellersforge.screen.ai.LiveDiff
import org.tellersforge.screen.ai.MoveSpotter
import org.tellersforge.screen.ai.NameGuard
import org.tellersforge.screen.ai.Prompts
import org.tellersforge.screen.ai.SameIdea
import org.tellersforge.screen.ai.Suggestion
import org.tellersforge.screen.ai.SummaryRule
import org.tellersforge.screen.ai.PlotPoint
import org.tellersforge.screen.ai.QuestThread
import org.tellersforge.screen.ai.QuestNotes
import org.tellersforge.screen.ai.QuestKeeper
import org.tellersforge.screen.ai.TalkLine
import org.tellersforge.screen.ai.Tip
import org.tellersforge.screen.ai.Travel
import org.tellersforge.screen.game.Change

/**
 * The AI helper's desk on the host: the context map, where the party is, the
 * table talk, the running summary, tips and the Accept / Edit / Decline cards.
 * Saved in `ai-notes.json` beside the game, so it survives a restart.
 *
 * Nothing here reaches any client: the AI helper is for the Story Guide only.
 * The local AI is slow, so [think] and [summariseIfDue] are called off the screen's thread.
 */
/** The file beside a game's AI notes that keeps what was heard, and how many lines it keeps. */
const val HEARD_LOG = "heard.log"
const val HEARD_KEPT = 200

class AiDesk(
    private val notesFile: File,
    /** The context map pasted in for this game (`context-map.md` in the game's folder). It wins over the story's own. */
    private val mapFile: File,
    private val table: HostTable,
    private val gameName: () -> String,
    private val story: () -> StoryZip?,
    var model: LocalModel? = null,
    private val clock: () -> Long = System::currentTimeMillis,
    private val random: Random = Random.Default,
) {
    private val json = Json { prettyPrint = true; ignoreUnknownKeys = true }
    private val notesState = MutableStateFlow(load())
    private val mapState = MutableStateFlow<ContextMap?>(null)
    private val messageState = MutableStateFlow<String?>(null)
    private val busyState = MutableStateFlow(false)

    /** Everything the AI panel shows, live. */
    val notes: StateFlow<AiNotes> = notesState.asStateFlow()
    val map: StateFlow<ContextMap?> = mapState.asStateFlow()

    /** The last thing to tell the Story Guide ("Context map loaded: 6 scenes", "Can't reach Ollama…"). */
    val message: StateFlow<String?> = messageState.asStateFlow()

    /** True while the local AI is working. */
    val busy: StateFlow<Boolean> = busyState.asStateFlow()

    init { reloadMap() }

    // The context map.

    /** Loads the game's pasted map, or the story's own. Call again after opening another story. */
    @Synchronized
    fun reloadMap() {
        val pack = table.story.value
        val (text, from) = when {
            mapFile.isFile -> mapFile.readText() to "this game's context map"
            story()?.contextMap != null -> story()!!.contextMap!! to "the story's context map"
            else -> { mapState.value = null; return }
        }
        mapState.value = try {
            ContextMapMarkdown.read(text, pack).also { messageState.value = "Loaded ${from}: ${count(it)}." }
        } catch (e: Exception) {
            messageState.value = "Couldn't read $from: ${e.message}"
            null
        }
        val scene = notesState.value.sceneId
        if (scene != null && mapState.value?.scene(scene) == null) update { it.copy(sceneId = null) }
    }

    /**
     * The Story Guide pastes in the map the big AI wrote. It is checked against
     * the story first; a broken map is refused with a plain message and the old one stays.
     */
    @Synchronized
    fun importMap(markdown: String): Boolean {
        val text = markdown.trim().removePrefix("```markdown").removePrefix("```md").removePrefix("```").removeSuffix("```").trim()
        if (text.isEmpty()) { messageState.value = "Nothing to paste: copy the context map first."; return false }
        return try {
            val map = ContextMapMarkdown.read(text, table.story.value)
            mapFile.parentFile?.mkdirs()
            mapFile.writeText(text + "\n")
            mapState.value = map
            messageState.value = "Context map pasted: ${count(map)}." +
                (if (map.missingMaps.isNotEmpty()) " Spots on maps this game doesn't have were left out: ${map.missingMaps.joinToString(", ")}. Add those maps and paste the context map again to place them." else "")
            if (notesState.value.sceneId != null && map.scene(notesState.value.sceneId) == null) update { it.copy(sceneId = null) }
            // A fresh game starts where the prep put the adventure's start (its first scene): the party,
            // the marker and the Table's map go there by themselves.
            if (notesState.value.sceneId == null) map.scenes.firstOrNull()?.let { runCatching { setScene(it.id) } }
            true
        } catch (e: Exception) {
            messageState.value = "Couldn't use the pasted map: ${e.message}"
            false
        }
    }

    private fun count(m: ContextMap) =
        "${m.scenes.size} scenes, ${m.drawers.size} drawers, ${m.routes.size} roads, ${m.cards.size} encounter cards" +
            (if (m.problems.isNotEmpty()) " (left out ${m.problems.size} road(s) it couldn't read: ${m.problems.first()})" else "")

    // Where the party is.

    /** The Story Guide says where the party is now (no travel roll). */
    @Synchronized
    fun setScene(sceneId: String?, moveMarker: Boolean = true, area: String = "") {
        if (sceneId != null) requireNotNull(mapState.value?.scene(sceneId)) { "No scene $sceneId." }
        val moved = sceneId != notesState.value.sceneId
        update { it.copy(sceneId = sceneId, area = area) }
        if (moved && sceneId != null) runCatching { table.sceneChanged() }
        if (moveMarker) markParty(sceneId, area)
    }

    /** Where a place (a scene, by name) is on the story's maps: the map's name and the spot, or null. */
    fun placeSpot(name: String): Pair<String, MapSpot>? {
        val scene = mapState.value?.scenes?.firstOrNull { it.name.equals(name.trim(), true) } ?: return null
        val p = scene.spots.firstOrNull() ?: return null
        return p.map to MapSpot(p.x, p.y)
    }

    /** Every spot a place (a scene, by name) has on the story's maps: map name and spot. */
    fun placeSpots(name: String): List<Pair<String, MapSpot>> =
        mapState.value?.scenes?.firstOrNull { it.name.equals(name.trim(), true) }?.spots.orEmpty().map { it.map to MapSpot(it.x, it.y) }

    /** The scene near a spot on a map, by name, without moving the party there. */
    fun placeAt(mapName: String, x: Float, y: Float): String? = mapState.value?.sceneNear(mapName, x, y)?.name

    /** Puts the party marker at the current scene's spot, if it has one. True when the Table's map then has the party on it. */
    fun markScene(): Boolean {
        markParty(notesState.value.sceneId ?: return false)
        return table.tableMap()?.marker != null
    }

    /** Puts the party marker on the scene's spot on the story map, if the context map gives it one. */
    private fun markParty(sceneId: String?, area: String = "") {
        val scene = mapState.value?.scene(sceneId) ?: return
        // A named part of the place (the west shore of a lake) puts the marker on its own spot, on the maps that mark it.
        val spots = scene.areas.firstOrNull { it.name.equals(area, true) }?.spots?.takeIf { it.isNotEmpty() }
            ?: scene.spots.takeIf { it.isNotEmpty() } ?: return
        runCatching { table.moveParty(spots.map { Triple(it.map, it.x, it.y) }) }
    }

    /**
     * The Story Guide put the party marker on a map: the AI's scene follows, if a
     * scene is near that spot. Returns the scene's name, or null.
     */
    fun partyPlaced(mapName: String, x: Float, y: Float): String? {
        val near = mapState.value?.sceneNear(mapName, x, y) ?: return null
        // Dropped on a named part of the place (the west shore): the AI knows that too.
        val area = near.areas.mapNotNull { a -> a.spots.firstOrNull { it.map.equals(mapName, true) }?.let { p -> a.name to ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y)) } }
            .filter { it.second <= 0.04f * 0.04f }.minByOrNull { it.second }?.first.orEmpty()
        if (near.id != notesState.value.sceneId || area != notesState.value.area) setScene(near.id, moveMarker = false, area = area)
        return if (area.isEmpty()) near.name else "${near.name} ($area)"
    }

    /**
     * The party travels to another scene. The host rolls the road's chance; on a
     * hit, a travel card waits for Accept or Decline. Returns the roll for the log.
     */
    @Synchronized
    fun travelTo(sceneId: String): Travel.Result {
        val m = mapState.value ?: error("No context map yet.")
        val to = m.scene(sceneId) ?: error("No scene $sceneId.")
        val result = Travel.roll(m, notesState.value.sceneId, sceneId, random)
        if (sceneId != notesState.value.sceneId) runCatching { table.sceneChanged() }
        update { n ->
            val card = result.card?.let { c ->
                Suggestion(n.nextId, "On the way to ${to.name}: ${c.name}." + if (c.text.isNotBlank()) " ${c.text}" else "", Travel.effectOf(c), CardSource.TRAVEL)
            }
            n.copy(
                sceneId = sceneId,
                area = "",
                log = (n.log + result.describe(to.name)).takeLast(AiNotes.MAX_LOG),
                cards = n.cards + listOfNotNull(card),
                nextId = if (card != null) n.nextId + 1 else n.nextId,
            )
        }
        markParty(sceneId)
        return result
    }

    // Table talk.

    /** Words Whisper heard (or the Story Guide typed). */
    @Synchronized
    fun hear(text: String) {
        val t = text.trim()
        if (t.isEmpty()) return
        update { it.copy(talk = it.talk + TalkLine(clock(), t)) }
        val move = spotMoves(t)
        keepHeard(t, move)
    }

    /**
     * What was heard, kept in "heard.log" beside the notes (the last [HEARD_KEPT] lines), with the move it gave
     * or why it gave none, so a missed move can be traced to what Whisper actually wrote (Danny, 2026-12-11).
     */
    private fun keepHeard(text: String, move: String) {
        runCatching {
            val log = File(notesFile.parentFile ?: return, HEARD_LOG)
            val stamp = java.time.LocalTime.now().withNano(0)
            val lines = (if (log.isFile) log.readLines() else emptyList()) + "$stamp  $text  =>  $move"
            log.writeText(lines.takeLast(HEARD_KEPT).joinToString("\n", postfix = "\n"))
        }
    }

    /** Moves said aloud become cards at once, without waiting for the local AI (it kept missing them). */
    private fun spotMoves(talk: String): String {
        val m = mapState.value ?: return "no context map, so no places to move to"
        val scenes = m.scenes.associate { it.id to it.name }
        val areas = m.scenes.associate { it.id to it.areas.map { a -> a.name } }
        val partyArea = notesState.value.area
        val heroes = table.view.value.heroes
        val said = mutableListOf<String>()
        // Whisper cuts the talk into pieces, so a move can start in one piece and end in the next:
        // a line that says nothing alone is tried again with the piece before it.
        val before = notesState.value.talk.dropLast(1).lastOrNull()?.text?.split(Regex("""(?<=[.!?])\s+"""))?.lastOrNull()
            ?.takeIf { !it.trimEnd().endsWith(".") && !it.trimEnd().endsWith("!") && !it.trimEnd().endsWith("?") }
        talk.split(Regex("""(?<=[.!?])\s+""")).forEachIndexed { i, line ->
            val move = MoveSpotter.spot(line, scenes, heroes, notesState.value.sceneId, areas, partyArea)
                ?: before?.takeIf { i == 0 && MoveSpotter.spot(it, scenes, heroes, notesState.value.sceneId, areas, partyArea) == null }
                    ?.let { MoveSpotter.spot("$it $line", scenes, heroes, notesState.value.sceneId, areas, partyArea) }
                ?: return@forEachIndexed
            val already = notesState.value.cards.any { it.effect == move.effect }
            update { n ->
                if (n.cards.any { it.effect == move.effect }) n
                else n.copy(cards = n.cards + Suggestion(n.nextId, move.text, move.effect), nextId = n.nextId + 1)
            }
            said += if (already) "${move.text} (card already waiting)" else move.text
        }
        return said.joinToString("; ").ifEmpty { MoveSpotter.why(talk, scenes, notesState.value.sceneId) }
    }

    /**
     * Shrinks the talk into the running summary when it is time (every few
     * minutes, or when a lot has been said). The raw talk is then dropped.
     * Returns true when it summarised.
     */
    fun summariseIfDue(force: Boolean = false): Boolean {
        val snapshot = notesState.value
        if (snapshot.talk.isEmpty() || (!force && !SummaryRule.due(snapshot, clock()))) return false
        val ai = model ?: return false
        val ask = Prompts.summary(snapshot.summary, snapshot.log, snapshot.talk, mapState.value?.scene(snapshot.sceneId)?.name)
        val given = ask + "\n" + nameSources()
        var text = working { ai.chat(Prompts.SUMMARY_SYSTEM, ask) } ?: return false
        var invented = NameGuard.invented(text, given)
        if (invented.isNotEmpty()) {
            // One more try, naming what it made up.
            text = working {
                ai.chat(Prompts.SUMMARY_SYSTEM, ask + "\n\nDo not use these names, they are not in the notes: ${invented.joinToString()}.")
            } ?: return false
            invented = NameGuard.invented(text, given)
        }
        if (invented.isNotEmpty()) {
            messageState.value = "The summary was skipped: the local AI made up names (${invented.joinToString()}). The talk is kept for the next try."
            return false
        }
        val summary = text.trim().take(2000)
        if (summary.isEmpty()) return false
        synchronized(this) {
            update { n -> n.copy(summary = summary, talk = n.talk.drop(snapshot.talk.size), lastSummaryAt = clock()) }
        }
        return true
    }

    /**
     * Asks the local AI for tips and suggestions for this moment, from the
     * layered context. Returns how many tips and cards were added.
     */
    fun think(): Int {
        val ai = model ?: run { messageState.value = "No local AI set up. Check AI settings."; return 0 }
        // Whatever changed in the app since the AI last looked goes in first, so it works from the game as it is.
        noteChanges()
        val (context, recent, sceneName) = synchronized(this) {
            Triple(context(), notesState.value.tips.map { it.text }, mapState.value?.scene(notesState.value.sceneId)?.name)
        }
        val justSaid = notesState.value.talk.takeLast(3).map { it.text }
        val ask = Prompts.live(context, recent, sceneName, justSaid)
        val text = working { ai.chat(Prompts.LIVE_SYSTEM, ask, json = true) } ?: return 0
        return synchronized(this) {
            val read = AiReplyReader.read(text, table.view.value, table.story.value, scenes = mapState.value?.scenes.orEmpty().associate { it.id to it.name })
            // Tips and cards that make up a name are dropped: new names need the Story Guide's approval.
            val given = ask + "\n" + nameSources()
            val reply = read.copy(
                tips = read.tips.filter { NameGuard.invented(it, given).isEmpty() },
                suggestions = read.suggestions.filter { NameGuard.invented(it.first, given).isEmpty() },
            )
            val n0 = notesState.value
            val m = matcher()
            // Anything already said, shown, accepted or declined counts as known, even in other words or with another number.
            val knownIdeas = n0.cards.map { it.text to it.effect } + (n0.log + n0.declined).map { it to Effect() }
            var added = 0
            update { n ->
                var id = n.nextId
                val tips = mutableListOf<Tip>()
                reply.tips.forEach { t ->
                    val seen = (n0.tips.map { it.text } + tips.map { it.text }).any { m.same(it, Effect(), t, Effect()) }
                    if (!seen) tips += Tip(id++, t)
                }
                val cards = mutableListOf<Suggestion>()
                reply.suggestions.forEach { (t, e) ->
                    val seen = (knownIdeas + cards.map { it.text to it.effect }).any { (kt, ke) -> m.same(kt, ke, t, e) }
                    if (!seen) cards += Suggestion(id++, t, e)
                }
                added = tips.size + cards.size
                n.copy(tips = (n.tips + tips).takeLast(AiNotes.MAX_TIPS), cards = n.cards + cards, nextId = id)
            }
            if (added == 0 && reply.tips.isEmpty() && reply.suggestions.isEmpty()) messageState.value = "The local AI had nothing to add."
            added
        }
    }

    /** The game as the AI last saw it, to tell it what changed since (Danny, 2026-12-11: keep the local AI in step). */
    private var lastGlance: LiveDiff.Glance? = null

    private fun glanceNow() = LiveDiff.glance(table.view.value, mapState.value?.scene(notesState.value.sceneId)?.name)

    /**
     * Puts what changed in the app since the AI last looked (by hand, a player's approved request, the map)
     * into the session log the AI reads. Cheap: the app calls it every few seconds. Returns the new lines.
     */
    @Synchronized
    fun noteChanges(): List<String> {
        val now = glanceNow()
        val was = lastGlance
        lastGlance = now
        if (was == null) return emptyList()
        val lines = LiveDiff.changes(was, now)
        if (lines.isNotEmpty()) update { n -> n.copy(log = (n.log + lines).takeLast(AiNotes.MAX_LOG)) }
        return lines
    }

    /** Every name the game knows, so the name check never mistakes a real one for an invented one. */
    private fun nameSources(): String {
        val pack = table.story.value
        return (table.view.value.heroes.map { it.name } + pack?.creatures.orEmpty().map { it.name } +
            pack?.encounters.orEmpty().flatMap { listOf(it.name, it.place) } + mapState.value?.let { m ->
                m.scenes.flatMap { listOf(it.name, it.where, it.present, it.notes) } + m.drawers.flatMap { listOf(it.name, it.text) } + m.cards.flatMap { listOf(it.name, it.text) }
            }.orEmpty() + gameName() + (pack?.name ?: "") + story()?.markdown.orEmpty()).joinToString("\n")
    }

    /** Tells ideas apart by what they are about: the game's heroes, creatures and encounters. */
    private fun matcher(): SameIdea.Matcher {
        val save = table.view.value
        val pack = table.story.value
        val creatures = pack?.creatures.orEmpty().map { it.name } + save.combat?.fighters.orEmpty().filter { it.creature != null }.map { it.name }
        val encounters = pack?.encounters.orEmpty().associate { e -> e.id to e.creatures.keys.map { pack!!.creature(it)?.name ?: it } }
        return SameIdea.Matcher(save.heroes.associate { it.id to it.name }, creatures, encounters)
    }

    private fun <T> working(action: () -> T): T? {
        busyState.value = true
        return try {
            action().also { messageState.value = null }
        } catch (e: AiProblem) {
            messageState.value = e.message
            null
        } catch (e: Exception) {
            messageState.value = "The local AI ran into a problem: ${e.message}"
            null
        } finally {
            busyState.value = false
        }
    }

    // Cards and tips.

    /**
     * Accept: the change goes into the game at once (a hero's player gets the
     * usual notice) and the event goes into the session log. [edited] is the
     * card after the Story Guide's Edit. Returns a problem in plain words, or null.
     */
    @Synchronized
    fun accept(cardId: Long, edited: Suggestion? = null): String? {
        val card = edited ?: notesState.value.cards.firstOrNull { it.id == cardId } ?: return "That card is gone."
        noteChanges()
        val problem = runCatching { apply(card.effect) }.exceptionOrNull()?.let { "Couldn't do it: ${it.message}" }
        if (problem != null) { messageState.value = problem; return problem }
        // The card itself goes in the log below; its effect isn't logged again as a change.
        lastGlance = glanceNow()
        update { n -> n.copy(cards = n.cards.filterNot { it.id == cardId }, log = (n.log + card.text).takeLast(AiNotes.MAX_LOG)) }
        return null
    }

    @Synchronized
    fun decline(cardId: Long) = update { n ->
        val card = n.cards.firstOrNull { it.id == cardId }
        n.copy(cards = n.cards.filterNot { it.id == cardId }, declined = (n.declined + listOfNotNull(card?.text)).takeLast(20))
    }

    @Synchronized
    fun dismissTip(tipId: Long) = update { n -> n.copy(tips = n.tips.filterNot { it.id == tipId }) }

    /** Starts the notes afresh for a new session; the map and the scene stay. */
    @Synchronized
    // A new session keeps the quest notes: the story goes on.
    fun newSession() = update { AiNotes(sceneId = it.sceneId, nextId = it.nextId, quests = it.quests) }

    /**
     * Asks the local AI to bring the quest notes up to date (Danny, 2026-12-11: the most important help the AI gives):
     * the threads the players are on, their critical plot points, and what could follow. Returns true when it did.
     */
    fun updateQuests(): Boolean {
        val ai = model ?: run { messageState.value = "No local AI set up. Check AI settings."; return false }
        val (ask, quests, old) = synchronized(this) {
            val n = notesState.value
            val quests = mapState.value?.quests.orEmpty()
            Triple(QuestKeeper.ask(context(), quests, n.quests, n.summary, n.talk.takeLast(4).map { it.text }), quests, n.quests)
        }
        val text = working { ai.chat(QuestKeeper.SYSTEM, ask, json = true) } ?: return false
        val given = ask + "\n" + nameSources()
        val read = QuestKeeper.read(text, quests, old, clock()) { NameGuard.invented(it, given).isEmpty() } ?: return false
        synchronized(this) {
            // Ticks the Story Guide made while the AI was thinking stay.
            val now = notesState.value.quests
            fun doneIn(q: QuestNotes, t: String, p: String) = q.threads.firstOrNull { it.name == t }?.points?.firstOrNull { it.text == p }?.done
            val merged = read.copy(threads = read.threads.map { t ->
                t.copy(points = t.points.map { p ->
                    val mine = doneIn(now, t.name, p.text)
                    if (mine != null && mine != (doneIn(old, t.name, p.text) ?: false)) p.copy(done = mine) else p
                })
            })
            update { it.copy(quests = merged) }
        }
        return true
    }

    /** The Story Guide ticks a plot point on or off by hand. */
    fun togglePoint(thread: String, point: String) = synchronized(this) { update { it.copy(quests = it.quests.toggle(thread, point)) } }

    /** The Story Guide starts a quest from prep by hand (it goes first, as the current one). */
    fun startQuest(name: String) = synchronized(this) {
        val q = mapState.value?.quests?.firstOrNull { it.name == name } ?: return@synchronized
        update { n ->
            val existing = n.quests.threads.firstOrNull { it.name == q.name } ?: QuestThread(q.name, points = q.points.map { PlotPoint(it) }, fromPrep = true)
            n.copy(quests = n.quests.copy(threads = (listOf(existing) + n.quests.threads.filter { it.name != q.name }).take(QuestNotes.MAX_THREADS), next = n.quests.next.filterNot { it.equals(q.name, true) }))
        }
    }

    /** The Story Guide drops a thread from the notes (finished, or not one they follow). */
    fun dropThread(name: String) = synchronized(this) { update { n -> n.copy(quests = n.quests.copy(threads = n.quests.threads.filter { it.name != name })) } }

    private fun apply(effect: Effect) {
        when (effect.kind) {
            EffectKind.NONE -> Unit
            EffectKind.STAT -> table.storyGuideChange(effect.target, Change.AdjustStat(effect.stat, effect.by))
            EffectKind.ITEM -> table.storyGuideChange(effect.target, Change.AdjustItem(effect.name, effect.by))
            EffectKind.CONDITION -> table.addCondition(effect.target, effect.name, effect.rounds)
            EffectKind.FIGHT -> table.fightCreatures(table.storyCreatures(effect.encounter, effect.creatures))
            EffectKind.MOVE -> setScene(effect.name, area = effect.area)
            EffectKind.GROUP -> table.setHeroGroup(effect.target, effect.by)
            EffectKind.PLACE -> table.setHeroLocation(effect.target, effect.name)
        }
    }

    // Packets.

    /** What the local AI sees right now, in layers. */
    @Synchronized
    fun context(extraText: String = ""): String = LiveContext.build(
        LiveContext.Input(gameName(), table.view.value, notesState.value, table.story.value, mapState.value),
        extraText,
    )

    /** The "Ask AI" packet for an online AI: the layered context plus the Story Guide's question. */
    fun askAiPacket(question: String): String = Prompts.askAi(context(question), question)

    /** The story's maps for the big AI: its ## Pictures, not the encounter pictures. */
    fun mapPictures(): List<org.tellersforge.screen.game.StoryPicture> {
        val pack = table.story.value ?: return emptyList()
        return pack.pictures.filter { p -> p.isMap && pack.encounters.none { it.name == p.name } }
    }

    /** The prep packet for a big online AI: the story file and the context map format. */
    fun prepPacket(): String = Prompts.prep(story()?.markdown.orEmpty().ifBlank { "(No story file is open.)" }, table.story.value)

    /** Names Whisper should know: heroes, creatures and places. */
    fun whisperHints(): String {
        // Places first (Whisper only reads the start of its hint, and the 40 creatures pushed the places out, so it
        // heard "Yeller Stonelik"), the party's place and where it leads before the rest; then heroes, then creatures.
        val m = mapState.value
        val here = m?.scene(notesState.value.sceneId)
        val near = here?.leadsTo.orEmpty().mapNotNull { n -> m?.scenes?.firstOrNull { it.name.equals(n, true) || it.id == n }?.name }
        val names = listOfNotNull(here?.name) + here?.areas.orEmpty().map { it.name } + near + m?.scenes.orEmpty().map { it.name } +
            table.view.value.heroes.map { it.name } + table.story.value?.creatures.orEmpty().map { it.name }
        return names.distinct().joinToString(", ").take(600)
    }

    private fun update(change: (AiNotes) -> AiNotes) {
        val next = change(notesState.value)
        notesState.value = next
        write(next)
    }

    private fun write(n: AiNotes) {
        notesFile.parentFile?.mkdirs()
        val temp = File(notesFile.path + ".tmp")
        temp.writeText(json.encodeToString(AiNotes.serializer(), n))
        if (!temp.renameTo(notesFile)) {
            notesFile.delete()
            check(temp.renameTo(notesFile)) { "Couldn't save ${notesFile.path}." }
        }
    }

    private fun load(): AiNotes =
        if (!notesFile.isFile) AiNotes()
        else runCatching { json.decodeFromString(AiNotes.serializer(), notesFile.readText()) }.getOrDefault(AiNotes())
}

/**
 * Writes the story's map pictures into [folder] as files named after the maps
 * (old map files there are cleared first). Returns how many were saved.
 */
internal fun saveMaps(bytesOf: (String) -> ByteArray?, maps: List<org.tellersforge.screen.game.StoryPicture>, folder: java.io.File): Int {
    folder.mkdirs()
    folder.listFiles().orEmpty().filter { it.isFile && it.extension.lowercase() in setOf("png", "jpg", "jpeg", "webp", "gif", "svg") }.forEach { it.delete() }
    return maps.count { m ->
        val bytes = bytesOf(m.key) ?: return@count false
        val safe = m.name.replace(Regex("""[^A-Za-z0-9 ._-]"""), "").trim().ifEmpty { "map" }
        val ext = m.key.substringAfterLast('.', "jpg").lowercase().let { if (it == "svg" && !VectorMap.isSvg(bytes)) "jpg" else it }
        java.io.File(folder, "$safe.$ext").writeBytes(bytes)
        true
    }
}
