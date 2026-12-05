package org.tellersforge.screen.host

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.rememberSyncedTextState

/**
 * A one-line text box in the app's look. Built on Compose's newer text field
 * (the older value/onValueChange one is deprecated), but used the simple way:
 * pass the text in, get every change back.
 */
@Composable
fun TextBox(value: String, widthDp: Int, onChange: (String) -> Unit) {
    val state = rememberSyncedTextState(value, onChange)
    BasicTextField(
        state = state,
        lineLimits = TextFieldLineLimits.SingleLine,
        textStyle = TextStyle(color = Look.Text, fontSize = 13.sp),
        cursorBrush = SolidColor(Look.Accent),
        modifier = Modifier.width(widthDp.dp).border(1.dp, Look.Frame, RoundedCornerShape(4.dp)).background(Look.Background).padding(4.dp),
    )
}
