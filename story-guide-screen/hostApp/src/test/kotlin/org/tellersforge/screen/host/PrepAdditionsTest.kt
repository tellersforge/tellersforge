package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.Prompts

/** The big AI's additions stay off the Table until approved; settings come with a world brief (Danny, 2026-12-11). */
class PrepAdditionsTest {
    @Test
    fun additionsAreReadForReview() {
        val md = """
            # Context map: X

            ## Additions to review

            ### A tin shed by the road
            - **Tier:** 3
            - **Map:** Town map @ 40, 55
            - **Why:** a place for a random find
            - **SVG id:** add-tin-shed

            ### The bathhouse the text mentions
            - **Tier:** 2 (needed by the story)
            - **Map:** Town map @ 10, 20
            - **Why:** page 12 sets a scene there
        """.trimIndent()
        val adds = ContextMapMarkdown.read(md).additions
        assertEquals(2, adds.size)
        assertEquals("add-tin-shed", adds[0].id)
        assertEquals(3, adds[0].tier)
        assertEquals(0.4f, adds[0].x)
        assertEquals(2, adds[1].tier)
        assertTrue(adds[1].id.startsWith("add-"))
    }

    @Test
    fun unapprovedAdditionsAreLeftOutOfTheTablesMap() {
        val svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/>""" +
            """<g class="tf-added" id="add-shed"><rect x="1" y="1" width="2" height="2"/></g>""" +
            """<g id="add-well" class="tf-added"><circle cx="5" cy="5" r="1"/></g></svg>"""
        val none = VectorMap.withoutAdded(svg.encodeToByteArray(), emptyList()).decodeToString()
        assertTrue("add-shed" !in none && "add-well" !in none && "<rect width" in none, none)
        val one = VectorMap.withoutAdded(svg.encodeToByteArray(), listOf("add-well")).decodeToString()
        assertTrue("add-shed" !in one && "add-well" in one, one)
    }

    @Test
    fun theWildlandsBriefComesWithTheApp() {
        val briefs = WorldBrief.builtIn()
        val wild = briefs.firstOrNull { it.title == "Wildlands of Old America" }
        assertTrue(wild != null, briefs.map { it.title }.toString())
        // Textures live in the app (Danny, 2026-12-11): no texture file goes to the big AI any more.
        assertTrue(WorldBrief::class.java.getResource("/world-briefs/wildlands-of-old-america-textures.svg") == null)
    }

    @Test
    fun thePacketCarriesTheTiersTheLayoutRulesAndTheBrief() {
        val p = Prompts.bookPrep(listOf("Map"), listOf("book.pdf"), listOf("Plain"), worldBrief = "01 World brief - Wildlands of Old America.md")
        assertTrue("world brief" in p)
        assertTrue("tf-added" in p && "Additions to review" in p)
        assertTrue("radiating" in p)
    }

    @Test
    fun aRealPlaceLetsTheAiUseTheRealGroundOnlyWhenAsked() {
        val plain = Prompts.bookPrep(listOf("Map"), listOf("book.pdf"), listOf("Plain"))
        assertTrue("adapt a real place" !in plain)
        val real = Prompts.bookPrep(listOf("Map"), listOf("book.pdf"), listOf("Plain"), realPlace = "Yellowstone National Park")
        assertTrue("adapt a real place (Yellowstone National Park)" in real)
        assertTrue("don't have to follow the provided maps strictly" in real)
        val unnamed = Prompts.bookPrep(listOf("Map"), listOf("book.pdf"), listOf("Plain"), realPlace = "")
        assertTrue("adapt a real place." in unnamed)
    }

    @Test
    fun thePacketAsksForNewMapsByTypeNotDrawings() {
        val p = Prompts.bookPrep(listOf("Map"), listOf("book.pdf"), listOf("Plain"), worldBrief = "01 World brief - Wildlands of Old America.md")
        assertTrue("(new, <width> x <height> ft)" in p)
        assertTrue("Rusted roof" in p && "Parking" in p && "Bus" in p && "Fence" in p)
        assertTrue("[add-<short id>]" in p)
        assertTrue("tf-car" !in p && "map textures" !in p)
    }
}
