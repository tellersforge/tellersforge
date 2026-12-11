package org.tellersforge.screen.host

import java.io.File
import kotlin.random.Random
import kotlin.system.exitProcess
import org.tellersforge.screen.ai.EffectKind
import org.tellersforge.screen.ai.describe

/**
 * A check of the AI helper that runs without the window, for testing on a
 * computer by script: `gradlew :hostApp:aiCheck`.
 *
 * It opens the Eggs Over Sunburn test story with its test context map in a
 * scratch folder (never the real games), shows the layered context, rolls a
 * travel encounter, then asks the real local AI (Ollama) for a summary, tips and
 * cards. The packets are written to `hostApp/build/ai-check/` to read.
 *
 * Settings: `TF_OLLAMA` (default http://localhost:11434) and `TF_MODEL`
 * (default: the model picked in AI settings, else the first general chat model, never a custom one).
 * Ends with 0 when everything worked, 2 when Ollama can't be reached, 1 on any other problem.
 */
fun main() {
    val out = File("build/ai-check").apply { mkdirs() }
    val scratch = File(out, "games").apply { deleteRecursively() }
    fun step(text: String) = println("\n== $text")
    fun fail(text: String): Nothing { println("FAIL: $text"); exitProcess(1) }

    step("Opening the test story and its context map")
    val wiki = WikiLibrary.find()
    val story = StoryZip.bundled("eggs-over-sunburn", wiki) ?: fail("the test story didn't open")
    if (story.contextMap == null) fail("the test story has no context-map.md")
    val store = GameStore(scratch)
    val card = store.openOrCreate("AI check")
    val table = store.table(card, story.pack).apply { addSampleHeroesIfEmpty() }
    val desk = AiDesk(store.aiNotesFile(card), store.contextMapFile(card), table, { card.name }, { story }, random = Random(7))
    val map = desk.map.value ?: fail("the context map didn't load: ${desk.message.value}")
    println("OK: ${desk.message.value}")

    step("Scene and travel")
    desk.setScene("sunburn-springs")
    println("OK: the party starts at ${map.scene(desk.notes.value.sceneId)?.name}")
    val travel = desk.travelTo("geyser-basins")
    println("OK: ${travel.describe("Geyser Basins")}; the party is now at ${map.scene(desk.notes.value.sceneId)?.name}")
    desk.notes.value.cards.forEach { println("   Card waiting: ${it.text} -> ${it.effect.describe(table.view.value, story.pack)}") }

    step("Layered context")
    desk.setScene("sunburn-springs")
    println("OK: party moved back to Sunburn Springs (no roll) for the rest of the check")
    listOf(
        "Okay, you're all at the springs, the cook is frying eggs.",
        "I want to ask the cook if anyone has come up the road today.",
        "The Scout Sniper checks the rifle and counts the tabs.",
    ).forEach(desk::hear)
    val context = desk.context()
    File(out, "context.txt").writeText(context)
    if ("The camp cook" !in context) fail("the cook's drawer should open when the talk mentions the cook")
    if ("## Stats of who is here" !in context) fail("the stats layer is missing")
    println("OK: ${context.length} characters, drawer \"The camp cook\" opened by the talk (saved to build/ai-check/context.txt)")
    File(out, "ask-ai-packet.txt").writeText(desk.askAiPacket("Where could the dogs' handler be hiding?"))
    File(out, "prep-packet.txt").writeText(desk.prepPacket())
    println("OK: Ask AI and prep packets saved to build/ai-check/")

    step("Local AI (Ollama)")
    val url = System.getenv("TF_OLLAMA")?.takeIf { it.isNotBlank() } ?: AiSettings().ollamaUrl
    val models = try { OllamaClient.models(url) } catch (e: AiProblem) { println("NO OLLAMA: ${e.message}"); exitProcess(2) }
    val model = System.getenv("TF_MODEL")?.takeIf { it.isNotBlank() }
        ?: AiSettings.load().takeIf { it.modelChosen }?.model?.takeIf { it in models }
        ?: OllamaClient.pickDefault(models)
        ?: run { println("NO OLLAMA MODEL: no general chat model installed (have: ${models.joinToString()}). Set TF_MODEL."); exitProcess(2) }
    println("OK: Ollama at $url has ${models.size} models; using $model")
    desk.model = OllamaClient(url, model)

    var started = System.currentTimeMillis()
    if (!desk.summariseIfDue(force = true)) fail("no summary: ${desk.message.value}")
    println("OK: summary in ${(System.currentTimeMillis() - started) / 1000} s: ${desk.notes.value.summary}")

    started = System.currentTimeMillis()
    if (!desk.updateQuests()) fail("no quest notes: ${desk.message.value}")
    println("OK: quest notes in ${(System.currentTimeMillis() - started) / 1000} s")
    desk.notes.value.quests.threads.forEach { t -> println("   Quest: ${t.name}: ${t.note} ${t.points.joinToString("; ") { (if (it.done) "[x] " else "[ ] ") + it.text }}") }
    desk.notes.value.quests.next.forEach { println("   Could follow: $it") }

    desk.hear("The Universalist says: I drink from the hot spring, I don't care what it smells like.")
    started = System.currentTimeMillis()
    val added = desk.think()
    desk.message.value?.let { if (added == 0) fail("no tips: $it") }
    println("OK: tips and cards in ${(System.currentTimeMillis() - started) / 1000} s ($added new)")
    desk.notes.value.tips.forEach { println("   Tip: ${it.text}") }
    desk.notes.value.cards.forEach { println("   Card: ${it.text} -> ${it.effect.describe(table.view.value, story.pack)}") }

    val withChange = desk.notes.value.cards.firstOrNull { it.effect.kind == EffectKind.STAT || it.effect.kind == EffectKind.ITEM }
    if (withChange != null) {
        val problem = desk.accept(withChange.id)
        if (problem != null) fail(problem)
        println("OK: accepted \"${withChange.text}\"; the hero's player got a notice: " +
            table.view.value.notices.lastOrNull()?.text)
    } else {
        println("OK: no card changed a number this time (that's allowed; the AI decides)")
    }
    println("\nAI CHECK PASSED")
    exitProcess(0)
}
