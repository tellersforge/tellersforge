package org.tellersforge.screen.host

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.v2.runDesktopComposeUiTest
import kotlin.test.Test
import kotlin.test.assertEquals

/**
 * The text boxes (AI panel and combat panel) moved to Compose's newer text
 * field. This types into one for real, without anyone clicking: what is typed
 * reaches the panel, and a box the panel clears shows empty.
 */
@OptIn(ExperimentalTestApi::class)
class TextBoxTest {
    @Test
    fun typingReachesThePanelAndClearingShows() = runDesktopComposeUiTest {
        var outside by mutableStateOf("")
        setContent { TextBox(outside, 200) { outside = it } }
        val box = onNode(hasSetTextAction())

        box.performTextInput("Wren opens the door")
        waitForIdle()
        assertEquals("Wren opens the door", outside)

        box.performTextReplacement("The crab attacks")
        waitForIdle()
        assertEquals("The crab attacks", outside)

        // Like pressing "Add": the panel empties the box.
        outside = ""
        waitForIdle()
        box.assertTextEquals("")
    }

    @Test
    fun fastTypingKeepsEveryLetterWhenThePanelLagsBehind() = runDesktopComposeUiTest {
        // Seen on the PC test: "Marla Test" typed fast came out as "Mala Test".
        var outside by mutableStateOf("")
        val sent = mutableListOf<String>()
        setContent { TextBox(outside, 200) { sent += it } } // the panel doesn't keep up yet
        val box = onNode(hasSetTextAction())
        "Marla Test".forEach { box.performTextInput(it.toString()) }
        waitForIdle()
        // Now the panel catches up late, replaying old values: the field must keep everything.
        sent.toList().forEach { outside = it; waitForIdle() }
        box.assertTextEquals("Marla Test")
        assertEquals("Marla Test", sent.last())
    }
}
