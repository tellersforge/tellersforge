package org.tellersforge.screen

import kotlin.test.Test
import kotlin.test.assertEquals

/** A first automatic check, to prove the testing setup works. */
class AppInfoTest {
    @Test
    fun helloLineNamesThePlatform() {
        assertEquals("Hello from the Windows host app.", AppInfo.helloLine("Windows host"))
    }
}
