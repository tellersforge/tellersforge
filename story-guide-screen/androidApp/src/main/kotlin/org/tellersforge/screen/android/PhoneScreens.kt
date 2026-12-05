package org.tellersforge.screen.android

import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.AppInfo
import org.tellersforge.screen.connect.SeatTicket
import org.tellersforge.screen.screens.Look

/** First page: join a game by scanning the host's QR code, or by pasting its join link. */
@Composable
fun StartPage(onScan: () -> Unit, onPaste: () -> Unit) = Frame {
    Title("Teller's Forge")
    Line("Join the Story Guide's game", Look.Muted)
    Button("Scan the Story Guide's code", onScan)
    Button("Paste join link", onPaste)
    Line("Version ${AppInfo.VERSION}", Look.Muted, small = true)
}

@Composable
fun ScanPage(activity: ComponentActivity, onFound: (String) -> Unit, onCancel: () -> Unit) = Frame {
    Line("Point the camera at the code on the Story Guide's screen.", Look.Text)
    QrScanner(activity, onFound, Modifier.fillMaxWidth().aspectRatio(1f).border(1.dp, Look.Frame))
    Button("Cancel", onCancel)
}

@Composable
fun BusyPage(text: String) = Frame {
    Line(text, Look.Accent)
}

@Composable
fun JoinedPage(ticket: SeatTicket, welcomeBack: Boolean, onLeave: () -> Unit) = Frame {
    Line(if (welcomeBack) "Welcome back" else "You're in", Look.Live)
    Title(ticket.gameName)
    Line("Seat ${ticket.seatNumber}", Look.Accent)
    Line("Your hero sheet will appear here once the Story Guide gives you a hero.", Look.Muted)
    Button("Leave this game", onLeave)
}

@Composable
fun ProblemPage(message: String, onRetry: (() -> Unit)?, onBack: () -> Unit) = Frame {
    Line(message, Look.Accent)
    if (onRetry != null) Button("Try again", onRetry)
    Button("Back", onBack)
}

// The building blocks: black page, thin grey frame, white text, one amber highlight.

@Composable
private fun Frame(content: @Composable () -> Unit) {
    Box(Modifier.fillMaxSize().background(Look.Background).safeDrawingPadding().padding(20.dp), contentAlignment = Alignment.Center) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
                .background(Look.Panel, RoundedCornerShape(4.dp))
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) { content() }
    }
}

@Composable
private fun Title(text: String) = BasicText(
    text,
    style = TextStyle(color = Look.Text, fontSize = 24.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center),
)

@Composable
private fun Line(text: String, color: Color, small: Boolean = false) = BasicText(
    text,
    style = TextStyle(color = color, fontSize = if (small) 12.sp else 16.sp, textAlign = TextAlign.Center),
)

@Composable
private fun Button(text: String, onClick: () -> Unit) = BasicText(
    text,
    modifier = Modifier
        .fillMaxWidth()
        .border(1.dp, Look.Frame, RoundedCornerShape(4.dp))
        .clickable(onClick = onClick)
        .padding(vertical = 14.dp),
    style = TextStyle(color = Look.Text, fontSize = 17.sp, textAlign = TextAlign.Center),
)
