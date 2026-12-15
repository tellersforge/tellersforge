package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import org.tellersforge.screen.ai.ContextMapMarkdown
import org.tellersforge.screen.ai.MapInset

/** Close-ups sit on the bigger map at true scale (Danny, 2026-12-15). */
class MapScaleTest {
    @Test
    fun aScaleBarGivesTheMilesAMapCovers() {
        // 1600 wide, a 200-unit bar for 50 yards: 400 yards across.
        val svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200">
            <rect x="0" y="0" width="1600" height="1200" fill="#eee"/>
            <line x1="1300" y1="1150" x2="1500" y2="1150" stroke="#000" stroke-width="4"/>
            <text x="1400" y="1135" text-anchor="middle">about 50 yards</text>
        </svg>"""
        assertEquals(1600f to 1200f, MapScale.size(svg))
        assertEquals(400f / 1760f, assertNotNull(MapScale.widthMiles(svg)), 0.0001f)
        // A path bar and feet work too.
        val path = """<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800"><path d="M 100 760 h 250" stroke="#000"/><text x="225" y="745">100 ft</text></svg>"""
        assertEquals(400f / 5280f, assertNotNull(MapScale.widthMiles(path)), 0.0001f)
        assertNull(MapScale.widthMiles("""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text x="1" y="1">Sunburn</text></svg>"""))
    }

    @Test
    fun aCloseUpShrinksToItsTrueSizeAroundItsCentre() {
        // A 400-yard close-up in a 2.4% box on a 225-mile map: about 0.1% wide, same centre.
        val box = MapInset("Lodge", "Region", 0.30f, 0.40f, 0.024f, 0.014f)
        val t = MapScale.trueBox(box, 225f, 3299f / 2550f, 400f / 1760f, 1200f / 1600f)
        assertEquals(0.00101f, t.w, 0.00002f)
        assertEquals(0.312f, t.x + t.w / 2, 0.0001f)
        assertEquals(0.407f, t.y + t.h / 2, 0.0001f)
        assertEquals(t.w * 0.75f / (3299f / 2550f), t.h, 0.00001f)
        // Never bigger than prep's box, and unchanged without a scale.
        assertEquals(box, MapScale.trueBox(box, 1f, 1f, 5f, 1f))
        assertEquals(box, MapScale.trueBox(box, 0f, 1f, 0.2f, 1f))
    }

    @Test
    fun aCloseUpCanSayHowMuchGroundItShows() {
        val md = "# Context map: X\n\n## Close-up maps\n\n### Test town map\n- **On:** Test region map @ 20, 50, 10, 8\n- **Size:** 400 x 300 yards\n"
        val inset = ContextMapMarkdown.read(md, StoryZip.bundled("eggs-over-sunburn")!!.pack).insets.single()
        assertEquals(400f / 1760f, inset.widthMiles, 0.0001f)
    }
}
