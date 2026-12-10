package org.tellersforge.screen.host

import androidx.compose.foundation.Image
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.tellersforge.screen.game.Side
import org.tellersforge.screen.game.TableView
import org.tellersforge.screen.screens.Look
import org.tellersforge.screen.screens.SkinWall

/** The Table tablet's screen in dp (Danny's Galaxy Tab S9 in landscape: 2560 × 1600 pixels at 2 pixels a dp). */
private const val TABLE_W = 1280f
private const val TABLE_H = 800f

/**
 * A small copy of the Table screen, laid out as the landscape tablet lays it out
 * and shrunk to fit, so the Story Guide sees what the players will see.
 */
@Composable
fun TablePreview(view: TableView, picture: ImageBitmap?, modifier: Modifier = Modifier) {
    BoxWithConstraints(
        modifier.fillMaxWidth().aspectRatio(TABLE_W / TABLE_H).clipToBounds().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)),
        contentAlignment = Alignment.Center,
    ) {
        val k = maxWidth.value / TABLE_W
        Box(Modifier.requiredSize(TABLE_W.dp, TABLE_H.dp).graphicsLayer(scaleX = k, scaleY = k)) {
            SkinWall(Modifier.fillMaxSize()) {
                TableFace(view, picture)
            }
        }
    }
}

/** The tablet's landscape layout: the picture on the left, the words and turn order beside it. */
@Composable
private fun TableFace(view: TableView, picture: ImageBitmap?) {
    val idle = view.round == null && view.place.isBlank() && view.situation.isBlank() && picture == null
    Box(Modifier.fillMaxSize().padding(24.dp)) {
        if (picture != null || view.round != null) {
            Row(Modifier.fillMaxSize(), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                if (picture != null) {
                    Column(
                        Modifier.weight(1.5f).fillMaxHeight(),
                        verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Image(picture, view.pictureCaption, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxWidth().weight(1f, fill = false))
                        if (view.pictureCaption.isNotBlank()) Say(view.pictureCaption, Look.Accent, 24)
                    }
                }
                Column(Modifier.weight(1f).fillMaxHeight(), verticalArrangement = Arrangement.spacedBy(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Words(view)
                    Fighters(view)
                }
            }
        } else {
            Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Words(view)
                if (idle) Say("Table screen", Look.Muted, 24)
            }
        }
    }
}

@Composable
private fun Words(view: TableView) {
    Say(view.gameName, Look.Text, 34, bold = true)
    if (view.place.isNotBlank()) Say(view.place, Look.Accent, 24)
    if (view.situation.isNotBlank()) Say(view.situation, Look.Text, 22)
    if (view.round != null) Say("Round ${view.round}", Look.Accent, 24)
}

@Composable
private fun Fighters(view: TableView) {
    if (view.round == null) return
    view.fighters.take(12).forEach { f ->
        Row(
            Modifier.fillMaxWidth().border(1.dp, if (f.isTurn) Look.Accent else Look.Frame, RoundedCornerShape(4.dp)).padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BasicText(
                (if (f.isTurn) "▶ " else "   ") + f.name,
                modifier = Modifier.weight(1f).padding(start = if (f.side == Side.ENEMIES) 48.dp else 0.dp),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                style = Look.style(color = if (f.isTurn) Look.Accent else Look.Text, fontSize = 24.sp, fontWeight = if (f.isTurn) FontWeight.SemiBold else FontWeight.Normal),
            )
            f.health?.let { Say(it, Look.Muted, 24) }
        }
    }
}

@Composable
private fun Say(text: String, color: androidx.compose.ui.graphics.Color, size: Int, bold: Boolean = false) =
    BasicText(text, style = Look.style(color = color, fontSize = size.sp, fontWeight = if (bold) FontWeight.SemiBold else null, textAlign = TextAlign.Center))
