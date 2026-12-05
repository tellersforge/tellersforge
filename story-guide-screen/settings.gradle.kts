// Which parts make up the project, and where Gradle downloads its building blocks from.
rootProject.name = "tellers-forge-screen"

pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
    }
}

include(":shared")     // code used by every app
include(":hostApp")    // Windows / Debian Story Guide app
include(":androidApp") // Android app (Player / Table)
