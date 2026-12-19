package org.tellersforge.screen.host

import java.io.File
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.Json
import org.tellersforge.screen.connect.SheetReply
import org.tellersforge.screen.game.Change
import org.tellersforge.screen.game.Combat
import org.tellersforge.screen.game.Condition
import org.tellersforge.screen.game.Creature
import org.tellersforge.screen.game.Encounter
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.game.StoryPack
import org.tellersforge.screen.game.StoryPicture
import org.tellersforge.screen.game.Game
import org.tellersforge.screen.game.GameSave
import org.tellersforge.screen.game.Hero
import org.tellersforge.screen.game.Item
import org.tellersforge.screen.game.MapPick
import org.tellersforge.screen.game.MapSpot
import org.tellersforge.screen.game.MapState
import org.tellersforge.screen.game.Request
import org.tellersforge.screen.game.Stat
import org.tellersforge.screen.game.TableShow

/**
 * The host's master copy of the game (the rule book from step 1), saved to
 * `game-state.json` after every change so nothing is lost if the computer
 * shuts down. Phones and the Story Guide's clicks both come through here,
 * one at a time.
 */
class HostTable(private val file: File, pack: StoryPack? = null) {
    companion object {
        const val MAX_REPAIR_PAGES = 30
    }

    private val json = Json { prettyPrint = true }
    private val game = Game(load()).also { g ->
        // A fighter without a picture takes its story creature's ("crab-mutant-2" is the story's "crab-mutant").
        g.storyPicture = { c ->
            this@HostTable.pack?.creatures?.firstOrNull { s -> s.id == c.id || (c.id.startsWith(s.id + "-") && c.id.removePrefix(s.id + "-").all(Char::isDigit)) }?.picture
        }
    }

    /** The story as opened, before this game's added maps. */
    private var basePack: StoryPack? = pack
    private val packState = MutableStateFlow(withAddedMaps(pack))

    /** The story open for this game (its encounters, creatures and heroes, and the maps added to the game), live for the host window. */
    val story: StateFlow<StoryPack?> = packState.asStateFlow()
    private val pack: StoryPack? get() = packState.value

    /** Switches to another story. Heroes and added maps stay as they are. */
    @Synchronized
    fun useStory(newPack: StoryPack) { basePack = newPack; packState.value = withAddedMaps(newPack); mendMapOverlay() }

    /** Where maps added to this game are kept: a "maps" folder beside the game's save. */
    val mapsFolder: File get() = File(file.absoluteFile.parentFile, "maps")

    /**
     * Adds a map picture to this game: copied into the game's maps folder and
     * offered everywhere the story's own maps are (map editor, AI prep). Returns its key.
     */
    @Synchronized
    fun addMap(picture: File, name: String, notes: List<String> = emptyList(), isMap: Boolean = true): String {
        require(picture.isFile) { "No picture at ${picture.path}." }
        // The same picture added again under the same name (say, prep after "Add a map"): keep the one there.
        game.addedMaps.firstOrNull { it.name.equals(name.trim(), true) }?.let { old ->
            val there = File(mapsFolder, old.key.removePrefix("game/"))
            if (there.isFile && there.length() == picture.length() && there.readBytes().contentEquals(picture.readBytes())) {
                if (old.notes != notes || old.isMap != isMap) {
                    changed { game.addedMaps = game.addedMaps.map { if (it == old) it.copy(notes = notes, isMap = isMap) else it } }
                    packState.value = withAddedMaps(basePack)
                }
                return old.key
            }
        }
        mapsFolder.mkdirs()
        val ext = picture.extension.lowercase().takeIf { it in setOf("png", "jpg", "jpeg", "webp", "gif", "svg") } ?: "jpg"
        val base = name.replace(Regex("[^A-Za-z0-9 ._-]"), "").trim().replace(' ', '-').ifEmpty { "map" }
        var target = File(mapsFolder, "$base.$ext")
        var n = 2
        while (target.exists()) target = File(mapsFolder, "$base-${n++}.$ext")
        picture.copyTo(target)
        val added = StoryPicture(name.trim().ifEmpty { base }, "game/${target.name}", notes, isMap)
        val replaced = game.addedMaps.filter { it.name.equals(added.name, true) }
        changed { game.addedMaps = (game.addedMaps - replaced.toSet()) + added }
        // A map added again under the same name replaces the old picture.
        replaced.forEach { File(mapsFolder, it.key.removePrefix("game/")).delete() }
        packState.value = withAddedMaps(basePack)
        return added.key
    }

    /**
     * Mends maps an older version saved as they came: a PDF kept under a picture's name,
     * which no screen can draw. Each page becomes a map of its own (up to [MAX_REPAIR_PAGES]).
     * Returns the names of the maps mended.
     */
    @Synchronized
    fun repairPdfMaps(): List<String> {
        val broken = game.addedMaps.filter { m ->
            val f = File(mapsFolder, m.key.removePrefix("game/"))
            f.isFile && f.inputStream().use { it.readNBytes(5) }.decodeToString() == "%PDF-"
        }
        broken.forEach { m ->
            val f = File(mapsFolder, m.key.removePrefix("game/"))
            val pdf = File(mapsFolder, f.nameWithoutExtension + ".pdf").also { if (!it.exists()) f.copyTo(it) }
            val added = runCatching {
                val count = MapIntake.pageCount(pdf)
                MapIntake.add(pdf, m.name, { (1..minOf(it, MAX_REPAIR_PAGES)).toList() }) { pic, name -> addMap(pic, name, m.notes, m.isMap) }
                    .also { if (it.isNotEmpty() && count > 1) changed { game.addedMaps = game.addedMaps.filterNot { a -> a.key == m.key } } }
            }.getOrNull()
            if (!added.isNullOrEmpty()) {
                // The old entry under the same name was replaced (one page) or taken out (several); the PDF copy stays beside them.
                if (f.exists() && game.addedMaps.none { it.key == m.key }) f.delete()
                // The editor, the Table and the map's hidden parts move to the first page.
                val first = added.first()
                val firstName = game.addedMaps.firstOrNull { it.key == first }?.name ?: m.name
                if (first != m.key) changed {
                    game.maps.remove(m.key)?.let { game.maps.putIfAbsent(first, it) }
                    if (game.mapEdit?.key == m.key) game.mapEdit = MapPick(first, firstName)
                    val t = game.tableShow
                    if (t.picture == m.key || t.mapId == m.key) {
                        game.tableShow = t.copy(picture = first, pictureName = firstName, mapId = if (t.mapId == m.key) first else t.mapId, mapVersion = t.mapVersion + 1)
                    }
                }
            }
        }
        packState.value = withAddedMaps(basePack)
        return broken.map { it.name }
    }

    private fun withAddedMaps(p: StoryPack?): StoryPack? = p?.copy(
        pictures = (game.addedMaps + p.pictures).distinctBy { it.name.lowercase() },
        creatures = p.creatures.map { c -> game.creaturePictures[c.name.lowercase()]?.let { c.copy(picture = it) } ?: c },
    )

    /** Pictures for the story's creatures (name → key), over the story's own; saved with the game. */
    @Synchronized
    fun setCreaturePictures(pictures: Map<String, String>) {
        if (pictures.isEmpty()) return
        changed { game.creaturePictures = game.creaturePictures + pictures.mapKeys { it.key.trim().lowercase() } }
        packState.value = withAddedMaps(basePack)
    }
    private val state = MutableStateFlow(game.save())

    /** Everything, live: the host window redraws when this changes. */
    val view: StateFlow<GameSave> = state.asStateFlow()

    /** Rule 1: the Story Guide's change applies at once; the player gets a notice. */
    @Synchronized
    fun storyGuideChange(heroId: String, change: Change) = changed { game.storyGuideChange(heroId, change) }

    /** Rule 2: a player's change waits for Approve or Decline. Throws if it makes no sense. */
    @Synchronized
    fun playerRequest(heroId: String, change: Change): Request = changed { game.playerRequest(heroId, change) }

    @Synchronized
    fun approve(requestId: Long) = changed { game.approve(requestId) }

    @Synchronized
    fun decline(requestId: Long) = changed { game.decline(requestId) }

    @Synchronized
    fun addHero(hero: Hero) = changed { game.addHero(hero) }

    @Synchronized
    fun removeHero(heroId: String) = changed { game.removeHero(heroId) }

    /** What one phone may see: only its own hero, its new notices, its waiting requests and its view of the fight. */
    /** Picture keys the Table screen may fetch now (creatures in the fight). */
    @Synchronized
    fun picturesInPlay(): Set<String> = game.picturesInPlay()

    @Synchronized
    fun tableFor(seatNumber: Int, gameName: String) = SheetReply(seatNumber = seatNumber, table = game.tableView(gameName), skin = skin())

    /** The game's look: the Story Guide's pick, else the story's Skin line, else plain black. */
    @Synchronized
    fun skin(): SkinId = game.skin ?: pack?.skin ?: SkinId.Plain

    /** What the Story Guide has put on the Table screen. */
    @Synchronized
    fun tableShow(): TableShow = game.tableShow

    // The Table preview: with "Preview first" on, the Story Guide's changes to the Table screen wait
    // as a draft, shown in the host's preview, until "Send to Table". Fights' turn order always goes at once.
    private val draftState = MutableStateFlow<TableShow?>(null)
    private val previewFirstState = MutableStateFlow(true)

    /** What the Story Guide has set up for the Table but not sent yet, or null when nothing waits. */
    val tableDraft: StateFlow<TableShow?> = draftState.asStateFlow()

    /** True: changes to the Table screen wait in the preview until sent. False: they go at once. */
    val previewFirst: StateFlow<Boolean> = previewFirstState.asStateFlow()

    @Synchronized
    fun setPreviewFirst(on: Boolean) {
        previewFirstState.value = on
        if (!on) sendTableDraft()
    }

    /** A change to the Table screen from the host: into the draft with "Preview first" on, else straight to the Table. */
    @Synchronized
    fun proposeTableShow(show: TableShow) {
        if (previewFirstState.value) draftState.value = show else setTableShow(show)
    }

    /** Puts [show] in the preview to wait for "Send to Table", whether "Preview first" is on or not (zoom and pan on the preview). */
    @Synchronized
    fun draftTableShow(show: TableShow) { draftState.value = show }

    /** What a Table change should start from: the draft if one waits, else what the Table shows. */
    @Synchronized
    fun tableShowOrDraft(): TableShow = draftState.value ?: game.tableShow

    /** Sends the waiting draft to the Table. */
    @Synchronized
    fun sendTableDraft() {
        val d = draftState.value ?: return
        draftState.value = null
        setTableShow(d)
    }

    /** Drops the waiting draft: the Table keeps what it shows. */
    @Synchronized
    fun discardTableDraft() { draftState.value = null }

    /** What the Table screen would show with [show] up, for the host's preview (the fight as it is now). */
    @Synchronized
    fun tablePreview(gameName: String, show: TableShow = tableShowOrDraft()) = game.tableView(gameName, show)

    /** The Story Guide puts a place, a situation or a picture on the Table screen (or clears it). Saved with the game. */
    @Synchronized
    fun setTableShow(show: TableShow) = changed {
        game.tableShow = show.withOverlaySlot().copy(
            place = show.place.trim().take(80), situation = show.situation.trim().take(400), pictureName = show.pictureName.trim().take(80),
            // A new number, so the Table fetches a map painted fresh rather than an old copy.
            mapVersion = maxOf(show.mapVersion, game.tableShow.mapVersion) + 1,
        )
    }

    // The map editor. Nothing here reaches the Table until the Story Guide sends it (or turns on Live).

    /** The map the Table sees now, or null when no map is on it. */
    @Synchronized
    fun tableMap(): MapState? = game.tableShow.tableMap

    /** Opens a map in the editor (its hidden parts are kept from last time). */
    @Synchronized
    fun editMap(pick: MapPick?) = changed { game.mapEdit = pick }

    /** Uncovers part of the map in the editor, moves the party marker, zooms, and so on. Saved with the game. */
    @Synchronized
    fun updateMapDraft(change: (MapState) -> MapState) = changed { game.updateMapDraft { m -> change(m).withShape(game.mapEdit?.id) } }

    /** A map's height / width by its id (0: not known), so the zoomed Table sees a screen-shaped part. Set by the app. */
    var mapShape: (String) -> Float = { 0f }
    private fun MapState.withShape(id: String?): MapState = if (id == null || shape > 0f) this else mapShape(id).takeIf { it > 0f }?.let { copy(shape = it) } ?: this

    /**
     * The AI helper moved the party to a scene with a spot on a story map: the party
     * marker follows on that map (a draft, like the Story Guide's own changes; with
     * Live on and that map on the Table, the Table follows too). With no map open in
     * the editor, that map opens there.
     */
    @Synchronized
    fun moveParty(mapName: String, x: Float, y: Float) = changed {
        val picture = pack?.pictures?.firstOrNull { it.name.equals(mapName, true) } ?: return@changed
        val pick = MapPick(picture.key, picture.name)
        if (game.mapEdit == null) game.mapEdit = pick
        // The party sees where it stands: on a fogged map, the area around the new spot is uncovered (Danny wants the
        // map to run itself; the Story Guide can still paint more by hand or cover it again).
        game.updateMap(picture.key) { m -> m.copy(marker = MapSpot(x, y)).let { if (it.fog) it.uncoverAround(x, y) else it } }
        // The map runs itself (Danny, 2026-12-10): the party's map goes up on the Table, unless a map is already
        // there and it is this one. Another map on the Table gives way, since the party has moved onto this one.
        if (game.tableShow.mapId != pick.id) { game.putMapOnTable(pick); keepDraftPicture() }
        else game.uncoverOnTable(x, y)
    }

    /**
     * The party moved to a place marked on several maps (the book's map, its redraw, a page close-up...):
     * the marker moves on every one of them, so it is right whichever map is on the Table or open in the
     * map view (Danny's live test, 2026-12-11: it moved only on the first map listed). The Table keeps its
     * map when the place is on it; otherwise the map open in the map view goes up, else the first one.
     */
    @Synchronized
    fun moveParty(spots: List<Triple<String, Float, Float>>) = changed {
        val found = spots.mapNotNull { (name, x, y) -> pack?.pictures?.firstOrNull { it.name.equals(name, true) }?.let { Triple(it, x, y) } }
        if (found.isEmpty()) return@changed
        found.forEach { (picture, x, y) -> game.updateMap(picture.key) { m -> m.copy(marker = MapSpot(x, y)).let { if (it.fog) it.uncoverAround(x, y) else it } } }
        val onTable = found.firstOrNull { it.first.key == game.tableShow.mapId }
        if (onTable != null) { game.uncoverOnTable(onTable.second, onTable.third); return@changed }
        // Book or attached maps come before the AI's redraws, which may not line up (Danny, 2026-12-11).
        val (picture, _, _) = found.firstOrNull { it.first.key == game.mapEdit?.id }
            ?: found.firstOrNull { !it.first.name.trimEnd().endsWith("(drawn)", true) } ?: found.first()
        val pick = MapPick(picture.key, picture.name)
        if (game.mapEdit == null || found.none { it.first.key == game.mapEdit?.id }) game.mapEdit = pick
        game.putMapOnTable(pick); keepDraftPicture()
    }

    /**
     * Puts a map on the Table as a map (never as a picture over it), and opens it in the
     * map view. Choosing a map anywhere means "show this map" (Danny, 2026-12-11).
     */
    @Synchronized
    fun showMap(pick: MapPick) = changed {
        game.mapEdit = pick
        val key = if (pick.file.isEmpty()) pick.key else Pictures.shownKey(java.io.File(pick.file), System.currentTimeMillis())
        game.putMapOnTable(pick, key)
        keepDraftPicture()
    }

    /**
     * "Show this hero on the map" in one click (Danny, 2026-12-11): with no map on the
     * Table, the party's map goes up (the one open in the map view, else the story's
     * first map); with no party marker on it, [markScene] puts the party at the AI
     * helper's scene, else the marker goes in the middle of the map. Returns a note for
     * the Story Guide when something was guessed, or null.
     */
    @Synchronized
    fun pointOut(heroId: String, markScene: () -> Boolean): String? {
        var note: String? = null
        if (game.tableShow.tableMap == null) {
            val pick = game.mapEdit ?: pack?.pictures?.firstOrNull { it.isMap }?.let { MapPick(it.key, it.name) }
                ?: return "This game has no map yet: add one with Contents > Maps > Add a map to this game."
            showMap(pick)
        }
        if (game.tableShow.tableMap?.marker == null && !runCatching(markScene).getOrDefault(false)) {
            val id = game.tableShow.mapId
            changed {
                if (game.mapEdit?.id != id) game.tableShow.let { t -> game.mapEdit = MapPick(t.picture ?: id, t.pictureName, t.pictureFile) }
                game.updateMap(id) { it.copy(marker = MapSpot(0.5f, 0.5f)).let { m -> if (m.fog) m.uncoverAround(0.5f, 0.5f) else m } }
                game.uncoverOnTable(0.5f, 0.5f)
            }
            note = "The party had no spot on the map yet, so it's in the middle for now. In the Map panel, pick \"Party marker\" and click where they are."
        }
        pickHero(heroId)
        return note
    }

    /** An old save showing a map as a picture over the Table: it becomes the map itself. */
    @Synchronized
    fun mendMapOverlay() {
        val t = game.tableShow
        val map = pack?.pictures?.firstOrNull { it.isMap && it.key == t.overlay } ?: return
        changed { game.tableShow = t.copy(overlay = null, overlayName = "", overlayFile = "") }
        if (t.mapId != map.key) showMap(MapPick(map.key, map.name))
    }

    /** Turns Live on or off: on, every editor change goes to the Table at once while that map is on it. */
    @Synchronized
    fun setMapLive(live: Boolean) = changed {
        game.mapLive = live
        if (live && game.editingTableMap()) game.updateMapDraft { it }
    }

    /** Sends the map in the editor to the Table, as it is now. */
    @Synchronized
    fun showMapOnTable() = changed {
        val pick = game.mapEdit ?: return@changed
        val key = if (pick.file.isEmpty()) pick.key else Pictures.shownKey(java.io.File(pick.file), System.currentTimeMillis())
        game.updateMapDraft { it.withShape(pick.id) }
        game.showMapOnTable(key)
        keepDraftPicture()
    }

    /** The map editor sent or took off a map: a waiting draft follows it, so sending the draft later doesn't undo that. */
    private fun keepDraftPicture() {
        val t = game.tableShow
        draftState.value = draftState.value?.copy(picture = t.picture, pictureName = t.pictureName, pictureFile = t.pictureFile, tableMap = t.tableMap, mapId = t.mapId, mapVersion = t.mapVersion, overlay = t.overlay, overlayName = t.overlayName, overlayFile = t.overlayFile)
    }

    /** Takes the map off the Table. */
    @Synchronized
    fun takeMapOffTable() = changed { game.takeMapOffTable(); keepDraftPicture() }

    private val pickedState = MutableStateFlow<String?>(null)
    /** The hero the Story Guide points out on the Table's map (their dot lights up with their name). */
    val pickedHero: StateFlow<String?> = pickedState.asStateFlow()

    /** Points out [heroId] on the Table's map, or nobody. Not saved: it's for the moment. */
    @Synchronized
    fun pickHero(heroId: String?) {
        game.pickedHero = heroId?.takeIf { game.hero(it) != null }
        pickedState.value = game.pickedHero
    }

    /** The AI helper's scene changed: a place typed on the Table gives way to the scene's name. */
    @Synchronized
    fun sceneChanged() = changed {
        game.sceneChanged()
        draftState.value = draftState.value?.copy(place = "")
    }

    /** Where the party is comes from the AI helper's scene, when it has one. */
    fun followScene(name: () -> String?) { game.sceneName = name }

    /** Finds a place by name on the story's maps (the AI's context map knows where its scenes are): map name and spot. */
    private var placeSpots: (String) -> List<Pair<String, MapSpot>> = { emptyList() }

    /** Where places are on the maps comes from the AI helper's context map. */
    fun followPlaces(find: (String) -> List<Pair<String, MapSpot>>) { placeSpots = find }

    /**
     * Where a hero is; blank (or the party's place) is with the party again. A place the
     * context map puts on a map gives the hero their own dot there (typed by the Story
     * Guide or from an AI card alike).
     */
    @Synchronized
    fun setHeroLocation(heroId: String, location: String) = changed {
        // A place marked on several maps: the hero's dot goes on the map the Table shows, if the place is on it,
        // else the one open in the map view, else a book map before the AI's redraws (Danny, 2026-12-11: accepted
        // moves didn't show, since the dot went on another map than the one on screen).
        val spots = location.trim().takeIf { it.isNotEmpty() }?.let { runCatching { placeSpots(it) }.getOrNull() }.orEmpty()
            .mapNotNull { (name, spot) -> pack?.pictures?.firstOrNull { it.name.equals(name, true) }?.let { Triple(it.key, it.name, spot) } }
        val pick = spots.firstOrNull { it.first == game.tableShow.mapId } ?: spots.firstOrNull { it.first == game.mapEdit?.id }
            ?: spots.firstOrNull { !it.second.trimEnd().endsWith("(drawn)", true) } ?: spots.firstOrNull()
        game.setHeroLocation(heroId, location, pick?.third, pick?.first.orEmpty())
        pick?.let { (id, _, spot) -> uncoverForHero(id, spot) }
    }

    /**
     * The Story Guide puts a hero somewhere on the map in the Map panel ("Move a hero").
     * [place] is the scene there, if any; else the hero keeps their place's name, or is
     * simply away from the party. The fog opens around them, as for the party.
     */
    @Synchronized
    fun placeHero(heroId: String, x: Float, y: Float, place: String?) = changed {
        val pick = game.mapEdit ?: return@changed
        val hero = game.hero(heroId) ?: return@changed
        val name = place ?: hero.location.ifBlank { "Away from the party" }
        game.setHeroLocation(heroId, name, MapSpot(x, y), pick.id, apart = true)
        uncoverForHero(pick.id, MapSpot(x, y))
    }

    /** The Story Guide dropped the party on the map that is on the Table: that patch opens there too, even with Live off. */
    @Synchronized
    fun uncoverPartyOnTable(x: Float, y: Float) = changed {
        if (game.tableShow.mapId == game.mapEdit?.id) game.uncoverOnTable(x, y)
    }

    /** A hero apart from the party opens the fog around them on that map (and on the Table, if it is up there). */
    private fun uncoverForHero(mapId: String, at: MapSpot) {
        if (game.maps[mapId]?.fog == false) return
        game.updateMap(mapId) { it.uncoverAround(at.x, at.y) }
        if (game.tableShow.mapId == mapId) game.uncoverOnTable(at.x, at.y)
    }

    /** Moves a hero to another proximity group (and their fighter, in a fight). */
    @Synchronized
    fun setHeroGroup(heroId: String, group: Int) = changed { game.setHeroGroup(heroId, group) }

    @Synchronized
    fun nearby(heroId: String) = game.nearby(heroId)

    /** The Story Guide picks a skin for this game (null goes back to the story's own). Saved with the game. */
    @Synchronized
    fun setSkin(id: SkinId?) = changed { game.skin = id }

    @Synchronized
    fun sheetFor(seatNumber: Int, heroId: String?, afterNotice: Long, seatId: String = "") = SheetReply(
        seatNumber = seatNumber,
        hero = heroId?.let(game::hero),
        notices = heroId?.let { game.noticesSince(it, afterNotice) }.orEmpty(),
        waiting = heroId?.let(game::requestsFor).orEmpty(),
        battle = heroId?.let(game::battleViewFor),
        startingHero = if (heroId == null && seatId.isNotEmpty()) game.startingHeroFor(seatId)?.hero?.name else null,
        skin = skin(),
    )

    // New heroes typed in on a phone: they wait for the Story Guide.

    @Synchronized
    fun submitStartingHero(hero: Hero, seatId: String) = changed { game.submitStartingHero(hero, seatId) }

    /** Accepts a new hero. Returns it with the seat that sent it, so the host can give that seat the hero. */
    @Synchronized
    fun acceptStartingHero(id: Long): Pair<Hero, String> = changed {
        val seatId = game.startingHeroes.first { it.id == id }.seatId
        game.acceptStartingHero(id) to seatId
    }

    @Synchronized
    fun declineStartingHero(id: Long) = changed { game.declineStartingHero(id) }

    // Combat. Every change is saved at once, like everything else.

    /** Starts a fight with every hero and the sample creatures. */
    @Synchronized
    fun startSampleFight() = changed { game.startCombat(game.heroes.map { it.id }, sampleCreatures()) }

    /** Starts one of the story pack's encounters with every hero. */
    @Synchronized
    fun startEncounter(encounterId: String) =
        changed { game.startCombat(game.heroes.map { it.id }, (pack ?: error("No story pack loaded.")).creaturesFor(encounterId)) }

    @Synchronized
    fun endFight() = changed { game.endCombat() }

    @Synchronized
    fun nextTurn(): List<Condition> = changed { game.nextTurn() }

    @Synchronized
    fun updateFight(change: (Combat) -> Combat) = changed { game.updateCombat(change) }

    /** A creature joins the fight (or starts one with every hero), such as one picked from the wiki Bestiary. */
    @Synchronized
    fun addCreature(creature: Creature) = changed { game.addCreatureToFight(creature) }

    /**
     * A fight with these creatures (an accepted AI or travel card). With no fight
     * going on, it starts one with every hero; otherwise they join the fight.
     */
    @Synchronized
    fun fightCreatures(creatures: List<Creature>) = changed {
        require(creatures.isNotEmpty()) { "No creatures to fight." }
        if (game.combat == null) game.startCombat(game.heroes.map { it.id }, creatures)
        else creatures.forEach(game::addCreatureToFight)
    }

    /** The open story's creatures for one encounter, or for a list of creature ids and counts. */
    fun storyCreatures(encounterId: String = "", counts: Map<String, Int> = emptyMap()): List<Creature> {
        val p = pack ?: error("No story is open.")
        return if (encounterId.isNotEmpty()) p.creaturesFor(encounterId) else p.creaturesFrom(counts)
    }

    @Synchronized
    fun addCondition(fighterId: String, name: String, rounds: Int) = changed { game.addCondition(fighterId, name, rounds) }

    /** Made-up creatures for testing, until encounters come from the game data. */
    private fun sampleCreatures() = listOf(
        Creature(
            "ember-brute", "Ember Brute",
            listOf(Stat("Life", 18, 18), Stat("Attack", 12, 12), Stat("Parry", 8, 8), Stat("Dodge", 7, 7), Stat("Armour", 2, 2), Stat("Courage", 9, 9)),
            "Damage 1d6+2. Big, slow, smoulders when angry.",
        ),
        Creature(
            "ash-rat-1", "Ash Rat",
            listOf(Stat("Life", 4, 4), Stat("Attack", 9, 9), Stat("Parry", 5, 5), Stat("Dodge", 9, 9), Stat("Armour", 0, 0), Stat("Courage", 7, 7)),
            "Damage 1d4. Bites, then runs.",
        ),
        Creature(
            "ash-rat-2", "Ash Rat 2",
            listOf(Stat("Life", 4, 4), Stat("Attack", 9, 9), Stat("Parry", 5, 5), Stat("Dodge", 9, 9), Stat("Armour", 0, 0), Stat("Courage", 7, 7)),
            "Damage 1d4. Bites, then runs.",
        ),
    )

    /** The story pack's encounters, for the "Start a fight" buttons. */
    val encounters: List<Encounter> get() = pack?.encounters.orEmpty()

    /** Adds the story's heroes that aren't in the game yet. Returns how many were added. */
    @Synchronized
    fun addStoryHeroes(): Int {
        val missing = pack?.heroesMissingFrom(game.heroes).orEmpty()
        if (missing.isNotEmpty()) changed { missing.forEach(game::addHero) }
        return missing.size
    }

    /** Adds the story pack's heroes (or two made-up ones) to an empty game, so there is something to test with. */
    @Synchronized
    fun addSampleHeroesIfEmpty() {
        if (game.heroes.isNotEmpty()) return
        val p = pack
        if (p != null && p.heroes.isNotEmpty()) {
            changed { p.heroes.forEach(game::addHero) }
            return
        }
        changed {
            game.addHero(
                Hero(
                    id = "captain-sweatpants",
                    name = "Captain Sweatpants",
                    stats = listOf(
                        Stat("Life", 8, 8), Stat("Attack", 13, 13), Stat("Parry", 10, 10),
                        Stat("Dodge", 8, 8), Stat("Armour", 2, 2), Stat("Courage", 13, 13),
                    ),
                    items = listOf(
                        Item("Healing Draught", 2, "Restores 1d6 Life."), Item("Cutlass", 1, "1d6+2. Blades."),
                        Item("Rope, 15 m", 1), Item("Lantern", 1, "Oil for 2 nights."), Item("Silver coins", 34),
                    ),
                ),
            )
            game.addHero(
                Hero(
                    id = "bill",
                    name = "Bill",
                    stats = listOf(
                        Stat("Life", 7, 7), Stat("Attack", 11, 11), Stat("Parry", 8, 8),
                        Stat("Dodge", 9, 9), Stat("Armour", 1, 1), Stat("Courage", 10, 10),
                    ),
                    items = listOf(Item("Short bow", 1, "1d6. Bows."), Item("Arrows", 20), Item("Bread", 3)),
                ),
            )
        }
    }

    private fun <T> changed(action: () -> T): T {
        val result = action()
        val save = game.save()
        write(save)
        state.value = save
        return result
    }

    private fun write(save: GameSave) {
        file.parentFile?.mkdirs()
        val temp = File(file.path + ".tmp")
        temp.writeText(json.encodeToString(GameSave.serializer(), save))
        if (!temp.renameTo(file)) {
            file.delete()
            check(temp.renameTo(file)) { "Couldn't save ${file.path}." }
        }
    }

    private fun load(): GameSave =
        if (!file.isFile) GameSave()
        else runCatching { json.decodeFromString(GameSave.serializer(), file.readText()) }.getOrDefault(GameSave())
}
