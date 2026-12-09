package org.tellersforge.screen.ai

import org.tellersforge.screen.game.DiceSystem
import org.tellersforge.screen.game.StoryPack

/**
 * Every text the app hands to an AI. The local AI gets short, strict prompts and
 * answers in JSON; the online AI gets copy-and-paste packets the Story Guide
 * pastes in by hand (no paid service hookup).
 */
object Prompts {
    /** The local AI's standing instructions during play. */
    const val LIVE_SYSTEM = """You help the Story Guide (the game master) run a Teller's Forge tabletop game.
You only read the game notes and the table talk. You never speak to the players.
Answer with JSON only, in this form:
{"tips": ["short tip for the Story Guide"],
 "suggestions": [{"text": "one event or change, in one sentence", "hero": "hero name", "stat": "Life", "by": -2}]}
Rules:
- At most 3 tips and 2 suggestions. Each one sentence. Fewer is fine; empty lists are fine.
- Tips: reminders of rules, stats, conditions, loose threads, or a quiet idea for what could happen next.
- A suggestion may carry ONE change: a hero's stat ("hero", "stat", "by"), a hero's item ("hero", "item", "by"),
  a condition in a fight ("hero" or the fighter's name, "condition", "rounds"), or a story fight ("encounter").
  Leave the change out for a plain event. Use only names and stats that appear in the notes.
- Never roll dice and never decide what players do. The Story Guide decides everything.
- The party is exactly where the notes say ("THE PARTY IS AT"). Never place them, or a tip or event, anywhere else;
  places under "Can go on to" are where they might go next, not where they are.
- Never invent names for people, places, creatures or things. Use only names written in the notes;
  otherwise describe them ("a stranger", "the cook"). New characters and names need the Story Guide's approval.
- Don't repeat tips already given."""

    /** The local AI's request for this moment of play. */
    fun live(context: String, recentTips: List<String>, sceneName: String? = null): String = buildString {
        append(context)
        if (recentTips.isNotEmpty()) {
            append("\n## Tips already given\n")
            recentTips.forEach { append("- ").append(it).append('\n') }
        }
        append('\n').append(LiveContext.partyLine(sceneName)).append('\n')
        append("What should the Story Guide know or consider right now, here? JSON only.")
    }

    const val SUMMARY_SYSTEM = """You keep a running summary of a tabletop game session for the Story Guide.
Write plain sentences, past tense, at most 150 words. Keep places as the notes say; don't move the party. Keep names, places, promises, injuries, items gained or lost
and anything left unresolved. Drop chatter that isn't about the game. Reply with the summary text only.
Never invent names: call every hero, person and place exactly what the notes call them, or describe them
("the cook", "a stranger"). New characters and names need the Story Guide's approval."""

    fun summary(oldSummary: String, log: List<String>, talk: List<TalkLine>, sceneName: String? = null): String = buildString {
        append(LiveContext.partyLine(sceneName)).append("\n\n")
        append("## Summary so far\n").append(oldSummary.ifBlank { "(none yet)" }).append("\n\n")
        if (log.isNotEmpty()) {
            append("## Events the Story Guide accepted\n")
            log.takeLast(10).forEach { append("- ").append(it).append('\n') }
            append('\n')
        }
        append("## New table talk\n")
        talk.forEach { append("- ").append(it.text).append('\n') }
        append("\nWrite the new running summary, folding in the new talk.")
    }

    /** The "Ask AI" packet: everything an online AI needs to answer one question well. */
    fun askAi(context: String, question: String): String = buildString {
        append("I'm the Story Guide (game master) of a Teller's Forge tabletop game, playing right now. ")
        append("Here are my notes on the current moment. Answer briefly and practically, as quiet advice for me, not for the players. ")
        append("Don't roll dice or decide what players do.\n\n")
        append(context)
        append("\n## My question\n")
        append(question.ifBlank { "What should I keep in mind or prepare for in the next few minutes?" })
        append('\n')
    }

    /**
     * The prep packet for a large online AI (such as Claude Opus): the story file
     * and the exact format of the context map it should write back.
     */
    fun prep(storyMarkdown: String, pack: StoryPack?): String = buildString {
        append("I'm preparing a Teller's Forge tabletop session. Please build a context map for my Story Guide screen app. ")
        append("A small local AI will run live play from it, so keep every entry short and factual: plain sentences, no prose.\n\n")
        append(LiveContext.diceLine(pack?.dice ?: DiceSystem.D20)).append("\n\n")
        append("Write the map in exactly this Markdown layout and reply with the map only:\n\n")
        append(FORMAT)
        append("\nRules for the map:\n")
        append("- One scene for each place the party can be. \"Leads to\" names other scenes exactly as written.\n")
        append("- Drawers hold everything else (plot, secrets, people, other places), each under the scene it belongs to, ")
        append("with keywords a player might say that should open it.\n")
        append("- Routes join two scenes (\"### Place to Place\", works both ways) with a chance of a random encounter ")
        append("and the encounter cards that can happen on that road.\n")
        if (pack != null) {
            append("- Encounter cards and scene \"Encounters\" use only these story encounters: ")
            append(pack.encounters.joinToString(", ") { it.name }.ifEmpty { "(none)" }).append('\n')
            append("- \"Creatures\" lines use only these story creatures: ")
            append(pack.creatures.joinToString(", ") { it.name }.ifEmpty { "(none)" }).append('\n')
        }
        append("- Use the creatures' and heroes' names exactly as the story file writes them.\n")
        val maps = pack?.pictures.orEmpty().filter { it.key.isNotEmpty() && !it.name.isBlank() && pack!!.encounters.none { e -> e.name == it.name } }
        if (maps.isNotEmpty()) {
            append("- I've attached the story's maps as pictures: ").append(maps.joinToString(", ") { it.name }).append(". ")
            append("Look at them, and for every scene you can find on a map, add a Map line with the map's name exactly as written here ")
            append("and where the place is: percent from the left edge, then percent from the top edge (for example \"")
            append(maps.first().name).append(" @ 28, 68\"). A place on two maps gets both, joined by \";\". ")
            append("Places on a map that the story file doesn't name can become scenes too, if the party could go there. ")
            append("The app uses these spots to move the party marker and to tell the small AI which places are near.\n")
        }
        append('\n')
        append("Here is my story file:\n\n")
        append(storyMarkdown.trim()).append('\n')
    }

    val FORMAT = """
# Context map: <story name>

## Scenes

### <Place name>
- **Where:** <look, sound, smell, light, in one or two sentences>
- **Present:** <who is here besides the heroes>
- **Encounters:** <story encounters that can happen here, comma separated>
- **Leads to:** <other scenes, comma separated>
- **Notes:** <facts the AI should keep in mind here>
- **Map:** <map name> @ <percent from the left>, <percent from the top>   (leave out if the place isn't on a map)

## Drawers

### <Drawer name>
- **Place:** <scene name, or leave the line out for anywhere>
- **Keywords:** <words that open it, comma separated>
<the drawer's facts, one per line>

## Routes

### <Place> to <Place>
- **Chance:** <such as 2 in 6, or 30%>
- **Cards:** <encounter cards, comma separated>

## Encounter cards

### <Card name>
- **Encounter:** <a story encounter>   (or instead: - **Creatures:** <story creatures, such as Roach ×3>)
- **Text:** <what happens, one sentence>
""".trimStart()
}
