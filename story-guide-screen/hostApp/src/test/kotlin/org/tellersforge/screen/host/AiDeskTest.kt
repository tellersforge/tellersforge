package org.tellersforge.screen.host

import com.sun.net.httpserver.HttpServer
import java.io.File
import java.net.InetSocketAddress
import java.nio.file.Files
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.tellersforge.screen.ai.CardSource
import org.tellersforge.screen.ai.EffectKind
import org.tellersforge.screen.ai.SummaryRule

class AiDeskTest {
    /** A pretend local AI that answers from a script and remembers what it was asked. */
    private class FakeModel(var summary: String = "The heroes ate breakfast.", var reply: String = "{}") : LocalModel {
        val asked = mutableListOf<String>()
        override fun chat(system: String, user: String, json: Boolean): String {
            asked += user
            return if (json) reply else summary
        }
    }

    private class Setup(val folder: File, val now: LongArray = longArrayOf(1_000_000)) {
        val story = StoryZip.bundled("eggs-over-sunburn")!!
        val store = GameStore(folder)
        val card = store.openOrCreate("AI test")
        val table = store.table(card, story.pack).apply { addSampleHeroesIfEmpty() }
        val model = FakeModel()
        fun desk(seed: Int = 1) = AiDesk(store.aiNotesFile(card), store.contextMapFile(card), table, { card.name }, { story }, model, { now[0] }, Random(seed))
    }

    private fun setup() = Setup(Files.createTempDirectory("tf-ai").toFile())

    @Test
    fun theTestStoryShipsWithAContextMapThatLoads() {
        val s = setup()
        val desk = s.desk()
        val map = assertNotNull(desk.map.value, desk.message.value)
        assertEquals(5, map.scenes.size)
        assertContains(desk.message.value!!, "the story's context map")
        // Every encounter card points at something the story has.
        map.cards.forEach { c -> c.encounter.takeIf { it.isNotEmpty() }?.let { e -> assertTrue(s.story.pack.encounters.any { it.id == e }) } }
    }

    @Test
    fun travelRollsAndAcceptingTheCardStartsTheFight() {
        val s = setup()
        // Find a seed whose roll hits on the 3-in-6 road.
        val seed = (0..100).first { seed ->
            val d = s.desk(seed)
            d.setScene("geyser-basins")
            d.travelTo("the-drake-s-nest").card != null
        }
        val desk = s.desk(seed)
        desk.newSession()
        desk.setScene("geyser-basins")
        val result = desk.travelTo("the-drake-s-nest")
        assertEquals("the-drake-s-nest", desk.notes.value.sceneId)
        val card = desk.notes.value.cards.single()
        assertEquals(CardSource.TRAVEL, card.source)
        assertEquals(EffectKind.FIGHT, card.effect.kind)
        assertContains(desk.notes.value.log.last(), "rolled ${result.rolled}")
        assertNull(desk.accept(card.id))
        val fight = assertNotNull(s.table.view.value.combat)
        assertTrue(fight.fighters.any { it.name.startsWith("Young Bearded Drake") })
        assertTrue(desk.notes.value.cards.isEmpty())
        assertEquals(card.text, desk.notes.value.log.last())
    }

    @Test
    fun thinkAddsCheckedTipsAndCardsAndAcceptChangesTheGameWithANotice() {
        val s = setup()
        val desk = s.desk()
        desk.setScene("sunburn-springs")
        desk.hear("I ask the cook about the road.")
        s.model.reply = """{"tips":["The cook pays for drake eggs."],
            "suggestions":[{"text":"The Scout Drifter burns a hand on the pan.","hero":"The Scout Drifter","stat":"Life","by":-2},
                           {"text":"A stranger rides in.","hero":"Nobody","stat":"Life","by":-1}]}"""
        assertEquals(3, desk.think())
        val asked = s.model.asked.last()
        assertContains(asked, "THE PARTY IS AT: Sunburn Springs.")
        assertContains(asked, "The cook pays well for drake eggs", message = "the cook drawer opened because the talk said \"cook\"")
        assertContains(asked, "d20 scale")
        val (burn, stranger) = desk.notes.value.cards
        assertEquals(EffectKind.STAT, burn.effect.kind)
        assertEquals(EffectKind.NONE, stranger.effect.kind)

        // Edit, then accept: the edited number goes in, and the player is told.
        assertNull(desk.accept(burn.id, burn.copy(effect = burn.effect.copy(by = -3))))
        val drifter = s.table.view.value.heroes.first { it.id == "the-scout-drifter" }
        assertEquals(13, drifter.stat("Life")!!.current)
        assertEquals("Life −3 (Story Guide)", s.table.view.value.notices.last().text)
        desk.decline(stranger.id)
        assertTrue(desk.notes.value.cards.isEmpty())

        // The same tip twice is not added again, and old tips are passed to the AI so it doesn't repeat.
        assertEquals(0, desk.think())
        assertContains(s.model.asked.last(), "## Tips already given\n- The cook pays for drake eggs.")
    }

    @Test
    fun theSummaryReplacesTheRawTalkWhenDue() {
        val s = setup()
        val desk = s.desk()
        desk.hear("We sit down to breakfast.")
        assertFalse(desk.summariseIfDue(), "not yet: just started")
        s.now[0] += SummaryRule.EVERY_MILLIS
        desk.hear("A crab climbs out of the spring!")
        assertTrue(desk.summariseIfDue())
        assertEquals("The heroes ate breakfast.", desk.notes.value.summary)
        assertTrue(desk.notes.value.talk.isEmpty(), "the raw talk is dropped after the summary")
        assertContains(s.model.asked.last(), "A crab climbs out of the spring!")
    }

    @Test
    fun aBrokenModelOrMapIsSaidInPlainWordsAndNothingBreaks() {
        val s = setup()
        val desk = s.desk()
        desk.model = object : LocalModel {
            override fun chat(system: String, user: String, json: Boolean): String = throw AiProblem("Can't reach Ollama at x. Is Ollama running?")
        }
        assertEquals(0, desk.think())
        assertEquals("Can't reach Ollama at x. Is Ollama running?", desk.message.value)
        assertFalse(desk.busy.value)

        val before = desk.map.value
        assertFalse(desk.importMap("# Context map\n## Scenes\n### A\n- **Leads to:** Nowhere"))
        assertContains(desk.message.value!!, "no scene called \"Nowhere\"")
        assertEquals(before, desk.map.value, "the old map stays")
    }

    @Test
    fun aPastedMapIsSavedWithTheGameAndWinsOverTheStorysOwn() {
        val s = setup()
        val desk = s.desk()
        desk.setScene("pit-dogs-camp")
        val pasted = "```markdown\n# Context map: Small\n\n## Scenes\n### Sunburn Springs\n- **Where:** Steam.\n```"
        assertTrue(desk.importMap(pasted))
        assertEquals(listOf("sunburn-springs"), desk.map.value!!.scenes.map { it.id })
        // The old scene isn't in the new map: the party starts at the new map's first scene.
        assertEquals("sunburn-springs", desk.notes.value.sceneId)
        assertTrue(s.store.contextMapFile(s.card).readText().startsWith("# Context map: Small"))
        // Reopened, the pasted map comes back, and so do the notes.
        desk.setScene("sunburn-springs")
        val again = s.desk()
        assertEquals(1, again.map.value!!.scenes.size)
        assertEquals("sunburn-springs", again.notes.value.sceneId)
    }

    @Test
    fun packetsHoldTheStoryAndTheQuestion() {
        val s = setup()
        val desk = s.desk()
        val prep = desk.prepPacket()
        assertContains(prep, "# Eggs Over Sunburn")
        assertContains(prep, "## Encounter cards")
        assertContains(prep, "Pit Dogs and their handler")
        val ask = desk.askAiPacket("Is the handler nearby?")
        assertContains(ask, "## My question\nIs the handler nearby?")
        assertContains(ask, "## Stats of who is here")
        assertContains(desk.whisperHints(), "The Scout Sniper")
    }

    @Test
    fun conditionCardsNeedAFightAndSayWhyNot() {
        val s = setup()
        val desk = s.desk()
        s.table.startEncounter("pit-dogs-and-their-handler")
        s.model.reply = """{"suggestions":[{"text":"The Universalist is bitten and bleeding.","hero":"The Universalist","condition":"Bleeding","rounds":2}]}"""
        desk.think()
        val card = desk.notes.value.cards.single()
        assertEquals(EffectKind.CONDITION, card.effect.kind)
        s.table.endFight()
        assertContains(desk.accept(card.id)!!, "Couldn't do it")
        assertEquals(1, desk.notes.value.cards.size, "the card stays so the Story Guide can decline it")
    }

    @Test
    fun theLocalAiUnloadsWhenTheWorkIsDone() {
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        val unloads = mutableListOf<String>()
        server.createContext("/api/chat") { ex ->
            ex.requestBody.readBytes()
            val b = """{"message":{"content":"ok"}}""".toByteArray()
            ex.sendResponseHeaders(200, b.size.toLong()); ex.responseBody.use { it.write(b) }
        }
        server.createContext("/api/generate") { ex ->
            unloads += ex.requestBody.readBytes().decodeToString()
            ex.sendResponseHeaders(200, -1); ex.close()
        }
        server.start()
        try {
            val url = "http://127.0.0.1:${server.address.port}"
            val first = OllamaClient(url, "gemma3:4b")
            first.rest()
            assertTrue(unloads.isEmpty(), "nothing was used, so nothing is unloaded")
            first.chat("sys", "one")
            first.chat("sys", "two")
            assertTrue(unloads.isEmpty(), "it stays loaded between the questions of one run")
            // The Story Guide changed the model during the run: both are unloaded, once.
            val second = OllamaClient(url, "llama3.1:8b")
            second.chat("sys", "three")
            second.rest()
            second.rest()
            assertEquals(
                setOf("""{"model":"gemma3:4b","keep_alive":0}""", """{"model":"llama3.1:8b","keep_alive":0}"""),
                unloads.toSet(),
            )
            assertEquals(2, unloads.size)
        } finally {
            server.stop(0)
        }
    }

    @Test
    fun theScreenSaysHowLongTheAiHasBeenThinking() {
        assertEquals("The AI is thinking… 5 s", workingText(5))
        assertEquals("The AI is thinking… 2 min 5 s", workingText(125))
    }

    @Test
    fun ollamaAndWhisperClientsSpeakTheirLanguages() {
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        var chatBody = ""
        var whisperBody = ""
        server.createContext("/api/tags") { ex ->
            val b = """{"models":[{"name":"gemma3:4b"},{"name":"llama3.1:8b"}]}""".toByteArray()
            ex.sendResponseHeaders(200, b.size.toLong()); ex.responseBody.use { it.write(b) }
        }
        server.createContext("/api/chat") { ex ->
            chatBody = ex.requestBody.readBytes().decodeToString()
            val b = """{"model":"gemma3:4b","message":{"role":"assistant","content":"{\"tips\":[]}"},"done":true}""".toByteArray()
            ex.sendResponseHeaders(200, b.size.toLong()); ex.responseBody.use { it.write(b) }
        }
        server.createContext("/inference") { ex ->
            whisperBody = ex.requestBody.readBytes().decodeToString(throwOnInvalidSequence = false)
            val b = """{"text":" The crab attacks!\n"}""".toByteArray()
            ex.sendResponseHeaders(200, b.size.toLong()); ex.responseBody.use { it.write(b) }
        }
        server.start()
        try {
            val url = "http://127.0.0.1:${server.address.port}"
            assertEquals(listOf("gemma3:4b", "llama3.1:8b"), OllamaClient.models(url))
            assertEquals("{\"tips\":[]}", OllamaClient(url, "gemma3:4b").chat("sys", "hello", json = true))
            assertContains(chatBody, "\"format\":\"json\"")
            assertContains(chatBody, "\"stream\":false")
            assertContains(chatBody, "\"model\":\"gemma3:4b\"")
            val wav = Listener.wav(ByteArray(3200))
            assertEquals("The crab attacks!", WhisperClient(url).transcribe(wav, "Crab Mutant"))
            assertContains(whisperBody, "name=\"file\"; filename=\"talk.wav\"")
            assertContains(whisperBody, "name=\"response_format\"\r\n\r\njson")
            assertContains(whisperBody, "Crab Mutant")
        } finally {
            server.stop(0)
        }
        // Not an address on this computer: for those the app starts the real Ollama.
        val gone = assertFailsWith<AiProblem> { OllamaClient.models("http://192.0.2.1:11434") }
        assertContains(gone.message!!, "Can't reach Ollama")
    }

    @Test
    fun soundHelpers() {
        val wav = Listener.wav(ByteArray(32000))
        assertEquals("RIFF", wav.copyOfRange(0, 4).decodeToString())
        assertEquals(44 + 32000, wav.size)
        assertEquals(0.0, Listener.loudness(ByteArray(100)))
        assertTrue(Listener.loudness(ByteArray(100) { if (it % 2 == 1) 0x10 else 0 }) > Listener.QUIET)
        // Soft speech in a quiet room counts; the same level in a noisy room doesn't.
        assertTrue(Listener.loudEnough(120.0, 20.0))
        assertFalse(Listener.loudEnough(120.0, 60.0))
        assertFalse(Listener.loudEnough(40.0, 5.0))
        assertEquals("", WhisperClient.clean(" [BLANK_AUDIO] "))
        assertEquals("", WhisperClient.clean("Thank you."))
        assertEquals("I open the door.", WhisperClient.clean("(door creaks) I open the door."))
    }

    @Test
    fun theAppNeverPicksACustomModelByListOrder() {
        // Seen on the PC test: a writing model listed first was picked.
        assertEquals("gemma3:4b", OllamaClient.pickDefault(listOf("mireth-teacher:latest", "mireth-dictation:latest", "gemma3:4b", "llama3.1:8b")))
        assertEquals("gemma3:latest", OllamaClient.pickDefault(listOf("gemma3:12b", "gemma3:latest")))
        assertEquals("llama3.1:8b", OllamaClient.pickDefault(listOf("mireth-grammar:latest", "llama3.1:8b")))
        assertNull(OllamaClient.pickDefault(listOf("mireth-teacher:latest", "my-gemma3:latest")))
        // An older automatic pick is replaced; the Story Guide's own pick is kept.
        val f = File(Files.createTempDirectory("tf-set").toFile(), "ai-settings.json")
        f.writeText("""{"model":"mireth-teacher:latest"}""")
        assertFalse(AiSettings.load(f).modelChosen)
    }

    @Test
    fun nearDuplicateCardsAndTipsAreDropped() {
        val s = setup()
        val desk = s.desk()
        s.model.reply = """{"tips":["Remember the Bi-son can charge once per fight.","Remember: the Bi-son can charge once in the fight."],
            "suggestions":[{"text":"A Bi-son stampedes toward the heroes.","encounter":"Bi-son stampede"},
                           {"text":"A Bi-son stampede thunders toward the party!","encounter":"Bi-son stampede"},
                           {"text":"Steam hisses from a vent nearby."}]}"""
        assertEquals(3, desk.think())
        assertEquals(1, desk.notes.value.tips.size)
        assertEquals(listOf("A Bi-son stampedes toward the heroes.", "Steam hisses from a vent nearby."), desk.notes.value.cards.map { it.text })
        // Asked again, the AI says the same things in other words: nothing new is added.
        s.model.reply = """{"tips":["The Bi-son can charge once per fight, remember."],
            "suggestions":[{"text":"The Bi-son herd stampedes at the heroes.","encounter":"Bi-son stampede"},{"text":"A vent hisses steam nearby."}]}"""
        assertEquals(0, desk.think())
        // A declined idea doesn't come back either.
        desk.decline(desk.notes.value.cards.last().id)
        assertEquals(0, desk.think())
    }

    @Test
    fun theSameIdeaWithAnotherNumberOrOtherWordsIsDropped() {
        // Seen on the PC test: egg sickness came back as Courage −2 after Life −2,
        // and "Bi-son charges the group" got past the stampede card.
        val s = setup()
        val desk = s.desk()
        s.model.reply = """{"suggestions":[
            {"text":"The Scout Drifter feels sick after eating the hard boiled eggs.","hero":"The Scout Drifter","stat":"Life","by":-2},
            {"text":"A Bi-son stampede thunders toward the heroes.","encounter":"Bi-son stampede"}]}"""
        assertEquals(2, desk.think())
        desk.accept(desk.notes.value.cards.first().id)
        s.model.reply = """{"suggestions":[
            {"text":"The Scout Drifter is still queasy from the eggs and loses heart.","hero":"The Scout Drifter","stat":"Courage","by":-2},
            {"text":"The Bi-son charges the group!"},
            {"text":"The Scout Drifter spots fresh tracks by the vents."},
            {"text":"The Universalist feels sick from the sulfur smell.","hero":"The Universalist","stat":"Life","by":-1}]}"""
        assertEquals(2, desk.think())
        assertEquals(
            listOf("A Bi-son stampede thunders toward the heroes.", "The Scout Drifter spots fresh tracks by the vents.", "The Universalist feels sick from the sulfur smell."),
            desk.notes.value.cards.map { it.text },
            "same subject and idea is dropped; a new idea about the same hero, or the same idea about another hero, stays",
        )
    }

    @Test
    fun theSameEventAimedAtAnotherHeroIsDropped() {
        // Seen on the PC test: "sudden geyser eruption" came twice, at two different heroes.
        val s = setup()
        val desk = s.desk()
        s.model.reply = """{"suggestions":[
            {"text":"A sudden geyser eruption scalds The Scout Drifter.","hero":"The Scout Drifter","stat":"Life","by":-2},
            {"text":"A geyser erupts beside The Universalist and burns an arm.","hero":"The Universalist","stat":"Life","by":-2},
            {"text":"The Universalist hears a geyser rumble far away."}]}"""
        assertEquals(2, desk.think())
        assertEquals(
            listOf("A sudden geyser eruption scalds The Scout Drifter.", "The Universalist hears a geyser rumble far away."),
            desk.notes.value.cards.map { it.text },
        )
    }

    @Test
    fun theAiMayNotInventNames() {
        val s = setup()
        val desk = s.desk()
        desk.hear("The sniper climbs the ridge to look around.")
        // Seen on the PC test: the summary called the Scout Sniper "Elara".
        val answers = ArrayDeque(listOf("Elara, the sniper, climbed the ridge.", "Elara climbed the ridge again."))
        desk.model = object : LocalModel {
            override fun chat(system: String, user: String, json: Boolean): String = if (json)
                """{"tips":["Elara could spot the dogs from up there.","The Scout Sniper could spot the Pit Dogs from the ridge."],
                    "suggestions":[{"text":"A trader named Bolvar waves from the road."},{"text":"A stranger waves from the road."}]}"""
            else answers.removeFirst().also { if (answers.isEmpty()) answers.add("The Scout Sniper climbed the ridge to look around.") }
        }
        assertFalse(desk.summariseIfDue(force = true), "two tries with a made-up name: no summary")
        assertContains(desk.message.value!!, "made up names (Elara)")
        assertEquals(1, desk.notes.value.talk.size, "the talk is kept")
        assertTrue(desk.summariseIfDue(force = true))
        assertEquals("The Scout Sniper climbed the ridge to look around.", desk.notes.value.summary)
        desk.think()
        assertEquals(listOf("The Scout Sniper could spot the Pit Dogs from the ridge."), desk.notes.value.tips.map { it.text })
        // (A move card heard straight from the talk may sit beside it; the model's made-up name never does.)
        assertEquals(listOf("A stranger waves from the road."), desk.notes.value.cards.filter { it.effect.kind != org.tellersforge.screen.ai.EffectKind.PLACE }.map { it.text })
        assertTrue(desk.notes.value.cards.none { "Elara" in it.text })
        // Possessives of real names are fine (seen on the PC test: nearly every tip was dropped).
        desk.model = object : LocalModel {
            override fun chat(system: String, user: String, json: Boolean) =
                """{"tips":["The Universalist's wrench can pry open the cage.","The Scout Sniper’s rifle covers the Pit Dogs' camp."]}"""
        }
        assertEquals(2, desk.think())
        assertTrue(org.tellersforge.screen.ai.Prompts.LIVE_SYSTEM.contains("Never invent names"))
        assertTrue(org.tellersforge.screen.ai.Prompts.SUMMARY_SYSTEM.contains("Never invent names"))
    }

    @Test
    fun askAiCanOpenAChosenBrowser() {
        assertEquals(listOf(listOf("cmd", "/c", "start", "", "chrome", "https://claude.ai/new")), OnlineAi.commands("Chrome", "https://claude.ai/new", windows = true))
        assertEquals("google-chrome", OnlineAi.commands("Chrome", "u", windows = false).first().first())
        assertTrue(OnlineAi.commands("System default", "u", windows = true).isEmpty())
        assertEquals("Chrome", OnlineAi.nextBrowser("System default"))
        assertEquals("System default", AiSettings().browser)
    }

    @Test
    fun aStoryZipCanCarryItsOwnContextMap() {
        val story = "# Mill\n- **Licence:** CC BY 4.0\n- **Credits:** Test.\n".toByteArray()
        val map = "# Context map: Mill\n## Scenes\n### Yard\n".toByteArray()
        // The map is never mistaken for the story file, even when the story file has another name.
        val zip = StoryZip.read(mapOf("mill/the-mill.md" to story, "mill/context-map.md" to map), null, "mill.zip")
        assertEquals("Mill", zip.pack.name)
        assertContains(zip.contextMap!!, "### Yard")
        assertContains(zip.markdown, "# Mill")
    }

    @Test
    fun settingsSaveAndLoad() {
        val f = File(Files.createTempDirectory("tf-set").toFile(), "ai-settings.json")
        assertEquals(AiSettings(), AiSettings.load(f))
        AiSettings.save(AiSettings(model = "gemma3:12b", autoTips = false), f)
        assertEquals("gemma3:12b", AiSettings.load(f).model)
        assertEquals("ChatGPT", OnlineAi.next("Claude"))
        assertEquals("Claude", OnlineAi.next("Copy only"))
    }

    @Test
    fun theLocalAiHearsOfChangesMadeByHand() {
        val s = setup()
        val desk = s.desk()
        desk.noteChanges() // where the AI starts
        val hero = s.table.view.value.heroes.first()
        s.table.storyGuideChange(hero.id, org.tellersforge.screen.game.Change.AdjustStat("Life", -3))
        s.table.setHeroGroup(hero.id, 2)
        val lines = desk.noteChanges()
        assertTrue(lines.any { "${hero.name}'s Life" in it }, lines.toString())
        assertTrue(lines.any { "${hero.name} is now in group 2" in it }, lines.toString())
        // Into the log the AI reads, and only once.
        assertTrue(desk.context().contains("is now in group 2"))
        assertTrue(desk.noteChanges().isEmpty())
        // Thinking looks at the latest changes first.
        s.table.setHeroLocation(hero.id, "Mile 9")
        desk.think()
        assertContains(s.model.asked.last(), "${hero.name} is now at Mile 9")
    }

    @Test
    fun movesSaidAloudBecomeCardsWithoutTheModel() {
        val s = setup()
        val desk = s.desk()
        desk.setScene("sunburn-springs")
        val heroes = s.table.view.value.heroes
        val hero = heroes.first()
        // One hero, named, heads off alone; then the whole group goes on.
        desk.hear("${hero.name} says she'll head over to Geyser Basins alone. The others stay put.")
        desk.hear("Okay, the whole group walks up to the Drake's Nest.")
        val cards = desk.notes.value.cards
        assertTrue(cards.any { it.effect == org.tellersforge.screen.ai.Effect(org.tellersforge.screen.ai.EffectKind.PLACE, target = hero.id, name = "Geyser Basins") }, cards.toString())
        assertTrue(cards.any { it.effect == org.tellersforge.screen.ai.Effect(org.tellersforge.screen.ai.EffectKind.MOVE, name = "the-drake-s-nest") }, cards.toString())
        // A short form said at the table: "the basins" for Geyser Basins, "the camp" for Pit Dogs Camp.
        assertEquals("Geyser Basins", org.tellersforge.screen.ai.MoveSpotter.sceneIn("she moved to the basins", desk.map.value!!.scenes.map { it.name }))
        assertEquals("Pit Dogs Camp", org.tellersforge.screen.ai.MoveSpotter.sceneIn("Bob went to the camp", desk.map.value!!.scenes.map { it.name }))
        assertEquals(null, org.tellersforge.screen.ai.MoveSpotter.sceneIn("we went to the shop", desk.map.value!!.scenes.map { it.name }))
        // Whisper's spelling of a made-up name: close enough still counts.
        assertEquals("Yellerstone Lake", org.tellersforge.screen.ai.MoveSpotter.sceneIn("Bob moved to Yellowstone Lake", listOf("Yellerstone Lake", "Mile 9", "The big lodge", "Mongo hunting lodge")))
        assertEquals("Yellerstone Lake", org.tellersforge.screen.ai.MoveSpotter.sceneIn("Bob moved to the lake", listOf("Yellerstone Lake", "Mile 9", "The big lodge", "Mongo hunting lodge")))
        assertEquals(null, org.tellersforge.screen.ai.MoveSpotter.sceneIn("Bob went to the lodge", listOf("Yellerstone Lake", "Mile 9", "The big lodge", "Mongo hunting lodge")))
        // Said again: no second card. Chatter without a move: none.
        desk.hear("The whole group walks up to the Drake's Nest.")
        desk.hear("I love Geyser Basins, it's pretty.")
        assertEquals(cards.size, desk.notes.value.cards.size)
        // Danny's own words at the table (2026-12-11), as Whisper wrote them.
        val lake = mapOf("sunburn-springs" to "Sunburn Springs", "yellerstone-lake" to "Yellerstone Lake", "sutton-yellerstone-ranch" to "Sutton Yellerstone Ranch", "mile-9" to "Mile 9")
        val toLake = org.tellersforge.screen.ai.Effect(org.tellersforge.screen.ai.EffectKind.MOVE, name = "yellerstone-lake")
        assertEquals(toLake, org.tellersforge.screen.ai.MoveSpotter.spot("Everybody wandered over to Yellowstone Lake, they're on the west coast of the lake, the west shore of the lake.", lake, heroes, "sunburn-springs")?.effect)
        assertEquals(toLake, org.tellersforge.screen.ai.MoveSpotter.spot("They're on the west shore of Yellowstone Lake.", lake, heroes, "sunburn-springs")?.effect)
        // "Yellowstone" alone: the shorter of the two places with that word.
        assertEquals("Yellerstone Lake", org.tellersforge.screen.ai.MoveSpotter.sceneIn("Everybody goes to Yellowstone", lake.values))
        // What Whisper wrote for it with no hint (laptop test, 2026-12-11).
        assertEquals("Yellerstone Lake", org.tellersforge.screen.ai.MoveSpotter.sceneIn("Everybody goes to Yeller Stonelik.", lake.values))
        // Already there: no card, and the heard log says why.
        assertEquals("no move (the party is already at Yellerstone Lake)", org.tellersforge.screen.ai.MoveSpotter.why("Everybody goes to Yellowstone Lake", lake, "yellerstone-lake"))
        // Whisper cut the line in two: the move still counts.
        val before = desk.notes.value.cards.size
        desk.hear("Everybody wandered over to")
        desk.hear("Geyser Basins, they're by the vents.")
        assertEquals(before + 1, desk.notes.value.cards.size, desk.notes.value.cards.toString())
        assertEquals(org.tellersforge.screen.ai.EffectKind.MOVE, desk.notes.value.cards.last().effect.kind)
        val heard = java.io.File(s.store.aiNotesFile(s.card).parentFile, HEARD_LOG).readText()
        assertTrue(heard.contains("Geyser Basins, they're by the vents.  =>  The party goes to"), heard)
        // The model wrote only a group change, but its text names the place: the hero gets the place.
        s.model.reply = """{"suggestions":[{"text":"${heroes.last().name} should move to Pit Dogs Camp alone.","hero":"${heroes.last().name}","group":2}]}"""
        desk.think()
        assertTrue(desk.notes.value.cards.any { it.effect.kind == org.tellersforge.screen.ai.EffectKind.PLACE && it.effect.name == "Pit Dogs Camp" }, desk.notes.value.cards.toString())
        // The newest talk comes last in what the model reads.
        assertTrue(s.model.asked.last().substringAfter("JUST SAID").contains("Geyser Basins, it's pretty"))
    }

    /** The app makes this helper as it starts, so a mistake in its start-up keeps the whole app from opening. */
    @Test
    fun theHelperStartsAndRunsItsFirstJobs() {
        val ollama = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        ollama.createContext("/api/tags") { ex ->
            val body = "{\"models\":[]}".toByteArray()
            ex.sendResponseHeaders(200, body.size.toLong())
            ex.responseBody.use { it.write(body) }
        }
        ollama.start()
        try {
            val s = setup()
            val settings = File(s.folder, "ai-settings.json")
            AiSettings.save(AiSettings(ollamaUrl = "http://127.0.0.1:${ollama.address.port}"), settings)
            val helper = AiHelper(s.store, s.card, s.table, { s.card.name }, { s.story }, settings)
            val until = System.currentTimeMillis() + 10_000
            while (helper.done.value == null && System.currentTimeMillis() < until) Thread.sleep(50)
            assertContains(helper.done.value.orEmpty(), "No general chat model found")
        } finally {
            ollama.stop(0)
        }
    }
}
