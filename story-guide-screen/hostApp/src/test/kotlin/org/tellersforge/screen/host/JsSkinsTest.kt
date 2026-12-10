package org.tellersforge.screen.host

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue
import org.tellersforge.screen.game.SkinId
import org.tellersforge.screen.host.skin.JsSkins
import org.tellersforge.screen.screens.SkinLooks

/** The skins painted by their own JavaScript: every one the picker offers can paint every part. */
class JsSkinsTest {
    private val jsSkins = SkinId.entries.filter { it.js }

    @Test
    fun everyJsSkinHasALookAndACatalogueEntry() {
        val cat = assertNotNull(JsSkins.catalogue(), "V8 didn't start")
        jsSkins.forEach {
            assertTrue(SkinLooks.all.containsKey(it.folder), "no colours and fonts for ${it.folder}")
            assertTrue(cat.contains("\"id\":\"${it.folder}\""), "${it.folder} is not in app-skins.js")
        }
        assertEquals(jsSkins.size, SkinLooks.all.size)
    }

    @Test
    fun everyJsSkinPaintsEveryPart() {
        for (s in jsSkins) {
            for ((role, w, h) in listOf(Triple("wall", 640, 400), Triple("header", 640, 60), Triple("page", 360, 260), Triple("hero", 300, 180), Triple("button", 120, 40))) {
                val img = assertNotNull(JsSkins.paint(s.folder, role, w, h, 7, 1.0, "{textW:60}"), "${s.folder} $role")
                assertTrue(img.width >= w && img.height >= h, "${s.folder} $role came back ${img.width}x${img.height}")
            }
            assertNotNull(JsSkins.paint(s.folder, "status", 30, 32, 7, 1.0, "{on:true}"), "${s.folder} status")
        }
    }

    @Test
    fun decorLandsOnlyOnEmptyPage() {
        // a page with nothing on it: Gothic Manor strews its things
        val nx = 60; val ny = 40
        val free = "{g:6,nx:$nx,ny:$ny,occ:'${"0".repeat(nx * ny)}',page:0,pages:1}"
        assertNotNull(JsSkins.decor("manor", 360, 240, 7, 1.0, free))
        // a page full of text: nothing
        val full = "{g:6,nx:$nx,ny:$ny,occ:'${"1".repeat(nx * ny)}',page:0,pages:1}"
        assertEquals(null, JsSkins.decor("manor", 360, 240, 7, 1.0, full))
    }
}
