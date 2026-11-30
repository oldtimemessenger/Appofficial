package com.oldtime.pulse

import android.content.Context
import android.graphics.BitmapFactory
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.*
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import java.io.File

/**
 * Jetpack Glance Home-Screen Photo Widget for Android.
 * Updated silently by a high-priority data-only FCM message (`type = pulse_widget_refresh`)
 * that downloads the latest composited photo + SVG scribble bitmap into internal app storage
 * and invokes `OldtimePulseWidget().updateAll(context)`.
 */
class OldtimePulseWidget : GlanceAppWidget() {
  override suspend fun provideGlance(context: Context, id: GlanceId) {
    val snapFile = File(context.filesDir, "latest_pulse_widget_composite.jpg")
    val senderName = context.getSharedPreferences("pulse_widget", Context.MODE_PRIVATE)
      .getString("sender_name", "Oldtime Pulse") ?: "Oldtime Pulse"
    val bitmap = if (snapFile.exists()) BitmapFactory.decodeFile(snapFile.absolutePath) else null

    provideContent {
      Box(
        modifier = GlanceModifier
          .fillMaxSize()
          .background(Color(0xFF0B0D12)),
        contentAlignment = Alignment.BottomStart
      ) {
        if (bitmap != null) {
          Image(
            provider = ImageProvider(bitmap),
            contentDescription = "Latest friend widget photo from $senderName",
            modifier = GlanceModifier.fillMaxSize(),
            contentScale = ContentScale.Crop
          )
        }
        Column(
          modifier = GlanceModifier
            .fillMaxWidth()
            .background(Color(0x99000000))
            .padding(12.dp)
        ) {
          Text(
            text = senderName,
            style = TextStyle(
              color = ColorProvider(Color.White),
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
          )
        }
      }
    }
  }
}

/**
 * Tactile Haptic Strike engine for Android using VibrationEffect.createWaveform.
 */
object PulseAndroidHaptics {
  fun triggerStrike(context: Context, strikeType: String) {
    val vibrator: Vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val mgr = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
      mgr.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    }

    val (timings, amplitudes) = when (strikeType) {
      "slam" -> longArrayOf(0, 80, 35, 95, 35, 130) to intArrayOf(0, 255, 0, 235, 0, 255)
      "kiss" -> longArrayOf(0, 25, 35, 40, 25, 55) to intArrayOf(0, 90, 0, 140, 0, 210)
      "heart" -> longArrayOf(0, 65, 110, 48) to intArrayOf(0, 220, 0, 165)
      else -> longArrayOf(0, 32) to intArrayOf(0, 160)
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      vibrator.vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
    }
  }
}
