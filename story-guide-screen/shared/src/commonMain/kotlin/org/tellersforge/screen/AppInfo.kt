package org.tellersforge.screen

/** Basic facts about the app, shared by every platform. */
object AppInfo {
    const val NAME = "Teller's Forge Story Guide Screen"
    const val VERSION = "0.1.0"

    /** The line the hello screen shows, so we can see which app is running. */
    fun helloLine(platform: String): String = "Hello from the $platform app."
}
