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
fun TablePreview(
    view: TableView,
    picture: ImageBitmap?,
    modifier: Modifier = Modifier,
    overlay: ImageBitmap? = null,
    faces: Map<String, ImageBitmap> = emptyMap(),
) {
    BoxWithConstraints(
        modifier.fillMaxWidth().aspectRatio(TABLE_W / TABLE_H).clipToBounds().border(1.dp, Look.Frame, RoundedCornerShape(4.dp)),
        contentAlignment = Alignment.Center,
    ) {
        val k = maxWidth.value / TABLE_W
        Box(Modifier.requiredSize(TABLE_W.dp, TABLE_H.dp).graphicsLayer(scaleX = k, scaleY = k)) {
            SkinWall(Modifier.fillMaxSize()) {
                org.tellersforge.screen.screens.TableStage(view, picture, overlay, faces) { Say("Table screen", Look.Muted, 24) }
            }
        }
    }
}

@Composable
private fun Say(text: String, color: androidx.compose.ui.graphics.Color, size: Int, bold: Boolean = false) =
    BasicText(text, style = Look.style(color = color, fontSize = size.sp, fontWeight = if (bold) FontWeight.SemiBold else null, textAlign = TextAlign.Center))
