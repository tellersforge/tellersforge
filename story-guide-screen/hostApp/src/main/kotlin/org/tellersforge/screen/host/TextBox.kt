package org.tellersforge.screen.host

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.flow.drop
import org.tellersforge.screen.screens.Look

/**
 * A one-line text box in the app's look. Built on Compose's newer text field
 * (the older value/onValueChange one is deprecated), but used the simple way:
 * pass the text in, get every change back.
 */
@Composable
fun TextBox(value: String, widthDp: Int, onChange: (String) -> Unit) {
    val state = rememberTextFieldState(value)
    val latest by rememberUpdatedState(onChange)
    // Typing → tell the caller.
    LaunchedEffect(state) { snapshotFlow { state.text.toString() }.drop(1).collect { latest(it) } }
    // The caller changed the text (for example, cleared it after "Add") → show it.
    LaunchedEffect(value) { if (state.text.toString() != value) state.setTextAndPlaceCursorAtEnd(value) }
    BasicTextField(
        state = state,
        lineLimits = TextFieldLineLimits.SingleLine,
        textStyle = TextStyle(color = Look.Text, fontSize = 13.sp),
        cursorBrush = SolidColor(Look.Accent),
        modifier = Modifier.width(widthDp.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Background).padding(4.dp),
    )
}
