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
data class StartingHero(val id: Long, val hero: Hero)

/** Everything the rule book holds, in a form that can be saved to a file and loaded again. */
@Serializable
data class GameSave(
    val heroes: List<Hero> = emptyList(),
    val requests: List<Request> = emptyList(),
    val startingHeroes: List<StartingHero> = emptyList(),
    val notices: List<Notice> = emptyList(),
    val nextId: Long = 1,
    val nextNotice: Long = 1,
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

    /** A copy of everything, ready to save. */
    fun save(): GameSave = GameSave(heroes, requests, startingHeroes, noticeList.toList(), nextId, nextNotice)

    /** The requests one hero's player is still waiting on. */
    fun requestsFor(heroId: String): List<Request> = requestsById.values.filter { it.heroId == heroId }

    val heroes: List<Hero> get() = heroesById.values.toList()
    val requests: List<Request> get() = requestsById.values.toList()
    val startingHeroes: List<StartingHero> get() = startingById.values.toList()

    fun hero(id: String): Hero? = heroesById[id]

    /** The Story Guide adds a hero directly. */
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

    /** A player sends up the hero they typed in. It waits for the Story Guide. */
    fun submitStartingHero(hero: Hero): StartingHero {
        require(hero.id !in heroesById) { "There is already a hero with the id ${hero.id}." }
        val starting = StartingHero(nextId++, hero)
        startingById[starting.id] = starting
        return starting
    }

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

    /** Notices for one hero after a given number: the "While you were away" list. */
    fun noticesSince(heroId: String, afterNumber: Long = 0): List<Notice> =
        noticeList.filter { it.heroId == heroId && it.number > afterNumber }

    private fun heroOrFail(id: String) = heroesById[id] ?: error("No hero with the id $id.")

    private fun takeRequest(id: Long) = requestsById.remove(id) ?: error("No request is waiting with number $id.")

    private fun notify(heroId: String, text: String) {
        noticeList += Notice(nextNotice++, heroId, text)
    }
}
