package org.tellersforge.screen.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.AppInfo

/**
 * A placeholder screen that proves the tools work on every platform.
 * The same code draws it on Windows, Debian and Android.
 */
@Composable
fun HelloScreen(platform: String) {
    Box(
        modifier = Modifier.fillMaxSize().background(Look.Background),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
                .background(Look.Panel, RoundedCornerShape(4.dp))
                .padding(28.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            BasicText(
                AppInfo.NAME,
                style = Look.style(color = Look.Text, fontSize = 22.sp, fontWeight = FontWeight.SemiBold),
            )
            BasicText(
                AppInfo.helloLine(platform),
                style = Look.style(color = Look.Accent, fontSize = 16.sp),
            )
            BasicText(
                "Version ${AppInfo.VERSION} · Milestone 1 skeleton",
                style = Look.style(color = Look.Muted, fontSize = 12.sp),
            )
        }
    }
}
