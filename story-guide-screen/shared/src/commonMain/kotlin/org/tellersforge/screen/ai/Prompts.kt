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
  a condition in a fight ("hero" or the fighter's name, "condition", "rounds"), a story fight ("encounter"),
  the party moving on to a place ("scene": a place named in the notes, usually one from "Can go on to"), a hero splitting off or joining up ("hero", "group": number;
  heroes in one group are together), or a hero being somewhere apart from the party ("hero", "location": a place named in the notes, best one from
  "Places around" or "Can go on to" so it shows on the map; the party's own place when the hero rejoins them).
  Keep track of where each hero is (see "Heroes": "at …"): when the talk says one wanders off, follows a trail or comes back, suggest it.
  When one hero goes somewhere, give "location" (the place's name), not just "group". When everyone goes, give "scene".
  Only suggest a move, group or location when the table talk says it happened. Look at "JUST SAID" first: it is the newest talk.
  Leave the change out for a plain event. Use only names and stats that appear in the notes.
- Never roll dice and never decide what players do. The Story Guide decides everything.
- The party is exactly where the notes say ("THE PARTY IS AT"). Never place them, or a tip or event, anywhere else;
  places under "Can go on to" are where they might go next, not where they are.
- Never invent names for people, places, creatures or things. Use only names written in the notes;
  otherwise describe them ("a stranger", "the cook"). New characters and names need the Story Guide's approval.
- Don't repeat tips already given."""

    /** The local AI's request for this moment of play. */
    fun live(context: String, recentTips: List<String>, sceneName: String? = null, justSaid: List<String> = emptyList()): String = buildString {
        append(context)
        if (justSaid.isNotEmpty()) {
            // The newest talk last, where a small model pays most attention (PC test 2026-12-11: older notes drowned it out).
            append("\n## JUST SAID (newest talk)\n")
            justSaid.forEach { append("- ").append(it).append('\n') }
        }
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
        append("- Put the scene where the adventure starts FIRST, with its Map line: the app puts the party there and the map on the Table by itself.\n")
        append("- Give every scene a Map line wherever you can, so the party marker moves by itself as the party travels.\n")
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
        appendMapRules(maps.map { it.name }, "the story file")
        append('\n')
        append("Here is my story file:\n\n")
        append(storyMarkdown.trim()).append('\n')
    }

    private fun StringBuilder.appendMapRules(mapNames: List<String>, source: String, bookMaps: Boolean = false) {
        if (mapNames.isEmpty() && !bookMaps) return
        if (mapNames.isNotEmpty()) {
            append("- I've attached the story's maps as pictures: ").append(mapNames.joinToString(", ")).append(". ")
            append("Look at them")
            if (bookMaps) append(" and at the maps printed in the book (the ones you list in part 3)")
        } else {
            append("- Look at the maps printed in the book (the ones you list in part 3)")
        }
        append(", and for every scene you can find on a map, add a Map line with the map's name exactly as written ")
        append(if (mapNames.isNotEmpty()) "here" else "in part 3")
        append(" and where the place is: percent from the left edge, then percent from the top edge")
        if (bookMaps) append(" of the map itself (its drawn picture, not the whole page)")
        append(" (for example \"").append(mapNames.firstOrNull() ?: "Region map").append(" @ 28, 68\"). A place on two maps gets both, joined by \";\". ")
        append("Places on a map that $source doesn't name can become scenes too, if the party could go there. ")
        append("The app uses these spots to move the party marker and to tell the small AI which places are near. ")
        append("Use decimals for exact spots (\"@ 47.5, 55.2\"); positions are free points on the map, not hexes or grid squares.\n")
        append("- Big places have parts people name at the table (a lake's west shore and north shore, a town's market and gate, a ranch's barn). ")
        append("Give each such part its own Area line under the scene, with its exact spot on every map it shows on ")
        append("(for example \"- **Area:** West shore = ").append(mapNames.firstOrNull() ?: "Region map").append(" @ 47.5, 55.2\"). ")
        append("When someone says \"we go to the west shore of the lake\", the party marker goes to that spot. Close-up maps are where these matter most.\n")
        append("- Some maps are close-ups of part of another map (a town on the region map, say). For each one, add it under ## Close-up maps ")
        append("with the box it covers on the bigger map: percent from the left, percent from the top, width and height in percent ")
        append("(for example \"- **On:** ").append(mapNames.firstOrNull() ?: "Region map").append(" @ 20, 55, 12, 10\"). ")
        append("The app shows the close-up when the Story Guide zooms into that box, like the layers of a GPS map, one layer at a time. ")
        append("Also give the ground the close-up shows, as \"- **Size:** 400 x 300 yards\" (width x height, in feet, yards or miles): ")
        append("the app lays it in at true scale, so keep its box centred on the place and its size honest to the bigger map's scale.\n")
        append("- Only list a close-up that shows more than the bigger map already does there (more places, paths, buildings or names). ")
        append("A page that is the same map cut out or blown up is not a close-up: leave it out, and the bigger map is used.\n")
        append("- Draw a close-up map for EVERY named place on the main map that has none in the book (every town, site, camp, farm, ")
        append("landmark and building the party can go to; Danny, 2026-12-15), and more wherever it helps play (a stretch of road, say). ")
        append("List each as a close-up of the map it sits on. They are for the app only, so mark every place the party might go with a Map line, on every map it shows on.\n")
    }

    /**
     * The prep packet for a big online AI when the Story Guide starts from the
     * book itself (a PDF or Word file, plus map pictures) attached to the chat.
     * The AI writes back both the story file (the game data the app tracks) and
     * the context map, split by [PrepReply]'s marker lines.
     */
    fun bookPrep(
        mapNames: List<String>,
        bookFiles: List<String>,
        skins: List<String>,
        /** Character sheets attached for the heroes. */
        sheetFiles: List<String> = emptyList(),
        /** Links to books the AI must open itself (such as Google Docs). */
        links: List<String> = emptyList(),
        /** The wiki Bestiary's page names, so creatures can borrow a picture. */
        bestiary: List<String> = emptyList(),
        /** True: the AI may ask the Story Guide questions before it writes the parts. */
        askFirst: Boolean = false,
        /** The setting's world brief file, attached beside the book (era, tech, how places are built and laid out). */
        worldBrief: String? = null,
        /** Not null: the book's maps adapt a real place (the text names it, or is blank), so real-world features may be used. */
        realPlace: String? = null,
    ): String = buildString {
        append("I'm preparing a Teller's Forge tabletop session. I've attached the adventure book")
        if (bookFiles.isNotEmpty()) append(" (").append(bookFiles.joinToString(", ")).append(")")
        if (mapNames.isNotEmpty()) append(", its maps")
        if (sheetFiles.isNotEmpty()) append(", and the heroes' character sheets (").append(sheetFiles.joinToString(", ")).append(")")
        append(". ")
        if (links.isNotEmpty()) {
            append("Part of the book is online; open and read these too: ").append(links.joinToString(", ")).append(". ")
            append("If you can't open a link, tell me, and I'll attach it as a PDF. ")
        }
        if (worldBrief != null) {
            append("I've also attached the setting's world brief (").append(worldBrief).append("): its era, technology, how places are built and how they are laid out. ")
            append("Read it first and follow it in every map you draw and every place you describe. The book wins where the two differ. ")
        }
        if (realPlace != null) append(realPlaceRule(realPlace))
        append("Please read all of it and set the game up for my Story Guide screen app. ")
        append("A small local AI will run live play from what you write, so keep every entry short and factual: plain sentences, no prose.\n\n")
        if (askFirst) {
            append("Before you write anything else: if something you need is unclear or missing (where the game starts, which heroes play, ")
            append("house rules, what to leave out), ask me up to 5 short questions and wait for my answers. If all is clear, go straight on.\n\n")
        }
        append("Hand everything back in ONE downloadable .zip if you can make files: prep.md holding the reply's parts below, and every drawn map ")
        append("as its own .svg file in a maps folder, named exactly as the map. The app opens that zip in one step. Say nothing else in the chat ")
        append("but a line saying it is ready. If you can't make files, write the reply in the chat instead.\n\n")
        append("Reply with these parts and nothing else, each starting with its marker line:\n\n")
        append(PrepReply.STORY_MARK).append('\n')
        append("(the story file)\n")
        append(PrepReply.MAP_MARK).append('\n')
        append("(the context map)\n")
        append(PrepReply.PICTURES_MARK).append('\n')
        append("(the maps and pictures printed in the book)\n")
        append(PrepReply.DRAWN_MARK).append('\n')
        append("(maps you draw as SVG)\n\n")
        append("Part 1, the story file: the game data the app tracks. Write it in exactly this Markdown layout:\n\n")
        append(STORY_FORMAT)
        append("\nRules for the story file:\n")
        append("- Dice: d20 if the book is written for Teller's Forge 20, d100 if for Teller's Forge 100. Keep the book's numbers as they are.\n")
        append("- Skin: the look that fits the book best, one of: ").append(skins.joinToString(", ")).append(".\n")
        append("- Licence: the book's own licence or copyright line. If it has none, write \"The Story Guide's own copy, for private play\".\n")
        append("- Credits: the book's authors and title, as the book gives them.\n")
        append(if (sheetFiles.isNotEmpty()) "- Heroes: one for each character sheet I attached, with its numbers and gear exactly as the sheet gives them, plus any ready-made heroes the book gives.\n"
            else "- Heroes: only ready-made heroes the book gives, with their numbers and gear. Leave the section out if it has none.\n")
        append("- Creatures: every creature or person the heroes might fight, with the numbers the book gives ")
        append("(such as Life, Attack, Parry, Dodge, Armour, Courage, Ranged Attack). Write a number only if the book gives it; never guess one. ")
        append("Notes: attacks with damage, and specials, in one or two sentences.\n")
        append("- Encounters: each fight the book sets up, with its place, its creatures (×count for more than one, named exactly as under Creatures) and a short note.\n")
        append("- No pictures and no other sections. Names must be unique.\n\n")
        append("Part 2, the context map, in exactly this Markdown layout:\n\n")
        append(FORMAT)
        append("\nRules for the map:\n")
        append("- One scene for each place the party can be. \"Leads to\" names other scenes exactly as written.\n")
        append("- Put the scene where the adventure starts FIRST, with its Map line: the app puts the party there and the map on the Table by itself.\n")
        append("- Give every scene a Map line wherever you can, so the party marker moves by itself as the party travels.\n")
        append("- Drawers hold everything else (plot, secrets, people, other places), each under the scene it belongs to, ")
        append("with keywords a player might say that should open it.\n")
        append("- Routes join two scenes (\"### Place to Place\", works both ways) with a chance of a random encounter ")
        append("and the encounter cards that can happen on that road.\n")
        append("- Encounter cards and scene \"Encounters\" use only encounters from your story file; \"Creatures\" lines use only creatures from it.\n")
        appendMapRules(mapNames, "the book", bookMaps = true)
        append("\nPart 3, the game's maps and pictures: the app cuts these out of the book, so the Story Guide can show them at once. ")
        append("List every map in the book (world, region, town, building or dungeon plans) and every picture worth showing the players, one per line, exactly like this:\n")
        append("- Map: <map name>: page <n>\n")
        append("- Landscape: <place>: page <n>\n")
        append("- Character: <person>: page <n>\n")
        append("- Creature: <creature name as in the story file>: page <n>\n")
        append("- Prop: <thing>: page <n>\n")
        append("- Picture: <anything else>: page <n>\n")
        append("Page n counts the PDF's pages from 1, cover included, as a PDF reader counts them, not the page numbers printed in the book. ")
        append("Name each one as the book does; else after the place, creature, person or thing it shows (\"The old mill\", not \"Figure 3\"). ")
        append("Names must be unique and must not repeat the attached maps' names. One line per page: if a page has two, list the bigger one. ")
        append("Leave out decoration, logos and page borders.\n")
        if (bestiary.isNotEmpty()) {
            append("For each creature in your story file that has no picture in the book, pick the closest-looking page from the wiki Bestiary below and write ")
            append("\"- Creature: <creature name>: bestiary <page>\". Skip a creature if nothing there looks like it. Bestiary pages: ")
            append(bestiary.joinToString(", ")).append('\n')
        }
        append("Write the marker line with nothing under it if there is nothing to list.\n")
        append("\nPart 4, drawn maps: draw the game's maps yourself as SVG vector pictures, which stay sharp however far the app zooms in. Draw:\n")
        append("- a clean redraw of every map I attached and every map in the book, named \"<that map's name> (drawn)\".\n")
        append("Places the party visits that have no map yet (a building, camp, cave, town, street-level close-up) are NOT drawn: describe each one ")
        append("by type in the context map's \"## Map sheet\" as a new map (\"### <place> (new, <width> x <height> ft)\"), and the app paints it ")
        append("with its own textures in the game's look. Say what is where, never how it looks: no colours, textures or drawings for those.\n")
        append("A redraw must line up with its original exactly, so the app can swap one for the other and every spot stays put: ")
        append("give it viewBox=\"0 0 W H\" where W and H are the original picture's width and height in pixels, and put every coastline, ")
        append("shore, river, road, hex and label at the same pixel position as on the original. Trace, don't sketch from memory: if you can run code, ")
        append("open the original picture and read the positions from its pixels (water by its colour, roads, the hex grid) before drawing. ")
        append("Check a few landmarks against the original before you hand it back; a place on a lake's shore must sit on that shore in the redraw too. ")
        append("If a redraw can't be made to line up, leave it out and say so in a note.\n")
        append("Match the style of the game's own maps, so a drawn map looks like it came from the same book (Danny, 2026-12-11: the first ")
        append("drawn maps didn't look like maps at all). Before drawing, study the book's maps and write down their style once, then use it ")
        append("for every map you draw: paper or ground colour and texture, the colours of water, land, roads and forest, line weights, ")
        append("how terrain is shown (hatching, stippling, tree and hill symbols), border and grid style, the lettering (serif or hand-lettered ")
        append("look, size, caps, where labels sit) and the symbols used for towns, ruins and camps. Draw those with SVG patterns, gradients ")
        append("and paths, so a close-up looks like a zoomed-in part of its parent map with more detail, not a diagram. ")
        append("Match its creative touches too: blurred or soft edges, washes of colour, painted or worn textures, glows, faded borders. ")
        append("Make them with SVG filters and masks: feGaussianBlur for blurs and soft coastlines, feTurbulence with feDisplacementMap for ")
        append("rough hand-drawn edges and paper grain, feColorMatrix for tints, gradients and opacity masks for washes. Leave out lighting filters ")
        append("(feDiffuseLighting, feSpecularLighting) and keep each filter to the area it is needed, so the map stays quick to draw when zoomed. ")
        append("Put that style list as a Note on the first drawn map, with any touch you couldn't match. ")
        append(LAYOUT_RULES)
        append(LICENCE_RULES)
        append("Label places with the book's names only. A viewBox; no embedded pictures, scripts, links or outside fonts ")
        append("(use font-family serif or sans-serif); keep the ground light enough that the party marker shows. Keep each map under about 80 KB.\n")
        append("In the zip, each map is its own .svg file named after the map, and prep.md's drawn maps part lists each map with its notes only, no SVG. ")
        append("Without files, write each map in the reply. Either way, list each map like this:\n")
        append("### <map name>\n")
        append("- Note: <something the Story Guide should check or improve on this map>\n")
        append("```svg\n<svg ...>...</svg>\n```   (only when the maps aren't in a zip)\n")
        append("Notes are for me: where the source map was unclear, where you guessed a layout, where a place needs more detail. One note a line, as many as needed, none if all is clear.\n")
        append("Give drawn maps Map lines in the context map too (spots as percent of the SVG's viewBox), beside any spot on the original map.\n")
        append("Drawn maps come last. If you write them in the reply and run out of room, stop after a whole map and write \"").append(PrepReply.MORE_MAPS).append("\"; ")
        append("when I say continue, start your next reply with the ").append(PrepReply.DRAWN_MARK).append(" line and go on with the next map.\n")
        append("\nIn all parts: use only names the book uses, for people, places, creatures and things, spelled exactly as the book spells them. ")
        append("Never invent a name; describe instead (\"a stranger\", \"the cook\"). New names need the Story Guide's approval.\n")
    }

    /** How places are laid out (Danny, 2026-12-11), for any genre: a settlement mirrors what it grew around. */
    val LAYOUT_RULES = """
Lay places out the way real places grow (Danny's rule, any genre). A settlement takes the shape of what it grew around, busiest nearest it:
- a single point (a spring, a crater, a well, a shrine, a wreck): rings radiating out around it, densest at the middle;
- a crossroads: clustered at the junction, thinning out along each road;
- a highway or river: a long strip on both banks or sides, bunched up against it;
- a castle, fort or keep: packed close under its walls, a market at its gate;
- a harbour or ford: around the landing, streets running down to the water.
Streets follow the ground (contours, shores, old roads); older parts sit nearest the centre. Never box a place into a plain rectangle unless the book draws it so.
Close-ups go down to street level when the place is a town or camp: roofs, streets, yards, walls, fences, docks, wrecks, stalls and the ground's kind (mud, scrub, rubble, asphalt), each written by type in a new map sheet so the app can paint it.

""".trimStart()

    /** What the big AI may add that the book doesn't have (Danny, 2026-12-11): three tiers, never new names. */
    val LICENCE_RULES = """
What you may draw (three tiers):
1. From the book: draw it as the book has it.
2. Needed by the story but missing from the book's maps (a place the text mentions, a building a scene happens in): you may add it. Cite the book page that calls for it.
3. Filler that makes a place believable (sheds, wrecks, fences, stalls, caches): you may add it. It can double as a random encounter or a discovery spot.
Never name an addition; describe it ("a tin shed"). On a drawn map, draw each tier 2 and tier 3 addition as its own SVG group, <g class="tf-added" id="add-<short id>">, with no group inside it, drawn with dotted outlines; on a new map sheet, put [add-<short id>] after its label. The app keeps it off the players' Table until the Story Guide approves it. List every addition in the context map under "## Additions to review":
### <what it is, described>
- **Tier:** 2 or 3
- **Map:** <map name> @ <x %>, <y %>
- **Why:** <the book page that calls for it, or what the filler could be used for>
- **SVG id:** add-<short id>

""".trimStart()

    val STORY_FORMAT = """
# <story name>

- **Licence:** <licence>
- **Credits:** <authors and book>
- **Dice:** <d20 or d100>
- **Skin:** <skin>

## Heroes

### <Hero name>
- **Life** <n> · **Attack** <n> · **Courage** <n> · <more stats the book gives>
- **Items:**
  - <Item>: <short note>
  - <Item> ×<count>

## Creatures

### <Creature name>
- **Life** <n> · **Attack** <n> · **Parry** <n> · **Dodge** <n> · **Armour** <n> · **Courage** <n>
- **Notes:** <attacks, damage, specials>

## Encounters

### <Encounter name>
- **Place:** <where>
- **Creatures:** <Creature name>, <Creature name> ×<count>
- **Notes:** <one or two sentences>
""".trimStart()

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
- **Area:** <part of the place> = <map name> @ <left %>, <top %>; <another map> @ <left %>, <top %>   (one line per part; leave out if none)

## Drawers

### <Drawer name>
- **Place:** <scene name, or leave the line out for anywhere>
- **Keywords:** <words that open it, comma separated>
<the drawer's facts, one per line>

## Routes

### <Place> to <Place>
- **Chance:** <such as 2 in 6, or 30%>
- **Cards:** <encounter cards, comma separated>
- **On foot:** <how long the walk takes, such as "about 1 day" or "about 3 hours", from the book's scale and the terrain>

## Map sheet

(What is on each map, by type, so the app can work out travel: one "###" per map, then one line per feature, in percent of the map from the left and from the top. Trace them from the map's own pixels. Water matters most: every lake, river and stream, and every bridge and ford. Then roads, woods, marsh, rough ground, mountains, towns, cliffs, and height lines if the map shows relief.)

### <map name>
- **Lake (<name>):** <x>, <y>; <x>, <y>; ...   (outline, 8 to 30 points around the shore; also Sea, Pond)
- **River (<name>):** <x>, <y>; ...   (points along it from end to end; also Stream, Creek)
- **Bridge:** <x>, <y>   (one line per bridge; also Ford)
- **Main road:** <x>, <y>; ...   (also Road, Track, Path)
- **Wood (<name>):** <x>, <y>; ...   (outline; also Marsh, Rugged, Mountains, Sand, Scrub, Town)
- **Deck:** <x>, <y>; ...   (outline of boardwalk platforms on stilts over water: people walk on them)
- **Cliff:** <x>, <y>; ...   (a line that can't be climbed)
- **Contour <height>:** <x>, <y>; ...   (a height line, if the map shows relief)
- **Height <height>:** <x>, <y>   (a peak or spot height)

A new map for the app to paint (a place with no map: a camp, a town's streets, a building) gets its size in its heading, then the same kind of lines, with these types too (write the type as its label; a name in brackets if the book names it):
### <place> (new, <width> x <height> ft)
- Areas (outline, 4 or more points): ${MapStyle.typeList(Feature.Shape.AREA)}
- Lines (points along it): ${MapStyle.typeList(Feature.Shape.LINE)}
- Things (one point each; list several on one line, separated by ";"): ${MapStyle.typeList(Feature.Shape.POINT)}
Each building is its own area, by its roof (Tin roof, Rusted roof, Tarp, Shingle roof, Flat roof, Patched roof, Collapsed building, Burned-out building; Building if unknown). Lay the ground first (Dirt, Asphalt, Parking lot, Rubble...), then buildings, then things. Mark a tier 2 or 3 addition by putting [add-<short id>] after its label, such as "- **Car wreck [add-car3]:** 40, 50", and list it under "## Additions to review". List each new map under "## Close-up maps" too if it is a close-up of a bigger map.

## Map scale

- **<map name>:** <percent of the map's width that one day on foot covers, such as 10 when one hex is one day and ten hexes span the map>

## Encounter cards

### <Card name>
- **Encounter:** <a story encounter>   (or instead: - **Creatures:** <story creatures, such as Roach ×3>)
- **Text:** <what happens, one sentence>

## Quests

(Every quest and story thread in the book, in the order players usually meet them. The local AI keeps the Story Guide's quest notes from these: which quest is on, which plot points have happened, what could follow.)

### <quest name, as the book calls it; else described>
- **Starts:** <the scene, person or event that starts it>
- **Plot points:** <critical point 1>; <critical point 2>; ...   (the moments the quest can't do without, in order, one short sentence each, 3 to 8)
- **Leads to:** <quests that follow from it, comma-separated>
- **Plays at:** <scenes where it happens, comma-separated>

## Close-up maps

### <close-up map name>
- **On:** <bigger map name> @ <left %>, <top %>, <width %>, <height %>   (leave the section out if no map is a close-up of another)
- **Size:** <width> x <height> <feet, yards or miles>   (the ground the close-up shows)
""".trimStart()

    /** What the big AI may do when the book's maps adapt a real place. Kept here so the app always sends it. */
    fun realPlaceRule(place: String): String = buildString {
        append("The book's maps adapt a real place")
        if (place.isNotBlank()) append(" (").append(place.trim()).append(")")
        append(". You may use that place's real-world features: its rivers, lakes, coastlines, hills, roads and highways, bridges, rail lines, ")
        append("town layouts and landmarks, as they really lie. You don't have to follow the provided maps strictly: where they are vague, ")
        append("simplified or wrong about the real ground, draw the real ground, then reshape it to fit the setting's era and the story ")
        append("(ruined, overgrown, flooded, renamed only where the book renames it). The book wins on story facts: who lives where, what happens ")
        append("and every name. Never add a real business, brand or person. In the map sheet, real features count as tier 1 when the book shows them ")
        append("and tier 3 (filler) when only the real world has them; list tier 3 ones under \"## Additions to review\" as usual. ")
        // Danny, 2026-12-15: the Sunburn Springs close-up put the road west of the spring, where the real one (Grand Prismatic) has it east.
        append("Before you draw any map, look up the real location: real maps (such as OpenStreetMap or USGS topographic maps) and satellite ")
        append("imagery of the region and of every place that has a real counterpart (a town, a hot spring, a dam, a lodge). Match the real ")
        append("ground in each map and close-up: which side of a place each road, river, shore and slope lies on, which way they run, and how far ")
        append("apart things are, with north up. In each close-up's notes, name the real spot it is drawn from. If you can't look the place up, ")
        append("say so in the notes, and draw from what you know of it. ")
    }
}
