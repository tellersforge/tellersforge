package org.tellersforge.screen.host

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import org.tellersforge.screen.screens.Look

private const val STEP_MILLIS = 500L

/**
 * Shown while the local AI works: three dots that light up in turn, and how long it has been at it, so a slow,
 * careful answer never looks like a stuck app. It redraws only twice a second, to leave the computer to the AI.
 */
@Composable
fun AiWorking() {
    val start = remember { System.currentTimeMillis() }
    var now by remember { mutableStateOf(start) }
    LaunchedEffect(Unit) { while (true) { delay(STEP_MILLIS); now = System.currentTimeMillis() } }
    val lit = ((now - start) / STEP_MILLIS % 3).toInt()
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        repeat(3) { i -> Box(Modifier.size(9.dp).background(Look.Accent.copy(alpha = if (i == lit) 1f else 0.3f), CircleShape)) }
        BasicText(workingText((now - start) / 1000), style = Look.style(color = Look.Accent, fontSize = 13.sp))
    }
}
