package org.tellersforge.screen.screens

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow

/**
 * Compose's newer text field keeps its own text. Screens in this app hold the
 * text themselves ("value"), so this joins the two:
 *
 * - every change the player types goes out through [onChange];
 * - when the screen changes the text itself (for example, clears it after
 *   "Add"), the field shows it.
 *
 * The screen's copy always lags a little behind fast typing. Each value the
 * field sent out is remembered until it comes back, so a late echo of an older
 * value is never mistaken for the screen changing the text. (Seen on the PC
 * test: fast typing dropped letters, "Marla" became "Mala".)
 */
@Composable
fun rememberSyncedTextState(value: String, onChange: (String) -> Unit): TextFieldState {
    val state = rememberTextFieldState(value)
    val latest by rememberUpdatedState(onChange)
    val sync = remember { TextSync(value) }
    LaunchedEffect(state) {
        snapshotFlow { state.text.toString() }.collect { typed -> sync.typed(typed)?.let { latest(it) } }
    }
    LaunchedEffect(value) { sync.fromScreen(value)?.let { state.setTextAndPlaceCursorAtEnd(it) } }
    return state
}
