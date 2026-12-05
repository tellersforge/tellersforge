package org.tellersforge.screen.connect

import kotlinx.serialization.Serializable

/**
 * What the host answers when a device knocks on its door and asks
 * "who are you?". It never includes the join key.
 */
@Serializable
data class Hello(val app: String, val version: String, val gameId: String, val gameName: String)
