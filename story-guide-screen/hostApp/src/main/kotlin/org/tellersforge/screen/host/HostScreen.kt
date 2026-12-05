package org.tellersforge.screen.host

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.screens.Look

/** What the host window shows while it waits for players to join. */
sealed interface HostStatus {
    /** Hosting is on. [joinText] goes in the QR code; [address] is shown for people to read. */
    data class Hosting(val gameName: String, val address: String, val joinText: String) : HostStatus

    /** Hosting couldn't start. The Story Guide screen still works on its own (solo mode). */
    data class Problem(val gameName: String, val message: String) : HostStatus
}

@Composable
fun HostScreen(status: HostStatus, seats: List<Seat>, onCopyJoinLink: (String) -> Unit) {
    var copied by remember { mutableStateOf(false) }
    Box(Modifier.fillMaxSize().background(Look.Background), contentAlignment = Alignment.Center) {
        Column(
            modifier = Modifier
                .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
                .background(Look.Panel, RoundedCornerShape(4.dp))
                .padding(28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            when (status) {
                is HostStatus.Hosting -> {
                    Title(status.gameName)
                    StatusLine(Look.Live, "Hosting on your Wi-Fi")
                    QrPicture(status.joinText)
                    Small("Players: scan this with the Teller's Forge app to join.", Look.Text)
                    Small("Address: ${status.address}", Look.Muted)
                    TextButton(if (copied) "Join link copied" else "Copy join link (for the emulator or typing)") {
                        onCopyJoinLink(status.joinText)
                        copied = true
                    }
                    SeatList(seats)
                }
                is HostStatus.Problem -> {
                    Title(status.gameName)
                    StatusLine(Look.Accent, "Not hosting")
                    Small(status.message, Look.Text)
                    Small("The Story Guide screen still works on its own.", Look.Muted)
                }
            }
            Small("${AppInfo.NAME} · version ${AppInfo.VERSION}", Look.Muted)
        }
    }
}

/** Every phone that has a seat at this game, in the order they joined. */
@Composable
private fun SeatList(seats: List<Seat>) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        if (seats.isEmpty()) {
            Small("No players have joined yet.", Look.Muted)
        } else {
            Small("Seats", Look.Text)
            seats.sortedBy { it.number }.forEach { Small("Seat ${it.number}: ${it.deviceName}", Look.Accent) }
        }
    }
}

@Composable
private fun TextButton(text: String, onClick: () -> Unit) {
    BasicText(
        text,
        modifier = Modifier
            .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 6.dp),
        style = TextStyle(color = Look.Text, fontSize = 13.sp),
    )
}

@Composable
private fun Title(text: String) =
    BasicText(text, style = TextStyle(color = Look.Text, fontSize = 22.sp, fontWeight = FontWeight.SemiBold))

@Composable
private fun Small(text: String, color: Color) = BasicText(text, style = TextStyle(color = color, fontSize = 13.sp))

@Composable
private fun StatusLine(dot: Color, text: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.size(10.dp).background(dot, CircleShape))
        BasicText(text, style = TextStyle(color = dot, fontSize = 15.sp))
    }
}

/** Draws the QR code: black dots on white, so phone cameras read it easily even in a dark room. */
@Composable
private fun QrPicture(text: String) {
    val grid = QrCode.grid(text)
    Canvas(Modifier.size(260.dp).background(Color.White)) {
        val cell = size.width / grid.size
        grid.forEachIndexed { y, row ->
            row.forEachIndexed { x, dark ->
                if (dark) drawRect(Color.Black, Offset(x * cell, y * cell), Size(cell + 0.5f, cell + 0.5f))
            }
        }
    }
}
