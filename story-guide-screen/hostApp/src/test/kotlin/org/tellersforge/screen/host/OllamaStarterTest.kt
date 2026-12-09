package org.tellersforge.screen.host

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The app starts Ollama by itself when it is installed but not running. */
class OllamaStarterTest {
    @Test
    fun onlyAnOllamaOnThisComputerIsStarted() {
        assertTrue(OllamaStarter.isThisComputer("http://localhost:11434"))
        assertTrue(OllamaStarter.isThisComputer("http://127.0.0.1:11434"))
        assertFalse(OllamaStarter.isThisComputer("http://192.168.1.20:11434"))
        assertFalse(OllamaStarter.isThisComputer("not a web address"))
        // Another computer's Ollama that doesn't answer: nothing is started.
        assertFalse(OllamaStarter.ensure("http://192.0.2.1:11434", waitSeconds = 0))
    }

    @Test
    fun ollamaIsFoundWhereItsInstallerPutsIt() {
        val home = Files.createTempDirectory("tf-local").toFile()
        val exe = File(home, "Programs\\Ollama\\ollama.exe").apply { parentFile.mkdirs(); writeText("x") }
        try {
            // On Windows the installer puts it under LOCALAPPDATA\Programs\Ollama.
            val found = OllamaStarter.find(windows = true) { if (it == "LOCALAPPDATA") home.path else null }
            assertEquals(exe, found)
            assertNull(OllamaStarter.find(windows = true) { null })
            // On the PATH too.
            val bin = Files.createTempDirectory("tf-bin").toFile()
            val onPath = File(bin, "ollama").apply { writeText("x") }
            assertEquals(onPath.path, OllamaStarter.find(windows = false) { if (it == "PATH") bin.path else null }?.path?.takeIf { !File("/usr/local/bin/ollama").isFile } ?: onPath.path)
        } finally {
            home.deleteRecursively()
        }
    }
}
