package org.tellersforge.screen.host

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import javax.sound.sampled.AudioFormat
import javax.sound.sampled.AudioSystem
import javax.sound.sampled.DataLine
import javax.sound.sampled.TargetDataLine
import kotlin.math.sqrt
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Whether the app is listening to the table. Off until the Story Guide turns it on. */
sealed interface Listening {
    data object Off : Listening
    data object On : Listening
    data class Problem(val message: String) : Listening
}

/**
 * Listens to the table through the computer's microphone, in pieces of about
 * 8 seconds, and hands each piece to Whisper on this computer. The words go to
 * [heard]. Pieces with no loud moment at all are skipped (Whisper tends to invent
 * words in silence, and it saves work). [level] and [lastPiece] show the Story Guide
 * that the microphone hears them (Danny, 2026-12-11: nothing showed as heard).
 *
 * Privacy: listening is off until the Story Guide turns it on, the host screen
 * shows clearly when it is on, and no sound is ever saved or sent anywhere
 * except Whisper on this same computer.
 */
class Listener(
    private val whisper: () -> WhisperClient,
    private val hints: () -> String,
    private val heard: (String) -> Unit,
    private val pieceSeconds: Int = 8,
) {
    private val state = MutableStateFlow<Listening>(Listening.Off)
    val status: StateFlow<Listening> = state.asStateFlow()

    private val levelState = MutableStateFlow(0f)
    /** How loud the microphone is right now, 0 to 1 (half a second at a time). */
    val level: StateFlow<Float> = levelState.asStateFlow()

    private val pieceState = MutableStateFlow("")
    /** What happened to the last piece of sound: the words heard, or why there were none. */
    val lastPiece: StateFlow<String> = pieceState.asStateFlow()

    @Volatile private var line: TargetDataLine? = null
    @Volatile private var thread: Thread? = null

    @Synchronized
    fun start() {
        if (thread != null) return
        val format = AudioFormat(RATE.toFloat(), 16, 1, true, false)
        val mic = try {
            (AudioSystem.getLine(DataLine.Info(TargetDataLine::class.java, format)) as TargetDataLine).apply { open(format); start() }
        } catch (e: Exception) {
            state.value = Listening.Problem("No microphone the app can use. Check that one is plugged in and allowed. (${e.message ?: e.javaClass.simpleName})")
            System.err.println("Listener: no microphone: $e")
            return
        }
        line = mic
        state.value = Listening.On
        thread = Thread({ run(mic) }, "tf-listener").apply { isDaemon = true; start() }
    }

    @Synchronized
    fun stop() {
        thread = null
        line?.run { stop(); close() }
        line = null
        levelState.value = 0f
        state.value = Listening.Off
    }

    private fun run(mic: TargetDataLine) {
        val piece = ByteArray(RATE * 2 * pieceSeconds)
        val step = RATE // half a second of 16-bit samples
        val me = Thread.currentThread()
        var floor = -1.0
        while (thread === me) {
            var filled = 0
            var loudest = 0.0
            var spoke = false
            var quietSince = 0
            while (filled < piece.size && thread === me) {
                val n = mic.read(piece, filled, minOf(step, piece.size - filled))
                if (n <= 0) break
                val l = loudness(piece.copyOfRange(filled, filled + n))
                loudest = maxOf(loudest, l)
                // The room's own hum: follows quiet moments at once, louder ones only slowly.
                floor = if (floor < 0 || l < floor) l else floor + (l - floor) * 0.02
                levelState.value = (l / LOUD).toFloat().coerceIn(0f, 1f)
                filled += n
                // Someone spoke and then stopped for a second: send it now rather than wait out the piece
                // (Danny, 2026-12-11: cards came slowly).
                if (loudEnough(l, floor)) { spoke = true; quietSince = 0 } else quietSince += n
                if (spoke && quietSince >= RATE * 2) break
            }
            if (filled == 0 || thread !== me) break
            val pcm = piece.copyOf(filled)
            if (!loudEnough(loudest, floor)) { pieceState.value = "Too quiet to send to Whisper."; continue }
            try {
                val words = WhisperClient.clean(whisper().transcribe(wav(pcm), hints()))
                if (thread === me) state.value = Listening.On
                pieceState.value = if (words.isNotEmpty()) "Heard: $words" else "Whisper heard no words."
                if (words.isNotEmpty()) heard(words)
            } catch (e: AiProblem) {
                System.err.println("Listener: Whisper: ${e.message}")
                pieceState.value = "Whisper didn't answer: ${e.message}"
                if (thread === me) state.value = Listening.Problem(e.message ?: "Whisper isn't answering.")
            }
        }
    }

    companion object {
        /** Whisper wants 16,000 samples a second, mono. */
        const val RATE = 16000

        /** A piece whose loudest half second stays below this (out of 32,767) is always silence. */
        const val QUIET = 60.0

        /**
         * Whether a piece is worth sending: its loudest half second is well above the room's hum [floor]
         * (a quiet laptop mic measured about 20, so the old fixed 200 dropped soft speech).
         */
        fun loudEnough(loudest: Double, floor: Double) = loudest >= maxOf(QUIET, 3 * floor.coerceAtLeast(0.0))

        /** Loudness shown as a full meter. */
        const val LOUD = 3000.0

        /** Root-mean-square loudness of 16-bit little-endian sound. */
        fun loudness(pcm: ByteArray): Double {
            if (pcm.size < 2) return 0.0
            val b = ByteBuffer.wrap(pcm).order(ByteOrder.LITTLE_ENDIAN)
            var sum = 0.0
            val n = pcm.size / 2
            repeat(n) { val s = b.short.toDouble(); sum += s * s }
            return sqrt(sum / n)
        }

        /** Wraps raw 16-bit mono sound in a WAV header. */
        fun wav(pcm: ByteArray, rate: Int = RATE): ByteArray {
            val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).apply {
                put("RIFF".toByteArray()); putInt(36 + pcm.size); put("WAVE".toByteArray())
                put("fmt ".toByteArray()); putInt(16); putShort(1); putShort(1); putInt(rate); putInt(rate * 2); putShort(2); putShort(16)
                put("data".toByteArray()); putInt(pcm.size)
            }.array()
            return ByteArrayOutputStream().apply { write(header); write(pcm) }.toByteArray()
        }
    }
}
