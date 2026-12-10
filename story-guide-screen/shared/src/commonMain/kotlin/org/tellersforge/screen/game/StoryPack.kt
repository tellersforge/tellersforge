package org.tellersforge.screen.game

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Which edition of the rules a story uses. The app never rolls dice, so this
 * doesn't change any maths in the app today; it tells the Story Guide (and later
 * the AI helper and any check helpers) which scale the numbers are on.
 * The d100 rules aren't finished yet.
 */
@Serializable
enum class DiceSystem(val label: String) {
    @SerialName("d20") D20("d20"),
    @SerialName("d100") D100("d100");

    companion object {
        /** "d20", "D100", "d 100" → the system; null for anything else. */
        fun parse(text: String): DiceSystem? = when (text.lowercase().replace(" ", "")) {
            "d20" -> D20
            "d100", "d%" -> D100
            else -> null
        }
    }
}

/**
 * The app's look (skin), chosen per story on two axes: era x style. Every skin's
 * textures are painted in code (skins/ in the Teller's Forge project). [Plain] is
 * the original black screen with thin grey frames.
 */
@Serializable
enum class SkinId(val label: String, val era: String) {
    @SerialName("plain") Plain("Plain black", "any"),
    @SerialName("tavern-table") TavernTable("Tavern Table", "fantasy"),
    @SerialName("wildlands") Wildlands("Wildlands", "post-apocalyptic"),
    @SerialName("deep-hauler") DeepHauler("Deep Hauler", "far-future sci-fi"),

    // Painted by the skins' own JavaScript (skins/<id>/ in the Teller's Forge project) where the
    // app can run it (the host app and the browser page); elsewhere they show as Plain.
    // In the order of skins/README.md. Made by tools/skins/gen_looks.py.
    @SerialName("imperial") Imperial("Georgian Study", "18th century (1700s England, Roman touches)"),
    @SerialName("cabin") Cabin("Captain's Cabin", "18th century, tropical pirates (from Georgian Study)"),
    @SerialName("trading") Trading("Trading Post", "18th century, colonial Boston (from Georgian Study)"),
    @SerialName("baroque") Baroque("Baroque Court", "18th century, Central Europe (from Georgian Study)"),
    @SerialName("medieval") Medieval("Medieval Hall", "Middle Ages"),
    @SerialName("office") Office("Investigator's Office", "1920s (cosmic horror)"),
    @SerialName("gothic") Gothic("Gothic Haven", "Modern day (gothic horror)"),
    @SerialName("starliner") Starliner("Star Liner", "far future (space opera, galactic empire)"),
    @SerialName("cathedral") Cathedral("Cathedral Ship", "far future (grimdark future fantasy)"),
    @SerialName("neon") Neon("Neon Alley", "near future (cyberpunk)"),
    @SerialName("border") Border("Border Town", "1870s frontier (Western)"),
    @SerialName("steam") Steam("Inventor's Workshop", "Victorian steampunk"),
    @SerialName("manor") Manor("Gothic Manor", "1880s (Victorian gothic horror)"),
    @SerialName("roman") Roman("Roman Villa", "Early Roman Empire"),
    @SerialName("egypt") Egypt("Scribe's Hall", "Ancient Egypt (New Kingdom Thebes)"),
    @SerialName("wa") Wa("Tea House", "Edo-period Japan"),
    @SerialName("hold") Hold("Warlord's Hold", "Bronze-age barbaric fantasy"),
    @SerialName("dune") Dune("Desert Refuge", "Desert-planet science fiction"),
    @SerialName("greek") Greek("Philosopher's Stoa", "Classical Athens"),
    @SerialName("verne") Verne("Deep Sea Salon", "Pulp sci-fi (1870s submarine)"),
    @SerialName("persia") Persia("Garden Pavilion", "Safavid Persia"),
    @SerialName("china") China("Scholar's Studio", "Song China"),
    @SerialName("thai") Thai("Teak House", "Ayutthaya Siam"),
    @SerialName("india") India("Haveli Court", "Mughal-era Rajasthan"),
    @SerialName("israel") Israel("Hill Country House", "Iron Age Israel (everyday life only)"),
    @SerialName("iceage") Iceage("Mammoth Camp", "Ice Age"),
    @SerialName("jungle") Jungle("Rainforest Shelter", "Stone-age rainforest"),
    @SerialName("coast") Coast("Shell Beach Camp", "Stone-age tropical coast"),
    @SerialName("sands") Sands("Ochre Cliff Camp", "Stone-age desert"),
    @SerialName("arctic") Arctic("Snow House", "Stone-age far north"),
    @SerialName("victorian") Victorian("Victorian Parlour", "Genteel Victorian front parlour of the 1870s (not gothic)"),
    @SerialName("florence") Florence("Florentine Studio", "Scholar-merchant's studio in a Florentine palazzo, about 1480"),
    @SerialName("antwerp") Antwerp("Counting House", "Merchant's counting house in Antwerp, about 1530"),
    @SerialName("baghdad") Baghdad("House of Learning", "Scholar's room in Abbasid Baghdad, about 830"),
    @SerialName("sahel") Sahel("Salt Road House", "Trading house on the Saharan salt and gold road, about 1340"),
    @SerialName("zimbabwe") Zimbabwe("Stone Enclosure", "Royal stone enclosure in southern Africa, about 1350"),
    @SerialName("maya") Maya("Jungle Palace", "Palace court in a Classic Maya city, about 750"),
    @SerialName("inca") Inca("Mountain Hall", "Hall in an Andean mountain capital, about 1500"),
    @SerialName("cliff") Cliff("Cliff Dwelling", "Room in a canyon-wall cliff village, about 1250"),
    @SerialName("cedar") Cedar("Cedar Plank House", "Cedar plank big-house on the Pacific Northwest coast"),
    @SerialName("longhouse") Longhouse("Woodland Longhouse", "Bark longhouse of the Eastern Woodlands"),
    @SerialName("castle") Castle("Mountain Castle", "Guest chamber in a lonely mountain castle, about 1890"),
    @SerialName("lab") Lab("Galvanic Laboratory", "Tower laboratory of an obsessed electrical experimenter"),
    @SerialName("wonder") Wonder("Topsy-Turvy Parlour", "Dreamlike Victorian parlour where nothing sits quite straight"),
    @SerialName("bunker") Bunker("Resistance Bunker", "Buried command bunker of the human resistance"),
    @SerialName("diner") Diner("Rocket Diner", "Retro atomic-age diner on a far-future space lane"),
    @SerialName("forge") Forge("Underworld Forge", "Forge hall deep in a dark lord's underworld"),
    @SerialName("camp") Camp("Lakeside Camp Cabin", "Counsellors' cabin at a lakeside summer camp, the night things go wrong"),
    @SerialName("loft") Loft("City Loft", "Converted warehouse loft in a big modern city"),
    @SerialName("tech") Tech("Research Lab", "Clean near-future research lab"),
    @SerialName("farm") Farm("Farmhouse Kitchen", "Modern country farmhouse kitchen"),
    @SerialName("subway") Subway("Subway Station", "Old city subway station");

    /** True for the skins painted by their JavaScript (the folder name is the id); false for Plain and the three painted in Kotlin. */
    val js: Boolean get() = ordinal > DeepHauler.ordinal

    /** The skin's folder in skins/ (and its id in the app's skin catalogue). */
    val folder: String get() = when (this) { Plain -> "plain"; TavernTable -> "tavern-table"; Wildlands -> "wildlands"; DeepHauler -> "hauler"; else -> name.lowercase() }

    /** The skin before this one, for the Story Guide's "‹" button. */
    fun previous(): SkinId = entries[(ordinal - 1 + entries.size) % entries.size]

    /** The next skin, for the Story Guide's "Skin ›" button. */
    fun next(): SkinId = entries[(ordinal + 1) % entries.size]

    companion object {
        /** "Tavern Table", "tavern-table", "wildlands", "Deep Hauler", "plain" → the skin; null for anything else. */
        fun parse(text: String): SkinId? {
            val k = text.lowercase().replace(Regex("[^a-z]+"), "")
            return entries.firstOrNull { it.label.lowercase().replace(Regex("[^a-z]+"), "") == k || it.name.lowercase() == k }
                ?: when (k) { "plain", "black", "none" -> Plain; "tavern" -> TavernTable; "hauler" -> DeepHauler; else -> null }
        }
    }
}

/** A map or scenery picture in a story, for the Table screen. [key] is "story/<path in the zip>". */
@Serializable
data class StoryPicture(
    val name: String,
    val key: String,
    /** The AI's notes on a map it drew: what the Story Guide should check or improve. */
    val notes: List<String> = emptyList(),
    /** False for a scenery picture (one the book shows, not a map): kept out of the map editor's list. */
    val isMap: Boolean = true,
)

/**
 * A ready-made fight from a story: which creatures, how many, and where.
 * [creatures] maps a creature id from the pack to how many of them appear.
 */
@Serializable
data class Encounter(val id: String, val name: String, val place: String = "", val creatures: Map<String, Int>, val notes: String = "")

/**
 * A story's game data for the app: heroes, creatures and encounters, with the
 * story's own licence and credits kept beside it (the hard division rule).
 *
 * This is a simple test format. How stories really get into the app is still
 * open and is settled in Milestone 3.
 */
@Serializable
data class StoryPack(
    val name: String,
    val licence: String,
    val credits: String,
    val heroes: List<Hero> = emptyList(),
    val creatures: List<Creature> = emptyList(),
    val encounters: List<Encounter> = emptyList(),
    val dice: DiceSystem = DiceSystem.D20,
    /** The look the story asks for (its brief's Skin line); the Story Guide can switch it in the app. */
    val skin: SkinId = SkinId.Plain,
    /** Maps and scenery the Story Guide can put on the Table screen (## Pictures, plus encounter pictures). */
    val pictures: List<StoryPicture> = emptyList(),
) {
    fun creature(id: String) = creatures.firstOrNull { it.id == id }

    /**
     * The story's heroes that a game doesn't have yet. A hero counts as already
     * there when the id or the name matches (ignoring case and a leading "The"),
     * so a save made before ids changed never gets a second copy.
     */
    fun heroesMissingFrom(existing: List<Hero>): List<Hero> = heroes.filter { h ->
        existing.none { e -> e.id == h.id || sameName(e.name, h.name) || sameName(e.id, h.id) }
    }

    private fun sameName(a: String, b: String): Boolean {
        fun key(x: String) = x.lowercase().replace(Regex("[^a-z0-9]+"), " ").trim().removePrefix("the ").trim()
        return key(a) == key(b)
    }

    /** The creatures of one encounter, numbered when there is more than one of a kind ("Pit Dog 2"). */
    fun creaturesFor(encounterId: String): List<Creature> {
        val encounter = encounters.firstOrNull { it.id == encounterId } ?: error("No encounter $encounterId.")
        return creaturesFrom(encounter.creatures, "Encounter ${encounter.name}")
    }

    /** Creatures by id and count, numbered when there is more than one of a kind ("Pit Dog 2"). */
    fun creaturesFrom(counts: Map<String, Int>, label: String = "The list"): List<Creature> =
        counts.flatMap { (id, count) ->
            val base = creature(id) ?: error("$label names a creature $id that isn't in the pack.")
            List(count) { i -> if (count == 1) base else base.copy(id = "${base.id}-${i + 1}", name = "${base.name} ${i + 1}") }
        }
}
