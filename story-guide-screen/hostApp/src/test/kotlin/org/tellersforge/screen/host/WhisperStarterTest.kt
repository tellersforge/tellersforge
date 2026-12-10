package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull

/** The app starts Whisper by itself when listening begins. */
class WhisperStarterTest {
    @Test
    fun findsTheServerAndModelInTheAppsOwnFolder() {
        val home = Files.createTempDirectory("tf-home").toFile()
        try {
            assertNull(WhisperStarter.find(windows = true, env = { null }, home = home))
            // Unzipped as is: the release zip keeps its files in a Release folder.
            val exe = File(WhisperStarter.folder(home), "whisper-bin-x64/Release/whisper-server.exe").apply { parentFile.mkdirs(); writeText("x") }
            assertEquals(exe, WhisperStarter.find(windows = true, env = { null }, home = home))
            assertNull(WhisperStarter.model(exe, home))
            val small = File(WhisperStarter.folder(home), "ggml-tiny.en.bin").apply { writeBytes(ByteArray(10)) }
            assertEquals(small, WhisperStarter.model(exe, home))
            val base = File(WhisperStarter.folder(home), "models/ggml-base.en.bin").apply { parentFile.mkdirs(); writeBytes(ByteArray(100)) }
            assertEquals(base, WhisperStarter.model(exe, home), "The English base model wins.")
        } finally {
            home.deleteRecursively()
        }
    }

    @Test
    fun saysWhatIsMissingAndLeavesOtherComputersAlone() {
        val home = Files.createTempDirectory("tf-home").toFile()
        try {
            assertIs<WhisperStarter.Result.NotHere>(WhisperStarter.ensure("http://192.0.2.1:8080", waitSeconds = 0, home = home))
            val missing = WhisperStarter.ensure("http://127.0.0.1:1", waitSeconds = 0, home = home)
            if (WhisperStarter.find() == null) assertIs<WhisperStarter.Result.Missing>(missing)
        } finally {
            home.deleteRecursively()
        }
    }
}
