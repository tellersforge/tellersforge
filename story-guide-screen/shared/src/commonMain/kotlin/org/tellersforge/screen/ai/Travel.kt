package org.tellersforge.screen.ai

import kotlin.random.Random

/**
 * Random encounters on the road. When the party travels from one scene to
 * another, the host rolls the road's chance. On a hit it picks one of the road's
 * encounter cards, which the Story Guide then accepts or declines.
 *
 * This is the one roll the app makes itself (the concept asks for it); every
 * other roll stays at the table.
 */
object Travel {
    data class Result(
        val route: Route?,
        /** The number rolled, 1 to the chance's "out of", or null when there was no road to roll for. */
        val rolled: Int?,
        val card: EncounterCard?,
    ) {
        /** Plain words for the session log, such as "Travelled to Geyser Basins (rolled 5, needed 2 or less on 1 to 6): no encounter". */
        fun describe(toName: String): String = when {
            route == null -> "Travelled to $toName"
            card == null -> "Travelled to $toName (rolled $rolled, needed ${route.chance.inN} or less on 1 to ${route.chance.outOf}): no encounter"
            else -> "Travelled to $toName (rolled $rolled, needed ${route.chance.inN} or less on 1 to ${route.chance.outOf}): ${card.name}"
        }
    }

    fun roll(map: ContextMap, fromId: String?, toId: String, random: Random = Random.Default): Result {
        val route = fromId?.let { map.route(it, toId) } ?: return Result(null, null, null)
        val rolled = random.nextInt(1, route.chance.outOf + 1)
        if (rolled > route.chance.inN) return Result(route, rolled, null)
        val cards = route.cards.mapNotNull(map::card)
        val card = if (cards.isEmpty()) null else cards[random.nextInt(cards.size)]
        return Result(route, rolled, card)
    }

    /** What accepting a travel card does: start its story encounter or its creatures, or just log it. */
    fun effectOf(card: EncounterCard): Effect = when {
        card.encounter.isNotEmpty() -> Effect(EffectKind.FIGHT, encounter = card.encounter)
        card.creatures.isNotEmpty() -> Effect(EffectKind.FIGHT, creatures = card.creatures)
        else -> Effect()
    }
}
