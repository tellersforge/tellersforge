package org.tellersforge.screen.host

import org.tellersforge.screen.ai.Feature
import org.tellersforge.screen.ai.MapPainter
import org.tellersforge.screen.ai.MapSheet
import org.tellersforge.screen.ai.MapStyle
import org.tellersforge.screen.game.SkinId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class MapPainterTest {
    private val sheetText = """
## Map sheet

### Sunburn Springs street level (new, 600 x 400 ft)
- **Pool (Grand Pool):** 40, 35; 60, 33; 63, 55; 45, 60; 37, 50
- **Deck:** 25, 20; 75, 18; 78, 75; 22, 78
- **Parking lot:** 2, 80; 30, 80; 30, 98; 2, 98
- **Rubble:** 80, 80; 98, 82; 96, 98; 82, 96
- **Tin roof:** 30, 22; 38, 22; 38, 28; 30, 28
- **Rusted roof:** 62, 62; 70, 62; 70, 70; 62, 70
- **Tarp:** 26, 60; 32, 60; 32, 66; 26, 66
- **Shingle roof:** 66, 22; 74, 22; 74, 30; 66, 30
- **Flat roof:** 44, 66; 54, 66; 54, 74; 44, 74
- **Building:** 26, 40; 33, 40; 33, 48; 26, 48
- **Collapsed building:** 84, 5; 95, 5; 95, 15; 84, 15
- **Burned-out building:** 5, 5; 15, 5; 15, 15; 5, 15
- **Main road:** 0, 90; 100, 90
- **Track:** 50, 78; 50, 100
- **Chain-link fence:** 1, 78; 31, 78
- **Barbed wire:** 79, 78; 99, 78
- **Sandbags:** 20, 18; 20, 10
- **Tyre wall:** 80, 20; 80, 10
- **Rail:** 0, 3; 100, 3
- **Power line:** 0, 7; 100, 7
- **Car wreck:** 10, 85; 15, 86; 22, 84
- **Truck wreck [add-truck1]:** 40, 92
- **Rusted bus:** 60, 92
- **Container:** 88, 88
- **Tent:** 85, 30; 90, 34
- **Lean-to:** 86, 45
- **Market stall:** 30, 32; 35, 34; 40, 30
- **Water tower:** 92, 60
- **Storage tank:** 95, 70
- **Crater:** 70, 5
- **Mud pot:** 10, 40
- **Geyser:** 12, 55
- **Dead tree:** 8, 65; 9, 70
- **Pine:** 15, 65
- **Toxic puddle:** 18, 92
- **Oil slick:** 25, 92
""".trimIndent()

    private fun sections() = sheetText.lines().fold(mutableMapOf<String, MutableList<String>>() to "") { (m, cur), l ->
        if (l.startsWith("## ")) { val k = l.removePrefix("## ").trim().lowercase(); m[k] = mutableListOf(); m to k } else { m[cur]?.add(l); m to cur }
    }.first

    @Test
    fun newMapHeadingsCarryTheirSize() {
        assertEquals("Camp" to (600f to 400f), MapSheet.heading("Camp (new, 600 x 400 ft)"))
        val (name, size) = MapSheet.heading("Camp (new, 100 x 50 m)")
        assertEquals("Camp", name); assertEquals(328f, size!!.first, 0.5f)
        assertEquals("Old map" to null, MapSheet.heading("Old map"))
    }

    @Test
    fun theNewTypesReadFromTheirLabels() {
        assertEquals(Feature.CAR, Feature.of("Car wreck"))
        assertEquals(Feature.TRUCK, Feature.of("Truck wreck [add-truck1]"))
        assertEquals(Feature.ROOF_RUST, Feature.of("Rusted roof"))
        assertEquals(Feature.FENCE, Feature.of("Chain-link fence"))
        assertEquals(Feature.LAKE, Feature.of("Pool (Grand Pool)"))
        assertEquals(Feature.WATER_TOWER, Feature.of("Water tower"))
        assertEquals(Feature.RUBBLE, Feature.of("Rubble"))
    }

    @Test
    fun aNewMapIsPaintedAsASharpVectorMapWithNoCirclesOrTiles() {
        val sheets = MapSheet.toPaint(sections())
        assertEquals(1, sheets.size)
        val sheet = sheets[0]
        assertEquals("Sunburn Springs street level", sheet.map)
        assertTrue(sheet.features.size >= 36, "features: ${sheet.features.size}")
        assertEquals("add-truck1", sheet.features.first { it.type == Feature.TRUCK }.addId)
        val svg = MapPainter.paint(sheet, MapStyle.WILDLANDS)
        System.getProperty("tf.paintOut")?.let { java.io.File(it).writeText(svg) }
        System.getProperty("tf.paintOut")?.let { java.io.File(it.replace(".svg", "-topo.svg")).writeText(MapPainter.paint(sheet, MapStyle.TOPO)) }
        assertFalse("<circle" in svg || "<ellipse" in svg || "<pattern" in svg)
        assertTrue("""<g class="tf-added" id="add-truck1">""" in svg)
        assertTrue(svg.length < 3_000_000, "size ${svg.length}")
        assertNotNull(VectorMap.read(svg.toByteArray(), 256), "the SVG must draw")
        // The same sheet always paints the same map, so it doesn't change between opens.
        assertEquals(svg, MapPainter.paint(sheet, MapStyle.WILDLANDS))
        // Approving: the Table leaves the addition out until then.
        assertFalse("add-truck1" in String(VectorMap.withoutAdded(svg.toByteArray(), emptyList())))
    }

    @Test
    fun theLookFollowsTheSkinsEra() {
        assertEquals(MapStyle.WILDLANDS, MapStyle.forSkin(SkinId.Wildlands))
        assertEquals(MapStyle.TOPO, MapStyle.forSkin(SkinId.Medieval))
        assertTrue("Car" in MapStyle.typeList(Feature.Shape.POINT))
    }
}
