package org.tellersforge.screen.game

import kotlinx.serialization.Serializable

/** Who made a change. */
enum class Who { STORY_GUIDE, PLAYER }

/**
 * A message for one player's screen, such as "Life −2 (Story Guide)".
 * Notices are numbered in order, so a phone that was away can ask for
 * "everything after number 12" and show it under "While you were away".
 */
@Serializable
data class Notice(val number: Long, val heroId: String, val text: String)

/** A player's change that is waiting for the Story Guide's Approve or Decline. */
@Serializable
data class Request(val id: Long, val heroId: String, val change: Change)

/** A new hero a player typed in on their phone, waiting for the Story Guide to accept it. */
@Serializable
data class StartingHero(
    val id: Long,
    val hero: Hero,
    /** The seat that sent it, so the hero goes to that seat when accepted. Empty when typed on the host. */
    val seatId: String = "",
)

/** Everything the rule book holds, in a form that can be saved to a file and loaded again. */
@Serializable
data class GameSave(
    val heroes: List<Hero> = emptyList(),
    val requests: List<Request> = emptyList(),
    val startingHeroes: List<StartingHero> = emptyList(),
    val notices: List<Notice> = emptyList(),
    val nextId: Long = 1,
    val nextNotice: Long = 1,
    val combat: Combat? = null,
    /** The skin the Story Guide picked for this game; null means the story's own Skin line. */
    val skin: SkinId? = null,
    /** What the Story Guide has put on the Table screen: the place, the situation and a picture. */
    val tableShow: TableShow = TableShow(),
    /** Each map's hidden parts, party marker and zoom as the Story Guide is preparing them, by [MapPick.id]. */
    val maps: Map<String, MapState> = emptyMap(),
    /** The map open in the Story Guide's map editor, or null. */
    val mapEdit: MapPick? = null,
    /** True: every change in the map editor goes to the Table at once (when that map is on the Table). */
    val mapLive: Boolean = false,
    /** Maps the Story Guide added to this game (keys "game/<file>"), on top of the story's own ## Pictures. */
    val addedMaps: List<StoryPicture> = emptyList(),
    /** Pictures chosen for the story's creatures (creature name in lower case → picture key), over the story's own. */
    val creaturePictures: Map<String, String> = emptyMap(),
)

/**
 * What the Story Guide pushes to the shared Table screen, outside of what a fight
 * shows by itself. Nothing reaches the Table unless the Story Guide puts it here.
 */
@Serializable
data class TableShow(
    /** Where the party is, such as "Sunburn Springs". */
    val place: String = "",
    /** The current situation in a line or two, such as "Morning. The diner is under attack." */
    val situation: String = "",
    /** A map or scenery picture's key (see the host's Pictures), or null for none. */
    val picture: String? = null,
    /** The picture's name, shown under it. */
    val pictureName: String = "",
    /**
     * For a picture the Story Guide picked from the computer (key "shown/…"): where the
     * file is. Stays on the host; the Table screen only ever sees the key.
     */
    val pictureFile: String = "",
    /**
     * For a map: how the Table sees it (hidden parts, party marker, zoom), as the
     * Story Guide last sent it. The Table then gets a copy the host paints with
     * the hidden parts blacked out, never the picture itself. Null: not a map.
     */
    val tableMap: MapState? = null,
    /** Which map is on the Table ([MapPick.id]), so the editor knows when it is showing the same one. */
    val mapId: String = "",
    /** Goes up with every change, so the Table fetches the new painting instead of showing an old one. */
    val mapVersion: Long = 0,
    /**
     * A picture shown over the map (Danny, 2026-12-10): scenery, a creature, a picture file.
     * It fades in over the map and fades out when the Story Guide takes it off; the map stays.
     */
    val overlay: String? = null,
    val overlayName: String = "",
    /** For an overlay picked from the computer: where the file is. Stays on the host. */
    val overlayFile: String = "",
) {
    /** The picture key the Table uses: the painted map ("map/…") for a map, otherwise the picture itself. */
    val tableKey: String? get() = if (tableMap != null && picture != null) "map/$mapVersion.jpg" else picture

    /** True when nothing is shown. */
    val isEmpty: Boolean get() = place.isBlank() && situation.isBlank() && picture == null && overlay == null

    /**
     * Older games kept a scenery picture in the map's place: it moves to the overlay, so
     * the picture slot holds only a map from now on.
     */
    fun withOverlaySlot(): TableShow =
        if (tableMap == null && picture != null) copy(overlay = picture, overlayName = pictureName, overlayFile = pictureFile, picture = null, pictureName = "", pictureFile = "", mapId = "")
        else this

    /** A map going up on the Table clears the picture over it, so the map and the heroes' dots show (Danny's game had one hiding them). */
    fun withoutOverlay(): TableShow = copy(overlay = null, overlayName = "", overlayFile = "")
}

/** One fighter as a player sees them: an enemy's health only in words, a hero's Life only to its own player. */
@Serializable
data class FighterView(val name: String, val side: Side, val health: String? = null, val life: String? = null)

/** One fighter on the Table screen. */
@Serializable
data class TableFighter(
    val name: String,
    val side: Side,
    val group: String = "",
    val isTurn: Boolean = false,
    val health: String? = null,
    /** An enemy's picture key, for the battle window. */
    val picture: String? = null,
    /** True for the two fighters in the attack being made. */
    val inAction: Boolean = false,
)

/**
 * One battle window on the Table (Danny, 2026-12-10): the fighters of one battle group, with
 * the groups the Story Guide linked, since they can reach each other. The window holding
 * the fighter whose turn it is is [active]; the others wait shrunk until their turn comes.
 */
@Serializable
data class TableBattle(
    val name: String,
    val fighters: List<TableFighter>,
    val active: Boolean = false,
    /** What happens now, in a line: "Crab Mutant attacks Wren" or "Wren's turn". */
    val action: String = "",
)

/**
 * The Table screen: the game's name, what the Story Guide put on it (place,
 * situation, map or scenery picture) and, in a fight, the turn order. No buttons, nothing private.
 */
@Serializable
data class TableView(
    val gameName: String,
    val round: Int? = null,
    val fighters: List<TableFighter> = emptyList(),
    /** The enemy in the spotlight and its picture key, so the Table screen can show what the heroes face. */
    val spotlightName: String? = null,
    val spotlightPicture: String? = null,
    /** Where the party is (the Story Guide's choice). */
    val place: String = "",
    /** The current situation (the Story Guide's words). */
    val situation: String = "",
    /** The map or scenery picture the Story Guide put up, and its name. */
    val scenePicture: String? = null,
    val sceneName: String = "",
    /** The picture shown over the map, and its name. */
    val overlayPicture: String? = null,
    val overlayName: String = "",
    /** Where the party is on the map picture, as fractions of it (the battle windows rise from here). */
    val party: MapSpot? = null,
    /** In a fight: one window per battle group. */
    val battles: List<TableBattle> = emptyList(),
    /** The heroes, one dot each around [party] on the map. */
    val dots: List<String> = emptyList(),
    /**
     * Where each dot stands, in the order of [dots]: null stays with the party (around [party]);
     * a spot (fractions of what the Table sees, maybe off it) is a hero apart from the party.
     */
    val dotSpots: List<MapSpot?> = emptyList(),
    /** The hero the Story Guide picked: their dot lights up with their name and [pickedPlace]. */
    val pickedDot: String? = null,
    /** Where the picked hero is (what the Story Guide typed, else the party's place). */
    val pickedPlace: String = "",
) {
    /** The map under everything (the Table's resting picture). */
    val picture: String? get() = scenePicture

    /** The words under the map. */
    val pictureCaption: String get() = sceneName

    /** The battle window in front now. */
    val activeBattle: TableBattle? get() = battles.firstOrNull { it.active }
}

/** The battle as one player sees it: the two fighters involved, whose turn, and their own conditions. */
@Serializable
data class BattleView(
    val round: Int,
    val turnName: String,
    val yourTurn: Boolean,
    val attacker: FighterView? = null,
    val target: FighterView? = null,
    val yourConditions: List<String> = emptyList(),
)

/**
 * The master copy of the game. It lives on the host, which has the final say.
 *
 * The two rules:
 * 1. Story Guide changes apply at once. The player only gets a notice.
 * 2. Player changes wait as a [Request] until the Story Guide approves or declines.
 */
class Game(save: GameSave = GameSave()) {
    private val heroesById = linkedMapOf<String, Hero>().apply { save.heroes.forEach { put(it.id, it) } }
    private val requestsById = linkedMapOf<Long, Request>().apply { save.requests.forEach { put(it.id, it) } }
    private val startingById = linkedMapOf<Long, StartingHero>().apply { save.startingHeroes.forEach { put(it.id, it) } }
    private val noticeList = save.notices.toMutableList()
    private var nextId = save.nextId
    private var nextNotice = save.nextNotice

    /** The fight in progress, or null when nobody is fighting. */
    var combat: Combat? = save.combat
        private set

    /** The skin the Story Guide picked for this game (null: the story's own). */
    var skin: SkinId? = save.skin

    /** What the Story Guide has put on the Table screen. Only the Story Guide sets it. */
    var tableShow: TableShow = save.tableShow.withOverlaySlot()

    companion object {
        /** How many proximity groups the Story Guide can pick from. */
        const val MAX_GROUPS = 8
        /** The fight's battle group for proximity group [n]. */
        fun groupName(n: Int) = "Group $n"
        /** The proximity group a battle group stands for, or null for a group the Story Guide named. */
        fun groupNumber(group: String): Int? = group.removePrefix("Group ").takeIf { group.startsWith("Group ") }?.toIntOrNull()?.takeIf { it in 1..MAX_GROUPS }
    }

    /** The hero the Story Guide picked to point out on the Table's map, or null. Not saved. */
    var pickedHero: String? = null

    /** Where the AI helper has the party (its scene's name), if anywhere. Set by the host. */
    var sceneName: () -> String? = { null }

    /** Each map as the Story Guide is preparing it. Only the Story Guide changes them. */
    val maps: MutableMap<String, MapState> = save.maps.toMutableMap()

    /** The map open in the map editor. */
    var mapEdit: MapPick? = save.mapEdit

    /** True: map editor changes reach the Table at once when that map is on it. */
    var mapLive: Boolean = save.mapLive

    /** Maps the Story Guide added to this game. */
    var addedMaps: List<StoryPicture> = save.addedMaps
    var creaturePictures: Map<String, String> = save.creaturePictures

    /** The map open in the editor, as the Story Guide is preparing it, or null. */
    fun mapDraft(): MapState? = mapEdit?.let { maps[it.id] ?: MapState() }

    /** True when the map in the editor is the one on the Table. */
    fun editingTableMap(): Boolean = mapEdit != null && tableShow.tableMap != null && tableShow.mapId == mapEdit?.id

    /** Changes the map in the editor. With [mapLive] on and that map on the Table, the Table gets it at once. */
    fun updateMapDraft(change: (MapState) -> MapState) {
        val pick = mapEdit ?: return
        updateMap(pick.id, change)
    }

    /** Changes any map by its [MapPick.id]. With [mapLive] on and that map on the Table, the Table gets it at once. */
    fun updateMap(id: String, change: (MapState) -> MapState) {
        val before = maps[id] ?: MapState()
        val changed = change(before)
        // A party that moved off what the zoomed-in Table sees brings the view along.
        val map = if (changed.marker != before.marker) changed.keepingPartyInView() else changed
        maps[id] = map
        val onTable = tableShow.tableMap?.takeIf { tableShow.mapId == id }
        if (onTable != null) {
            if (mapLive) tableShow = tableShow.copy(tableMap = map, mapVersion = tableShow.mapVersion + 1)
            // Where the party stands always reaches the Table at once: it only moves the dots, it uncovers nothing.
            else if (onTable.marker != map.marker) {
                val moved = onTable.copy(marker = map.marker).keepingPartyInView()
                tableShow = tableShow.copy(tableMap = moved, mapVersion = if (moved.centerX != onTable.centerX || moved.centerY != onTable.centerY) tableShow.mapVersion + 1 else tableShow.mapVersion)
            }
        }
    }

    /**
     * The party arrived at a spot on the map that is already on the Table: that patch opens
     * on the Table too, even with Live off. Only this patch goes; anything else the Story
     * Guide painted in the editor waits for Send, as before.
     */
    fun uncoverOnTable(x: Float, y: Float) {
        val onTable = tableShow.tableMap ?: return
        if (!onTable.fog) return
        val opened = onTable.uncoverAround(x, y)
        if (opened != onTable) tableShow = tableShow.copy(tableMap = opened, mapVersion = tableShow.mapVersion + 1)
    }

    /**
     * Puts the map in the editor on the Table, as it is now. [key] is the picture key
     * the Table may fetch it by (the host makes one for a file on the computer).
     */
    fun showMapOnTable(key: String) {
        val pick = mapEdit ?: return
        tableShow = tableShow.copy(picture = key, pictureName = pick.name, pictureFile = pick.file, tableMap = mapDraft(), mapId = pick.id, mapVersion = tableShow.mapVersion + 1).withoutOverlay()
    }

    /** Takes the map off the Table (a plain picture stays). */
    fun takeMapOffTable() {
        if (tableShow.tableMap == null) return
        tableShow = tableShow.copy(picture = null, pictureName = "", pictureFile = "", tableMap = null, mapId = "", mapVersion = tableShow.mapVersion + 1)
    }

    /** A copy of everything, ready to save. */
    fun save(): GameSave = GameSave(heroes, requests, startingHeroes, noticeList.toList(), nextId, nextNotice, combat, skin, tableShow, maps.toMap(), mapEdit, mapLive, addedMaps, creaturePictures)

    /** The requests one hero's player is still waiting on. */
    fun requestsFor(heroId: String): List<Request> = requestsById.values.filter { it.heroId == heroId }

    val heroes: List<Hero> get() = heroesById.values.toList()
    val requests: List<Request> get() = requestsById.values.toList()
    val startingHeroes: List<StartingHero> get() = startingById.values.toList()

    fun hero(id: String): Hero? = heroesById[id]

    /** The Story Guide adds a hero directly. */
    /**
     * Takes a hero out of the game (a test hero, or one added by mistake): their
     * waiting requests and notices go too, and they leave any fight going on.
     */
    fun removeHero(heroId: String) {
        heroesById.remove(heroId) ?: error("No hero $heroId.")
        requestsById.values.filter { it.heroId == heroId }.forEach { requestsById.remove(it.id) }
        noticeList.removeAll { it.heroId == heroId }
        combat?.let { c ->
            val f = c.fighters.firstOrNull { it.heroId == heroId } ?: return@let
            combat = if (c.fighters.size == 1) null else c.removeFighter(f.id)
        }
    }

    fun addHero(hero: Hero) {
        require(hero.id !in heroesById) { "There is already a hero with the id ${hero.id}." }
        heroesById[hero.id] = hero
    }

    /** Rule 1: a Story Guide change applies at once and the player is told. */
    fun storyGuideChange(heroId: String, change: Change): Hero {
        val updated = change.applyTo(heroOrFail(heroId))
        heroesById[heroId] = updated
        notify(heroId, "${change.describe()} (Story Guide)")
        return updated
    }

    /**
     * Rule 2: a player's change only becomes a request. The hero stays as it is.
     * The change is checked now, so a player can't ask for something impossible.
     */
    fun playerRequest(heroId: String, change: Change): Request {
        change.applyTo(heroOrFail(heroId))
        val request = Request(nextId++, heroId, change)
        requestsById[request.id] = request
        return request
    }

    /** The Story Guide approves a request: the change sticks and the player is told. */
    fun approve(requestId: Long): Hero {
        val request = takeRequest(requestId)
        val updated = request.change.applyTo(heroOrFail(request.heroId))
        heroesById[request.heroId] = updated
        notify(request.heroId, "${request.change.describe()}: approved")
        return updated
    }

    /** The Story Guide declines a request: nothing changes and the player is told. */
    fun decline(requestId: Long) {
        val request = takeRequest(requestId)
        notify(request.heroId, "${request.change.describe()}: declined")
    }

    /**
     * A player sends up the hero they typed in. It waits for the Story Guide.
     * The host picks the hero's id from the name, so two players can't clash.
     * A seat can have only one new hero waiting; sending again replaces it.
     */
    fun submitStartingHero(hero: Hero, seatId: String = ""): StartingHero {
        if (seatId.isNotEmpty()) startingById.values.filter { it.seatId == seatId }.forEach { startingById.remove(it.id) }
        val taken = heroesById.keys + startingById.values.map { it.hero.id }
        val base = StoryMarkdown.slug(hero.name)
        val id = if (base !in taken) base else generateSequence(2) { it + 1 }.map { "$base-$it" }.first { it !in taken }
        val starting = StartingHero(nextId++, hero.copy(id = id), seatId)
        startingById[starting.id] = starting
        return starting
    }

    /** The new hero this seat has waiting for the Story Guide, if any. */
    fun startingHeroFor(seatId: String): StartingHero? = startingById.values.firstOrNull { it.seatId == seatId }

    /** The Story Guide accepts a new hero. From now on it is tracked in both places. */
    fun acceptStartingHero(id: Long): Hero {
        val starting = startingById.remove(id) ?: error("No new hero is waiting with number $id.")
        addHero(starting.hero)
        notify(starting.hero.id, "${starting.hero.name} accepted by the Story Guide")
        return starting.hero
    }

    /** The Story Guide turns a new hero down. */
    fun declineStartingHero(id: Long) {
        startingById.remove(id) ?: error("No new hero is waiting with number $id.")
    }

    /**
     * Starts a fight with these heroes and creatures, sorted by Courage (highest first).
     * A hero's Courage comes from their sheet.
     */
    fun startCombat(heroIds: List<String>, creatures: List<Creature>): Combat {
        val fighting = heroIds.map(::heroOrFail)
        // Each hero fights in their proximity group; the creatures meet the biggest one (the Story Guide moves them).
        val main = fighting.groupingBy { it.group }.eachCount().maxByOrNull { it.value }?.key ?: 1
        val heroFighters = fighting.map { hero ->
            Fighter(id = "hero:${hero.id}", name = hero.name, side = Side.HEROES, courage = hero.stat("Courage")?.current ?: 0, heroId = hero.id, group = groupName(hero.group))
        }
        val enemyFighters = creatures.map { c ->
            Fighter(id = "creature:${c.id}", name = c.name, side = Side.ENEMIES, courage = c.stat("Courage")?.current ?: 0, creature = c, group = groupName(main))
        }
        return Combat.start(heroFighters + enemyFighters).also { combat = it }
    }

    /** Adds a creature to the fight. With no fight going on, a fight starts with every hero against it. */
    fun addCreatureToFight(creature: Creature): Combat {
        val c = combat ?: return startCombat(heroes.map { it.id }, listOf(creature))
        return c.addCreature(creature).also { combat = it }
    }

    fun endCombat() {
        combat = null
    }

    /** Any change to the fight that doesn't need to tell players (order, groups, attacker and target). */
    fun updateCombat(change: (Combat) -> Combat): Combat {
        val updated = change(combat ?: error("There is no fight going on."))
        combat = updated
        // A hero moved to another proximity group in the fight moves there for good too.
        updated.fighters.forEach { f ->
            val id = f.heroId ?: return@forEach
            val n = groupNumber(f.group) ?: return@forEach
            heroesById[id]?.takeIf { it.group != n }?.let { heroesById[id] = it.copy(group = n) }
        }
        return updated
    }

    /** Where a hero is: what the Story Guide typed, else the party's place on the Table. */
    fun placeOf(hero: Hero): String = hero.location.ifBlank { partyPlace() }

    /** Where the party is: the AI helper's scene (it follows the party), else what the Story Guide put on the Table. */
    fun partyPlace(): String = sceneName()?.takeIf { it.isNotBlank() } ?: tableShow.place

    /**
     * Puts a map on the Table (the map is the Table's resting picture). [key] is the
     * picture key the Table may fetch it by; the map keeps its own hidden parts and marker.
     */
    fun putMapOnTable(pick: MapPick, key: String = pick.key) {
        tableShow = tableShow.copy(picture = key, pictureName = pick.name, pictureFile = pick.file, tableMap = maps[pick.id] ?: MapState(), mapId = pick.id, mapVersion = tableShow.mapVersion + 1).withoutOverlay()
    }

    /** The party moved to another scene: a place typed on the Table gives way, so the scene's name shows there. */
    fun sceneChanged() {
        if (tableShow.place.isNotBlank()) tableShow = tableShow.copy(place = "")
        // Heroes who were already where the party now is are with the party again (no dot of their own).
        val here = partyPlace()
        if (here.isNotBlank()) heroesById.values.filter { it.location.isNotBlank() && it.location.equals(here, true) }
            .forEach { heroesById[it.id] = it.copy(location = "", spot = null, spotMap = "") }
    }

    /** The Story Guide types where a hero is (blank: follow the party's place again). */
    fun setHeroLocation(heroId: String, location: String, spot: MapSpot? = null, mapId: String = "", apart: Boolean = false) {
        // Where the party is means with the party again: the dot goes back beside the others.
        // A hero put on the map by hand ([apart]) stays where they were put, whatever the place is called.
        val place = location.trim().take(80).let { if (!apart && it.equals(partyPlace(), true)) "" else it }
        val at = spot?.takeIf { place.isNotEmpty() }
        heroesById[heroId] = heroOrFail(heroId).copy(location = place, spot = at, spotMap = if (at == null) "" else mapId)
    }

    /** The Story Guide moves a hero to another proximity group; in a fight, their fighter moves with them. */
    fun setHeroGroup(heroId: String, group: Int) {
        val n = group.coerceIn(1, MAX_GROUPS)
        heroesById[heroId] = heroOrFail(heroId).copy(group = n)
        combat?.let { c -> c.fighters.firstOrNull { it.heroId == heroId }?.let { f -> combat = c.setGroup(f.id, groupName(n)) } }
    }

    /**
     * Everyone in a hero's proximity group, the hero left out: the other heroes, and in a
     * fight the creatures and anyone else standing in that group. Name and what they are.
     */
    fun nearby(heroId: String): List<Pair<String, String>> {
        val hero = heroesById[heroId] ?: return emptyList()
        val name = groupName(hero.group)
        val others = heroes.filter { it.id != heroId && it.group == hero.group }.map { it.name to "hero" }
        val fighters = combat?.fighters.orEmpty().filter { it.heroId == null && (it.group == name || it.group.isBlank()) }
            .map { (if (it.creature != null) ShownNames.forPlayers(it.name) else it.name) to if (it.side == Side.ENEMIES) "creature" else "ally" }
        return others + fighters
    }

    /** Next turn. When conditions run out, the Story Guide gets them back as reminders and the player is told. */
    fun nextTurn(): List<Condition> {
        val result = (combat ?: error("There is no fight going on.")).nextTurn()
        combat = result.combat
        result.endedConditions.forEach { c ->
            result.combat.fighter(c.fighterId)?.heroId?.let { notify(it, "${c.name} has worn off") }
        }
        return result.endedConditions
    }

    /** A condition such as Poisoned for 3 rounds. A hero's player is told at once. */
    fun addCondition(fighterId: String, name: String, rounds: Int) {
        val updated = updateCombat { it.addCondition(fighterId, name, rounds) }
        updated.fighter(fighterId)?.heroId?.let { notify(it, "${name.trim()}, ${roundsText(rounds)} (Story Guide)") }
    }

    /** What one player sees of the fight, or null when there is none. Other heroes' Life is never shown. */
    fun battleViewFor(heroId: String): BattleView? {
        val c = combat ?: return null
        fun view(f: Fighter?): FighterView? = f?.let {
            when {
                it.creature != null -> {
                    val life = it.creature.stat("Life")
                    FighterView(it.name, it.side, health = life?.let { l -> Combat.health(l.current, l.full).words })
                }
                it.heroId == heroId -> FighterView(it.name, it.side, life = hero(heroId)?.stat("Life")?.let { l -> "${l.current} / ${l.full}" })
                else -> FighterView(it.name, it.side)
            }
        }
        val me = c.fighters.firstOrNull { it.heroId == heroId }
        val attack = c.attack
        return BattleView(
            round = c.round,
            turnName = c.current?.name.orEmpty(),
            yourTurn = me != null && c.current?.id == me.id,
            attacker = view(attack?.let { c.fighter(it.attackerId) } ?: c.current),
            target = view(attack?.let { c.fighter(it.targetId) }),
            yourConditions = me?.let { m -> c.conditionsOf(m.id).map { "${it.name}, ${roundsText(it.roundsLeft)}" } }.orEmpty(),
        )
    }

    /**
     * What the shared Table screen shows: whose turn it is and who stands where.
     * Enemies' health only in words; heroes' health never. [show] is what the Story Guide
     * put up (or, for the host's preview, what it would put up).
     */
    fun tableView(gameName: String, show: TableShow = tableShow): TableView {
        val shown = show.withOverlaySlot()
        val view = TableView(
            gameName = gameName,
            place = shown.place.ifBlank { sceneName().orEmpty() },
            situation = shown.situation,
            scenePicture = shown.tableKey,
            sceneName = if (shown.picture != null) ShownNames.forPlayers(shown.pictureName) else "",
            overlayPicture = shown.overlay,
            overlayName = if (shown.overlay != null) ShownNames.forPlayers(shown.overlayName) else "",
            party = shown.tableMap?.let { partySpot(it) },
        ).let { v ->
            if (v.party == null) v
            else v.copy(
                dots = heroes.map { it.name },
                dotSpots = heroes.map { h -> h.spot?.takeIf { h.spotMap == shown.mapId && h.location.isNotBlank() }?.let { s -> shown.tableMap?.let { inView(it, s) } } },
                pickedDot = pickedHero?.let(heroesById::get)?.name,
                pickedPlace = pickedHero?.let(heroesById::get)?.let(::placeOf).orEmpty(),
            )
        }
        val c = combat ?: return view
        val inAction = setOfNotNull(c.attack?.attackerId, c.attack?.targetId)
        val fighters = c.fighters.mapIndexed { i, f ->
            TableFighter(
                name = if (f.creature != null) ShownNames.forPlayers(f.name) else f.name,
                side = f.side,
                group = f.group,
                isTurn = i == c.turn,
                health = f.creature?.stat("Life")?.let { Combat.health(it.current, it.full).words },
                picture = pictureOf(f),
                inAction = f.id in inAction,
            )
        }
        return view.copy(round = c.round, fighters = fighters, battles = battles(c, fighters))
            .let { v -> spotlight(c)?.let { v.copy(spotlightName = ShownNames.forPlayers(it.name), spotlightPicture = pictureOf(it)) } ?: v }
    }

    /** A spot on the map as fractions of the part the Table sees (outside 0..1 when off it). */
    private fun inView(map: MapState, s: MapSpot): MapSpot {
        val (l, t, w, h) = map.view()
        return MapSpot((s.x - l) / w, (s.y - t) / h)
    }

    /** The party marker on the part of the map the Table sees, as fractions of that part; null when off it. */
    private fun partySpot(map: MapState): MapSpot? {
        val m = map.marker ?: return null
        val (l, t, w, h) = map.view()
        val x = (m.x - l) / w
        val y = (m.y - t) / h
        return if (x in 0f..1f && y in 0f..1f) MapSpot(x, y) else null
    }

    /**
     * One battle window per battle group, joined with the groups linked to it (they can reach
     * each other). Fighters with no group are in reach of everyone, so they stand in every window.
     */
    private fun battles(c: Combat, shown: List<TableFighter>): List<TableBattle> {
        val groups = c.groups
        // Groups that can reach each other, through links, end up in one window.
        val root = groups.associateWith { it }.toMutableMap()
        fun find(g: String): String { var r = g; while (root[r] != r) r = root.getValue(r); return r }
        c.links.forEach { (a, b) -> if (a in root && b in root) root[find(a)] = find(b) }
        val windows = groups.groupBy(::find).values.toList()
        val loose = c.fighters.indices.filter { c.fighters[it].group.isBlank() }
        val sets = if (windows.isEmpty()) listOf(c.fighters.indices.toList())
        else windows.map { gs -> (c.fighters.indices.filter { c.fighters[it].group in gs } + loose).sorted() }
        val action = c.attack?.let { a ->
            val by = c.fighter(a.attackerId); val at = c.fighter(a.targetId)
            if (by != null && at != null) "${shownName(by)} attacks ${shownName(at)}" else null
        }
        return sets.mapIndexed { n, idx ->
            val gs = windows.getOrNull(n).orEmpty()
            val active = c.turn in idx
            TableBattle(
                name = gs.joinToString(" + ").ifEmpty { "The fight" },
                fighters = idx.map { shown[it] },
                active = active,
                action = if (!active) "Waiting" else action?.takeIf { c.attack?.attackerId?.let { id -> c.fighters.indexOfFirst { it.id == id } in idx } == true }
                    ?: c.current?.let { "${shownName(it)}'s turn" }.orEmpty(),
            )
        }
    }

    private fun shownName(f: Fighter) = if (f.creature != null) ShownNames.forPlayers(f.name) else f.name

    /**
     * Which enemy the Table screen shows: one in the attack being made (the
     * attacker first), otherwise the enemy whose turn it is. Only enemies with a picture.
     */
    /**
     * Finds a creature's picture when the fighter itself has none (say, a fight started
     * before the story's pictures were found). Set by the host to look in the open story.
     */
    var storyPicture: (Creature) -> String? = { null }

    /** The picture of a creature in the fight: its own, else the story's for that creature. */
    fun pictureOf(f: Fighter): String? {
        val c = f.creature ?: return null
        return c.picture.takeIf { it.isNotEmpty() } ?: storyPicture(c)?.takeIf { it.isNotEmpty() }
    }

    private fun spotlight(c: Combat): Fighter? {
        fun pictured(id: String?) = id?.let(c::fighter)?.takeIf { pictureOf(it) != null }
        return pictured(c.attack?.attackerId) ?: pictured(c.attack?.targetId) ?: pictured(c.current?.id)
    }

    /** Picture keys the Table screen may ask for right now: the pictures of creatures in the fight, and the map or scenery shown. */
    fun picturesInPlay(): Set<String> =
        combat?.fighters.orEmpty().mapNotNull { pictureOf(it) }.toSet() + listOfNotNull(tableShow.tableKey, tableShow.overlay)

    /** Notices for one hero after a given number: the "While you were away" list. */
    fun noticesSince(heroId: String, afterNumber: Long = 0): List<Notice> =
        noticeList.filter { it.heroId == heroId && it.number > afterNumber }

    private fun heroOrFail(id: String) = heroesById[id] ?: error("No hero with the id $id.")

    private fun takeRequest(id: Long) = requestsById.remove(id) ?: error("No request is waiting with number $id.")

    private fun notify(heroId: String, text: String) {
        noticeList += Notice(nextNotice++, heroId, text)
    }
}
